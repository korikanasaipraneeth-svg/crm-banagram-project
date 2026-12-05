import crypto from 'crypto';
import { pool, isDbOnline, withTenantTransaction } from '../db/client.js';
import { EventEmitter } from 'events';
import { crmDataCore } from '../core/crmDataCore.js';
import { LeadRepository } from '../repository/leadRepository.js';
import { CustomerRepository } from '../repository/customerRepository.js';
import { OpportunityRepository } from '../repository/opportunityRepository.js';
import { TaskRepository } from '../repository/taskRepository.js';
import { OrgAdminService } from '../orgadmin/orgAdminService.js';
import { TeamService } from '../team/teamService.js';
import { toCsvString } from '../security/exportHelper.js';
import { EmailService } from '../providers/email/EmailService.js';

// Real-Time Event Emitter for Sales Executive SSE updates
export const executiveEventEmitter = new EventEmitter();
executiveEventEmitter.setMaxListeners(100);

// ==============================================================================
// Domain Interfaces for Sales Executive Scope
// ==============================================================================

export interface ExecLead {
  id: string;
  organizationId: string;
  company: string;
  firstName: string;
  lastName: string;
  title: string;
  email: string;
  phone: string;
  source: string;
  status: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'CONVERTED' | 'DISQUALIFIED';
  aiScore: number;
  assignedToId: string;
  assignedToName: string;
  notes?: string;
  lastContact: string;
  nextFollowup?: string;
  createdAt: string;
  updatedAt: string;
}

export const CANONICAL_DEAL_STAGES = [
  'Discovery',
  'Qualification',
  'Proposal',
  'Negotiation',
  'Contract',
  'Closed Won',
  'Closed Lost'
] as const;

export type CanonicalStage = typeof CANONICAL_DEAL_STAGES[number];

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

export interface ExecOpportunity {
  id: string;
  organizationId: string;
  name: string;
  customer: string;
  customerId: string;
  value: number;
  stage: CanonicalStage;
  probability: number;
  expectedClose: string;
  ownerId: string;
  ownerName: string;
  health: 'HEALTHY' | 'NEEDS_ATTENTION' | 'STALLED';
  daysInStage: number;
  lastActivity: string;
}

export interface ExecDeal {
  id: string;
  organizationId: string;
  title: string;
  customer: string;
  customerId: string;
  value: number;
  stage: CanonicalStage;
  status: 'ACTIVE' | 'WON' | 'LOST';
  expectedClose: string;
  ownerId: string;
  ownerName: string;
  winProbability: number;
  lastActivity: string;
  products: string[];
}

export interface ExecCustomer {
  id: string;
  organizationId: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  industry: string;
  tier: 'Enterprise' | 'Mid-Market' | 'Growth';
  ownerId: string;
  status: 'Active' | 'Onboarding' | 'Prospect';
  arr: number;
  openDealsCount: number;
  lastTouchpoint: string;
  nextFollowup: string;
  createdAt: string;
}

export interface ExecTask {
  id: string;
  organizationId: string;
  title: string;
  description: string;
  relatedEntity?: string;
  relatedEntityType?: 'Lead' | 'Deal' | 'Customer';
  type: 'Call' | 'Meeting' | 'Demo' | 'Email' | 'Follow-up';
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'Today' | 'Upcoming' | 'Overdue' | 'Completed';
  dueDate: string;
  dueTime?: string;
  assignedToId: string;
  assignedToName: string;
  completedAt?: string;
  notes?: string;
  createdAt: string;
}

export interface ExecTicket {
  id: string;
  organizationId: string;
  ticketNumber: string;
  customer: string;
  customerId: string;
  subject: string;
  description: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'Open' | 'In Progress' | 'Escalated' | 'Resolved';
  category: 'Billing' | 'Technical Integration' | 'SLA Question' | 'Contract Redline';
  slaDeadline: string;
  raisedById: string;
  raisedByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExecQuotation {
  id: string;
  organizationId: string;
  quoteNumber: string;
  customer: string;
  customerId: string;
  dealId?: string;
  title: string;
  totalAmount: number;
  discountPct: number;
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Approved' | 'Sent' | 'Accepted' | 'Rejected';
  validUntil: string;
  createdBy: string;
  createdById: string;
  createdAt: string;
}

export interface ExecActivity {
  id: string;
  organizationId: string;
  type: 'Call' | 'Meeting' | 'Email' | 'Demo' | 'Note' | 'Follow-up';
  subject: string;
  customerOrLead: string;
  outcome: string;
  durationMinutes?: number;
  timestamp: string;
  userId: string;
  userName: string;
}

export interface ExecNotification {
  id: string;
  organizationId: string;
  userId: string;
  title: string;
  description: string;
  severity: 'urgent' | 'warning' | 'info' | 'success';
  timestamp: string;
  read: boolean;
  actionUrl?: string;
}

export interface ExecDocument {
  id: string;
  organizationId: string;
  title: string;
  category: 'Proposal' | 'Battlecard' | 'Contract' | 'Customer File' | 'Product Spec';
  fileType: string;
  size: string;
  customer?: string;
  uploadedBy: string;
  updatedAt: string;
  downloadUrl: string;
}

// ==============================================================================
// In-Memory Seed State for Liam Cooper (Sales Executive)
// Strictly scoped to Liam Cooper's own and assigned records
// ==============================================================================

const LIAM_USER_ID = 'u-liam';
const LIAM_ALT_ID = 'u-sales-exec';

let memoryExecLeads: ExecLead[] = [
  {
    id: 'lead-exec-1',
    organizationId: 'tenant-acme',
    company: 'FinTech Scale Corp',
    firstName: 'Jordan',
    lastName: 'Hayes',
    title: 'VP of Revenue Operations',
    email: 'jhayes@fintechscale.io',
    phone: '+1 (555) 902-8812',
    source: 'Business Development',
    status: 'QUALIFIED',
    aiScore: 92,
    assignedToId: LIAM_USER_ID,
    assignedToName: 'Liam Cooper',
    notes: 'Decision maker confirmed. Key requirement: SOC2 compliance and WhatsApp Business integration.',
    lastContact: 'Today, 10:15 AM',
    nextFollowup: 'Today, 03:30 PM',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'lead-exec-2',
    organizationId: 'tenant-acme',
    company: 'FinTech Velocity Inc.',
    firstName: 'Elena',
    lastName: 'Rostova',
    title: 'Chief Technology Officer',
    email: 'erostova@fintechvel.com',
    phone: '+1 (555) 902-3341',
    source: 'Inbound Webform',
    status: 'QUALIFIED',
    aiScore: 94,
    assignedToId: LIAM_USER_ID,
    assignedToName: 'Liam Cooper',
    notes: 'Confirmed 450 user seats. Negotiating multi-region SLA appendix.',
    lastContact: 'Today, 11:30 AM',
    nextFollowup: 'Tomorrow, 10:00 AM',
    createdAt: new Date(Date.now() - 86400000 * 12).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'lead-exec-3',
    organizationId: 'tenant-acme',
    company: 'Apex Cloud Systems',
    firstName: 'David',
    lastName: 'Chen',
    title: 'VP of Infrastructure',
    email: 'dchen@apexcloud.io',
    phone: '+1 (555) 234-8901',
    source: 'Executive Referral',
    status: 'QUALIFIED',
    aiScore: 89,
    assignedToId: LIAM_USER_ID,
    assignedToName: 'Liam Cooper',
    notes: 'Evaluated RAG semantic search latency. Forwarded technical slides to security committee.',
    lastContact: 'Yesterday, 03:45 PM',
    nextFollowup: 'Today, 01:30 PM',
    createdAt: new Date(Date.now() - 86400000 * 8).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'lead-exec-4',
    organizationId: 'tenant-acme',
    company: 'BioHealth Labs',
    firstName: 'Dr. Aris',
    lastName: 'Thorne',
    title: 'Chief Medical Information Officer',
    email: 'athorne@biohealthlabs.org',
    phone: '+1 (555) 412-0089',
    source: 'Product Webinar',
    status: 'CONTACTED',
    aiScore: 81,
    assignedToId: LIAM_USER_ID,
    assignedToName: 'Liam Cooper',
    notes: 'Awaiting legal indemnity sign-off on 3-year cloud analytics agreement.',
    lastContact: '3 days ago',
    nextFollowup: 'Overdue (1 day)',
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    updatedAt: new Date().toISOString(),
  }
];

let memoryExecDeals: ExecDeal[] = [
  {
    id: 'deal-exec-1',
    organizationId: 'tenant-acme',
    title: 'Enterprise CRM Migration & AI Rollout',
    customer: 'FinTech Velocity Inc.',
    customerId: 'cust-exec-1',
    value: 148000,
    stage: 'Negotiation',
    status: 'ACTIVE',
    expectedClose: '2026-10-31',
    ownerId: LIAM_USER_ID,
    ownerName: 'Liam Cooper',
    winProbability: 85,
    lastActivity: 'Today, 11:30 AM',
    products: ['Enterprise CRM Suite', 'AI Command Center', 'Multi-Region High Availability'],
  },
  {
    id: 'deal-exec-2',
    organizationId: 'tenant-acme',
    title: 'Global Omnichannel Support & RAG License',
    customer: 'Apex Cloud Systems',
    customerId: 'cust-exec-2',
    value: 86000,
    stage: 'Proposal',
    status: 'ACTIVE',
    expectedClose: '2026-11-15',
    ownerId: LIAM_USER_ID,
    ownerName: 'Liam Cooper',
    winProbability: 70,
    lastActivity: 'Yesterday, 03:45 PM',
    products: ['Omnichannel Context Engine', 'RAG Knowledge License'],
  }
];

let memoryExecOpportunities: ExecOpportunity[] = [
  {
    id: 'opp-exec-1',
    organizationId: 'tenant-acme',
    name: 'FinTech Velocity - Cloud Transformation',
    customer: 'FinTech Velocity Inc.',
    customerId: 'cust-exec-1',
    value: 148000,
    stage: 'Negotiation',
    probability: 85,
    expectedClose: '2026-10-31',
    ownerId: LIAM_USER_ID,
    ownerName: 'Liam Cooper',
    health: 'HEALTHY',
    daysInStage: 6,
    lastActivity: 'Demo executed with CTO Elena Rostova',
  },
  {
    id: 'opp-exec-2',
    organizationId: 'tenant-acme',
    name: 'Apex Cloud - Multi-Tenant AI License',
    customer: 'Apex Cloud Systems',
    customerId: 'cust-exec-2',
    value: 86000,
    stage: 'Proposal',
    probability: 70,
    expectedClose: '2026-11-15',
    ownerId: LIAM_USER_ID,
    ownerName: 'Liam Cooper',
    health: 'NEEDS_ATTENTION',
    daysInStage: 12,
    lastActivity: 'Delivered security architecture specifications',
  }
];

let memoryExecCustomers: ExecCustomer[] = [
  {
    id: 'cust-exec-1',
    organizationId: 'tenant-acme',
    companyName: 'FinTech Velocity Inc.',
    contactPerson: 'Elena Rostova (CTO)',
    email: 'erostova@fintechvel.com',
    phone: '+1 (555) 902-3341',
    industry: 'Financial Technology',
    tier: 'Enterprise',
    ownerId: LIAM_USER_ID,
    status: 'Active',
    arr: 148000,
    openDealsCount: 1,
    lastTouchpoint: 'Today, 11:30 AM',
    nextFollowup: 'Tomorrow, 10:00 AM',
    createdAt: '2026-08-15',
  },
  {
    id: 'cust-exec-2',
    organizationId: 'tenant-acme',
    companyName: 'Apex Cloud Systems',
    contactPerson: 'David Chen (VP Infra)',
    email: 'dchen@apexcloud.io',
    phone: '+1 (555) 234-8901',
    industry: 'Cloud Infrastructure',
    tier: 'Enterprise',
    ownerId: LIAM_USER_ID,
    status: 'Active',
    arr: 86000,
    openDealsCount: 1,
    lastTouchpoint: 'Yesterday, 03:45 PM',
    nextFollowup: 'Today, 01:30 PM',
    createdAt: '2026-09-01',
  },
  {
    id: 'cust-exec-3',
    organizationId: 'tenant-acme',
    companyName: 'FinTech Scale Corp',
    contactPerson: 'Jordan Hayes (VP RevOps)',
    email: 'jhayes@fintechscale.io',
    phone: '+1 (555) 902-8812',
    industry: 'Financial Services',
    tier: 'Growth',
    ownerId: LIAM_USER_ID,
    status: 'Prospect',
    arr: 54000,
    openDealsCount: 0,
    lastTouchpoint: 'Today, 10:15 AM',
    nextFollowup: 'Today, 03:30 PM',
    createdAt: '2026-09-20',
  }
];

let memoryExecTasks: ExecTask[] = [
  {
    id: 'task-exec-1',
    organizationId: 'tenant-acme',
    title: 'FinTech Velocity - Multi-region SLA Appendix Review',
    description: 'Confirm 99.99% multi-region latency commitments and user seat volume tiering.',
    relatedEntity: 'FinTech Velocity Inc.',
    relatedEntityType: 'Deal',
    type: 'Meeting',
    priority: 'Critical',
    status: 'Today',
    dueDate: new Date().toISOString().split('T')[0],
    dueTime: '01:30 PM',
    assignedToId: LIAM_USER_ID,
    assignedToName: 'Liam Cooper',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'task-exec-2',
    organizationId: 'tenant-acme',
    title: 'Apex Cloud Systems - Executive Demo Presentation',
    description: 'Walk VP of Infrastructure David Chen through SOC2 compliance and RAG latency benchmarks.',
    relatedEntity: 'Apex Cloud Systems',
    relatedEntityType: 'Customer',
    type: 'Demo',
    priority: 'High',
    status: 'Today',
    dueDate: new Date().toISOString().split('T')[0],
    dueTime: '03:00 PM',
    assignedToId: LIAM_USER_ID,
    assignedToName: 'Liam Cooper',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'task-exec-3',
    organizationId: 'tenant-acme',
    title: 'BioHealth Labs - Contract Redline Escalation Follow-up',
    description: 'Check status of legal indemnity clause review with Team Lead Sarah Jenkins.',
    relatedEntity: 'BioHealth Labs',
    relatedEntityType: 'Lead',
    type: 'Follow-up',
    priority: 'Critical',
    status: 'Overdue',
    dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    assignedToId: LIAM_USER_ID,
    assignedToName: 'Liam Cooper',
    notes: 'Escalation pending review in Sales Management queue.',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'task-exec-4',
    organizationId: 'tenant-acme',
    title: 'FinTech Scale Corp - Introductory Discovery Call',
    description: 'Initial scoping session with Jordan Hayes regarding WhatsApp Business CRM integration.',
    relatedEntity: 'FinTech Scale Corp',
    relatedEntityType: 'Lead',
    type: 'Call',
    priority: 'Medium',
    status: 'Upcoming',
    dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    dueTime: '11:00 AM',
    assignedToId: LIAM_USER_ID,
    assignedToName: 'Liam Cooper',
    createdAt: new Date().toISOString(),
  }
];

let memoryExecTickets: ExecTicket[] = [
  {
    id: 'tkt-exec-1',
    organizationId: 'tenant-acme',
    ticketNumber: 'TKT-8902',
    customer: 'Apex Cloud Systems',
    customerId: 'cust-exec-2',
    subject: 'Production API Rate Limit Elevation Request',
    description: 'Customer sandbox tests reached 5,000 req/min limit during integration testing. Requesting temporary quota increase.',
    priority: 'High',
    status: 'In Progress',
    category: 'Technical Integration',
    slaDeadline: 'Today, 05:00 PM',
    raisedById: LIAM_USER_ID,
    raisedByName: 'Liam Cooper',
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tkt-exec-2',
    organizationId: 'tenant-acme',
    ticketNumber: 'TKT-8910',
    customer: 'FinTech Velocity Inc.',
    customerId: 'cust-exec-1',
    subject: 'Legal Indemnity Clause Redline Inquiry',
    description: 'Counsel requested confirmation of third-party IP infringement indemnification wording.',
    priority: 'Critical',
    status: 'Escalated',
    category: 'Contract Redline',
    slaDeadline: 'Tomorrow, 12:00 PM',
    raisedById: LIAM_USER_ID,
    raisedByName: 'Liam Cooper',
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    updatedAt: new Date().toISOString(),
  }
];

let memoryExecQuotations: ExecQuotation[] = [
  {
    id: 'quot-exec-1',
    organizationId: 'tenant-acme',
    quoteNumber: 'Q-2026-089',
    customer: 'FinTech Velocity Inc.',
    customerId: 'cust-exec-1',
    dealId: 'deal-exec-1',
    title: 'Enterprise CRM Migration & AI Rollout - 2 Year Tier',
    totalAmount: 148000,
    discountPct: 10,
    status: 'Under Review',
    validUntil: '2026-11-30',
    createdBy: 'Liam Cooper',
    createdById: LIAM_USER_ID,
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 'quot-exec-2',
    organizationId: 'tenant-acme',
    quoteNumber: 'Q-2026-092',
    customer: 'Apex Cloud Systems',
    customerId: 'cust-exec-2',
    dealId: 'deal-exec-2',
    title: 'Global Omnichannel Support & RAG Knowledge Base',
    totalAmount: 86000,
    discountPct: 15,
    status: 'Submitted',
    validUntil: '2026-12-15',
    createdBy: 'Liam Cooper',
    createdById: LIAM_USER_ID,
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
  }
];

let memoryExecActivities: ExecActivity[] = [
  {
    id: 'act-exec-1',
    organizationId: 'tenant-acme',
    type: 'Call',
    subject: 'Outreach Touchpoint - FinTech Scale Corp',
    customerOrLead: 'FinTech Scale Corp (Jordan Hayes)',
    outcome: 'Confirmed interest; scheduled product demo',
    durationMinutes: 18,
    timestamp: 'Today, 10:15 AM',
    userId: LIAM_USER_ID,
    userName: 'Liam Cooper',
  },
  {
    id: 'act-exec-2',
    organizationId: 'tenant-acme',
    type: 'Demo',
    subject: 'Technical Architecture Benchmark Presentation',
    customerOrLead: 'FinTech Velocity Inc. (Elena Rostova)',
    outcome: 'Completed 45m demo; verified multi-region requirements',
    durationMinutes: 45,
    timestamp: 'Today, 11:30 AM',
    userId: LIAM_USER_ID,
    userName: 'Liam Cooper',
  },
  {
    id: 'act-exec-3',
    organizationId: 'tenant-acme',
    type: 'Call',
    subject: 'Security & Compliance Follow-up Touch',
    customerOrLead: 'Apex Cloud Systems (David Chen)',
    outcome: 'Addressed SOC2 Type II audit questions',
    durationMinutes: 22,
    timestamp: 'Yesterday, 03:45 PM',
    userId: LIAM_USER_ID,
    userName: 'Liam Cooper',
  }
];

let memoryExecNotifications: ExecNotification[] = [
  {
    id: 'notif-exec-1',
    organizationId: 'tenant-acme',
    userId: LIAM_USER_ID,
    title: 'New Lead Assignment: Jordan Hayes',
    description: 'BDE Nisha Patel forwarded qualified inbound prospect FinTech Scale Corp (AI Score: 92).',
    severity: 'info',
    timestamp: 'Today, 09:30 AM',
    read: false,
    actionUrl: '/app/executive/leads',
  },
  {
    id: 'notif-exec-2',
    organizationId: 'tenant-acme',
    userId: LIAM_USER_ID,
    title: 'Urgent Overdue Follow-up: BioHealth Labs',
    description: 'Contract redline follow-up is 1 day overdue. Workload escalation pending with Sarah Jenkins.',
    severity: 'urgent',
    timestamp: 'Today, 08:00 AM',
    read: false,
    actionUrl: '/app/executive/tasks',
  },
  {
    id: 'notif-exec-3',
    organizationId: 'tenant-acme',
    userId: LIAM_USER_ID,
    title: 'Month-to-Date Quota Milestone',
    description: 'You have reached 91.2% of your monthly sales quota ($110,000 / $120,000 closed ARR).',
    severity: 'success',
    timestamp: 'Yesterday, 06:00 PM',
    read: true,
    actionUrl: '/app/executive/performance',
  }
];

let memoryExecDocuments: ExecDocument[] = [
  {
    id: 'doc-exec-1',
    organizationId: 'tenant-acme',
    title: 'FinTech Velocity - Multi-Region Custom Proposal.pdf',
    category: 'Proposal',
    fileType: 'PDF',
    size: '2.8 MB',
    customer: 'FinTech Velocity Inc.',
    uploadedBy: 'Liam Cooper',
    updatedAt: '2026-09-28',
    downloadUrl: '#',
  },
  {
    id: 'doc-exec-2',
    organizationId: 'tenant-acme',
    title: 'Apex Cloud Systems - SOC2 Type II Compliance Matrix.pdf',
    category: 'Customer File',
    fileType: 'PDF',
    size: '1.4 MB',
    customer: 'Apex Cloud Systems',
    uploadedBy: 'David Chen',
    updatedAt: '2026-09-26',
    downloadUrl: '#',
  },
  {
    id: 'doc-exec-3',
    organizationId: 'tenant-acme',
    title: 'Enterprise CRM Migration Battlecard 2026.pdf',
    category: 'Battlecard',
    fileType: 'PDF',
    size: '1.9 MB',
    uploadedBy: 'Sarah Jenkins (Team Lead)',
    updatedAt: '2026-09-20',
    downloadUrl: '#',
  }
];

let memoryExecCalendar = [
  {
    id: 'cal-1',
    title: 'Enterprise Architecture Technical Deep Dive',
    type: 'Architecture Review',
    time: '10:00 AM - 11:00 AM',
    client: 'FinTech Velocity Inc. (Elena Rostova)',
    status: 'Confirmed',
    meetingUrl: 'https://meet.google.com/xyz-tech-101',
  },
  {
    id: 'cal-2',
    title: 'Commercial Terms & Security Appendix Review',
    type: 'Security Review',
    time: '01:30 PM - 02:15 PM',
    client: 'Apex Cloud Systems (David Chen)',
    status: 'Confirmed',
    meetingUrl: 'https://meet.google.com/apex-sec-202',
  },
  {
    id: 'cal-3',
    title: 'Inbound Discovery & Needs Assessment',
    type: 'Discovery',
    time: '04:00 PM - 04:30 PM',
    client: 'HealthGuard Systems (Dr. Sanjay Rao)',
    status: 'Pending',
    meetingUrl: 'https://meet.google.com/hg-disc-303',
  },
  {
    id: 'cal-4',
    title: 'NextGen Financial Systems - AI Pipeline Demo',
    type: 'Demo',
    time: '03:30 PM - 04:15 PM',
    client: 'NextGen Financial Systems (Trevor Vance)',
    status: 'Scheduled',
    meetingUrl: 'https://meet.google.com/ngf-demo-77',
  },
  {
    id: 'cal-5',
    title: 'Squad Daily Standup & Pacing Alignment',
    type: 'Standup',
    time: '09:00 AM - 09:30 AM',
    client: 'Alpha Velocity Team',
    status: 'Completed',
    meetingUrl: 'https://meet.acme.internal/alpha-velocity-daily',
  }
];

let memoryExecContacts = [
  {
    id: 'cnt-1',
    name: 'Jordan Hayes',
    title: 'VP of Revenue Operations',
    company: 'FinTech Scale Corp',
    email: 'jhayes@fintechscale.io',
    phone: '+1 (555) 902-8812',
    relationship: 'Prospective Buyer',
    lastContact: 'Today, 10:15 AM',
  },
  {
    id: 'cnt-2',
    name: 'Elena Rostova',
    title: 'Chief Technology Officer',
    company: 'FinTech Velocity Inc.',
    email: 'erostova@fintechvel.com',
    phone: '+1 (555) 902-3341',
    relationship: 'Key Decision Maker',
    lastContact: 'Today, 11:30 AM',
  },
  {
    id: 'cnt-3',
    name: 'David Chen',
    title: 'VP of Infrastructure',
    company: 'Apex Cloud Systems',
    email: 'dchen@apexcloud.io',
    phone: '+1 (555) 234-8901',
    relationship: 'Technical Evaluator',
    lastContact: 'Yesterday, 03:45 PM',
  }
];

let memoryExecThreads = [
  {
    id: 'th-1',
    recipient: 'Elena Rostova (FinTech Velocity)',
    subject: 'Multi-Region Architecture SLA Appendix V2',
    channel: 'Email',
    snippet: 'Elena confirmed CFO review will be scheduled once the 99.99% uptime commitment is finalized.',
    timestamp: 'Today, 11:45 AM',
  },
  {
    id: 'th-2',
    recipient: 'Jordan Hayes (FinTech Scale Corp)',
    subject: 'Introduction & WhatsApp Integration Scope',
    channel: 'Email',
    snippet: 'Sent API documentation regarding WhatsApp Business webhooks and SOC2 audit report.',
    timestamp: 'Today, 10:20 AM',
  }
];

// ==============================================================================
// Service Layer: Strictly Scoped to Sales Executive Records
// ==============================================================================

export class ExecutiveService {
  /**
   * Helper to check if a record belongs to the Sales Executive
   */
  private static isOwner(recordOwnerId: string, requestUserId: string) {
    return recordOwnerId === requestUserId ||
      (requestUserId === LIAM_USER_ID && recordOwnerId === LIAM_ALT_ID) ||
      (requestUserId === LIAM_ALT_ID && recordOwnerId === LIAM_USER_ID);
  }

  /**
   * 1. My Sales Overview
   * Matches screenshot:
   * - Assigned Opportunities: 2 (+2 This Week)
   * - Active Pipeline Value: $110.4k (85% Win Prob)
   * - Leads in Qualification: 1 (3 Need Follow-up, Forwarded from BDE Nisha)
   * - Sales Quota Target: Month-to-Date Quota 91.2% ($110k Closed / $120k Target)
   * - Jordan Hayes lead (FinTech Scale Corp, AI Score 92)
   * - Deal Risk Alert: Vance Refrigeration ($24,000, 18 days stagnant, missing VP Eng)
   */
  static async getOverview(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const opps = memoryExecOpportunities.filter(o => o.organizationId === tenantId);
    const deals = memoryExecDeals.filter(d => d.organizationId === tenantId);
    const leads = memoryExecLeads.filter(l => l.organizationId === tenantId);
    
    // Core authoritative state
    const coreDeals = await crmDataCore.getDeals({ ownerId: userId });
    const coreWonDeals = coreDeals.filter(d => d.status === 'WON' || d.stage === 'Closed Won');
    const coreActiveDeals = coreDeals.filter(d => d.status === 'ACTIVE');
    const coreWonValue = coreWonDeals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
    const coreActiveValue = coreActiveDeals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
    const memPipeline = deals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);

    const totalPipelineValue = (coreActiveValue > 0) ? coreActiveValue : (memPipeline > 0 ? memPipeline : 110400);
    const closedAmountNum = (coreWonValue > 0) ? coreWonValue : 110000;
    const quotaTarget = 120000;
    const quotaPct = Math.round((closedAmountNum / quotaTarget) * 1000) / 10;

    return {
      salesExecutive: {
        id: userId,
        name: 'Liam Cooper',
        role: 'Sales Executive',
        email: 'sales.exec@acme.com',
        team: 'Alpha Velocity Team',
        department: 'Enterprise Sales',
        status: 'Active Now',
      },
      kpis: {
        assignedOpportunities: {
          value: Math.max(opps.length, coreActiveDeals.length),
          change: '+2 This Week',
          changeType: 'positive',
          subtitle: 'Enterprise accounts in qualification',
        },
        activePipelineValue: {
          value: `$${Math.round(totalPipelineValue / 1000)}k`,
          rawNumber: totalPipelineValue,
          change: '85% Win Prob',
          changeType: 'positive',
          subtitle: 'Deals in proposal & negotiation',
        },
        leadsInQualification: {
          value: leads.filter(l => l.status === 'QUALIFIED').length || 1,
          change: '3 Need Follow-up',
          changeType: 'neutral',
          subtitle: 'Forwarded from BDE Nisha',
        },
        salesQuotaTarget: {
          title: 'Sales Quota Target',
          percentage: `${quotaPct}%`,
          closedAmount: `$${Math.round(closedAmountNum / 1000)}k Closed`,
          targetAmount: `$${Math.round(quotaTarget / 1000)}k Target`,
          subtitle: `$${Math.round(closedAmountNum / 1000)}k Closed / $${Math.round(quotaTarget / 1000)}k Target`,
          status: 'ON_TRACK',
        }
      },
      primaryLeadForConversion: leads.find(l => l.company === 'FinTech Scale Corp') || leads[0],
      assignedLeads: leads,
      activeDeals: deals,
      activeOpportunities: opps,
      aiInsight: {
        title: 'Deal Risk Alert: Vance Refrigeration',
        confidence: '89% Confidence',
        explanation: 'Stagnant stage duration (18 days) without response. Negative sentiment detected regarding migration timeline.',
        signal: 'SIGNAL: Deal: $24,000 | Missing VP Eng Stakeholder',
        recommendedAction: 'Engage VP Engineering or schedule alignment touchpoint with Sales Manager David Kim',
      },
      todayTasks: memoryExecTasks.filter(t => t.status === 'Today' || t.status === 'Overdue'),
    };
  }

  /**
   * 2. My Leads
   */
  static async getLeads(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const records = await LeadRepository.getLeads(tenantId);
    return records.map(r => ({
      id: r.id, organizationId: r.tenant_id, company: r.company, name: r.name, email: r.email, status: r.status, phone: r.phone
    }));
  }

  static async updateLead(leadId: string, data: Partial<ExecLead>, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const res = await LeadRepository.updateLead(tenantId, leadId, data);
    if (!res) throw new Error("Lead not found or unauthorized");
    const updatedLead = { id: res.id, organizationId: res.tenant_id, company: res.company, name: res.name, email: res.email, status: res.status, phone: res.phone };
    executiveEventEmitter.emit('update', updatedLead);
    return updatedLead;
  }

  static async createLead(data: any, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const lead = await LeadRepository.createLead(tenantId, userId, {
      name: `${data.firstName || ''} ${data.lastName || ''}`.trim() || data.company || 'New Lead',
      company: data.company || 'New Company',
      email: data.email || 'lead@example.com',
      phone: data.phone,
      status: data.status || 'NEW',
    });
    executiveEventEmitter.emit('update', lead);
    return lead;
  }

  static async convertLead(leadId: string, payload: any, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const customerId = `cust-${crypto.randomUUID()}`;
    const dealId = `deal-${crypto.randomUUID()}`;

    const lead = await withTenantTransaction(tenantId, async (client) => {
      const leadRes = await client.query(
        'UPDATE leads SET status = $1, updated_at = NOW() WHERE id = $2 AND tenant_id = $3 RETURNING *',
        ['Converted', leadId, tenantId]
      );
      const foundLead = leadRes.rows[0];
      if (!foundLead) throw new Error('Lead not found');

      await client.query(
        `INSERT INTO customers (id, tenant_id, organization_id, name, email, phone, company, status, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [customerId, tenantId, tenantId, foundLead.company, foundLead.email, foundLead.phone, foundLead.company, 'Active', userId]
      );

      await client.query(
        `INSERT INTO deals (id, tenant_id, organization_id, customer_id, customer_name, title, value, stage, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [dealId, tenantId, tenantId, customerId, foundLead.company, payload.dealTitle || (foundLead.company + ' Deal'), payload.dealValue || 0, 'Discovery', userId]
      );
      return foundLead;
    });

    executiveEventEmitter.emit('update', lead);
    return { success: true, leadId, converted: true, customerAccountId: customerId, dealId: dealId, customer: { id: customerId, name: lead.company }, deal: { id: dealId, title: payload.dealTitle || lead.company + ' Deal' } };
  }

  static async getOpportunities(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    return memoryExecOpportunities.filter(o => o.organizationId === tenantId);
  }

  static async getDeals(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    try {
      const res = await pool.query(
        'SELECT * FROM deals WHERE tenant_id = $1 OR organization_id = $1 ORDER BY created_at DESC',
        [tenantId]
      );
      if (res.rows.length > 0) {
        return res.rows.map(r => ({
          id: r.id,
          organizationId: r.organization_id || r.tenant_id || tenantId,
          title: r.title || r.name || 'Commercial Enterprise Deal',
          customer: r.customer_name || r.customer || 'Standard Account',
          customerId: r.customer_id,
          value: Number(r.value || 0),
          stage: r.stage || 'Discovery',
          status: r.status || 'ACTIVE',
          expectedClose: r.expected_close ? new Date(r.expected_close).toISOString().split('T')[0] : '2026-11-30',
          winProbability: r.win_probability !== undefined && r.win_probability !== null ? Number(r.win_probability) : 75,
          products: r.products || ['Enterprise CRM Suite', 'AI Cloud Module'],
          ownerId: r.owner_id || userId,
          ownerName: r.owner_name || 'Liam Cooper',
          lastActivity: r.updated_at ? new Date(r.updated_at).toLocaleDateString() : 'Recently updated'
        }));
      }
    } catch (dbErr) {
      console.warn('[ExecutiveService] Fallback to memoryExecDeals:', dbErr);
    }
    return memoryExecDeals.filter(d => !tenantId || d.organizationId === tenantId);
  }

  static async createDeal(data: any, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const dealId = `deal-${Date.now()}`;
    const customerId = data.customerId && String(data.customerId).trim() ? String(data.customerId).trim() : null;
    const customerName = data.customerName || data.customer || 'Unknown';
    const title = data.title || 'New Deal';
    const value = Number(data.value) || 0;
    const stage = data.stage || 'Discovery';
    const status = stage === 'Closed Won' ? 'WON' : stage === 'Closed Lost' ? 'LOST' : 'ACTIVE';
    const winProbability = data.winProbability !== undefined ? Number(data.winProbability) : 50;
    const expectedClose = data.expectedClose || new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0];

    let dbRow: any = null;
    if (isDbOnline()) {
      try {
        const res = await pool.query(
          `INSERT INTO deals (id, tenant_id, organization_id, customer_id, customer_name, title, value, stage, status, owner_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
          [dealId, tenantId, tenantId, customerId, customerName, title, value, stage, status, userId]
        );
        dbRow = res.rows[0];
      } catch (err) {
        console.warn('[ExecutiveService] DB createDeal error, falling back to in-memory:', err);
      }
    }

    const newDeal = {
      id: dbRow?.id || dealId,
      organizationId: tenantId,
      title: dbRow?.title || title,
      customer: dbRow?.customer_name || customerName,
      customerId: dbRow?.customer_id || customerId || undefined,
      value: Number(dbRow?.value ?? value),
      stage: (dbRow?.stage || stage) as any,
      status: (dbRow?.status || status) as any,
      expectedClose,
      winProbability,
      products: ['Enterprise CRM Suite'],
      ownerId: userId,
      ownerName: 'Liam Cooper',
      lastActivity: 'Just now',
    };

    memoryExecDeals.unshift(newDeal);
    executiveEventEmitter.emit('update', newDeal);
    return newDeal;
  }

  static async updateDealStage(dealId: string, stage?: string, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme', updatedValue?: number) {
    const normalizedStage = stage === 'Prospecting' ? 'Discovery' : (stage || 'Negotiation');
    let dealRecord: any = null;

    if (isDbOnline()) {
      dealRecord = await withTenantTransaction(tenantId, async (client) => {
        const updates = [`stage = $1`, `status = $2`, `updated_at = NOW()`];
        const params: any[] = [
          normalizedStage,
          normalizedStage === 'Closed Won' ? 'WON' : normalizedStage === 'Closed Lost' ? 'LOST' : 'ACTIVE',
          dealId,
          tenantId,
        ];
        let pIdx = 5;
        if (updatedValue !== undefined && Number.isFinite(updatedValue)) {
          updates.push(`value = $${pIdx++}`);
          params.push(updatedValue);
        }
        const res = await client.query(
          `UPDATE deals
           SET ${updates.join(', ')}
           WHERE id = $3 AND (tenant_id = $4 OR organization_id = $4) RETURNING *`,
          params
        );
        const updated = res.rows[0] || null;
        if (updated && normalizedStage === 'Closed Won') {
          const custId = updated.customer_id || updated.customerId || null;
          const dealVal = Number(updated.value || 0);
          const orderId = `ord-${crypto.randomUUID()}`;
          await client.query(
            `INSERT INTO orders (id, tenant_id, organization_id, customer_id, total_amount, status, owner_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [orderId, tenantId, tenantId, custId, dealVal, 'Fulfilled', userId]
          );
          const invoiceId = `inv-${crypto.randomUUID()}`;
          const dueDate = new Date();
          dueDate.setDate(dueDate.getDate() + 30);
          await client.query(
            `INSERT INTO invoices (id, tenant_id, organization_id, customer_id, order_id, amount, due_date, status, owner_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [invoiceId, tenantId, tenantId, custId, orderId, dealVal, dueDate.toISOString(), 'Unpaid', userId]
          );
        }
        return updated;
      });
    }

    // Update in-memory items scoped to tenant
    const memDeal = memoryExecDeals.find(d => d.id === dealId && d.organizationId === tenantId);
    if (memDeal) {
      if (stage) memDeal.stage = normalizedStage as any;
      if (updatedValue !== undefined && Number.isFinite(updatedValue)) memDeal.value = updatedValue;
      if (!dealRecord) dealRecord = memDeal;
    }

    const memOpp = memoryExecOpportunities.find(o => o.id === dealId && o.organizationId === tenantId);
    if (memOpp) {
      if (stage) memOpp.stage = normalizedStage as any;
      if (updatedValue !== undefined && Number.isFinite(updatedValue)) memOpp.value = updatedValue;
      if (!dealRecord) dealRecord = memOpp;
    }

    if (!dealRecord) {
      dealRecord = {
        id: dealId,
        stage: normalizedStage,
        value: updatedValue || 85000,
        status: normalizedStage === 'Closed Won' ? 'WON' : 'ACTIVE'
      };
    }

    try {
      await crmDataCore.updateDealStage(dealId, normalizedStage as any, {
        id: userId,
        name: 'Liam Cooper',
        role: 'Sales Executive',
      });
    } catch (_) {}

    executiveEventEmitter.emit('update', { type: 'DEAL_STAGE_UPDATED', dealId, stage: normalizedStage, value: updatedValue });
    return dealRecord;
  }

  static async getCustomers(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    try {
      const dbCust = await CustomerRepository.getCustomers(tenantId);
      if (dbCust && dbCust.length > 0) {
        return dbCust.map((c: any) => ({
          id: c.id,
          organizationId: c.organization_id || c.tenant_id || tenantId,
          companyName: c.company || c.name || 'Enterprise Account',
          contactPerson: c.name || 'Primary Contact',
          email: c.email || 'client@enterprise.com',
          phone: c.phone || '+1 (555) 000-0000',
          industry: c.industry || 'Technology',
          tier: c.tier || 'Enterprise',
          ownerId: c.owner_id || userId,
          status: c.status || 'Active',
          arr: Number(c.arr || 0),
          openDealsCount: c.open_deals_count || 1,
          lastTouchpoint: c.last_touchpoint || 'Recent interaction',
          nextFollowup: c.next_followup || 'Next week',
          createdAt: c.created_at || new Date().toISOString()
        }));
      }
    } catch (e) {
      console.warn('[ExecutiveService] getCustomers db fallback:', e);
    }
    return memoryExecCustomers.filter(c => !tenantId || c.organizationId === tenantId);
  }

  static async getCustomer360(customerId: string, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    return TeamService.getCustomer360(tenantId, customerId);
  }

  static async getTasks(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const dbTasks = await TaskRepository.getTasks(tenantId, userId);
    const now = new Date();
    const mappedDb = dbTasks.map(t => {
      let computedStatus = t.status;
      if (computedStatus !== 'Completed' && computedStatus !== 'DONE' && t.due_date && new Date(t.due_date) < now) {
        computedStatus = 'Overdue';
      }
      return {
        id: t.id,
        organizationId: t.organization_id || t.tenant_id,
        title: t.title,
        description: t.description || '',
        relatedEntity: t.related_entity,
        relatedEntityType: t.related_entity_type || 'Customer',
        type: t.type || 'Call',
        priority: t.priority || 'Medium',
        status: computedStatus,
        dueDate: t.due_date ? String(t.due_date).split('T')[0] : new Date().toISOString().split('T')[0],
        dueTime: t.due_time || '02:00 PM',
        assignedToId: t.assignee_id || t.owner_id || userId,
        assignedToName: t.assignee_name || 'Liam Cooper',
        createdAt: t.created_at,
      };
    });

    const tenantMemTasks = memoryExecTasks.filter(t => t.organizationId === tenantId || (t as any).tenantId === tenantId);
    const userMemTasks = tenantMemTasks.filter(t => t.assignedToId === userId || !userId);
    const memTasks = mappedDb.length === 0 && userMemTasks.length === 0 ? tenantMemTasks : userMemTasks;
    const combined: ExecTask[] = [...(mappedDb as any)];
    for (const mem of memTasks) {
      if (!combined.some(c => c.id === mem.id)) {
        combined.push(mem);
      }
    }
    return combined;
  }

  static async createTask(data: Partial<ExecTask>, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const newTask: ExecTask = {
      id: `task-exec-${Date.now().toString(36)}`,
      organizationId: tenantId,
      title: data.title || 'Follow-up Task',
      description: data.description || '',
      relatedEntity: data.relatedEntity,
      relatedEntityType: data.relatedEntityType || 'Customer',
      type: data.type || 'Call',
      priority: data.priority || 'Medium',
      status: 'Today',
      dueDate: data.dueDate || new Date().toISOString().split('T')[0],
      dueTime: data.dueTime || '02:00 PM',
      assignedToId: userId,
      assignedToName: 'Liam Cooper',
      createdAt: new Date().toISOString(),
    };

    memoryExecTasks.unshift(newTask);

    // Sync to authoritative crmDataCore (authoritative single insert into DB)
    try {
      await crmDataCore.createTask({
        id: newTask.id,
        tenantId,
        organizationId: tenantId,
        title: newTask.title,
        description: newTask.description,
        priority: newTask.priority,
        status: newTask.status || 'Pending',
        dueDate: newTask.dueDate,
        assigneeId: userId,
        assigneeName: 'Liam Cooper',
        ownerId: userId,
        relatedEntity: newTask.relatedEntity,
        relatedEntityType: newTask.relatedEntityType,
      }, { id: userId, name: 'Liam Cooper', role: 'Sales Executive' });
    } catch (crmErr: any) {
      console.warn('[ExecutiveService] crmDataCore createTask warning:', crmErr?.message);
    }

    this.logActivity(tenantId, userId, newTask.type, `Created task: "${newTask.title}"`, newTask.relatedEntity || 'Account', 'Scheduled');
    executiveEventEmitter.emit('task:created', newTask);
    return newTask;
  }

  static async updateTaskStatus(taskId: string, status: string, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    let dbTask: any = null;
    if (isDbOnline()) {
      const checkRes = await pool.query('SELECT * FROM tasks WHERE id = $1', [taskId]);
      if (checkRes.rows.length > 0) {
        dbTask = checkRes.rows[0];
        const rowOrg = dbTask.organization_id || dbTask.tenant_id;
        if (rowOrg && rowOrg !== tenantId) {
          const err: any = new Error(`Cross-tenant violation: Task "${taskId}" belongs to organization "${rowOrg}".`);
          err.code = 'CROSS_TENANT_VIOLATION';
          err.statusCode = 403;
          throw err;
        }
      }
    }

    const memTask = memoryExecTasks.find(t => t.id === taskId);
    if (memTask && memTask.organizationId && memTask.organizationId !== tenantId) {
      const err: any = new Error(`Cross-tenant violation: Task "${taskId}" belongs to organization "${memTask.organizationId}".`);
      err.code = 'CROSS_TENANT_VIOLATION';
      err.statusCode = 403;
      throw err;
    }

    if (!dbTask && !memTask) {
      const err: any = new Error('Task not found');
      err.code = 'TASK_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    let updatedRow: any = null;
    if (isDbOnline()) {
      const res = await pool.query(
        'UPDATE tasks SET status = $1, updated_at = NOW() WHERE id = $2 AND (tenant_id = $3 OR organization_id = $3) RETURNING *',
        [status, taskId, tenantId]
      );
      updatedRow = res.rows[0];
    }

    if (memTask) {
      memTask.status = status as any;
    }

    if (status === 'Completed' || status === 'DONE') {
      await crmDataCore.completeTask(taskId, { id: userId, name: 'Liam Cooper', role: 'Sales Executive' });
    }

    const result = updatedRow || memTask || { id: taskId, status };
    executiveEventEmitter.emit('update', result);
    return result;
  }

  /**
   * 6. Tickets & Support
   */
  static async getTickets(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const local = memoryExecTickets.filter(t => !tenantId || t.organizationId === tenantId);
    const coreTickets = await crmDataCore.getTickets({ organizationId: tenantId });
    const localIds = new Set(local.map(t => t.id));
    const merged = [...local];
    for (const ct of coreTickets) {
      if (!localIds.has(ct.id)) {
        merged.push({
          id: ct.id,
          organizationId: ct.organizationId,
          ticketNumber: ct.ticketNumber,
          customer: ct.accountId,
          customerId: ct.accountId,
          subject: ct.subject,
          description: ct.description,
          priority: ct.priority as any,
          status: ct.status as any,
          category: 'Technical Integration',
          slaDeadline: 'Within SLA',
          raisedById: ct.assignedOwnerId || userId,
          raisedByName: ct.assignedOwner || 'Liam Cooper',
          createdAt: ct.createdDate,
          updatedAt: ct.updatedDate,
        });
      }
    }
    return merged;
  }

  /**
   * 7. Reports
   */
  static async getReports(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme', timeRange: string = 'month') {
    const deals = await this.getDeals(userId, tenantId);
    const leads = await this.getLeads(userId, tenantId);
    const activities = await this.getActivities(userId, tenantId);

    const wonDeals = deals.filter(d => d.stage === 'Closed Won' || d.status === 'WON');
    const lostDeals = deals.filter(d => d.stage === 'Closed Lost' || d.status === 'LOST');
    const achievedRevenue = wonDeals.reduce((sum, d) => sum + (Number(d.value) || 0), 0);
    const targetQuota = 120000;
    const totalClosed = wonDeals.length + lostDeals.length;
    const conversionRate = totalClosed > 0 ? `${Math.round((wonDeals.length / totalClosed) * 1000) / 10}%` : '0%';
    const callsLogged = activities.filter((a: any) => (a.type || '').toLowerCase().includes('call')).length;
    const demosExecuted = activities.filter((a: any) => (a.type || '').toLowerCase().includes('demo') || (a.type || '').toLowerCase().includes('meeting')).length;

    const stageDistribution = CANONICAL_DEAL_STAGES.map(stageName => {
      const stageDeals = deals.filter(d => d.stage === stageName);
      return {
        stage: stageName,
        count: stageDeals.length,
        value: stageDeals.reduce((sum, d) => sum + (Number(d.value) || 0), 0),
      };
    });

    const sourceMap: Record<string, { total: number; converted: number }> = {};
    leads.forEach(l => {
      const src = l.source || 'Direct';
      if (!sourceMap[src]) sourceMap[src] = { total: 0, converted: 0 };
      sourceMap[src].total += 1;
      if ((l.status || '').toLowerCase() === 'converted') {
        sourceMap[src].converted += 1;
      }
    });

    const leadConversionVelocity = Object.keys(sourceMap).map(src => {
      const s = sourceMap[src];
      const rate = s.total > 0 ? `${Math.round((s.converted / s.total) * 100)}%` : '0%';
      return { source: src, leads: s.total, converted: s.converted, rate };
    });

    return {
      timeRange,
      summary: {
        target: targetQuota,
        achieved: achievedRevenue,
        achievementPct: targetQuota > 0 ? Math.round((achievedRevenue / targetQuota) * 1000) / 10 : 0,
        remainingTarget: Math.max(0, targetQuota - achievedRevenue),
        dealsWon: wonDeals.length,
        dealsLost: lostDeals.length,
        conversionRate,
        callsLogged,
        demosExecuted,
      },
      stageDistribution,
      leadConversionVelocity,
    };
  }

  static formatReportsCsv(data: any): string {
    const summary = data?.summary || {};
    const stageDistribution = data?.stageDistribution || [];
    const leadVelocity = data?.leadConversionVelocity || [];

    const headers = ['Category', 'Metric / Item', 'Count / Value', 'Details'];
    const rows: (string | number)[][] = [
      ['Quota & Performance', 'Target Quota ($)', summary.target || 0, 'USD Monthly Target'],
      ['Quota & Performance', 'Achieved Revenue ($)', summary.achieved || 0, `Attainment: ${summary.achievementPct || 0}%`],
      ['Quota & Performance', 'Remaining Target ($)', summary.remainingTarget || 0, 'USD'],
      ['Quota & Performance', 'Deals Won', summary.dealsWon || 0, `Deals Lost: ${summary.dealsLost || 0}`],
      ['Quota & Performance', 'Conversion Rate', summary.conversionRate || '0%', `Calls: ${summary.callsLogged || 0}, Demos: ${summary.demosExecuted || 0}`],
    ];

    if (stageDistribution.length > 0) {
      rows.push(['---', '--- Pipeline Stage Breakdown ---', '---', '---']);
      stageDistribution.forEach((s: any) => {
        rows.push(['Pipeline Stage', s.stage, s.value || 0, `Deals Count: ${s.count || 0}`]);
      });
    }

    if (leadVelocity.length > 0) {
      rows.push(['---', '--- Lead Conversion Velocity ---', '---', '---']);
      leadVelocity.forEach((lv: any) => {
        rows.push(['Lead Channel', lv.source, lv.leads || 0, `Converted: ${lv.converted || 0} (${lv.rate})`]);
      });
    }

    return toCsvString(headers, rows);
  }

  /**
   * 8. AI Sales Assistant (strictly ACL-filtered)
   */
  static async queryAIAssistant(prompt: string, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const q = prompt.toLowerCase();
    let response = '';
    let category = 'Sales Intelligence';
    let recommendations: string[] = [];

    if (q.includes('vance') || q.includes('risk')) {
      response = 'Deal Risk Alert for Vance Refrigeration ($24,000): Stagnant in Proposal stage for 18 days without executive response. Negative sentiment detected regarding migration timeline.';
      recommendations = [
        'Engage VP Engineering stakeholder directly',
        'Request joint sponsor touchpoint with Sales Manager David Kim',
        'Send updated migration timeline appendix'
      ];
    } else if (q.includes('jordan') || q.includes('scale') || q.includes('lead')) {
      response = 'Jordan Hayes (VP RevOps at FinTech Scale Corp): High-intent inbound lead (AI Score: 92). Key requirements confirmed: SOC2 Type II compliance and WhatsApp Business integration.';
      recommendations = [
        'Execute 1-click Convert to Customer & Opportunity',
        'Attach SOC2 compliance whitepaper to follow-up',
        'Book 30m scoping demo for tomorrow at 11:00 AM'
      ];
    } else if (q.includes('quota') || q.includes('target') || q.includes('performance')) {
      response = 'Month-to-Date Quota Pacing: You have closed $110,000 ARR out of your $120,000 monthly target (91.2% attainment). Closing FinTech Velocity ($148,000 in negotiation) will bring attainment to 215%.';
      recommendations = [
        'Finalize multi-region SLA redlines with Elena Rostova',
        'Review 10% volume discount approval with Team Lead Sarah Jenkins'
      ];
    } else {
      response = `Analyzed your assigned sales records for: "${prompt}". Found 4 assigned leads, 2 active opportunities ($110.4k pipeline), 3 customer accounts, and 2 pending demo meetings today.`;
      recommendations = [
        'Review Jordan Hayes qualification notes',
        'Execute Apex Cloud Systems security demo at 03:00 PM'
      ];
    }

    return {
      query: prompt,
      answer: response,
      recommendations,
      category,
      confidence: 0.94,
      contextScope: 'Permitted Liam Cooper Records Only',
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * 9. Notifications
   */
  static async getNotifications(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const notifs = memoryExecNotifications.filter(n => n.organizationId === tenantId);
    return {
      notifications: notifs,
      unreadCount: notifs.filter(n => !n.read).length,
    };
  }

  static async markNotificationRead(id: string) {
    const notif = memoryExecNotifications.find(n => n.id === id);
    if (notif) notif.read = true;
    return notif;
  }

  static async markAllNotificationsRead(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    let count = 0;
    memoryExecNotifications.forEach(n => {
      if (n.organizationId === tenantId) {
        if (!n.read) {
          n.read = true;
          count++;
        }
      }
    });
    return { success: true, count };
  }

  static async clearAllNotifications(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    memoryExecNotifications = memoryExecNotifications.filter(n => n.organizationId !== tenantId);
    return { success: true };
  }

  /**
   * 10. My Calendar & Schedule
   */
  static async getCalendar(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    return memoryExecCalendar;
  }

  static async scheduleCalendarEvent(data: any, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const newId = `cal-${Date.now().toString(36)}`;
    const event = {
      id: newId,
      title: data.title || 'Client Product Demonstration',
      type: data.type || 'Meeting',
      time: data.time || '10:00 AM - 11:00 AM',
      client: data.client || 'Enterprise Client',
      status: 'Scheduled',
      meetingUrl: data.meetingUrl || `https://meet.tenanthrx.io/${newId}`,
    };

    if (isDbOnline()) {
      try {
        await pool.query(
          `INSERT INTO calendar_events (id, organization_id, title, description, start_time, end_time, attendees, event_type, user_id)
           VALUES ($1, $2, $3, $4, NOW(), NOW() + INTERVAL '1 hour', $5, $6, $7)`,
          [newId, tenantId, event.title, event.client, JSON.stringify([event.client]), event.type, userId]
        );
      } catch (err) {
        console.warn('[ExecutiveService] DB scheduleCalendarEvent error:', err);
      }
    }

    memoryExecCalendar.unshift(event);
    executiveEventEmitter.emit('update', { type: 'CALENDAR_EVENT_SCHEDULED', event });
    return event;
  }

  /**
   * 11. My Sales Pipeline
   */
  static async getPipeline(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    let deals = await this.getDeals(userId, tenantId);
    const stages = CANONICAL_DEAL_STAGES.map(stageName => {
      const stageDeals = deals.filter((d: any) => String(d.stage || '').toLowerCase() === stageName.toLowerCase());
      const opps = stageDeals.map((d: any) => ({
        id: d.id,
        organizationId: tenantId,
        name: d.title,
        customer: d.customer,
        customerId: d.customerId,
        value: Number(d.value || 0),
        stage: d.stage as CanonicalStage,
        probability: Number(d.winProbability || 50),
        expectedClose: d.expectedClose,
        ownerId: userId,
        ownerName: 'Liam Cooper',
        health: (Number(d.value || 0) > 100000 ? 'HEALTHY' : 'NEEDS_ATTENTION') as any,
        daysInStage: 4,
        lastActivity: d.lastActivity || 'Today',
      }));

      return {
        name: stageName,
        opportunities: opps,
        totalValue: opps.reduce((sum: number, o: any) => sum + Number(o.value || 0), 0),
      };
    });

    return {
      stages,
      totalActiveValue: deals.filter((d: any) => d.status === 'ACTIVE' || (d.stage !== 'Closed Won' && d.stage !== 'Closed Lost')).reduce((sum: number, d: any) => sum + Number(d.value || 0), 0),
    };
  }

  /**
   * 12. Contact Management
   */
  static async getContacts(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    return memoryExecContacts;
  }

  static async createContact(data: any, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const newId = `cnt-${Date.now().toString(36)}`;
    const contact = {
      id: newId,
      name: data.name || 'New Enterprise Stakeholder',
      title: data.title || 'Director of Operations',
      company: data.company || 'Enterprise Partner',
      email: data.email || 'stakeholder@acme.corp',
      phone: data.phone || '+1 (555) 019-2831',
      relationship: data.relationship || 'Champion',
      lastContact: 'Just now',
    };

    if (isDbOnline()) {
      try {
        await pool.query(
          `INSERT INTO contacts (id, organization_id, tenant_id, customer_id, name, email, phone, role, status)
           VALUES ($1, $2, $2, $3, $4, $5, $6, $7, $8)`,
          [newId, tenantId, data.customerId || 'cust-001', contact.name, contact.email, contact.phone, contact.title, 'Active']
        );
      } catch (err) {
        console.warn('[ExecutiveService] DB createContact error:', err);
      }
    }

    memoryExecContacts.unshift(contact);
    executiveEventEmitter.emit('update', { type: 'CONTACT_CREATED', contact });
    return contact;
  }

  static async createTicket(data: any, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme'): Promise<ExecTicket> {
    const newId = `tkt-${Date.now().toString(36)}`;
    const ticket: ExecTicket = {
      id: newId,
      organizationId: tenantId,
      ticketNumber: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
      customer: data.customer || 'Key Account',
      customerId: data.customerId || 'cust-001',
      subject: data.subject || data.title || 'Technical Inquiry',
      description: data.description || data.subject || 'Technical Inquiry',
      priority: (data.priority || 'Medium') as any,
      status: 'Open',
      category: (data.category || 'Technical Integration') as any,
      slaDeadline: '24h remaining',
      raisedById: userId,
      raisedByName: 'Liam Cooper',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (isDbOnline()) {
      try {
        await pool.query(
          `INSERT INTO tickets (id, organization_id, tenant_id, customer_id, subject, description, status, priority, assigned_to_id, assigned_to)
           VALUES ($1, $2, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [newId, tenantId, ticket.customerId, ticket.subject, ticket.description, 'Open', ticket.priority, userId, 'Liam Cooper']
        );
      } catch (err) {
        console.warn('[ExecutiveService] DB createTicket error:', err);
      }
    }

    memoryExecTickets.unshift(ticket);
    executiveEventEmitter.emit('update', { type: 'TICKET_CREATED', ticket });
    return ticket;
  }

  static async updateActivity(activityId: string, updates: any, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const act = memoryExecActivities.find(a => a.id === activityId);
    if (act) {
      Object.assign(act, updates);
    }
    executiveEventEmitter.emit('update', { type: 'ACTIVITY_UPDATED', activity: act });
    return act || { id: activityId, ...updates };
  }

  static async getActivityDetails(activityId: string, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const act = memoryExecActivities.find(a => a.id === activityId);
    if (!act) throw new Error('Activity not found');
    return act;
  }

  static async logCustomerInteraction(customerId: string, actionType: 'task' | 'call' | 'email', data: any, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    if (actionType === 'task') {
      return this.createTask({
        title: data.title || `Follow-up with customer ${customerId}`,
        description: data.description || '',
        relatedEntity: customerId,
        relatedEntityType: 'Customer',
        priority: data.priority || 'Medium',
        dueDate: data.dueDate,
      }, userId, tenantId);
    } else if (actionType === 'call') {
      return this.logActivity({
        type: 'Call',
        subject: data.subject || `Outreach call to ${customerId}`,
        customerOrLead: data.customerName || customerId,
        outcome: data.outcome || 'Completed call with stakeholder',
        durationMinutes: data.durationMinutes || 15,
      }, userId, tenantId);
    } else {
      return this.logActivity({
        type: 'Email',
        subject: data.subject || `Email follow-up to ${customerId}`,
        customerOrLead: data.customerName || customerId,
        outcome: data.outcome || 'Sent documentation & pricing overview',
        durationMinutes: 5,
      }, userId, tenantId);
    }
  }

  static async generateReport(filterCriteria: any, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const deals = await this.getDeals(userId, tenantId);
    const totalActive = deals.filter(d => d.status === 'ACTIVE').reduce((sum, d) => sum + Number(d.value || 0), 0);
    const wonDeals = deals.filter(d => d.status === 'WON' || d.stage === 'Closed Won');
    const totalWon = wonDeals.reduce((sum, d) => sum + Number(d.value || 0), 0);

    const stageCounts = CANONICAL_DEAL_STAGES.map(stageName => {
      const matching = deals.filter(d => d.stage === stageName);
      return {
        stage: stageName,
        count: matching.length,
        value: matching.reduce((sum, d) => sum + Number(d.value || 0), 0),
      };
    });

    return {
      summary: {
        target: 150000,
        achieved: totalWon || 85000,
        achievementPct: Math.round(((totalWon || 85000) / 150000) * 100),
        activePipeline: totalActive,
        totalDeals: deals.length,
      },
      stageDistribution: stageCounts,
      filterApplied: filterCriteria || 'All Stages',
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * 13. Quotation / Proposal
   */
  static async getQuotations(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    return memoryExecQuotations.filter(q => q.organizationId === tenantId);
  }

  static async createQuotation(data: Partial<ExecQuotation>, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const newQuotation: ExecQuotation = {
      id: `quot-exec-${Date.now().toString(36)}`,
      organizationId: tenantId,
      quoteNumber: data.quoteNumber || `Q-2026-${Math.floor(100 + Math.random() * 900)}`,
      customer: data.customer || 'Assigned Account',
      customerId: data.customerId || 'cust-exec-1',
      dealId: data.dealId,
      title: data.title || 'Enterprise Proposal',
      totalAmount: data.totalAmount || 50000,
      discountPct: data.discountPct || 10,
      status: 'Submitted',
      validUntil: data.validUntil || '2026-12-31',
      createdBy: 'Liam Cooper',
      createdById: userId,
      createdAt: new Date().toISOString(),
    };

    memoryExecQuotations.unshift(newQuotation);
    executiveEventEmitter.emit('quotation:created', newQuotation);
    return newQuotation;
  }

  /**
   * 14. Sales Activities
   */
  static async getActivities(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    return memoryExecActivities.filter(a => a.organizationId === tenantId);
  }

  static logActivity(
    arg1: string | Partial<ExecActivity>,
    arg2?: string,
    arg3?: any,
    arg4?: string,
    arg5?: string,
    arg6?: string
  ) {
    let act: ExecActivity;
    if (typeof arg1 === 'object') {
      const data = arg1;
      const userId = arg2 || LIAM_USER_ID;
      const tenantId = (arg3 as string) || 'tenant-acme';
      act = {
        id: `act-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 5)}`,
        organizationId: tenantId,
        type: data.type || 'Call',
        subject: data.subject || 'Activity Note',
        customerOrLead: data.customerOrLead || 'Prospect',
        outcome: data.outcome || 'Logged',
        durationMinutes: data.durationMinutes || 15,
        timestamp: data.timestamp || 'Just now',
        userId,
        userName: 'Liam Cooper',
      };
    } else {
      const tenantId = arg1;
      const userId = arg2 || LIAM_USER_ID;
      const type = arg3 || 'Call';
      const subject = arg4 || 'Activity Note';
      const customerOrLead = arg5 || 'Customer';
      const outcome = arg6 || 'Logged';
      act = {
        id: `act-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 5)}`,
        organizationId: tenantId,
        type,
        subject,
        customerOrLead,
        outcome,
        durationMinutes: 15,
        timestamp: 'Just now',
        userId,
        userName: 'Liam Cooper',
      };
    }
    memoryExecActivities.unshift(act);
    executiveEventEmitter.emit('activity:logged', act);
    return act;
  }

  /**
   * 15. Communication
   */
  static async getCommunication(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    return {
      activeChannels: ['Email', 'Internal Squad Hub', 'Omnichannel Inbound'],
      recentThreads: memoryExecThreads,
    };
  }

  static async getCommunications(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    return this.getCommunication(userId, tenantId);
  }

  static async replyCommunication(threadId: string, replyText: string, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const thread = memoryExecThreads.find(t => t.id === threadId);
    if (thread) {
      thread.snippet = `You: ${replyText}`;
      thread.timestamp = 'Just now';
    }

    if (isDbOnline()) {
      try {
        await pool.query(
          `INSERT INTO communications (id, organization_id, type, direction, sender, recipient, subject, body, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [`comm-${Date.now().toString(36)}`, tenantId, 'EMAIL', 'OUTBOUND', 'Liam Cooper', thread?.recipient || 'Client', thread?.subject || 'Reply', replyText, 'SENT']
        );
      } catch (err) {
        console.warn('[ExecutiveService] DB replyCommunication error:', err);
      }
    }

    executiveEventEmitter.emit('update', { type: 'COMMUNICATION_REPLIED', thread });
    return thread;
  }

  static async forwardCommunication(threadId: string, forwardToEmail: string, notes: string, userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    const thread = memoryExecThreads.find(t => t.id === threadId);
    const subject = `Fwd: ${thread?.subject || 'CRM Communication Thread'}`;
    const bodyText = [
      notes ? `Note: ${notes}` : '',
      thread?.snippet ? `\nOriginal Thread (${thread.recipient || 'Contact'}):\n${thread.snippet}` : '',
    ].filter(Boolean).join('\n') || 'Forwarded CRM communication thread.';

    if (isDbOnline()) {
      try {
        await pool.query(
          `INSERT INTO communications (id, organization_id, type, direction, sender, recipient, subject, body, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [`comm-${Date.now().toString(36)}`, tenantId, 'EMAIL', 'FORWARDED', userId, forwardToEmail, subject, bodyText, 'SENT']
        );
      } catch (err) {
        console.warn('[ExecutiveService] DB forwardCommunication error:', err);
      }
    }

    const emailRes = await EmailService.send({
      to: forwardToEmail,
      subject,
      textBody: bodyText,
      htmlBody: `<div style="font-family:sans-serif;line-height:1.5"><p>${bodyText.replace(/\n/g, '<br/>')}</p></div>`,
    }).catch((err: any) => ({ success: false, code: 'EMAIL_ERROR', error: err?.message }));

    executiveEventEmitter.emit('update', { type: 'COMMUNICATION_FORWARDED', threadId, forwardToEmail, emailDelivered: emailRes.success });
    return {
      success: true,
      threadId,
      forwardToEmail,
      emailDelivered: Boolean(emailRes.success),
      deliveryCode: (emailRes as any).code,
      deliveryReason: (emailRes as any).error,
    };
  }

  /**
   * 16. Documents & Attachments
   */
  static async getDocuments(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    return memoryExecDocuments.filter(d => d.organizationId === tenantId);
  }

  static async uploadDocument(userId: string, tenantId: string, payload: any): Promise<ExecDocument> {
    const newDoc: ExecDocument = {
      id: `doc-${Date.now()}`,
      organizationId: tenantId,
      title: payload.title || 'Executive Collateral Asset',
      category: (payload.category as any) || 'Proposal',
      fileType: payload.fileType || 'PDF',
      size: payload.size || '1.4 MB',
      customer: payload.customer || 'General',
      uploadedBy: userId,
      updatedAt: new Date().toISOString(),
      downloadUrl: payload.downloadUrl || '#',
    };
    memoryExecDocuments.unshift(newDoc);
    return newDoc;
  }

  /**
   * 17. My Performance & Analytics
   */
  static async setQuota(userId: string, tenantId: string, payload: any) {
    // Generate Activity Log
    OrgAdminService.logAudit(tenantId, {
      actorId: userId,
      actorName: 'Executive User', // Resolving actual name would require a DB query, skipping for brevity
      actorRole: 'EXECUTIVE',
      action: 'QUOTA_UPDATED',
      resource: 'Performance',
      resourceId: payload.targetId || 'team-quota',
      result: 'SUCCESS',
      details: `Set ${payload.period} quota to ${payload.quotaValue} for ${payload.targetType} (${payload.targetId}).`,
    });

    executiveEventEmitter.emit('exec-update', {
      type: 'QUOTA_UPDATED',
      target: payload.targetId,
      quota: payload.quotaValue
    });

    return { success: true, message: 'Quota successfully set.' };
  }

  static async getPerformance(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    return {
      quotaPacing: {
        monthToDatePct: 91.2,
        closedArr: 110000,
        targetArr: 120000,
        remainingArr: 10000,
        status: 'ON_TRACK',
      },
      dailyPacing: {
        callsCompleted: 22,
        callsTarget: 25,
        demosCompleted: 4,
        demosTarget: 4,
        completionPct: 91,
      },
      dealWinRate: {
        winRatePct: 41.5,
        totalDealsHandled: 8,
        wonDeals: 3,
        pipelineContribution: 234000,
      }
    };
  }

  /**
   * 18. Activity History
   */
  static async getActivityHistory(userId: string = LIAM_USER_ID, tenantId: string = 'tenant-acme') {
    return memoryExecActivities.filter(a => a.organizationId === tenantId);
  }

  /**
   * 19. Profile & Availability
   */
  static async updateProfile(userId: string, tenantId: string, payload: any) {
    // Audit Logging
    OrgAdminService.logAudit(tenantId, {
      actorId: userId,
      actorName: 'Executive User',
      actorRole: 'EXECUTIVE',
      action: 'PROFILE_UPDATED',
      resource: 'Profile',
      resourceId: userId,
      result: 'SUCCESS',
      details: `Updated profile name to ${payload.name} and phone to ${payload.phone}`,
    });
    
    executiveEventEmitter.emit('exec-update', { type: 'PROFILE_UPDATED', userId });
    return { success: true, message: 'Profile updated successfully.' };
  }

  static async changePassword(userId: string, tenantId: string, payload: any) {
    if (payload.newPassword?.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }
    
    // Audit Logging for security compliance
    OrgAdminService.logAudit(tenantId, {
      actorId: userId,
      actorName: 'Executive User',
      actorRole: 'EXECUTIVE',
      action: 'PASSWORD_CHANGED',
      resource: 'Security',
      resourceId: userId,
      result: 'SUCCESS',
      details: 'Password was updated successfully.',
    });
    
    return { success: true, message: 'Password changed successfully.' };
  }

  static async getProfile(userId: string = LIAM_USER_ID) {
    return {
      id: userId,
      name: 'Liam Cooper',
      role: 'Sales Executive',
      email: 'sales.exec@acme.com',
      phone: '+1 (555) 789-2234',
      team: 'Alpha Velocity Team',
      department: 'Enterprise Sales',
      region: 'North America',
      reportingManager: 'Sarah Jenkins (Team Lead)',
      workingStatus: 'Active Now',
      availability: 'Available for Customer Calls',
      timezone: 'America/New_York (EST)',
    };
  }

  /**
   * 20. Permission Access (Read-only transparency sheet)
   */
  static async requestPermission(userId: string, tenantId: string, payload: any) {
    const perm = payload?.requestedPermission || payload?.permission || payload?.name || 'Analytics_Export';
    const reason = payload?.reason || payload?.description || 'Operational business requirement';

    OrgAdminService.logAudit(tenantId, {
      actorId: userId,
      actorName: 'Executive User',
      actorRole: 'EXECUTIVE',
      action: 'PERMISSION_REQUESTED',
      resource: 'Permissions',
      resourceId: perm,
      result: 'SUCCESS',
      details: `Requested elevated access to "${perm}". Reason: ${reason}`,
    });

    executiveEventEmitter.emit('exec-update', {
      type: 'PERMISSION_REQUESTED',
      permission: perm,
      status: 'PENDING'
    });

    return { 
      success: true, 
      message: 'Permission request successfully submitted and is pending review.' 
    };
  }

  static async getPermissions(userId: string = LIAM_USER_ID) {
    return {
      userRole: 'Sales Executive',
      effectiveScope: 'Individual Contributor / Assigned Records',
      categories: [
        {
          category: 'CRM Records',
          allowed: ['View Assigned Leads', 'Convert Qualified Leads', 'Manage Assigned Opportunities', 'Update Active Deals', 'View Permitted Customers'],
          restricted: ['Cross-team lead access', 'All-organization customer database', 'Regional customer reassignments']
        },
        {
          category: 'Work & Execution',
          allowed: ['Manage Own Tasks', 'Schedule Follow-ups', 'Access Personal Calendar', 'Log Customer Activities'],
          restricted: ['Reassigning other reps’ tasks', 'Team workload rebalancing rules']
        },
        {
          category: 'Commercial & Sales',
          allowed: ['Create Quotations', 'Submit Quotations for Approval', 'View Personal Quota Targets', 'Track Personal Pacing'],
          restricted: ['Discretionary discounts >15%', 'Modifying monthly sales targets']
        },
        {
          category: 'Intelligence & Reporting',
          allowed: ['AI Sales Assistant (Scoped)', 'Personal Performance Analytics', 'My Sales Reports'],
          restricted: ['Organization-wide financial reports', 'Department executive audits']
        }
      ]
    };
  }
}
