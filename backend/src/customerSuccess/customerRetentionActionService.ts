import crypto from 'crypto';
import { requireDbOnline } from '../db/client.js';
import { SecurityUserContext } from '../security/authorizationPolicy.js';
import { ActivityService } from '../activities/activityService.js';
import { sanitizeAiString } from '../ai/leadIntelligence/aiProvider.js';
import { assertInternalCsUser, isCsManagerOrLead, withCsTenantTx } from './renewalService.js';
import { CustomerHealthService } from './customerHealthService.js';
import { CustomerSatisfactionService } from './customerSatisfactionService.js';

export const ALLOWED_REC_CATEGORIES = [
  'CONTACT_CUSTOMER',
  'RESOLVE_SUPPORT_ISSUE',
  'FOLLOW_UP_OVERDUE',
  'ADDRESS_BILLING_ISSUE',
  'REVIEW_RENEWAL',
  'INVESTIGATE_DECLINING_ENGAGEMENT',
  'REVIEW_REPEATED_COMPLAINT',
  'SCHEDULE_CUSTOMER_REVIEW',
  'ESCALATE_CUSTOMER_RISK',
] as const;

export const ALLOWED_REC_STATUSES = [
  'OPEN',
  'ACCEPTED',
  'IN_PROGRESS',
  'COMPLETED',
  'DISMISSED',
  'EXPIRED',
  'SUPERSEDED',
] as const;

const REC_TRANSITIONS: Record<string, string[]> = {
  OPEN: ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'DISMISSED', 'EXPIRED', 'SUPERSEDED'],
  ACCEPTED: ['IN_PROGRESS', 'COMPLETED', 'DISMISSED', 'SUPERSEDED'],
  IN_PROGRESS: ['COMPLETED', 'DISMISSED', 'SUPERSEDED'],
  COMPLETED: [],
  DISMISSED: [],
  EXPIRED: [],
  SUPERSEDED: [],
};

const ACTION_STATUS_TRANSITIONS: Record<string, string[]> = {
  planned: ['in_progress', 'completed', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  overdue: ['in_progress', 'completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

async function writeCsAudit(
  client: any,
  tenantId: string,
  customerId: string,
  entityKind: 'RETENTION_RECOMMENDATION' | 'GROWTH_OPPORTUNITY' | 'SUCCESS_ACTION',
  entityId: string,
  prevStatus: string | null,
  newStatus: string,
  actorId: string,
  recommendationId?: string | null,
  notes?: string | null
) {
  await client.query(
    `INSERT INTO customer_success_action_audit
      (id, tenant_id, customer_id, entity_kind, entity_id, recommendation_id, previous_status, new_status, actor_id, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      `csaud-${crypto.randomUUID().slice(0, 12)}`,
      tenantId,
      customerId,
      entityKind,
      entityId,
      recommendationId || null,
      prevStatus,
      newStatus,
      actorId,
      notes ? sanitizeAiString(notes).slice(0, 1000) : null,
    ]
  );
}

export class CustomerRetentionActionService {
  static async assessRetentionActions(user: SecurityUserContext, customerId: string) {
    requireDbOnline('customerRetentionActionService.assessRetentionActions');
    assertInternalCsUser(user);

    const [overview, themesRes] = await Promise.all([
      CustomerHealthService.getOverview(user, customerId),
      CustomerSatisfactionService.getComplaintThemes(user, customerId),
    ]);

    const candidates: {
      category: typeof ALLOWED_REC_CATEGORIES[number];
      title: string;
      description: string;
      reason: string;
      evidenceRefs: any[];
      priority: 'HIGH' | 'MEDIUM' | 'LOW';
      dueDays: number;
      dedupe: string;
    }[] = [];

    if (overview.renewals.overdueRenewalsCount > 0 || overview.renewals.atRiskRenewalsCount > 0) {
      candidates.push({
        category: 'REVIEW_RENEWAL',
        title: 'Review overdue or at-risk customer renewal',
        description: 'Contact account stakeholders to review renewal status and unblock renewal commitment.',
        reason: `${overview.renewals.overdueRenewalsCount} overdue and ${overview.renewals.atRiskRenewalsCount} at-risk renewal milestone(s) found.`,
        evidenceRefs: overview.retentionRisk.evidence.filter((e) => e.signal === 'OVERDUE_RENEWAL'),
        priority: 'HIGH',
        dueDays: 1,
        dedupe: `${customerId}:REVIEW_RENEWAL`,
      });
    }

    if (overview.commerce.overdueInvoicesCount > 0) {
      candidates.push({
        category: 'ADDRESS_BILLING_ISSUE',
        title: 'Resolve overdue customer invoice(s)',
        description: 'Coordinate with billing and account contact to resolve unpaid overdue invoices.',
        reason: `${overview.commerce.overdueInvoicesCount} overdue unpaid invoice(s) totaling $${overview.commerce.overdueInvoicesAmount.toLocaleString()}.`,
        evidenceRefs: overview.retentionRisk.evidence.filter((e) => e.signal === 'OVERDUE_INVOICE'),
        priority: 'HIGH',
        dueDays: 2,
        dedupe: `${customerId}:ADDRESS_BILLING_ISSUE`,
      });
    }

    if (overview.support.highPriorityOpenTicketsCount > 0) {
      candidates.push({
        category: 'RESOLVE_SUPPORT_ISSUE',
        title: 'Follow up on unresolved high-priority support ticket(s)',
        description: 'Verify engineering/support resolution plan and update the customer.',
        reason: `${overview.support.highPriorityOpenTicketsCount} unresolved high-priority support ticket(s) remain open.`,
        evidenceRefs: overview.retentionRisk.evidence.filter((e) => e.signal === 'UNRESOLVED_HIGH_PRIORITY_TICKET'),
        priority: 'HIGH',
        dueDays: 1,
        dedupe: `${customerId}:RESOLVE_SUPPORT_ISSUE`,
      });
    }

    if (overview.engagement.overdueActivitiesCount > 0) {
      candidates.push({
        category: 'FOLLOW_UP_OVERDUE',
        title: 'Complete overdue customer follow-up activity',
        description: 'Complete or reschedule overdue account management tasks.',
        reason: `${overview.engagement.overdueActivitiesCount} overdue customer activity item(s) recorded.`,
        evidenceRefs: overview.retentionRisk.evidence.filter((e) => e.signal === 'OVERDUE_ACTIVITY'),
        priority: 'MEDIUM',
        dueDays: 1,
        dedupe: `${customerId}:FOLLOW_UP_OVERDUE`,
      });
    }

    if (overview.engagement.engagementDeclining) {
      candidates.push({
        category: 'INVESTIGATE_DECLINING_ENGAGEMENT',
        title: 'Investigate declining account engagement',
        description: 'Reach out to key contacts to verify product adoption and satisfaction.',
        reason: `Meaningful interactions dropped from ${overview.engagement.prior30to60dInteractions} (30-60d ago) to 0 (last 30d).`,
        evidenceRefs: overview.retentionRisk.evidence.filter((e) => e.signal === 'DECLINING_ENGAGEMENT_BASELINE'),
        priority: 'MEDIUM',
        dueDays: 3,
        dedupe: `${customerId}:INVESTIGATE_DECLINING_ENGAGEMENT`,
      });
    }

    if (themesRes.themes.length > 0) {
      const topTheme = themesRes.themes[0];
      candidates.push({
        category: 'REVIEW_REPEATED_COMPLAINT',
        title: `Address recurring complaint: ${topTheme.theme}`,
        description: topTheme.explanation,
        reason: `${topTheme.occurrenceCount} customer records reference ${topTheme.theme}.`,
        evidenceRefs: topTheme.recordIds.map((id: string) => ({ sourceTable: 'tickets/inbound_emails', recordId: id })),
        priority: topTheme.openCount > 0 ? 'HIGH' : 'MEDIUM',
        dueDays: 2,
        dedupe: `${customerId}:REVIEW_REPEATED_COMPLAINT:${topTheme.themeKey}`,
      });
    }

    if (['HIGH', 'CRITICAL'].includes(overview.retentionRisk.category)) {
      candidates.push({
        category: 'ESCALATE_CUSTOMER_RISK',
        title: 'Conduct executive retention risk review',
        description: 'Review all operational risk signals and align an account retention plan.',
        reason: `Customer flagged ${overview.retentionRisk.category} retention risk (${overview.retentionRisk.indicators.join('; ')}).`,
        evidenceRefs: overview.retentionRisk.evidence.slice(0, 5),
        priority: 'HIGH',
        dueDays: 1,
        dedupe: `${customerId}:ESCALATE_CUSTOMER_RISK`,
      });
    }

    return withCsTenantTx(user.tenantId, async (client) => {
      const existing = await client.query(
        `SELECT dedupe_key FROM customer_retention_recommendations
         WHERE tenant_id = $1 AND customer_id = $2 AND status IN ('OPEN', 'ACCEPTED', 'IN_PROGRESS')`,
        [user.tenantId, customerId]
      );
      const seen = new Set(existing.rows.map((r) => r.dedupe_key));
      const created: any[] = [];

      for (const c of candidates) {
        if (seen.has(c.dedupe)) continue;
        const id = `rrec-${crypto.randomUUID().slice(0, 12)}`;
        const due = new Date(Date.now() + c.dueDays * 86_400_000).toISOString();
        const ins = await client.query(
          `INSERT INTO customer_retention_recommendations
            (id, tenant_id, customer_id, category, title, description, reason, evidence_refs, priority, recommended_due_date, owner_user_id, status, dedupe_key, created_by, updated_by)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,'OPEN',$12,$13,$13)
           RETURNING *`,
          [
            id,
            user.tenantId,
            customerId,
            c.category,
            c.title,
            c.description,
            c.reason,
            JSON.stringify(c.evidenceRefs),
            c.priority,
            due,
            user.id,
            c.dedupe,
            user.id,
          ]
        );
        await writeCsAudit(client, user.tenantId, customerId, 'RETENTION_RECOMMENDATION', id, null, 'OPEN', user.id, id);
        created.push(ins.rows[0]);
      }

      const allRes = await client.query(
        `SELECT * FROM customer_retention_recommendations WHERE tenant_id = $1 AND customer_id = $2 ORDER BY created_at DESC LIMIT 50`,
        [user.tenantId, customerId]
      );
      return { created, items: allRes.rows };
    });
  }

  static async listRetentionActions(user: SecurityUserContext, customerId: string, query: any) {
    requireDbOnline('customerRetentionActionService.listRetentionActions');
    assertInternalCsUser(user);
    await CustomerHealthService.getRetentionRisk(user, customerId);

    const limit = Math.min(50, Math.max(1, Number(query?.limit || 20)));
    const offset = Math.max(0, Number(query?.offset || 0));

    return withCsTenantTx(user.tenantId, async (client) => {
      const [itemsRes, countRes] = await Promise.all([
        client.query(
          `SELECT * FROM customer_retention_recommendations
           WHERE tenant_id = $1 AND customer_id = $2
           ORDER BY created_at DESC LIMIT $3 OFFSET $4`,
          [user.tenantId, customerId, limit, offset]
        ),
        client.query(
          `SELECT count(*)::int AS total FROM customer_retention_recommendations WHERE tenant_id = $1 AND customer_id = $2`,
          [user.tenantId, customerId]
        ),
      ]);
      return { items: itemsRes.rows, total: countRes.rows[0].total, limit, offset };
    });
  }

  static async getRetentionAction(user: SecurityUserContext, recommendationId: string) {
    requireDbOnline('customerRetentionActionService.getRetentionAction');
    assertInternalCsUser(user);

    return withCsTenantTx(user.tenantId, async (client) => {
      const res = await client.query(
        `SELECT r.*, c.owner_id AS customer_owner_id
         FROM customer_retention_recommendations r
         JOIN customers c ON c.id = r.customer_id
         WHERE r.id = $1 AND r.tenant_id = $2`,
        [recommendationId, user.tenantId]
      );
      if (res.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Recommendation not found.' };
      if (!isCsManagerOrLead(user) && res.rows[0].customer_owner_id && res.rows[0].customer_owner_id !== user.id) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Forbidden.' };
      }
      return res.rows[0];
    });
  }

  static async updateRetentionAction(user: SecurityUserContext, recommendationId: string, body: any) {
    requireDbOnline('customerRetentionActionService.updateRetentionAction');
    assertInternalCsUser(user);

    const nextStatus = String(body?.status || '').toUpperCase();
    if (!ALLOWED_REC_STATUSES.includes(nextStatus as any)) {
      throw { status: 400, code: 'INVALID_STATUS', message: 'Invalid recommendation status.' };
    }
    const dismissReason = body?.dismissReason ? sanitizeAiString(String(body.dismissReason)).slice(0, 500) : null;

    return withCsTenantTx(user.tenantId, async (client) => {
      const curRes = await client.query(
        `SELECT r.*, c.owner_id AS customer_owner_id
         FROM customer_retention_recommendations r
         JOIN customers c ON c.id = r.customer_id
         WHERE r.id = $1 AND r.tenant_id = $2`,
        [recommendationId, user.tenantId]
      );
      if (curRes.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Recommendation not found.' };
      const cur = curRes.rows[0];
      if (!isCsManagerOrLead(user) && cur.customer_owner_id && cur.customer_owner_id !== user.id) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Forbidden.' };
      }

      const allowed = REC_TRANSITIONS[cur.status] || [];
      if (nextStatus !== cur.status && !allowed.includes(nextStatus)) {
        throw { status: 400, code: 'INVALID_STATUS_TRANSITION', message: `Cannot transition from ${cur.status} to ${nextStatus}.` };
      }

      const upd = await client.query(
        `UPDATE customer_retention_recommendations
         SET status = $1, dismiss_reason = COALESCE($2, dismiss_reason), updated_by = $3, updated_at = CURRENT_TIMESTAMP
         WHERE id = $4 AND tenant_id = $5
         RETURNING *`,
        [nextStatus, dismissReason, user.id, recommendationId, user.tenantId]
      );
      if (nextStatus !== cur.status) {
        await writeCsAudit(client, user.tenantId, cur.customer_id, 'RETENTION_RECOMMENDATION', recommendationId, cur.status, nextStatus, user.id, recommendationId, dismissReason);
      }
      return upd.rows[0];
    });
  }

  static async createSuccessAction(user: SecurityUserContext, customerId: string, body: any) {
    requireDbOnline('customerRetentionActionService.createSuccessAction');
    assertInternalCsUser(user);

    const summary = sanitizeAiString(String(body?.title || body?.summary || '')).trim().slice(0, 255);
    if (!summary) {
      throw { status: 400, code: 'INVALID_INPUT', message: 'title or summary is required.' };
    }
    const description = body?.description ? sanitizeAiString(String(body.description)).slice(0, 2000) : undefined;
    const priority = ['low', 'normal', 'high', 'urgent'].includes(String(body?.priority || 'normal').toLowerCase())
      ? (String(body.priority).toLowerCase() as 'low' | 'normal' | 'high' | 'urgent')
      : 'normal';
    const dueDate = body?.dueDate ? new Date(String(body.dueDate)).toISOString() : new Date(Date.now() + 86_400_000).toISOString();
    const recommendationId = body?.recommendationId ? String(body.recommendationId) : null;
    const ownerUserId = body?.ownerUserId ? String(body.ownerUserId) : user.id;

    // Validate customer, optional ownerUserId, and optional recommendationId in tenant
    await withCsTenantTx(user.tenantId, async (client) => {
      const cRes = await client.query(
        `SELECT id, owner_id FROM customers WHERE id = $1 AND (tenant_id = $2 OR organization_id = $2)`,
        [customerId, user.tenantId]
      );
      if (cRes.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Customer not found.' };
      if (!isCsManagerOrLead(user) && cRes.rows[0].owner_id && cRes.rows[0].owner_id !== user.id) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Forbidden.' };
      }

      if (ownerUserId !== user.id) {
        if (!isCsManagerOrLead(user)) {
          throw { status: 403, code: 'FORBIDDEN', message: 'Only Team Leads or Admins can assign actions to other users.' };
        }
        const uRes = await client.query(`SELECT id FROM users WHERE id = $1 AND organization_id = $2`, [ownerUserId, user.tenantId]);
        if (uRes.rows.length === 0) {
          throw { status: 400, code: 'INVALID_OWNER', message: 'Assigned owner does not belong to this organization.' };
        }
      }

      if (recommendationId) {
        const recRes = await client.query(
          `SELECT id FROM customer_retention_recommendations WHERE id = $1 AND tenant_id = $2 AND customer_id = $3`,
          [recommendationId, user.tenantId, customerId]
        );
        if (recRes.rows.length === 0) {
          throw { status: 404, code: 'NOT_FOUND', message: 'Referenced recommendation not found for this customer.' };
        }
      }
    });

    const act = await ActivityService.createActivity(user, {
      entityType: 'customer',
      entityId: customerId,
      activityType: 'follow_up',
      summary,
      notes: description,
      dueDate,
      priority,
      assignedToId: ownerUserId,
    });

    await withCsTenantTx(user.tenantId, async (client) => {
      if (recommendationId) {
        await client.query(
          `UPDATE customer_retention_recommendations
           SET status = CASE WHEN status = 'OPEN' THEN 'ACCEPTED' ELSE status END,
               linked_activity_id = COALESCE(linked_activity_id, $1::uuid),
               updated_by = $2, updated_at = CURRENT_TIMESTAMP
           WHERE id = $3 AND tenant_id = $4`,
          [act.id, user.id, recommendationId, user.tenantId]
        );
      }
      await writeCsAudit(client, user.tenantId, customerId, 'SUCCESS_ACTION', String(act.id), null, act.status || 'planned', user.id, recommendationId, summary);
    });

    return act;
  }

  static async listSuccessActions(user: SecurityUserContext, customerId: string, query: any) {
    requireDbOnline('customerRetentionActionService.listSuccessActions');
    assertInternalCsUser(user);
    await CustomerHealthService.getRetentionRisk(user, customerId);

    const limit = Math.min(50, Math.max(1, Number(query?.limit || 20)));
    const offset = Math.max(0, Number(query?.offset || 0));

    return withCsTenantTx(user.tenantId, async (client) => {
      const [itemsRes, countRes] = await Promise.all([
        client.query(
          `SELECT * FROM crm_activities
           WHERE tenant_id = $1 AND entity_type = 'customer' AND entity_id = $2
           ORDER BY created_at DESC LIMIT $3 OFFSET $4`,
          [user.tenantId, customerId, limit, offset]
        ),
        client.query(
          `SELECT count(*)::int AS total FROM crm_activities WHERE tenant_id = $1 AND entity_type = 'customer' AND entity_id = $2`,
          [user.tenantId, customerId]
        ),
      ]);
      return { items: itemsRes.rows, total: countRes.rows[0].total, limit, offset };
    });
  }

  static async getSuccessAction(user: SecurityUserContext, actionId: string) {
    requireDbOnline('customerRetentionActionService.getSuccessAction');
    assertInternalCsUser(user);

    return withCsTenantTx(user.tenantId, async (client) => {
      const res = await client.query(
        `SELECT a.*, c.owner_id AS customer_owner_id
         FROM crm_activities a
         JOIN customers c ON c.id = a.entity_id
         WHERE a.id = $1::uuid AND a.tenant_id = $2 AND a.entity_type = 'customer'`,
        [actionId, user.tenantId]
      );
      if (res.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Action not found.' };
      if (!isCsManagerOrLead(user) && res.rows[0].customer_owner_id && res.rows[0].customer_owner_id !== user.id) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Forbidden.' };
      }
      return res.rows[0];
    });
  }

  static async updateSuccessAction(user: SecurityUserContext, actionId: string, body: any) {
    requireDbOnline('customerRetentionActionService.updateSuccessAction');
    assertInternalCsUser(user);

    return withCsTenantTx(user.tenantId, async (client) => {
      const curRes = await client.query(
        `SELECT a.*, c.owner_id AS customer_owner_id
         FROM crm_activities a
         JOIN customers c ON c.id = a.entity_id
         WHERE a.id = $1::uuid AND a.tenant_id = $2 AND a.entity_type = 'customer'`,
        [actionId, user.tenantId]
      );
      if (curRes.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Action not found.' };
      const cur = curRes.rows[0];
      if (!isCsManagerOrLead(user) && cur.customer_owner_id && cur.customer_owner_id !== user.id) {
        throw { status: 403, code: 'FORBIDDEN', message: 'Forbidden.' };
      }

      const nextStatus = body?.status ? String(body.status).toLowerCase() : cur.status;
      if (nextStatus !== cur.status) {
        const allowed = ACTION_STATUS_TRANSITIONS[cur.status] || [];
        if (!allowed.includes(nextStatus)) {
          throw { status: 400, code: 'INVALID_STATUS_TRANSITION', message: `Cannot transition action from ${cur.status} to ${nextStatus}.` };
        }
      }

      const nextDueDate = body?.dueDate ? new Date(String(body.dueDate)).toISOString() : cur.due_date;
      const nextNotes = body?.resolutionNotes !== undefined
        ? sanitizeAiString(String(body.resolutionNotes)).slice(0, 2000)
        : cur.completion_notes;

      const upd = await client.query(
        `UPDATE crm_activities
         SET status = $1::varchar,
             due_date = $2,
             completion_notes = $3,
             completed_at = CASE WHEN $1::text = 'completed' THEN COALESCE(completed_at, CURRENT_TIMESTAMP) ELSE completed_at END,
             completed_by_id = CASE WHEN $1::text = 'completed' THEN COALESCE(completed_by_id, $4::varchar) ELSE completed_by_id END,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $5::uuid AND tenant_id = $6
         RETURNING *`,
        [nextStatus, nextDueDate, nextNotes, user.id, actionId, user.tenantId]
      );
      await writeCsAudit(client, user.tenantId, cur.entity_id, 'SUCCESS_ACTION', actionId, cur.status, nextStatus, user.id, null, nextNotes);
      return upd.rows[0];
    });
  }

  static async listPortfolioRetentionActions(user: SecurityUserContext, query: any) {
    requireDbOnline('customerRetentionActionService.listPortfolioRetentionActions');
    assertInternalCsUser(user);
    const limit = Math.min(50, Math.max(1, Number(query?.limit || 20)));
    const offset = Math.max(0, Number(query?.offset || 0));

    return withCsTenantTx(user.tenantId, async (client) => {
      const params: any[] = [user.tenantId];
      let ownerFilter = '';
      if (!isCsManagerOrLead(user)) {
        params.push(user.id);
        ownerFilter = ` AND (c.owner_id = $${params.length} OR c.owner_id IS NULL)`;
      }
      const [itemsRes, countRes] = await Promise.all([
        client.query(
          `SELECT r.*, c.name AS customer_name
           FROM customer_retention_recommendations r
           JOIN customers c ON c.id = r.customer_id
           WHERE r.tenant_id = $1 ${ownerFilter}
           ORDER BY r.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        ),
        client.query(
          `SELECT count(*)::int AS total FROM customer_retention_recommendations r JOIN customers c ON c.id = r.customer_id WHERE r.tenant_id = $1 ${ownerFilter}`,
          params
        ),
      ]);
      return { items: itemsRes.rows, total: countRes.rows[0].total, limit, offset };
    });
  }

  static async listPortfolioActions(user: SecurityUserContext, query: any) {
    requireDbOnline('customerRetentionActionService.listPortfolioActions');
    assertInternalCsUser(user);
    const limit = Math.min(50, Math.max(1, Number(query?.limit || 20)));
    const offset = Math.max(0, Number(query?.offset || 0));

    return withCsTenantTx(user.tenantId, async (client) => {
      const params: any[] = [user.tenantId];
      let ownerFilter = '';
      if (!isCsManagerOrLead(user)) {
        params.push(user.id);
        ownerFilter = ` AND (c.owner_id = $${params.length} OR c.owner_id IS NULL)`;
      }
      const [itemsRes, countRes] = await Promise.all([
        client.query(
          `SELECT a.*, c.name AS customer_name
           FROM crm_activities a
           JOIN customers c ON c.id = a.entity_id
           WHERE a.tenant_id = $1 AND a.entity_type = 'customer' ${ownerFilter}
           ORDER BY a.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset]
        ),
        client.query(
          `SELECT count(*)::int AS total FROM crm_activities a JOIN customers c ON c.id = a.entity_id WHERE a.tenant_id = $1 AND a.entity_type = 'customer' ${ownerFilter}`,
          params
        ),
      ]);
      return { items: itemsRes.rows, total: countRes.rows[0].total, limit, offset };
    });
  }
}
