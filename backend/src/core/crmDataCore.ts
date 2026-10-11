import crypto from 'crypto';
import { pool, isDbOnline } from '../db/client.js';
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
  createdAt: string;
  updatedAt: string;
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

  public async addNotification(notif: any): Promise<any> { return this.insert('notifications', notif); }
  public async getNotifications(filter?: any): Promise<any> { return this.query('notifications', filter); }
  public async markNotificationRead(id: any, org?: any): Promise<any> { return this.update('notifications', id, { read: true }); }
  public async markAllNotificationsRead(org?: any, user?: any): Promise<any> { return 1; }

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
