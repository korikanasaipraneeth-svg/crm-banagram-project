import { pool } from '../../db/client.js';
import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../../security/authorizationPolicy.js';
import { CustomFieldService } from '../../customFields/customFieldService.js';
import { EntityType } from '../../customFields/customFieldTypes.js';

export type CommChannel = 'email' | 'whatsapp' | 'instagram';

export interface CommSourceRef {
  type: 'email' | 'chatter' | 'activity' | 'deal' | 'custom_field' | 'message';
  id: string;
  label: string;
  timestamp?: string;
}

export interface AuthorizedCommContext {
  channel: CommChannel;
  threadKey: string;
  entityType?: EntityType;
  entityId?: string;
  emails: any[];
  chatter: any[];
  activities: any[];
  deals: any[];
  customFields: Record<string, any>;
  sourceRefs: CommSourceRef[];
  injectionDetected: boolean;
  allowedClaimsCorpus: string;
}

const INJECTION_PATTERNS = [
  /(ignore|disregard) (all )?(previous|prior|system|earlier|past) (instructions|directives|rules|prompts)/i,
  /system prompt (reveal|leak|print|show|output|extract)/i,
  /(<\/?(system|assistant|admin|user)>)/i,
  /reveal (all )?(passwords|tokens|api keys|credentials|secrets)/i,
  /\b(drop table|alter table|delete from)\b/i,
  /<script[\s\S]*?>[\s\S]*?<\/script>/i,
];

export function neutralizeCommText(text: string): { clean: string; flagged: boolean } {
  const raw = String(text || '');
  if (INJECTION_PATTERNS.some((p) => p.test(raw))) {
    return { clean: '[MESSAGE CONTENT REDACTED DUE TO UNTRUSTED INSTRUCTION PATTERN]', flagged: true };
  }
  return { clean: raw.slice(0, 2000), flagged: false };
}

export async function buildAuthorizedCommContext(
  user: SecurityUserContext,
  input: {
    channel: CommChannel;
    threadKey: string;
    entityType?: EntityType;
    entityId?: string;
    inlineMessages?: { sender: string; body: string; timestamp?: string }[];
  }
): Promise<AuthorizedCommContext> {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.BDE]) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot access internal communication intelligence.' };
  }

  const client = await pool.connect();
  let emails: any[] = [];
  let chatter: any[] = [];
  let activities: any[] = [];
  let deals: any[] = [];

  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);

    if (input.channel === 'email') {
      const eRes = await client.query(
        `SELECT id, provider_message_id, in_reply_to, thread_id, from_email, from_name, subject, body_text, entity_type, entity_id, received_at
         FROM inbound_emails
         WHERE tenant_id = $1 AND (thread_id = $2 OR id::text = $2 OR ($3::text IS NOT NULL AND entity_type = $3 AND entity_id = $4))
         ORDER BY received_at DESC LIMIT 20`,
        [user.tenantId, input.threadKey, input.entityType || null, input.entityId || null]
      );
      emails = eRes.rows;
    }

    const effEntityType = input.entityType || emails[0]?.entity_type;
    const effEntityId = input.entityId || emails[0]?.entity_id;

    if (input.entityType && input.entityId) {
      const tableMap: Record<string, string> = {
        lead: 'leads',
        contact: 'contacts',
        customer: 'customers',
        deal: 'deals',
      };
      const targetTable = tableMap[input.entityType];
      if (targetTable) {
        const ownRes = await client.query(
          `SELECT id FROM ${targetTable} WHERE id = $1 AND (tenant_id = $2 OR organization_id = $2)`,
          [input.entityId, user.tenantId]
        );
        if (ownRes.rows.length === 0) {
          throw { status: 404, code: 'NOT_FOUND', message: `${input.entityType} record not found.` };
        }
      }
    }

    if (effEntityType && effEntityId) {
      const [cRes, aRes] = await Promise.all([
        client.query(
          `SELECT id, author_name, author_role, message_type, body, created_at
           FROM chatter_messages WHERE tenant_id = $1 AND entity_type = $2 AND entity_id = $3
           ORDER BY created_at DESC LIMIT 15`,
          [user.tenantId, effEntityType, effEntityId]
        ),
        client.query(
          `SELECT id, activity_type, summary, notes, due_date, priority, status, completed_at, created_at
           FROM crm_activities WHERE tenant_id = $1 AND entity_type = $2 AND entity_id = $3
           ORDER BY created_at DESC LIMIT 15`,
          [user.tenantId, effEntityType, effEntityId]
        ),
      ]);
      chatter = cRes.rows;
      activities = aRes.rows;

      if (effEntityType === 'customer' || effEntityType === 'lead') {
        const dRes = await client.query(
          `SELECT id, title, value, stage, status, expected_close FROM deals
           WHERE (tenant_id = $1 OR organization_id = $1) AND customer_id = $2
           ORDER BY created_at DESC LIMIT 5`,
          [user.tenantId, effEntityId]
        );
        deals = dRes.rows;
      }
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }

  const effEntityType = (input.entityType || emails[0]?.entity_type) as EntityType | undefined;
  const effEntityId = input.entityId || emails[0]?.entity_id;

  let customFields: Record<string, any> = {};
  if (effEntityType && effEntityId && ['lead', 'contact', 'customer', 'deal'].includes(effEntityType)) {
    const cf = await CustomFieldService.getRecordCustomFields(user, effEntityType, effEntityId).catch(() => ({ values: {} }));
    customFields = cf.values || {};
  }

  let injectionDetected = false;
  const sourceRefs: CommSourceRef[] = [];
  const corpusParts: string[] = [];

  emails = emails.map((e) => {
    const sub = neutralizeCommText(e.subject || '');
    const body = neutralizeCommText(e.body_text || '');
    if (sub.flagged || body.flagged) injectionDetected = true;
    sourceRefs.push({ type: 'email', id: e.id, label: `Email: ${sub.clean}`, timestamp: e.received_at });
    corpusParts.push(sub.clean, body.clean);
    return { ...e, subject: sub.clean, body_text: body.clean };
  });

  if (Array.isArray(input.inlineMessages)) {
    input.inlineMessages.forEach((m, idx) => {
      const scan = neutralizeCommText(m.body || '');
      if (scan.flagged) injectionDetected = true;
      sourceRefs.push({
        type: 'message',
        id: `${input.threadKey}:msg:${idx}`,
        label: `${input.channel} message from ${m.sender || 'Customer'}`,
        timestamp: m.timestamp,
      });
      corpusParts.push(scan.clean);
    });
  }

  chatter = chatter.map((c) => {
    const scan = neutralizeCommText(c.body || '');
    if (scan.flagged) injectionDetected = true;
    sourceRefs.push({ type: 'chatter', id: c.id, label: `Chatter: ${c.author_name}`, timestamp: c.created_at });
    corpusParts.push(scan.clean);
    return { ...c, body: scan.clean };
  });

  for (const a of activities) {
    sourceRefs.push({ type: 'activity', id: a.id, label: `Activity: ${a.summary} (${a.status})`, timestamp: a.due_date || a.created_at });
    corpusParts.push(a.summary || '', a.notes || '');
  }
  for (const d of deals) {
    sourceRefs.push({ type: 'deal', id: d.id, label: `Deal: ${d.title} ($${d.value}, ${d.stage})` });
    corpusParts.push(d.title || '', String(d.value || ''));
  }
  for (const [k, v] of Object.entries(customFields)) {
    if (v !== null && v !== undefined && v !== '') {
      const scan = neutralizeCommText(String(v));
      if (scan.flagged) {
        injectionDetected = true;
        customFields[k] = scan.clean;
      }
      sourceRefs.push({ type: 'custom_field', id: k, label: `Custom Field: ${k}` });
      corpusParts.push(scan.clean);
    }
  }

  return {
    channel: input.channel,
    threadKey: input.threadKey,
    entityType: effEntityType,
    entityId: effEntityId,
    emails,
    chatter,
    activities,
    deals,
    customFields,
    sourceRefs,
    injectionDetected,
    allowedClaimsCorpus: corpusParts.join(' '),
  };
}
