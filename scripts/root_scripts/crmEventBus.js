import { EventEmitter } from 'events';
import crypto from 'crypto';
// Central Domain Event Bus for ARSP CRM with Sequencing and Outbox Buffer
export const crmEventBus = new EventEmitter();
crmEventBus.setMaxListeners(300);
// Registry for role-specific SSE emitters to bridge events
const roleEmitters = [];
export const registerRoleEmitter = (name, emitter) => {
    if (!roleEmitters.some(r => r.name === name)) {
        roleEmitters.push({ name, emitter });
    }
};
// Global Monotonic Sequence Counter and Outbox Ring Buffer
let globalSequence = 1;
const EVENT_OUTBOX_BUFFER = [];
const MAX_BUFFER_SIZE = 1000;
/**
 * Retrieves past events that occurred after a given sequence number.
 * Supports SSE client recovery with Last-Event-ID header.
 */
export const getEventsSince = (lastSeq, organizationId) => {
    return EVENT_OUTBOX_BUFFER.filter(e => {
        const isNewer = e.seq > lastSeq;
        if (!isNewer)
            return false;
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
export const publishCrmEvent = (event) => {
    const currentSeq = globalSequence++;
    const uniqueSuffix = crypto.randomBytes(3).toString('hex');
    const fullEvent = {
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
            emitter.emit('regional-update', fullEvent);
            emitter.emit('org-update', fullEvent);
            emitter.emit('platform_event', fullEvent);
            emitter.emit('team-update', fullEvent);
            // Team Lead granular channels
            if (fullEvent.type === 'TASK_CREATED')
                emitter.emit('task:created', fullEvent.data);
            if (fullEvent.type === 'TASK_UPDATED' || fullEvent.type === 'TASK_COMPLETED')
                emitter.emit('task:updated', fullEvent.data);
            if (fullEvent.type === 'LEAD_UPDATED' || fullEvent.type === 'LEAD_CONVERTED')
                emitter.emit('lead:reassigned', fullEvent.data);
            if (fullEvent.type === 'APPROVAL_ACTIONED')
                emitter.emit('approval:actioned', fullEvent.data);
            if (fullEvent.type === 'AUDIT_LOG')
                emitter.emit('audit:logged', fullEvent.data);
        }
        catch (err) {
            console.error(`[CrmEventBus] Error dispatching to emitter ${name}:`, err);
        }
    }
    return fullEvent;
};
// Expose publish on central bus for convenience
crmEventBus.publish = publishCrmEvent;
