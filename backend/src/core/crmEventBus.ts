import { EventEmitter } from 'events';
import crypto from 'crypto';
import type pg from 'pg';
import { pool, isDbOnline } from '../db/client.js';
import { logger } from '../logging/logger.js';
import { ObservabilityService } from '../observability/observabilityService.js';

// Central Domain Event Bus for ARSP CRM with Sequencing and Outbox Buffer
export const crmEventBus = new EventEmitter();
crmEventBus.setMaxListeners(300);

export type CrmEventType =
  | 'LEAD_CREATED'
  | 'LEAD_UPDATED'
  | 'LEAD_CONVERTED'
  | 'LEAD_DELETED'
  | 'DEAL_CREATED'
  | 'DEAL_UPDATED'
  | 'DEAL_WON'
  | 'DEAL_LOST'
  | 'DEAL_STAGE_CHANGED'
  | 'CUSTOMER_CREATED'
  | 'CUSTOMER_UPDATED'
  | 'CUSTOMER_HEALTH_UPDATED'
  | 'ORDER_CREATED'
  | 'ORDER_UPDATED'
  | 'ORDER_FULFILLED'
  | 'INVOICE_CREATED'
  | 'INVOICE_PAID'
  | 'PAYMENT_RECEIVED'
  | 'TICKET_CREATED'
  | 'TICKET_UPDATED'
  | 'TICKET_RESOLVED'
  | 'TICKET_ESCALATED'
  | 'TASK_CREATED'
  | 'TASK_UPDATED'
  | 'TASK_COMPLETED'
  | 'APPROVAL_SUBMITTED'
  | 'APPROVAL_ACTIONED'
  | 'APPROVAL_REQUESTED'
  | 'DATA_QUALITY_MERGED'
  | 'NOTIFICATION'
  | 'AUDIT_LOG';

export interface CrmDomainEvent {
  seq: number;
  id: string;
  type: CrmEventType | string;
  timestamp: string;
  organizationId: string;
  actor: {
    id: string;
    name: string;
    role: string;
    email?: string;
  };
  entity?: {
    type: string;
    id: string;
    name?: string;
  };
  data: Record<string, any>;
  affectedRoles?: string[];
  message?: string;
}

// Registry for role-specific SSE emitters to bridge events
const roleEmitters: Array<{ name: string; emitter: EventEmitter }> = [];

export const registerRoleEmitter = (name: string, emitter: EventEmitter) => {
  if (!roleEmitters.some(r => r.name === name)) {
    roleEmitters.push({ name, emitter });
  }
};

// Global Monotonic Sequence Counter and Outbox Ring Buffer
let globalSequence = 1;
const EVENT_OUTBOX_BUFFER: CrmDomainEvent[] = [];
const MAX_BUFFER_SIZE = 1000;

/**
 * Retrieves past events that occurred after a given sequence number.
 * Supports SSE client recovery with Last-Event-ID header.
 */
export const getEventsSince = (lastSeq: number, organizationId?: string): CrmDomainEvent[] => {
  return EVENT_OUTBOX_BUFFER.filter(e => {
    const isNewer = e.seq > lastSeq;
    if (!isNewer) return false;
    if (organizationId && e.organizationId !== organizationId && organizationId !== 'global') {
      return false;
    }
    return true;
  });
};

export const SYSTEM_WIDE_EVENT_TYPES = new Set<string>([
  'SYSTEM_HEALTH',
  'SYSTEM_STARTUP',
  'SYSTEM_SHUTDOWN',
]);

export const WEBHOOK_ELIGIBLE_EVENT_TYPES = new Set<string>([
  'LEAD_CREATED',
  'LEAD_UPDATED',
  'LEAD_CONVERTED',
  'LEAD_DELETED',
  'LEAD_MERGED',
  'LEAD_ASSIGNED',
  'LEAD_SCORE_UPDATED',
  'DEAL_CREATED',
  'DEAL_UPDATED',
  'DEAL_WON',
  'DEAL_LOST',
  'DEAL_STAGE_CHANGED',
  'DEAL_STAGE_UPDATED',
  'QUOTATION_CREATED',
  'QUOTATION_UPDATED',
  'CUSTOMER_CREATED',
  'CUSTOMER_UPDATED',
  'CUSTOMER_HEALTH_UPDATED',
  'ORDER_CREATED',
  'ORDER_UPDATED',
  'ORDER_FULFILLED',
  'INVOICE_CREATED',
  'INVOICE_PAID',
  'PAYMENT_RECEIVED',
  'TICKET_CREATED',
  'TICKET_UPDATED',
  'TICKET_RESOLVED',
  'TICKET_ESCALATED',
  'TICKET_DELETED',
  'APPROVAL_SUBMITTED',
  'APPROVAL_ACTIONED',
  'APPROVAL_REQUESTED',
  'RENEWAL_AT_RISK',
  'DATA_QUALITY_MERGED',
  'INBOUND_EMAIL_PROCESSED',
]);

const VALID_TENANT_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{1,127}$/;
const RESERVED_PSEUDO_TENANTS = new Set(['global', 'system', 'null', 'undefined', 'none']);

export type TenantValidationResult =
  | { valid: true; isSystemWide: boolean; organizationId: string }
  | { valid: false; reason: 'missing_tenant' | 'invalid_tenant' };

export const validateTenantIdentity = (
  rawOrganizationId: unknown,
  eventType: string
): TenantValidationResult => {
  if (SYSTEM_WIDE_EVENT_TYPES.has(eventType)) {
    if (
      rawOrganizationId === undefined ||
      rawOrganizationId === null ||
      (typeof rawOrganizationId === 'string' &&
        (rawOrganizationId.trim() === '' || rawOrganizationId.trim().toLowerCase() === 'system'))
    ) {
      return { valid: true, isSystemWide: true, organizationId: 'system' };
    }
  }

  if (rawOrganizationId === undefined || rawOrganizationId === null) {
    return { valid: false, reason: 'missing_tenant' };
  }

  if (typeof rawOrganizationId !== 'string') {
    return { valid: false, reason: 'invalid_tenant' };
  }

  const trimmed = rawOrganizationId.trim();
  if (trimmed === '') {
    return { valid: false, reason: 'missing_tenant' };
  }

  if (RESERVED_PSEUDO_TENANTS.has(trimmed.toLowerCase()) || !VALID_TENANT_ID_RE.test(trimmed)) {
    return { valid: false, reason: 'invalid_tenant' };
  }

  return { valid: true, isSystemWide: false, organizationId: trimmed };
};

const classifyOutboxErrorCode = (err: any): string => {
  if (typeof err?.code === 'string' && /^[A-Za-z0-9_:-]{1,40}$/.test(err.code)) {
    return err.code;
  }
  if (typeof err?.name === 'string' && /^[A-Za-z0-9_:-]{1,40}$/.test(err.name)) {
    return err.name;
  }
  return 'OUTBOX_PERSISTENCE_ERROR';
};

export interface OutboxPersistenceHooks {
  isDbOnline: () => boolean;
  query: (text: string, values?: any[]) => Promise<any>;
}

let outboxPersistenceHooks: OutboxPersistenceHooks = {
  isDbOnline: () => isDbOnline(),
  query: (text: string, values?: any[]) => pool.query(text, values),
};

export const setOutboxPersistenceHooksForTesting = (hooks?: Partial<OutboxPersistenceHooks> | null): void => {
  if (!hooks) {
    outboxPersistenceHooks = {
      isDbOnline: () => isDbOnline(),
      query: (text: string, values?: any[]) => pool.query(text, values),
    };
    return;
  }
  outboxPersistenceHooks = {
    isDbOnline: hooks.isDbOnline ?? (() => isDbOnline()),
    query: hooks.query ?? ((text: string, values?: any[]) => pool.query(text, values)),
  };
};

const OUTBOX_INSERT_SQL = `INSERT INTO crm_event_outbox (id, type, organization_id, actor, entity, data, affected_roles, message, created_at)
       VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6::jsonb, $7::jsonb, $8, $9)
       ON CONFLICT (id) DO NOTHING`;

const buildFullDomainEvent = (
  eventInput: Partial<CrmDomainEvent> & { type: CrmEventType | string; data?: Record<string, any> },
  organizationId: string
): CrmDomainEvent => {
  const currentSeq = globalSequence++;
  const uniqueSuffix = crypto.randomBytes(3).toString('hex');
  return {
    seq: currentSeq,
    id: eventInput.id || `evt-${Date.now()}-${uniqueSuffix}`,
    type: eventInput.type,
    timestamp: eventInput.timestamp || new Date().toISOString(),
    organizationId,
    actor: eventInput.actor || { id: 'system', name: 'CRM System', role: 'System' },
    entity: eventInput.entity,
    data: eventInput.data || {},
    affectedRoles: eventInput.affectedRoles,
    message: eventInput.message,
  };
};

const toOutboxInsertParams = (fullEvent: CrmDomainEvent): any[] => [
  fullEvent.id,
  fullEvent.type,
  fullEvent.organizationId,
  JSON.stringify(fullEvent.actor || {}),
  fullEvent.entity ? JSON.stringify(fullEvent.entity) : null,
  JSON.stringify(fullEvent.data || {}),
  fullEvent.affectedRoles ? JSON.stringify(fullEvent.affectedRoles) : null,
  fullEvent.message || null,
  fullEvent.timestamp,
];

const dispatchInMemoryEvent = (fullEvent: CrmDomainEvent): void => {
  // Add to outbox ring buffer
  EVENT_OUTBOX_BUFFER.push(fullEvent);
  if (EVENT_OUTBOX_BUFFER.length > MAX_BUFFER_SIZE) {
    EVENT_OUTBOX_BUFFER.shift();
  }

  // 1. Emit on central bus
  crmEventBus.emit('CRM_EVENT', fullEvent);
  crmEventBus.emit(fullEvent.type, fullEvent);

  // 2. Broadcast to all registered role emitters
  for (const { name, emitter } of roleEmitters) {
    try {
      emitter.emit('update', fullEvent);
      emitter.emit('event', fullEvent);
      emitter.emit(fullEvent.type, fullEvent);

      // Role-specific SSE channels
      emitter.emit('executive-update', fullEvent);
      emitter.emit('sales-update', fullEvent);
      emitter.emit('customer-update', fullEvent);
      emitter.emit('dept-update', fullEvent);
      emitter.emit('department-update', fullEvent);
      emitter.emit('regional-update', fullEvent);
      emitter.emit('org-update', fullEvent);
      emitter.emit('orgadmin-update', fullEvent);
      emitter.emit('platform_event', fullEvent);
      emitter.emit('team-update', fullEvent);

      // Team Lead granular channels
      if (fullEvent.type === 'TASK_CREATED') emitter.emit('task:created', fullEvent.data);
      if (fullEvent.type === 'TASK_UPDATED' || fullEvent.type === 'TASK_COMPLETED') emitter.emit('task:updated', fullEvent.data);
      if (fullEvent.type === 'LEAD_UPDATED' || fullEvent.type === 'LEAD_CONVERTED') emitter.emit('lead:reassigned', fullEvent.data);
      if (fullEvent.type === 'APPROVAL_ACTIONED') emitter.emit('approval:actioned', fullEvent.data);
      if (fullEvent.type === 'AUDIT_LOG') emitter.emit('audit:logged', fullEvent.data);
    } catch (err: any) {
      logger.error('Failed dispatching CRM event to role emitter', {
        operation: 'dispatchInMemoryEvent',
        emitterName: name,
        eventType: fullEvent.type,
        errorCode: classifyOutboxErrorCode(err),
      });
    }
  }
};

/**
 * Emits a transactionally persisted event to in-memory listeners strictly after transaction commit.
 */
export const emitCrmEventAfterCommit = (fullEvent: CrmDomainEvent): CrmDomainEvent => {
  dispatchInMemoryEvent(fullEvent);
  return fullEvent;
};

/**
 * Transactionally persists a domain event to `crm_event_outbox` using the caller's PostgreSQL client.
 * Does NOT use the global pool, does NOT start/commit a transaction, and does NOT emit in-memory pre-commit.
 */
export const publishCrmEventInTx = async (
  client: Pick<pg.PoolClient, 'query'>,
  evt: Partial<CrmDomainEvent> & {
    type: CrmEventType | string;
    organizationId: string;
    data?: Record<string, any>;
    actor?: { id: string; name: string; role: string; email?: string };
  }
): Promise<CrmDomainEvent> => {
  ObservabilityService.recordOutboxPublishAttempt();

  const validation = validateTenantIdentity(evt?.organizationId, evt?.type);
  if (!validation.valid) {
    if (validation.reason === 'missing_tenant') {
      ObservabilityService.recordOutboxMissingTenant();
    } else {
      ObservabilityService.recordOutboxInvalidTenant();
    }
    logger.warn('Transactional CRM event rejected due to invalid tenant identity', {
      operation: 'publishCrmEventInTx',
      eventType: evt?.type || 'UNKNOWN',
      reason: validation.reason,
    });
    const err = new Error(
      validation.reason === 'missing_tenant'
        ? `Tenant identity is required for transactional CRM event '${evt?.type}'.`
        : `Invalid tenant identity for transactional CRM event '${evt?.type}'.`
    );
    (err as any).code =
      validation.reason === 'missing_tenant' ? 'TENANT_IDENTITY_REQUIRED' : 'INVALID_TENANT_IDENTITY';
    throw err;
  }

  if (validation.isSystemWide) {
    return buildFullDomainEvent(evt, 'system');
  }

  const fullEvent = buildFullDomainEvent(evt, validation.organizationId);

  try {
    await client.query(OUTBOX_INSERT_SQL, toOutboxInsertParams(fullEvent));
    ObservabilityService.recordOutboxPersistenceSuccess('tx');
    return fullEvent;
  } catch (err: any) {
    const errorCode = classifyOutboxErrorCode(err);
    ObservabilityService.recordOutboxPersistenceFailure('tx');
    logger.error('Transactional CRM outbox insert failed', {
      operation: 'publishCrmEventInTx',
      eventType: fullEvent.type,
      errorCode,
    });
    throw err;
  }
};

/**
 * Publish a domain event across the CRM architecture (non-transactional path).
 * Assigns a monotonic sequence number, validates tenant identity, persists best-effort to outbox,
 * and broadcasts to in-memory SSE/automation listeners.
 */
export const publishCrmEvent = (
  eventOrType: (Partial<CrmDomainEvent> & { type: CrmEventType | string; organizationId?: string; data?: Record<string, any>; actor?: { id: string; name: string; role: string; email?: string } }) | string,
  maybeData?: any,
  maybeOrgId?: string,
  maybeActor?: any
): CrmDomainEvent | null => {
  ObservabilityService.recordOutboxPublishAttempt();

  let event: any;
  if (typeof eventOrType === 'string') {
    event = {
      type: eventOrType,
      data: maybeData || {},
      organizationId: maybeOrgId,
      actor: maybeActor || { id: 'system', name: 'CRM System', role: 'System' },
    };
  } else {
    event = {
      ...eventOrType,
      organizationId: eventOrType.organizationId,
      actor: eventOrType.actor || { id: 'system', name: 'CRM System', role: 'System' },
      data: eventOrType.data || {},
    };
  }

  const validation = validateTenantIdentity(event.organizationId, event.type);
  if (!validation.valid) {
    if (validation.reason === 'missing_tenant') {
      ObservabilityService.recordOutboxMissingTenant();
    } else {
      ObservabilityService.recordOutboxInvalidTenant();
    }
    logger.warn('CRM event rejected due to missing or invalid tenant identity', {
      operation: 'publishCrmEvent',
      eventType: event.type || 'UNKNOWN',
      reason: validation.reason,
      webhookEligible: WEBHOOK_ELIGIBLE_EVENT_TYPES.has(event.type),
    });
    return null;
  }

  const fullEvent = buildFullDomainEvent(event, validation.organizationId);

  // Persist to PostgreSQL outbox table asynchronously (non-blocking, idempotent on id)
  // System-wide events are emitted in-memory only and are not persisted as tenant outbox events.
  if (!validation.isSystemWide && outboxPersistenceHooks.isDbOnline()) {
    void outboxPersistenceHooks
      .query(OUTBOX_INSERT_SQL, toOutboxInsertParams(fullEvent))
      .then(() => {
        ObservabilityService.recordOutboxPersistenceSuccess('async');
      })
      .catch((err: any) => {
        ObservabilityService.recordOutboxPersistenceFailure('async');
        logger.error('Non-transactional CRM outbox insert failed', {
          operation: 'publishCrmEvent',
          eventType: fullEvent.type,
          errorCode: classifyOutboxErrorCode(err),
        });
      });
  }

  dispatchInMemoryEvent(fullEvent);
  return fullEvent;
};

// Expose publish on central bus for convenience
(crmEventBus as any).publish = publishCrmEvent;
