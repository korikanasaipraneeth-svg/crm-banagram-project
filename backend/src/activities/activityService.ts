import { pool, withTransaction, requireDbOnline } from '../db/client.js';
import { publishCrmEventInTx, emitCrmEventAfterCommit } from '../core/crmEventBus.js';
import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../security/authorizationPolicy.js';

export type ActivityCategory = 'call' | 'email' | 'meeting' | 'demo' | 'follow_up' | 'task' | 'reminder' | 'custom';
export type ActivityPriority = 'low' | 'normal' | 'high' | 'urgent';

const ALLOWED_CATEGORIES = new Set<string>(['call', 'email', 'meeting', 'demo', 'follow_up', 'task', 'reminder', 'custom']);
const ALLOWED_ENTITY_TYPES = new Set<string>(['lead', 'opportunity', 'deal', 'customer', 'contact', 'ticket', 'quotation', 'general']);

function normalizeActivityCategory(raw: unknown): ActivityCategory {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'to-do' || val === 'todo' || val === 'to_do') return 'task';
  if (val === 'follow-up' || val === 'followup' || val === 'follow up') return 'follow_up';
  return val as ActivityCategory;
}

function computeBucket(status: string, dueDate: string | Date): 'overdue' | 'today' | 'planned' | 'completed' | 'cancelled' {
  if (status === 'completed') return 'completed';
  if (status === 'cancelled') return 'cancelled';
  const due = new Date(dueDate);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  if (due < startOfToday) return 'overdue';
  if (due <= endOfToday) return 'today';
  return 'planned';
}

function mapActivity(row: any) {
  const bucket = computeBucket(row.status, row.due_date);
  return {
    id: row.id,
    organizationId: row.tenant_id,
    entityType: row.entity_type,
    entityId: row.entity_id,
    activityType: row.activity_type,
    summary: row.summary,
    notes: row.notes || '',
    dueDate: new Date(row.due_date).toISOString(),
    priority: row.priority,
    status: row.status,
    isOverdue: bucket === 'overdue',
    dueBucket: bucket,
    assignedToId: row.assigned_to_id,
    assignedToName: row.assigned_to_name,
    createdById: row.created_by_id,
    planId: row.plan_id || null,
    planStepOrder: row.plan_step_order ?? null,
    autoTriggerNext: Boolean(row.auto_trigger_next),
    completionNotes: row.completion_notes || null,
    completedAt: row.completed_at ? new Date(row.completed_at).toISOString() : null,
    completedById: row.completed_by_id || null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export class ActivityService {
  static async createActivity(
    user: SecurityUserContext,
    input: {
      entityType: string;
      entityId: string;
      activityType: ActivityCategory;
      summary: string;
      notes?: string;
      dueDate: string;
      priority?: ActivityPriority;
      assignedToId?: string;
      assignedToName?: string;
      planId?: string;
      planStepOrder?: number;
      autoTriggerNext?: boolean;
    }
  ) {
    requireDbOnline('activities.createActivity');
    if (user.role === UserRole.CUSTOMER || user.role === 'Customer / Client' || user.role === 'Customer Account') {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot schedule internal CRM activities.' };
    }
    const normalizedCategory = normalizeActivityCategory(input.activityType);
    if (!ALLOWED_CATEGORIES.has(normalizedCategory)) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: `Invalid activityType: ${input.activityType}` };
    }
    if (!input.summary || !input.dueDate || !input.entityType || !input.entityId) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'entityType, entityId, summary, and dueDate are required.' };
    }
    const normalizedEntityType = String(input.entityType).trim().toLowerCase();
    if (!ALLOWED_ENTITY_TYPES.has(normalizedEntityType)) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: `Invalid entityType: ${input.entityType}` };
    }
    const parsedDueDate = new Date(input.dueDate);
    if (Number.isNaN(parsedDueDate.getTime())) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Invalid dueDate format.' };
    }
    const notesValue = (input.notes ?? (input as any).note) ? String(input.notes ?? (input as any).note).trim() : null;

    const created = await withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);

      const res = await client.query(
        `INSERT INTO crm_activities (
          tenant_id, entity_type, entity_id, activity_type, summary, notes,
          due_date, priority, status, assigned_to_id, assigned_to_name, created_by_id,
          plan_id, plan_step_order, auto_trigger_next
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'planned',$9,$10,$11,$12,$13,$14)
        RETURNING *`,
        [
          user.tenantId,
          normalizedEntityType,
          String(input.entityId).trim(),
          normalizedCategory,
          input.summary.trim(),
          notesValue || null,
          parsedDueDate.toISOString(),
          input.priority || 'normal',
          input.assignedToId || user.id,
          input.assignedToName || user.name,
          user.id,
          input.planId || null,
          input.planStepOrder ?? null,
          Boolean(input.autoTriggerNext),
        ]
      );

      // Log into Record Chatter
      await client.query(
        `INSERT INTO chatter_messages (
          tenant_id, entity_type, entity_id, author_id, author_name, author_role,
          message_type, visibility, body, metadata
        ) VALUES ($1,$2,$3,$4,$5,$6,'activity_log','internal',$7,$8)`,
        [
          user.tenantId,
          input.entityType,
          input.entityId,
          user.id,
          user.name,
          user.role,
          `Scheduled ${input.activityType}: "${input.summary.trim()}" (Due: ${new Date(input.dueDate).toISOString().slice(0, 10)})`,
          JSON.stringify({ activityId: res.rows[0].id, activityType: input.activityType }),
        ]
      );

      const mapped = mapActivity(res.rows[0]);
      const outboxEvent = await publishCrmEventInTx(client, {
        type: 'ACTIVITY_CREATED',
        organizationId: user.tenantId,
        data: mapped,
        actor: { id: user.id, name: user.name, role: user.role },
      });

      return { created: mapped, outboxEvent };
    });

    emitCrmEventAfterCommit(created.outboxEvent);

    return created.created;
  }

  static async listActivities(
    user: SecurityUserContext,
    filter: { entityType?: string; entityId?: string; assignedToId?: string; status?: string; bucket?: string } = {}
  ) {
    requireDbOnline('activities.listActivities');
    if (user.role === UserRole.CUSTOMER || user.role === 'Customer / Client' || user.role === 'Customer Account') {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot access internal CRM activities.' };
    }

    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const conditions = ['tenant_id = $1'];
      const params: any[] = [user.tenantId];
      let idx = 2;

      if (filter.entityType) {
        conditions.push(`entity_type = $${idx++}`);
        params.push(filter.entityType);
      }
      if (filter.entityId) {
        conditions.push(`entity_id = $${idx++}`);
        params.push(filter.entityId);
      }
      if (filter.assignedToId) {
        conditions.push(`assigned_to_id = $${idx++}`);
        params.push(filter.assignedToId);
      }
      if (filter.status) {
        conditions.push(`status = $${idx++}`);
        params.push(filter.status);
      }

      const res = await client.query(
        `SELECT * FROM crm_activities WHERE ${conditions.join(' AND ')} ORDER BY due_date ASC LIMIT 500`,
        params
      );
      let items = res.rows.map(mapActivity);
      if (filter.bucket) {
        items = items.filter((a) => a.dueBucket === filter.bucket);
      }
      return items;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async completeActivity(
    user: SecurityUserContext,
    activityId: string,
    opts: { completionNotes?: string; triggerNext?: boolean } = {}
  ) {
    requireDbOnline('activities.completeActivity');
    if (user.role === UserRole.CUSTOMER || user.role === 'Customer / Client' || user.role === 'Customer Account') {
      throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot complete internal CRM activities.' };
    }

    const result = await withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const found = await client.query(`SELECT * FROM crm_activities WHERE id = $1 AND tenant_id = $2 FOR UPDATE`, [
        activityId,
        user.tenantId,
      ]);
      if (found.rows.length === 0) {
        throw { status: 404, message: 'Activity not found.' };
      }

      const current = found.rows[0];
      if (current.status === 'completed') {
        throw { status: 409, code: 'ALREADY_COMPLETED', message: 'Activity is already completed.' };
      }

      const upd = await client.query(
        `UPDATE crm_activities
         SET status = 'completed',
             completion_notes = $1,
             completed_at = NOW(),
             completed_by_id = $2,
             updated_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [opts.completionNotes || null, user.id, activityId]
      );
      const completed = mapActivity(upd.rows[0]);

      // Log completion to Record Chatter
      await client.query(
        `INSERT INTO chatter_messages (
          tenant_id, entity_type, entity_id, author_id, author_name, author_role,
          message_type, visibility, body, metadata
        ) VALUES ($1,$2,$3,$4,$5,$6,'activity_log','internal',$7,$8)`,
        [
          user.tenantId,
          current.entity_type,
          current.entity_id,
          user.id,
          user.name,
          user.role,
          `Completed ${current.activity_type}: "${current.summary}"${opts.completionNotes ? ` — ${opts.completionNotes}` : ''}`,
          JSON.stringify({ activityId, action: 'completed' }),
        ]
      );

      // Auto-trigger next activity in plan if configured
      let nextActivity: ReturnType<typeof mapActivity> | null = null;
      if (current.plan_id && (current.auto_trigger_next || opts.triggerNext)) {
        const nextStepRes = await client.query(
          `SELECT * FROM activity_plan_steps
           WHERE plan_id = $1 AND tenant_id = $2 AND step_order > $3
           ORDER BY step_order ASC LIMIT 1`,
          [current.plan_id, user.tenantId, current.plan_step_order ?? 0]
        );
        if (nextStepRes.rows.length > 0) {
          const step = nextStepRes.rows[0];
          const nextDue = new Date(Date.now() + step.delay_days * 86400000);
          const nextRes = await client.query(
            `INSERT INTO crm_activities (
              tenant_id, entity_type, entity_id, activity_type, summary, notes,
              due_date, priority, status, assigned_to_id, assigned_to_name, created_by_id,
              plan_id, plan_step_order, auto_trigger_next
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,'normal','planned',$8,$9,$10,$11,$12,true)
            RETURNING *`,
            [
              user.tenantId,
              current.entity_type,
              current.entity_id,
              step.activity_type,
              step.summary,
              step.notes || null,
              nextDue.toISOString(),
              current.assigned_to_id,
              current.assigned_to_name,
              user.id,
              current.plan_id,
              step.step_order,
            ]
          );
          nextActivity = mapActivity(nextRes.rows[0]);
        }
      }

      const txData = { completed, nextActivity };
      const outboxEvent = await publishCrmEventInTx(client, {
        type: 'ACTIVITY_COMPLETED',
        organizationId: user.tenantId,
        data: txData,
        actor: { id: user.id, name: user.name, role: user.role },
      });

      return { txData, outboxEvent };
    });

    emitCrmEventAfterCommit(result.outboxEvent);

    return result.txData;
  }

  static async rescheduleActivity(user: SecurityUserContext, activityId: string, dueDate: string, notes?: string) {
    requireDbOnline('activities.rescheduleActivity');
    if (!dueDate) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'New dueDate is required.' };
    }

    const updated = await withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const res = await client.query(
        `UPDATE crm_activities
         SET due_date = $1, notes = COALESCE($2, notes), updated_at = NOW()
         WHERE id = $3 AND tenant_id = $4 AND status = 'planned'
         RETURNING *`,
        [new Date(dueDate).toISOString(), notes || null, activityId, user.tenantId]
      );
      if (res.rows.length === 0) {
        throw { status: 404, message: 'Planned activity not found.' };
      }
      const mapped = mapActivity(res.rows[0]);
      const outboxEvent = await publishCrmEventInTx(client, {
        type: 'ACTIVITY_RESCHEDULED',
        organizationId: user.tenantId,
        data: mapped,
        actor: { id: user.id, name: user.name, role: user.role },
      });
      return { updated: mapped, outboxEvent };
    });

    emitCrmEventAfterCommit(updated.outboxEvent);

    return updated.updated;
  }

  static async createActivityPlan(
    user: SecurityUserContext,
    input: {
      name: string;
      entityType?: string;
      description?: string;
      steps: { activityType: ActivityCategory; summary: string; delayDays: number; notes?: string }[];
    }
  ) {
    requireDbOnline('activities.createActivityPlan');
    if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.TEAM_LEAD]) {
      throw { status: 403, code: 'FORBIDDEN', message: 'Only Team Leads and above can create activity plans.' };
    }
    if (!input.name || !Array.isArray(input.steps) || input.steps.length === 0) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Plan name and at least one step are required.' };
    }

    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const planRes = await client.query(
        `INSERT INTO activity_plans (tenant_id, name, entity_type, description, created_by_id)
         VALUES ($1,$2,$3,$4,$5) RETURNING *`,
        [user.tenantId, input.name.trim(), input.entityType || 'lead', input.description || null, user.id]
      );
      const plan = planRes.rows[0];

      const savedSteps: any[] = [];
      for (let i = 0; i < input.steps.length; i++) {
        const s = input.steps[i];
        const stepRes = await client.query(
          `INSERT INTO activity_plan_steps (plan_id, tenant_id, step_order, activity_type, summary, delay_days, notes)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
          [plan.id, user.tenantId, i + 1, s.activityType, s.summary, s.delayDays ?? i + 1, s.notes || null]
        );
        savedSteps.push(stepRes.rows[0]);
      }

      return { ...plan, steps: savedSteps };
    });
  }

  static async listActivityPlans(user: SecurityUserContext) {
    requireDbOnline('activities.listActivityPlans');
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const plansRes = await client.query(
        `SELECT * FROM activity_plans WHERE tenant_id = $1 AND is_active = true ORDER BY created_at DESC`,
        [user.tenantId]
      );
      const stepsRes = await client.query(
        `SELECT * FROM activity_plan_steps WHERE tenant_id = $1 ORDER BY step_order ASC`,
        [user.tenantId]
      );
      const stepsByPlan = new Map<string, any[]>();
      for (const s of stepsRes.rows) {
        const arr = stepsByPlan.get(s.plan_id) || [];
        arr.push(s);
        stepsByPlan.set(s.plan_id, arr);
      }
      return plansRes.rows.map((p) => ({ ...p, steps: stepsByPlan.get(p.id) || [] }));
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async applyActivityPlan(
    user: SecurityUserContext,
    planId: string,
    entityType: string,
    entityId: string
  ) {
    requireDbOnline('activities.applyActivityPlan');
    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const stepsRes = await client.query(
        `SELECT * FROM activity_plan_steps WHERE plan_id = $1 AND tenant_id = $2 ORDER BY step_order ASC LIMIT 1`,
        [planId, user.tenantId]
      );
      if (stepsRes.rows.length === 0) {
        throw { status: 404, message: 'Activity plan or steps not found.' };
      }
      const first = stepsRes.rows[0];
      const dueDate = new Date(Date.now() + first.delay_days * 86400000);
      const ins = await client.query(
        `INSERT INTO crm_activities (
          tenant_id, entity_type, entity_id, activity_type, summary, notes,
          due_date, priority, status, assigned_to_id, assigned_to_name, created_by_id,
          plan_id, plan_step_order, auto_trigger_next
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,'normal','planned',$8,$9,$10,$11,$12,true)
        RETURNING *`,
        [
          user.tenantId,
          entityType,
          entityId,
          first.activity_type,
          first.summary,
          first.notes || null,
          dueDate.toISOString(),
          user.id,
          user.name,
          user.id,
          planId,
          first.step_order,
        ]
      );
      return mapActivity(ins.rows[0]);
    });
  }

  static async getDailyDashboard(user: SecurityUserContext) {
    const all = await this.listActivities(user, { assignedToId: user.id });
    const overdue = all.filter((a) => a.dueBucket === 'overdue');
    const today = all.filter((a) => a.dueBucket === 'today');
    const planned = all.filter((a) => a.dueBucket === 'planned');
    const completed = all.filter((a) => a.dueBucket === 'completed');
    return {
      overdue,
      today,
      planned,
      completed,
      counts: {
        overdue: overdue.length,
        today: today.length,
        planned: planned.length,
        completed: completed.length,
      },
    };
  }
}
