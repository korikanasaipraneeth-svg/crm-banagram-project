import { EventEmitter } from 'events';
import crypto from 'crypto';
import { pool, isDbOnline } from '../db/client.js';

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

/**
 * Publish a domain event across the entire CRM architecture.
 * This assigns a monotonic sequence number, records to outbox buffer, and broadcasts to SSE listeners.
 */
export const publishCrmEvent = (
  eventOrType: (Partial<CrmDomainEvent> & { type: CrmEventType | string; organizationId?: string; data?: Record<string, any>; actor?: { id: string; name: string; role: string } }) | string,
  maybeData?: any,
  maybeOrgId?: string,
  maybeActor?: any
) => {
  let event: any;
  if (typeof eventOrType === 'string') {
    event = {
      type: eventOrType,
      data: maybeData || {},
      organizationId: maybeOrgId || 'tenant-acme',
      actor: maybeActor || { id: 'system', name: 'CRM System', role: 'System' },
    };
  } else {
    event = {
      ...eventOrType,
      organizationId: eventOrType.organizationId || 'tenant-acme',
      actor: eventOrType.actor || { id: 'system', name: 'CRM System', role: 'System' },
      data: eventOrType.data || {},
    };
  }

  const currentSeq = globalSequence++;
  const uniqueSuffix = crypto.randomBytes(3).toString('hex');
  const fullEvent: CrmDomainEvent = {
    seq: currentSeq,
    id: event.id || `evt-${Date.now()}-${uniqueSuffix}`,
    type: event.type,
    timestamp: event.timestamp || new Date().toISOString(),
    organizationId: event.organizationId,
    actor: event.actor,
    entity: event.entity,
    data: event.data,
    affectedRoles: event.affectedRoles,
    message: event.message,
  };

  // Add to outbox ring buffer
  EVENT_OUTBOX_BUFFER.push(fullEvent);
  if (EVENT_OUTBOX_BUFFER.length > MAX_BUFFER_SIZE) {
    EVENT_OUTBOX_BUFFER.shift();
  }

  // Persist to PostgreSQL outbox table asynchronously (non-blocking, idempotent on id)
  if (isDbOnline()) {
    pool.query(
      `INSERT INTO crm_event_outbox (id, type, organization_id, actor, entity, data, affected_roles, message, created_at)
       VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6::jsonb, $7::jsonb, $8, $9)
       ON CONFLICT (id) DO NOTHING`,
      [
        fullEvent.id,
        fullEvent.type,
        fullEvent.organizationId,
        JSON.stringify(fullEvent.actor || {}),
        fullEvent.entity ? JSON.stringify(fullEvent.entity) : null,
        JSON.stringify(fullEvent.data || {}),
        fullEvent.affectedRoles ? JSON.stringify(fullEvent.affectedRoles) : null,
        fullEvent.message || null,
        fullEvent.timestamp,
      ]
    ).catch(() => {});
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
    } catch (err) {
      console.error(`[CrmEventBus] Error dispatching to emitter ${name}:`, err);
    }
  }

  return fullEvent;
};

// Expose publish on central bus for convenience
(crmEventBus as any).publish = publishCrmEvent;
