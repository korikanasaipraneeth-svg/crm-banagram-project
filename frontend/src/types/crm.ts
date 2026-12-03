export type LeadSource =
  | 'Website'
  | 'Campaign'
  | 'Referral'
  | 'Direct Entry'
  | 'Business Development'
  | 'Other CRM Sources';

export type LeadStatus =
  | 'NEW'
  | 'VALIDATED'
  | 'SCORED'
  | 'ASSIGNED'
  | 'CONTACTED'
  | 'INTERESTED'
  | 'NOT_INTERESTED'
  | 'SHORTLISTED'
  | 'QUALIFIED'
  | 'CONVERTED';

export interface ForwardingRecord {
  id: string;
  leadId: string;
  forwardedByUserId: string;
  forwardedByName: string;
  previousOwnerId: string;
  previousOwnerName: string;
  newOwnerId: string;
  newOwnerName: string;
  reason: string;
  timestamp: string;
  statusAtForward: LeadStatus;
}

export interface AIScoreFactor {
  name: string;
  score: number;
  weight: number;
  description: string;
}

export interface Lead {
  id: string;
  tenantId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  title: string;
  source: LeadSource;
  status: LeadStatus;
  aiScore: number;
  aiConfidence: number;
  aiScoreRationale: string;
  aiFactors: AIScoreFactor[];
  assignedToId?: string;
  assignedToName?: string;
  assignedRole?: string;
  region?: string;
  department?: string;
  forwardingHistory: ForwardingRecord[];
  notes?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  recurringRevenue?: number;
  recurringPlanMonths?: number;
  mrr?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  tenantId: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  alternateContact?: string;
  billingAddress: string;
  shippingAddress: string;
  city: string;
  state: string;
  country: string;
  gstTaxId: string;
  customerType: 'ENTERPRISE' | 'MID_MARKET' | 'SMB';
  status: 'ACTIVE' | 'ONBOARDING' | 'AT_RISK' | 'CHURNED';
  healthScore: number; // 0-100
  lifetimeRevenue: number;
  assignedSalesId?: string;
  assignedSalesName?: string;
  renewalDate?: string;
  createdAt: string;
}

export interface Product {
  id: string;
  tenantId: string;
  name: string;
  category: string;
  sku: string;
  description: string;
  features: string[];
  price: number;
  availableQuantity: number;
  discount: number;
  tax: number;
  status: 'ACTIVE' | 'ARCHIVED' | 'DRAFT' | 'DISCONTINUED';
  billingPeriod?: string;
  stock?: string;
  imageUrl?: string;
}

export type OpportunityStage =
  | 'DISCOVERY'
  | 'QUALIFIED'
  | 'PROPOSAL_PENDING'
  | 'NEGOTIATION'
  | 'WON'
  | 'LOST';

export interface Opportunity {
  id: string;
  tenantId: string;
  name: string;
  customerId: string;
  customerName: string;
  productId: string;
  productName: string;
  quantity: number;
  estimatedValue: number;
  stage: OpportunityStage;
  probability: number; // 0 - 100
  expectedPurchaseDate: string;
  assignedSalesId: string;
  assignedSalesName: string;
  lastActivity: string;
  nextFollowUp: string;
}

export type DealStage =
  | 'OPEN'
  | 'PROPOSAL_SUBMITTED'
  | 'IN_NEGOTIATION'
  | 'PURCHASE'
  | 'WON'
  | 'LOST';

export interface Deal {
  id: string;
  tenantId: string;
  opportunityId: string;
  name: string;
  customerId: string;
  customerName: string;
  productId: string;
  productName: string;
  value: number;
  stage: DealStage;
  probability: number;
  riskScore: number; // 0-100
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  riskFactors: string[];
  recommendedActions: string[];
  expectedCloseDate: string;
  assignedSalesId: string;
  assignedSalesName: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  recurringRevenue?: number;
  recurringPlanMonths?: number;
  mrr?: number;
  createdAt: string;
  updatedAt: string;
}

export interface QuotationItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  tax: number;
  total: number;
}

export interface Quotation {
  id: string;
  tenantId: string;
  quoteNumber: string;
  opportunityId: string;
  customerId: string;
  customerName: string;
  items: QuotationItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  finalAmount: number;
  validityDate: string;
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'REVISED';
  terms: string;
  createdAt: string;
}

export interface Proposal {
  id: string;
  tenantId: string;
  proposalNumber: string;
  quoteId: string;
  customerId: string;
  customerName: string;
  businessRequirement: string;
  proposedSolution: string;
  productsSummary: string;
  pricingTotal: number;
  deliveryTimeline: string;
  termsAndConditions: string;
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'IN_NEGOTIATION';
  createdAt: string;
}

export interface NegotiationThread {
  id: string;
  tenantId: string;
  proposalId: string;
  customerId: string;
  customerComments: string;
  requestedDiscountPct: number;
  salesResponse: string;
  finalAgreementAmount: number;
  status: 'OPEN' | 'AGREED' | 'REJECTED';
  updatedAt: string;
}

export interface Order {
  id: string;
  tenantId: string;
  orderNumber: string;
  dealId: string;
  customerId: string;
  customerName: string;
  productName: string;
  quantity: number;
  finalAmount: number;
  orderStatus: 'PROCESSING' | 'CONFIRMED' | 'FULFILLED' | 'CANCELLED';
  paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID';
  createdAt: string;
}

export interface Invoice {
  id: string;
  tenantId: string;
  invoiceNumber: string;
  orderId: string;
  customerId: string;
  customerName: string;
  invoiceDate: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  status: 'PAID' | 'PARTIALLY_PAID' | 'OVERDUE' | 'PENDING';
}

export interface SupportTicket {
  id: string;
  tenantId: string;
  ticketNumber: string;
  customerId: string;
  customerName: string;
  issue: string;
  description: string;
  category: 'TECHNICAL' | 'BILLING' | 'ONBOARDING' | 'PRODUCT_INQUIRY';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'CLOSED';
  assignedTo: string;
  aiSuggestedSolution?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface CustomerInteraction {
  id: string;
  tenantId: string;
  customerId: string;
  channel: 'Email' | 'WhatsApp' | 'Web Chat' | 'Phone Call' | 'Meeting' | 'Support';
  direction: 'INBOUND' | 'OUTBOUND';
  summary: string;
  sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  intent: string;
  timestamp: string;
  loggedByName: string;
}

export interface CRMDocument {
  id: string;
  tenantId: string;
  title: string;
  fileType: string;
  fileSize: string;
  category: 'CONTRACT' | 'PROPOSAL' | 'INVOICE' | 'SPECIFICATION';
  customerId?: string;
  customerName?: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface CRMNotification {
  id: string;
  tenantId: string;
  userId?: string;
  title: string;
  message: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO' | 'SUCCESS';
  type?: 'urgent' | 'warning' | 'info' | 'success';
  category?: string;
  read: boolean;
  createdAt: string;
  actionUrl?: string;
  relatedEntityType?: 'LEAD' | 'DEAL' | 'CUSTOMER' | 'TICKET' | 'TASK' | 'ORDER' | 'INVOICE' | 'APPROVAL' | string;
  relatedEntityId?: string;
}
