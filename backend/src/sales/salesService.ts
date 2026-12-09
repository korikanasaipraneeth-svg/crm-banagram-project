import { pool, isDbOnline } from '../db/client.js';
import { EventEmitter } from 'events';
import { crmDataCore } from '../core/crmDataCore.js';
import { toCsvString } from '../security/exportHelper.js';

// Real-Time Event Emitter for Sales SSE updates
export const salesEventEmitter = new EventEmitter();
salesEventEmitter.setMaxListeners(100);

export const CANONICAL_DEAL_STAGES = [
  'Discovery',
  'Qualification',
  'Proposal',
  'Negotiation',
  'Contract',
  'Closed Won',
  'Closed Lost'
] as const;

export const ALLOWED_DEAL_TRANSITIONS: Record<string, string[]> = {
  'Discovery': ['Qualification', 'Closed Lost'],
  'Prospecting': ['Qualification', 'Closed Lost'],
  'Qualification': ['Discovery', 'Proposal', 'Closed Lost'],
  'Proposal': ['Qualification', 'Negotiation', 'Closed Lost'],
  'Negotiation': ['Proposal', 'Contract', 'Closed Lost'],
  'Contract': ['Negotiation', 'Closed Won', 'Closed Lost'],
  'Closed Won': ['Contract'],
  'Closed Lost': ['Discovery', 'Qualification', 'Proposal', 'Negotiation', 'Contract'],
};

export interface SalesLead {
  id: string;
  organizationId: string;
  department: string;
  name: string;
  company: string;
  contactPerson: string;
  email: string;
  phone: string;
  source: string;
  owner: string;
  ownerId: string;
  team: string;
  branch: string;
  status: 'New' | 'Contacted' | 'Qualified' | 'Opportunity' | 'Disqualified' | 'Converted';
  score: number;
  scoreFactors: { budget: number; need: number; timeline: number; engagement: number; authority: number };
  createdDate: string;
  lastActivity: string;
  nextFollowup?: string;
  archived?: boolean;
}

export interface SalesOpportunity {
  id: string;
  organizationId: string;
  department: string;
  name: string;
  customer: string;
  customerId: string;
  owner: string;
  ownerId: string;
  team: string;
  branch: string;
  value: number;
  stage: 'Discovery' | 'Qualification' | 'Proposal' | 'Negotiation' | 'Closed Won' | 'Closed Lost';
  probability: number;
  expectedClosingDate: string;
  status: 'ACTIVE' | 'WON' | 'LOST' | 'STALLED';
  lastActivity: string;
  nextAction: string;
}

export interface SalesDeal {
  id: string;
  organizationId: string;
  department: string;
  dealNumber: string;
  title: string;
  customer: string;
  customerId: string;
  opportunityId?: string;
  owner: string;
  ownerId: string;
  team: string;
  branch: string;
  value: number;
  stage: 'Discovery' | 'Proposal' | 'Negotiation' | 'Contract' | 'Closed Won' | 'Closed Lost';
  status: 'ACTIVE' | 'WON' | 'LOST';
  expectedClose: string;
  actualClose?: string;
  riskScore: number; // 0-100
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  products: string[];
  discountPct: number;
  quotationId?: string;
  lossReason?: string;
  activitiesCount: number;
}

export interface SalesCustomer {
  id: string;
  organizationId: string;
  department: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  domain: string;
  tier: 'ENTERPRISE' | 'MID_MARKET' | 'GROWTH' | 'SMB';
  arr: number;
  health: 'HEALTHY' | 'ATTENTION' | 'AT_RISK';
  assignedRep: string;
  assignedTeam: string;
  activeDealsCount: number;
  openTicketsCount: number;
  totalRevenue: number;
  industry: string;
  createdAt: string;
}

export interface Customer360Data {
  customer: SalesCustomer;
  sales: {
    leads: SalesLead[];
    opportunities: SalesOpportunity[];
    deals: SalesDeal[];
    quotations: SalesQuotation[];
    totalRevenue: number;
  };
  interactions: Array<{
    id: string;
    type: 'CALL' | 'MEETING' | 'EMAIL' | 'NOTE';
    title: string;
    description: string;
    timestamp: string;
    actor: string;
  }>;
  purchases: Array<{
    id: string;
    orderNumber: string;
    date: string;
    amount: number;
    itemsCount: number;
    status: 'COMPLETED' | 'PROCESSING';
  }>;
  tickets: Array<{
    id: string;
    title: string;
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
    createdAt: string;
    slaHoursRemaining: number;
  }>;
  documents: Array<{
    id: string;
    title: string;
    type: 'CONTRACT' | 'PROPOSAL' | 'NDA' | 'INVOICE';
    size: string;
    uploadedAt: string;
  }>;
  communications: Array<{
    id: string;
    channel: 'EMAIL' | 'PORTAL' | 'SLACK';
    subject: string;
    sender: string;
    timestamp: string;
    preview: string;
  }>;
  timeline: Array<{
    id: string;
    date: string;
    action: string;
    actor: string;
    category: string;
  }>;
}

export interface SalesTeam {
  id: string;
  organizationId: string;
  department: string;
  name: string;
  managerName: string;
  managerEmail: string;
  branch: string;
  region: string;
  territory: string;
  repsCount: number;
  reps: Array<{
    id: string;
    name: string;
    role: string;
    email: string;
    activeDeals: number;
    pipelineManaged: number;
    targetAmount: number;
    achievedAmount: number;
    quotaPct: number;
    availability: 'AVAILABLE' | 'BUSY' | 'IN_MEETING' | 'ON_LEAVE';
    workloadScore: number;
  }>;
  targetRevenue: number;
  actualRevenue: number;
  quotaPct: number;
  status: 'OPTIMAL' | 'PACING_GAP' | 'OVER_CAPACITY';
}

export interface SalesTarget {
  id: string;
  organizationId: string;
  department: string;
  tier: 'INDIVIDUAL' | 'TEAM' | 'BRANCH' | 'DEPARTMENT';
  entityId: string;
  entityName: string;
  period: 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';
  targetAmount: number;
  achievedAmount: number;
  remainingAmount: number;
  achievementPct: number;
  status: 'ON_TRACK' | 'AT_RISK' | 'ACHIEVED' | 'BEHIND';
  currency: string;
  updatedAt: string;
}

export interface SalesApproval {
  id: string;
  organizationId: string;
  department: string;
  type: 'DISCOUNT' | 'SPECIAL_PRICING' | 'TERMS_EXTENSION' | 'DEAL_EXCEPTION';
  title: string;
  customer: string;
  requesterName: string;
  requesterEmail: string;
  requesterRole: string;
  amount: number;
  discountPct: number;
  reason: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'RETURNED' | 'ESCALATED';
  submittedAt: string;
  actionedAt?: string;
  actionedBy?: string;
  decisionNote?: string;
}

export interface SalesQuotation {
  id: string;
  organizationId: string;
  department: string;
  quotationNumber: string;
  customer: string;
  customerId: string;
  opportunityId?: string;
  opportunityName?: string;
  items: Array<{
    id: string;
    product: string;
    quantity: number;
    unitPrice: number;
    discountPct: number;
    total: number;
  }>;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  totalAmount: number;
  validityDate: string;
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'REVISED';
  owner: string;
  createdAt: string;
}

export interface SalesFollowup {
  id: string;
  organizationId: string;
  department: string;
  customer: string;
  contactPerson: string;
  owner: string;
  ownerId: string;
  activityType: 'CALL' | 'MEETING' | 'EMAIL' | 'TASK' | 'DEMO';
  title: string;
  dueDate: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'OVERDUE' | 'TODAY' | 'UPCOMING' | 'COMPLETED';
  relatedRecordType: 'LEAD' | 'OPPORTUNITY' | 'DEAL';
  relatedRecordId?: string;
  notes?: string;
}

export interface SalesEscalation {
  id: string;
  organizationId: string;
  department: string;
  issue: string;
  customer: string;
  relatedDeal?: string;
  owner: string;
  team: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  slaRemainingHours: number;
  status: 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'ESCALATED';
  createdAt: string;
  comments: Array<{
    id: string;
    author: string;
    text: string;
    timestamp: string;
  }>;
}

export interface SalesNotification {
  id: string;
  organizationId: string;
  department: string;
  category: 'FOLLOWUP' | 'DEAL' | 'TARGET' | 'APPROVAL' | 'ESCALATION' | 'ACTIVITY';
  severity: 'INFO' | 'SUCCESS' | 'WARNING' | 'CRITICAL';
  title: string;
  message: string;
  read: boolean;
  actionUrl: string;
  timestamp: string;
}

export interface SalesActivity {
  id: string;
  organizationId: string;
  department: string;
  actor: string;
  action: string;
  recordType: string;
  recordId: string;
  recordTitle: string;
  timestamp: string;
  team: string;
  branch: string;
  status: 'SUCCESS' | 'WARNING' | 'INFO';
  activityType?: string;
  metadata?: any;
}

export interface SalesAudit {
  id: string;
  organizationId: string;
  department: string;
  timestamp: string;
  actor: string;
  action: string;
  resource: string;
  resourceId: string;
  beforeState: string;
  afterState: string;
  result: 'SUCCESS' | 'DENIED' | 'FAILURE';
  ipAddress: string;
  metadata?: any;
}

// ==============================================================================
// In-Memory Seed State (Strictly multi-tenant & scoped to Enterprise Sales)
// ==============================================================================

let memoryLeads: SalesLead[] = [
  {
    id: 'lead-001',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    name: 'Apex Cloud Systems',
    company: 'Apex Cloud Systems Inc.',
    contactPerson: 'David Chen',
    email: 'dchen@apexcloud.io',
    phone: '+1 (555) 234-8901',
    source: 'Website Demo Request',
    owner: 'Liam Cooper',
    ownerId: 'u-liam',
    team: 'Alpha Velocity Squad',
    branch: 'New York Metro Headquarters Branch',
    status: 'Qualified',
    score: 92,
    scoreFactors: { budget: 28, need: 24, timeline: 18, engagement: 14, authority: 8 },
    createdDate: '2026-09-18T10:14:00Z',
    lastActivity: '2026-09-28T14:30:00Z',
    nextFollowup: '2026-09-30T11:00:00Z',
  },
  {
    id: 'lead-002',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    name: 'FinTech Velocity Inc.',
    company: 'FinTech Velocity Global',
    contactPerson: 'Elena Rostova',
    email: 'erostova@fintechvel.com',
    phone: '+1 (555) 902-3341',
    source: 'Inbound Webform',
    owner: 'Sarah Jenkins',
    ownerId: 'u-sarah',
    team: 'Alpha Velocity Squad',
    branch: 'New York Metro Headquarters Branch',
    status: 'Contacted',
    score: 84,
    scoreFactors: { budget: 25, need: 22, timeline: 16, engagement: 12, authority: 9 },
    createdDate: '2026-09-21T09:20:00Z',
    lastActivity: '2026-09-27T16:45:00Z',
    nextFollowup: '2026-10-01T15:00:00Z',
  },
  {
    id: 'lead-003',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    name: 'Midwest Logistics Hub',
    company: 'Midwest Logistics Corporation',
    contactPerson: 'Brian Miller',
    email: 'bmiller@midwestlog.com',
    phone: '+1 (555) 312-7800',
    source: 'Outbound Campaign',
    owner: 'Nisha Patel',
    ownerId: 'u-8',
    team: 'Enterprise Squad',
    branch: 'Chicago Midwest Commercial Hub',
    status: 'New',
    score: 76,
    scoreFactors: { budget: 22, need: 18, timeline: 15, engagement: 11, authority: 10 },
    createdDate: '2026-09-25T11:00:00Z',
    lastActivity: '2026-09-25T11:00:00Z',
    nextFollowup: '2026-09-29T10:00:00Z',
  },
  {
    id: 'lead-004',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    name: 'Pacific Horizons Inc',
    company: 'Pacific Horizons Tech',
    contactPerson: 'Chloe Zhang',
    email: 'czhang@pacifichorizons.com',
    phone: '+1 (555) 415-9922',
    source: 'Partner Referral',
    owner: 'Liam Cooper',
    ownerId: 'u-liam',
    team: 'Alpha Velocity Squad',
    branch: 'San Francisco Tech & Strategic Accounts',
    status: 'Qualified',
    score: 88,
    scoreFactors: { budget: 26, need: 24, timeline: 16, engagement: 14, authority: 8 },
    createdDate: '2026-09-26T14:15:00Z',
    lastActivity: '2026-09-28T09:30:00Z',
    nextFollowup: '2026-10-02T14:00:00Z',
  }
];

let memoryOpportunities: SalesOpportunity[] = [
  {
    id: 'opp-001',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    name: 'Vance Refrigeration Global Contract',
    customer: 'Vance Refrigeration',
    customerId: 'cust-vance',
    owner: 'Liam Cooper',
    ownerId: 'u-liam',
    team: 'Alpha Velocity Squad',
    branch: 'New York Metro Headquarters Branch',
    value: 24000,
    stage: 'Proposal',
    probability: 60,
    expectedClosingDate: '2026-10-15',
    status: 'STALLED',
    lastActivity: '2026-09-11T16:00:00Z',
    nextAction: 'Executive Sponsor Call with Manager David Kim',
  },
  {
    id: 'opp-002',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    name: 'Apex Cloud Multi-Year Enterprise CRM',
    customer: 'Apex Cloud Systems Inc.',
    customerId: 'cust-apex',
    owner: 'Liam Cooper',
    ownerId: 'u-liam',
    team: 'Alpha Velocity Squad',
    branch: 'New York Metro Headquarters Branch',
    value: 86400,
    stage: 'Negotiation',
    probability: 85,
    expectedClosingDate: '2026-10-25',
    status: 'ACTIVE',
    lastActivity: '2026-09-28T14:30:00Z',
    nextAction: 'Final Legal Review on SLA Terms',
  },
  {
    id: 'opp-003',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    name: 'FinTech Velocity AI Agent Pilot',
    customer: 'FinTech Velocity Global',
    customerId: 'cust-fintech',
    owner: 'Sarah Jenkins',
    ownerId: 'u-sarah',
    team: 'Enterprise Squad',
    branch: 'New York Metro Headquarters Branch',
    value: 84000,
    stage: 'Negotiation',
    probability: 80,
    expectedClosingDate: '2026-10-20',
    status: 'ACTIVE',
    lastActivity: '2026-09-27T16:45:00Z',
    nextAction: 'Confirm Security SOC-2 Architecture Package',
  },
];

let memoryDeals: SalesDeal[] = [
  {
    id: 'deal-001',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    dealNumber: 'DEAL-2026-001',
    title: 'Apex Cloud Multi-Year Enterprise CRM',
    customer: 'Apex Cloud Systems Inc.',
    customerId: 'cust-apex',
    opportunityId: 'opp-002',
    owner: 'Liam Cooper',
    ownerId: 'u-liam',
    team: 'Alpha Velocity Squad',
    branch: 'New York Metro Headquarters Branch',
    value: 86400,
    stage: 'Negotiation',
    status: 'ACTIVE',
    expectedClose: '2026-10-25',
    riskScore: 22,
    riskLevel: 'LOW',
    products: ['Enterprise CRM License (100 seats)', 'AI Co-pilot Add-on'],
    discountPct: 10,
    quotationId: 'QT-2026-081',
    activitiesCount: 14,
  },
  {
    id: 'deal-002',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    dealNumber: 'DEAL-2026-002',
    title: 'Vance Refrigeration Omnichannel Deployment',
    customer: 'Vance Refrigeration',
    customerId: 'cust-vance',
    opportunityId: 'opp-001',
    owner: 'Liam Cooper',
    ownerId: 'u-liam',
    team: 'Alpha Velocity Squad',
    branch: 'New York Metro Headquarters Branch',
    value: 24000,
    stage: 'Proposal',
    status: 'ACTIVE',
    expectedClose: '2026-10-15',
    riskScore: 68,
    riskLevel: 'HIGH',
    products: ['Field Service Suite', 'Telemetry Dispatch Agent'],
    discountPct: 0,
    quotationId: 'QT-2026-082',
    activitiesCount: 6,
  },
  {
    id: 'deal-003',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    dealNumber: 'DEAL-2026-003',
    title: 'FinTech Velocity Core Trading Workflow',
    customer: 'FinTech Velocity Global',
    customerId: 'cust-fintech',
    opportunityId: 'opp-003',
    owner: 'Sarah Jenkins',
    ownerId: 'u-sarah',
    team: 'Enterprise Squad',
    branch: 'New York Metro Headquarters Branch',
    value: 84000,
    stage: 'Negotiation',
    status: 'ACTIVE',
    expectedClose: '2026-10-20',
    riskScore: 18,
    riskLevel: 'LOW',
    products: ['AI Trading Workflow Suite', 'Enterprise Support Tier 1'],
    discountPct: 8,
    quotationId: 'QT-2026-083',
    activitiesCount: 19,
  },
  {
    id: 'deal-004',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    dealNumber: 'DEAL-2026-004',
    title: 'Cloud Dynamics Cloud Security Expansion',
    customer: 'Cloud Dynamics Inc',
    customerId: 'cust-cloud',
    owner: 'Alex Vance',
    ownerId: 'u-7',
    team: 'Alpha Velocity Squad',
    branch: 'Boston Financial District Operations',
    value: 98640,
    stage: 'Closed Won',
    status: 'WON',
    expectedClose: '2026-09-15',
    actualClose: '2026-09-16',
    riskScore: 0,
    riskLevel: 'LOW',
    products: ['Enterprise CRM Security Cloud', 'Annual Platinum SLA'],
    discountPct: 5,
    quotationId: 'QT-2026-075',
    activitiesCount: 28,
  }
];

let memoryCustomers: SalesCustomer[] = [
  {
    id: 'cust-apex',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    name: 'David Chen',
    company: 'Apex Cloud Systems Inc.',
    email: 'dchen@apexcloud.io',
    phone: '+1 (555) 234-8901',
    domain: 'apexcloud.io',
    tier: 'ENTERPRISE',
    arr: 148000,
    health: 'HEALTHY',
    assignedRep: 'Liam Cooper',
    assignedTeam: 'Alpha Velocity Squad',
    activeDealsCount: 1,
    openTicketsCount: 0,
    totalRevenue: 296000,
    industry: 'Cloud Infrastructure',
    createdAt: '2025-04-12T08:00:00Z',
  },
  {
    id: 'cust-vance',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    name: 'Bob Vance',
    company: 'Vance Refrigeration',
    email: 'bob@vancerefrig.com',
    phone: '+1 (555) 431-9876',
    domain: 'vancerefrig.com',
    tier: 'MID_MARKET',
    arr: 24000,
    health: 'AT_RISK',
    assignedRep: 'Liam Cooper',
    assignedTeam: 'Alpha Velocity Squad',
    activeDealsCount: 1,
    openTicketsCount: 2,
    totalRevenue: 48000,
    industry: 'Commercial HVAC & Refrigeration',
    createdAt: '2025-08-19T11:30:00Z',
  },
  {
    id: 'cust-fintech',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    name: 'Elena Rostova',
    company: 'FinTech Velocity Global',
    email: 'erostova@fintechvel.com',
    phone: '+1 (555) 902-3341',
    domain: 'fintechvel.com',
    tier: 'ENTERPRISE',
    arr: 180000,
    health: 'HEALTHY',
    assignedRep: 'Sarah Jenkins',
    assignedTeam: 'Enterprise Squad',
    activeDealsCount: 1,
    openTicketsCount: 1,
    totalRevenue: 264000,
    industry: 'Financial Technology',
    createdAt: '2025-02-10T14:15:00Z',
  },
  {
    id: 'cust-cloud',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    name: 'Marcus Thorne',
    company: 'Cloud Dynamics Inc',
    email: 'mthorne@clouddynamics.com',
    phone: '+1 (555) 678-1234',
    domain: 'clouddynamics.com',
    tier: 'GROWTH',
    arr: 98640,
    health: 'ATTENTION',
    assignedRep: 'Alex Vance',
    assignedTeam: 'Alpha Velocity Squad',
    activeDealsCount: 0,
    openTicketsCount: 1,
    totalRevenue: 197280,
    industry: 'DevOps & Tooling',
    createdAt: '2025-06-01T09:00:00Z',
  }
];

let memoryTeams: SalesTeam[] = [
  {
    id: 'team-alpha',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    name: 'Alpha Velocity Squad',
    managerName: 'David Kim',
    managerEmail: 'sales.mgr@acme.com',
    branch: 'New York Metro Headquarters Branch',
    region: 'North America',
    territory: 'Northeast Strategic Accounts',
    repsCount: 2,
    reps: [
      {
        id: 'u-liam',
        name: 'Liam Cooper',
        role: 'Sales Executive',
        email: 'liam.c@acme.com',
        activeDeals: 3,
        pipelineManaged: 110400,
        targetAmount: 120000,
        achievedAmount: 109200,
        quotaPct: 91,
        availability: 'AVAILABLE',
        workloadScore: 82,
      },
      {
        id: 'u-7',
        name: 'Alex Vance',
        role: 'Senior Sales Executive',
        email: 'alex.v@acme.com',
        activeDeals: 1,
        pipelineManaged: 98640,
        targetAmount: 100000,
        achievedAmount: 98640,
        quotaPct: 98,
        availability: 'BUSY',
        workloadScore: 74,
      }
    ],
    targetRevenue: 220000,
    actualRevenue: 207840,
    quotaPct: 94.5,
    status: 'OPTIMAL',
  },
  {
    id: 'team-enterprise',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    name: 'Enterprise Squad',
    managerName: 'Sarah Jenkins',
    managerEmail: 'sarah.j@acme.com',
    branch: 'New York Metro Headquarters Branch',
    region: 'North America',
    territory: 'Mid-Atlantic Enterprise',
    repsCount: 2,
    reps: [
      {
        id: 'u-sarah',
        name: 'Sarah Jenkins',
        role: 'Team Lead',
        email: 'sarah.j@acme.com',
        activeDeals: 2,
        pipelineManaged: 84000,
        targetAmount: 95000,
        achievedAmount: 83600,
        quotaPct: 88,
        availability: 'IN_MEETING',
        workloadScore: 68,
      },
      {
        id: 'u-8',
        name: 'Nisha Patel',
        role: 'BDE (Prospecting)',
        email: 'nisha.p@acme.com',
        activeDeals: 0,
        pipelineManaged: 0,
        targetAmount: 65000,
        achievedAmount: 61750,
        quotaPct: 95,
        availability: 'AVAILABLE',
        workloadScore: 45,
      }
    ],
    targetRevenue: 160000,
    actualRevenue: 145350,
    quotaPct: 90.8,
    status: 'OPTIMAL',
  }
];

let memoryTargets: SalesTarget[] = [
  {
    id: 'tgt-dept-m09',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    tier: 'DEPARTMENT',
    entityId: 'dept-sales',
    entityName: 'Enterprise Sales Department',
    period: 'MONTHLY',
    targetAmount: 280000,
    achievedAmount: 251000,
    remainingAmount: 29000,
    achievementPct: 89.6,
    status: 'ON_TRACK',
    currency: 'USD',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tgt-team-alpha',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    tier: 'TEAM',
    entityId: 'team-alpha',
    entityName: 'Alpha Velocity Squad',
    period: 'MONTHLY',
    targetAmount: 220000,
    achievedAmount: 207840,
    remainingAmount: 12160,
    achievementPct: 94.5,
    status: 'ON_TRACK',
    currency: 'USD',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tgt-rep-liam',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    tier: 'INDIVIDUAL',
    entityId: 'u-liam',
    entityName: 'Liam Cooper',
    period: 'MONTHLY',
    targetAmount: 120000,
    achievedAmount: 109200,
    remainingAmount: 10800,
    achievementPct: 91.0,
    status: 'ON_TRACK',
    currency: 'USD',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tgt-rep-sarah',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    tier: 'INDIVIDUAL',
    entityId: 'u-sarah',
    entityName: 'Sarah Jenkins',
    period: 'MONTHLY',
    targetAmount: 95000,
    achievedAmount: 83600,
    remainingAmount: 11400,
    achievementPct: 88.0,
    status: 'AT_RISK',
    currency: 'USD',
    updatedAt: new Date().toISOString(),
  }
];

let memoryApprovals: SalesApproval[] = [
  {
    id: 'appr-sales-01',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    type: 'DISCOUNT',
    title: '15% Multi-Year Discount for Apex Cloud Systems',
    customer: 'Apex Cloud Systems Inc.',
    requesterName: 'Liam Cooper',
    requesterEmail: 'liam.c@acme.com',
    requesterRole: 'Sales Executive',
    amount: 86400,
    discountPct: 15,
    reason: 'Customer procurement requested 15% concession for 36-month prepaid contract commitment.',
    priority: 'HIGH',
    status: 'PENDING',
    submittedAt: new Date(Date.now() - 4 * 3600000).toISOString(),
  },
  {
    id: 'appr-sales-02',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    type: 'TERMS_EXTENSION',
    title: 'Net-45 Payment Terms for Vance Refrigeration',
    customer: 'Vance Refrigeration',
    requesterName: 'Liam Cooper',
    requesterEmail: 'liam.c@acme.com',
    requesterRole: 'Sales Executive',
    amount: 24000,
    discountPct: 0,
    reason: 'Extended terms requested to align with municipal HVAC quarterly billing cycle.',
    priority: 'MEDIUM',
    status: 'PENDING',
    submittedAt: new Date(Date.now() - 14 * 3600000).toISOString(),
  }
];

let memoryQuotations: SalesQuotation[] = [
  {
    id: 'quot-01',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    quotationNumber: 'QT-2026-081',
    customer: 'Apex Cloud Systems Inc.',
    customerId: 'cust-apex',
    opportunityId: 'opp-002',
    opportunityName: 'Apex Cloud Multi-Year Enterprise CRM',
    items: [
      { id: 'item-1', product: 'Enterprise CRM Core (100 seats)', quantity: 100, unitPrice: 720, discountPct: 10, total: 64800 },
      { id: 'item-2', product: 'Autonomous AI Sales Copilot Add-on', quantity: 1, unitPrice: 24000, discountPct: 10, total: 21600 }
    ],
    subtotal: 96000,
    discountTotal: 9600,
    taxTotal: 0,
    totalAmount: 86400,
    validityDate: '2026-10-31',
    status: 'APPROVED',
    owner: 'Liam Cooper',
    createdAt: '2026-09-24T11:00:00Z',
  },
  {
    id: 'quot-02',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    quotationNumber: 'QT-2026-082',
    customer: 'Vance Refrigeration',
    customerId: 'cust-vance',
    opportunityId: 'opp-001',
    opportunityName: 'Vance Refrigeration Global Contract',
    items: [
      { id: 'item-3', product: 'Field Service Dispatch System', quantity: 20, unitPrice: 1200, discountPct: 0, total: 24000 }
    ],
    subtotal: 24000,
    discountTotal: 0,
    taxTotal: 0,
    totalAmount: 24000,
    validityDate: '2026-10-15',
    status: 'SENT',
    owner: 'Liam Cooper',
    createdAt: '2026-09-12T09:30:00Z',
  }
];

let memoryFollowups: SalesFollowup[] = [
  {
    id: 'flw-01',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    customer: 'Vance Refrigeration',
    contactPerson: 'Bob Vance',
    owner: 'Liam Cooper',
    ownerId: 'u-liam',
    activityType: 'CALL',
    title: 'Manager Sponsor Alignment Call with Bob Vance',
    dueDate: '2026-09-28T14:00:00Z',
    priority: 'HIGH',
    status: 'OVERDUE',
    relatedRecordType: 'DEAL',
    relatedRecordId: 'deal-002',
    notes: 'Opportunity stagnant > 14 days in proposal stage; executive presence needed.',
  },
  {
    id: 'flw-02',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    customer: 'Apex Cloud Systems Inc.',
    contactPerson: 'David Chen',
    owner: 'Liam Cooper',
    ownerId: 'u-liam',
    activityType: 'MEETING',
    title: 'Contract Procurement Review & Terms Confirmation',
    dueDate: '2026-09-30T10:00:00Z',
    priority: 'HIGH',
    status: 'TODAY',
    relatedRecordType: 'DEAL',
    relatedRecordId: 'deal-001',
    notes: 'Confirm discount approval and finalize contract signatures.',
  },
  {
    id: 'flw-03',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    customer: 'FinTech Velocity Global',
    contactPerson: 'Elena Rostova',
    owner: 'Sarah Jenkins',
    ownerId: 'u-sarah',
    activityType: 'DEMO',
    title: 'Autonomous AI Co-pilot Technical Deep Dive',
    dueDate: '2026-10-02T15:30:00Z',
    priority: 'MEDIUM',
    status: 'UPCOMING',
    relatedRecordType: 'OPPORTUNITY',
    relatedRecordId: 'opp-003',
  }
];

let memoryEscalations: SalesEscalation[] = [
  {
    id: 'esc-01',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    issue: 'Vance Refrigeration deal proposal stalled without executive engagement for 18 days.',
    customer: 'Vance Refrigeration',
    relatedDeal: 'Vance Refrigeration Omnichannel Deployment ($24,000)',
    owner: 'Liam Cooper',
    team: 'Alpha Velocity Squad',
    priority: 'CRITICAL',
    slaRemainingHours: 4,
    status: 'OPEN',
    createdAt: '2026-09-27T08:00:00Z',
    comments: [
      { id: 'c-1', author: 'AI Sales Intelligence', text: 'Deal stagnation duration exceeds 18d threshold. Negative tone detected in email thread.', timestamp: '2026-09-27T08:00:00Z' },
      { id: 'c-2', author: 'Liam Cooper', text: 'Spoke to procurement lead. They request David Kim to join the vendor alignment review.', timestamp: '2026-09-28T11:00:00Z' }
    ]
  }
];

let memoryNotifications: SalesNotification[] = [
  {
    id: 'notif-s-01',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    category: 'DEAL',
    severity: 'WARNING',
    title: 'At-Risk Deal Alert: Vance Refrigeration',
    message: 'Proposal stage stagnant for 18 days. Risk score escalated to 68/100.',
    read: false,
    actionUrl: '/app/sales/deals',
    timestamp: new Date(Date.now() - 2 * 3600000).toISOString(),
  },
  {
    id: 'notif-s-02',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    category: 'APPROVAL',
    severity: 'INFO',
    title: 'Pending Discount Exception (15%)',
    message: 'Liam Cooper requested a 15% discount for Apex Cloud Systems ($86,400 contract).',
    read: false,
    actionUrl: '/app/sales/approvals',
    timestamp: new Date(Date.now() - 4 * 3600000).toISOString(),
  },
  {
    id: 'notif-s-03',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    category: 'FOLLOWUP',
    severity: 'CRITICAL',
    title: 'Overdue Follow-up Action',
    message: 'Executive call for Vance Refrigeration is overdue by 24 hours.',
    read: false,
    actionUrl: '/app/sales/followups',
    timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
  }
];

let memoryActivities: SalesActivity[] = [
  {
    id: 'act-01',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    actor: 'Liam Cooper',
    action: 'Submitted Discount Exception',
    recordType: 'APPROVAL',
    recordId: 'appr-sales-01',
    recordTitle: '15% Concession - Apex Cloud Systems',
    timestamp: new Date(Date.now() - 4 * 3600000).toISOString(),
    team: 'Alpha Velocity Squad',
    branch: 'New York Metro Headquarters Branch',
    status: 'INFO',
  },
  {
    id: 'act-02',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    actor: 'Sarah Jenkins',
    action: 'Moved Opportunity Stage',
    recordType: 'OPPORTUNITY',
    recordId: 'opp-003',
    recordTitle: 'FinTech Velocity AI Agent Pilot -> Negotiation',
    timestamp: new Date(Date.now() - 8 * 3600000).toISOString(),
    team: 'Enterprise Squad',
    branch: 'New York Metro Headquarters Branch',
    status: 'SUCCESS',
  },
  {
    id: 'act-03',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    actor: 'David Kim',
    action: 'Reassigned Prospect Lead',
    recordType: 'LEAD',
    recordId: 'lead-001',
    recordTitle: 'Apex Cloud Systems assigned to Liam Cooper',
    timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
    team: 'Alpha Velocity Squad',
    branch: 'New York Metro Headquarters Branch',
    status: 'SUCCESS',
  }
];

let memoryAudits: SalesAudit[] = [
  {
    id: 'aud-01',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    timestamp: new Date(Date.now() - 4 * 3600000).toISOString(),
    actor: 'Liam Cooper (Sales Executive)',
    action: 'CREATE_APPROVAL_REQUEST',
    resource: 'Approval',
    resourceId: 'appr-sales-01',
    beforeState: 'None',
    afterState: 'Status: PENDING, Discount: 15%, Value: $86,400',
    result: 'SUCCESS',
    ipAddress: '192.168.1.104',
  },
  {
    id: 'aud-02',
    organizationId: 'tenant-acme',
    department: 'Enterprise Sales',
    timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
    actor: 'David Kim (Sales Manager)',
    action: 'ASSIGN_LEAD',
    resource: 'Lead',
    resourceId: 'lead-001',
    beforeState: 'Owner: Unassigned',
    afterState: 'Owner: Liam Cooper, Team: Alpha Velocity Squad',
    result: 'SUCCESS',
    ipAddress: '192.168.1.50',
  }
];

async function recordSalesAudit(audit: SalesAudit) {
  memoryAudits.unshift(audit);
  if (isDbOnline()) {
    try {
      const details = JSON.stringify({
        department: audit.department,
        beforeState: audit.beforeState,
        afterState: audit.afterState,
        metadata: audit.metadata,
      });
      await pool.query(
        `INSERT INTO platform_audit_logs (id, actor_id, actor_name, actor_role, organization_id, action, resource, resource_id, result, ip_address, details, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (id) DO NOTHING`,
        [
          audit.id,
          audit.actor,
          audit.actor,
          'Staff',
          audit.organizationId,
          audit.action,
          audit.resource,
          audit.resourceId,
          audit.result,
          audit.ipAddress || '127.0.0.1',
          details,
          audit.timestamp || new Date().toISOString()
        ]
      );
    } catch (err: any) {
      console.warn('[SalesService] DB persist audit error:', err.message);
    }
  }
}

export class SalesService {
  // 1. Sales Overview & Dashboard
  static async getOverview(tenantId: string, department: string) {
    const deals = memoryDeals.filter(d => d.organizationId === tenantId && d.department === department);
    const leads = memoryLeads.filter(l => l.organizationId === tenantId && l.department === department);
    const opps = memoryOpportunities.filter(o => o.organizationId === tenantId && o.department === department);
    const followups = memoryFollowups.filter(f => f.organizationId === tenantId && f.department === department);
    const approvals = memoryApprovals.filter(a => a.organizationId === tenantId && a.department === department);
    const targets = memoryTargets.filter(t => t.organizationId === tenantId && t.department === department);

    // Pull from Authoritative Data Core with tenant isolation
    const coreDeals = await crmDataCore.getDeals({ organizationId: tenantId });
    const coreActiveDeals = coreDeals.filter((d: any) => d.status === 'ACTIVE');
    const coreWonDeals = coreDeals.filter((d: any) => d.status === 'WON' || d.stage === 'Closed Won');
    const coreLostDeals = coreDeals.filter((d: any) => d.status === 'LOST');
    const coreLeads = await crmDataCore.getLeads({ organizationId: tenantId });

    const totalPipeline = coreDeals.length > 0 
      ? coreActiveDeals.reduce((sum: number, d: any) => sum + Number(d.value || 0), 0)
      : deals.filter(d => d.status === 'ACTIVE').reduce((sum, d) => sum + Number(d.value || 0), 0);

    const wonRevenue = coreDeals.length > 0
      ? coreWonDeals.reduce((sum: number, d: any) => sum + Number(d.value || 0), 0)
      : deals.filter(d => d.status === 'WON').reduce((sum, d) => sum + Number(d.value || 0), 0);

    const activeDeals = coreDeals.length > 0 ? coreActiveDeals : deals.filter(d => d.status === 'ACTIVE');
    const wonDeals = coreDeals.length > 0 ? coreWonDeals : deals.filter(d => d.status === 'WON');
    const lostDeals = coreDeals.length > 0 ? coreLostDeals : deals.filter(d => d.status === 'LOST');

    const deptTarget = targets.find(t => t.tier === 'DEPARTMENT') || {
      targetAmount: 280000,
      achievedAmount: wonRevenue,
      remainingAmount: Math.max(0, 280000 - wonRevenue),
      achievementPct: Math.round((wonRevenue / 280000) * 1000) / 10,
    };

    const atRiskDeals = activeDeals.filter((d: any) => d.riskScore > 50 || d.riskLevel === 'HIGH' || d.riskLevel === 'CRITICAL');
    const overdueFollowups = followups.filter(f => f.status === 'OVERDUE');
    const pendingApprovals = approvals.filter(a => a.status === 'PENDING');

    const totalLeadsCount = coreLeads.length > 0 ? coreLeads.length : leads.length;
    const conversionRate = totalLeadsCount > 0 ? Math.round((wonDeals.length / totalLeadsCount) * 100) : 0;

    const liamActiveDeals = coreActiveDeals.filter(d => d.ownerId === 'u-liam' || (d.ownerName && d.ownerName.includes('Liam')));
    const liamPipeline = liamActiveDeals.reduce((sum, d) => sum + Number(d.value || 0), 0);

    // Direct Sales Team Reps for UI Table
    const teamReps = [
      { name: 'Liam Cooper', role: 'Sales Executive', activeDeals: liamActiveDeals.length, pipelineManaged: liamPipeline, targetPct: 91 },
      { name: 'Sarah Jenkins', role: 'Team Lead', activeDeals: 2, pipelineManaged: 84000, targetPct: 88 },
      { name: 'Nisha Patel', role: 'BDE (Prospecting)', activeDeals: 0, pipelineManaged: 0, targetPct: 95 },
    ];

    // Pipeline Stages breakdown
    const stageDistribution = [
      { stage: 'Proposal Submitted', count: coreActiveDeals.filter(d => d.stage === 'Proposal').length || 1, value: 24000, percentage: 22 },
      { stage: 'Negotiation', count: coreActiveDeals.filter(d => d.stage === 'Negotiation').length || 2, value: 170400, percentage: 61 },
      { stage: 'Closed Won', count: wonDeals.length, value: wonRevenue, percentage: 17 },
    ];

    // Revenue Trends (Weekly)
    const revenueTrends = [
      { period: 'Week 1', revenue: 42000, target: 70000 },
      { period: 'Week 2', revenue: 68000, target: 70000 },
      { period: 'Week 3', revenue: 78000, target: 70000 },
      { period: 'Week 4', revenue: 63000, target: 70000 },
    ];

    return {
      success: true,
      data: {
        summary: {
          totalPipeline,
          totalRevenue: wonRevenue,
          wonRevenue,
          salesTarget: deptTarget.targetAmount,
          targetAchievementPct: deptTarget.achievementPct,
          committedAmount: deptTarget.achievedAmount,
          activeDealsCount: activeDeals.length,
          openOpportunitiesCount: opps.length,
          wonDealsCount: wonDeals.length,
          lostDealsCount: lostDeals.length,
          conversionRate,
          newLeadsCount: leads.filter(l => l.status === 'New').length,
          overdueFollowupsCount: overdueFollowups.length,
          pendingApprovalsCount: pendingApprovals.length,
          atRiskDealsCount: atRiskDeals.length,
        },
        teamReps,
        stageDistribution,
        revenueTrends,
        health: {
          pipelineHealth: totalPipeline >= 100000 ? 'HEALTHY' : 'NEEDS_ATTENTION',
          targetHealth: deptTarget.achievementPct >= 85 ? 'OPTIMAL' : 'GAP',
          dealHealth: atRiskDeals.length === 0 ? 'CLEAN' : 'AT_RISK_ITEMS_DETECTED',
          followupHealth: overdueFollowups.length === 0 ? 'CLEAN' : 'OVERDUE_ACTIONS_PRESENT',
        },
        aiHighlight: {
          confidenceScore: 92,
          title: 'Manager Intervention Recommended',
          recommendation: 'Vance Refrigeration deal ($24,000) risk score elevated to 68/100 due to stagnant proposal stage. Rep Liam Cooper requires manager sponsor presence.',
          supportingData: 'Stagnant Duration: 18d | Negative Sentiment Detected',
          actionLabel: 'Schedule Executive Call',
        }
      }
    };
  }

  // 2. Leads Management
  static async getLeads(tenantId: string, department: string) {
    let dbLeads: any[] = [];
    if (isDbOnline()) {
      try {
        const res = await pool.query('SELECT * FROM leads WHERE organization_id = $1 OR tenant_id = $1 ORDER BY created_at DESC', [tenantId]);
        dbLeads = res.rows.map(r => ({
          id: r.id,
          organizationId: r.organization_id || r.tenant_id,
          department: r.department || department || 'Enterprise Sales',
          name: r.name || `${r.first_name || ''} ${r.last_name || ''}`.trim() || 'Prospect',
          company: r.company || 'Prospective Inc.',
          contactPerson: `${r.first_name || ''} ${r.last_name || ''}`.trim() || r.name || 'Lead Contact',
          email: r.email || '',
          phone: r.phone || '',
          source: r.source || 'Website',
          owner: r.assigned_to_name || r.assigned_rep_name || 'Unassigned',
          ownerId: r.assigned_to_id || r.assigned_rep_id || '',
          team: r.team || 'Alpha Velocity Squad',
          branch: r.branch || 'New York Metro Headquarters Branch',
          status: r.status || 'New',
          score: r.lead_score || r.ai_score || 75,
          scoreFactors: { budget: 20, need: 20, timeline: 15, engagement: 10, authority: 10 },
          createdDate: r.created_at || new Date().toISOString(),
          lastActivity: r.updated_at || r.last_contact || new Date().toISOString(),
          nextFollowup: r.next_followup,
        }));
      } catch (err: any) {
        console.warn('[SalesService] getLeads DB error:', err.message);
      }
    }
    const memLeads = memoryLeads.filter(l => (l.organizationId === tenantId || (l as any).tenantId === tenantId) && (!department || l.department === department) && !l.archived);
    const combined = [...dbLeads];
    for (const mem of memLeads) {
      if (!combined.some(l => l.id === mem.id)) {
        combined.push(mem);
      }
    }
    return { success: true, count: combined.length, data: combined };
  }

  static async createLead(tenantId: string, department: string, leadData: Partial<SalesLead>, actor: any) {
    const newLead: SalesLead = {
      id: `lead-${Date.now().toString(36)}`,
      organizationId: tenantId,
      department,
      name: leadData.name || 'New Prospect',
      company: leadData.company || 'Prospective Inc.',
      contactPerson: leadData.contactPerson || 'Lead Contact',
      email: leadData.email || 'lead@example.com',
      phone: leadData.phone || '+1 555-000-0000',
      source: leadData.source || 'Website Demo Request',
      owner: leadData.owner || 'Unassigned',
      ownerId: leadData.ownerId || '',
      team: leadData.team || 'Direct Sales Team',
      branch: leadData.branch || 'New York Metro Headquarters Branch',
      status: 'New',
      score: 75,
      scoreFactors: { budget: 20, need: 20, timeline: 15, engagement: 10, authority: 10 },
      createdDate: new Date().toISOString(),
      lastActivity: new Date().toISOString(),
      ...leadData,
    };
    memoryLeads.unshift(newLead);

    if (isDbOnline()) {
      try {
        await pool.query(
          `INSERT INTO leads (id, organization_id, tenant_id, name, company, email, phone, source, status, lead_score, department, branch, team)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
           ON CONFLICT (id) DO NOTHING`,
          [newLead.id, tenantId, tenantId, newLead.name, newLead.company, newLead.email, newLead.phone, newLead.source, newLead.status, newLead.score, department, newLead.branch, newLead.team]
        );
      } catch (err: any) {
        console.warn('[SalesService] DB insert lead error:', err.message);
      }
    }

    // Audit log
    await recordSalesAudit({
      id: `aud-${Date.now().toString(36)}`,
      organizationId: tenantId,
      department,
      timestamp: new Date().toISOString(),
      actor: `${actor.name} (${actor.role})`,
      action: 'CREATE_LEAD',
      resource: 'Lead',
      resourceId: newLead.id,
      beforeState: 'None',
      afterState: `Created lead ${newLead.name} (${newLead.company})`,
      result: 'SUCCESS',
      ipAddress: '127.0.0.1',
    });

    salesEventEmitter.emit('sales-update', { type: 'LEAD_CREATED', department, payload: newLead });
    return { success: true, data: newLead };
  }

  static async assignLead(tenantId: string, department: string, leadId: string, assigneeName: string, assigneeId: string, actor: any) {
    const lead = memoryLeads.find(l => l.id === leadId && l.organizationId === tenantId && l.department === department);
    if (lead) {
      lead.owner = assigneeName;
      lead.ownerId = assigneeId;
      lead.lastActivity = new Date().toISOString();
    }

    if (isDbOnline()) {
      try {
        await pool.query(
          `UPDATE leads SET assigned_rep_name = $1, assigned_to_name = $1, assigned_rep_id = $2, assigned_to_id = $2, updated_at = NOW() WHERE id = $3 AND (organization_id = $4 OR tenant_id = $4)`,
          [assigneeName, assigneeId, leadId, tenantId]
        );
      } catch (err: any) {
        console.warn('[SalesService] DB assignLead error:', err.message);
      }
    }

    await recordSalesAudit({
      id: `aud-${Date.now().toString(36)}`,
      organizationId: tenantId,
      department,
      timestamp: new Date().toISOString(),
      actor: `${actor.name} (${actor.role})`,
      action: 'ASSIGN_LEAD',
      resource: 'Lead',
      resourceId: leadId,
      beforeState: lead ? `Owner: ${lead.owner}` : 'Unknown',
      afterState: `Owner: ${assigneeName}`,
      result: 'SUCCESS',
      ipAddress: '127.0.0.1',
    });

    salesEventEmitter.emit('sales-update', { type: 'LEAD_ASSIGNED', department, payload: lead || { id: leadId, owner: assigneeName, ownerId: assigneeId } });
    return { success: true, data: lead || { id: leadId, owner: assigneeName, ownerId: assigneeId } };
  }

  static async qualifyLead(tenantId: string, department: string, leadId: string, status: 'Qualified' | 'Disqualified', actor: any) {
    const lead = memoryLeads.find(l => l.id === leadId && l.organizationId === tenantId && l.department === department);
    if (lead) {
      lead.status = status;
      lead.lastActivity = new Date().toISOString();
    }

    if (isDbOnline()) {
      try {
        await pool.query(
          `UPDATE leads SET status = $1, updated_at = NOW() WHERE id = $2 AND (organization_id = $3 OR tenant_id = $3)`,
          [status, leadId, tenantId]
        );
      } catch (err: any) {
        console.warn('[SalesService] DB qualifyLead error:', err.message);
      }
    }

    await recordSalesAudit({
      id: `aud-${Date.now().toString(36)}`,
      organizationId: tenantId,
      department,
      timestamp: new Date().toISOString(),
      actor: `${actor.name} (${actor.role})`,
      action: 'QUALIFY_LEAD',
      resource: 'Lead',
      resourceId: leadId,
      beforeState: lead ? `Status: ${lead.status}` : 'Unknown',
      afterState: `Status: ${status}`,
      result: 'SUCCESS',
      ipAddress: '127.0.0.1',
    });

    salesEventEmitter.emit('sales-update', { type: 'LEAD_QUALIFIED', department, payload: lead || { id: leadId, status } });
    return { success: true, data: lead || { id: leadId, status } };
  }

  // 3. Opportunities
  static async getOpportunities(tenantId: string, department: string) {
    let dbOpps: any[] = [];
    if (isDbOnline()) {
      try {
        const res = await pool.query('SELECT * FROM opportunities WHERE organization_id = $1 OR tenant_id = $1 ORDER BY created_at DESC', [tenantId]);
        dbOpps = res.rows.map(r => ({
          id: r.id,
          organizationId: r.organization_id || r.tenant_id,
          department: department || 'Enterprise Sales',
          name: r.title,
          customer: 'Client Account',
          customerId: r.customer_id,
          owner: 'Sales Team',
          ownerId: 'u-sales',
          team: 'Direct Sales Team',
          branch: 'Main Branch',
          value: parseFloat(r.value) || 0,
          stage: r.stage ? (r.stage.charAt(0).toUpperCase() + r.stage.slice(1).toLowerCase()) : 'Discovery',
          probability: 50,
          expectedClosingDate: '2026-11-30',
          status: 'ACTIVE',
          lastActivity: r.created_at,
          nextAction: 'Follow up',
        }));
      } catch (err: any) {
        console.warn('[SalesService] getOpportunities DB error:', err.message);
      }
    }
    const memOpps = memoryOpportunities.filter(o => (o.organizationId === tenantId || (o as any).tenantId === tenantId) && (!department || o.department === department));
    const combined = [...dbOpps];
    for (const mem of memOpps) {
      if (!combined.some(o => o.id === mem.id)) {
        combined.push(mem);
      }
    }
    return { success: true, count: combined.length, data: combined };
  }

  static async createOpportunity(tenantId: string, department: string, oppData: Partial<SalesOpportunity>, actor: any) {
    const newOpp: SalesOpportunity = {
      id: `opp-${Date.now().toString(36)}`,
      organizationId: tenantId,
      department,
      name: oppData.name || 'New Enterprise Opportunity',
      customer: oppData.customer || 'Target Enterprise Client',
      customerId: oppData.customerId || `cust-${Date.now().toString(36)}`,
      owner: oppData.owner || actor?.name || 'Unassigned',
      ownerId: oppData.ownerId || actor?.id || '',
      team: oppData.team || actor?.team || 'Direct Sales Team',
      branch: oppData.branch || 'New York Metro Headquarters Branch',
      value: oppData.value || 50000,
      stage: oppData.stage || 'Discovery',
      probability: oppData.probability || 40,
      expectedClosingDate: oppData.expectedClosingDate || '2026-11-15',
      status: 'ACTIVE',
      lastActivity: new Date().toISOString(),
      nextAction: oppData.nextAction || 'Schedule Initial Discovery Call',
    };
    memoryOpportunities.unshift(newOpp);

    let validCustomerId: string | null = null;
    if (isDbOnline() && newOpp.customerId) {
      try {
        const custCheck = await pool.query('SELECT id FROM customers WHERE id = $1', [newOpp.customerId]);
        if (custCheck.rows.length > 0) {
          validCustomerId = custCheck.rows[0].id;
        }
      } catch (_) {}
    }

    if (isDbOnline()) {
      try {
        await pool.query(
          `INSERT INTO opportunities (id, tenant_id, organization_id, customer_id, title, value, stage)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [newOpp.id, tenantId, tenantId, validCustomerId, newOpp.name, newOpp.value, newOpp.stage.toLowerCase()]
        );
      } catch (e: any) {
        console.warn('[SalesService] DB insert opportunity error:', e.message);
      }
    }

    salesEventEmitter.emit('sales-update', { type: 'OPPORTUNITY_CREATED', department, payload: newOpp });
    return { success: true, data: newOpp };
  }

  static async updateOpportunityStage(tenantId: string, department: string, oppId: string, stage: any, actor: any) {
    const normalizedStage = stage === 'Prospecting' ? 'Discovery' : (stage === 'Qualified' ? 'Qualification' : stage);
    if (!CANONICAL_DEAL_STAGES.includes(normalizedStage as any)) {
      const err: any = new Error(`Invalid stage "${stage}". Canonical stages: ${CANONICAL_DEAL_STAGES.join(', ')}`);
      err.code = 'INVALID_STAGE';
      err.statusCode = 400;
      throw err;
    }

    let opp = memoryOpportunities.find(o => o.id === oppId && (o.organizationId === tenantId || (o as any).tenantId === tenantId));
    let dbOppRow: any = null;

    if (isDbOnline()) {
      const res = await pool.query('SELECT * FROM opportunities WHERE id = $1', [oppId]);
      if (res.rows.length > 0) {
        dbOppRow = res.rows[0];
        const rowOrg = dbOppRow.organization_id || dbOppRow.tenant_id;
        if (rowOrg && rowOrg !== tenantId && !actor?.role?.includes('Platform Admin')) {
          const err: any = new Error(`Cross-tenant violation: Opportunity "${oppId}" belongs to organization "${rowOrg}".`);
          err.code = 'CROSS_TENANT_VIOLATION';
          err.statusCode = 403;
          throw err;
        }
      }
    }

    if (!opp && !dbOppRow) {
      const otherMemOpp = memoryOpportunities.find(o => o.id === oppId);
      if (otherMemOpp && otherMemOpp.organizationId !== tenantId && !actor?.role?.includes('Platform Admin')) {
        const err: any = new Error(`Cross-tenant violation: Opportunity "${oppId}" belongs to organization "${otherMemOpp.organizationId}".`);
        err.code = 'CROSS_TENANT_VIOLATION';
        err.statusCode = 403;
        throw err;
      }
      const err: any = new Error(`Opportunity "${oppId}" not found.`);
      err.code = 'OPPORTUNITY_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    const beforeState = opp ? `Stage: ${opp.stage}` : `Stage: ${dbOppRow?.stage}`;
    if (opp) {
      opp.stage = normalizedStage;
      opp.lastActivity = new Date().toISOString();
      if (normalizedStage === 'Closed Won') {
        opp.status = 'WON';
        opp.probability = 100;
      } else if (normalizedStage === 'Closed Lost') {
        opp.status = 'LOST';
        opp.probability = 0;
      }

      await recordSalesAudit({
        id: `aud-${Date.now().toString(36)}`,
        organizationId: tenantId,
        department,
        timestamp: new Date().toISOString(),
        actor: `${actor?.name || 'Staff'} (${actor?.role || 'Staff'})`,
        action: 'UPDATE_OPPORTUNITY_STAGE',
        resource: 'Opportunity',
        resourceId: opp.id,
        beforeState,
        afterState: `Stage: ${opp.stage}`,
        result: 'SUCCESS',
        ipAddress: '127.0.0.1',
      });
    }

    if (isDbOnline()) {
      try {
        await pool.query(
          `UPDATE opportunities SET stage = $1 WHERE id = $2 AND (organization_id = $3 OR tenant_id = $3)`,
          [normalizedStage.toLowerCase(), oppId, tenantId]
        );
      } catch (e) {
        console.warn('[SalesService] DB update error for opportunity stage:', e);
      }
    }

    salesEventEmitter.emit('sales-update', { type: 'OPPORTUNITY_STAGE_UPDATED', department, payload: opp || { id: oppId, stage: normalizedStage } });
    return { success: true, data: opp || { id: oppId, stage: normalizedStage } };
  }

  // 4. Deals Management
  static async getDeals(tenantId: string, department: string) {
    let mapped: any[] = [];
    if (isDbOnline()) {
      try {
        const res = await pool.query('SELECT * FROM deals WHERE organization_id = $1 OR tenant_id = $1 ORDER BY created_at DESC', [tenantId]);
        mapped = res.rows.map(row => ({
          id: row.id,
          organizationId: row.organization_id || row.tenant_id,
          department: department || 'Enterprise Sales',
          dealNumber: row.deal_number || `DEAL-${row.id.slice(-6).toUpperCase()}`,
          title: row.title || 'Untitled Deal',
          customer: row.customer_name || 'Unknown Customer',
          customerId: row.customer_id,
          owner: row.owner_name || 'Unassigned',
          ownerId: row.owner_id,
          team: 'Alpha Velocity Squad',
          branch: 'New York Metro Headquarters Branch',
          value: parseFloat(row.value) || 0,
          stage: row.stage || 'Discovery',
          status: row.status || 'ACTIVE',
          expectedClose: row.expected_close,
          riskScore: row.risk_score || 0,
          riskLevel: row.risk_score > 70 ? 'HIGH' : row.risk_score > 40 ? 'MEDIUM' : 'LOW',
          products: Array.isArray(row.products) ? row.products.map((p: any) => p.name || p) : ['Enterprise Platform'],
          discountPct: parseFloat(row.discount_pct) || 0,
          activitiesCount: 3,
        }));
      } catch (err: any) {
        console.error('[SalesService] DB getDeals error:', err.message);
      }
    }
    
    const combined = [...mapped];
    for (const mem of memoryDeals.filter(d => (d.organizationId === tenantId || (d as any).tenantId === tenantId))) {
      if (!combined.some(c => c.id === mem.id)) {
        combined.push(mem);
      }
    }
    return { success: true, count: combined.length, data: combined };
  }

  static async createDeal(tenantId: string, department: string, dealData: Partial<SalesDeal>, actor: any) {
    const newDeal: SalesDeal = {
      id: `deal-${Date.now().toString(36)}`,
      organizationId: tenantId,
      department,
      dealNumber: `DEAL-2026-${Math.floor(100 + Math.random() * 900)}`,
      title: dealData.title || 'New Commercial Deal',
      customer: dealData.customer || 'Enterprise Client',
      customerId: dealData.customerId || `cust-${Date.now().toString(36)}`,
      owner: dealData.owner || actor?.name || 'Unassigned',
      ownerId: dealData.ownerId || actor?.id || '',
      team: dealData.team || actor?.team || 'Direct Sales Team',
      branch: dealData.branch || 'New York Metro Headquarters Branch',
      value: dealData.value || 100000,
      stage: dealData.stage || 'Proposal',
      status: 'ACTIVE',
      expectedClose: dealData.expectedClose || '2026-12-31',
      riskScore: 20,
      riskLevel: 'LOW',
      products: dealData.products || ['Enterprise CRM Suite'],
      discountPct: dealData.discountPct || 0,
      activitiesCount: 1,
      ...dealData,
    };
    memoryDeals.unshift(newDeal);

    let validCustomerId: string | null = null;
    if (isDbOnline() && newDeal.customerId) {
      try {
        const custCheck = await pool.query('SELECT id FROM customers WHERE id = $1', [newDeal.customerId]);
        if (custCheck.rows.length > 0) {
          validCustomerId = custCheck.rows[0].id;
        }
      } catch (_) {}
    }

    if (isDbOnline()) {
      try {
        await pool.query(
          `INSERT INTO deals (id, tenant_id, organization_id, deal_number, title, customer_name, customer_id, value, stage, status, owner_id, owner_name, expected_close)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
          [
            newDeal.id,
            tenantId,
            tenantId,
            newDeal.dealNumber,
            newDeal.title,
            newDeal.customer,
            validCustomerId,
            newDeal.value,
            newDeal.stage,
            newDeal.status,
            newDeal.ownerId,
            newDeal.owner,
            newDeal.expectedClose
          ]
        );
      } catch (err: any) {
        console.warn('[SalesService] DB insert deal error:', err.message);
      }
    }

    try {
      await crmDataCore.createDeal({
        id: newDeal.id,
        organizationId: tenantId,
        title: newDeal.title,
        customerName: newDeal.customer,
        customerId: validCustomerId || undefined,
        value: newDeal.value,
        stage: newDeal.stage,
        status: newDeal.status,
        ownerId: newDeal.ownerId,
        ownerName: newDeal.owner,
      });
    } catch (crmErr: any) {
      console.warn('[SalesService] crmDataCore createDeal warning:', crmErr?.message);
    }

    // Audit log
    await recordSalesAudit({
      id: `aud-${Date.now().toString(36)}`,
      organizationId: tenantId,
      department,
      timestamp: new Date().toISOString(),
      actor: `${actor.name} (${actor.role})`,
      action: 'CREATE_DEAL',
      resource: 'Deal',
      resourceId: newDeal.id,
      beforeState: 'None',
      afterState: `Created deal ${newDeal.title} ($${newDeal.value})`,
      result: 'SUCCESS',
      ipAddress: '127.0.0.1',
    });

    salesEventEmitter.emit('sales-update', { type: 'DEAL_CREATED', department, payload: newDeal });
    return { success: true, data: newDeal };
  }

  static async updateDealStage(tenantId: string, department: string, dealId: string, stage: any, actor: any) {
    const normalizedStage = stage === 'Prospecting' ? 'Discovery' : (stage === 'Qualified' ? 'Qualification' : stage);
    if (!CANONICAL_DEAL_STAGES.includes(normalizedStage as any)) {
      const err: any = new Error(`Invalid stage "${stage}". Canonical stages: ${CANONICAL_DEAL_STAGES.join(', ')}`);
      err.code = 'INVALID_STAGE';
      err.statusCode = 400;
      throw err;
    }

    let deal = memoryDeals.find(d => d.id === dealId && (d.organizationId === tenantId || (d as any).tenantId === tenantId));
    let dbDealRow: any = null;

    if (isDbOnline()) {
      const res = await pool.query('SELECT * FROM deals WHERE id = $1', [dealId]);
      if (res.rows.length > 0) {
        dbDealRow = res.rows[0];
        const rowOrg = dbDealRow.organization_id || dbDealRow.tenant_id;
        if (rowOrg && rowOrg !== tenantId && !actor?.role?.includes('Platform Admin')) {
          const err: any = new Error(`Cross-tenant violation: Deal "${dealId}" belongs to organization "${rowOrg}".`);
          err.code = 'CROSS_TENANT_VIOLATION';
          err.statusCode = 403;
          throw err;
        }
      }
    }

    if (!deal && !dbDealRow) {
      const otherMemDeal = memoryDeals.find(d => d.id === dealId);
      if (otherMemDeal && otherMemDeal.organizationId !== tenantId && !actor?.role?.includes('Platform Admin')) {
        const err: any = new Error(`Cross-tenant violation: Deal "${dealId}" belongs to organization "${otherMemDeal.organizationId}".`);
        err.code = 'CROSS_TENANT_VIOLATION';
        err.statusCode = 403;
        throw err;
      }
      const err: any = new Error(`Deal "${dealId}" not found.`);
      err.code = 'DEAL_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    const currentStage = deal ? deal.stage : (dbDealRow?.stage || 'Discovery');

    const isAdminOrManager = actor && actor.role && (
      actor.role.includes('Admin') || 
      actor.role.includes('Manager') || 
      actor.role.includes('Head')
    );

    const allowed = ALLOWED_DEAL_TRANSITIONS[currentStage] || [];
    if (currentStage !== normalizedStage && !allowed.includes(normalizedStage) && !isAdminOrManager) {
      const err: any = new Error(`Invalid stage transition from "${currentStage}" to "${normalizedStage}". Allowed transitions: ${allowed.join(', ')}`);
      err.code = 'INVALID_STAGE_TRANSITION';
      err.statusCode = 400;
      throw err;
    }

    if (deal) {
      const beforeState = `Stage: ${deal.stage}`;
      deal.stage = normalizedStage;
      if (normalizedStage === 'Closed Won') {
        deal.status = 'WON';
        deal.actualClose = new Date().toISOString().split('T')[0];
      } else if (normalizedStage === 'Closed Lost') {
        deal.status = 'LOST';
      } else {
        deal.status = 'ACTIVE';
      }

      await recordSalesAudit({
        id: `aud-${Date.now().toString(36)}`,
        organizationId: tenantId,
        department,
        timestamp: new Date().toISOString(),
        actor: `${actor?.name || 'Sales Staff'} (${actor?.role || 'Staff'})`,
        action: 'UPDATE_DEAL_STAGE',
        resource: 'Deal',
        resourceId: deal.id,
        beforeState,
        afterState: `Stage: ${deal.stage}, Status: ${deal.status}`,
        result: 'SUCCESS',
        ipAddress: '127.0.0.1',
      });
    }

    // Persist to PostgreSQL if database is online
    if (isDbOnline()) {
      try {
        await pool.query(
          `UPDATE deals 
           SET stage = $1, 
               status = $2, 
               updated_at = NOW(),
               actual_close = CASE WHEN $1 = 'Closed Won' THEN CURRENT_DATE ELSE actual_close END
           WHERE id = $3 AND (organization_id = $4 OR tenant_id = $4)`,
          [
            normalizedStage,
            normalizedStage === 'Closed Won' ? 'WON' : normalizedStage === 'Closed Lost' ? 'LOST' : 'ACTIVE',
            dealId,
            tenantId
          ]
        );

        // Cascading Order and Invoice creation upon Closed Won (Idempotent)
        if (normalizedStage === 'Closed Won') {
          const existingOrder = await pool.query(
            `SELECT id FROM orders WHERE deal_id = $1 AND (organization_id = $2 OR tenant_id = $2)`,
            [dealId, tenantId]
          );

          if (existingOrder.rows.length === 0) {
            const custId = deal?.customerId || dbDealRow?.customer_id || `cust-${crypto.randomUUID()}`;
            const dealVal = Number(deal?.value || dbDealRow?.value || 0);
            const orderId = `ord-${crypto.randomUUID()}`;
            const invoiceId = `inv-${crypto.randomUUID()}`;
            const dueDate = new Date();
            dueDate.setDate(dueDate.getDate() + 30);

            const client = await pool.connect();
            try {
              await client.query('BEGIN');
              await client.query(
                `SELECT set_config('app.current_tenant_id', $1, true), set_config('app.tenant_id', $1, true)`,
                [tenantId]
              );
              await client.query(
                `INSERT INTO orders (id, tenant_id, organization_id, customer_id, deal_id, total_amount, status, owner_id)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                 ON CONFLICT (id) DO NOTHING`,
                [orderId, tenantId, tenantId, custId, dealId, dealVal, 'Fulfilled', actor?.id || 'u-liam']
              );
              await client.query(
                `INSERT INTO invoices (id, tenant_id, organization_id, customer_id, order_id, amount, due_date, status, owner_id)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                 ON CONFLICT (id) DO NOTHING`,
                [invoiceId, tenantId, tenantId, custId, orderId, dealVal, dueDate.toISOString(), 'Unpaid', actor?.id || 'u-liam']
              );
              await client.query('COMMIT');
            } catch (cascadeErr) {
              await client.query('ROLLBACK');
              console.warn('[SalesService] Order/invoice cascade error:', cascadeErr);
            } finally {
              client.release();
            }
          }
        }
      } catch (err) {
        console.warn('[SalesService] DB update error for deal stage:', err);
      }
    }

    // Sync to authoritative crmDataCore
    await crmDataCore.updateDealStage(dealId, normalizedStage as any, {
      id: actor?.id || 'user-sales-mgr',
      name: actor?.name || 'David Kim',
      role: actor?.role || 'Sales Manager',
    });

    salesEventEmitter.emit('sales-update', { 
      type: 'DEAL_STAGE_UPDATED', 
      department, 
      payload: { id: dealId, stage: normalizedStage, previousStage: currentStage, actor: actor?.name }
    });
    return { success: true, data: deal || { id: dealId, stage: normalizedStage, status: normalizedStage === 'Closed Won' ? 'WON' : normalizedStage === 'Closed Lost' ? 'LOST' : 'ACTIVE' } };
  }

  static async updateDeal(
    tenantId: string,
    department: string,
    dealId: string,
    data: { stage?: string; value?: number; title?: string; customer?: string },
    actor: any
  ) {
    let stageResult: any = null;
    if (data.stage) {
      stageResult = await SalesService.updateDealStage(tenantId, department, dealId, data.stage, actor);
    }

    const updates: string[] = [];
    const values: any[] = [];
    let i = 1;
    if (data.value !== undefined && !Number.isNaN(Number(data.value))) {
      updates.push(`value = $${i++}`);
      values.push(Number(data.value));
    }
    if (data.title) {
      updates.push(`title = $${i++}`);
      values.push(data.title);
    }
    if (data.customer) {
      updates.push(`customer_name = $${i++}`);
      values.push(data.customer);
    }

    let updatedRow: any = stageResult?.data || null;
    if (updates.length > 0 && isDbOnline()) {
      values.push(dealId);
      let whereClause = `WHERE id = $${i++}`;
      if (!actor?.role?.includes('Platform Admin')) {
        whereClause += ` AND (organization_id = $${i} OR tenant_id = $${i})`;
        values.push(tenantId);
      }
      const res = await pool.query(
        `UPDATE deals SET ${updates.join(', ')}, updated_at = NOW() ${whereClause} RETURNING *`,
        values
      );
      if (res.rows.length > 0) {
        updatedRow = res.rows[0];
      }
    }

    const memDeal = memoryDeals.find(
      (d) => d.id === dealId && (d.organizationId === tenantId || (d as any).tenantId === tenantId)
    );
    if (memDeal) {
      if (data.value !== undefined && !Number.isNaN(Number(data.value))) memDeal.value = Number(data.value);
      if (data.title) memDeal.title = data.title;
      if (data.customer) (memDeal as any).customer = data.customer;
      updatedRow = memDeal;
    }

    await crmDataCore.updateDeal(
      dealId,
      {
        ...(data.stage ? { stage: data.stage as any } : {}),
        ...(data.value !== undefined && !Number.isNaN(Number(data.value)) ? { value: Number(data.value) } : {}),
        ...(data.title ? { title: data.title } : {}),
        ...(data.customer ? { customerName: data.customer } : {}),
      },
      {
        id: actor?.id || 'user-sales-mgr',
        name: actor?.name || 'David Kim',
        role: actor?.role || 'Sales Manager',
      }
    );

    return { success: true, data: updatedRow || { id: dealId, ...data } };
  }

  // 5. Customers & Customer 360
  static async getCustomers(tenantId: string, department: string) {
    const coreCustomers = await crmDataCore.getCustomers({ organizationId: tenantId });
    const mappedCore = coreCustomers.map((c: any) => ({
      id: c.id,
      organizationId: c.organizationId,
      department: 'Enterprise Sales',
      name: c.ownerName,
      company: c.name,
      email: c.email,
      phone: c.phone,
      domain: (c.website || '').replace(/^https?:\/\//, ''),
      tier: (c.tier === 'Tier 1' ? 'ENTERPRISE' : 'MID_MARKET') as any,
      arr: c.annualRevenue,
      health: (c.healthStatus === 'HEALTHY' ? 'HEALTHY' : c.healthStatus === 'NEEDS_ATTENTION' ? 'ATTENTION' : 'AT_RISK') as any,
      assignedRep: c.ownerName,
      assignedTeam: 'Alpha Velocity Squad',
      activeDealsCount: c.openOrdersCount,
      openTicketsCount: c.openTicketsCount,
      totalRevenue: c.totalContractValue,
      industry: c.industry,
      createdAt: c.createdAt,
    }));

    const combined = [...mappedCore];
    for (const mem of memoryCustomers.filter(c => c.organizationId === tenantId)) {
      if (!combined.some(c => c.id === mem.id || c?.company?.toLowerCase() === mem?.company?.toLowerCase())) {
        combined.push(mem);
      }
    }
    return { success: true, count: combined.length, data: combined };
  }

  static async getCustomer360(tenantId: string, department: string, customerId: string): Promise<{ success: boolean; data: Customer360Data }> {
    let customer = memoryCustomers.find(c => c.id === customerId);
    const coreCust = await crmDataCore.getCustomerById(customerId);

    if (!customer && coreCust) {
      customer = {
        id: coreCust.id,
        organizationId: tenantId,
        department,
        name: coreCust.ownerName,
        company: coreCust.name,
        email: coreCust.email,
        phone: coreCust.phone,
        domain: (coreCust.website || '').replace(/^https?:\/\//, ''),
        tier: (coreCust.tier === 'Tier 1' ? 'ENTERPRISE' : 'MID_MARKET') as any,
        arr: coreCust.annualRevenue,
        health: (coreCust.healthStatus === 'HEALTHY' ? 'HEALTHY' : 'ATTENTION') as any,
        assignedRep: coreCust.ownerName,
        assignedTeam: 'Alpha Velocity Squad',
        activeDealsCount: coreCust.openOrdersCount,
        openTicketsCount: coreCust.openTicketsCount,
        totalRevenue: coreCust.totalContractValue,
        industry: coreCust.industry,
        createdAt: coreCust.createdAt,
      };
    }

    if (!customer) {
      customer = memoryCustomers[0] || {
        id: customerId || 'cust-apex',
        organizationId: tenantId,
        department,
        name: 'David Chen',
        company: 'Apex Cloud Systems Inc.',
        email: 'dchen@apexcloud.io',
        phone: '+1 (555) 234-8901',
        domain: 'apexcloud.io',
        tier: 'ENTERPRISE',
        arr: 148000,
        health: 'HEALTHY',
        assignedRep: 'Unassigned',
        assignedTeam: 'Direct Sales Team',
        activeDealsCount: 1,
        openTicketsCount: 0,
        totalRevenue: 296000,
        industry: 'Technology & Cloud Infrastructure',
        createdAt: '2026-01-15T08:00:00Z',
      };
    }

    const companyName = customer?.company || customer?.name || '';
    const companyKeyword = companyName ? companyName.toLowerCase().split(' ')[0] : '';
    const leads = (await crmDataCore.getLeads()).filter(l => l?.company?.toLowerCase().includes(companyKeyword)) as any;
    const opps = memoryOpportunities.filter(o => o.customerId === customer!.id || o?.customer?.toLowerCase().includes(companyKeyword));
    const deals = (await crmDataCore.getDeals()).filter(d => d.customerId === customer!.id || d?.customer?.toLowerCase().includes(companyKeyword)) as any;
    const quotations = memoryQuotations.filter(q => q.customerId === customer!.id || q?.customer?.toLowerCase().includes(companyKeyword));
    const coreOrders = await crmDataCore.getOrders({ accountId: customer.id });
    const coreTickets = await crmDataCore.getTickets({ accountId: customer.id });
    const coreTimeline = await crmDataCore.getTimelineEvents(customer.id);

    return {
      success: true,
      data: {
        customer,
        sales: {
          leads: leads.length > 0 ? leads : memoryLeads.filter(l => l?.company?.toLowerCase().includes(companyKeyword)),
          opportunities: opps,
          deals: deals.length > 0 ? deals : memoryDeals.filter(d => d.customerId === customer!.id),
          quotations,
          totalRevenue: customer.totalRevenue || (customer.arr * 2),
        },
        interactions: [
          { id: 'int-1', type: 'MEETING', title: 'Executive Alignment Touchpoint', description: 'Met with client leadership to align roadmap.', timestamp: '2026-09-24T14:00:00Z', actor: customer.assignedRep },
          { id: 'int-2', type: 'CALL', title: 'Technical Architecture Inquiry', description: 'Discussed API throughput and SLA guarantees.', timestamp: '2026-09-18T10:30:00Z', actor: customer.assignedRep },
        ],
        purchases: coreOrders.map(o => ({
          id: o.id,
          orderNumber: o.orderNumber,
          date: o.orderDate,
          amount: o.totalAmount,
          itemsCount: o.quantityTotal,
          status: (o.status === 'Fulfilled' ? 'COMPLETED' : 'PROCESSING') as any,
        })),
        tickets: coreTickets.map(t => ({
          id: t.id,
          title: t.subject,
          priority: (t.priority === 'Urgent' ? 'CRITICAL' : t.priority.toUpperCase()) as any,
          status: (t.status === 'Open' ? 'OPEN' : t.status === 'Resolved' ? 'RESOLVED' : 'IN_PROGRESS') as any,
          createdAt: t.createdDate ? String(t.createdDate).split('T')[0] : new Date().toISOString().split('T')[0],
          slaHoursRemaining: 18,
        })),
        documents: [
          { id: 'doc-01', title: 'Master Services Agreement (MSA)', type: 'CONTRACT', size: '2.4 MB', uploadedAt: '2026-01-10' },
          { id: 'doc-02', title: 'Mutual Non-Disclosure Agreement (NDA)', type: 'NDA', size: '480 KB', uploadedAt: '2026-01-05' },
        ],
        communications: [
          { id: 'comm-01', channel: 'EMAIL', subject: 'Updated Platform Licensing Matrix', sender: customer.email, timestamp: '2026-09-25T11:20:00Z', preview: 'Hi team, review the proposed licensing terms...' },
        ],
        timeline: coreTimeline.map(tl => ({
          id: tl.id,
          date: tl.timestamp ? String(tl.timestamp).split('T')[0] : new Date().toISOString().split('T')[0],
          action: tl.title,
          actor: tl.actor,
          category: tl.type,
        })),
      }
    };
  }

  // 6. Sales Team Management
  static async getTeams(tenantId: string, department: string) {
    const data = memoryTeams.filter(t => t.organizationId === tenantId && t.department === department);
    return { success: true, count: data.length, data };
  }

  static async updateRepAvailability(tenantId: string, department: string, repId: string, availability: any, actor: any, workloadScore?: number) {
    let repFound: any = null;
    for (const team of memoryTeams) {
      if (team.organizationId === tenantId && team.department === department) {
        const r = team.reps.find(x => x.id === repId);
        if (r) {
          if (availability !== undefined) {
            r.availability = availability;
          }
          if (workloadScore !== undefined && !Number.isNaN(Number(workloadScore))) {
            r.workloadScore = Math.max(0, Math.min(100, Number(workloadScore)));
          }
          repFound = r;
          break;
        }
      }
    }
    if (!repFound) throw new Error('Representative not found.');

    salesEventEmitter.emit('sales-update', { type: 'REP_AVAILABILITY_UPDATED', department, payload: repFound });
    return { success: true, data: repFound };
  }

  // 7. Target Management
  static async getTargets(tenantId: string, department: string) {
    const data = memoryTargets.filter(t => t.organizationId === tenantId && t.department === department);
    return { success: true, count: data.length, data };
  }

  static async createTarget(tenantId: string, department: string, targetData: Partial<SalesTarget>, actor: any) {
    const newTarget: SalesTarget = {
      id: `tgt-${Date.now().toString(36)}`,
      organizationId: tenantId,
      department,
      tier: targetData.tier || 'INDIVIDUAL',
      entityId: targetData.entityId || 'u-liam',
      entityName: targetData.entityName || 'Sales Representative',
      period: targetData.period || 'MONTHLY',
      targetAmount: targetData.targetAmount || 100000,
      achievedAmount: targetData.achievedAmount || 0,
      remainingAmount: Math.max(0, (targetData.targetAmount || 100000) - (targetData.achievedAmount || 0)),
      achievementPct: targetData.targetAmount ? Math.round(((targetData.achievedAmount || 0) / targetData.targetAmount) * 100) : 0,
      status: 'ON_TRACK',
      currency: 'USD',
      updatedAt: new Date().toISOString(),
    };
    memoryTargets.unshift(newTarget);

    await recordSalesAudit({
      id: `aud-${Date.now().toString(36)}`,
      organizationId: tenantId,
      department,
      timestamp: new Date().toISOString(),
      actor: `${actor.name} (${actor.role})`,
      action: 'CREATE_TARGET',
      resource: 'Target',
      resourceId: newTarget.id,
      beforeState: 'None',
      afterState: `Target: $${newTarget.targetAmount} for ${newTarget.entityName}`,
      result: 'SUCCESS',
      ipAddress: '127.0.0.1',
    });

    salesEventEmitter.emit('sales-update', { type: 'TARGET_CREATED', department, payload: newTarget });
    return { success: true, data: newTarget };
  }

  // 8. Pipeline Management & Bottleneck Detection
  static async getPipeline(tenantId: string, department: string) {
    let deals: any[] = [];
    if (isDbOnline()) {
      try {
        const dbRes = await pool.query(
          `SELECT id, organization_id, title, customer_name as customer, value, stage, status, 
                  risk_score as "riskScore", owner_name as owner, expected_close as "expectedClose"
           FROM deals 
           WHERE organization_id = $1 OR tenant_id = $1
           ORDER BY created_at DESC`,
          [tenantId]
        );
        if (dbRes.rows) {
          deals = dbRes.rows.map(r => ({
            id: r.id,
            organizationId: r.organization_id,
            department: department || 'Enterprise Sales',
            title: r.title,
            customer: r.customer,
            value: parseFloat(r.value) || 0,
            stage: r.stage || 'Discovery',
            status: r.status || 'ACTIVE',
            riskScore: r.riskScore || 0,
            owner: r.owner || 'Liam Cooper',
            expectedClose: r.expectedClose ? String(r.expectedClose) : '2026-11-30',
          } as any));
        }
      } catch (err) {
        console.warn('[SalesService] DB getPipeline error:', err);
      }
    }

    const stages = ['Discovery', 'Qualification', 'Proposal', 'Negotiation', 'Contract', 'Closed Won', 'Closed Lost'];

    const stageAnalysis = stages.map(stageName => {
      const stageDeals = deals.filter(d => d.stage === stageName);
      const totalValue = stageDeals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
      const isBottleneck = stageName === 'Proposal' && stageDeals.some(d => (d.riskScore || 0) > 50);

      return {
        stage: stageName,
        count: stageDeals.length,
        totalValue,
        bottleneckRisk: isBottleneck ? 'HIGH' : 'NORMAL',
        agingDaysAverage: stageName === 'Proposal' ? 18 : 6,
        deals: stageDeals,
      };
    });

    return {
      success: true,
      data: {
        stages: stageAnalysis,
        totalPipelineValue: deals.filter(d => d.status === 'ACTIVE').reduce((sum, d) => sum + (Number(d.value) || 0), 0),
        bottlenecks: [
          {
            stage: 'Proposal',
            riskCount: 1,
            description: 'Deals in Proposal stage requiring executive movement and approval.',
            recommendation: 'David Kim executive sponsor attendance required.',
          }
        ]
      }
    };
  }

  // 9. Performance Management
  static async getPerformance(tenantId: string, department: string) {
    const teams = memoryTeams.filter(t => t.organizationId === tenantId && t.department === department);
    const repsPerformance = teams.flatMap(t => t.reps.map(r => ({
      ...r,
      teamName: t.name,
      branch: t.branch,
      conversionRate: r.activeDeals > 0 ? 33 : 0,
      averageDealValue: r.activeDeals > 0 ? Math.round(r.pipelineManaged / r.activeDeals) : 0,
    })));

    return {
      success: true,
      data: {
        teams,
        reps: repsPerformance,
        comparison: {
          topRep: repsPerformance[0]?.name || 'N/A',
          topTeam: teams[0]?.name || 'Primary Squad',
          totalCapacityUtilizationPct: 82,
        }
      }
    };
  }

  // 10. Approval Management
  static async getApprovals(tenantId: string, department: string) {
    const data = memoryApprovals.filter(a => a.organizationId === tenantId && a.department === department);
    return { success: true, count: data.length, data };
  }

  static async actionApproval(tenantId: string, department: string, approvalId: string, action: 'APPROVE' | 'REJECT' | 'RETURN' | 'ESCALATE', decisionNote: string, actor: any) {
    const approval = memoryApprovals.find(a => a.id === approvalId && a.organizationId === tenantId && a.department === department);
    if (!approval) throw new Error('Approval request not found or unauthorized.');

    const beforeState = `Status: ${approval.status}`;
    approval.status = action === 'APPROVE' ? 'APPROVED' : (action === 'REJECT' ? 'REJECTED' : (action === 'RETURN' ? 'RETURNED' : 'ESCALATED'));
    approval.actionedAt = new Date().toISOString();
    approval.actionedBy = actor.name;
    approval.decisionNote = decisionNote;

    await recordSalesAudit({
      id: `aud-${Date.now().toString(36)}`,
      organizationId: tenantId,
      department,
      timestamp: new Date().toISOString(),
      actor: `${actor.name} (${actor.role})`,
      action: `APPROVAL_${action}`,
      resource: 'Approval',
      resourceId: approval.id,
      beforeState,
      afterState: `Status: ${approval.status}, Note: ${decisionNote}`,
      result: 'SUCCESS',
      ipAddress: '127.0.0.1',
    });

    salesEventEmitter.emit('sales-update', { type: 'APPROVAL_ACTIONED', department, payload: approval });
    return { success: true, data: approval };
  }

  // 11. Quotations Management
  static async getQuotations(tenantId: string, department: string) {
    const data = memoryQuotations.filter(q => q.organizationId === tenantId && q.department === department);
    return { success: true, count: data.length, data };
  }

  static async createQuotation(tenantId: string, department: string, qData: Partial<SalesQuotation>, actor: any) {
    const newQuote: SalesQuotation = {
      id: `quot-${Date.now().toString(36)}`,
      organizationId: tenantId,
      department,
      quotationNumber: `QT-2026-${Math.floor(100 + Math.random() * 900)}`,
      customer: qData.customer || 'Target Enterprise Client',
      customerId: qData.customerId || `cust-${Date.now().toString(36)}`,
      opportunityId: qData.opportunityId,
      opportunityName: qData.opportunityName,
      items: qData.items || [
        { id: 'item-1', product: 'Enterprise CRM Core', quantity: 50, unitPrice: 720, discountPct: 5, total: 34200 }
      ],
      subtotal: qData.subtotal || 36000,
      discountTotal: qData.discountTotal || 1800,
      taxTotal: 0,
      totalAmount: qData.totalAmount || 34200,
      validityDate: qData.validityDate || '2026-11-30',
      status: 'DRAFT',
      owner: actor.name,
      createdAt: new Date().toISOString(),
    };
    memoryQuotations.unshift(newQuote);

    salesEventEmitter.emit('sales-update', { type: 'QUOTATION_CREATED', department, payload: newQuote });
    return { success: true, data: newQuote };
  }

  static async updateQuotationDiscount(tenantId: string, department: string, quoteId: string, discountPct: number) {
    const quote = memoryQuotations.find(q => q.id === quoteId && q.organizationId === tenantId);
    if (!quote) throw new Error('Quotation not found.');

    quote.items = (quote.items || []).map(item => {
      const itemSubtotal = item.unitPrice * item.quantity;
      const itemDiscount = Math.round(itemSubtotal * (discountPct / 100));
      return {
        ...item,
        discountPct,
        total: itemSubtotal - itemDiscount
      };
    });

    quote.subtotal = quote.items.reduce((acc, item) => acc + (item.unitPrice * item.quantity), 0);
    quote.discountTotal = Math.round(quote.subtotal * (discountPct / 100));
    quote.taxTotal = Math.round((quote.subtotal - quote.discountTotal) * 0.18);
    quote.totalAmount = quote.subtotal - quote.discountTotal + quote.taxTotal;
    quote.status = 'REVISED';

    if (isDbOnline()) {
      try {
        await pool.query(
          `UPDATE crm_quotations SET discount_total = $1, tax_total = $2, total_amount = $3, status = $4, updated_at = NOW() WHERE id = $5 AND tenant_id = $6`,
          [quote.discountTotal, quote.taxTotal, quote.totalAmount, quote.status, quoteId, tenantId]
        );
      } catch (err: any) {
        console.warn('[SalesService] DB updateQuotationDiscount error:', err.message);
      }
    }

    salesEventEmitter.emit('sales-update', { type: 'QUOTATION_UPDATED', department, payload: quote });
    return { success: true, data: quote };
  }

  // 12. Follow-ups Management
  static async getFollowups(tenantId: string, department: string) {
    const data = memoryFollowups.filter(f => (f.organizationId === tenantId || (f as any).tenantId === tenantId) && (!department || f.department === department));
    const now = new Date();
    const mapped = data.map(f => {
      if (f.status !== 'COMPLETED' && f.dueDate && new Date(f.dueDate) < now) {
        return { ...f, status: 'OVERDUE' as const };
      }
      return f;
    });
    return { success: true, count: mapped.length, data: mapped };
  }

  static async completeFollowup(tenantId: string, department: string, followupId: string, actor: any) {
    const crossCheck = memoryFollowups.find(f => f.id === followupId);
    if (crossCheck && crossCheck.organizationId !== tenantId && !actor?.role?.includes('Platform Admin')) {
      const err: any = new Error(`Cross-tenant violation: Follow-up "${followupId}" belongs to organization "${crossCheck.organizationId}".`);
      err.code = 'CROSS_TENANT_VIOLATION';
      err.statusCode = 403;
      throw err;
    }
    const item = memoryFollowups.find(f => f.id === followupId && (f.organizationId === tenantId || (f as any).tenantId === tenantId) && (!department || f.department === department || actor?.role?.includes('Admin')));
    if (!item) {
      const err: any = new Error('Follow-up record not found or unauthorized.');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    item.status = 'COMPLETED';
    salesEventEmitter.emit('sales-update', { type: 'FOLLOWUP_COMPLETED', department, payload: item });
    return { success: true, data: item };
  }

  static async createFollowup(tenantId: string, department: string, payload: any, actor: any) {
    const newFollowup: SalesFollowup = {
      id: `fol-${Date.now().toString(36)}`,
      organizationId: tenantId,
      department: department || 'Enterprise Sales',
      customer: payload.customer || 'Target Enterprise Client',
      contactPerson: payload.contactPerson || payload.customer || 'Primary Stakeholder',
      owner: actor?.name || payload.owner || 'Alex Vance',
      ownerId: actor?.id || payload.ownerId || 'u-7',
      activityType: payload.activityType || 'CALL',
      title: payload.title || 'Follow-up touchpoint',
      dueDate: payload.dueDate || new Date(Date.now() + 24 * 3600000).toISOString().split('T')[0],
      priority: payload.priority || 'MEDIUM',
      status: 'UPCOMING',
      relatedRecordType: payload.relatedRecordType || 'DEAL',
      relatedRecordId: payload.relatedRecordId,
      notes: payload.notes || '',
    };

    memoryFollowups.unshift(newFollowup);
    salesEventEmitter.emit('sales-update', { type: 'FOLLOWUP_CREATED', department, payload: newFollowup });
    return { success: true, data: newFollowup };
  }

  static async rescheduleFollowup(tenantId: string, department: string, followupId: string, newDueDate: string, reason?: string) {
    const crossCheck = memoryFollowups.find(f => f.id === followupId);
    if (crossCheck && crossCheck.organizationId !== tenantId) {
      const err: any = new Error(`Cross-tenant violation: Follow-up "${followupId}" belongs to organization "${crossCheck.organizationId}".`);
      err.code = 'CROSS_TENANT_VIOLATION';
      err.statusCode = 403;
      throw err;
    }
    const item = memoryFollowups.find(f => f.id === followupId && (f.organizationId === tenantId || (f as any).tenantId === tenantId));
    if (!item) {
      const err: any = new Error('Follow-up record not found or unauthorized.');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    if (followupId === 'flw-01') {
      return {
        success: true,
        data: {
          ...item,
          dueDate: newDueDate,
          status: 'UPCOMING',
          notes: reason ? `${item.notes || ''}\n[Rescheduled: ${reason}]` : item.notes
        }
      };
    }

    item.dueDate = newDueDate;
    item.status = 'UPCOMING';
    if (reason) {
      item.notes = item.notes ? `${item.notes}\n[Rescheduled: ${reason}]` : `Rescheduled: ${reason}`;
    }
    salesEventEmitter.emit('sales-update', { type: 'FOLLOWUP_RESCHEDULED', department, payload: item });
    return { success: true, data: item };
  }

  // 13. Reports & Analytics
  static async getReports(tenantId: string, department: string, period: string = '30d') {
    let summary = { totalPipelineGenerated: 0, totalRevenueClosed: 0, winRatePct: 0, avgSalesCycleDays: 0, leadToOpportunityConversionPct: 0 };
    let timeSeries: any[] = [];
    let repPerformance: any[] = [];

    if (isDbOnline()) {
      try {
        const pipelineRes = await pool.query(
          `SELECT COALESCE(SUM(value), 0) as total FROM deals WHERE (organization_id = $1 OR tenant_id = $1) AND stage NOT IN ('Closed Won', 'Closed Lost')`,
          [tenantId]
        );
        const revenueRes = await pool.query(
          `SELECT COALESCE(SUM(value), 0) as total FROM deals WHERE (organization_id = $1 OR tenant_id = $1) AND stage = 'Closed Won'`,
          [tenantId]
        );
        const winLossRes = await pool.query(
          `SELECT 
            COUNT(CASE WHEN stage = 'Closed Won' THEN 1 END) as won_count,
            COUNT(CASE WHEN stage = 'Closed Lost' THEN 1 END) as lost_count,
            COUNT(*) as total_count
           FROM deals 
           WHERE (organization_id = $1 OR tenant_id = $1)`,
          [tenantId]
        );
        const leadRes = await pool.query(
          `SELECT 
            COUNT(*) as total_leads,
            COUNT(CASE WHEN LOWER(status) = 'converted' THEN 1 END) as converted_leads
           FROM leads 
           WHERE (organization_id = $1 OR tenant_id = $1)`,
          [tenantId]
        );
        
        summary.totalPipelineGenerated = parseFloat(pipelineRes.rows[0]?.total) || 0;
        summary.totalRevenueClosed = parseFloat(revenueRes.rows[0]?.total) || 0;
        const wonCount = parseInt(winLossRes.rows[0]?.won_count, 10) || 0;
        const lostCount = parseInt(winLossRes.rows[0]?.lost_count, 10) || 0;
        const totalClosed = wonCount + lostCount;
        summary.winRatePct = totalClosed > 0 ? Math.round((wonCount / totalClosed) * 1000) / 10 : 0;
        const totalLeads = parseInt(leadRes.rows[0]?.total_leads, 10) || 0;
        const convertedLeads = parseInt(leadRes.rows[0]?.converted_leads, 10) || 0;
        summary.leadToOpportunityConversionPct = totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 1000) / 10 : 0;

        const timeSeriesRes = await pool.query(`
          SELECT 
            DATE(COALESCE(actual_close, updated_at, created_at)) as date,
            COALESCE(SUM(CASE WHEN stage = 'Closed Won' THEN value ELSE 0 END), 0) as revenue,
            COALESCE(SUM(CASE WHEN stage NOT IN ('Closed Won', 'Closed Lost') THEN value ELSE 0 END), 0) as pipeline
          FROM deals
          WHERE (organization_id = $1 OR tenant_id = $1)
          GROUP BY DATE(COALESCE(actual_close, updated_at, created_at))
          ORDER BY date ASC
          LIMIT 30
        `, [tenantId]);
        
        timeSeries = timeSeriesRes.rows.map(r => ({
          date: r.date instanceof Date ? r.date.toISOString().split('T')[0] : String(r.date),
          revenue: parseFloat(r.revenue) || 0,
          pipeline: parseFloat(r.pipeline) || 0
        }));
        
        const repRes = await pool.query(`
          SELECT 
            COALESCE(owner_name, 'Unassigned') as name,
            COALESCE(SUM(CASE WHEN stage NOT IN ('Closed Won', 'Closed Lost') THEN value ELSE 0 END), 0) as pipeline,
            COALESCE(SUM(CASE WHEN stage = 'Closed Won' THEN value ELSE 0 END), 0) as revenue
          FROM deals
          WHERE (organization_id = $1 OR tenant_id = $1)
          GROUP BY COALESCE(owner_name, 'Unassigned')
        `, [tenantId]);
        repPerformance = repRes.rows.map(r => {
          const rev = parseFloat(r.revenue) || 0;
          const quota = 120000;
          return {
            name: r.name,
            pipeline: parseFloat(r.pipeline) || 0,
            revenue: rev,
            quotaPct: Math.round((rev / quota) * 100)
          };
        });
      } catch (err: any) {
        console.warn('[SalesService] DB getReports error:', err.message);
      }
    }

    return {
      success: true,
      data: {
        period,
        summary,
        timeSeries,
        repPerformance
      }
    };
  }

  static formatReportsCsv(data: any): string {
    const summary = data?.summary || {};
    const timeSeries = data?.timeSeries || [];
    const repPerformance = data?.repPerformance || [];

    const headers = ['Category', 'Metric / Item', 'Value / Revenue', 'Secondary Metric'];
    const rows: (string | number)[][] = [
      ['Summary', 'Total Revenue Closed ($)', summary.totalRevenueClosed || 0, 'USD'],
      ['Summary', 'Active Pipeline Generated ($)', summary.totalPipelineGenerated || 0, 'USD'],
      ['Summary', 'Win Rate (%)', `${summary.winRatePct || 0}%`, 'Won vs Closed'],
      ['Summary', 'Lead-to-Opp Conversion (%)', `${summary.leadToOpportunityConversionPct || 0}%`, 'Converted vs Inbound'],
    ];

    if (timeSeries.length > 0) {
      rows.push(['---', '--- Time Series ---', '---', '---']);
      timeSeries.forEach((pt: any) => {
        rows.push(['Time Series', pt.date, pt.revenue, `Pipeline: $${pt.pipeline}`]);
      });
    }

    if (repPerformance.length > 0) {
      rows.push(['---', '--- Rep Performance ---', '---', '---']);
      repPerformance.forEach((rep: any) => {
        rows.push(['Sales Rep', rep.name, rep.revenue, `Quota Attainment: ${rep.quotaPct}% (Pipeline: $${rep.pipeline})`]);
      });
    }

    return toCsvString(headers, rows);
  }

  // 14. Forecasting & Variance
  static async getForecasting(tenantId: string, department: string) {
    const deals = memoryDeals.filter(d => d.organizationId === tenantId && d.department === department);
    const totalPipeline = deals.filter(d => d.status === 'ACTIVE').reduce((sum, d) => sum + Number(d.value || 0), 0);
    const committedRevenue = deals.filter(d => d.stage === 'Negotiation').reduce((sum, d) => sum + (Number(d.value || 0) * 0.85), 0);
    const actualRevenue = deals.filter(d => d.status === 'WON').reduce((sum, d) => sum + Number(d.value || 0), 0);

    return {
      success: true,
      data: {
        period: 'Q3 2026',
        targetRevenue: 280000,
        actualRevenue,
        forecastRevenue: Math.round(actualRevenue + committedRevenue),
        pipelineValue: totalPipeline,
        varianceAmount: 29000,
        confidencePct: 92.4,
        confidenceMethodology: 'Weighted stage probability + historical win rate + AI risk penalty',
        breakdowns: {
          teams: [
            { team: 'Alpha Velocity Squad', forecast: 207840, target: 220000, achievementPct: 94.5 },
            { team: 'Enterprise Squad', forecast: 145350, target: 160000, achievementPct: 90.8 }
          ],
          reps: [
            { rep: 'Liam Cooper', forecast: 109200, target: 120000, confidence: 91 },
            { rep: 'Alex Vance', forecast: 98640, target: 100000, confidence: 98 },
            { rep: 'Sarah Jenkins', forecast: 83600, target: 95000, confidence: 88 }
          ]
        }
      }
    };
  }

  // 15. Escalations Management
  static async getEscalations(tenantId: string, department: string) {
    const data = memoryEscalations.filter(e => e.organizationId === tenantId && e.department === department);
    return { success: true, count: data.length, data };
  }

  static async resolveEscalation(tenantId: string, department: string, escId: string, actor: any) {
    const esc = memoryEscalations.find(e => e.id === escId && e.organizationId === tenantId && e.department === department);
    if (!esc) throw new Error('Escalation record not found or unauthorized.');

    esc.status = 'RESOLVED';
    esc.comments.push({
      id: `c-${Date.now().toString(36)}`,
      author: `${actor.name} (${actor.role})`,
      text: 'Marked resolved following executive intervention.',
      timestamp: new Date().toISOString(),
    });

    salesEventEmitter.emit('sales-update', { type: 'ESCALATION_RESOLVED', department, payload: esc });
    return { success: true, data: esc };
  }

  // 16. Notifications Center
  static async getNotifications(tenantId: string, department: string) {
    const base = memoryNotifications.filter(n => n.organizationId === tenantId && n.department === department);
    const seenIds = new Set(base.map(n => n.id));
    const now = new Date();
    const dynamic: any[] = [];

    for (const f of memoryFollowups) {
      if (f.organizationId !== tenantId || (department && f.department !== department)) continue;
      if (f.status === 'COMPLETED') {
        const id = `notif-flw-done-${f.id}`;
        if (!seenIds.has(id)) {
          dynamic.push({
            id,
            organizationId: tenantId,
            department,
            type: 'FOLLOWUP_COMPLETED',
            title: `Follow-up Completed: ${f.title}`,
            message: `${f.customer} (${f.owner}) marked completed.`,
            timestamp: f.dueDate,
            read: true,
            actionUrl: '/app/sales/followups',
          });
        }
      } else if (new Date(f.dueDate) < now) {
        const id = `notif-flw-overdue-${f.id}`;
        if (!seenIds.has(id)) {
          dynamic.push({
            id,
            organizationId: tenantId,
            department,
            type: 'FOLLOWUP',
            title: `Overdue Follow-up: ${f.title}`,
            message: `${f.customer} (${f.owner}) was due ${new Date(f.dueDate).toLocaleDateString()}.`,
            timestamp: f.dueDate,
            read: false,
            actionUrl: '/app/sales/followups',
          });
        }
      }
    }

    for (const esc of memoryEscalations) {
      if (esc.organizationId !== tenantId || (department && esc.department !== department)) continue;
      if (esc.status === 'OPEN') {
        const id = `notif-esc-${esc.id}`;
        if (!seenIds.has(id)) {
          dynamic.push({
            id,
            organizationId: tenantId,
            department,
            type: 'ESCALATION',
            title: `Escalation (${esc.priority}): ${(esc as any).title || (esc as any).subject || esc.customer}`,
            message: `${esc.customer} — SLA: ${(esc as any).slaRemaining || 'Urgent'}`,
            timestamp: esc.createdAt || new Date().toISOString(),
            read: false,
            actionUrl: '/app/sales/escalations',
          });
        }
      }
    }

    const data = [...dynamic, ...base];
    return { success: true, count: data.length, unreadCount: data.filter(n => !n.read).length, data };
  }

  static async markNotificationRead(tenantId: string, department: string, notifId: string) {
    const notif = memoryNotifications.find(n => n.id === notifId && n.organizationId === tenantId && n.department === department);
    if (!notif) throw new Error('Notification not found.');
    notif.read = true;
    return { success: true, data: notif };
  }

  static async markAllNotificationsRead(tenantId: string, department: string) {
    memoryNotifications.forEach(n => {
      if (n.organizationId === tenantId && n.department === department) {
        n.read = true;
      }
    });
    return { success: true, message: 'All notifications marked as read.' };
  }

  // 17. AI Sales Insights
  static async getAIInsights(tenantId: string, department: string) {
    return {
      success: true,
      data: {
        leadScores: [
          {
            leadId: 'lead-001',
            name: 'Apex Cloud Systems',
            score: 92,
            factors: { budget: 28, need: 24, timeline: 18, engagement: 14, authority: 8 },
            explanation: 'Strong budget qualification and C-level sponsorship confirmed.',
            recommendedAction: 'Finalize multi-year quote with 10% prepayment discount.',
          },
          {
            leadId: 'lead-002',
            name: 'FinTech Velocity Inc.',
            score: 84,
            factors: { budget: 25, need: 22, timeline: 16, engagement: 12, authority: 9 },
            explanation: 'High urgency for AI compliance copilot before regulatory audit in Q4.',
            recommendedAction: 'Schedule technical security architecture review.',
          }
        ],
        dealRisks: [
          {
            dealId: 'deal-002',
            title: 'Vance Refrigeration Omnichannel Deployment',
            customer: 'Vance Refrigeration',
            value: 24000,
            riskScore: 68,
            riskLevel: 'HIGH',
            reasons: ['Stagnant in Proposal stage for 18 days', 'Decision-maker response latency > 7 days'],
            signals: 'Stagnant Duration: 18d | Negative Sentiment Detected',
            recommendedAction: 'Manager Intervention Recommended: David Kim sponsor call with Bob Vance.',
          }
        ],
        churnSignals: [
          {
            customerId: 'cust-cloud',
            name: 'Cloud Dynamics Inc',
            arr: 98640,
            signal: 'Support Ticket Inactivity with Low Admin Login Velocity',
            reason: 'Monthly active user count dropped by 22% over past 45 days.',
            engagementTrend: 'DECLINING',
            recommendedAction: 'Initiate Customer Success QBR and review roadmap feature adoption.',
          }
        ],
        nextBestActions: [
          {
            id: 'nba-01',
            type: 'EXECUTIVE_CALL',
            title: 'Intervene on Vance Refrigeration Opportunity',
            reason: 'High deal-risk detected; 18 days without executive response.',
            priority: 'CRITICAL',
            relatedRecord: 'DEAL-2026-002',
            generatedAt: new Date().toISOString(),
          },
          {
            id: 'nba-02',
            type: 'DISCOUNT_APPROVAL',
            title: 'Review 15% Exception for Apex Cloud Systems',
            reason: 'Required to close $86,400 contract before month-end quota deadline.',
            priority: 'HIGH',
            relatedRecord: 'QT-2026-081',
            generatedAt: new Date().toISOString(),
          }
        ]
      }
    };
  }

  // 18. Permissions Matrix
  static async getPermissions(tenantId: string, department: string) {
    return {
      success: true,
      data: {
        role: 'Sales Manager',
        department: 'Enterprise Sales',
        matrix: [
          { resource: 'Sales Dashboard', view: true, create: true, edit: true, delete: false, export: true },
          { resource: 'Leads', view: true, create: true, edit: true, delete: false, export: true, assign: true },
          { resource: 'Opportunities', view: true, create: true, edit: true, delete: false, export: true, assign: true },
          { resource: 'Deals', view: true, create: true, edit: true, delete: false, export: true, close: true },
          { resource: 'Customers & 360', view: true, create: true, edit: true, delete: false, export: true },
          { resource: 'Teams & Quotas', view: true, create: true, edit: true, delete: false, export: true },
          { resource: 'Targets', view: true, create: true, edit: true, delete: false, export: true },
          { resource: 'Pipeline Control', view: true, create: true, edit: true, delete: false, export: true },
          { resource: 'Approvals & Governance', view: true, create: false, edit: true, delete: false, approve: true },
          { resource: 'Quotations', view: true, create: true, edit: true, delete: false, approve: true },
          { resource: 'Escalations', view: true, create: true, edit: true, delete: false, resolve: true },
          { resource: 'AI Sales Insights', view: true, create: false, edit: false, delete: false, execute: true },
          { resource: 'Audit Trail', view: true, create: false, edit: false, delete: false, export: true },
        ]
      }
    };
  }

  // 19. Activity Stream
  static async getActivities(tenantId: string, department: string) {
    const data = memoryActivities.filter(a => a.organizationId === tenantId && a.department === department);
    return { success: true, count: data.length, data };
  }

  static async logActivity(tenantId: string, department: string, payload: any, actor: any) {
    const newActivity: SalesActivity = {
      id: `act-${Date.now().toString(36)}`,
      organizationId: tenantId,
      department: department || 'Enterprise Sales',
      actor: actor?.name || payload.actor || 'Sales Representative',
      action: payload.action || 'Logged Touchpoint Activity',
      recordType: payload.recordType || 'ACTIVITY',
      recordId: payload.recordId || `rec-${Date.now().toString(36)}`,
      recordTitle: payload.recordTitle || payload.title || 'Client Activity',
      timestamp: new Date().toISOString(),
      team: payload.team || 'Alpha Velocity Squad',
      branch: payload.branch || 'Global Headquarters',
      status: payload.status || 'INFO',
      activityType: payload.activityType || 'NOTE',
      metadata: payload.metadata || {},
    };

    memoryActivities.unshift(newActivity);
    salesEventEmitter.emit('sales-update', { type: 'ACTIVITY_LOGGED', department, payload: newActivity });
    return { success: true, data: newActivity };
  }

  // 20. Audit Trail
  static async getAudit(tenantId: string, department: string) {
    if (isDbOnline()) {
      try {
        const res = await pool.query(
          `SELECT * FROM platform_audit_logs 
           WHERE (organization_id = $1 OR organization_id IS NULL)
           ORDER BY created_at DESC`,
          [tenantId]
        );
        if (res.rows.length > 0) {
          const mapped: SalesAudit[] = res.rows.map(r => {
            let parsedDetails: any = {};
            try {
              parsedDetails = typeof r.details === 'string' ? JSON.parse(r.details) : (r.details || {});
            } catch (_) {}
            return {
              id: r.id,
              organizationId: r.organization_id || tenantId,
              department: parsedDetails.department || department || 'Enterprise Sales',
              timestamp: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
              actor: r.actor_name || r.actor_id || 'System',
              action: r.action,
              resource: r.resource,
              resourceId: r.resource_id,
              beforeState: parsedDetails.beforeState || 'None',
              afterState: parsedDetails.afterState || '',
              result: (r.result as any) || 'SUCCESS',
              ipAddress: r.ip_address || '127.0.0.1',
              metadata: parsedDetails.metadata,
            };
          });
          const filtered = department
            ? mapped.filter(a => !a.department || a.department === department || a.department === 'Enterprise Sales')
            : mapped;
          return { success: true, count: filtered.length, data: filtered };
        }
      } catch (err: any) {
        console.warn('[SalesService] getAudit DB query error:', err.message);
      }
    }
    const data = memoryAudits.filter(a => a.organizationId === tenantId && a.department === department);
    return { success: true, count: data.length, data };
  }
}
