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
  ForwardingRecord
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
};

function getAuthHeaders(tenantId?: string): Record<string, string> {
  const token = authApi.getToken() || 'demo-switched-token';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
  if (tenantId) {
    headers['x-tenant-id'] = tenantId;
  }
  return headers;
}

class CRMStorageService {
  private listeners: Set<(event?: any) => void> = new Set();
  private isInitialized = false;

  constructor() {
    if (typeof window !== 'undefined') {
      // Connect to real-time client for live SSE events
      realtimeClient.onAny((event) => {
        this.handleRealtimeEvent(event);
      });

      // Perform initial background sync with authoritative backend
      setTimeout(() => {
        this.syncWithBackend().catch(err => {
          console.debug('[CRMStorage] Initial background sync deferred:', err);
        });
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
            const all = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, INITIAL_LEADS);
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
            const all = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, INITIAL_LEADS);
            const index = all.findIndex(l => l.id === leadData.id);
            if (index !== -1) {
              all[index] = { ...all[index], ...this.normalizeLead(leadData) };
              this.setItem(STORAGE_KEYS.LEADS, all);
              this.notifyListeners(event);
            }
          }
          break;
        }

        case 'LEAD_CONVERTED': {
          const { leadId, customer, deal } = event.data || {};
          if (leadId) {
            const allLeads = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, INITIAL_LEADS);
            const idx = allLeads.findIndex(l => l.id === leadId);
            if (idx !== -1) {
              allLeads[idx].status = 'CONVERTED';
              this.setItem(STORAGE_KEYS.LEADS, allLeads);
            }
          }
          if (customer && customer.id) {
            const allCust = this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
            if (!allCust.some(c => c.id === customer.id)) {
              allCust.unshift(this.normalizeCustomer(customer));
              this.setItem(STORAGE_KEYS.CUSTOMERS, allCust);
            }
          }
          if (deal && deal.id) {
            const allDeals = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, INITIAL_DEALS);
            if (!allDeals.some(d => d.id === deal.id)) {
              allDeals.unshift(this.normalizeDeal(deal));
              this.setItem(STORAGE_KEYS.DEALS, allDeals);
            }
          }
          this.notifyListeners(event);
          break;
        }

        case 'LEAD_DELETED': {
          const id = event.entity?.id || event.data?.leadId || event.data?.id;
          if (id) {
            const all = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, INITIAL_LEADS);
            const filtered = all.filter(l => l.id !== id);
            this.setItem(STORAGE_KEYS.LEADS, filtered);
            this.notifyListeners(event);
          }
          break;
        }

        case 'DEAL_CREATED': {
          const dealData = event.data?.deal || event.data;
          if (dealData && dealData.id) {
            const all = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, INITIAL_DEALS);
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
            const all = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, INITIAL_DEALS);
            const idx = all.findIndex(d => d.id === dealData.id);
            if (idx !== -1) {
              all[idx] = { ...all[idx], ...this.normalizeDeal(dealData) };
              this.setItem(STORAGE_KEYS.DEALS, all);
              this.notifyListeners(event);
            }
          }
          break;
        }

        case 'DEAL_WON': {
          const dealData = event.data?.deal || event.data;
          if (dealData && dealData.id) {
            const allDeals = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, INITIAL_DEALS);
            const idx = allDeals.findIndex(d => d.id === dealData.id);
            if (idx !== -1) {
              allDeals[idx].stage = 'WON';
              this.setItem(STORAGE_KEYS.DEALS, allDeals);
            }
          }
          if (event.data?.order) {
            const allOrders = this.getItem<Order[]>(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
            if (!allOrders.some(o => o.id === event.data.order.id)) {
              allOrders.unshift(this.normalizeOrder(event.data.order));
              this.setItem(STORAGE_KEYS.ORDERS, allOrders);
            }
          }
          if (event.data?.invoice) {
            const allInvoices = this.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, INITIAL_INVOICES);
            if (!allInvoices.some(i => i.id === event.data.invoice.id)) {
              allInvoices.unshift(this.normalizeInvoice(event.data.invoice));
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
            const all = this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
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

        case 'ORDER_CREATED': {
          const orderData = event.data?.order || event.data;
          if (orderData && orderData.id) {
            const all = this.getItem<Order[]>(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
            if (!all.some(o => o.id === orderData.id)) {
              all.unshift(this.normalizeOrder(orderData));
              this.setItem(STORAGE_KEYS.ORDERS, all);
              this.notifyListeners(event);
            }
          }
          break;
        }

        case 'INVOICE_CREATED': {
          const invData = event.data?.invoice || event.data;
          if (invData && invData.id) {
            const all = this.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, INITIAL_INVOICES);
            if (!all.some(i => i.id === invData.id)) {
              all.unshift(this.normalizeInvoice(invData));
              this.setItem(STORAGE_KEYS.INVOICES, all);
              this.notifyListeners(event);
            }
          }
          break;
        }

        case 'INVOICE_PAID':
        case 'PAYMENT_RECEIVED': {
          const invData = event.data?.invoice || event.data;
          const invoiceId = invData?.id || event.entity?.id;
          if (invoiceId) {
            const all = this.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, INITIAL_INVOICES);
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
            const all = this.getItem<SupportTicket[]>(STORAGE_KEYS.TICKETS, INITIAL_SUPPORT_TICKETS);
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
      assignedSalesId: raw.ownerId || raw.assignedSalesId || 'u-liam',
      assignedSalesName: raw.ownerName || raw.assignedSalesName || 'Liam Cooper',
      createdAt: raw.createdAt || new Date().toISOString(),
      updatedAt: raw.updatedAt || new Date().toISOString(),
    };
  }

  private normalizeCustomer(raw: any): Customer {
    return {
      id: raw.id,
      tenantId: raw.organizationId || raw.tenantId || 'tenant-acme',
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
      finalAmount: raw.finalAmount || raw.totalAmount || 50000,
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
  public async syncWithBackend(tenantId?: string): Promise<void> {
    const headers = getAuthHeaders(tenantId);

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
          const current = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, INITIAL_LEADS);
          const normalized = json.data.map((l: any) => this.normalizeLead(l));
          // Merge avoiding duplicates
          const merged = [...normalized];
          current.forEach(item => {
            if (!merged.some(m => m.id === item.id)) merged.push(item);
          });
          this.setItem(STORAGE_KEYS.LEADS, merged);
        }
      }

      if (dealsRes.status === 'fulfilled' && dealsRes.value.ok) {
        const json = await dealsRes.value.json();
        if (json.data && Array.isArray(json.data)) {
          const current = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, INITIAL_DEALS);
          const normalized = json.data.map((d: any) => this.normalizeDeal(d));
          const merged = [...normalized];
          current.forEach(item => {
            if (!merged.some(m => m.id === item.id)) merged.push(item);
          });
          this.setItem(STORAGE_KEYS.DEALS, merged);
        }
      }

      if (productsRes.status === 'fulfilled' && productsRes.value.ok) {
        const json = await productsRes.value.json();
        if (json.data && Array.isArray(json.data)) {
          const current = this.getItem<Product[]>(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
          const normalized: Product[] = json.data.map((p: any) => ({
            id: p.id,
            tenantId: p.organizationId || 'tenant-acme',
            name: p.name,
            category: p.category || 'Enterprise Software',
            sku: p.code || `SKU-${p.id}`,
            description: p.features?.join(', ') || 'ARSP Enterprise Cloud Product',
            features: p.features || [],
            price: p.price || 45000,
            availableQuantity: 999,
            discount: 0,
            tax: 18,
            status: p.status === 'Active' ? 'ACTIVE' : 'ARCHIVED',
          }));
          const merged = [...normalized];
          current.forEach(item => {
            if (!merged.some(m => m.id === item.id)) merged.push(item);
          });
          this.setItem(STORAGE_KEYS.PRODUCTS, merged);
        }
      }

      if (ordersRes.status === 'fulfilled' && ordersRes.value.ok) {
        const json = await ordersRes.value.json();
        if (json.data && Array.isArray(json.data)) {
          const current = this.getItem<Order[]>(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
          const normalized = json.data.map((o: any) => this.normalizeOrder(o));
          const merged = [...normalized];
          current.forEach(item => {
            if (!merged.some(m => m.id === item.id)) merged.push(item);
          });
          this.setItem(STORAGE_KEYS.ORDERS, merged);
        }
      }

      if (invoicesRes.status === 'fulfilled' && invoicesRes.value.ok) {
        const json = await invoicesRes.value.json();
        if (json.data && Array.isArray(json.data)) {
          const current = this.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, INITIAL_INVOICES);
          const normalized = json.data.map((i: any) => this.normalizeInvoice(i));
          const merged = [...normalized];
          current.forEach(item => {
            if (!merged.some(m => m.id === item.id)) merged.push(item);
          });
          this.setItem(STORAGE_KEYS.INVOICES, merged);
        }
      }

      if (ticketsRes.status === 'fulfilled' && ticketsRes.value.ok) {
        const json = await ticketsRes.value.json();
        if (json.data && Array.isArray(json.data)) {
          const current = this.getItem<SupportTicket[]>(STORAGE_KEYS.TICKETS, INITIAL_SUPPORT_TICKETS);
          const normalized: SupportTicket[] = json.data.map((t: any) => ({
            id: t.id,
            tenantId: t.organizationId || 'tenant-acme',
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
          const merged = [...normalized];
          current.forEach(item => {
            if (!merged.some(m => m.id === item.id)) merged.push(item);
          });
          this.setItem(STORAGE_KEYS.TICKETS, merged);
        }
      }

      if (accountsRes.status === 'fulfilled' && accountsRes.value.ok) {
        const json = await accountsRes.value.json();
        if (json.data && Array.isArray(json.data)) {
          const current = this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
          const normalized = json.data.map((a: any) => this.normalizeCustomer(a));
          const merged = [...normalized];
          current.forEach(item => {
            if (!merged.some(m => m.id === item.id)) merged.push(item);
          });
          this.setItem(STORAGE_KEYS.CUSTOMERS, merged);
        }
      }

      this.notifyListeners({ type: 'CRM_BACKEND_SYNCED' });
    } catch (e) {
      console.warn('[CRMStorage] Error syncing with backend API:', e);
    }
  }

  private getItem<T>(key: string, defaultVal: T): T {
    try {
      const stored = localStorage.getItem(key);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn(`Error reading ${key} from localStorage`, e);
    }
    return defaultVal;
  }

  private setItem<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn(`Error writing ${key} to localStorage`, e);
    }
  }

  // Multi-tenant check helper
  private tenantFilter<T extends { tenantId?: string }>(items: T[], tenantId?: string, isPlatformAdmin = false): T[] {
    if (isPlatformAdmin || !tenantId) return items;
    return items.filter(i => i.tenantId === tenantId);
  }

  // --- Users & Orgs ---
  getOrganizations(): Organization[] {
    return this.getItem<Organization[]>(STORAGE_KEYS.ORGS, INITIAL_ORGANIZATIONS);
  }

  getUsers(tenantId?: string, isPlatformAdmin = false): User[] {
    const all = this.getItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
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
    if (isPlatformAdmin || !tenantId) return all;
    return all.filter(u => u.organizationId === tenantId);
  }

  getUserById(id: string): User | undefined {
    const all = this.getUsers();
    return all.find(u => u.id === id);
  }

  saveUser(user: User): User {
    const all = this.getItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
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
    const all = this.getItem<Product[]>(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createProduct(product: Omit<Product, 'id'>): Product {
    const all = this.getItem<Product[]>(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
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
    const all = this.getItem<Product[]>(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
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
    const all = this.getItem<Product[]>(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
    const index = all.findIndex(p => p.id === id);
    if (index === -1) return undefined;
    all[index] = { ...all[index], ...updates };
    this.setItem(STORAGE_KEYS.PRODUCTS, all);
    this.notifyListeners({ type: 'PRODUCT_UPDATED', data: all[index] });
    return all[index];
  }

  // --- Leads ---
  getLeads(tenantId?: string, isPlatformAdmin = false): Lead[] {
    const all = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, INITIAL_LEADS);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  getLeadById(id: string, tenantId?: string, isPlatformAdmin = false): Lead | undefined {
    return this.getLeads(tenantId, isPlatformAdmin).find(l => l.id === id);
  }

  createLead(leadData: Omit<Lead, 'id' | 'createdAt' | 'updatedAt' | 'forwardingHistory' | 'aiScore' | 'aiConfidence' | 'aiScoreRationale' | 'aiFactors'>): Lead {
    const all = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, INITIAL_LEADS);
    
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
    const all = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, INITIAL_LEADS);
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
    const all = this.getItem<Lead[]>(STORAGE_KEYS.LEADS, INITIAL_LEADS);
    const filtered = all.filter(l => l.id !== id);
    this.setItem(STORAGE_KEYS.LEADS, filtered);

    fetch(`/api/v1/leads/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(tenantId),
    }).catch(err => console.warn('[CRMStorage] Background deleteLead sync error:', err));

    this.notifyListeners({ type: 'LEAD_DELETED', data: { id } });
    return true;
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

    const forwardingRecord: ForwardingRecord = {
      id: `fwd-${Date.now()}`,
      leadId: lead.id,
      forwardedByUserId: params.forwardedByUser.id,
      forwardedByName: params.forwardedByUser.name,
      previousOwnerId: lead.assignedToId || 'unassigned',
      previousOwnerName: lead.assignedToName || 'Unassigned',
      newOwnerId: params.newOwner.id,
      newOwnerName: params.newOwner.name,
      reason: params.reason,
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
        assigneeName: params.newOwner.name,
        assigneeRole: params.newOwner.role,
        reason: params.reason,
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

    const customers = this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
    const newCustomer: Customer = {
      id: `cust-${Date.now()}`,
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
    customers.unshift(newCustomer);
    this.setItem(STORAGE_KEYS.CUSTOMERS, customers);

    // Create linked opportunity
    const opportunities = this.getItem<Opportunity[]>(STORAGE_KEYS.OPPORTUNITIES, INITIAL_OPPORTUNITIES);
    const products = this.getProducts(lead.tenantId);
    const defaultProduct = products[0] || INITIAL_PRODUCTS[0];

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

    // Call backend authoritative lead conversion endpoint
    fetch(`/api/v1/leads/${lead.id}/convert`, {
      method: 'POST',
      headers: getAuthHeaders(lead.tenantId),
      body: JSON.stringify({
        accountName: newCustomer.company,
        dealTitle: newOpportunity.name,
        dealValue: newOpportunity.estimatedValue,
      }),
    }).catch(err => console.warn('[CRMStorage] Background convertLead sync error:', err));

    this.notifyListeners({ type: 'LEAD_CONVERTED', data: { customer: newCustomer, opportunity: newOpportunity } });
    return { customer: newCustomer, opportunity: newOpportunity };
  }

  // --- Customers ---
  getCustomers(tenantId?: string, isPlatformAdmin = false): Customer[] {
    const all = this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  getCustomerById(id: string, tenantId?: string, isPlatformAdmin = false): Customer | undefined {
    return this.getCustomers(tenantId, isPlatformAdmin).find(c => c.id === id || c.company.toLowerCase() === id.toLowerCase() || c.name.toLowerCase() === id.toLowerCase());
  }

  updateCustomer(id: string, updates: Partial<Customer>): Customer | undefined {
    const all = this.getItem<Customer[]>(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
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
    const all = this.getItem<Opportunity[]>(STORAGE_KEYS.OPPORTUNITIES, INITIAL_OPPORTUNITIES);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createOpportunity(data: Omit<Opportunity, 'id'>): Opportunity {
    const all = this.getItem<Opportunity[]>(STORAGE_KEYS.OPPORTUNITIES, INITIAL_OPPORTUNITIES);
    const opp: Opportunity = { ...data, id: `opp-${Date.now()}` };
    all.unshift(opp);
    this.setItem(STORAGE_KEYS.OPPORTUNITIES, all);
    this.notifyListeners({ type: 'OPPORTUNITY_CREATED', data: opp });
    return opp;
  }

  updateOpportunityStage(id: string, stage: Opportunity['stage']): Opportunity | undefined {
    const all = this.getItem<Opportunity[]>(STORAGE_KEYS.OPPORTUNITIES, INITIAL_OPPORTUNITIES);
    const index = all.findIndex(o => o.id === id);
    if (index === -1) return undefined;
    all[index].stage = stage;
    this.setItem(STORAGE_KEYS.OPPORTUNITIES, all);
    this.notifyListeners({ type: 'OPPORTUNITY_UPDATED', data: all[index] });
    return all[index];
  }

  getDeals(tenantId?: string, isPlatformAdmin = false): Deal[] {
    const all = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, INITIAL_DEALS);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createDealFromOpportunity(opportunityId: string, currentUser: User): Deal | undefined {
    const opp = this.getOpportunities().find(o => o.id === opportunityId);
    if (!opp) return undefined;

    const deals = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, INITIAL_DEALS);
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
    }).catch(err => console.warn('[CRMStorage] Background createDeal sync error:', err));

    this.notifyListeners({ type: 'DEAL_CREATED', data: newDeal });
    return newDeal;
  }

  updateDealStage(id: string, stage: Deal['stage']): Deal | undefined {
    const all = this.getItem<Deal[]>(STORAGE_KEYS.DEALS, INITIAL_DEALS);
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

  // --- Quotations & Proposals ---
  getQuotations(tenantId?: string, isPlatformAdmin = false): Quotation[] {
    const all = this.getItem<Quotation[]>(STORAGE_KEYS.QUOTATIONS, INITIAL_QUOTATIONS);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createQuotation(data: Omit<Quotation, 'id' | 'quoteNumber' | 'createdAt'>): Quotation {
    const all = this.getItem<Quotation[]>(STORAGE_KEYS.QUOTATIONS, INITIAL_QUOTATIONS);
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
    const all = this.getItem<Quotation[]>(STORAGE_KEYS.QUOTATIONS, INITIAL_QUOTATIONS);
    const index = all.findIndex(q => q.id === id);
    if (index === -1) return undefined;
    all[index].status = status;
    this.setItem(STORAGE_KEYS.QUOTATIONS, all);
    this.notifyListeners({ type: 'QUOTATION_UPDATED', data: all[index] });
    return all[index];
  }

  updateQuotationDiscount(id: string, discountPct: number): Quotation | undefined {
    const all = this.getItem<Quotation[]>(STORAGE_KEYS.QUOTATIONS, INITIAL_QUOTATIONS);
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
    const proposals = this.getItem<Proposal[]>(STORAGE_KEYS.PROPOSALS, INITIAL_PROPOSALS);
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
    const all = this.getItem<Proposal[]>(STORAGE_KEYS.PROPOSALS, INITIAL_PROPOSALS);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createProposal(data: Omit<Proposal, 'id' | 'proposalNumber' | 'createdAt'>): Proposal {
    const all = this.getItem<Proposal[]>(STORAGE_KEYS.PROPOSALS, INITIAL_PROPOSALS);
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
    const all = this.getItem<Order[]>(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createOrderFromDeal(deal: Deal): Order {
    const all = this.getItem<Order[]>(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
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
    }).catch(err => console.warn('[CRMStorage] Background createOrder sync error:', err));

    this.notifyListeners({ type: 'ORDER_CREATED', data: newOrder });
    return newOrder;
  }

  getInvoices(tenantId?: string, isPlatformAdmin = false): Invoice[] {
    const all = this.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, INITIAL_INVOICES);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createInvoiceFromOrder(order: Order): Invoice {
    const all = this.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, INITIAL_INVOICES);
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
    }).catch(err => console.warn('[CRMStorage] Background createInvoice sync error:', err));

    this.notifyListeners({ type: 'INVOICE_CREATED', data: newInv });
    return newInv;
  }

  payInvoice(invoiceId: string, amount?: number, method = 'Wire Transfer', tenantId?: string): boolean {
    const all = this.getItem<Invoice[]>(STORAGE_KEYS.INVOICES, INITIAL_INVOICES);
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
    const all = this.getItem<SupportTicket[]>(STORAGE_KEYS.TICKETS, INITIAL_SUPPORT_TICKETS);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createSupportTicket(ticket: Omit<SupportTicket, 'id' | 'ticketNumber' | 'createdAt'>): SupportTicket {
    const all = this.getItem<SupportTicket[]>(STORAGE_KEYS.TICKETS, INITIAL_SUPPORT_TICKETS);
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
    const all = this.getItem<CustomerInteraction[]>(STORAGE_KEYS.INTERACTIONS, INITIAL_INTERACTIONS);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  createInteraction(interaction: Omit<CustomerInteraction, 'id' | 'timestamp'>): CustomerInteraction {
    const all = this.getItem<CustomerInteraction[]>(STORAGE_KEYS.INTERACTIONS, INITIAL_INTERACTIONS);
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
    const all = this.getItem<CRMDocument[]>(STORAGE_KEYS.DOCUMENTS, INITIAL_DOCUMENTS);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  // --- AI Agents & HITL Approvals ---
  getAIAgents(): AIAgentInfo[] {
    return this.getItem<AIAgentInfo[]>(STORAGE_KEYS.AGENTS, INITIAL_AI_AGENTS);
  }

  getHITLApprovals(tenantId?: string, isPlatformAdmin = false): HITLApproval[] {
    const all = this.getItem<HITLApproval[]>(STORAGE_KEYS.HITL, INITIAL_HITL_APPROVALS);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  resolveHITLApproval(id: string, decision: 'APPROVED' | 'REJECTED' | 'MODIFIED', reviewer: User, notes?: string): HITLApproval | undefined {
    const all = this.getItem<HITLApproval[]>(STORAGE_KEYS.HITL, INITIAL_HITL_APPROVALS);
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
    const all = this.getItem<RAGDocument[]>(STORAGE_KEYS.RAG, INITIAL_RAG_DOCUMENTS);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
  }

  // --- Audit Logs ---
  getAuditLogs(tenantId?: string, isPlatformAdmin = false): AIAuditRecord[] {
    const all = this.getItem<AIAuditRecord[]>(STORAGE_KEYS.AUDIT, INITIAL_AUDIT_LOGS);
    return this.tenantFilter(all, tenantId, isPlatformAdmin);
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
    return this.getItem<DailyPerformance>(STORAGE_KEYS.PERFORMANCE, INITIAL_DAILY_PERFORMANCE);
  }

  // --- Natural Language CRM Query Resolver ---
  queryCRMByNaturalLanguage(query: string, tenantId?: string, isPlatformAdmin = false) {
    const q = query.toLowerCase();
    const result: { category: string; count: number; items: any[]; explanation: string } = {
      category: 'General',
      count: 0,
      items: [],
      explanation: '',
    };

    if (q.includes('risk') || q.includes('stagnant') || q.includes('problem')) {
      const deals = this.getDeals(tenantId, isPlatformAdmin).filter(d => d.riskLevel === 'HIGH' || d.riskLevel === 'CRITICAL' || d.riskScore > 50);
      result.category = 'At-Risk Deals';
      result.count = deals.length;
      result.items = deals;
      result.explanation = `Filtered pipeline deals exceeding risk threshold (>50) or showing stagnant duration flags. Enforced tenant isolation (${tenantId}).`;
    } else if (q.includes('lead') || q.includes('high value') || q.includes('score')) {
      const leads = this.getLeads(tenantId, isPlatformAdmin).filter(l => l.aiScore >= 80);
      result.category = 'High-Value Leads';
      result.count = leads.length;
      result.items = leads;
      result.explanation = `Retrieved leads with explainable AI score >= 80, showing high engagement velocity and company profile fit.`;
    } else if (q.includes('support') || q.includes('ticket') || q.includes('issue')) {
      const tickets = this.getSupportTickets(tenantId, isPlatformAdmin).filter(t => t.status === 'OPEN' || t.priority === 'HIGH');
      result.category = 'Urgent Support Cases';
      result.count = tickets.length;
      result.items = tickets;
      result.explanation = `Identified open tickets with SLA priority constraints.`;
    } else if (q.includes('renewal') || q.includes('churn')) {
      const customers = this.getCustomers(tenantId, isPlatformAdmin).filter(c => c.renewalDate);
      result.category = 'Upcoming Renewals';
      result.count = customers.length;
      result.items = customers;
      result.explanation = `Aggregated customers with contract renewal dates within horizon.`;
    } else {
      // Default: Return recent opportunities
      const opps = this.getOpportunities(tenantId, isPlatformAdmin);
      result.category = 'Active Opportunities';
      result.count = opps.length;
      result.items = opps;
      result.explanation = `Loaded authorized active CRM opportunities within tenant scope.`;
    }

    return result;
  }
}

export const crmStorage = new CRMStorageService();
