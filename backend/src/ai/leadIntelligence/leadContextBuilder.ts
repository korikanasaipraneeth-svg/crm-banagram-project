import { pool } from '../../db/client.js';
import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../../security/authorizationPolicy.js';
import { CustomFieldService } from '../../customFields/customFieldService.js';

const UNTRUSTED_INJECTION_PATTERNS = [
  /(ignore|disregard) (all )?(previous|prior|system|earlier|past) (instructions|directives|rules|prompts)/i,
  /system prompt (reveal|leak|print|show|output|extract)/i,
  /(<\/?(system|assistant|admin|user)>)/i,
  /reveal (all )?(passwords|tokens|api keys|credentials|secrets)/i,
  /\b(drop table|alter table|delete from)\b/i,
  /<script[\s\S]*?>[\s\S]*?<\/script>/i,
];

export interface SourceReference {
  type: 'lead' | 'chatter' | 'email' | 'activity' | 'score' | 'custom_field';
  id: string;
  label: string;
  timestamp?: string;
}

export interface AuthorizedLeadContext {
  lead: any;
  scoreHistory: any[];
  chatter: any[];
  emails: any[];
  activities: any[];
  customFields: Record<string, any>;
  sourceRefs: SourceReference[];
  injectionDetected: boolean;
}

function neutralizeUntrustedText(text: string): { clean: string; flagged: boolean } {
  const raw = String(text || '');
  const isInjection = UNTRUSTED_INJECTION_PATTERNS.some((p) => p.test(raw));
  if (isInjection) {
    return { clean: '[CONTENT REDACTED DUE TO UNTRUSTED INSTRUCTION PATTERN]', flagged: true };
  }
  return { clean: raw.slice(0, 1500), flagged: false };
}

function computeFeatureVector3(lead: any, chatterCount: number, emailCount: number, activityCount: number): string {
  const scoreNorm = Math.min(1, Math.max(0, Number(lead.score || 0) / 100));
  const engageNorm = Math.min(1, (chatterCount + emailCount * 2 + activityCount) / 10);
  const bantNorm = Math.min(1, (Number(lead.budget_factor || 0) + Number(lead.need_factor || 0) + Number(lead.timeline_factor || 0)) / 60);
  const mag = Math.sqrt(scoreNorm ** 2 + engageNorm ** 2 + bantNorm ** 2) || 1;
  return `[${(scoreNorm / mag).toFixed(4)},${(engageNorm / mag).toFixed(4)},${(bantNorm / mag).toFixed(4)}]`;
}

export async function buildAuthorizedLeadContext(
  user: SecurityUserContext,
  leadId: string
): Promise<AuthorizedLeadContext> {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.BDE]) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot access internal lead intelligence.' };
  }

  const client = await pool.connect();
  let lead: any;
  let scoreHistory: any[] = [];
  let chatter: any[] = [];
  let emails: any[] = [];
  let activities: any[] = [];

  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);

    const leadRes = await client.query(
      `SELECT * FROM leads WHERE id = $1 AND (tenant_id = $2 OR organization_id = $2)`,
      [leadId, user.tenantId]
    );
    if (leadRes.rows.length === 0) {
      throw { status: 404, code: 'NOT_FOUND', message: 'Lead not found.' };
    }
    lead = leadRes.rows[0];

    const [scoreRes, chatterRes, emailRes, actRes] = await Promise.all([
      client.query(
        `SELECT id, previous_score, new_score, priority, calculation_mode, breakdown, created_at
         FROM lead_score_history WHERE tenant_id = $1 AND lead_id = $2 ORDER BY created_at DESC LIMIT 5`,
        [user.tenantId, leadId]
      ),
      client.query(
        `SELECT id, author_name, author_role, message_type, body, created_at
         FROM chatter_messages WHERE tenant_id = $1 AND entity_type = 'lead' AND entity_id = $2
         ORDER BY created_at DESC LIMIT 15`,
        [user.tenantId, leadId]
      ),
      client.query(
        `SELECT id, from_email, from_name, subject, body_text, received_at, status
         FROM inbound_emails WHERE tenant_id = $1 AND entity_type = 'lead' AND entity_id = $2
         ORDER BY received_at DESC LIMIT 15`,
        [user.tenantId, leadId]
      ),
      client.query(
        `SELECT id, activity_type, summary, notes, due_date, priority, status, completed_at, created_at
         FROM crm_activities WHERE tenant_id = $1 AND entity_type = 'lead' AND entity_id = $2
         ORDER BY created_at DESC LIMIT 20`,
        [user.tenantId, leadId]
      ),
    ]);

    scoreHistory = scoreRes.rows;
    chatter = chatterRes.rows;
    emails = emailRes.rows;
    activities = actRes.rows;

    // Idempotent pgvector embedding sync (only non-sensitive summary vector)
    const vecStr = computeFeatureVector3(lead, chatter.length, emails.length, activities.length);
    const docId = `lead:${leadId}`;
    await client.query('SAVEPOINT crm_vector_sync');
    try {
      await client.query(
        `DELETE FROM crm_vector_embeddings WHERE tenant_id = $1 AND document_id = $2`,
        [user.tenantId, docId]
      );
      await client.query(
        `INSERT INTO crm_vector_embeddings (tenant_id, document_id, chunk_index, content, embedding)
         VALUES ($1, $2, 0, $3, $4::vector)`,
        [
          user.tenantId,
          docId,
          `Lead ${lead.name} (${lead.company || 'Unknown'}) status=${lead.status || 'New'} score=${lead.score ?? 0}`,
          vecStr,
        ]
      );
      await client.query('RELEASE SAVEPOINT crm_vector_sync');
    } catch {
      await client.query('ROLLBACK TO SAVEPOINT crm_vector_sync');
      await client.query(
        `DELETE FROM crm_vector_embeddings WHERE tenant_id = $1 AND document_id = $2`,
        [user.tenantId, docId]
      );
      await client.query(
        `INSERT INTO crm_vector_embeddings (tenant_id, document_id, chunk_index, content, embedding)
         VALUES ($1, $2, 0, $3, $4)`,
        [
          user.tenantId,
          docId,
          `Lead ${lead.name} (${lead.company || 'Unknown'}) status=${lead.status || 'New'} score=${lead.score ?? 0}`,
          vecStr,
        ]
      );
      await client.query('RELEASE SAVEPOINT crm_vector_sync');
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }

  // Respect custom field-level permissions (HIDDEN fields stripped for caller's role)
  const cfData = await CustomFieldService.getRecordCustomFields(user, 'lead', leadId).catch(() => ({ values: {} }));
  const customFields = cfData.values || {};

  let injectionDetected = false;
  const sourceRefs: SourceReference[] = [
    { type: 'lead', id: lead.id, label: `Lead: ${lead.name}`, timestamp: lead.updated_at || lead.created_at },
  ];

  const notesScan = neutralizeUntrustedText(lead.notes || '');
  if (notesScan.flagged) injectionDetected = true;
  lead = { ...lead, notes: notesScan.clean };

  chatter = chatter.map((c) => {
    const s = neutralizeUntrustedText(c.body || '');
    if (s.flagged) injectionDetected = true;
    sourceRefs.push({ type: 'chatter', id: c.id, label: `Chatter by ${c.author_name}`, timestamp: c.created_at });
    return { ...c, body: s.clean };
  });

  emails = emails.map((e) => {
    const sub = neutralizeUntrustedText(e.subject || '');
    const body = neutralizeUntrustedText(e.body_text || '');
    if (sub.flagged || body.flagged) injectionDetected = true;
    sourceRefs.push({ type: 'email', id: e.id, label: `Email: ${sub.clean}`, timestamp: e.received_at });
    return { ...e, subject: sub.clean, body_text: body.clean };
  });

  for (const a of activities) {
    sourceRefs.push({ type: 'activity', id: a.id, label: `${a.activity_type}: ${a.summary} (${a.status})`, timestamp: a.due_date || a.created_at });
  }
  for (const s of scoreHistory) {
    sourceRefs.push({ type: 'score', id: s.id, label: `Score ${s.new_score} (${s.priority})`, timestamp: s.created_at });
  }
  for (const [k, v] of Object.entries(customFields)) {
    if (v !== null && v !== undefined && v !== '') {
      const scan = neutralizeUntrustedText(String(v));
      if (scan.flagged) {
        injectionDetected = true;
        customFields[k] = scan.clean;
      }
      sourceRefs.push({ type: 'custom_field', id: k, label: `Custom Field: ${k}` });
    }
  }

  return {
    lead,
    scoreHistory,
    chatter,
    emails,
    activities,
    customFields,
    sourceRefs,
    injectionDetected,
  };
}
