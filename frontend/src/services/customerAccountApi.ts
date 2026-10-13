/**
 * ARSP CRM — Customer Account & Customer 360° API Client
 * Enterprise-grade client communicating with Express backend /api/v1/customer-account
 */

export interface CustomerAccount {
  id: string;
  organizationId: string;
  name: string;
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
  lastContact: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerContact {
  id: string;
  accountId: string;
  organizationId: string;
  name: string;
  designation: string;
  department: string;
  email: string;
  phone: string;
  contactType: 'Decision Maker' | 'Finance' | 'Technical' | 'Procurement' | 'Operations' | 'Other';
  isDecisionMaker: boolean;
  isPrimary: boolean;
  avatar?: string;
  linkedinUrl?: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface CustomerProduct {
  id: string;
  accountId: string;
  organizationId: string;
  productId: string;
  productName: string;
  sku: string;
  category: 'Enterprise SaaS' | 'AI Intelligence' | 'Omnichannel Platform' | 'Infrastructure' | 'Security';
  plan: 'Enterprise Plus' | 'Scale' | 'Standard' | 'Dedicated Cluster';
  status: 'Active' | 'Provisioning' | 'Suspended' | 'Expired';
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  startDate: string;
  endDate: string;
  subscriptionId?: string;
  contractId?: string;
  usageMetric: string;
  currentUsage: number;
  allocatedQuota: number;
  usagePercent: number;
}

export interface CatalogProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  description: string;
  features: string[];
  availablePlans: string[];
  listPrice: number;
  billingFrequency: 'Monthly' | 'Annual' | 'Quarterly';
  status: 'Available' | 'New' | 'End of Life';
}

export interface CustomerPricingRule {
  id: string;
  accountId: string;
  organizationId: string;
  productId: string;
  productName: string;
  listPrice: number;
  customerPrice: number;
  negotiatedDiscountPercent: number;
  taxRatePercent: number;
  currency: string;
  effectiveFrom: string;
  effectiveTo: string;
  notes?: string;
}

export interface CustomerSubscription {
  id: string;
  accountId: string;
  organizationId: string;
  subscriptionNumber: string;
  plan: string;
  productName: string;
  billingCycle: 'Monthly' | 'Quarterly' | 'Annually';
  quantity: number;
  recurringAmount: number;
  startDate: string;
  endDate: string;
  renewalDate: string;
  autoRenew: boolean;
  status: 'Active' | 'Pending' | 'Suspended' | 'Expired' | 'Cancelled';
}

export interface CustomerOrder {
  id: string;
  accountId: string;
  organizationId: string;
  orderNumber: string;
  orderDate: string;
  productsSummary: string;
  lineItems: Array<{ productName: string; quantity: number; unitPrice: number; subtotal: number }>;
  quantityTotal: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  status: 'Fulfilled' | 'Processing' | 'Shipped' | 'Cancelled';
  paymentStatus: 'Paid' | 'Pending' | 'Overdue';
  ownerId: string;
  ownerName: string;
  invoiceId?: string;
  contractId?: string;
}

export interface CustomerInvoice {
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

export interface CustomerPayment {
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

export interface CustomerContract {
  id: string;
  accountId: string;
  organizationId: string;
  contractNumber: string;
  contractType: 'Master Services Agreement' | 'Service Level Agreement' | 'Software License' | 'Statement of Work';
  title: string;
  startDate: string;
  endDate: string;
  contractValue: number;
  terms: string;
  renewalStatus: 'Upcoming' | 'Auto-Renewing' | 'Negotiating' | 'Renewed' | 'Expired';
  status: 'Active' | 'Pending Signature' | 'Expired' | 'Terminated';
  documentUrl?: string;
}

export interface CustomerQuote {
  id: string;
  accountId: string;
  organizationId: string;
  quoteNumber: string;
  title: string;
  date: string;
  expirationDate: string;
  items: Array<{ productName: string; quantity: number; unitPrice: number; discount: number; total: number }>;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  approvalStatus: 'Approved' | 'Pending Approval' | 'Rejected';
  acceptanceStatus: 'Sent' | 'Accepted' | 'Declined';
  preparedBy: string;
}

export interface CustomerSalesRecord {
  id: string;
  accountId: string;
  organizationId: string;
  type: 'Lead' | 'Opportunity' | 'Negotiation' | 'Quote' | 'Deal Won' | 'Deal Lost';
  title: string;
  value: number;
  stage: string;
  probability: number;
  date: string;
  ownerName: string;
  outcome?: string;
  notes?: string;
}

export interface CustomerCommunication {
  id: string;
  accountId: string;
  organizationId: string;
  channel: 'Email' | 'Phone Call' | 'Video Meeting' | 'Portal Message' | 'In-Person';
  subject: string;
  summary: string;
  participants: string[];
  ownerId: string;
  ownerName: string;
  date: string;
  status: 'Completed' | 'Scheduled' | 'Failed to Connect';
  direction: 'Inbound' | 'Outbound';
}

export interface CustomerActivityTask {
  id: string;
  accountId: string;
  organizationId: string;
  activityType: 'Follow-up' | 'Demo' | 'Executive Review' | 'Callback' | 'Task' | 'Renewal Prep';
  title: string;
  description: string;
  assignedToId: string;
  assignedToName: string;
  dueDate: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'Pending' | 'In Progress' | 'Completed' | 'Cancelled';
  relatedRecordId?: string;
  relatedRecordType?: string;
  completedAt?: string;
}

export interface CustomerSupportTicket {
  id: string;
  accountId: string;
  organizationId: string;
  ticketNumber: string;
  subject: string;
  description: string;
  priority: 'Urgent' | 'High' | 'Medium' | 'Low';
  severity: 'Severity 1 (Outage)' | 'Severity 2 (Degraded)' | 'Severity 3 (Minor)' | 'Severity 4 (General)';
  slaStatus: 'Within SLA' | 'At Risk (<2h)' | 'Breached';
  status: 'Open' | 'In Progress' | 'Waiting on Customer' | 'Escalated' | 'Resolved' | 'Closed';
  assignedTeam: 'Tier 3 Engineering' | 'Infrastructure Support' | 'Customer Success' | 'Integration Support';
  assignedOwner: string;
  createdDate: string;
  updatedDate: string;
  resolution?: string;
}

export interface CustomerProductUsage {
  accountId: string;
  organizationId: string;
  productName: string;
  activeUsers: number;
  totalLicenses: number;
  usedLicenses: number;
  usagePercent: number;
  consumptionUnits: string;
  currentConsumption: number;
  quotaLimit: number;
  usageTrend: 'Increasing' | 'Stable' | 'Decreasing';
  monthlyHistory: Array<{ month: string; usagePercent: number; activeUsers: number }>;
}

export interface CustomerRenewal {
  id: string;
  accountId: string;
  organizationId: string;
  contractId: string;
  productName: string;
  renewalDate: string;
  daysUntilRenewal: number;
  currentContractValue: number;
  renewalTargetValue: number;
  renewalStatus: 'Upcoming' | 'Due Soon' | 'In Negotiation' | 'Renewed' | 'Expired';
  ownerId: string;
  ownerName: string;
  probability: number;
}

export interface CustomerFeedbackItem {
  id: string;
  accountId: string;
  organizationId: string;
  feedbackText: string;
  source: 'Survey' | 'Support' | 'Review' | 'Direct Feedback' | 'Executive Check-in';
  date: string;
  type: 'NPS' | 'CSAT' | 'Product Feature' | 'Billing' | 'Support Quality';
  sentiment: 'Positive' | 'Neutral' | 'Negative';
  ratingScore: number;
  status: 'Actioned' | 'Under Review' | 'Closed';
  resolution?: string;
  contactName: string;
}

export interface CustomerDocument {
  id: string;
  accountId: string;
  organizationId: string;
  name: string;
  category: 'Contracts' | 'Invoices' | 'Quotations' | 'Purchase Orders' | 'Agreements' | 'Attachments';
  uploadedBy: string;
  uploadDate: string;
  version: string;
  fileSize: string;
  mimeType: string;
  status: 'Active' | 'Archived' | 'Superseded';
  accessLevel: 'Internal Only' | 'Customer Accessible';
  downloadUrl: string;
}

export interface CustomerInternalNote {
  id: string;
  accountId: string;
  organizationId: string;
  title: string;
  content: string;
  isInternalOnly: boolean;
  isPinned: boolean;
  createdBy: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerAccountTeamMember {
  id: string;
  accountId: string;
  organizationId: string;
  role: 'Sales Executive' | 'Account Manager' | 'Support Owner' | 'Technical Owner' | 'Executive Sponsor';
  userId: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  availability: 'Available' | 'In Meeting' | 'Out of Office';
}

export interface CustomerHealthSignal {
  dimension: 'Engagement' | 'Open Issues' | 'Product Usage' | 'Renewals' | 'Payment Status' | 'Recent Activity' | 'Support Activity';
  score: number;
  weight: number;
  status: 'HEALTHY' | 'NEEDS_ATTENTION' | 'CRITICAL';
  finding: string;
  metricLabel: string;
  metricValue: string;
}

export interface CustomerAIInsight {
  id: string;
  accountId: string;
  organizationId: string;
  category: 'Buying Patterns' | 'Renewal Reminders' | 'Upsell Signals' | 'Cross-Sell Signals' | 'Risk Alerts' | 'Customer Summary' | 'Next Best Action';
  title: string;
  summary: string;
  reason: string;
  source: string;
  confidenceScore: number;
  recommendedAction: string;
  generatedAt: string;
  actionTaken?: boolean;
}

export interface CustomerAuditLog {
  id: string;
  accountId: string;
  organizationId: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  resource: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'VIEW' | 'DOWNLOAD' | 'STATUS_CHANGE';
  fieldChanged?: string;
  previousValue?: string;
  newValue?: string;
  source: 'Web App' | 'API' | 'System Automated' | 'AI Agent';
  ipAddress: string;
}

export interface CustomerAccountPermission {
  id: string;
  accountId: string;
  organizationId: string;
  roleName: string;
  userEmail?: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
  financialAccess: boolean;
  documentAccess: boolean;
  aiAccess: boolean;
  grantedBy: string;
  updatedAt: string;
}

export interface CustomerTimelineEvent {
  id: string;
  accountId: string;
  organizationId: string;
  timestamp: string;
  type: string;
  title: string;
  description: string;
  actor: string;
  metadata?: Record<string, any>;
}

export interface Customer360Data {
  account: CustomerAccount;
  health: {
    score: number;
    status: 'HEALTHY' | 'NEEDS_ATTENTION' | 'CRITICAL';
    signals: CustomerHealthSignal[];
  };
  summary: {
    contactsCount: number;
    productsCount: number;
    subscriptionsCount: number;
    ordersCount: number;
    invoicesCount: number;
    openTicketsCount: number;
    pendingActivitiesCount: number;
    aiInsightsCount: number;
  };
  contacts: CustomerContact[];
  products: CustomerProduct[];
  subscriptions: CustomerSubscription[];
  recentOrders: CustomerOrder[];
  recentInvoices: CustomerInvoice[];
  openTickets: CustomerSupportTicket[];
  pendingActivities: CustomerActivityTask[];
  aiInsights: CustomerAIInsight[];
  timeline: CustomerTimelineEvent[];
}

import { authApi } from './authApi';

const getAuthHeaders = (): Record<string, string> => {
  return authApi.getAuthHeaders();
};

export const customerAccountApi = {
  // 1. Account Overview & Customer Directory
  async getAccounts(params?: { search?: string; tier?: string; status?: string; myOnly?: boolean }): Promise<CustomerAccount[]> {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.tier) query.append('tier', params.tier);
    if (params?.status) query.append('status', params.status);
    if (params?.myOnly) query.append('myOnly', 'true');

    const res = await fetch(`/api/v1/customer-account/accounts?${query.toString()}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load customer accounts');
    const json = await res.json();
    return json.accounts || [];
  },

  async createAccount(payload: Partial<CustomerAccount>): Promise<CustomerAccount> {
    const res = await fetch('/api/v1/customer-account/accounts', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create customer account');
    const json = await res.json();
    return json.account;
  },

  // Customer 360 Core View
  async getAccount360(id: string): Promise<Customer360Data> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load Customer 360 data');
    const json = await res.json();
    return json;
  },

  async updateAccount(id: string, updates: Partial<CustomerAccount>): Promise<CustomerAccount> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update customer account');
    const json = await res.json();
    return json.account;
  },

  // 2. Customer Details Breakdown
  async getDetails(id: string) {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/details`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load customer details');
    const json = await res.json();
    return json.details;
  },

  // 3. Contacts
  async getContacts(id: string): Promise<CustomerContact[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/contacts`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load contacts');
    const json = await res.json();
    return json.contacts || [];
  },

  async createContact(id: string, payload: Partial<CustomerContact>): Promise<CustomerContact> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/contacts`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create contact');
    const json = await res.json();
    return json.contact;
  },

  async updateContact(id: string, contactId: string, updates: Partial<CustomerContact>): Promise<CustomerContact> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/contacts/${contactId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update contact');
    const json = await res.json();
    return json.contact;
  },

  async deleteContact(id: string, contactId: string): Promise<boolean> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/contacts/${contactId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return res.ok;
  },

  // 4, 5, 6, 7. Products, Catalog, Pricing, Purchased Products
  async getProducts(id: string): Promise<CustomerProduct[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/products`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load products');
    const json = await res.json();
    return json.products || [];
  },

  async getCatalog(): Promise<CatalogProduct[]> {
    const res = await fetch('/api/v1/customer-account/catalog', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load product catalog');
    const json = await res.json();
    return json.catalog || [];
  },

  async getPricing(id: string): Promise<CustomerPricingRule[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/pricing`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load pricing');
    const json = await res.json();
    return json.pricing || [];
  },

  async addPricingRule(id: string, rule: Partial<CustomerPricingRule>): Promise<CustomerPricingRule> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/pricing`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(rule),
    });
    if (!res.ok) throw new Error('Failed to add pricing rule');
    const json = await res.json();
    return json.rule;
  },

  async getPurchased(id: string): Promise<CustomerProduct[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/purchased`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load purchased products');
    const json = await res.json();
    return json.purchasedProducts || [];
  },

  // 8. Subscriptions
  async getSubscriptions(id: string): Promise<CustomerSubscription[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/subscriptions`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load subscriptions');
    const json = await res.json();
    return json.subscriptions || [];
  },

  async createSubscription(id: string, payload: Partial<CustomerSubscription>): Promise<CustomerSubscription> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/subscriptions`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create subscription');
    const json = await res.json();
    return json.subscription;
  },

  async updateSubscriptionStatus(id: string, subId: string, status: string): Promise<CustomerSubscription> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/subscriptions/${subId}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error('Failed to update subscription status');
    const json = await res.json();
    return json.subscription;
  },

  // 9, 10, 11, 12, 13. Orders, Invoices, Payments, Contracts, Quotes
  async getOrders(id: string): Promise<CustomerOrder[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/orders`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load orders');
    const json = await res.json();
    return json.orders || [];
  },

  async createOrder(id: string, payload: Partial<CustomerOrder>): Promise<CustomerOrder> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/orders`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create order');
    const json = await res.json();
    return json.order;
  },

  async getInvoices(id: string): Promise<CustomerInvoice[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/invoices`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load invoices');
    const json = await res.json();
    return json.invoices || [];
  },

  async createInvoice(id: string, payload: Partial<CustomerInvoice>): Promise<CustomerInvoice> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/invoices`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create invoice');
    const json = await res.json();
    return json.invoice;
  },

  async payInvoice(id: string, invoiceId: string, amount: number, paymentMethod: string): Promise<CustomerPayment> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/invoices/${invoiceId}/pay`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ amount, paymentMethod }),
    });
    if (!res.ok) throw new Error('Failed to record invoice payment');
    const json = await res.json();
    return json.payment;
  },

  async getPayments(id: string): Promise<CustomerPayment[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/payments`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load payments');
    const json = await res.json();
    return json.payments || [];
  },

  async getContracts(id: string): Promise<CustomerContract[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/contracts`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load contracts');
    const json = await res.json();
    return json.contracts || [];
  },

  async createContract(id: string, payload: Partial<CustomerContract>): Promise<CustomerContract> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/contracts`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create contract');
    const json = await res.json();
    return json.contract;
  },

  async getQuotes(id: string): Promise<CustomerQuote[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/quotes`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load quotes');
    const json = await res.json();
    return json.quotes || [];
  },

  async createQuote(id: string, payload: Partial<CustomerQuote>): Promise<CustomerQuote> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/quotes`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create quote');
    const json = await res.json();
    return json.quote;
  },

  // 14, 15, 16. Sales History, Communication, Activities & Tasks
  async getSalesHistory(id: string): Promise<CustomerSalesRecord[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/sales-history`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load sales history');
    const json = await res.json();
    return json.salesHistory || [];
  },

  async getCommunication(id: string): Promise<CustomerCommunication[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/communication`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load communication history');
    const json = await res.json();
    return json.communication || [];
  },

  async logCommunication(id: string, payload: Partial<CustomerCommunication>): Promise<CustomerCommunication> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/communication`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to log communication');
    const json = await res.json();
    return json.communication;
  },

  async getActivities(id: string): Promise<CustomerActivityTask[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/activities`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load activities');
    const json = await res.json();
    return json.activities || [];
  },

  async createActivity(id: string, payload: Partial<CustomerActivityTask>): Promise<CustomerActivityTask> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/activities`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create activity');
    const json = await res.json();
    return json.activity;
  },

  async updateActivityStatus(id: string, activityId: string, status: string): Promise<CustomerActivityTask> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/activities/${activityId}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error('Failed to update activity status');
    const json = await res.json();
    return json.activity;
  },

  // 17, 18, 19, 20. Support Tickets, Product Usage, Renewals, Feedback
  async getTickets(id: string): Promise<CustomerSupportTicket[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/tickets`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load support tickets');
    const json = await res.json();
    return json.tickets || [];
  },

  async createTicket(id: string, payload: Partial<CustomerSupportTicket>): Promise<CustomerSupportTicket> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/tickets`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create ticket');
    const json = await res.json();
    return json.ticket;
  },

  async updateTicket(id: string, ticketId: string, updates: Partial<CustomerSupportTicket>): Promise<CustomerSupportTicket> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update ticket');
    const json = await res.json();
    return json.ticket;
  },

  async getUsage(id: string): Promise<{ available: boolean; usage?: CustomerProductUsage }> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/usage`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load usage');
    const json = await res.json();
    return json;
  },

  async getRenewals(id: string): Promise<CustomerRenewal[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/renewals`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load renewals');
    const json = await res.json();
    return json.renewals || [];
  },

  async getFeedback(id: string): Promise<CustomerFeedbackItem[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/feedback`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load feedback');
    const json = await res.json();
    return json.feedback || [];
  },

  async submitFeedback(id: string, payload: Partial<CustomerFeedbackItem>): Promise<CustomerFeedbackItem> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/feedback`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to submit feedback');
    const json = await res.json();
    return json.feedback;
  },

  // 21, 22, 23. Documents, Customer Notes, Account Team
  async getDocuments(id: string): Promise<CustomerDocument[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/documents`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load documents');
    const json = await res.json();
    return json.documents || [];
  },

  async uploadDocument(id: string, payload: Partial<CustomerDocument>): Promise<CustomerDocument> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/documents`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to upload document');
    const json = await res.json();
    return json.document;
  },

  async getNotes(id: string): Promise<CustomerInternalNote[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/notes`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load internal notes');
    const json = await res.json();
    return json.notes || [];
  },

  async createNote(id: string, payload: Partial<CustomerInternalNote>): Promise<CustomerInternalNote> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/notes`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create internal note');
    const json = await res.json();
    return json.note;
  },

  async pinNote(id: string, noteId: string, isPinned: boolean): Promise<CustomerInternalNote> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/notes/${noteId}/pin`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ isPinned }),
    });
    if (!res.ok) throw new Error('Failed to toggle note pin');
    const json = await res.json();
    return json.note;
  },

  async deleteNote(id: string, noteId: string): Promise<boolean> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/notes/${noteId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return res.ok;
  },

  async getTeam(id: string): Promise<CustomerAccountTeamMember[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/team`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load account team');
    const json = await res.json();
    return json.team || [];
  },

  // 24, 25, 26, 27, 28. Health, Reports, AI Insights, Audit History, Permissions
  async getHealth(id: string): Promise<{ score: number; status: 'HEALTHY' | 'NEEDS_ATTENTION' | 'CRITICAL'; signals: CustomerHealthSignal[] }> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/health`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load health telemetry');
    const json = await res.json();
    return json.health;
  },

  async getReports(id: string) {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/reports`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load customer reports');
    const json = await res.json();
    return json.reports;
  },

  async getAIInsights(id: string): Promise<CustomerAIInsight[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/ai-insights`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load AI insights');
    const json = await res.json();
    return json.aiInsights || [];
  },

  async getAuditLogs(id: string): Promise<CustomerAuditLog[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/audit`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load audit history');
    const json = await res.json();
    return json.auditLogs || [];
  },

  async getPermissions(id: string): Promise<CustomerAccountPermission[]> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/permissions`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load permissions');
    const json = await res.json();
    return json.permissions || [];
  },

  
  async completeTask(id: string, taskId: string): Promise<any> {
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/tasks/${taskId}/complete`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to verify task on server');
    const json = await res.json();
    return json.task;
  },

  async getTimeline(id: string, type?: string): Promise<CustomerTimelineEvent[]> {
    const query = type ? `?type=${encodeURIComponent(type)}` : '';
    const res = await fetch(`/api/v1/customer-account/accounts/${id}/timeline${query}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load customer timeline');
    const json = await res.json();
    return json.timeline || [];
  },

  // Real-Time Event Subscription (SSE)
  subscribeToCustomerEvents(onEvent: (event: string, data: any) => void): () => void {
    const token = authApi.getToken();
    if (!token) return () => {};
    const url = `/api/v1/customer-account/events?token=${encodeURIComponent(token)}`;
    const eventSource = new EventSource(url);

    eventSource.onmessage = (e) => {
      try {
        const parsed = JSON.parse(e.data);
        if (parsed && (parsed.type === 'heartbeat' || parsed.type === 'ping' || parsed.type === 'CONNECTED')) {
          return;
        }
        onEvent('message', parsed);
      } catch {
        // Heartbeat or raw message
      }
    };

    const registeredEvents = [
      'account-created',
      'account-updated',
      'contact-created',
      'order-created',
      'payment-processed',
      'communication-logged',
      'activity-created',
      'ticket-created',
      'audit-log',
    ];

    registeredEvents.forEach(evt => {
      eventSource.addEventListener(evt, (e: any) => {
        try {
          const parsed = JSON.parse(e.data);
          onEvent(evt, parsed);
        } catch {
          // ignore
        }
      });
    });

    return () => {
      eventSource.close();
    };
  }
};
