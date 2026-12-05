import crypto from 'crypto';
import { pool, withTransaction, requireDbOnline } from '../db/client.js';
import { crmEventBus, CrmDomainEvent, publishCrmEventInTx, emitCrmEventAfterCommit } from '../core/crmEventBus.js';
import { SecurityUserContext, UserRole, ROLE_HIERARCHY } from '../security/authorizationPolicy.js';

export const ALLOWED_TRIGGERS = new Set([
  'LEAD_CREATED',
  'LEAD_UPDATED',
  'LEAD_ASSIGNED',
  'DEAL_STAGE_CHANGED',
  'ACTIVITY_CREATED',
  'ACTIVITY_OVERDUE',
  'QUOTATION_CREATED',
  'QUOTATION_STATUS_CHANGED',
  'INBOUND_EMAIL_PROCESSED',
  'ON_TIME_DEAL_STALE',
  'ON_TIME_LEAD_STALE',
  'ON_TIME_ACTIVITY_OVERDUE',
]);

export const TIME_BASED_TRIGGERS = new Set([
  'ON_TIME_DEAL_STALE',
  'ON_TIME_LEAD_STALE',
  'ON_TIME_ACTIVITY_OVERDUE',
]);

export const ALLOWED_ACTIONS = new Set([
  'assign_lead',
  'change_owner',
  'create_activity',
  'schedule_followup',
  'update_field',
  'send_notification',
]);

const PERMITTED_LEAD_FIELDS = new Set(['status', 'notes', 'source']);
const PERMITTED_DEAL_FIELDS = new Set(['status', 'stage']);
const MAX_CORRELATION_DEPTH = 3;

export interface AutomationCondition {
  field: string;
  operator: 'equals' | 'contains' | 'gte' | 'lte';
  value: string | number;
}

export interface AutomationAction {
  type: 'assign_lead' | 'change_owner' | 'create_activity' | 'schedule_followup' | 'update_field' | 'send_notification';
  params: Record<string, any>;
}

function assertManagerOrLead(user: SecurityUserContext) {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.TEAM_LEAD]) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Team Lead, Sales Manager, or Admin role required to manage automation rules.' };
  }
}

function assertInternalUser(user: SecurityUserContext) {
  if ((ROLE_HIERARCHY[user.role] || 0) < ROLE_HIERARCHY[UserRole.BDE]) {
    throw { status: 403, code: 'FORBIDDEN', message: 'Customers cannot access automation rules.' };
  }
}

export function evaluateConditions(conditions: AutomationCondition[], payload: Record<string, any>): boolean {
  if (!Array.isArray(conditions) || conditions.length === 0) return true;
  for (const c of conditions) {
    if (c.field === 'delayHours') continue;
    const actual = payload?.[c.field];
    const actualStr = String(actual ?? '').trim().toLowerCase();
    const targetStr = String(c.value ?? '').trim().toLowerCase();
    if (c.operator === 'equals' && actualStr !== targetStr) return false;
    if (c.operator === 'contains' && !actualStr.includes(targetStr)) return false;
    if (c.operator === 'gte' && !(Number(actual ?? 0) >= Number(c.value ?? 0))) return false;
    if (c.operator === 'lte' && !(Number(actual ?? 0) <= Number(c.value ?? 0))) return false;
  }
  return true;
}

export function extractDelayHours(conditions: AutomationCondition[] | undefined, defaultHours: number): number {
  if (!Array.isArray(conditions)) return defaultHours;
  const cond = conditions.find((c) => c.field === 'delayHours');
  if (!cond) return defaultHours;
  const num = Number(cond.value);
  if (!Number.isFinite(num) || num < 0) return defaultHours;
  return Math.min(8760, num);
}

let listenerRegistered = false;
let schedulerTimer: NodeJS.Timeout | null = null;

export class AutomationService {
  static initEventListener() {
    if (listenerRegistered) return;
    listenerRegistered = true;
    crmEventBus.on('CRM_EVENT', (event: CrmDomainEvent) => {
      if (!event?.organizationId || !ALLOWED_TRIGGERS.has(String(event.type))) return;
      setImmediate(() => {
        this.processDomainEvent(event).catch((err) => {
          console.error('[AutomationService] Async event processing error:', err?.message || err);
        });
      });
    });
  }

  static async listRules(user: SecurityUserContext) {
    requireDbOnline('automation.listRules');
    assertInternalUser(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(`SELECT * FROM automation_rules WHERE tenant_id = $1 ORDER BY created_at DESC`, [user.tenantId]);
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async createRule(
    user: SecurityUserContext,
    input: {
      name: string;
      description?: string;
      triggerEvent: string;
      conditions?: AutomationCondition[];
      actions: AutomationAction[];
      maxExecutionsPerHour?: number;
      requiresHumanApproval?: boolean;
    }
  ) {
    requireDbOnline('automation.createRule');
    assertManagerOrLead(user);
    if (!input.name?.trim() || !ALLOWED_TRIGGERS.has(input.triggerEvent)) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'Valid rule name and supported triggerEvent are required.' };
    }
    if (!Array.isArray(input.actions) || input.actions.length === 0 || input.actions.some((a) => !ALLOWED_ACTIONS.has(a.type))) {
      throw { status: 400, code: 'VALIDATION_ERROR', message: 'At least one allowlisted action is required.' };
    }

    const id = `auto-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const res = await client.query(
        `INSERT INTO automation_rules (
          id, tenant_id, name, description, trigger_event, conditions, actions,
          is_active, max_executions_per_hour, requires_human_approval, created_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,true,$8,$9,$10) RETURNING *`,
        [
          id,
          user.tenantId,
          input.name.trim(),
          input.description || '',
          input.triggerEvent,
          JSON.stringify(input.conditions || []),
          JSON.stringify(input.actions),
          Math.max(1, Number(input.maxExecutionsPerHour || 60)),
          Boolean(input.requiresHumanApproval),
          user.id,
        ]
      );
      await client.query(
        `INSERT INTO automation_audit_history (tenant_id, rule_id, action, actor_id, actor_name, details)
         VALUES ($1,$2,'CREATED',$3,$4,$5)`,
        [user.tenantId, id, user.id, user.name, JSON.stringify({ triggerEvent: input.triggerEvent })]
      );
      return res.rows[0];
    });
  }

  static async updateRule(
    user: SecurityUserContext,
    ruleId: string,
    input: { isActive?: boolean; name?: string; conditions?: AutomationCondition[]; actions?: AutomationAction[] }
  ) {
    requireDbOnline('automation.updateRule');
    assertManagerOrLead(user);
    return withTransaction(async (client) => {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [user.tenantId]);
      const cur = await client.query(`SELECT * FROM automation_rules WHERE id = $1 AND tenant_id = $2`, [ruleId, user.tenantId]);
      if (cur.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Automation rule not found.' };
      const r = cur.rows[0];
      const upd = await client.query(
        `UPDATE automation_rules
         SET is_active = $1, name = $2, conditions = $3, actions = $4, updated_at = CURRENT_TIMESTAMP
         WHERE id = $5 AND tenant_id = $6 RETURNING *`,
        [
          input.isActive ?? r.is_active,
          input.name?.trim() || r.name,
          JSON.stringify(input.conditions ?? r.conditions),
          JSON.stringify(input.actions ?? r.actions),
          ruleId,
          user.tenantId,
        ]
      );
      await client.query(
        `INSERT INTO automation_audit_history (tenant_id, rule_id, action, actor_id, actor_name, details)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [user.tenantId, ruleId, input.isActive !== undefined ? 'TOGGLED' : 'UPDATED', user.id, user.name, JSON.stringify(input)]
      );
      return upd.rows[0];
    });
  }

  static async listExecutions(user: SecurityUserContext) {
    requireDbOnline('automation.listExecutions');
    assertInternalUser(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT e.*, r.name AS rule_name
         FROM automation_executions e
         JOIN automation_rules r ON r.id = e.rule_id
         WHERE e.tenant_id = $1
         ORDER BY e.executed_at DESC
         LIMIT 100`,
        [user.tenantId]
      );
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async listAuditHistory(user: SecurityUserContext) {
    requireDbOnline('automation.listAuditHistory');
    assertInternalUser(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(
        `SELECT * FROM automation_audit_history WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 100`,
        [user.tenantId]
      );
      return res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async dryRunRule(user: SecurityUserContext, ruleId: string, samplePayload: Record<string, any>) {
    requireDbOnline('automation.dryRunRule');
    assertInternalUser(user);
    const client = await pool.connect();
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const res = await client.query(`SELECT * FROM automation_rules WHERE id = $1 AND tenant_id = $2`, [ruleId, user.tenantId]);
      if (res.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Automation rule not found.' };
      const rule = res.rows[0];
      const matched = evaluateConditions(rule.conditions || [], samplePayload);
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        dryRun: true,
        conditionsMatched: matched,
        plannedActions: matched ? rule.actions : [],
      };
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }
  }

  static async processDomainEvent(event: CrmDomainEvent) {
    const tenantId = event.organizationId;
    const depth = Number(event.data?.__automationDepth || 0);
    const originRuleId = event.data?.__originRuleId || null;

    const client = await pool.connect();
    let rules: any[] = [];
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantId]);
      const res = await client.query(
        `SELECT * FROM automation_rules WHERE tenant_id = $1 AND trigger_event = $2 AND is_active = true`,
        [tenantId, event.type]
      );
      rules = res.rows;
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }

    const flatPayload: Record<string, any> = {
      ...(event.data || {}),
      entityType: event.entity?.type,
      entityId: event.entity?.id,
    };

    for (const rule of rules) {
      if (!evaluateConditions(rule.conditions || [], flatPayload)) continue;
      const idempotencyKey = `${rule.id}:${event.id}`;
      const inferredType =
        event.entity?.type ||
        (String(event.type).startsWith('LEAD_')
          ? 'lead'
          : String(event.type).startsWith('DEAL_')
          ? 'deal'
          : String(event.type).startsWith('QUOTATION_')
          ? 'quotation'
          : String(event.type).startsWith('ACTIVITY_')
          ? 'activity'
          : null);
      const inferredId = event.entity?.id || flatPayload.leadId || flatPayload.dealId || flatPayload.id || null;
      await this.executeSingleRule(tenantId, rule, {
        idempotencyKey,
        triggerEvent: String(event.type),
        entityType: inferredType,
        entityId: inferredId,
        payload: flatPayload,
        depth,
        originRuleId,
      });
    }
  }

  static async executeSingleRule(
    tenantId: string,
    rule: any,
    ctx: {
      idempotencyKey: string;
      triggerEvent: string;
      entityType: string | null;
      entityId: string | null;
      payload: Record<string, any>;
      depth: number;
      originRuleId: string | null;
      isRetry?: boolean;
      existingExecutionId?: string;
    }
  ) {
    // Loop prevention
    if (ctx.depth >= MAX_CORRELATION_DEPTH || (ctx.originRuleId && ctx.originRuleId === rule.id)) {
      const lClient = await pool.connect();
      try {
        await lClient.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantId]);
        await lClient.query(
          `INSERT INTO automation_executions (
            tenant_id, rule_id, idempotency_key, trigger_event, entity_type, entity_id, payload, status, error_message, correlation_depth
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,'SKIPPED_LOOP','Loop prevention triggered (max depth or self-retrigger)',$8)
          ON CONFLICT (tenant_id, idempotency_key) DO NOTHING`,
          [tenantId, rule.id, ctx.idempotencyKey, ctx.triggerEvent, ctx.entityType, ctx.entityId, JSON.stringify(ctx.payload), ctx.depth]
        );
      } finally {
        await lClient.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
        lClient.release();
      }
      return { status: 'SKIPPED_LOOP' };
    }

    // Human approval gate if configured
    if (rule.requires_human_approval && !ctx.isRetry) {
      const aClient = await pool.connect();
      try {
        await aClient.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantId]);
        await aClient.query(
          `INSERT INTO automation_executions (
            tenant_id, rule_id, idempotency_key, trigger_event, entity_type, entity_id, payload, status, correlation_depth
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,'PENDING_APPROVAL',$8)
          ON CONFLICT (tenant_id, idempotency_key) DO NOTHING`,
          [tenantId, rule.id, ctx.idempotencyKey, ctx.triggerEvent, ctx.entityType, ctx.entityId, JSON.stringify(ctx.payload), ctx.depth]
        );
      } finally {
        await aClient.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
        aClient.release();
      }
      return { status: 'PENDING_APPROVAL' };
    }

    try {
      const executed = await withTransaction(async (client) => {
        await client.query(`SELECT set_config('app.current_tenant_id', $1, true)`, [tenantId]);

        if (!ctx.isRetry) {
          const dup = await client.query(
            `SELECT id FROM automation_executions WHERE tenant_id = $1 AND idempotency_key = $2`,
            [tenantId, ctx.idempotencyKey]
          );
          if (dup.rows.length > 0) {
            return { duplicate: true, actionsExecuted: [] };
          }
        }

        // Execution limit check (hourly)
        const rateRes = await client.query(
          `SELECT COUNT(*)::int AS cnt FROM automation_executions
           WHERE tenant_id = $1 AND rule_id = $2 AND status = 'SUCCESS'
             AND executed_at > NOW() - INTERVAL '1 hour'`,
          [tenantId, rule.id]
        );
        if (rateRes.rows[0].cnt >= Number(rule.max_executions_per_hour || 60)) {
          throw new Error(`Hourly execution limit (${rule.max_executions_per_hour}) reached for rule ${rule.name}`);
        }

        if (ctx.payload?.simulateFailure && !ctx.isRetry) {
          throw new Error('Simulated automation action failure for retry verification.');
        }

        const actionsExecuted: any[] = [];
        for (const act of (rule.actions || []) as AutomationAction[]) {
          if (act.type === 'create_activity' || act.type === 'schedule_followup') {
            const entType = ctx.entityType || 'lead';
            const entId = ctx.entityId;
            if (entId) {
              const due = new Date(Date.now() + Number(act.params?.daysOffset || 1) * 86400000);
              await client.query(
                `INSERT INTO crm_activities (
                  tenant_id, entity_type, entity_id, activity_type, summary, notes, due_date, status,
                  assigned_to_id, assigned_to_name, created_by_id
                ) VALUES ($1,$2,$3,$4,$5,$6,$7,'planned',$8,$9,'system-automation')`,
                [
                  tenantId,
                  entType,
                  entId,
                  act.params?.activityType || 'task',
                  act.params?.summary || `Automated follow-up (${rule.name})`,
                  act.params?.notes || 'Created by Automation Rule Engine',
                  due.toISOString(),
                  ctx.payload?.assignedToId || ctx.payload?.ownerId || 'system-automation',
                  ctx.payload?.assignedToName || 'Automation Engine',
                ]
              );
              actionsExecuted.push({ type: act.type, entityType: entType, entityId: entId });
            }
          } else if (act.type === 'update_field' && ctx.entityId) {
            const field = String(act.params?.field || '');
            const val = act.params?.value;
            if (ctx.entityType === 'lead' && PERMITTED_LEAD_FIELDS.has(field)) {
              await client.query(`UPDATE leads SET ${field} = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND tenant_id = $3`, [val, ctx.entityId, tenantId]);
              actionsExecuted.push({ type: act.type, field, value: val });
            } else if (ctx.entityType === 'deal' && PERMITTED_DEAL_FIELDS.has(field)) {
              await client.query(`UPDATE deals SET ${field} = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND tenant_id = $3`, [val, ctx.entityId, tenantId]);
              actionsExecuted.push({ type: act.type, field, value: val });
            }
          } else if ((act.type === 'assign_lead' || act.type === 'change_owner') && ctx.entityType === 'lead' && ctx.entityId && act.params?.targetUserId) {
            const uRes = await client.query(`SELECT id, name FROM users WHERE id = $1 AND (tenant_id = $2 OR organization_id = $2) LIMIT 1`, [act.params.targetUserId, tenantId]);
            if (uRes.rows.length > 0) {
              await client.query(`UPDATE leads SET owner_id = $1, assigned_to = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 AND tenant_id = $4`, [uRes.rows[0].id, uRes.rows[0].name, ctx.entityId, tenantId]);
              actionsExecuted.push({ type: act.type, newOwnerId: uRes.rows[0].id });
            }
          } else if (act.type === 'send_notification') {
            actionsExecuted.push({ type: 'send_notification', message: act.params?.message || `Rule '${rule.name}' triggered` });
          }
        }

        if (ctx.isRetry && ctx.existingExecutionId) {
          await client.query(
            `UPDATE automation_executions
             SET status = 'SUCCESS', actions_executed = $1, error_message = NULL, retry_count = retry_count + 1, executed_at = CURRENT_TIMESTAMP
             WHERE id = $2 AND tenant_id = $3`,
            [JSON.stringify(actionsExecuted), ctx.existingExecutionId, tenantId]
          );
        } else {
          await client.query(
            `INSERT INTO automation_executions (
              tenant_id, rule_id, idempotency_key, trigger_event, entity_type, entity_id, payload, status, actions_executed, correlation_depth
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,'SUCCESS',$8,$9)`,
            [tenantId, rule.id, ctx.idempotencyKey, ctx.triggerEvent, ctx.entityType, ctx.entityId, JSON.stringify(ctx.payload), JSON.stringify(actionsExecuted), ctx.depth + 1]
          );
        }

        const outboxEvent = await publishCrmEventInTx(client, {
          type: 'NOTIFICATION',
          organizationId: tenantId,
          actor: { id: 'system-automation', name: 'Automation Engine', role: 'System' },
          entity: ctx.entityType && ctx.entityId ? { type: ctx.entityType, id: ctx.entityId } : undefined,
          data: { ruleId: rule.id, ruleName: rule.name, actionsExecuted, __automationDepth: ctx.depth + 1, __originRuleId: rule.id },
          message: `Automation '${rule.name}' executed (${actionsExecuted.length} action(s))`,
        });

        return { duplicate: false, actionsExecuted, outboxEvent };
      });

      if (!executed.duplicate && executed.outboxEvent) {
        emitCrmEventAfterCommit(executed.outboxEvent);
      }

      return { status: executed.duplicate ? 'DUPLICATE_SKIPPED' : 'SUCCESS', actionsExecuted: executed.actionsExecuted };
    } catch (err: any) {
      const fClient = await pool.connect();
      try {
        await fClient.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantId]);
        if (ctx.isRetry && ctx.existingExecutionId) {
          await fClient.query(
            `UPDATE automation_executions SET error_message = $1, retry_count = retry_count + 1, executed_at = CURRENT_TIMESTAMP WHERE id = $2 AND tenant_id = $3`,
            [err?.message || 'Execution failed', ctx.existingExecutionId, tenantId]
          );
        } else {
          await fClient.query(
            `INSERT INTO automation_executions (
              tenant_id, rule_id, idempotency_key, trigger_event, entity_type, entity_id, payload, status, error_message, correlation_depth
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,'FAILED',$8,$9)
            ON CONFLICT (tenant_id, idempotency_key) DO NOTHING`,
            [tenantId, rule.id, ctx.idempotencyKey, ctx.triggerEvent, ctx.entityType, ctx.entityId, JSON.stringify(ctx.payload), err?.message || 'Execution failed', ctx.depth]
          );
        }
      } finally {
        await fClient.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
        fClient.release();
      }
      return { status: 'FAILED', error: err?.message };
    }
  }

  static async retryExecution(user: SecurityUserContext, executionId: string) {
    requireDbOnline('automation.retryExecution');
    assertManagerOrLead(user);
    const client = await pool.connect();
    let execRow: any;
    let ruleRow: any;
    try {
      await client.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [user.tenantId]);
      const eRes = await client.query(`SELECT * FROM automation_executions WHERE id = $1 AND tenant_id = $2`, [executionId, user.tenantId]);
      if (eRes.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Execution record not found.' };
      execRow = eRes.rows[0];
      const rRes = await client.query(`SELECT * FROM automation_rules WHERE id = $1 AND tenant_id = $2`, [execRow.rule_id, user.tenantId]);
      if (rRes.rows.length === 0) throw { status: 404, code: 'NOT_FOUND', message: 'Associated rule not found.' };
      ruleRow = rRes.rows[0];
    } finally {
      await client.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      client.release();
    }

    const res = await this.executeSingleRule(user.tenantId, ruleRow, {
      idempotencyKey: execRow.idempotency_key,
      triggerEvent: execRow.trigger_event,
      entityType: execRow.entity_type,
      entityId: execRow.entity_id,
      payload: { ...(execRow.payload || {}), simulateFailure: false },
      depth: execRow.correlation_depth || 0,
      originRuleId: null,
      isRetry: true,
      existingExecutionId: executionId,
    });
    return res;
  }

  /**
   * Evaluates time-based (on_time) automation rules for a single tenant under RLS.
   */
  static async evaluateTimeTriggersForTenant(
    tenantId: string,
    options: { now?: Date; user?: SecurityUserContext } = {}
  ): Promise<{ rulesEvaluated: number; executionsTriggered: number }> {
    requireDbOnline('automation.evaluateTimeTriggersForTenant');
    if (options.user) {
      assertManagerOrLead(options.user);
    }
    const now = options.now || new Date();
    const dayBucket = now.toISOString().slice(0, 10);

    const rules: any[] = [];
    const rClient = await pool.connect();
    try {
      await rClient.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantId]);
      const rRes = await rClient.query(
        `SELECT * FROM automation_rules
         WHERE tenant_id = $1 AND is_active = true
           AND trigger_event IN ('ON_TIME_DEAL_STALE', 'ON_TIME_LEAD_STALE', 'ON_TIME_ACTIVITY_OVERDUE')`,
        [tenantId]
      );
      rules.push(...rRes.rows);
    } finally {
      await rClient.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
      rClient.release();
    }

    if (rules.length === 0) {
      return { rulesEvaluated: 0, executionsTriggered: 0 };
    }

    let executionsTriggered = 0;
    for (const rule of rules) {
      const conditions: AutomationCondition[] = Array.isArray(rule.conditions) ? rule.conditions : [];
      const defaultHours =
        rule.trigger_event === 'ON_TIME_DEAL_STALE'
          ? 72
          : rule.trigger_event === 'ON_TIME_LEAD_STALE'
            ? 48
            : 0;
      const delayHours = extractDelayHours(conditions, defaultHours);
      const cutoffIso = new Date(now.getTime() - delayHours * 3600 * 1000).toISOString();

      let candidates: Array<{ entityType: string; entityId: string; payload: Record<string, any> }> = [];
      const qClient = await pool.connect();
      try {
        await qClient.query(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantId]);
        if (rule.trigger_event === 'ON_TIME_DEAL_STALE') {
          const dRes = await qClient.query(
            `SELECT id, title, stage, status, value, owner_id, updated_at
             FROM deals
             WHERE (organization_id = $1 OR tenant_id = $1)
               AND COALESCE(status, 'Open') NOT IN ('Won', 'Lost', 'Closed Won', 'Closed Lost', 'Inactive')
               AND updated_at <= $2::timestamptz
             LIMIT 50`,
            [tenantId, cutoffIso]
          );
          candidates = dRes.rows.map((r) => ({
            entityType: 'deal',
            entityId: r.id,
            payload: {
              dealId: r.id,
              title: r.title,
              stage: r.stage,
              status: r.status,
              value: Number(r.value || 0),
              ownerId: r.owner_id,
              delayHours,
            },
          }));
        } else if (rule.trigger_event === 'ON_TIME_LEAD_STALE') {
          const lRes = await qClient.query(
            `SELECT id, name, company, status, source, score, assigned_to, owner_id, updated_at
             FROM leads
             WHERE (organization_id = $1 OR tenant_id = $1)
               AND COALESCE(status, 'New') NOT IN ('Converted', 'CONVERTED', 'Lost', 'Disqualified', 'Inactive')
               AND updated_at <= $2::timestamptz
             LIMIT 50`,
            [tenantId, cutoffIso]
          );
          candidates = lRes.rows.map((r) => ({
            entityType: 'lead',
            entityId: r.id,
            payload: {
              leadId: r.id,
              name: r.name,
              company: r.company,
              status: r.status,
              source: r.source,
              score: Number(r.score || 0),
              assignedTo: r.assigned_to || r.owner_id,
              delayHours,
            },
          }));
        } else if (rule.trigger_event === 'ON_TIME_ACTIVITY_OVERDUE') {
          const aRes = await qClient.query(
            `SELECT id, entity_type, entity_id, activity_type, summary, due_date, assigned_to_id
             FROM crm_activities
             WHERE tenant_id = $1
               AND status = 'planned'
               AND due_date <= $2::timestamptz
             LIMIT 50`,
            [tenantId, cutoffIso]
          );
          candidates = aRes.rows.map((r) => ({
            entityType: r.entity_type || 'activity',
            entityId: r.entity_id || r.id,
            payload: {
              activityId: r.id,
              activityType: r.activity_type,
              summary: r.summary,
              dueDate: r.due_date,
              assignedToId: r.assigned_to_id,
              delayHours,
            },
          }));
        }
      } finally {
        await qClient.query(`SELECT set_config('app.current_tenant_id', '', false)`).catch(() => {});
        qClient.release();
      }

      for (const cand of candidates) {
        if (!evaluateConditions(conditions, cand.payload)) continue;
        const result = await this.executeSingleRule(tenantId, rule, {
          idempotencyKey: `time:${rule.id}:${cand.entityId}:${dayBucket}`,
          triggerEvent: rule.trigger_event,
          entityType: cand.entityType,
          entityId: cand.entityId,
          payload: cand.payload,
          depth: 0,
          originRuleId: null,
        });
        if (result?.status === 'SUCCESS' || result?.status === 'PENDING_APPROVAL') {
          executionsTriggered++;
        }
      }
    }

    return { rulesEvaluated: rules.length, executionsTriggered };
  }

  static async runScheduledSweep(now: Date = new Date()): Promise<void> {
    try {
      const orgRes = await pool.query(`SELECT id FROM organizations WHERE UPPER(status) = 'ACTIVE'`);
      for (const row of orgRes.rows) {
        if (!row?.id) continue;
        await this.evaluateTimeTriggersForTenant(String(row.id), { now }).catch((err) => {
          console.error('[AutomationService] Scheduled sweep error:', err?.message || err);
        });
      }
    } catch (err: any) {
      console.error('[AutomationService] Failed loading organizations for scheduled sweep:', err?.message || err);
    }
  }

  static startTimeScheduler(intervalMs: number = 60_000): void {
    if (schedulerTimer) return;
    schedulerTimer = setInterval(() => {
      void this.runScheduledSweep();
    }, intervalMs);
    schedulerTimer.unref();
  }

  static stopTimeScheduler(): void {
    if (schedulerTimer) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
  }
}
