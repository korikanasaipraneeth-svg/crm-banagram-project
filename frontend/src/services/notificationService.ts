import { CRMNotification } from '../types/crm';
import { crmStorage } from './crmStorage';
import { authApi } from './authApi';
import { realtimeClient, CrmRealtimeEvent } from './realtimeClient';

class UniversalNotificationService {
  private listeners: Set<() => void> = new Set();
  private isSyncing = false;
  private processedEventIds = new Set<string>();

  constructor() {
    // Listen to local crmStorage changes (suppressed during backend sync to break recursive loops)
    crmStorage.subscribe((event) => {
      if (this.isSyncing) return;
      if (event.type === 'NOTIFICATION') {
        this.notifyListeners();
      }
    });

    // Listen to realtime SSE events and auto-synthesize live notifications
    realtimeClient.onAny((event: CrmRealtimeEvent) => {
      this.handleRealtimeEvent(event);
    });
  }

  private notifyListeners() {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.error('Error in notification listener:', err);
      }
    });
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private handleRealtimeEvent(event: CrmRealtimeEvent) {
    if (!event || !event.type) return;
    const ignorableTypes = ['handshake', 'ping', 'heartbeat', 'connected', 'status', 'keepalive'];
    if (ignorableTypes.includes(event.type.toLowerCase())) return;

    const eventKey = event.id || (event.seq ? `seq-${event.seq}` : null);
    if (eventKey) {
      if (this.processedEventIds.has(eventKey)) return;
      this.processedEventIds.add(eventKey);
      if (this.processedEventIds.size > 1000) {
        const firstKey = this.processedEventIds.values().next().value;
        if (firstKey) this.processedEventIds.delete(firstKey);
      }
    }
    const currentTenant = authApi.getTenantId() || 'tenant-acme';
    if (event.organizationId && event.organizationId !== currentTenant && authApi.getRole() !== 'Platform Admin') {
      return;
    }

    if (event.type === 'NOTIFICATION' && event.data) {
      const d = event.data;
      if (d.allRead) {
        crmStorage.markAllNotificationsRead(d.organizationId || currentTenant);
        this.notifyListeners();
        return;
      }
      if (d.deleted && d.id) {
        crmStorage.deleteNotification(d.id, d.organizationId || currentTenant);
        this.notifyListeners();
        return;
      }
      if (d.read && d.id) {
        crmStorage.markNotificationRead(d.id, d.organizationId || currentTenant);
        this.notifyListeners();
        return;
      }
      if (!d.id) {
        return;
      }
      crmStorage.addNotification({
        id: d.id,
        tenantId: d.organizationId || currentTenant,
        userId: d.userId,
        title: d.title || 'System Notification',
        message: d.message || d.description || '',
        severity: d.type === 'urgent' ? 'CRITICAL' : d.type === 'warning' ? 'WARNING' : 'INFO',
        type: d.type || 'info',
        actionUrl: d.actionUrl,
        relatedEntityType: d.relatedEntityType,
        relatedEntityId: d.relatedEntityId,
        read: false,
      });
      this.notifyListeners();
      return;
    }

    // Auto-generate notifications for critical events
    if (event.type === 'LEAD_CREATED' && event.data) {
      crmStorage.addNotification({
        tenantId: event.organizationId || currentTenant,
        title: 'New Inbound Lead Registered',
        message: `New prospect registered: ${event.data.company || event.data.name || 'Enterprise Prospect'}. AI scoring ready.`,
        severity: 'INFO',
        type: 'info',
        actionUrl: '/app/sales/leads',
        relatedEntityType: 'LEAD',
        relatedEntityId: event.data.id,
        read: false,
      });
      this.notifyListeners();
    } else if (event.type === 'DEAL_STAGE_CHANGED' && event.data) {
      crmStorage.addNotification({
        tenantId: event.organizationId || currentTenant,
        title: 'Pipeline Milestone Transition',
        message: `Deal "${event.data.title || 'Enterprise Deal'}" advanced to ${event.data.stage}.`,
        severity: 'SUCCESS',
        type: 'success',
        actionUrl: '/app/sales/deals',
        relatedEntityType: 'DEAL',
        relatedEntityId: event.data.id,
        read: false,
      });
      this.notifyListeners();
    } else if (event.type === 'ORDER_CREATED' && event.data) {
      crmStorage.addNotification({
        tenantId: event.organizationId || currentTenant,
        title: 'New Order Generated',
        message: `Order #${event.data.orderNumber || event.data.id} created for customer.`,
        severity: 'INFO',
        type: 'info',
        actionUrl: '/app/orders',
        relatedEntityType: 'ORDER',
        relatedEntityId: event.data.id,
        read: false,
      });
      this.notifyListeners();
    }
  }

  public async getNotifications(tenantId?: string): Promise<CRMNotification[]> {
    const activeTenant = tenantId || authApi.getTenantId() || 'tenant-acme';
    try {
      if (!authApi.isDemoSession()) {
        const token = authApi.getToken();
        const res = await fetch('/api/crm/notifications', {
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            'x-tenant-id': activeTenant,
          },
        });
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json.data)) {
            // Also synchronize into crmStorage without triggering storage subscription cascade
            this.isSyncing = true;
            try {
              json.data.forEach((backendNotif: any) => {
                const existing = crmStorage.getNotifications(activeTenant, true).find((n) => n.id === backendNotif.id);
                if (!existing) {
                  crmStorage.addNotification({
                    id: backendNotif.id,
                    tenantId: backendNotif.organizationId || activeTenant,
                    userId: backendNotif.userId,
                    title: backendNotif.title,
                    message: backendNotif.message || backendNotif.description || '',
                    severity: backendNotif.type === 'urgent' ? 'CRITICAL' : backendNotif.type === 'warning' ? 'WARNING' : 'INFO',
                    type: backendNotif.type,
                    actionUrl: backendNotif.actionUrl,
                    relatedEntityType: backendNotif.relatedEntityType,
                    relatedEntityId: backendNotif.relatedEntityId,
                    read: backendNotif.read,
                    createdAt: backendNotif.createdAt,
                  });
                }
              });
            } finally {
              this.isSyncing = false;
            }
          }
        }
      }
    } catch {
      // Fallback silently to storage
    }
    return crmStorage.getNotifications(activeTenant, authApi.getRole() === 'Platform Admin');
  }

  public async markAsRead(id: string, tenantId?: string): Promise<void> {
    const activeTenant = tenantId || authApi.getTenantId() || 'tenant-acme';
    crmStorage.markNotificationRead(id, activeTenant);
    try {
      if (!authApi.isDemoSession()) {
        const token = authApi.getToken();
        await fetch(`/api/crm/notifications/${id}/read`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            'x-tenant-id': activeTenant,
          },
        });
      }
    } catch {
      // Storage already updated
    }
    this.notifyListeners();
  }

  public async markAllAsRead(tenantId?: string): Promise<void> {
    const activeTenant = tenantId || authApi.getTenantId() || 'tenant-acme';
    crmStorage.markAllNotificationsRead(activeTenant);
    try {
      if (!authApi.isDemoSession()) {
        const token = authApi.getToken();
        await fetch('/api/crm/notifications/read-all', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            'x-tenant-id': activeTenant,
          },
        });
      }
    } catch {
      // Storage already updated
    }
    this.notifyListeners();
  }

  public async deleteNotification(id: string, tenantId?: string): Promise<void> {
    const activeTenant = tenantId || authApi.getTenantId() || 'tenant-acme';
    crmStorage.deleteNotification(id, activeTenant);
    try {
      if (!authApi.isDemoSession()) {
        const token = authApi.getToken();
        await fetch(`/api/crm/notifications/${id}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            'x-tenant-id': activeTenant,
          },
        });
      }
    } catch {
      // Storage already updated
    }
    this.notifyListeners();
  }

  public resolveActionUrl(notification: CRMNotification, userRole?: string): string {
    if (notification.actionUrl) {
      return notification.actionUrl;
    }

    const titleLower = (notification.title || '').toLowerCase();
    const msgLower = (notification.message || '').toLowerCase();
    const text = `${titleLower} ${msgLower}`;

    // Context-aware keyword matching for high-priority record types
    if (text.includes('escalation')) {
      return (userRole === 'Team Lead' || userRole === 'Team Manager')
        ? '/app/team/tickets'
        : '/app/sales/escalations';
    }
    if (text.includes('quota') || text.includes('velocity') || text.includes('milestone')) {
      return (userRole === 'Team Lead' || userRole === 'Team Manager')
        ? '/app/team/performance'
        : (userRole === 'Sales Executive' || userRole === 'Sales Representative')
        ? '/app/executive/dashboard'
        : '/app/sales/targets';
    }
    if (text.includes('follow-up') || text.includes('followup') || text.includes('overdue')) {
      return (userRole === 'Team Lead' || userRole === 'Team Manager')
        ? '/app/team/customers'
        : (userRole === 'Sales Executive' || userRole === 'Sales Representative')
        ? '/app/executive/followups'
        : '/app/sales/followups';
    }

    // Role-specific base route mapping
    let rolePrefix = '/app/executive';
    if (userRole === 'Platform Admin') rolePrefix = '/app/platform';
    else if (userRole === 'Organization Admin') rolePrefix = '/app/org';
    else if (userRole === 'Department Head') rolePrefix = '/app/dept';
    else if (userRole === 'Regional Manager') rolePrefix = '/app/regional';
    else if (userRole === 'Sales Manager') rolePrefix = '/app/sales';
    else if (userRole === 'Team Lead' || userRole === 'Team Manager') rolePrefix = '/app/team';
    else if (userRole === 'Sales Executive' || userRole === 'Sales Representative') rolePrefix = '/app/executive';
    else if (userRole === 'Business Development Executive' || userRole === 'BDE') rolePrefix = '/app/sales';
    else if (userRole === 'Customer' || userRole === 'Customer / Client' || userRole === 'Customer Account') rolePrefix = '/app/portal';

    switch (notification.relatedEntityType) {
      case 'LEAD':
        return userRole === 'Sales Executive' ? '/app/executive/leads' : '/app/sales/leads';
      case 'DEAL':
        return userRole === 'Sales Executive' ? '/app/executive/deals' : userRole === 'Sales Manager' ? '/app/sales/deals' : '/app/pipeline';
      case 'CUSTOMER':
        return userRole === 'Sales Executive' ? '/app/executive/customers' : userRole === 'Customer' || userRole === 'Customer / Client' ? '/app/portal' : '/app/customers';
      case 'TICKET':
        return userRole === 'Team Lead' ? '/app/team/tickets' : userRole === 'Customer' || userRole === 'Customer / Client' ? '/app/portal/support' : '/app/support';
      case 'TASK':
        return userRole === 'Sales Executive' ? '/app/executive/tasks' : userRole === 'Team Lead' ? '/app/team/tasks' : userRole === 'Department Head' ? '/app/dept/tasks' : '/app/tasks';
      case 'ORDER':
      case 'INVOICE':
        return userRole === 'Customer' || userRole === 'Customer / Client' ? '/app/portal/billing' : '/app/orders';
      case 'APPROVAL':
        return userRole === 'Sales Manager' ? '/app/sales/approvals' : userRole === 'Regional Manager' ? '/app/regional/approvals' : '/app/approvals';
      default:
        return `${rolePrefix}/notifications`;
    }
  }
}

export const universalNotificationService = new UniversalNotificationService();
