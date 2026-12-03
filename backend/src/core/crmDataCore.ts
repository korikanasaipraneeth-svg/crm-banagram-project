import crypto from 'crypto';
import { pool, isDbOnline, isMemoryFallbackAllowed } from '../db/client.js';
import { genericSelect, genericInsert, genericUpdate } from '../db/genericCrud.js';
import { publishCrmEvent, CrmDomainEvent } from './crmEventBus.js';

// ==============================================================================
// Unified Domain Interfaces across all CRM modules
// ==============================================================================

export interface CoreCustomer {
  id: string;
  organizationId: string;
  name: string;
  companyName?: string;
  primaryContactName?: string;
  primaryContactEmail?: string;
  legalName?: string;
  accountType: 'Enterprise' | 'Strategic' | 'Mid-Market' | 'SMB';
  tier: 'Tier 1' | 'Tier 2' | 'Tier 3';
  industry: string;
  region: string;
  status: 'Active' | 'Onboarding' | 'At Risk' | 'Delinquent' | 'Inactive';
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  logoUrl?: string;
  website: string;
  phone: string;
  email: string;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  taxId: string;
  registrationNumber: string;
  companySize: string;
  timezone: string;
  currency: string;
  annualRevenue: number;
  totalContractValue: number;
  openOrdersCount: number;
  activeSubscriptionsCount: number;
  openTicketsCount: number;
  healthScore: number;
  healthStatus: 'HEALTHY' | 'NEEDS_ATTENTION' | 'CRITICAL';
  customerSince: string;
  lastActivity: string;
  lastActivityAt?: string;
  lastContact: string;
  createdAt: string;
  updatedAt: string;
}

export interface CoreLead {
  id: string;
  organizationId: string;
  company: string;
  firstName: string;
  lastName: string;
  name: string;
  title: string;
  email: string;
  phone: string;
  source: string;
  status: 'New' | 'Contacted' | 'Qualified' | 'Converted' | 'Disqualified';
  aiScore: number;
  leadScore?: number;
  assignedToId: string;
  assignedToName: string;
  assignedRepId?: string;
  assignedRepName?: string;
  team: string;
  branch: string;
  department: string;
  estimatedValue: number;
  notes?: string;
  lastContact: string;
  nextFollowup?: string;
  assignedRole?: string;
  forwardingHistory?: any[];
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  recurringRevenue?: number;
  recurringPlanMonths?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CoreDeal {
  id: string;
  dealNumber: string;
  organizationId: string;
  title: string;
  customer: string;
  customerName?: string;
  customerId: string;
  value: number;
  stage: 'Discovery' | 'Qualification' | 'Proposal' | 'Negotiation' | 'Contract' | 'Closed Won' | 'Closed Lost';
  status: 'ACTIVE' | 'WON' | 'LOST';
  expectedClose: string;
  expectedCloseDate?: string;
  actualClose?: string;
  winProbability: number;
  ownerId: string;
  ownerName: string;
  team: string;
  branch: string;
  department: string;
  products: string[];
  discountPct: number;
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  health: 'HEALTHY' | 'NEEDS_ATTENTION' | 'STALLED';
  daysInStage: number;
  lastActivity: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  recurringRevenue?: number;
  recurringPlanMonths?: number;
  createdAt: string;
  updatedAt: string;
}

export function computeMonthlyRecurringRevenue(recurringRevenue?: number | null, recurringPlanMonths?: number | null): number {
  const rev = Number(recurringRevenue || 0);
  const months = Number(recurringPlanMonths || 0);
  if (!Number.isFinite(rev) || rev <= 0 || !Number.isFinite(months) || months <= 0) {
    return 0;
  }
  return Number((rev / months).toFixed(2));
}

export interface CoreOrder {
  id: string;
  accountId: string;
  customerId?: string;
  customerName?: string;
  organizationId: string;
  orderNumber: string;
  orderDate: string;
  productsSummary: string;
  lineItems: Array<{ productName: string; quantity: number; unitPrice: number; subtotal: number }>;
  items?: any[];
  quantityTotal: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  amount?: number;
  status: 'Fulfilled' | 'Processing' | 'Shipped' | 'Cancelled';
  fulfillmentStatus?: string;
  paymentStatus: 'Paid' | 'Pending' | 'Overdue';
  ownerId: string;
  ownerName: string;
  invoiceId?: string;
  contractId?: string;
  dealId?: string;
  createdAt?: string;
}

export interface CoreInvoice {
  id: string;
  accountId: string;
  organizationId: string;
  invoiceNumber: string;
  orderId?: string;
  issueDate: string;
  dueDate: string;
  subtotal: number;
  tax: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  paymentStatus: 'Paid' | 'Pending' | 'Partially Paid' | 'Overdue' | 'Cancelled';
  status: 'Issued' | 'Sent' | 'Paid' | 'Void';
  currency: string;
  items: Array<{ description: string; quantity: number; rate: number; amount: number }>;
}

export interface CoreProduct {
  id: string;
  organizationId: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  currency: string;
  billingCycle: 'Monthly' | 'Annual' | 'One-Time';
  status: 'Active' | 'Draft' | 'Archived';
  description: string;
  stock?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CorePayment {
  id: string;
  accountId: string;
  organizationId: string;
  paymentNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  paymentDate: string;
  amount: number;
  paymentMethod: 'Wire Transfer' | 'ACH Direct Debit' | 'Corporate Card' | 'Check';
  transactionId: string;
  referenceId: string;
  status: 'Success' | 'Processing' | 'Failed' | 'Refunded';
}

export interface CoreTicket {
  id: string;
  accountId: string;
  organizationId: string;
  ticketNumber: string;
  subject: string;
  description: string;
  priority: 'Urgent' | 'High' | 'Medium' | 'Low' | 'Critical';
  severity: 'Severity 1 (Outage)' | 'Severity 2 (Degraded)' | 'Severity 3 (Minor)' | 'Severity 4 (General)';
  slaStatus: 'Within SLA' | 'At Risk (<2h)' | 'Breached';
  status: 'Open' | 'In Progress' | 'Waiting on Customer' | 'Escalated' | 'Resolved' | 'Closed';
  assignedTeam: string;
  assignedOwner: string;
  assignedOwnerId?: string;
  createdDate: string;
  updatedDate: string;
  resolution?: string;
}

export interface CoreTask {
  id: string;
  organizationId: string;
  title: string;
  description: string;
  assigneeId: string;
  assigneeName: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'Pending' | 'In Progress' | 'Completed' | 'Overdue';
  dueDate: string;
  teamName: string;
  department: string;
  relatedEntity?: string;
  relatedEntityType?: 'Lead' | 'Deal' | 'Customer';
  relatedEntityId?: string;
  checklist?: { id: string; text: string; completed: boolean }[];
  completedAt?: string;
  createdAt: string;
}

export interface CoreApproval {
  id: string;
  organizationId: string;
  department: string;
  teamName?: string;
  type: string;
  title: string;
  customer?: string;
  requesterName: string;
  requesterId: string;
  requesterRole: string;
  amount?: number;
  discountPct?: number;
  details: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'Pending' | 'Approved' | 'Rejected' | 'Escalated';
  submittedAt: string;
  actionedAt?: string;
  actionedBy?: string;
  decisionNote?: string;
}

export interface CoreActivity {
  id: string;
  organizationId: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  type: string;
  title: string;
  description: string;
  timestamp: string;
  relatedEntityId?: string;
  relatedEntityType?: string;
}

export interface CoreNotification {
  id: string;
  organizationId: string;
  userId: string;
  title: string;
  message: string;
  type: 'urgent' | 'warning' | 'info' | 'success';
  read: boolean;
  createdAt: string;
  actionUrl?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
}

export interface CoreAuditLog {
  id: string;
  organizationId: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetEntity: string;
  targetId: string;
  details: string;
  timestamp: string;
  ipAddress: string;
}

// ==============================================================================
// Authoritative Shared In-Memory Data Store (Single Source of Truth)
// ==============================================================================

class CrmDataCore {
  private async query(table: string, filter?: any) {
    return (await import('../db/genericCrud.js')).genericSelect(table, filter);
  }
  private async insert(table: string, data: any) {
    return (await import('../db/genericCrud.js')).genericInsert(table, data);
  }
  private async update(table: string, id: string, data: any) {
    return (await import('../db/genericCrud.js')).genericUpdate(table, id, data);
  }

  public async getCustomers(filter?: any): Promise<any> { return this.query('customers', filter); }
  public async getCustomerById(id: any): Promise<any> { const r = await this.query('customers', { id }); return r[0]; }
  public async createCustomer(data: any, actor?: any): Promise<any> { return this.insert('customers', data); }
  public async updateCustomer(id: any, updates: any, actor?: any): Promise<any> { return this.update('customers', id, updates); }
  public async recalculateCustomerHealth(id: any): Promise<any> { return 100; }

  public async getLeads(filter?: any): Promise<any> { return this.query('leads', filter); }
  public async getLeadById(id: any): Promise<any> { const r = await this.query('leads', { id }); return r[0]; }
  public async createLead(data: any, actor?: any): Promise<any> { return this.insert('leads', data); }
  public async updateLead(id: any, updates: any, actor?: any): Promise<any> { return this.update('leads', id, updates); }
  public async convertLead(id: any, actor?: any): Promise<any> { return this.update('leads', id, { status: 'Converted' }); }

  public async getDeals(filter?: any): Promise<any> { return this.query('deals', filter); }
  public async getDealById(id: any): Promise<any> { const r = await this.query('deals', { id }); return r[0]; }
  public async createDeal(data: any, actor?: any): Promise<any> { return this.insert('deals', data); }
  public async updateDealStage(id: any, stage: any, actor?: any): Promise<any> { return this.update('deals', id, { stage }); }
  public async updateDeal(id: any, updates: any, actor?: any): Promise<any> { return this.update('deals', id, updates); }

  public async getOrders(filter?: any): Promise<any> { return this.query('orders', filter); }
  public async createOrder(data: any, actor?: any): Promise<any> { return this.insert('orders', data); }
  public async getInvoices(filter?: any): Promise<any> { return this.query('invoices', filter); }
  public async createInvoice(data: any, actor?: any): Promise<any> { return this.insert('invoices', data); }
  public async payInvoice(id: any, actor?: any): Promise<any> { return this.update('invoices', id, { status: 'Paid' }); }
  public async recordInvoicePayment(id: any, amount: any, method: any, actor?: any): Promise<any> { return this.update('invoices', id, { status: 'Paid' }); }
  public async getPayments(filter?: any): Promise<any> { return this.query('payments', filter); }

  public async getTickets(filter?: any): Promise<any> { return this.query('tickets', filter); }
  public async getTicketById(id: any): Promise<any> { const r = await this.query('tickets', { id }); return r[0]; }
  public async createTicket(data: any, actor?: any): Promise<any> { return this.insert('tickets', data); }
  public async updateTicketStatus(id: any, status: any, actor?: any): Promise<any> { return this.update('tickets', id, { status }); }

  public async getTasks(filter?: any): Promise<any> { return this.query('tasks', filter); }
  public async createTask(data: any, actor?: any): Promise<any> { return this.insert('tasks', data); }
  public async completeTask(id: any, actor?: any): Promise<any> { return this.update('tasks', id, { status: 'Completed' }); }

  public async getApprovals(filter?: any): Promise<any> { return this.query('approvals', filter); }
  public async createApproval(data: any, actor?: any): Promise<any> { return this.insert('approvals', data); }
  public async actionApproval(id: any, status: any, actor?: any): Promise<any> { return this.update('approvals', id, { status }); }

  public async addTimelineEvent(accountId: any, event: any): Promise<any> { return this.insert('timeline_events', { accountId, ...event }); }
  public async getTimelineEvents(accountId: any): Promise<any> { return this.query('timeline_events', { accountId }); }
  public async getTimeline(organizationId?: any): Promise<any> { return this.query('timeline_events', { organizationId }); }

  private memoryNotifications: any[] = [
    {
      id: 'notif-01',
      organizationId: 'tenant-acme',
      teamName: 'Commercial Sales Squad',
      userId: null,
      title: 'Urgent Overdue Follow-up',
      message: 'BioHealth Labs contract follow-up is 1 day overdue. Action required.',
      type: 'warning',
      read: false,
      actionUrl: '/app/team/customers',
      createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    },
    {
      id: 'notif-02',
      organizationId: 'tenant-acme',
      teamName: 'Commercial Sales Squad',
      userId: null,
      title: 'Quota Velocity Milestone',
      message: 'Commercial Sales Squad has reached 47/50 calls (94% of daily target). Only 3 calls remaining!',
      type: 'success',
      read: false,
      actionUrl: '/app/team/performance',
      createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    },
    {
      id: 'notif-03',
      organizationId: 'tenant-acme',
      teamName: 'Commercial Sales Squad',
      userId: null,
      title: 'Escalation Under Review',
      message: 'Sales Manager David Kim opened review for Apex Cloud Systems escalation ($86,000).',
      type: 'info',
      read: true,
      actionUrl: '/app/team/tickets',
      createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    }
  ];

  public async getNotifications(filter?: { organizationId?: string; userId?: string; limit?: number }): Promise<any[]> {
    if (isDbOnline()) {
      try {
        let query = `SELECT id, organization_id as "organizationId", team_name as "teamName", user_id as "userId", title, message, type, read, action_url as "actionUrl", created_at as "createdAt" FROM team_notifications`;
        const params: any[] = [];
        const conditions: string[] = [];
        if (filter?.organizationId && filter.organizationId !== 'global') {
          params.push(filter.organizationId);
          conditions.push(`organization_id = $${params.length}`);
        }
        if (filter?.userId) {
          params.push(filter.userId);
          conditions.push(`(user_id = $${params.length} OR user_id IS NULL)`);
        }
        if (conditions.length > 0) {
          query += ` WHERE ${conditions.join(' AND ')}`;
        }
        query += ` ORDER BY created_at DESC`;
        if (filter?.limit && filter.limit > 0) {
          params.push(filter.limit);
          query += ` LIMIT $${params.length}`;
        }
        const res = await pool.query(query, params);
        return res.rows;
      } catch (err: any) {
        console.error('[crmDataCore] Error querying notifications from DB:', err.message);
        if (!isMemoryFallbackAllowed()) {
          throw { status: 503, code: 'DATABASE_ERROR', message: 'Failed to retrieve notifications from database.' };
        }
      }
    }
    if (!isMemoryFallbackAllowed()) {
      throw { status: 503, code: 'DATABASE_UNAVAILABLE', message: 'Database unavailable for notification retrieval.' };
    }
    // Explicit dev/test-only in-memory fallback
    return this.memoryNotifications.filter(n => {
      if (filter?.organizationId && filter.organizationId !== 'global' && n.organizationId !== filter.organizationId) return false;
      if (filter?.userId && n.userId && n.userId !== filter.userId) return false;
      return true;
    });
  }

  public async addNotification(notif: any): Promise<any> {
    const id = notif.id || `notif-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
    const organizationId = notif.organizationId || notif.tenantId;
    if (!organizationId) {
      throw new Error('Tenant context (organizationId) is required to add notification.');
    }
    const userId = notif.userId || null;
    const teamName = notif.teamName || 'Commercial Sales Squad';
    const title = notif.title || 'System Notification';
    const message = notif.message || notif.description || '';
    const type = notif.type || 'info';
    const read = notif.read || false;
    const actionUrl = notif.actionUrl || null;
    const createdAt = notif.createdAt || new Date().toISOString();

    const record = {
      id,
      organizationId,
      userId,
      teamName,
      title,
      message,
      type,
      read,
      actionUrl,
      createdAt
    };

    if (isDbOnline()) {
      try {
        await pool.query(
          `INSERT INTO team_notifications (id, organization_id, user_id, team_name, title, message, type, read, action_url, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [id, organizationId, userId, teamName, title, message, type, read, actionUrl, createdAt]
        );
      } catch (err: any) {
        console.error('[crmDataCore] Error inserting notification into DB:', err.message);
        if (!isMemoryFallbackAllowed()) {
          throw { status: 503, code: 'DATABASE_ERROR', message: 'Failed to persist notification.' };
        }
      }
    } else if (!isMemoryFallbackAllowed()) {
      throw { status: 503, code: 'DATABASE_UNAVAILABLE', message: 'Database unavailable: notification not persisted.' };
    }
    if (isMemoryFallbackAllowed()) {
      this.memoryNotifications.unshift(record);
    }

    publishCrmEvent({
      type: 'NOTIFICATION',
      organizationId,
      actor: notif.actor || { id: userId || 'system', name: 'System', role: 'System' },
      data: record,
      message: `Notification: ${title}`
    });

    return record;
  }

  public async markNotificationRead(id: string, orgId?: string, userId?: string): Promise<any> {
    let updated: any = null;
    if (isDbOnline()) {
      try {
        let query = `UPDATE team_notifications SET read = true WHERE id = $1`;
        const params: any[] = [id];
        if (orgId && orgId !== 'global') {
          params.push(orgId);
          query += ` AND organization_id = $${params.length}`;
        }
        if (userId) {
          params.push(userId);
          query += ` AND (user_id = $${params.length} OR user_id IS NULL)`;
        }
        query += ` RETURNING id, organization_id as "organizationId", team_name as "teamName", user_id as "userId", title, message, type, read, action_url as "actionUrl", created_at as "createdAt"`;
        const res = await pool.query(query, params);
        if (res.rows.length > 0) {
          updated = res.rows[0];
        }
      } catch (err: any) {
        console.warn('[crmDataCore] Error updating notification in DB:', err.message);
      }
    }

    const mem = this.memoryNotifications.find(n => n.id === id && (!orgId || orgId === 'global' || n.organizationId === orgId));
    if (mem) {
      mem.read = true;
      if (!updated) updated = mem;
    }

    if (updated) {
      publishCrmEvent({
        type: 'NOTIFICATION',
        organizationId: orgId || updated.organizationId,
        actor: { id: userId || 'system', name: 'User', role: 'User' },
        data: { id, read: true, organizationId: orgId || updated.organizationId }
      });
    }

    return updated;
  }

  public async markAllNotificationsRead(orgId?: string, userId?: string): Promise<number> {
    let count = 0;
    if (isDbOnline()) {
      try {
        let query = `UPDATE team_notifications SET read = true WHERE read = false`;
        const params: any[] = [];
        if (orgId && orgId !== 'global') {
          params.push(orgId);
          query += ` AND organization_id = $${params.length}`;
        }
        if (userId) {
          params.push(userId);
          query += ` AND (user_id = $${params.length} OR user_id IS NULL)`;
        }
        const res = await pool.query(query, params);
        count = res.rowCount || 0;
      } catch (err: any) {
        console.warn('[crmDataCore] Error markAllNotificationsRead in DB:', err.message);
      }
    }

    this.memoryNotifications.forEach(n => {
      if ((!orgId || orgId === 'global' || n.organizationId === orgId) && (!userId || !n.userId || n.userId === userId)) {
        if (!n.read) {
          n.read = true;
          count++;
        }
      }
    });

    if (orgId) {
      publishCrmEvent({
        type: 'NOTIFICATION',
        organizationId: orgId,
        actor: { id: userId || 'system', name: 'User', role: 'User' },
        data: { allRead: true, organizationId: orgId, userId, count }
      });
    }

    return count;
  }

  public async deleteNotification(id: string, orgId?: string): Promise<boolean> {
    let deleted = false;
    if (isDbOnline()) {
      try {
        let query = `DELETE FROM team_notifications WHERE id = $1`;
        const params: any[] = [id];
        if (orgId && orgId !== 'global') {
          params.push(orgId);
          query += ` AND organization_id = $${params.length}`;
        }
        const res = await pool.query(query, params);
        deleted = (res.rowCount || 0) > 0;
      } catch (err: any) {
        console.warn('[crmDataCore] Error deleteNotification in DB:', err.message);
      }
    }

    const prevLen = this.memoryNotifications.length;
    this.memoryNotifications = this.memoryNotifications.filter(n => !(n.id === id && (!orgId || orgId === 'global' || n.organizationId === orgId)));
    if (this.memoryNotifications.length < prevLen) deleted = true;

    if (deleted && orgId) {
      publishCrmEvent({
        type: 'NOTIFICATION',
        organizationId: orgId,
        actor: { id: 'system', name: 'User', role: 'User' },
        data: { id, deleted: true, organizationId: orgId }
      });
    }

    return deleted;
  }

  public async getActivities(filter?: any): Promise<any> { return this.query('activities', filter); }
  public async recordActivity(data: any, actor?: any): Promise<any> { return this.insert('activities', data); }

  public async recordAuditLog(log: any): Promise<any> { return this.insert('audit_logs', log); }
  public async getAuditLogs(filter?: any): Promise<any> { return this.query('audit_logs', filter); }

  public async deleteLead(id: any, actor?: any): Promise<any> { return this.update('leads', id, { status: 'Inactive' }); }
  public async deleteDeal(id: any, actor?: any): Promise<any> { return this.update('deals', id, { status: 'Inactive' }); }
  public async deleteCustomer(id: any, actor?: any): Promise<any> { return this.update('customers', id, { status: 'Inactive' }); }

  public async getProducts(filter?: any): Promise<any> { return this.query('products', filter); }
  public async getProductById(id: any): Promise<any> { const r = await this.query('products', { id }); return r[0]; }
  public async createProduct(data: any, actor?: any): Promise<any> { return this.insert('products', data); }
  public async updateProduct(id: any, updates: any, actor?: any): Promise<any> { return this.update('products', id, updates); }
}

export const crmDataCore = new CrmDataCore();
