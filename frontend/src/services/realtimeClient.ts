import { useState, useEffect, useCallback, useRef } from 'react';

export type RealtimeStatus = 'CONNECTING' | 'CONNECTED' | 'RECONNECTING' | 'DISCONNECTED' | 'ERROR';

export interface CrmRealtimeEvent {
  seq?: number;
  id?: string;
  type: string;
  timestamp: string;
  organizationId?: string;
  actor?: {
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
  data?: Record<string, any>;
  message?: string;
}

type EventListener = (event: CrmRealtimeEvent) => void;
type StatusListener = (status: RealtimeStatus) => void;

import { authApi } from './authApi';

class CRMRealtimeClient {
  private eventSource: EventSource | null = null;
  private status: RealtimeStatus = 'DISCONNECTED';
  private lastEventId: number = 0;
  private retryCount: number = 0;
  private reconnectTimer: any = null;
  private heartbeatTimer: any = null;
  private listeners: Map<string, Set<EventListener>> = new Map();
  private anyListeners: Set<EventListener> = new Set();
  private statusListeners: Set<StatusListener> = new Set();
  private currentTenantId: string = '';
  private currentToken: string = '';
  private maxRetries: number = 20;
  private isExplicitlyClosed: boolean = false;
  private connectPromise: Promise<void> | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const teardown = () => {
        this.disconnect();
      };
      window.addEventListener('beforeunload', teardown);
      window.addEventListener('pagehide', teardown);
      window.addEventListener('pageshow', (e) => {
        if (e.persisted && this.currentTenantId && this.currentToken) {
          this.connect(this.currentTenantId, this.currentToken);
        }
      });
    }
  }

  public getStatus(): RealtimeStatus {
    return this.status;
  }

  public getLastEventId(): number {
    return this.lastEventId;
  }

  public async connect(tenantId?: string, token?: string): Promise<void> {
    const activeTenant = tenantId || authApi.getTenantId() || '';
    const activeToken = token || authApi.getToken() || '';

    this.currentTenantId = activeTenant;
    this.currentToken = activeToken;

    try {
      const seqKey = `arsp_crm_last_event_seq_${this.currentTenantId || 'default'}`;
      const savedLastId = localStorage.getItem(seqKey);
      if (savedLastId) {
        this.lastEventId = parseInt(savedLastId, 10) || 0;
      } else {
        this.lastEventId = 0;
      }
    } catch {
      this.lastEventId = 0;
    }

    if (!activeToken || !activeTenant) {
      this.updateStatus('DISCONNECTED');
      return;
    }

    if (this.eventSource && (this.status === 'CONNECTED' || this.status === 'CONNECTING')) {
      return;
    }

    if (this.connectPromise) {
      return this.connectPromise;
    }

    this.connectPromise = this.performConnect().finally(() => {
      this.connectPromise = null;
    });
    return this.connectPromise;
  }

  private async performConnect(): Promise<void> {
    if (this.eventSource && (this.status === 'CONNECTED' || this.status === 'CONNECTING')) {
      return;
    }

    this.isExplicitlyClosed = false;
    this.updateStatus(this.retryCount > 0 ? 'RECONNECTING' : 'CONNECTING');

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    try {
      // Secure SSE: Obtain short-lived single-use ticket so JWT is not exposed in query string
      let ticket: string | null = null;
      try {
        ticket = await authApi.getRealtimeTicket();
      } catch {
        // Fallback for offline demo mode
      }

      if (this.isExplicitlyClosed) {
        return;
      }

      const params = new URLSearchParams();
      if (this.currentTenantId) params.append('tenantId', this.currentTenantId);
      if (ticket) {
        params.append('ticket', ticket);
      } else {
        // Fail closed: do not expose raw JWT in SSE URL query string
        return;
      }
      if (this.lastEventId > 0) params.append('lastEventId', String(this.lastEventId));

      const sseUrl = `/api/v1/realtime/stream?${params.toString()}`;
      this.cleanupEventSource();
      this.eventSource = new EventSource(sseUrl);

      // Connection opened
      this.eventSource.onopen = () => {
        this.retryCount = 0;
        this.updateStatus('CONNECTED');
      };

      // Generic message listener
      this.eventSource.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          this.handleIncomingEvent(parsed, event.lastEventId);
        } catch (e) {
          console.debug('[RealtimeClient] Non-JSON message received:', event.data);
        }
      };

      // Named event listeners for known domain events
      const knownEventTypes = [
        'handshake',
        'LEAD_CREATED', 'LEAD_UPDATED', 'LEAD_CONVERTED', 'LEAD_DELETED',
        'DEAL_CREATED', 'DEAL_UPDATED', 'DEAL_WON', 'DEAL_LOST', 'DEAL_STAGE_CHANGED',
        'CUSTOMER_CREATED', 'CUSTOMER_UPDATED', 'CUSTOMER_HEALTH_UPDATED',
        'ORDER_CREATED', 'ORDER_UPDATED', 'ORDER_FULFILLED',
        'INVOICE_CREATED', 'INVOICE_PAID', 'PAYMENT_RECEIVED',
        'TICKET_CREATED', 'TICKET_UPDATED', 'TICKET_RESOLVED', 'TICKET_ESCALATED',
        'TASK_CREATED', 'TASK_UPDATED', 'TASK_COMPLETED',
        'APPROVAL_SUBMITTED', 'APPROVAL_ACTIONED', 'APPROVAL_REQUESTED',
        'QUOTATION_CREATED', 'QUOTATION_UPDATED', 'PRODUCT_UPDATED',
        'DATA_QUALITY_MERGED', 'NOTIFICATION', 'AUDIT_LOG'
      ];

      knownEventTypes.forEach(eventType => {
        this.eventSource?.addEventListener(eventType, (e: any) => {
          try {
            const data = JSON.parse(e.data);
            this.handleIncomingEvent(data, e.lastEventId || String(data.seq || ''));
          } catch {
            // Handshake or raw message
          }
        });
      });

      // Handle stream errors / disconnection
      this.eventSource.onerror = (err) => {
        if (this.isExplicitlyClosed) return;
        // Native EventSource automatically re-establishes connection on transient transport disconnects.
        // Only tear down and execute full ticket re-negotiation when the stream is permanently CLOSED (2).
        if (this.eventSource?.readyState === EventSource.CLOSED) {
          console.warn('[RealtimeClient] SSE stream closed, scheduling reconnect...');
          this.cleanupEventSource();
          this.scheduleReconnect();
        } else {
          // Native browser EventSource is auto-reconnecting in the background
          this.updateStatus('RECONNECTING');
        }
      };
    } catch (err) {
      console.error('[RealtimeClient] Error establishing SSE connection:', err);
      this.scheduleReconnect();
    }
  }

  private handleIncomingEvent(eventData: any, rawEventId?: string): void {
    if (!eventData) return;

    const seqKey = `arsp_crm_last_event_seq_${this.currentTenantId || 'default'}`;
    // Track sequence / ID monotonically
    if (eventData.seq && typeof eventData.seq === 'number') {
      if (eventData.seq > this.lastEventId) {
        this.lastEventId = eventData.seq;
        try {
          localStorage.setItem(seqKey, String(this.lastEventId));
        } catch {
          // ignore
        }
      }
    } else if (rawEventId) {
      const parsedId = parseInt(rawEventId, 10);
      if (!isNaN(parsedId) && parsedId > this.lastEventId) {
        this.lastEventId = parsedId;
        try {
          localStorage.setItem(seqKey, String(this.lastEventId));
        } catch {
          // ignore
        }
      }
    }

    const event: CrmRealtimeEvent = {
      seq: eventData.seq || this.lastEventId,
      id: eventData.id || `evt-${Date.now()}`,
      type: eventData.type || (eventData.connected ? 'handshake' : 'SYSTEM_EVENT'),
      timestamp: eventData.timestamp || new Date().toISOString(),
      organizationId: eventData.organizationId,
      actor: eventData.actor,
      entity: eventData.entity,
      data: eventData.data || eventData,
      message: eventData.message,
    };

    // Dispatch to specific type listeners
    if (event.type && this.listeners.has(event.type)) {
      this.listeners.get(event.type)?.forEach(listener => {
        try {
          listener(event);
        } catch (e) {
          console.error(`[RealtimeClient] Error in listener for ${event.type}:`, e);
        }
      });
    }

    // Dispatch to any listeners
    this.anyListeners.forEach(listener => {
      try {
        listener(event);
      } catch (e) {
        console.error('[RealtimeClient] Error in catch-all listener:', e);
      }
    });

    // Dispatch DOM custom event for global decoupled handlers
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('crm:realtime:event', { detail: event }));
      if (event.type) {
        window.dispatchEvent(new CustomEvent(`crm:${event.type}`, { detail: event }));
      }
    }
  }

  private scheduleReconnect(): void {
    this.updateStatus(this.retryCount > 0 ? 'RECONNECTING' : 'CONNECTING');
    this.retryCount++;

    if (this.retryCount > this.maxRetries) {
      this.updateStatus('ERROR');
      return;
    }

    const backoffMs = Math.min(1000 * Math.pow(1.5, this.retryCount), 15000);
    this.reconnectTimer = setTimeout(() => {
      if (!this.isExplicitlyClosed) {
        this.connect();
      }
    }, backoffMs);
  }

  private cleanupEventSource(): void {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
  }

  public disconnect(): void {
    this.isExplicitlyClosed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.cleanupEventSource();
    this.updateStatus('DISCONNECTED');
  }

  public reconnect(): void {
    this.disconnect();
    this.retryCount = 0;
    this.connect();
  }

  private updateStatus(newStatus: RealtimeStatus): void {
    if (this.status === newStatus) return;
    this.status = newStatus;
    this.statusListeners.forEach(listener => {
      try {
        listener(newStatus);
      } catch (e) {
        console.error('[RealtimeClient] Error in status listener:', e);
      }
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('crm:realtime:status', { detail: newStatus }));
    }
  }

  public on(eventType: string, listener: EventListener): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }
    this.listeners.get(eventType)?.add(listener);

    return () => {
      this.listeners.get(eventType)?.delete(listener);
    };
  }

  public onAny(listener: EventListener): () => void {
    this.anyListeners.add(listener);
    return () => {
      this.anyListeners.delete(listener);
    };
  }

  public onStatusChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    // Call immediately with current status
    listener(this.status);
    return () => {
      this.statusListeners.delete(listener);
    };
  }
}

// Global Singleton Instance
export const realtimeClient = new CRMRealtimeClient();

// React Hook for CRM Real-time Event Subscription and Connection Monitoring
export function useCRMRealtime() {
  const [status, setStatus] = useState<RealtimeStatus>(realtimeClient.getStatus());
  const [lastEvent, setLastEvent] = useState<CrmRealtimeEvent | null>(null);
  const [lastEventId, setLastEventId] = useState<number>(realtimeClient.getLastEventId());

  useEffect(() => {
    // Listen for connection status changes
    const unsubStatus = realtimeClient.onStatusChange((newStatus) => {
      setStatus(newStatus);
    });

    // Listen for any incoming real-time events
    const unsubEvent = realtimeClient.onAny((event) => {
      setLastEvent(event);
      if (event.seq) setLastEventId(event.seq);
    });

    return () => {
      unsubStatus();
      unsubEvent();
    };
  }, []);

  const reconnect = useCallback(() => {
    realtimeClient.reconnect();
  }, []);

  return {
    status,
    isConnected: status === 'CONNECTED',
    isConnecting: status === 'CONNECTING' || status === 'RECONNECTING',
    isError: status === 'ERROR',
    lastEvent,
    lastEventId,
    reconnect,
  };
}

// React Hook for subscribing to specific event types
export function useCRMEventListener(
  eventTypes: string | string[],
  callback: (event: CrmRealtimeEvent) => void
) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    const types = Array.isArray(eventTypes) ? eventTypes : [eventTypes];
    const unsubs = types.map((type) =>
      realtimeClient.on(type, (event) => {
        callbackRef.current(event);
      })
    );

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [JSON.stringify(eventTypes)]);
}
