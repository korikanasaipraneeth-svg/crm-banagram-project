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

let listenerRegistered = false;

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
}
