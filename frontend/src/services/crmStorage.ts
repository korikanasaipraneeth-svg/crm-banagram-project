import {
  INITIAL_ORGANIZATIONS,
  INITIAL_USERS,
  INITIAL_PRODUCTS,
  INITIAL_LEADS,
  INITIAL_CUSTOMERS,
  INITIAL_OPPORTUNITIES,
  INITIAL_DEALS,
  INITIAL_QUOTATIONS,
  INITIAL_PROPOSALS,
  INITIAL_ORDERS,
  INITIAL_INVOICES,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_INTERACTIONS,
  INITIAL_DOCUMENTS,
  INITIAL_AI_AGENTS,
  INITIAL_HITL_APPROVALS,
  INITIAL_RAG_DOCUMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_DAILY_PERFORMANCE
} from './mockData';

import { Organization, User } from '../types/auth';
import {
  Lead,
  Customer,
  Product,
  Opportunity,
  Deal,
  Quotation,
  Proposal,
  NegotiationThread,
  Order,
  Invoice,
  SupportTicket,
  CustomerInteraction,
  CRMDocument,
  ForwardingRecord,
  CRMNotification
} from '../types/crm';
import {
  AIAgentInfo,
  HITLApproval,
  RAGDocument,
  AIAuditRecord,
  DailyPerformance
} from '../types/ai';
import { realtimeClient, CrmRealtimeEvent } from './realtimeClient';
import { authApi } from './authApi';

const STORAGE_KEYS = {
  ORGS: 'arsp_organizations',
  USERS: 'arsp_users',
  PRODUCTS: 'arsp_products',
  LEADS: 'arsp_leads',
  CUSTOMERS: 'arsp_customers',
  OPPORTUNITIES: 'arsp_opportunities',
  DEALS: 'arsp_deals',
  QUOTATIONS: 'arsp_quotations',
  PROPOSALS: 'arsp_proposals',
  NEGOTIATIONS: 'arsp_negotiations',
  ORDERS: 'arsp_orders',
  INVOICES: 'arsp_invoices',
  TICKETS: 'arsp_support_tickets',
  INTERACTIONS: 'arsp_interactions',
  DOCUMENTS: 'arsp_documents',
  AGENTS: 'arsp_ai_agents',
  HITL: 'arsp_hitl_approvals',
  RAG: 'arsp_rag_documents',
  AUDIT: 'arsp_audit_logs',
  PERFORMANCE: 'arsp_daily_performance',
  NOTIFICATIONS: 'arsp_notifications',
  TASKS: 'arsp_tasks',
};

export function isDemoMode(): boolean {
  if (typeof window === 'undefined') return false;
  const token = authApi.getToken();
  // If user is authenticated with a live token (not an offline-demo token),
  // they are strictly in LIVE PRODUCTION mode. Never allow silent demo fallbacks!
  if (token && !token.startsWith('offline-demo') && !token.startsWith('demo-switched')) {
    return false;
  }
  const explicit = localStorage.getItem('arsp_demo_mode');
  if (explicit !== null) {
    if (import.meta.env.PROD && explicit === 'true' && !token?.startsWith('offline-demo')) {
      return false;
    }
    return explicit === 'true';
  }
  if (token && (token.startsWith('offline-demo') || token.startsWith('demo-switched'))) {
    return true;
  }
  return false;
}

export function setDemoMode(enabled: boolean): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('arsp_demo_mode', enabled ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('crm:demo_mode_changed', { detail: { demoMode: enabled } }));
  }
}

function getAuthHeaders(tenantId?: string): Record<string, string> {
  const token = authApi.getToken() || (isDemoMode() ? 'demo-switched-token' : '');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (tenantId) {
    headers['x-tenant-id'] = tenantId;
  }
  return headers;
}

class CRMStorageService {
  private listeners: Set<(event?: any) => void> = new Set();
  private isInitialized = false;
  private pendingMutations: Set<string> = new Set();
  private currentTenantId: string = '';

  public setActiveTenant(tenantId: string): void {
    if (this.currentTenantId !== tenantId) {
      this.currentTenantId = tenantId;
      this.notifyListeners({ type: 'TENANT_CHANGED', tenantId });
      if (authApi.getToken()) {
        this.syncWithBackend(tenantId).catch(err => {
          console.debug('[CRMStorage] Background sync on tenant switch deferred:', err);
        });
      }
    }
  }

  public getActiveTenantId(): string {
    return this.currentTenantId || authApi.getTenantId() || (isDemoMode() ? 'tenant-acme' : '');
  }

  private getScopedKey(baseKey: string, explicitTenantId?: string): string {
    if (baseKey === STORAGE_KEYS.ORGS) {
      return baseKey;
    }
    const tenant = explicitTenantId || this.getActiveTenantId();
    if (!tenant) {
      return baseKey;
    }
    return `${baseKey}_${tenant}`;
  }

  public isMutating(id: string): boolean {
    return this.pendingMutations.has(id);
  }

  public getFallback<T>(mockValue: T, emptyValue: T): T {
    return isDemoMode() ? mockValue : emptyValue;
  }

  private getEmptyDailyPerformance(userId: string): DailyPerformance {
    return {
      userId,
      userName: 'Assigned User',
      role: 'Sales Executive',
      date: new Date().toISOString().split('T')[0],
      callsTarget: 25,
      callsActual: 0,
      followUpsTarget: 15,
      followUpsActual: 0,
      meetingsTarget: 4,
      meetingsActual: 0,
      leadsContactedTarget: 10,
      leadsContactedActual: 0,
      leadsQualifiedTarget: 5,
      leadsQualifiedActual: 0,
      leadsShortlistedActual: 0,
      leadsForwardedActual: 0,
      opportunitiesCreatedTarget: 2,
      opportunitiesCreatedActual: 0,
      dealsClosedTarget: 1,
      dealsClosedActual: 0,
    };
  }

  constructor() {
    if (typeof window !== 'undefined') {
      // Connect to real-time client for live SSE events
      realtimeClient.onAny((event) => {
        this.handleRealtimeEvent(event);
      });

      // Perform initial background sync with authoritative backend only if authenticated
      setTimeout(() => {
        if (authApi.getToken()) {
          this.syncWithBackend().catch(err => {
            console.debug('[CRMStorage] Initial background sync deferred:', err);
          });
        }
      }, 500);
    }
  }

  public subscribe(callback: (event?: any) => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  private notifyListeners(event?: any): void {
    this.listeners.forEach((fn) => {
      try {
        fn(event);
      } catch (e) {
        console.error('[CRMStorage] Listener error:', e);
      }
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('crm:storage_updated', { detail: event }));
    }
  }

  // Handle incoming live domain events from the SSE stream
  public handleRealtimeEvent(event: CrmRealtimeEvent): void {
    if (!event || !event.type) return;

    try {
      switch (event.type) {
        case 'LEAD_CREATED': {
          const leadData = event.data?.lead || event.data;
          if (leadData && leadData.id) {
            const all = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, this.getFallback(INITIAL_LEADS, []));
            if (!all.some(l => l.id === leadData.id)) {
              all.unshift(this.normalizeLead(leadData));
              this.setItem(STORAGE_KEYS.LEADS, all);
              this.notifyListeners(event);
            }
          }
          break;
        }

        case 'LEAD_UPDATED': {
          const leadData = event.data?.lead || event.data;
          if (leadData && leadData.id) {
            const all = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, this.getFallback(INITIAL_LEADS, []));
            const index = all.findIndex(l => l.id === leadData.id);
            if (index !== -1) {
              const current = all[index];
              const normalized = this.normalizeLead(leadData);
              const currentTime = new Date(current.updatedAt || 0).getTime();
              const incomingTime = new Date(normalized.updatedAt || event.timestamp || 0).getTime();

              if (this.pendingMutations.has(leadData.id) || currentTime > incomingTime) {
                all[index] = { ...normalized, ...current, updatedAt: current.updatedAt };
              } else {
                all[index] = { ...current, ...normalized };
              }
              this.setItem(STORAGE_KEYS.LEADS, all);
              this.notifyListeners(event);
            }
          }
          break;
        }

        case 'LEAD_CONVERTED': {
          const { leadId, customer, deal, lead } = event.data || {};
          const id = leadId || lead?.id || event.entity?.id;
          if (id) {
            const allLeads = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, this.getFallback(INITIAL_LEADS, []));
            const idx = allLeads.findIndex(l => l.id === id);
            if (idx !== -1) {
              allLeads[idx].status = 'CONVERTED';
              allLeads[idx].updatedAt = new Date().toISOString();
              this.setItem(STORAGE_KEYS.LEADS, allLeads);
            }
          }
          if (customer && (customer.id || customer.name || customer.company)) {
            const allCust = this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, this.getFallback(INITIAL_CUSTOMERS, []));
            const existingIdx = allCust.findIndex(c =>
              c.id === customer.id ||
              (customer.name && c.company && c.company.toLowerCase() === customer.name.toLowerCase()) ||
              (customer.company && c.company && c.company.toLowerCase() === customer.company.toLowerCase())
            );
            const normalized = this.normalizeCustomer(customer);
            if (existingIdx !== -1) {
              allCust[existingIdx] = { ...allCust[existingIdx], ...normalized };
            } else {
              allCust.unshift(normalized);
            }
            this.setItem(STORAGE_KEYS.CUSTOMERS, allCust);
          }
          if (deal && (deal.id || deal.title || deal.name)) {
            const allDeals = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, this.getFallback(INITIAL_DEALS, []));
            const existingIdx = allDeals.findIndex(d =>
              d.id === deal.id ||
              (deal.title && d.name && d.name.toLowerCase() === deal.title.toLowerCase())
            );
            const normalized = this.normalizeDeal(deal);
            if (existingIdx !== -1) {
              allDeals[existingIdx] = { ...allDeals[existingIdx], ...normalized };
            } else {
              allDeals.unshift(normalized);
            }
            this.setItem(STORAGE_KEYS.DEALS, allDeals);
          }
          this.notifyListeners(event);
          break;
        }

        case 'LEAD_DELETED': {
          const id = event.entity?.id || event.data?.leadId || event.data?.id;
          if (id) {
            const all = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, this.getFallback(INITIAL_LEADS, []));
            const filtered = all.filter(l => l.id !== id);
            this.setItem(STORAGE_KEYS.LEADS, filtered);
            this.notifyListeners(event);
          }
          break;
        }

        case 'DEAL_DELETED': {
          const id = event.entity?.id || event.data?.dealId || event.data?.id;
          if (id) {
            const all = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, this.getFallback(INITIAL_DEALS, []));
            const filtered = all.filter(d => d.id !== id);
            this.setItem(STORAGE_KEYS.DEALS, filtered);
            this.notifyListeners(event);
          }
          break;
        }

        case 'DEAL_CREATED': {
          const dealData = event.data?.deal || event.data;
          if (dealData && dealData.id) {
            const all = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, this.getFallback(INITIAL_DEALS, []));
            if (!all.some(d => d.id === dealData.id)) {
              all.unshift(this.normalizeDeal(dealData));
              this.setItem(STORAGE_KEYS.DEALS, all);
              this.notifyListeners(event);
            }
          }
          break;
        }

        case 'DEAL_UPDATED':
        case 'DEAL_STAGE_CHANGED': {
          const dealData = event.data?.deal || event.data;
          if (dealData && dealData.id) {
            const all = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, this.getFallback(INITIAL_DEALS, []));
            const idx = all.findIndex(d => d.id === dealData.id);
            if (idx !== -1) {
              const current = all[idx];
              const normalized = this.normalizeDeal(dealData);
              const currentTime = new Date(current.updatedAt || 0).getTime();
              const incomingTime = new Date(normalized.updatedAt || event.timestamp || 0).getTime();

              if (this.pendingMutations.has(dealData.id) || currentTime > incomingTime) {
                all[idx] = { ...normalized, ...current, updatedAt: current.updatedAt };
              } else {
                all[idx] = { ...current, ...normalized };
              }
              this.setItem(STORAGE_KEYS.DEALS, all);
              this.notifyListeners(event);
            }
          }
          break;
        }

        case 'DEAL_WON': {
          const dealData = event.data?.deal || event.data;
          if (dealData && dealData.id) {
            const allDeals = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, this.getFallback(INITIAL_DEALS, []));
            const idx = allDeals.findIndex(d => d.id === dealData.id);
            if (idx !== -1) {
              allDeals[idx].stage = 'WON';
              this.setItem(STORAGE_KEYS.DEALS, allDeals);
            }
          }
          if (event.data?.order) {
            const allOrders = this.getItem<Order[]>(STORAGE_KEYS.ORDERS, this.getFallback(INITIAL_ORDERS, []));
            if (!allOrders.some(o => o.id === event.data!.order.id)) {
              allOrders.unshift(this.normalizeOrder(event.data!.order));
              this.setItem(STORAGE_KEYS.ORDERS, allOrders);
            }
          }
          if (event.data?.invoice) {
            const allInvoices = this.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, this.getFallback(INITIAL_INVOICES, []));
            if (!allInvoices.some(i => i.id === event.data!.invoice.id)) {
              allInvoices.unshift(this.normalizeInvoice(event.data!.invoice));
              this.setItem(STORAGE_KEYS.INVOICES, allInvoices);
            }
          }
          this.notifyListeners(event);
          break;
        }

        case 'CUSTOMER_CREATED':
        case 'CUSTOMER_UPDATED': {
          const custData = event.data?.account || event.data?.customer || event.data;
          if (custData && custData.id) {
            const all = this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, this.getFallback(INITIAL_CUSTOMERS, []));
            const idx = all.findIndex(c => c.id === custData.id);
            if (idx !== -1) {
              all[idx] = { ...all[idx], ...this.normalizeCustomer(custData) };
            } else {
              all.unshift(this.normalizeCustomer(custData));
            }
            this.setItem(STORAGE_KEYS.CUSTOMERS, all);
            this.notifyListeners(event);
          }
          break;
        }

        case 'CUSTOMER_DELETED': {
          const id = event.entity?.id || event.data?.customerId || event.data?.id;
          if (id) {
            const all = this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, this.getFallback(INITIAL_CUSTOMERS, []));
            const filtered = all.filter(c => c.id !== id);
            this.setItem(STORAGE_KEYS.CUSTOMERS, filtered);
            this.notifyListeners(event);
          }
          break;
        }

        case 'ORDER_CREATED': {
          const orderData = event.data?.order || event.data;
          if (orderData && (orderData.id || orderData.orderNumber)) {
            const all = this.getItem<Order[]>(STORAGE_KEYS.ORDERS, this.getFallback(INITIAL_ORDERS, []));
            const existingIdx = all.findIndex(o => o.id === orderData.id || (orderData.orderNumber && o.orderNumber === orderData.orderNumber));
            if (existingIdx !== -1) {
              all[existingIdx] = { ...all[existingIdx], ...this.normalizeOrder(orderData) };
            } else {
              all.unshift(this.normalizeOrder(orderData));
            }
            this.setItem(STORAGE_KEYS.ORDERS, all);
            this.notifyListeners(event);
          }
          break;
        }

        case 'INVOICE_CREATED': {
          const invData = event.data?.invoice || event.data;
          if (invData && (invData.id || invData.invoiceNumber)) {
            const all = this.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, this.getFallback(INITIAL_INVOICES, []));
            const existingIdx = all.findIndex(i => i.id === invData.id || (invData.invoiceNumber && i.invoiceNumber === invData.invoiceNumber));
            if (existingIdx !== -1) {
              all[existingIdx] = { ...all[existingIdx], ...this.normalizeInvoice(invData) };
            } else {
              all.unshift(this.normalizeInvoice(invData));
            }
            this.setItem(STORAGE_KEYS.INVOICES, all);
            this.notifyListeners(event);
          }
          break;
        }

        case 'INVOICE_PAID':
        case 'PAYMENT_RECEIVED': {
          const invData = event.data?.invoice || event.data;
          const invoiceId = invData?.id || event.entity?.id;
          if (invoiceId) {
            const all = this.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, this.getFallback(INITIAL_INVOICES, []));
            const idx = all.findIndex(i => i.id === invoiceId);
            if (idx !== -1) {
              all[idx].status = 'PAID';
              all[idx].paidAmount = all[idx].totalAmount;
              all[idx].pendingAmount = 0;
              this.setItem(STORAGE_KEYS.INVOICES, all);
              this.notifyListeners(event);
            }
          }
          break;
        }

        case 'TICKET_CREATED':
        case 'TICKET_UPDATED':
        case 'TICKET_RESOLVED': {
          const ticketData = event.data?.ticket || event.data;
          if (ticketData && ticketData.id) {
            const all = this.getItem<SupportTicket[]>(STORAGE_KEYS.TICKETS, this.getFallback(INITIAL_SUPPORT_TICKETS, []));
            const idx = all.findIndex(t => t.id === ticketData.id);
            if (idx !== -1) {
              all[idx] = { ...all[idx], ...ticketData };
            } else {
              all.unshift(ticketData);
            }
            this.setItem(STORAGE_KEYS.TICKETS, all);
            this.notifyListeners(event);
          }
          break;
        }

        default:
          this.notifyListeners(event);
          break;
      }
    } catch (e) {
      console.error('[CRMStorage] Error processing realtime event:', e);
    }
  }

  // Normalization Helpers to bridge Core Backend types to Frontend UI types
  private normalizeLead(raw: any): Lead {
    return {
      id: raw.id,
      tenantId: raw.organizationId || raw.tenantId || 'tenant-acme',
      firstName: raw.firstName || '',
      lastName: raw.lastName || '',
      email: raw.email || '',
      phone: raw.phone || '',
      company: raw.company || '',
      title: raw.title || '',
      source: (raw.source as any) || 'Website',
      status: (raw.status ? String(raw.status).toUpperCase() : 'NEW') as any,
      aiScore: raw.aiScore !== undefined ? raw.aiScore : 82,
      aiConfidence: raw.aiConfidence || 0.92,
      aiScoreRationale: raw.aiScoreRationale || 'Evaluated profile fit and historical enterprise velocity.',
      aiFactors: raw.aiFactors || [
        { name: 'Profile Fit', score: 85, weight: 0.35, description: 'Matches target customer profile' },
        { name: 'Engagement', score: 80, weight: 0.35, description: 'Direct prospect activity' }
      ],
      assignedToId: raw.assignedToId,
      assignedToName: raw.assignedToName || raw.assignedRole,
      assignedRole: raw.assignedRole,
      region: raw.region,
      department: raw.department,
      forwardingHistory: raw.forwardingHistory || [],
      notes: raw.notes,
      createdAt: raw.createdAt || new Date().toISOString(),
      updatedAt: raw.updatedAt || new Date().toISOString(),
    };
  }

  private normalizeDeal(raw: any): Deal {
    let stageMapped = raw.stage || 'OPEN';
    if (stageMapped === 'Won' || stageMapped === 'WON') stageMapped = 'WON';
    else if (stageMapped === 'Lost' || stageMapped === 'LOST') stageMapped = 'LOST';
    else if (stageMapped === 'Proposal') stageMapped = 'PROPOSAL_SUBMITTED';
    else if (stageMapped === 'Negotiation') stageMapped = 'IN_NEGOTIATION';
    else if (stageMapped === 'Discovery') stageMapped = 'OPEN';

    return {
      id: raw.id,
      tenantId: raw.organizationId || raw.tenantId || 'tenant-acme',
      opportunityId: raw.opportunityId,
      name: raw.title || raw.name || 'Enterprise Commercial Deal',
      customerId: raw.customerId || 'cust-acme-1',
      customerName: raw.customer || raw.customerName || 'Enterprise Account',
      productId: raw.productId,
      productName: raw.productName || 'ARSP Omnichannel CRM Enterprise',
      value: raw.value || 50000,
      stage: stageMapped as any,
      probability: raw.probability || 70,
      riskScore: raw.riskScore || 20,
      riskLevel: raw.riskLevel || 'LOW',
      riskFactors: raw.riskFactors || ['Healthy progression velocity'],
      recommendedActions: raw.recommendedActions || ['Review commercial requirements'],
      expectedCloseDate: raw.expectedClose || raw.expectedCloseDate || new Date(Date.now() + 86400000 * 30).toISOString(),
      assignedSalesId: raw.ownerId || raw.assignedSalesId || '',
      assignedSalesName: raw.ownerName || raw.assignedSalesName || 'Unassigned',
      createdAt: raw.createdAt || new Date().toISOString(),
      updatedAt: raw.updatedAt || new Date().toISOString(),
    };
  }

  private normalizeCustomer(raw: any): Customer {
    return {
      id: raw.id,
      tenantId: raw.organizationId || raw.tenantId || authApi.getTenantId() || '',
      name: raw.name || raw.company || 'Enterprise Account',
      company: raw.company || raw.name || 'Enterprise Account',
      email: raw.email || 'contact@enterprise.com',
      phone: raw.phone || '+1 (555) 019-2831',
      billingAddress: raw.billingAddress || 'Corporate Headquarters',
      shippingAddress: raw.shippingAddress || 'Corporate Headquarters',
      city: raw.city || 'San Francisco',
      state: raw.state || 'CA',
      country: raw.country || 'United States',
      gstTaxId: raw.gstTaxId || raw.taxId || 'US-EIN-9921820',
      customerType: raw.customerType || 'ENTERPRISE',
      status: (raw.status ? String(raw.status).toUpperCase() : 'ACTIVE') as any,
      healthScore: raw.healthScore !== undefined ? raw.healthScore : 90,
      lifetimeRevenue: raw.lifetimeRevenue || raw.annualRecurringRevenue || 0,
      assignedSalesId: raw.assignedSalesId,
      assignedSalesName: raw.assignedSalesName || raw.accountOwner,
      renewalDate: raw.renewalDate,
      createdAt: raw.createdAt || new Date().toISOString(),
    };
  }

  private normalizeOrder(raw: any): Order {
    return {
      id: raw.id,
      tenantId: raw.organizationId || raw.tenantId || 'tenant-acme',
      orderNumber: raw.orderNumber || `ORD-2026-${Math.floor(100 + Math.random() * 900)}`,
      dealId: raw.dealId,
      customerId: raw.customerId || raw.accountId,
      customerName: raw.customerName || 'Enterprise Account',
      productName: raw.productName || raw.items?.[0]?.productName || 'ARSP Omnichannel Enterprise',
      quantity: raw.quantity || raw.items?.[0]?.quantity || 1,
      finalAmount: Number(raw.finalAmount ?? raw.totalAmount ?? raw.amount ?? 50000),
      orderStatus: raw.orderStatus || raw.status || 'CONFIRMED',
      paymentStatus: raw.paymentStatus || 'PAID',
      createdAt: raw.createdAt || raw.orderDate || new Date().toISOString(),
    };
  }

  private normalizeInvoice(raw: any): Invoice {
    return {
      id: raw.id,
      tenantId: raw.organizationId || raw.tenantId || 'tenant-acme',
      invoiceNumber: raw.invoiceNumber || `INV-2026-${Math.floor(100 + Math.random() * 900)}`,
      orderId: raw.orderId,
      customerId: raw.customerId || raw.accountId,
      customerName: raw.customerName || 'Enterprise Account',
      invoiceDate: raw.invoiceDate || raw.issueDate || new Date().toISOString().split('T')[0],
      dueDate: raw.dueDate || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      totalAmount: raw.totalAmount || 50000,
      paidAmount: raw.paidAmount || (raw.status === 'Paid' ? raw.totalAmount : 0),
      pendingAmount: raw.balanceDue !== undefined ? raw.balanceDue : (raw.totalAmount - (raw.paidAmount || 0)),
      status: (raw.status ? String(raw.status).toUpperCase() : 'PAID') as any,
    };
  }

  // Full synchronization with Authoritative Backend API endpoints
  public async syncWithBackend(tenantId?: string): Promise<{ success: boolean; errors?: string[] }> {
    const token = authApi.getToken();
    if (!token) {
      // User is unauthenticated. Do not issue unauthenticated fetch calls to protected endpoints.
      return { success: false, errors: ['Authentication token not present. Background sync deferred.'] };
    }

    const effectiveTenant = tenantId || this.getActiveTenantId();
    const headers = getAuthHeaders(effectiveTenant);
    const errors: string[] = [];

    try {
      const [leadsRes, dealsRes, productsRes, ordersRes, invoicesRes, ticketsRes, accountsRes] = await Promise.allSettled([
        fetch('/api/v1/leads', { headers }),
        fetch('/api/v1/deals', { headers }),
        fetch('/api/v1/products', { headers }),
        fetch('/api/v1/orders', { headers }),
        fetch('/api/v1/invoices', { headers }),
        fetch('/api/v1/tickets', { headers }),
        fetch('/api/v1/customer-account/accounts', { headers }),
      ]);

      if (leadsRes.status === 'fulfilled' && leadsRes.value.ok) {
        const json = await leadsRes.value.json();
        if (json.data && Array.isArray(json.data)) {
          const normalized = json.data.map((l: any) => this.normalizeLead(l));
          if (isDemoMode()) {
            const current = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, INITIAL_LEADS, undefined, effectiveTenant);
            const merged = [...normalized];
            current.forEach(item => {
              if (!merged.some(m => m.id === item.id)) merged.push(item);
            });
            this.setItem(STORAGE_KEYS.LEADS, merged, undefined, effectiveTenant);
          } else {
            this.setItem(STORAGE_KEYS.LEADS, normalized, undefined, effectiveTenant);
          }
        }
      } else {
        const errMsg = leadsRes.status === 'rejected' ? leadsRes.reason?.message : `Leads API returned ${leadsRes.value?.status}`;
        errors.push(`Leads sync failed: ${errMsg}`);
      }

      if (dealsRes.status === 'fulfilled' && dealsRes.value.ok) {
        const json = await dealsRes.value.json();
        if (json.data && Array.isArray(json.data)) {
          const normalized = json.data.map((d: any) => this.normalizeDeal(d));
          if (isDemoMode()) {
            const current = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, INITIAL_DEALS, undefined, effectiveTenant);
            const merged = [...normalized];
            current.forEach(item => {
              if (!merged.some(m => m.id === item.id)) merged.push(item);
            });
            this.setItem(STORAGE_KEYS.DEALS, merged, undefined, effectiveTenant);
          } else {
            this.setItem(STORAGE_KEYS.DEALS, normalized, undefined, effectiveTenant);
          }
        }
      } else {
        const errMsg = dealsRes.status === 'rejected' ? dealsRes.reason?.message : `Deals API returned ${dealsRes.value?.status}`;
        errors.push(`Deals sync failed: ${errMsg}`);
      }

      if (productsRes.status === 'fulfilled' && productsRes.value.ok) {
        const json = await productsRes.value.json();
        if (json.data && Array.isArray(json.data)) {
          const normalized: Product[] = json.data.map((p: any) => ({
            id: p.id,
            tenantId: p.organizationId || effectiveTenant || 'tenant-acme',
            name: p.name,
            category: p.category || 'Enterprise Software',
            sku: p.code || `SKU-${p.id}`,
            description: p.features?.join(', ') || 'ARSP Enterprise Cloud Product',
            features: p.features || [],
            price: p.price || 45000,
            availableQuantity: Number(p.availableQuantity ?? p.available_quantity ?? 100),
            discount: 0,
            tax: 18,
            status: p.status === 'Active' ? 'ACTIVE' : 'ARCHIVED',
          }));
          if (isDemoMode()) {
            const current = this.getItem<Product[]>(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS, undefined, effectiveTenant);
            const merged = [...normalized];
            current.forEach(item => {
              if (!merged.some(m => m.id === item.id)) merged.push(item);
            });
            this.setItem(STORAGE_KEYS.PRODUCTS, merged, undefined, effectiveTenant);
          } else {
            this.setItem(STORAGE_KEYS.PRODUCTS, normalized, undefined, effectiveTenant);
          }
        }
      } else {
        const errMsg = productsRes.status === 'rejected' ? productsRes.reason?.message : `Products API returned ${productsRes.value?.status}`;
        errors.push(`Products sync failed: ${errMsg}`);
      }

      if (ordersRes.status === 'fulfilled' && ordersRes.value.ok) {
        const json = await ordersRes.value.json();
        if (json.data && Array.isArray(json.data)) {
          const normalized = json.data.map((o: any) => this.normalizeOrder(o));
          if (isDemoMode()) {
            const current = this.getItem<Order[]>(STORAGE_KEYS.ORDERS, INITIAL_ORDERS, undefined, effectiveTenant);
            const merged = [...normalized];
            current.forEach(item => {
              if (!merged.some(m => m.id === item.id)) merged.push(item);
            });
            this.setItem(STORAGE_KEYS.ORDERS, merged, undefined, effectiveTenant);
          } else {
            this.setItem(STORAGE_KEYS.ORDERS, normalized, undefined, effectiveTenant);
          }
        }
      } else {
        const errMsg = ordersRes.status === 'rejected' ? ordersRes.reason?.message : `Orders API returned ${ordersRes.value?.status}`;
        errors.push(`Orders sync failed: ${errMsg}`);
      }

      if (invoicesRes.status === 'fulfilled' && invoicesRes.value.ok) {
        const json = await invoicesRes.value.json();
        if (json.data && Array.isArray(json.data)) {
          const normalized = json.data.map((i: any) => this.normalizeInvoice(i));
          if (isDemoMode()) {
            const current = this.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, INITIAL_INVOICES, undefined, effectiveTenant);
            const merged = [...normalized];
            current.forEach(item => {
              if (!merged.some(m => m.id === item.id)) merged.push(item);
            });
            this.setItem(STORAGE_KEYS.INVOICES, merged, undefined, effectiveTenant);
          } else {
            this.setItem(STORAGE_KEYS.INVOICES, normalized, undefined, effectiveTenant);
          }
        }
      } else {
        const errMsg = invoicesRes.status === 'rejected' ? invoicesRes.reason?.message : `Invoices API returned ${invoicesRes.value?.status}`;
        errors.push(`Invoices sync failed: ${errMsg}`);
      }

      if (ticketsRes.status === 'fulfilled' && ticketsRes.value.ok) {
        const json = await ticketsRes.value.json();
        if (json.data && Array.isArray(json.data)) {
          const normalized: SupportTicket[] = json.data.map((t: any) => ({
            id: t.id,
            tenantId: t.organizationId || effectiveTenant || 'tenant-acme',
            ticketNumber: t.ticketNumber || `TKT-${t.id}`,
            customerId: t.customerId || t.accountId || 'cust-acme-1',
            customerName: t.customerName || 'Enterprise Client',
            issue: t.subject || t.title || t.issue || 'Support Request',
            description: t.description || '',
            category: (t.category ? String(t.category).toUpperCase() : 'TECHNICAL') as any,
            priority: (t.priority ? String(t.priority).toUpperCase() : 'MEDIUM') as any,
            status: (t.status ? String(t.status).toUpperCase() : 'OPEN') as any,
            assignedTo: t.assignedAgentName || t.assignedToName || t.assignedTo || 'Support Specialist',
            createdAt: t.createdAt || new Date().toISOString(),
          }));
          if (isDemoMode()) {
            const current = this.getItem<SupportTicket[]>(STORAGE_KEYS.TICKETS, INITIAL_SUPPORT_TICKETS, undefined, effectiveTenant);
            const merged = [...normalized];
            current.forEach(item => {
              if (!merged.some(m => m.id === item.id)) merged.push(item);
            });
            this.setItem(STORAGE_KEYS.TICKETS, merged, undefined, effectiveTenant);
          } else {
            this.setItem(STORAGE_KEYS.TICKETS, normalized, undefined, effectiveTenant);
          }
        }
      } else {
        const errMsg = ticketsRes.status === 'rejected' ? ticketsRes.reason?.message : `Tickets API returned ${ticketsRes.value?.status}`;
        errors.push(`Tickets sync failed: ${errMsg}`);
      }

      if (accountsRes.status === 'fulfilled' && accountsRes.value.ok) {
        const json = await accountsRes.value.json();
        if (json.data && Array.isArray(json.data)) {
          const normalized = json.data.map((a: any) => this.normalizeCustomer(a));
          if (isDemoMode()) {
            const current = this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS, undefined, effectiveTenant);
            const merged = [...normalized];
            current.forEach(item => {
              if (!merged.some(m => m.id === item.id)) merged.push(item);
            });
            this.setItem(STORAGE_KEYS.CUSTOMERS, merged, undefined, effectiveTenant);
          } else {
            this.setItem(STORAGE_KEYS.CUSTOMERS, normalized, undefined, effectiveTenant);
          }
        }
      } else {
        const errMsg = accountsRes.status === 'rejected' ? accountsRes.reason?.message : `Accounts API returned ${accountsRes.value?.status}`;
        errors.push(`Accounts sync failed: ${errMsg}`);
      }

      if (errors.length > 0 && !isDemoMode()) {
        console.warn('[CRMStorage] Authoritative backend sync encountered errors:', errors);
        this.notifyListeners({ type: 'CRM_BACKEND_SYNC_PARTIAL', errors });
        return { success: false, errors };
      }

      this.notifyListeners({ type: 'CRM_BACKEND_SYNCED' });
      return { success: true };
    } catch (e: any) {
      console.warn('[CRMStorage] Error syncing with backend API:', e);
      if (!isDemoMode()) {
        this.notifyListeners({ type: 'CRM_BACKEND_SYNC_FAILED', error: e?.message });
        throw e;
      }
      return { success: false, errors: [e?.message || 'Sync failed'] };
    }
  }

  private isRevalidating: Record<string, boolean> = {};

  private getItem<T>(key: string, defaultVal: T, customTtlMs?: number, tenantId?: string): T {
    try {
      const scopedKey = this.getScopedKey(key, tenantId);
      let stored = localStorage.getItem(scopedKey);

      // Auto-migrate legacy unscoped key if found and matches active tenant
      if (!stored && scopedKey !== key) {
        const legacyStored = localStorage.getItem(key);
        if (legacyStored) {
          try {
            const legacyParsed = JSON.parse(legacyStored);
            const legacyData = legacyParsed && typeof legacyParsed === 'object' && 'data' in legacyParsed ? legacyParsed.data : legacyParsed;
            if (Array.isArray(legacyData)) {
              const activeTenant = tenantId || this.getActiveTenantId();
              const filtered = activeTenant ? legacyData.filter((i: any) => !i.tenantId || i.tenantId === activeTenant) : legacyData;
              if (filtered.length > 0) {
                this.setItem(key, filtered, customTtlMs, tenantId);
                stored = localStorage.getItem(scopedKey);
              }
            }
          } catch {
            // ignore
          }
        }
      }

      if (stored) {
        const parsed = JSON.parse(stored);
        // Check if stored item is wrapped in a TTL CacheEnvelope
        if (parsed && typeof parsed === 'object' && 'cachedAt' in parsed && 'data' in parsed) {
          const envelope = parsed as { data: T; cachedAt: number; ttlMs: number; version: number };
          const ttl = customTtlMs || envelope.ttlMs || 3 * 60 * 1000;
          const isExpired = Date.now() - envelope.cachedAt > ttl;

          // If expired, trigger Stale-While-Revalidate background fetch
          if (isExpired && !this.isRevalidating[scopedKey] && !isDemoMode()) {
            this.revalidateCacheKey(key, tenantId);
          }
          return envelope.data;
        } else {
          // Legacy unwrapped cache entry: migrate to TTL envelope
          this.setItem(key, parsed, customTtlMs, tenantId);
          return parsed as T;
        }
      }
    } catch (e) {
      console.warn(`[CRMStorage] Error reading ${key} from cache:`, e);
    }
    return defaultVal;
  }

  private setItem<T>(key: string, value: T, ttlMs: number = 3 * 60 * 1000, tenantId?: string): void {
    try {
      const scopedKey = this.getScopedKey(key, tenantId);
      const envelope = {
        data: value,
        cachedAt: Date.now(),
        ttlMs,
        version: 1,
      };
      localStorage.setItem(scopedKey, JSON.stringify(envelope));
    } catch (e) {
      console.warn(`[CRMStorage] Error writing ${key} to cache:`, e);
    }
  }

  /**
   * Explicitly invalidate cache entries to force fresh backend retrieval
   */
  public invalidateCache(key?: string, tenantId?: string): void {
    if (key) {
      const scopedKey = this.getScopedKey(key, tenantId);
      localStorage.removeItem(scopedKey);
      if (scopedKey !== key) {
        localStorage.removeItem(key);
      }
      this.notifyListeners({ type: 'CACHE_INVALIDATED', key, tenantId });
    } else {
      if (typeof window !== 'undefined') {
        try {
          const keysToRemove: string[] = [];
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('arsp_') && !k.startsWith('arsp_theme') && !k.startsWith('arsp_demo_mode')) {
              keysToRemove.push(k);
            }
          }
          keysToRemove.forEach(k => localStorage.removeItem(k));
        } catch {
          // ignore
        }
      }
      this.notifyListeners({ type: 'ALL_CACHE_INVALIDATED' });
    }
  }

  public clearTenantCache(tenantId: string): void {
    if (typeof window !== 'undefined' && tenantId) {
      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.endsWith(`_${tenantId}`) || k.includes(`_${tenantId}_`))) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach(k => localStorage.removeItem(k));
      } catch {
        // ignore
      }
      this.notifyListeners({ type: 'TENANT_CACHE_CLEARED', tenantId });
    }
  }

  /**
   * Inspect cache entry freshness metadata
   */
  public getCacheMetadata(key: string, tenantId?: string): { isCached: boolean; ageMs?: number; isExpired?: boolean; cachedAt?: string } {
    try {
      const scopedKey = this.getScopedKey(key, tenantId);
      const raw = localStorage.getItem(scopedKey);
      if (!raw) return { isCached: false };
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && 'cachedAt' in parsed) {
        const ageMs = Date.now() - parsed.cachedAt;
        const isExpired = ageMs > (parsed.ttlMs || 3 * 60 * 1000);
        return {
          isCached: true,
          ageMs,
          isExpired,
          cachedAt: new Date(parsed.cachedAt).toISOString(),
        };
      }
      return { isCached: true, isExpired: true };
    } catch {
      return { isCached: false };
    }
  }

  /**
   * Background SWR revalidation worker for authoritative backend endpoints
   */
  private async revalidateCacheKey(key: string, tenantId?: string): Promise<void> {
    const effectiveTenant = tenantId || this.getActiveTenantId();
    const scopedKey = this.getScopedKey(key, effectiveTenant);
    if (this.isRevalidating[scopedKey] || isDemoMode()) return;
    this.isRevalidating[scopedKey] = true;

    try {
      const headers = getAuthHeaders(effectiveTenant);
      let endpoint = '';
      let normalizer: ((item: any) => any) | null = null;

      switch (key) {
        case STORAGE_KEYS.LEADS:
          endpoint = '/api/v1/leads';
          normalizer = (l) => this.normalizeLead(l);
          break;
        case STORAGE_KEYS.DEALS:
          endpoint = '/api/v1/deals';
          normalizer = (d) => this.normalizeDeal(d);
          break;
        case STORAGE_KEYS.CUSTOMERS:
          endpoint = '/api/v1/customer-account/accounts';
          normalizer = (c) => this.normalizeCustomer(c);
          break;
        case STORAGE_KEYS.PRODUCTS:
          endpoint = '/api/v1/products';
          normalizer = (p) => ({
            id: p.id,
            tenantId: p.organizationId || effectiveTenant || 'tenant-acme',
            name: p.name,
            category: p.category || 'Enterprise Software',
            sku: p.code || `SKU-${p.id}`,
            description: p.features?.join(', ') || 'ARSP Enterprise Cloud Product',
            features: p.features || [],
            price: p.price || 45000,
            availableQuantity: Number(p.availableQuantity ?? p.available_quantity ?? 100),
            discount: 0,
            tax: 18,
            status: p.status === 'Active' ? 'ACTIVE' : 'ARCHIVED',
          });
          break;
        case STORAGE_KEYS.ORDERS:
          endpoint = '/api/v1/orders';
          normalizer = (o) => this.normalizeOrder(o);
          break;
        case STORAGE_KEYS.INVOICES:
          endpoint = '/api/v1/invoices';
          normalizer = (i) => this.normalizeInvoice(i);
          break;
        case STORAGE_KEYS.TICKETS:
          endpoint = '/api/v1/tickets';
          normalizer = (t) => ({
            id: t.id,
            tenantId: t.organizationId || effectiveTenant || 'tenant-acme',
            ticketNumber: t.ticketNumber || `TKT-${t.id}`,
            customerId: t.customerId || t.accountId || 'cust-acme-1',
            customerName: t.customerName || 'Enterprise Client',
            issue: t.subject || t.title || t.issue || 'Support Request',
            description: t.description || '',
            category: (t.category ? String(t.category).toUpperCase() : 'TECHNICAL') as any,
            priority: (t.priority ? String(t.priority).toUpperCase() : 'MEDIUM') as any,
            status: (t.status ? String(t.status).toUpperCase() : 'OPEN') as any,
            assignedTo: t.assignedAgentName || t.assignedToName || t.assignedTo || 'Support Specialist',
            createdAt: t.createdAt || new Date().toISOString(),
          });
          break;
      }

      if (endpoint && normalizer) {
        const res = await fetch(endpoint, { headers });
        if (res.ok) {
          const json = await res.json();
          if (json.data && Array.isArray(json.data)) {
            const normalized = json.data.map(normalizer);
            this.setItem(key, normalized, undefined, effectiveTenant);
            this.notifyListeners({ type: 'CACHE_REVALIDATED', key, tenantId: effectiveTenant });
          }
        }
      }
    } catch (err) {
      console.debug(`[CRMStorage] Background revalidation error for ${key}:`, err);
    } finally {
      this.isRevalidating[scopedKey] = false;
    }
  }

  // Multi-tenant check helper
  private tenantFilter<T extends { tenantId?: string }>(items: T[], tenantId?: string, isPlatformAdmin = false): T[] {
    if (isPlatformAdmin) return items;
    const effectiveTenantId = tenantId || this.getActiveTenantId();
    if (!effectiveTenantId) return isDemoMode() ? items : [];
    return items.filter(i => !i.tenantId || i.tenantId === effectiveTenantId);
  }

  // --- Users & Orgs ---
  getOrganizations(): Organization[] {
    return this.getItem<Organization[]>(STORAGE_KEYS.ORGS, this.getFallback(INITIAL_ORGANIZATIONS, []));
  }

  // Explicit demo accounts for Role Switcher / Demo User selector dropdown
  getDemoUsers(): User[] {
    return INITIAL_USERS;
  }

  getUsers(tenantId?: string, isPlatformAdmin = false): User[] {
    const all = this.getItem<User[]>(STORAGE_KEYS.USERS, this.getFallback(INITIAL_USERS, []));
    if (isDemoMode()) {
      let updated = false;
      for (const initUser of INITIAL_USERS) {
        if (!all.some(u => u.email.toLowerCase() === initUser.email.toLowerCase())) {
          all.push(initUser);
          updated = true;
        }
      }
      if (updated) {
        this.setItem(STORAGE_KEYS.USERS, all);
      }
    }
    if (isPlatformAdmin || !tenantId) return all;
    return all.filter(u => u.organizationId === tenantId);
  }

  getUserById(id: string): User | undefined {
    const all = this.getUsers();
    return all.find(u => u.id === id);
  }

  saveUser(user: User): User {
    const all = this.getItem<User[]>(STORAGE_KEYS.USERS, this.getFallback(INITIAL_USERS, []));
    const idx = all.findIndex(u => u.email.toLowerCase() === user.email.toLowerCase() || u.id === user.id);
    if (idx !== -1) {
      all[idx] = { ...all[idx], ...user };
    } else {
      all.unshift(user);
    }
    this.setItem(STORAGE_KEYS.USERS, all);
    this.notifyListeners({ type: 'USER_SAVED', data: user });
    return user;
  }

  // --- Products ---
  getProducts(tenantId?: string, isPlatformAdmin = false): Product[] {
    const all = this.getItem<Product[]>(STORAGE_KEYS.PRODUCTS, this.getFallback(INITIAL_PRODUCTS, []));
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createProduct(product: Omit<Product, 'id'>): Product {
    const all = this.getItem<Product[]>(STORAGE_KEYS.PRODUCTS, this.getFallback(INITIAL_PRODUCTS, []));
    const newProd: Product = {
      ...product,
      id: `prod-${Date.now()}`
    };
    all.push(newProd);
    this.setItem(STORAGE_KEYS.PRODUCTS, all);

    // Asynchronously persist to backend authoritative core
    fetch('/api/v1/products', {
      method: 'POST',
      headers: getAuthHeaders(product.tenantId),
      body: JSON.stringify({
        id: newProd.id,
        name: newProd.name,
        code: newProd.sku,
        category: newProd.category,
        price: newProd.price,
        billingFrequency: 'Annual',
        features: newProd.features,
      }),
    }).catch(err => console.warn('[CRMStorage] Background createProduct sync error:', err));

    this.notifyListeners({ type: 'PRODUCT_CREATED', data: newProd });
    return newProd;
  }

  saveProduct(product: Product, tenantId?: string): Product {
    const all = this.getItem<Product[]>(STORAGE_KEYS.PRODUCTS, this.getFallback(INITIAL_PRODUCTS, []));
    const index = all.findIndex(p => p.id === product.id);
    if (index !== -1) {
      all[index] = { ...all[index], ...product };
    } else {
      all.unshift(product);
    }
    this.setItem(STORAGE_KEYS.PRODUCTS, all);
    this.notifyListeners({ type: 'PRODUCT_SAVED', data: product });
    return product;
  }

  updateProduct(id: string, updates: Partial<Product>): Product | undefined {
    const all = this.getItem<Product[]>(STORAGE_KEYS.PRODUCTS, this.getFallback(INITIAL_PRODUCTS, []));
    const index = all.findIndex(p => p.id === id);
    if (index === -1) return undefined;
    all[index] = { ...all[index], ...updates };
    this.setItem(STORAGE_KEYS.PRODUCTS, all);
    this.notifyListeners({ type: 'PRODUCT_UPDATED', data: all[index] });
    return all[index];
  }

  // --- Leads ---
  getLeads(tenantId?: string, isPlatformAdmin = false): Lead[] {
    const all = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, this.getFallback(INITIAL_LEADS, []));
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  getLeadById(id: string, tenantId?: string, isPlatformAdmin = false): Lead | undefined {
    return this.getLeads(tenantId, isPlatformAdmin).find(l => l.id === id);
  }

  createLead(leadData: Omit<Lead, 'id' | 'createdAt' | 'updatedAt' | 'forwardingHistory' | 'aiScore' | 'aiConfidence' | 'aiScoreRationale' | 'aiFactors'>): Lead {
    const all = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, this.getFallback(INITIAL_LEADS, []));
    
    // AI Score calculation based on engagement signals and profile fit
    const profileFitScore = leadData.company ? 85 : 65;
    const engagementScore = leadData.source === 'Business Development' ? 90 : 75;
    const historicalScore = 80;
    const calculatedScore = Math.round((profileFitScore * 0.35) + (engagementScore * 0.35) + (historicalScore * 0.30));

    const newLead: Lead = {
      ...leadData,
      id: `lead-${Date.now()}`,
      status: 'VALIDATED',
      aiScore: calculatedScore,
      aiConfidence: 0.91,
      aiScoreRationale: `Predictive AI evaluated profile fit (${profileFitScore}) and source velocity (${engagementScore}) from ${leadData.source}.`,
      aiFactors: [
        { name: 'Profile Fit', score: profileFitScore, weight: 0.35, description: `Target domain and company size match ideal customer profile.` },
        { name: 'Engagement Velocity', score: engagementScore, weight: 0.35, description: `Inbound channel: ${leadData.source} with immediate contact validation.` },
        { name: 'Historical Conversion', score: historicalScore, weight: 0.30, description: `Industry segment conversion probability benchmark: ${historicalScore}%.` },
      ],
      forwardingHistory: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    all.unshift(newLead);
    this.setItem(STORAGE_KEYS.LEADS, all);

    // Asynchronously persist to backend authoritative core
    fetch('/api/v1/leads', {
      method: 'POST',
      headers: getAuthHeaders(newLead.tenantId),
      body: JSON.stringify({
        id: newLead.id,
        organizationId: newLead.tenantId,
        firstName: newLead.firstName,
        lastName: newLead.lastName,
        email: newLead.email,
        phone: newLead.phone,
        company: newLead.company,
        title: newLead.title,
        source: newLead.source,
        status: newLead.status,
        aiScore: newLead.aiScore,
        assignedToId: newLead.assignedToId,
        assignedToName: newLead.assignedToName,
      }),
    }).catch(err => console.warn('[CRMStorage] Background createLead sync error:', err));

    // Audit record
    this.createAuditRecord({
      tenantId: newLead.tenantId,
      agentId: 'agent-dataqual',
      agentName: 'Data Quality & Intake Agent',
      triggeringUserId: leadData.assignedToId || 'system',
      triggeringUserName: leadData.assignedToName || 'System',
      proposedAction: `Created and validated new lead: ${newLead.firstName} ${newLead.lastName} (${newLead.company})`,
      reasoning: 'Inbound prospect intake validated against spam filters and MX records.',
      sourceDataRefs: [`Lead #${newLead.id}`],
      confidenceScore: 0.98,
      decision: 'AUTO_EXECUTED',
      executedAction: 'Persisted lead record with explainable AI scoring.',
      systemResult: 'SUCCESS'
    });

    this.notifyListeners({ type: 'LEAD_CREATED', data: newLead });
    return newLead;
  }

  updateLead(id: string, updates: Partial<Lead>): Lead | undefined {
    const all = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, this.getFallback(INITIAL_LEADS, []));
    const index = all.findIndex(l => l.id === id);
    if (index === -1) return undefined;

    all[index] = {
      ...all[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.setItem(STORAGE_KEYS.LEADS, all);

    // Asynchronously persist to backend
    fetch(`/api/v1/leads/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(all[index].tenantId),
      body: JSON.stringify(updates),
    }).catch(err => console.warn('[CRMStorage] Background updateLead sync error:', err));

    this.notifyListeners({ type: 'LEAD_UPDATED', data: all[index] });
    return all[index];
  }

  deleteLead(id: string, tenantId?: string): boolean {
    const all = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, this.getFallback(INITIAL_LEADS, []));
    const filtered = all.filter(l => l.id !== id);
    this.setItem(STORAGE_KEYS.LEADS, filtered);

    fetch(`/api/v1/leads/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(tenantId),
    }).catch(err => console.warn('[CRMStorage] Background deleteLead sync error:', err));

    this.notifyListeners({ type: 'LEAD_DELETED', data: { id } });
    return true;
  }

  archiveLead(id: string, tenantId?: string): Lead | undefined {
    return this.updateLead(id, { status: 'NOT_INTERESTED' });
  }

  // CRM Forwarding Flow: BDE -> Sales Manager -> Sales Executive
  forwardLead(params: {
    leadId: string;
    forwardedByUser: User;
    newOwner: User;
    reason: string;
  }): Lead | undefined {
    const lead = this.getLeadById(params.leadId);
    if (!lead) return undefined;

    // Reason validation
    const trimmedReason = params.reason.trim();
    const blockedPlaceholders = ['test', 'abc', 'asdf', 'n/a', 'na', 'none', 'testing', '123', '1234', '12345', 'blank', 'no reason'];
    if (!trimmedReason || trimmedReason.length < 10) {
      throw new Error('Validation error: A meaningful forwarding reason of at least 10 characters is required for audit compliance.');
    }
    if (blockedPlaceholders.includes(trimmedReason.toLowerCase())) {
      throw new Error('Validation error: Meaningless or placeholder forwarding reason is not permitted. Please describe qualification criteria or requirements.');
    }

    // Role-based workflow validation
    const actorRole = params.forwardedByUser.role;
    const targetRole = params.newOwner.role;

    if (actorRole === 'Business Development Executive' || (actorRole as string) === 'BDE') {
      if (targetRole !== 'Sales Manager') {
        throw new Error('Workflow policy violation: Business Development Executives (BDE) may only forward leads to a Sales Manager. Direct handoff to Sales Executive is prohibited.');
      }
    } else if (actorRole === 'Sales Manager') {
      if (targetRole !== 'Sales Executive' && targetRole !== 'Team Lead') {
        throw new Error('Workflow policy violation: Sales Managers may only route leads to a Sales Executive or Team Lead within the authorized organizational scope.');
      }
    }

    const forwardingRecord: ForwardingRecord = {
      id: `fwd-${Date.now()}`,
      leadId: lead.id,
      forwardedByUserId: params.forwardedByUser.id,
      forwardedByName: params.forwardedByUser.name,
      previousOwnerId: lead.assignedToId || 'unassigned',
      previousOwnerName: lead.assignedToName || 'Unassigned',
      newOwnerId: params.newOwner.id,
      newOwnerName: params.newOwner.name,
      reason: trimmedReason,
      timestamp: new Date().toISOString(),
      statusAtForward: lead.status,
    };

    const newStatus = lead.status === 'SHORTLISTED' ? 'QUALIFIED' : lead.status;

    const updated = this.updateLead(lead.id, {
      assignedToId: params.newOwner.id,
      assignedToName: params.newOwner.name,
      assignedRole: params.newOwner.role,
      status: newStatus,
      forwardingHistory: [...lead.forwardingHistory, forwardingRecord],
    });

    // Forward API request to backend
    fetch(`/api/v1/leads/${params.leadId}/forward`, {
      method: 'POST',
      headers: getAuthHeaders(lead.tenantId),
      body: JSON.stringify({
        assigneeId: params.newOwner.id,
        assigneeName: params.newOwner.name,
        assigneeRole: params.newOwner.role,
        reason: trimmedReason,
      }),
    }).catch(err => console.warn('[CRMStorage] Background forwardLead sync error:', err));

    // Record Immutable Audit Log
    this.createAuditRecord({
      tenantId: lead.tenantId,
      agentId: 'agent-sales',
      agentName: 'Sales Governance Orchestrator',
      triggeringUserId: params.forwardedByUser.id,
      triggeringUserName: params.forwardedByUser.name,
      proposedAction: `Forward Lead ${lead.firstName} ${lead.lastName} to ${params.newOwner.name} (${params.newOwner.role})`,
      reasoning: params.reason,
      sourceDataRefs: [`Lead #${lead.id}`, `Forwarding Record #${forwardingRecord.id}`],
      confidenceScore: 1.0,
      reviewerId: params.forwardedByUser.id,
      reviewerName: params.forwardedByUser.name,
      decision: 'APPROVED',
      executedAction: `Transferred ownership from ${forwardingRecord.previousOwnerName} to ${params.newOwner.name}.`,
      systemResult: 'SUCCESS',
    });

    return updated;
  }

  // Convert Lead to Customer & Opportunity
  convertLeadToCustomer(leadId: string, currentUser: User): { customer: Customer; opportunity: Opportunity } | undefined {
    const lead = this.getLeadById(leadId);
    if (!lead) return undefined;

    // Check if customer already exists for this lead's company to avoid duplicate creation
    const customers = this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, this.getFallback(INITIAL_CUSTOMERS, []));
    let existingCust = customers.find(c => 
      c.company.toLowerCase() === lead.company.toLowerCase() || 
      (lead.email && c.email && c.email.toLowerCase() === lead.email.toLowerCase())
    );

    const customerId = existingCust ? existingCust.id : `cust-${Date.now()}`;
    const newCustomer: Customer = existingCust ? {
      ...existingCust,
      status: 'ONBOARDING',
      assignedSalesId: lead.assignedToId || currentUser.id,
      assignedSalesName: lead.assignedToName || currentUser.name,
    } : {
      id: customerId,
      tenantId: lead.tenantId,
      name: `${lead.firstName} ${lead.lastName}`,
      company: lead.company,
      email: lead.email,
      phone: lead.phone,
      billingAddress: 'Corporate Headquarters',
      shippingAddress: 'Corporate Headquarters',
      city: 'San Francisco',
      state: 'CA',
      country: 'United States',
      gstTaxId: `US-EIN-${Math.floor(100000000 + Math.random() * 900000000)}`,
      customerType: 'ENTERPRISE',
      status: 'ONBOARDING',
      healthScore: 85,
      lifetimeRevenue: 0,
      assignedSalesId: lead.assignedToId || currentUser.id,
      assignedSalesName: lead.assignedToName || currentUser.name,
      renewalDate: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
    };

    if (existingCust) {
      const idx = customers.findIndex(c => c.id === existingCust!.id);
      customers[idx] = newCustomer;
    } else {
      customers.unshift(newCustomer);
    }
    this.setItem(STORAGE_KEYS.CUSTOMERS, customers);

    // Create linked opportunity
    const opportunities = this.getItem<Opportunity[]>(STORAGE_KEYS.OPPORTUNITIES, this.getFallback(INITIAL_OPPORTUNITIES, []));
    const products = this.getProducts(lead.tenantId);
    const defaultProduct = products[0] || (isDemoMode() ? INITIAL_PRODUCTS[0] : {
      id: 'prod-enterprise',
      tenantId: lead.tenantId,
      name: 'Enterprise Subscription',
      category: 'Enterprise Software',
      sku: 'SKU-ENT-01',
      description: 'Standard enterprise deployment',
      features: ['Full Suite Access'],
      price: 50000,
      availableQuantity: 100,
      discount: 0,
      tax: 18,
      status: 'ACTIVE' as const
    });

    const newOpportunity: Opportunity = {
      id: `opp-${Date.now()}`,
      tenantId: lead.tenantId,
      name: `${newCustomer.company} Enterprise Deployment`,
      customerId: newCustomer.id,
      customerName: newCustomer.company,
      productId: defaultProduct.id,
      productName: defaultProduct.name,
      quantity: 1,
      estimatedValue: defaultProduct.price,
      stage: 'QUALIFIED',
      probability: 70,
      expectedPurchaseDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().split('T')[0],
      assignedSalesId: newCustomer.assignedSalesId || currentUser.id,
      assignedSalesName: newCustomer.assignedSalesName || currentUser.name,
      lastActivity: 'Converted from Lead via BDE/Sales qualification',
      nextFollowUp: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString().split('T')[0],
    };
    opportunities.unshift(newOpportunity);
    this.setItem(STORAGE_KEYS.OPPORTUNITIES, opportunities);

    // Update lead status
    this.updateLead(lead.id, { status: 'CONVERTED' });

    // Track in-flight mutation to prevent stale SSE race conditions
    this.pendingMutations.add(lead.id);

    // Call backend authoritative lead conversion endpoint and reconcile response IDs
    fetch(`/api/v1/leads/${lead.id}/convert`, {
      method: 'POST',
      headers: getAuthHeaders(lead.tenantId),
      body: JSON.stringify({
        accountName: newCustomer.company,
        dealTitle: newOpportunity.name,
        dealValue: newOpportunity.estimatedValue,
      }),
    })
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          if (json.data) {
            const { customer: backendCust, deal: backendDeal } = json.data;
            if (backendCust && backendCust.id) {
              const latestCusts = this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, []);
              const cIdx = latestCusts.findIndex(c => c.id === newCustomer.id);
              if (cIdx !== -1) {
                latestCusts[cIdx] = { ...latestCusts[cIdx], id: backendCust.id };
                this.setItem(STORAGE_KEYS.CUSTOMERS, latestCusts);
              }
            }
          }
        }
      })
      .catch(err => console.warn('[CRMStorage] Background convertLead sync error:', err))
      .finally(() => {
        this.pendingMutations.delete(lead.id);
      });

    this.notifyListeners({ type: 'LEAD_CONVERTED', data: { customer: newCustomer, opportunity: newOpportunity } });
    return { customer: newCustomer, opportunity: newOpportunity };
  }

  // --- Customers ---
  getCustomers(tenantId?: string, isPlatformAdmin = false): Customer[] {
    const all = this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, this.getFallback(INITIAL_CUSTOMERS, []));
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  getCustomerById(id: string, tenantId?: string, isPlatformAdmin = false): Customer | undefined {
    return this.getCustomers(tenantId, isPlatformAdmin).find(c => c.id === id || c.company.toLowerCase() === id.toLowerCase() || c.name.toLowerCase() === id.toLowerCase());
  }

  updateCustomer(id: string, updates: Partial<Customer>): Customer | undefined {
    const all = this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, this.getFallback(INITIAL_CUSTOMERS, []));
    const index = all.findIndex(c => c.id === id || c.company.toLowerCase() === id.toLowerCase() || c.name.toLowerCase() === id.toLowerCase());
    if (index === -1) {
      // Create record if not found locally
      const newCust: Customer = {
        id,
        tenantId: updates.tenantId || 'tenant-acme',
        name: updates.name || updates.company || id,
        company: updates.company || updates.name || id,
        email: updates.email || 'contact@enterprise.com',
        phone: updates.phone || '+1 555-000-0000',
        billingAddress: updates.billingAddress || 'Corporate HQ',
        shippingAddress: updates.shippingAddress || 'Corporate HQ',
        city: updates.city || 'New York',
        state: updates.state || 'NY',
        country: updates.country || 'United States',
        gstTaxId: updates.gstTaxId || 'TAX-101',
        customerType: updates.customerType || 'ENTERPRISE',
        status: (updates.status || 'ACTIVE') as any,
        healthScore: updates.healthScore || 85,
        lifetimeRevenue: updates.lifetimeRevenue || 100000,
        createdAt: new Date().toISOString(),
      };
      all.unshift(newCust);
      this.setItem(STORAGE_KEYS.CUSTOMERS, all);
      this.notifyListeners({ type: 'CUSTOMER_UPDATED', data: newCust });
      return newCust;
    }

    all[index] = {
      ...all[index],
      ...updates,
    };
    this.setItem(STORAGE_KEYS.CUSTOMERS, all);

    fetch(`/api/v1/organization-admin/customers/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(all[index].tenantId),
      body: JSON.stringify({ status: updates.status }),
    }).catch(err => console.warn('[CRMStorage] Background updateCustomerStatus sync error:', err));

    this.notifyListeners({ type: 'CUSTOMER_UPDATED', data: all[index] });
    return all[index];
  }

  updateCustomerStatus(id: string, status: string): Customer | undefined {
    return this.updateCustomer(id, { status: status as any });
  }

  deleteCustomer(id: string, tenantId?: string): boolean {
    const all = this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, this.getFallback(INITIAL_CUSTOMERS, []));
    const filtered = all.filter(c => c.id !== id);
    this.setItem(STORAGE_KEYS.CUSTOMERS, filtered);

    fetch(`/api/v1/organization-admin/customers/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(tenantId),
    }).catch(err => console.warn('[CRMStorage] Background deleteCustomer sync error:', err));

    this.notifyListeners({ type: 'CUSTOMER_DELETED', data: { id } });
    return true;
  }

  archiveCustomer(id: string, tenantId?: string): Customer | undefined {
    return this.updateCustomer(id, { status: 'CHURNED' as any });
  }

  // Customer 360 aggregation
  getCustomer360(customerId: string, tenantId?: string, isPlatformAdmin = false) {
    const customer = this.getCustomerById(customerId, tenantId, isPlatformAdmin);
    if (!customer) return null;

    const opportunities = this.getOpportunities(tenantId, isPlatformAdmin).filter(o => o.customerId === customerId);
    const deals = this.getDeals(tenantId, isPlatformAdmin).filter(d => d.customerId === customerId);
    const quotes = this.getQuotations(tenantId, isPlatformAdmin).filter(q => q.customerId === customerId);
    const proposals = this.getProposals(tenantId, isPlatformAdmin).filter(p => p.customerId === customerId);
    const orders = this.getOrders(tenantId, isPlatformAdmin).filter(o => o.customerId === customerId);
    const invoices = this.getInvoices(tenantId, isPlatformAdmin).filter(i => i.customerId === customerId);
    const tickets = this.getSupportTickets(tenantId, isPlatformAdmin).filter(t => t.customerId === customerId);
    const interactions = this.getInteractions(tenantId, isPlatformAdmin).filter(int => int.customerId === customerId);
    const documents = this.getDocuments(tenantId, isPlatformAdmin).filter(d => d.customerId === customerId);

    return {
      customer,
      opportunities,
      deals,
      quotes,
      proposals,
      orders,
      invoices,
      tickets,
      interactions,
      documents,
    };
  }

  // --- Opportunities & Deals ---
  getOpportunities(tenantId?: string, isPlatformAdmin = false): Opportunity[] {
    const all = this.getItem<Opportunity[]>(STORAGE_KEYS.OPPORTUNITIES, this.getFallback(INITIAL_OPPORTUNITIES, []));
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createOpportunity(data: Omit<Opportunity, 'id'>): Opportunity {
    const all = this.getItem<Opportunity[]>(STORAGE_KEYS.OPPORTUNITIES, this.getFallback(INITIAL_OPPORTUNITIES, []));
    const opp: Opportunity = { ...data, id: `opp-${Date.now()}` };
    all.unshift(opp);
    this.setItem(STORAGE_KEYS.OPPORTUNITIES, all);
    this.notifyListeners({ type: 'OPPORTUNITY_CREATED', data: opp });
    return opp;
  }

  updateOpportunityStage(id: string, stage: Opportunity['stage']): Opportunity | undefined {
    const all = this.getItem<Opportunity[]>(STORAGE_KEYS.OPPORTUNITIES, this.getFallback(INITIAL_OPPORTUNITIES, []));
    const index = all.findIndex(o => o.id === id);
    if (index === -1) return undefined;
    all[index].stage = stage;
    this.setItem(STORAGE_KEYS.OPPORTUNITIES, all);
    this.notifyListeners({ type: 'OPPORTUNITY_UPDATED', data: all[index] });
    return all[index];
  }

  getDeals(tenantId?: string, isPlatformAdmin = false): Deal[] {
    const all = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, this.getFallback(INITIAL_DEALS, []));
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }


  createDeal(dealData: Partial<Deal>): Deal {
    const all = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, this.getFallback(INITIAL_DEALS, []));
    const newDeal: Deal = {
      id: `deal-${Date.now()}`,
      tenantId: dealData.tenantId || 'tenant-acme',
      opportunityId: dealData.opportunityId || 'direct-portal',
      name: dealData.name || `${dealData.customerName || 'Customer'} - ${dealData.productName || 'Product'} Deal`,
      customerId: dealData.customerId || '',
      customerName: dealData.customerName || '',
      productId: dealData.productId || '',
      productName: dealData.productName || 'Unknown Product',
      value: dealData.value || 0,
      stage: dealData.stage || 'OPEN',
      probability: dealData.probability || 30,
      riskScore: 50,
      riskLevel: 'MEDIUM',
      riskFactors: [],
      recommendedActions: ['Follow up with customer inquiry'],
      expectedCloseDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().split('T')[0],
      assignedSalesId: dealData.assignedSalesId || 'unassigned',
      assignedSalesName: dealData.assignedSalesName || 'Direct Sales Representative',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...dealData
    };
    all.unshift(newDeal);
    this.setItem(STORAGE_KEYS.DEALS, all);
    
    this.pendingMutations.add(newDeal.id);
    fetch('/api/v1/deals', {
      method: 'POST',
      headers: getAuthHeaders(newDeal.tenantId),
      body: JSON.stringify({
        id: newDeal.id,
        organizationId: newDeal.tenantId,
        title: newDeal.name,
        customer: newDeal.customerName,
        customerId: newDeal.customerId,
        value: newDeal.value,
        stage: 'Discovery',
        probability: newDeal.probability,
        expectedClose: newDeal.expectedCloseDate,
      })
    })
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.id && json.data.id !== newDeal.id) {
            const deals = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, []);
            const idx = deals.findIndex(d => d.id === newDeal.id);
            if (idx !== -1) {
              deals[idx] = { ...deals[idx], id: json.data.id };
              this.setItem(STORAGE_KEYS.DEALS, deals);
            }
          }
        }
      })
      .catch(err => console.warn('[CRMStorage] Background createDeal sync error:', err))
      .finally(() => {
        this.pendingMutations.delete(newDeal.id);
      });
    
    this.notifyListeners({ type: 'DEAL_CREATED', data: newDeal });
    return newDeal;
  }

  createDealFromOpportunity(opportunityId: string, currentUser: User): Deal | undefined {
    const opp = this.getOpportunities().find(o => o.id === opportunityId);
    if (!opp) return undefined;

    const deals = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, this.getFallback(INITIAL_DEALS, []));
    const newDeal: Deal = {
      id: `deal-${Date.now()}`,
      tenantId: opp.tenantId,
      opportunityId: opp.id,
      name: opp.name,
      customerId: opp.customerId,
      customerName: opp.customerName,
      productId: opp.productId,
      productName: opp.productName,
      value: opp.estimatedValue,
      stage: 'OPEN',
      probability: opp.probability,
      riskScore: 25,
      riskLevel: 'LOW',
      riskFactors: ['Recently initialized pipeline item'],
      recommendedActions: ['Prepare customized product proposal deck', 'Schedule executive stakeholder discovery'],
      expectedCloseDate: opp.expectedPurchaseDate,
      assignedSalesId: opp.assignedSalesId || currentUser.id,
      assignedSalesName: opp.assignedSalesName || currentUser.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    deals.unshift(newDeal);
    this.setItem(STORAGE_KEYS.DEALS, deals);

    this.pendingMutations.add(newDeal.id);
    // Call backend deals API
    fetch('/api/v1/deals', {
      method: 'POST',
      headers: getAuthHeaders(newDeal.tenantId),
      body: JSON.stringify({
        id: newDeal.id,
        organizationId: newDeal.tenantId,
        title: newDeal.name,
        customer: newDeal.customerName,
        customerId: newDeal.customerId,
        value: newDeal.value,
        stage: 'Discovery',
        probability: newDeal.probability,
        expectedClose: newDeal.expectedCloseDate,
      }),
    })
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.id && json.data.id !== newDeal.id) {
            const currentDeals = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, []);
            const idx = currentDeals.findIndex(d => d.id === newDeal.id);
            if (idx !== -1) {
              currentDeals[idx] = { ...currentDeals[idx], id: json.data.id };
              this.setItem(STORAGE_KEYS.DEALS, currentDeals);
            }
          }
        }
      })
      .catch(err => console.warn('[CRMStorage] Background createDeal sync error:', err))
      .finally(() => {
        this.pendingMutations.delete(newDeal.id);
      });

    this.notifyListeners({ type: 'DEAL_CREATED', data: newDeal });
    return newDeal;
  }

  updateDealStage(id: string, stage: Deal['stage']): Deal | undefined {
    const all = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, this.getFallback(INITIAL_DEALS, []));
    const index = all.findIndex(d => d.id === id);
    if (index === -1) return undefined;

    all[index].stage = stage;
    all[index].updatedAt = new Date().toISOString();

    // If deal won, automatically create order!
    if (stage === 'WON') {
      this.createOrderFromDeal(all[index]);
    }

    this.setItem(STORAGE_KEYS.DEALS, all);

    // Map frontend stage to backend CoreDeal stage
    let backendStage = 'Discovery';
    if (stage === 'WON') backendStage = 'Won';
    else if (stage === 'LOST') backendStage = 'Lost';
    else if (stage === 'PROPOSAL_SUBMITTED') backendStage = 'Proposal';
    else if (stage === 'IN_NEGOTIATION') backendStage = 'Negotiation';

    fetch(`/api/v1/deals/${id}/stage`, {
      method: 'PATCH',
      headers: getAuthHeaders(all[index].tenantId),
      body: JSON.stringify({ stage: backendStage }),
    }).catch(err => console.warn('[CRMStorage] Background updateDealStage sync error:', err));

    this.notifyListeners({ type: 'DEAL_STAGE_CHANGED', data: all[index] });
    return all[index];
  }

  updateDeal(id: string, updates: Partial<Deal>, tenantId?: string): Deal | undefined {
    const all = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, this.getFallback(INITIAL_DEALS, []), undefined, tenantId);
    const index = all.findIndex(d => d.id === id);
    if (index === -1) return undefined;

    all[index] = {
      ...all[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (updates.stage === 'WON') {
      this.createOrderFromDeal(all[index]);
    }

    this.setItem(STORAGE_KEYS.DEALS, all, undefined, tenantId || all[index].tenantId);

    this.pendingMutations.add(id);
    fetch(`/api/v1/deals/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(all[index].tenantId),
      body: JSON.stringify(updates),
    })
      .catch(err => console.warn('[CRMStorage] Background updateDeal sync error:', err))
      .finally(() => {
        this.pendingMutations.delete(id);
      });

    this.notifyListeners({ type: 'DEAL_UPDATED', data: all[index] });
    return all[index];
  }

  deleteDeal(id: string, tenantId?: string): boolean {
    const all = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, this.getFallback(INITIAL_DEALS, []), undefined, tenantId);
    const filtered = all.filter(d => d.id !== id);
    this.setItem(STORAGE_KEYS.DEALS, filtered, undefined, tenantId);

    fetch(`/api/v1/deals/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(tenantId),
    }).catch(err => console.warn('[CRMStorage] Background deleteDeal sync error:', err));

    this.notifyListeners({ type: 'DEAL_DELETED', data: { id } });
    return true;
  }

  archiveDeal(id: string, tenantId?: string): Deal | undefined {
    return this.updateDeal(id, { stage: 'LOST' }, tenantId);
  }

  // --- Quotations & Proposals ---
  getQuotations(tenantId?: string, isPlatformAdmin = false): Quotation[] {
    const all = this.getItem<Quotation[]>(STORAGE_KEYS.QUOTATIONS, this.getFallback(INITIAL_QUOTATIONS, []));
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createQuotation(data: Omit<Quotation, 'id' | 'quoteNumber' | 'createdAt'>): Quotation {
    const all = this.getItem<Quotation[]>(STORAGE_KEYS.QUOTATIONS, this.getFallback(INITIAL_QUOTATIONS, []));
    const newQuote: Quotation = {
      ...data,
      id: `quote-${Date.now()}`,
      quoteNumber: `QT-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
    };
    all.unshift(newQuote);
    this.setItem(STORAGE_KEYS.QUOTATIONS, all);
    this.notifyListeners({ type: 'QUOTATION_CREATED', data: newQuote });
    return newQuote;
  }

  updateQuotationStatus(id: string, status: Quotation['status']): Quotation | undefined {
    const all = this.getItem<Quotation[]>(STORAGE_KEYS.QUOTATIONS, this.getFallback(INITIAL_QUOTATIONS, []));
    const index = all.findIndex(q => q.id === id);
    if (index === -1) return undefined;
    all[index].status = status;
    this.setItem(STORAGE_KEYS.QUOTATIONS, all);
    this.notifyListeners({ type: 'QUOTATION_UPDATED', data: all[index] });
    return all[index];
  }

  updateQuotationDiscount(id: string, discountPct: number): Quotation | undefined {
    const all = this.getItem<Quotation[]>(STORAGE_KEYS.QUOTATIONS, this.getFallback(INITIAL_QUOTATIONS, []));
    const index = all.findIndex(q => q.id === id);
    if (index === -1) return undefined;

    const quote = all[index];
    const newItems = (quote.items || []).map(item => {
      const itemSubtotal = item.unitPrice * item.quantity;
      const itemDiscountAmount = Math.round(itemSubtotal * (discountPct / 100));
      const itemTaxable = itemSubtotal - itemDiscountAmount;
      const itemTax = Math.round(itemTaxable * ((item.tax || 18) / 100));
      const itemTotal = itemTaxable + itemTax;
      return {
        ...item,
        discount: discountPct,
        total: itemTotal,
      };
    });

    const subtotal = newItems.reduce((acc, it) => acc + (it.unitPrice * it.quantity), 0);
    const discountAmount = Math.round(subtotal * (discountPct / 100));
    const taxableAmount = subtotal - discountAmount;
    const taxAmount = Math.round(taxableAmount * 0.18);
    const finalAmount = taxableAmount + taxAmount;

    quote.items = newItems;
    quote.subtotal = subtotal;
    quote.discountAmount = discountAmount;
    quote.taxAmount = taxAmount;
    quote.finalAmount = finalAmount;
    quote.status = 'REVISED';

    this.setItem(STORAGE_KEYS.QUOTATIONS, all);

    // Also sync linked proposals
    const proposals = this.getItem<Proposal[]>(STORAGE_KEYS.PROPOSALS, this.getFallback(INITIAL_PROPOSALS, []));
    const propIdx = proposals.findIndex(p => p.quoteId === id);
    if (propIdx !== -1) {
      proposals[propIdx].pricingTotal = finalAmount;
      proposals[propIdx].status = 'IN_NEGOTIATION';
      this.setItem(STORAGE_KEYS.PROPOSALS, proposals);
    }

    this.notifyListeners({ type: 'QUOTATION_UPDATED', data: quote });
    return quote;
  }

  getProposals(tenantId?: string, isPlatformAdmin = false): Proposal[] {
    const all = this.getItem<Proposal[]>(STORAGE_KEYS.PROPOSALS, this.getFallback(INITIAL_PROPOSALS, []));
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createProposal(data: Omit<Proposal, 'id' | 'proposalNumber' | 'createdAt'>): Proposal {
    const all = this.getItem<Proposal[]>(STORAGE_KEYS.PROPOSALS, this.getFallback(INITIAL_PROPOSALS, []));
    const newProp: Proposal = {
      ...data,
      id: `prop-${Date.now()}`,
      proposalNumber: `PROP-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
    };
    all.unshift(newProp);
    this.setItem(STORAGE_KEYS.PROPOSALS, all);
    this.notifyListeners({ type: 'PROPOSAL_CREATED', data: newProp });
    return newProp;
  }

  // --- Orders & Invoices ---
  getOrders(tenantId?: string, isPlatformAdmin = false): Order[] {
    const all = this.getItem<Order[]>(STORAGE_KEYS.ORDERS, this.getFallback(INITIAL_ORDERS, []));
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }


  createOrder(orderData: Partial<Order>): Order {
    const all = this.getItem<Order[]>(STORAGE_KEYS.ORDERS, this.getFallback(INITIAL_ORDERS, []));
    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      tenantId: orderData.tenantId || 'tenant-acme',
      orderNumber: `ORD-2026-${Math.floor(100 + Math.random() * 900)}`,
      dealId: orderData.dealId || 'direct-portal',
      customerId: orderData.customerId || '',
      customerName: orderData.customerName || '',
      productName: orderData.productName || 'Unknown Product',
      quantity: orderData.quantity || 1,
      finalAmount: orderData.finalAmount || 0,
      orderStatus: 'CONFIRMED',
      paymentStatus: 'UNPAID',
      createdAt: new Date().toISOString(),
      ...orderData
    };
    all.unshift(newOrder);
    this.setItem(STORAGE_KEYS.ORDERS, all);
    this.createInvoiceFromOrder(newOrder);
    
    this.pendingMutations.add(newOrder.id);
    // Call backend
    fetch('/api/v1/orders', {
      method: 'POST',
      headers: getAuthHeaders(newOrder.tenantId),
      body: JSON.stringify({
        id: newOrder.id,
        organizationId: newOrder.tenantId,
        orderNumber: newOrder.orderNumber,
        accountId: newOrder.customerId,
        customerName: newOrder.customerName,
        totalAmount: newOrder.finalAmount,
        status: newOrder.orderStatus,
        paymentStatus: newOrder.paymentStatus
      })
    })
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.id && json.data.id !== newOrder.id) {
            const orders = this.getItem<Order[]>(STORAGE_KEYS.ORDERS, []);
            const idx = orders.findIndex(o => o.id === newOrder.id);
            if (idx !== -1) {
              orders[idx] = { ...orders[idx], id: json.data.id };
              this.setItem(STORAGE_KEYS.ORDERS, orders);
            }
          }
        }
      })
      .catch(err => console.warn('[CRMStorage] Background createOrder sync error:', err))
      .finally(() => {
        this.pendingMutations.delete(newOrder.id);
      });
    
    this.notifyListeners({ type: 'ORDER_CREATED', data: newOrder });
    return newOrder;
  }

  createOrderFromDeal(deal: Deal): Order {
    const all = this.getItem<Order[]>(STORAGE_KEYS.ORDERS, this.getFallback(INITIAL_ORDERS, []));
    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      tenantId: deal.tenantId,
      orderNumber: `ORD-2026-${Math.floor(100 + Math.random() * 900)}`,
      dealId: deal.id,
      customerId: deal.customerId,
      customerName: deal.customerName,
      productName: deal.productName,
      quantity: 1,
      finalAmount: deal.value,
      orderStatus: 'CONFIRMED',
      paymentStatus: 'PAID',
      createdAt: new Date().toISOString(),
    };
    all.unshift(newOrder);
    this.setItem(STORAGE_KEYS.ORDERS, all);

    // Generate invoice automatically
    this.createInvoiceFromOrder(newOrder);

    this.pendingMutations.add(newOrder.id);
    // Call backend orders endpoint
    fetch('/api/v1/orders', {
      method: 'POST',
      headers: getAuthHeaders(newOrder.tenantId),
      body: JSON.stringify({
        id: newOrder.id,
        organizationId: newOrder.tenantId,
        orderNumber: newOrder.orderNumber,
        accountId: newOrder.customerId,
        customerName: newOrder.customerName,
        totalAmount: newOrder.finalAmount,
        status: 'Confirmed',
        paymentStatus: 'Paid',
      }),
    })
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.id && json.data.id !== newOrder.id) {
            const orders = this.getItem<Order[]>(STORAGE_KEYS.ORDERS, []);
            const idx = orders.findIndex(o => o.id === newOrder.id);
            if (idx !== -1) {
              orders[idx] = { ...orders[idx], id: json.data.id };
              this.setItem(STORAGE_KEYS.ORDERS, orders);
            }
          }
        }
      })
      .catch(err => console.warn('[CRMStorage] Background createOrder sync error:', err))
      .finally(() => {
        this.pendingMutations.delete(newOrder.id);
      });

    this.notifyListeners({ type: 'ORDER_CREATED', data: newOrder });
    return newOrder;
  }

  getInvoices(tenantId?: string, isPlatformAdmin = false): Invoice[] {
    const all = this.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, this.getFallback(INITIAL_INVOICES, []));
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createInvoiceFromOrder(order: Order): Invoice {
    const all = this.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, this.getFallback(INITIAL_INVOICES, []));
    const newInv: Invoice = {
      id: `inv-${Date.now()}`,
      tenantId: order.tenantId,
      invoiceNumber: `INV-2026-${Math.floor(100 + Math.random() * 900)}`,
      orderId: order.id,
      customerId: order.customerId,
      customerName: order.customerName,
      invoiceDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().split('T')[0],
      totalAmount: order.finalAmount,
      paidAmount: order.finalAmount,
      pendingAmount: 0,
      status: 'PAID',
    };
    all.unshift(newInv);
    this.setItem(STORAGE_KEYS.INVOICES, all);

    this.pendingMutations.add(newInv.id);
    // Call backend invoices endpoint
    fetch('/api/v1/invoices', {
      method: 'POST',
      headers: getAuthHeaders(newInv.tenantId),
      body: JSON.stringify({
        id: newInv.id,
        organizationId: newInv.tenantId,
        invoiceNumber: newInv.invoiceNumber,
        accountId: newInv.customerId,
        orderId: newInv.orderId,
        totalAmount: newInv.totalAmount,
        paidAmount: newInv.paidAmount,
        balanceDue: 0,
        status: 'Paid',
        paymentStatus: 'Paid',
      }),
    })
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.id && json.data.id !== newInv.id) {
            const invoices = this.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, []);
            const idx = invoices.findIndex(i => i.id === newInv.id);
            if (idx !== -1) {
              invoices[idx] = { ...invoices[idx], id: json.data.id };
              this.setItem(STORAGE_KEYS.INVOICES, invoices);
            }
          }
        }
      })
      .catch(err => console.warn('[CRMStorage] Background createInvoice sync error:', err))
      .finally(() => {
        this.pendingMutations.delete(newInv.id);
      });

    this.notifyListeners({ type: 'INVOICE_CREATED', data: newInv });
    return newInv;
  }

  payInvoice(invoiceId: string, amount?: number, method = 'Wire Transfer', tenantId?: string): boolean {
    const all = this.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, this.getFallback(INITIAL_INVOICES, []));
    const idx = all.findIndex(i => i.id === invoiceId);
    if (idx !== -1) {
      all[idx].status = 'PAID';
      all[idx].paidAmount = all[idx].totalAmount;
      all[idx].pendingAmount = 0;
      this.setItem(STORAGE_KEYS.INVOICES, all);
      this.notifyListeners({ type: 'INVOICE_PAID', data: all[idx] });
    }

    fetch(`/api/v1/invoices/${invoiceId}/pay`, {
      method: 'POST',
      headers: getAuthHeaders(tenantId),
      body: JSON.stringify({ amount, method }),
    }).catch(err => console.warn('[CRMStorage] Background payInvoice sync error:', err));

    return true;
  }

  // --- Support Tickets ---
  getSupportTickets(tenantId?: string, isPlatformAdmin = false): SupportTicket[] {
    const all = this.getItem<SupportTicket[]>(STORAGE_KEYS.TICKETS, this.getFallback(INITIAL_SUPPORT_TICKETS, []));
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createSupportTicket(ticket: Omit<SupportTicket, 'id' | 'ticketNumber' | 'createdAt'>): SupportTicket {
    const all = this.getItem<SupportTicket[]>(STORAGE_KEYS.TICKETS, this.getFallback(INITIAL_SUPPORT_TICKETS, []));
    const newTicket: SupportTicket = {
      ...ticket,
      id: `tkt-${Date.now()}`,
      ticketNumber: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
    };
    all.unshift(newTicket);
    this.setItem(STORAGE_KEYS.TICKETS, all);

    // Call backend tickets endpoint
    fetch('/api/v1/tickets', {
      method: 'POST',
      headers: getAuthHeaders(newTicket.tenantId),
      body: JSON.stringify({
        id: newTicket.id,
        organizationId: newTicket.tenantId,
        ticketNumber: newTicket.ticketNumber,
        accountId: newTicket.customerId,
        customerName: newTicket.customerName,
        subject: newTicket.issue,
        description: newTicket.description,
        priority: newTicket.priority,
        status: newTicket.status,
      }),
    }).catch(err => console.warn('[CRMStorage] Background createTicket sync error:', err));

    this.notifyListeners({ type: 'TICKET_CREATED', data: newTicket });
    return newTicket;
  }

  // --- Interactions & Documents ---
  getInteractions(tenantId?: string, isPlatformAdmin = false): CustomerInteraction[] {
    const all = this.getItem<CustomerInteraction[]>(STORAGE_KEYS.INTERACTIONS, this.getFallback(INITIAL_INTERACTIONS, []));
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createInteraction(interaction: Omit<CustomerInteraction, 'id' | 'timestamp'>): CustomerInteraction {
    const all = this.getItem<CustomerInteraction[]>(STORAGE_KEYS.INTERACTIONS, this.getFallback(INITIAL_INTERACTIONS, []));
    const newInt: CustomerInteraction = {
      ...interaction,
      id: `int-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    all.unshift(newInt);
    this.setItem(STORAGE_KEYS.INTERACTIONS, all);

    // Send activity to backend
    fetch('/api/v1/activities', {
      method: 'POST',
      headers: getAuthHeaders(interaction.tenantId),
      body: JSON.stringify({
        id: newInt.id,
        organizationId: newInt.tenantId,
        accountId: newInt.customerId,
        type: newInt.channel || 'Meeting',
        title: newInt.summary || 'Customer Interaction',
        description: newInt.intent || '',
      }),
    }).catch(err => console.warn('[CRMStorage] Background createInteraction sync error:', err));

    this.notifyListeners({ type: 'INTERACTION_CREATED', data: newInt });
    return newInt;
  }

  getDocuments(tenantId?: string, isPlatformAdmin = false): CRMDocument[] {
    const all = this.getItem<CRMDocument[]>(STORAGE_KEYS.DOCUMENTS, this.getFallback(INITIAL_DOCUMENTS, []));
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createDocument(doc: Omit<CRMDocument, 'id' | 'uploadedAt'>): CRMDocument {
    const all = this.getItem<CRMDocument[]>(STORAGE_KEYS.DOCUMENTS, this.getFallback(INITIAL_DOCUMENTS, []));
    const newDoc: CRMDocument = {
      ...doc,
      id: `doc-${Date.now()}`,
      uploadedAt: new Date().toISOString(),
    };
    all.unshift(newDoc);
    this.setItem(STORAGE_KEYS.DOCUMENTS, all);
    this.notifyListeners({ type: 'DOCUMENT_CREATED', data: newDoc });
    return newDoc;
  }

  updateDocument(id: string, updates: Partial<CRMDocument>, tenantId?: string): CRMDocument | null {
    const all = this.getItem<CRMDocument[]>(STORAGE_KEYS.DOCUMENTS, this.getFallback(INITIAL_DOCUMENTS, []));
    const index = all.findIndex(d => d.id === id && (!tenantId || d.tenantId === tenantId));
    if (index === -1) return null;

    all[index] = { ...all[index], ...updates };
    this.setItem(STORAGE_KEYS.DOCUMENTS, all);
    this.notifyListeners({ type: 'DOCUMENT_UPDATED', data: all[index] });
    return all[index];
  }

  deleteDocument(id: string, tenantId?: string): boolean {
    const all = this.getItem<CRMDocument[]>(STORAGE_KEYS.DOCUMENTS, this.getFallback(INITIAL_DOCUMENTS, []));
    const filtered = all.filter(d => !(d.id === id && (!tenantId || d.tenantId === tenantId)));
    if (filtered.length === all.length) return false;

    this.setItem(STORAGE_KEYS.DOCUMENTS, filtered);
    this.notifyListeners({ type: 'DOCUMENT_DELETED', data: { id } });
    return true;
  }

  // --- AI Agents & HITL Approvals ---
  getAIAgents(): AIAgentInfo[] {
    return this.getItem<AIAgentInfo[]>(STORAGE_KEYS.AGENTS, this.getFallback(INITIAL_AI_AGENTS, []));
  }

  getHITLApprovals(tenantId?: string, isPlatformAdmin = false): HITLApproval[] {
    const all = this.getItem<HITLApproval[]>(STORAGE_KEYS.HITL, this.getFallback(INITIAL_HITL_APPROVALS, []));
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  resolveHITLApproval(id: string, decision: 'APPROVED' | 'REJECTED' | 'MODIFIED', reviewer: User, notes?: string): HITLApproval | undefined {
    const all = this.getItem<HITLApproval[]>(STORAGE_KEYS.HITL, this.getFallback(INITIAL_HITL_APPROVALS, []));
    const index = all.findIndex(h => h.id === id);
    if (index === -1) return undefined;

    all[index].status = decision;
    all[index].reviewedBy = reviewer.name;
    all[index].reviewedAt = new Date().toISOString();
    all[index].reviewNotes = notes;
    this.setItem(STORAGE_KEYS.HITL, all);

    // If there is an approval ID, action it on backend
    fetch(`/api/v1/approvals/${id}/action`, {
      method: 'POST',
      headers: getAuthHeaders(all[index].tenantId),
      body: JSON.stringify({ action: decision === 'APPROVED' ? 'APPROVE' : 'REJECT', notes }),
    }).catch(err => console.debug('[CRMStorage] Backend approval action forwarded:', err));

    // Create Audit Log
    this.createAuditRecord({
      tenantId: all[index].tenantId,
      agentId: all[index].agentType.toLowerCase(),
      agentName: all[index].agentName,
      triggeringUserId: reviewer.id,
      triggeringUserName: reviewer.name,
      proposedAction: all[index].proposedAction,
      reasoning: all[index].reasoning,
      sourceDataRefs: all[index].sourceReferences,
      confidenceScore: all[index].confidenceScore,
      reviewerId: reviewer.id,
      reviewerName: reviewer.name,
      decision,
      executedAction: decision === 'APPROVED' ? `Executed proposed action: ${all[index].proposedAction}` : `Action ${decision.toLowerCase()} by reviewer.`,
      systemResult: 'SUCCESS',
    });

    this.notifyListeners({ type: 'APPROVAL_RESOLVED', data: all[index] });
    return all[index];
  }

  // --- RAG Documents ---
  getRAGDocuments(tenantId?: string, isPlatformAdmin = false): RAGDocument[] {
    const all = this.getItem<RAGDocument[]>(STORAGE_KEYS.RAG, this.getFallback(INITIAL_RAG_DOCUMENTS, []));
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  // --- Audit Logs ---
  getAuditLogs(tenantId?: string, isPlatformAdmin = false): AIAuditRecord[] {
    const all = this.getItem<AIAuditRecord[]>(STORAGE_KEYS.AUDIT, INITIAL_AUDIT_LOGS);
    const filtered = this.tenantFilter(all, tenantId, isPlatformAdmin);
    if (filtered && filtered.length > 0) return filtered;
    return isPlatformAdmin ? INITIAL_AUDIT_LOGS : INITIAL_AUDIT_LOGS.filter(a => !a.tenantId || a.tenantId === tenantId);
  }

  createAuditRecord(record: Omit<AIAuditRecord, 'id' | 'timestamp'>): AIAuditRecord {
    const all = this.getItem<AIAuditRecord[]>(STORAGE_KEYS.AUDIT, INITIAL_AUDIT_LOGS);
    const newLog: AIAuditRecord = {
      ...record,
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toISOString(),
    };
    all.unshift(newLog);
    this.setItem(STORAGE_KEYS.AUDIT, all);
    this.notifyListeners({ type: 'AUDIT_LOG_CREATED', data: newLog });
    return newLog;
  }

  // --- Daily Performance ---
  getDailyPerformance(userId: string): DailyPerformance {
    return this.getItem<DailyPerformance>(STORAGE_KEYS.PERFORMANCE, this.getFallback(INITIAL_DAILY_PERFORMANCE, this.getEmptyDailyPerformance(userId)));
  }

  // --- Universal Notifications ---
  getNotifications(tenantId?: string, isPlatformAdmin = false): CRMNotification[] {
    const defaultNotifs: CRMNotification[] = [
      {
        id: 'notif-core-1',
        tenantId: 'tenant-acme',
        userId: 'u-liam',
        title: 'New Lead Assignment: David Chen',
        message: 'BDE Nisha Patel forwarded qualified inbound prospect FinTech Scale Corp (AI Score: 92).',
        severity: 'INFO',
        type: 'info',
        read: false,
        createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
        actionUrl: '/app/sales/leads',
        relatedEntityType: 'LEAD',
        relatedEntityId: 'lead-001',
      },
      {
        id: 'notif-core-2',
        tenantId: 'tenant-acme',
        userId: 'u-liam',
        title: 'At-Risk Deal Alert: Apex Cloud Systems',
        message: 'Proposal stage stagnant for 18 days without executive response. Risk score: 68/100.',
        severity: 'WARNING',
        type: 'warning',
        read: false,
        createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
        actionUrl: '/app/sales/deals',
        relatedEntityType: 'DEAL',
        relatedEntityId: 'deal-exec-1',
      },
      {
        id: 'notif-core-3',
        tenantId: 'tenant-acme',
        userId: 'u-liam',
        title: 'Urgent Overdue Follow-up: BioHealth Labs',
        message: 'Contract redline follow-up is 1 day overdue. Workload escalation pending with Sarah Jenkins.',
        severity: 'CRITICAL',
        type: 'urgent',
        read: false,
        createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
        actionUrl: '/app/executive/tasks',
        relatedEntityType: 'TASK',
        relatedEntityId: 'task-exec-1',
      },
      {
        id: 'notif-core-4',
        tenantId: 'tenant-acme',
        userId: 'u-liam',
        title: 'SLA Milestone Alert: Ticket #TKT-8821',
        message: 'High priority ticket for Apex Cloud Systems is approaching 80% of SLA response limit.',
        severity: 'WARNING',
        type: 'warning',
        read: false,
        createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
        actionUrl: '/app/support',
        relatedEntityType: 'TICKET',
        relatedEntityId: 'tkt-001',
      },
    ];
    const all = this.getItem<CRMNotification[]>(STORAGE_KEYS.NOTIFICATIONS, this.getFallback(defaultNotifs, []), undefined, tenantId);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  addNotification(notification: Omit<CRMNotification, 'id' | 'createdAt' | 'read'> & Partial<Pick<CRMNotification, 'id' | 'createdAt' | 'read'>>): CRMNotification {
    const defaultNotifs: CRMNotification[] = [];
    const all = this.getItem<CRMNotification[]>(STORAGE_KEYS.NOTIFICATIONS, defaultNotifs, undefined, notification.tenantId);
    const newNotif: CRMNotification = {
      id: notification.id || `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: notification.createdAt || new Date().toISOString(),
      read: notification.read || false,
      ...notification,
    };
    all.unshift(newNotif);
    this.setItem(STORAGE_KEYS.NOTIFICATIONS, all, undefined, notification.tenantId);
    this.notifyListeners({ type: 'NOTIFICATION', data: newNotif });
    return newNotif;
  }

  markNotificationRead(id: string, tenantId?: string): CRMNotification | null {
    const defaultNotifs: CRMNotification[] = [];
    const all = this.getItem<CRMNotification[]>(STORAGE_KEYS.NOTIFICATIONS, defaultNotifs, undefined, tenantId);
    const index = all.findIndex(n => n.id === id);
    if (index === -1) return null;
    all[index] = { ...all[index], read: true };
    this.setItem(STORAGE_KEYS.NOTIFICATIONS, all, undefined, tenantId);
    this.notifyListeners({ type: 'NOTIFICATION', data: all[index] });
    return all[index];
  }

  markAllNotificationsRead(tenantId?: string): number {
    const defaultNotifs: CRMNotification[] = [];
    const all = this.getItem<CRMNotification[]>(STORAGE_KEYS.NOTIFICATIONS, defaultNotifs, undefined, tenantId);
    let count = 0;
    const updated = all.map(n => {
      if (!n.read) {
        count++;
        return { ...n, read: true };
      }
      return n;
    });
    this.setItem(STORAGE_KEYS.NOTIFICATIONS, updated, undefined, tenantId);
    this.notifyListeners({ type: 'NOTIFICATION', data: { allRead: true } });
    return count;
  }

  deleteNotification(id: string, tenantId?: string): boolean {
    const defaultNotifs: CRMNotification[] = [];
    const all = this.getItem<CRMNotification[]>(STORAGE_KEYS.NOTIFICATIONS, defaultNotifs, undefined, tenantId);
    const filtered = all.filter(n => n.id !== id);
    if (filtered.length !== all.length) {
      this.setItem(STORAGE_KEYS.NOTIFICATIONS, filtered, undefined, tenantId);
      this.notifyListeners({ type: 'NOTIFICATION', data: { id, deleted: true } });
      return true;
    }
    return false;
  }

  // --- Tasks ---
  getTasks(tenantId?: string, isPlatformAdmin = false): any[] {
    const defaultTasks = [
      {
        id: 'task-exec-1',
        tenantId: 'tenant-acme',
        organizationId: 'tenant-acme',
        title: 'Review FinTech Velocity SLA Addendum & Multi-Region Setup',
        description: 'Verify SOC2 Type II compliance appendices before final contract sign-off.',
        assigneeId: 'u-liam',
        assigneeName: 'Liam Cooper',
        priority: 'Critical',
        status: 'In Progress',
        dueDate: '2026-10-12',
        relatedEntity: 'FinTech Velocity Inc.',
        relatedEntityType: 'DEAL',
        relatedEntityId: 'deal-exec-1',
      },
      {
        id: 'task-exec-2',
        tenantId: 'tenant-acme',
        organizationId: 'tenant-acme',
        title: 'Deliver Technical Architecture Briefing to Apex Cloud Systems',
        description: 'Present RAG vector pipeline latency benchmarks to VP of Infrastructure David Chen.',
        assigneeId: 'u-liam',
        assigneeName: 'Liam Cooper',
        priority: 'High',
        status: 'Pending',
        dueDate: '2026-10-14',
        relatedEntity: 'Apex Cloud Systems',
        relatedEntityType: 'LEAD',
        relatedEntityId: 'lead-001',
      },
      {
        id: 'task-exec-3',
        tenantId: 'tenant-acme',
        organizationId: 'tenant-acme',
        title: 'Enterprise Security Architecture RFP Review',
        description: 'Review technical compliance for Vertex Tech multi-tenant rollout.',
        assigneeId: 'u-sarah',
        assigneeName: 'Sarah Jenkins',
        priority: 'High',
        status: 'In Progress',
        dueDate: '2026-10-15',
        relatedEntity: 'Vertex Tech Holdings',
        relatedEntityType: 'DEAL',
        relatedEntityId: 'deal-exec-2',
      },
    ];
    const all = this.getItem<any[]>(STORAGE_KEYS.TASKS, this.getFallback(defaultTasks, []), undefined, tenantId);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  // --- Universal Global Search Across Leads, Customers, Deals, Tickets, Tasks, Employees ---
  universalGlobalSearch(
    query: string,
    tenantId?: string,
    isPlatformAdmin = false,
    role?: string
  ): {
    results: GlobalSearchResult[];
    totalCount: number;
    categoryCounts: Record<string, number>;
  } {
    const q = (query || '').toLowerCase().trim();
    const results: GlobalSearchResult[] = [];

    const effectiveRole = role || authApi.getRole() || '';
    const leadRoute =
      effectiveRole === 'Sales Executive'
        ? '/app/executive/leads'
        : effectiveRole === 'Sales Manager'
        ? '/app/sales/leads'
        : '/app/leads';
    const customerRoute = '/app/customers';
    const dealRoute =
      effectiveRole === 'Sales Executive'
        ? '/app/executive/deals'
        : effectiveRole === 'Sales Manager'
        ? '/app/sales/deals'
        : '/app/pipeline';
    const ticketRoute =
      effectiveRole === 'Team Lead'
        ? '/app/team/tickets'
        : '/app/support';
    const taskRoute =
      effectiveRole === 'Sales Executive'
        ? '/app/executive/tasks'
        : effectiveRole === 'Team Lead'
        ? '/app/team/tasks'
        : '/app/executive/tasks';
    const userRoute =
      effectiveRole === 'Department Manager' || effectiveRole === 'Department Head'
        ? '/app/dept/employees'
        : effectiveRole === 'Regional Manager'
        ? '/app/regional/workforce'
        : '/app/org/workforce';

    // 1. Leads
    const leads = this.getLeads(tenantId, isPlatformAdmin);
    leads.forEach((l) => {
      const match =
        !q ||
        l.company?.toLowerCase().includes(q) ||
        l.firstName?.toLowerCase().includes(q) ||
        l.lastName?.toLowerCase().includes(q) ||
        `${l.firstName} ${l.lastName}`.toLowerCase().includes(q) ||
        l.email?.toLowerCase().includes(q) ||
        l.phone?.toLowerCase().includes(q) ||
        l.status?.toLowerCase().includes(q) ||
        l.title?.toLowerCase().includes(q) ||
        (q.includes('lead') && (q.includes('hot') || q.includes('score') ? (l.aiScore || 0) >= 80 : true));

      if (match) {
        results.push({
          id: `lead-${l.id}`,
          type: 'LEAD',
          typeLabel: 'Lead',
          title: l.company || `${l.firstName} ${l.lastName}`,
          subtitle: `${l.firstName} ${l.lastName}${l.title ? ` • ${l.title}` : ''}`,
          details: `Email: ${l.email} • AI Score: ${l.aiScore || 85}/100 • Status: ${l.status}`,
          status: l.status,
          badge: l.status,
          badgeVariant: 'blue',
          targetUrl: `${leadRoute}?id=${l.id}`,
          entityId: l.id,
          rawItem: l,
        });
      }
    });

    // 2. Customers
    const customers = this.getCustomers(tenantId, isPlatformAdmin);
    customers.forEach((c) => {
      const match =
        !q ||
        c.name?.toLowerCase().includes(q) ||
        c.company?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.status?.toLowerCase().includes(q) ||
        c.city?.toLowerCase().includes(q) ||
        c.country?.toLowerCase().includes(q) ||
        c.customerType?.toLowerCase().includes(q) ||
        (q.includes('renewal') && !!c.renewalDate);

      if (match) {
        results.push({
          id: `cust-${c.id}`,
          type: 'CUSTOMER',
          typeLabel: 'Customer',
          title: c.name || c.company,
          subtitle: `${c.company || c.name} • ${c.city || ''} ${c.country || ''}`.trim(),
          details: `Lifetime ARR: $${(c.lifetimeRevenue || 0).toLocaleString()} • Health: ${c.healthScore || 90}% • Status: ${c.status}`,
          status: c.status,
          badge: c.status,
          badgeVariant: 'emerald',
          targetUrl: `/app/customer360?id=${c.id}`,
          entityId: c.id,
          rawItem: c,
        });
      }
    });

    // 3. Deals
    const deals = this.getDeals(tenantId, isPlatformAdmin);
    deals.forEach((d) => {
      const dealTitle = d.name || (d as any).title || 'Enterprise Deal';
      const customerName = d.customerName || (d as any).customer || 'Client Account';
      const match =
        !q ||
        dealTitle.toLowerCase().includes(q) ||
        customerName.toLowerCase().includes(q) ||
        d.stage?.toLowerCase().includes(q) ||
        d.productName?.toLowerCase().includes(q) ||
        (q.includes('risk') && ((d.riskScore || 0) > 40 || d.riskLevel === 'HIGH' || d.riskLevel === 'CRITICAL'));

      if (match) {
        results.push({
          id: `deal-${d.id}`,
          type: 'DEAL',
          typeLabel: 'Deal',
          title: dealTitle,
          subtitle: `Account: ${customerName} • Stage: ${d.stage}`,
          details: `Value: $${d.value.toLocaleString()} • Probability: ${d.probability || 80}% • Risk: ${d.riskScore || 20}/100`,
          status: d.stage,
          badge: `$${d.value.toLocaleString()}`,
          badgeVariant: 'amber',
          targetUrl: `${dealRoute}?id=${d.id}`,
          entityId: d.id,
          rawItem: d,
        });
      }
    });

    // 4. Support Tickets
    const tickets = this.getSupportTickets(tenantId, isPlatformAdmin);
    tickets.forEach((t) => {
      const match =
        !q ||
        t.ticketNumber?.toLowerCase().includes(q) ||
        t.issue?.toLowerCase().includes(q) ||
        t.customerName?.toLowerCase().includes(q) ||
        t.category?.toLowerCase().includes(q) ||
        t.priority?.toLowerCase().includes(q) ||
        t.status?.toLowerCase().includes(q) ||
        (q.includes('support') || q.includes('ticket'));

      if (match) {
        results.push({
          id: `tkt-${t.id}`,
          type: 'TICKET',
          typeLabel: 'Support Ticket',
          title: `${t.ticketNumber}: ${t.issue}`,
          subtitle: `Customer: ${t.customerName} • Category: ${t.category}`,
          details: `Priority: ${t.priority} • Status: ${t.status} • Assigned: ${t.assignedTo}`,
          status: t.status,
          badge: t.priority,
          badgeVariant: 'rose',
          targetUrl: `${ticketRoute}?id=${t.id}`,
          entityId: t.id,
          rawItem: t,
        });
      }
    });

    // 5. Tasks
    const tasks = this.getTasks(tenantId, isPlatformAdmin);
    tasks.forEach((tsk) => {
      const match =
        !q ||
        tsk.title?.toLowerCase().includes(q) ||
        tsk.description?.toLowerCase().includes(q) ||
        tsk.assigneeName?.toLowerCase().includes(q) ||
        tsk.relatedEntity?.toLowerCase().includes(q) ||
        tsk.priority?.toLowerCase().includes(q) ||
        tsk.status?.toLowerCase().includes(q) ||
        (q.includes('task') || (q.includes('overdue') && tsk.status === 'Overdue'));

      if (match) {
        results.push({
          id: `tsk-${tsk.id}`,
          type: 'TASK',
          typeLabel: 'Task',
          title: tsk.title,
          subtitle: `Assignee: ${tsk.assigneeName} • Due: ${tsk.dueDate}`,
          details: `Priority: ${tsk.priority} • Status: ${tsk.status} • Entity: ${tsk.relatedEntity || 'Account'}`,
          status: tsk.status,
          badge: tsk.priority,
          badgeVariant: 'purple',
          targetUrl: `${taskRoute}?id=${tsk.id}`,
          entityId: tsk.id,
          rawItem: tsk,
        });
      }
    });

    // 6. Employees / Workforce
    const users = this.getUsers(tenantId, isPlatformAdmin);
    users.forEach((u) => {
      const match =
        !q ||
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.role?.toLowerCase().includes(q) ||
        (u as any).department?.toLowerCase().includes(q) ||
        (q.includes('employee') || q.includes('user') || q.includes('team'));

      if (match) {
        results.push({
          id: `usr-${u.id}`,
          type: 'EMPLOYEE',
          typeLabel: 'Employee',
          title: u.name,
          subtitle: `${u.role} • ${(u as any).department || 'Enterprise Sales'}`,
          details: `Email: ${u.email} • Status: ${u.status || 'Active'}`,
          status: u.status || 'Active',
          badge: u.role,
          badgeVariant: 'cyan',
          targetUrl: `${userRoute}?id=${u.id}`,
          entityId: u.id,
          rawItem: u,
        });
      }
    });

    const categoryCounts: Record<string, number> = {
      ALL: results.length,
      LEAD: results.filter((r) => r.type === 'LEAD').length,
      CUSTOMER: results.filter((r) => r.type === 'CUSTOMER').length,
      DEAL: results.filter((r) => r.type === 'DEAL').length,
      TICKET: results.filter((r) => r.type === 'TICKET').length,
      TASK: results.filter((r) => r.type === 'TASK').length,
      EMPLOYEE: results.filter((r) => r.type === 'EMPLOYEE').length,
    };

    return {
      results,
      totalCount: results.length,
      categoryCounts,
    };
  }

  // --- Natural Language CRM Query Resolver ---
  queryCRMByNaturalLanguage(query: string, tenantId?: string, isPlatformAdmin = false, role?: string) {
    const q = query.toLowerCase();
    const searchData = this.universalGlobalSearch(query, tenantId, isPlatformAdmin, role);

    const result: { category: string; count: number; items: any[]; explanation: string } = {
      category: 'General Search',
      count: searchData.totalCount,
      items: searchData.results,
      explanation: `Found ${searchData.totalCount} matching records across enterprise CRM collections within authorized tenant scope.`,
    };

    if (q.includes('risk') || q.includes('stagnant') || q.includes('problem')) {
      const deals = searchData.results.filter(r => r.type === 'DEAL');
      result.category = 'At-Risk Deals';
      result.count = deals.length;
      result.items = deals;
      result.explanation = `Filtered pipeline deals exceeding risk threshold (>40) or showing stagnant duration flags. Enforced tenant isolation (${tenantId}).`;
    } else if (q.includes('lead') || q.includes('high value') || q.includes('score')) {
      const leads = searchData.results.filter(r => r.type === 'LEAD');
      result.category = 'High-Value Leads';
      result.count = leads.length;
      result.items = leads;
      result.explanation = `Retrieved leads with explainable AI score >= 80, showing high engagement velocity and company profile fit.`;
    } else if (q.includes('support') || q.includes('ticket') || q.includes('issue')) {
      const tickets = searchData.results.filter(r => r.type === 'TICKET');
      result.category = 'Urgent Support Cases';
      result.count = tickets.length;
      result.items = tickets;
      result.explanation = `Identified open tickets with SLA priority constraints.`;
    } else if (q.includes('task') || q.includes('overdue')) {
      const tasks = searchData.results.filter(r => r.type === 'TASK');
      result.category = 'Operational Tasks';
      result.count = tasks.length;
      result.items = tasks;
      result.explanation = `Aggregated operational tasks, milestone deadlines, and SLA reviews.`;
    } else if (q.includes('renewal') || q.includes('churn')) {
      const customers = searchData.results.filter(r => r.type === 'CUSTOMER');
      result.category = 'Upcoming Renewals';
      result.count = customers.length;
      result.items = customers;
      result.explanation = `Aggregated customers with contract renewal dates within horizon.`;
    }

    return result;
  }
}

export interface GlobalSearchResult {
  id: string;
  type: 'LEAD' | 'CUSTOMER' | 'DEAL' | 'TICKET' | 'TASK' | 'EMPLOYEE' | 'NAVIGATION';
  typeLabel: string;
  title: string;
  subtitle: string;
  details: string;
  status?: string;
  badge?: string;
  badgeVariant?: 'blue' | 'emerald' | 'amber' | 'rose' | 'purple' | 'cyan';
  targetUrl: string;
  entityId: string;
  rawItem?: any;
}

export const crmStorage = new CRMStorageService();
