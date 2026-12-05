/**
 * ARSP CRM — ENTERPRISE CENTRALIZED APPROVAL CENTER
 * Persistent PostgreSQL Storage, Audit History, Tenant RLS, SLA Escalation & Idempotent State Mutation
 */

import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../security/authorizationPolicy.js';
import { crmDataCore } from '../core/crmDataCore.js';
import { publishCrmEventInTx, emitCrmEventAfterCommit } from '../core/crmEventBus.js';
import { pool, withTransaction } from '../db/client.js';

export type ApprovalType =
  | 'Special Discount'
  | 'Deal Stage Override'
  | 'High-Tier Credit'
  | 'Data Quality Merge'
  | 'AI Agent Action'
  | 'Quote Exception';

export type ApprovalStatus = 'Pending' | 'Approved' | 'Rejected' | 'Escalated' | 'Cancelled';

export interface ApprovalItem {
  id: string;
  organizationId: string;
  type: ApprovalType;
  title: string;
  details: string;
  requesterId: string;
  requesterName: string;
  requesterRole: string;
  assignedApproverRole: string;
  assignedApproverId?: string;
  entityType?: string;
  dealOrEntityId?: string;
  amountOrValue?: number;
  discountPct?: number;
  slaHours: number;
  submittedAt: string;
  deadlineAt: string;
  status: ApprovalStatus;
  reviewedById?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewerNotes?: string;
  executionPayload?: Record<string, any>;
  executedAt?: string;
  version?: number;
}

export interface ApprovalAuditEntry {
  id: string;
  approvalId: string;
  organizationId: string;
  action: string;
  previousStatus: string | null;
  newStatus: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  notes: string | null;
  createdAt: string;
}

function mapRowToApproval(row: any): ApprovalItem {
  return {
    id: row.id,
    organizationId: row.tenant_id,
    type: row.type as ApprovalType,
    title: row.title,
    details: row.details || '',
    requesterId: row.requester_id,
    requesterName: row.requester_name,
    requesterRole: row.requester_role,
    assignedApproverRole: row.assigned_approver_role,
    assignedApproverId: row.assigned_approver_id || undefined,
    entityType: row.entity_type || undefined,
    dealOrEntityId: row.deal_or_entity_id || undefined,
    amountOrValue: row.amount_or_value !== null && row.amount_or_value !== undefined ? Number(row.amount_or_value) : undefined,
    discountPct: row.discount_pct !== null && row.discount_pct !== undefined ? Number(row.discount_pct) : undefined,
    slaHours: Number(row.sla_hours ?? 24),
    submittedAt: new Date(row.submitted_at).toISOString(),
    deadlineAt: new Date(row.deadline_at).toISOString(),
    status: row.status as ApprovalStatus,
    reviewedById: row.reviewed_by_id || undefined,
    reviewedBy: row.reviewed_by || undefined,
    reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : undefined,
    reviewerNotes: row.reviewer_notes || undefined,
    executionPayload: row.execution_payload || undefined,
    executedAt: row.executed_at ? new Date(row.executed_at).toISOString() : undefined,
    version: Number(row.version ?? 1),
  };
}

export class ApprovalCenter {
  /**
   * Submits a new persistent approval request with audit history and duplicate-pending protection.
   */
  static async createApproval(
    data: {
      type: ApprovalType;
      title: string;
      details: string;
      entityType?: string;
      dealOrEntityId?: string;
      amountOrValue?: number;
      discountPct?: number;
      slaHours?: number;
      executionPayload?: Record<string, any>;
    },
    requester: SecurityUserContext
  ): Promise<ApprovalItem> {
    let targetApproverRole: string = UserRole.SALES_MANAGER;
    if (data.type === 'Special Discount' && (data.discountPct || 0) > 20) {
      targetApproverRole = UserRole.ORG_ADMIN;
    } else if (data.type === 'Data Quality Merge' || data.type === 'High-Tier Credit') {
      targetApproverRole = UserRole.ORG_ADMIN;
    }

    const slaHours = data.slaHours || 24;
    const now = new Date();
    const deadline = new Date(now.getTime() + slaHours * 3600000);
    const id = `appr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

    const created = await withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [requester.tenantId]);

      try {
        const res = await client.query(
          `INSERT INTO approvals (
            id, tenant_id, type, title, details,
            requester_id, requester_name, requester_role,
            assigned_approver_role, entity_type, deal_or_entity_id,
            amount_or_value, discount_pct, sla_hours,
            submitted_at, deadline_at, status, execution_payload
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'Pending',$17)
          RETURNING *`,
          [
            id,
            requester.tenantId,
            data.type,
            data.title,
            data.details || '',
            requester.id,
            requester.name,
            requester.role,
            targetApproverRole,
            data.entityType || 'deal',
            data.dealOrEntityId || null,
            data.amountOrValue ?? null,
            data.discountPct ?? null,
            slaHours,
            now.toISOString(),
            deadline.toISOString(),
            data.executionPayload ? JSON.stringify(data.executionPayload) : null,
          ]
        );

        await client.query(
          `INSERT INTO approval_audit_history (
            approval_id, tenant_id, action, previous_status, new_status,
            actor_id, actor_name, actor_role, notes
          ) VALUES ($1,$2,'CREATE',NULL,'Pending',$3,$4,$5,$6)`,
          [id, requester.tenantId, requester.id, requester.name, requester.role, data.details || null]
        );

        const mapped = mapRowToApproval(res.rows[0]);
        const outboxEvent = await publishCrmEventInTx(client, {
          type: 'APPROVAL_REQUESTED',
          organizationId: requester.tenantId,
          data: mapped,
          actor: { id: requester.id, name: requester.name, role: requester.role },
        });
        return { mapped, outboxEvent };
      } catch (err: any) {
        if (err?.code === '23505') {
          throw {
            status: 409,
            code: 'DUPLICATE_PENDING_APPROVAL',
            message: 'An active pending or escalated approval already exists for this entity and request type.',
          };
        }
        throw err;
      }
    });

    emitCrmEventAfterCommit(created.outboxEvent);

    return created.mapped;
  }

  /**
   * Retrieves persistent approvals scoped to user tenant and role.
   */
  static async getApprovals(
    user: SecurityUserContext,
    filter?: { status?: ApprovalStatus; type?: ApprovalType }
  ): Promise<{ items: (ApprovalItem & { slaBreached: boolean })[]; stats: Record<string, number> }> {
    const client = await pool.connect();
    try {
      const tenantScope = user.role === UserRole.PLATFORM_ADMIN ? '' : user.tenantId;
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantScope]);

      const conditions: string[] = [];
      const params: any[] = [];
      let idx = 1;

      if (user.role !== UserRole.PLATFORM_ADMIN) {
        conditions.push(`tenant_id = $${idx++}`);
        params.push(user.tenantId);
      }

      const userRank = ROLE_HIERARCHY[user.role] || 0;
      if (userRank < ROLE_HIERARCHY[UserRole.SALES_MANAGER]) {
        conditions.push(`requester_id = $${idx++}`);
        params.push(user.id);
      }

      if (filter?.status) {
        conditions.push(`status = $${idx++}`);
        params.push(filter.status);
      }
      if (filter?.type) {
        conditions.push(`type = $${idx++}`);
        params.push(filter.type);
      }

      const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const res = await client.query(`SELECT * FROM approvals ${whereSql} ORDER BY submitted_at DESC LIMIT 500`, params);
      const list = res.rows.map(mapRowToApproval);

      const now = Date.now();
      const enriched = list.map((item) => ({
        ...item,
        slaBreached: item.status === 'Pending' && now > new Date(item.deadlineAt).getTime(),
      }));

      return {
        items: enriched,
        stats: {
          total: list.length,
          pending: list.filter((a) => a.status === 'Pending').length,
          approved: list.filter((a) => a.status === 'Approved').length,
          rejected: list.filter((a) => a.status === 'Rejected').length,
          escalated: list.filter((a) => a.status === 'Escalated').length,
          cancelled: list.filter((a) => a.status === 'Cancelled').length,
        },
      };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  /**
   * Actions an approval (Approve, Reject, Escalate, or Cancel) with optimistic locking and audit logging.
   */
  static async actionApproval(
    id: string,
    action: 'approve' | 'reject' | 'escalate' | 'cancel',
    actor: SecurityUserContext,
    notes?: string
  ): Promise<ApprovalItem> {
    const updatedItem = await withTransaction(async (client) => {
      const tenantScope = actor.role === UserRole.PLATFORM_ADMIN ? '' : actor.tenantId;
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [tenantScope]);

      const foundRes = await client.query(`SELECT * FROM approvals WHERE id = $1 FOR UPDATE`, [id]);
      if (foundRes.rows.length === 0) {
        throw { status: 404, message: 'Approval item not found.' };
      }

      const current = mapRowToApproval(foundRes.rows[0]);

      if (actor.role !== UserRole.PLATFORM_ADMIN && current.organizationId !== actor.tenantId) {
        throw {
          status: 403,
          code: 'CROSS_TENANT_VIOLATION',
          message: 'Forbidden: Cannot action approval belonging to another organization.',
        };
      }

      // Prevent duplicate/invalid transitions on terminal states
      if (['Approved', 'Rejected', 'Cancelled'].includes(current.status)) {
        throw {
          status: 409,
          code: 'APPROVAL_ALREADY_FINALIZED',
          message: `Approval ${id} is already finalized with status '${current.status}'.`,
        };
      }

      if (action === 'cancel') {
        const actorRank = ROLE_HIERARCHY[actor.role] || 0;
        if (current.requesterId !== actor.id && actorRank < ROLE_HIERARCHY[UserRole.ORG_ADMIN] && actor.role !== UserRole.PLATFORM_ADMIN) {
          throw {
            status: 403,
            code: 'FORBIDDEN',
            message: 'Forbidden: Only the requester or an Admin can cancel this approval.',
          };
        }
      } else {
        // Prevent self-approval unless Platform Admin
        if (action === 'approve' && current.requesterId === actor.id && actor.role !== UserRole.PLATFORM_ADMIN) {
          throw {
            status: 403,
            code: 'SELF_APPROVAL_PROHIBITED',
            message: 'Forbidden: Requesters cannot approve their own approval requests.',
          };
        }

        const actorRank = ROLE_HIERARCHY[actor.role] || 0;
        const requiredRank = ROLE_HIERARCHY[current.assignedApproverRole] || ROLE_HIERARCHY[UserRole.SALES_MANAGER];
        if (actorRank < requiredRank && actor.role !== UserRole.PLATFORM_ADMIN) {
          throw {
            status: 403,
            code: 'FORBIDDEN',
            message: `Forbidden: Approver must be at least ${current.assignedApproverRole} to action this item.`,
          };
        }
      }

      const now = new Date().toISOString();
      let newStatus: ApprovalStatus = current.status;
      let newAssignedRole = current.assignedApproverRole;
      let executedAt: string | null = current.executedAt || null;

      if (action === 'approve') {
        newStatus = 'Approved';
        if (current.executionPayload && !current.executedAt) {
          await this.executePayload(current.executionPayload, actor);
          executedAt = now;
        }
      } else if (action === 'reject') {
        newStatus = 'Rejected';
      } else if (action === 'escalate') {
        newStatus = 'Escalated';
        newAssignedRole = UserRole.ORG_ADMIN;
      } else if (action === 'cancel') {
        newStatus = 'Cancelled';
      }

      const updateRes = await client.query(
        `UPDATE approvals
         SET status = $1,
             assigned_approver_role = $2,
             reviewed_by_id = $3,
             reviewed_by = $4,
             reviewed_at = $5,
             reviewer_notes = COALESCE($6, reviewer_notes),
             executed_at = $7,
             version = version + 1,
             updated_at = NOW()
         WHERE id = $8 AND version = $9
         RETURNING *`,
        [
          newStatus,
          newAssignedRole,
          actor.id,
          actor.name,
          now,
          notes || null,
          executedAt,
          id,
          current.version ?? 1,
        ]
      );

      if (updateRes.rows.length === 0) {
        throw { status: 409, code: 'CONCURRENT_MODIFICATION', message: 'Approval was modified concurrently. Please retry.' };
      }

      await client.query(
        `INSERT INTO approval_audit_history (
          approval_id, tenant_id, action, previous_status, new_status,
          actor_id, actor_name, actor_role, notes
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          id,
          current.organizationId,
          action.toUpperCase(),
          current.status,
          newStatus,
          actor.id,
          actor.name,
          actor.role,
          notes || null,
        ]
      );

      const mapped = mapRowToApproval(updateRes.rows[0]);
      const outboxEvent = await publishCrmEventInTx(client, {
        type: 'APPROVAL_ACTIONED',
        organizationId: mapped.organizationId,
        data: mapped,
        actor: { id: actor.id, name: actor.name, role: actor.role },
      });
      return { mapped, outboxEvent };
    });

    emitCrmEventAfterCommit(updatedItem.outboxEvent);

    return updatedItem.mapped;
  }

  /**
   * Retrieves the immutable audit trail for a specific approval item.
   */
  static async getApprovalHistory(id: string, user: SecurityUserContext): Promise<ApprovalAuditEntry[]> {
    const client = await pool.connect();
    try {
      const tenantScope = user.role === UserRole.PLATFORM_ADMIN ? '' : user.tenantId;
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantScope]);

      const res = await client.query(
        `SELECT id, approval_id, tenant_id, action, previous_status, new_status,
                actor_id, actor_name, actor_role, notes, created_at
         FROM approval_audit_history
         WHERE approval_id = $1
         ORDER BY created_at ASC`,
        [id]
      );

      return res.rows.map((r) => ({
        id: r.id,
        approvalId: r.approval_id,
        organizationId: r.tenant_id,
        action: r.action,
        previousStatus: r.previous_status,
        newStatus: r.new_status,
        actorId: r.actor_id,
        actorName: r.actor_name,
        actorRole: r.actor_role,
        notes: r.notes,
        createdAt: new Date(r.created_at).toISOString(),
      }));
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  private static async executePayload(payload: any, actor: any) {
    if (payload.action === 'APPLY_DISCOUNT' && payload.dealId) {
      const deals = await crmDataCore.getDeals();
      const targetDeal = deals.find((d) => d.id === payload.dealId);
      if (targetDeal) {
        const discountedValue = Math.round(targetDeal.value * (1 - (payload.discountPct || 0) / 100));
        await crmDataCore.updateDeal(
          payload.dealId,
          { value: discountedValue },
          { id: actor.id, name: actor.name, role: actor.role }
        );
      }
    } else if (payload.action === 'STAGE_OVERRIDE' && payload.dealId && payload.targetStage) {
      await crmDataCore.updateDeal(
        payload.dealId,
        { stage: payload.targetStage },
        { id: actor.id, name: actor.name, role: actor.role }
      );
    }
  }
}
