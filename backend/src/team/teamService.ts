import { pool, isDbOnline } from '../db/client.js';
import { EventEmitter } from 'events';
import { crmDataCore } from '../core/crmDataCore.js';
import { toCsvString } from '../security/exportHelper.js';

// Real-Time Event Emitter for Team Lead SSE updates
export const teamEventEmitter = new EventEmitter();
teamEventEmitter.setMaxListeners(100);

// ==============================================================================
// Domain Interfaces
// ==============================================================================

export interface SquadMember {
  id: string;
  name: string;
  role: string;
  email: string;
  status: 'Active Now' | 'On Call' | 'In Meeting' | 'Offline';
  callsToday: number;
  callsTarget: number;
  meetings: number;
  tasksPending: number;
  performancePct: number;
  activeDealsCount: number;
  activeLeadsCount: number;
  avatarUrl?: string;
}

export interface SquadTask {
  id: string;
  organizationId: string;
  teamName: string;
  title: string;
  description: string;
  assignedTo: string;
  assignedToId: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'Pending' | 'In Progress' | 'Completed' | 'Overdue';
  dueDate: string;
  category: 'Follow-up' | 'Demo Preparation' | 'Quotation Review' | 'Outreach Sprint' | 'Contract Followup';
  dealRelated?: string;
  checklist: { id: string; text: string; completed: boolean }[];
  createdAt: string;
  updatedAt: string;
}

export interface SquadLead {
  id: string;
  organizationId: string;
  teamName: string;
  company: string;
  contactPerson: string;
  email: string;
  phone: string;
  source: string;
  status: 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Negotiation';
  assignedRep: string;
  assignedRepId: string;
  score: number;
  estimatedValue: number;
  lastContact: string;
  nextAction: string;
  createdAt: string;
}

export interface SquadDeal {
  id: string;
  organizationId: string;
  teamName: string;
  title: string;
  customer: string;
  value: number;
  stage: 'Discovery' | 'Proposal' | 'Negotiation' | 'Contract' | 'Closed Won' | 'Closed Lost';
  probability: number;
  expectedClose: string;
  assignedRep: string;
  assignedRepId: string;
  health: 'HEALTHY' | 'NEEDS_ATTENTION' | 'STALLED';
  riskScore: number;
  daysInStage: number;
}

export interface SquadFollowup {
  id: string;
  organizationId: string;
  teamName: string;
  customerName: string;
  contactPerson: string;
  assignedRep: string;
  assignedRepId: string;
  dueDate: string;
  status: 'Due Today' | 'Overdue' | 'Upcoming' | 'Completed';
  priority: 'High' | 'Medium' | 'Low';
  channel: 'Phone' | 'Email' | 'In-Person' | 'Video Call';
  objective: string;
  notes?: string;
  lastTouchDate: string;
}

export interface SquadEscalation {
  id: string;
  organizationId: string;
  teamName: string;
  type: 'Deal Resistance' | 'Workload Bottleneck' | 'High-Tier Discount' | 'Executive Access Required';
  title: string;
  description: string;
  dealOrAccountId?: string;
  dealTitle?: string;
  dealValue?: number;
  submittedBy: string;
  escalatedTo: string; // 'David Kim (sales.mgr@acme.com)'
  priority: 'Critical' | 'High' | 'Medium';
  status: 'Pending Review' | 'Accepted' | 'In Progress' | 'Resolved' | 'Rejected';
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SquadApproval {
  id: string;
  organizationId: string;
  teamName: string;
  type: 'Special Discount' | 'PTO Request' | 'Deal Stage Override' | 'Expense Reimbursement';
  requesterName: string;
  requesterId: string;
  title: string;
  details: string;
  amountOrDays?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Escalated to Sales Manager';
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewerNotes?: string;
}

export interface SquadCalendarEvent {
  id: string;
  organizationId: string;
  teamName: string;
  title: string;
  type: 'Client Demo' | 'Squad Standup' | '1-on-1 Coaching' | 'Pipeline Review';
  startTime: string;
  endTime: string;
  attendees: string[];
  repAssigned: string;
  clientName?: string;
  meetingLink?: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
}

export interface SquadCommunicationMessage {
  id: string;
  organizationId: string;
  teamName: string;
  senderName: string;
  senderRole: string;
  senderId: string;
  content: string;
  timestamp: string;
  isAnnouncement?: boolean;
  pinned?: boolean;
}

export interface SquadAuditLog {
  id: string;
  organizationId: string;
  teamName: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetEntity: string;
  targetId: string;
  details: string;
  ipAddress: string;
  timestamp: string;
}

export interface SquadDocument {
  id: string;
  organizationId: string;
  teamName: string;
  title: string;
  category: 'Battlecard' | 'Playbook' | 'Template' | 'Pricing' | 'Compliance';
  fileType: string;
  size: string;
  uploadedBy: string;
  updatedAt: string;
  downloadUrl: string;
}

export interface SquadNotification {
  id: string;
  organizationId: string;
  teamName: string;
  userId?: string;
  title: string;
  message: string;
  type: 'warning' | 'info' | 'success' | 'urgent';
  read: boolean;
  createdAt: string;
  actionUrl?: string;
}

// ==============================================================================
// In-Memory Seed State for Alpha Velocity Team
// ==============================================================================

let memorySquadMembers: SquadMember[] = [
  {
    id: 'u-liam',
    name: 'Liam Cooper',
    role: 'Sales Executive',
    email: 'liam.c@acme.com',
    status: 'Active Now',
    callsToday: 22,
    callsTarget: 25,
    meetings: 4,
    tasksPending: 2,
    performancePct: 91,
    activeDealsCount: 5,
    activeLeadsCount: 9,
  },
  {
    id: 'u-8',
    name: 'Nisha Patel',
    role: 'BDE (Outreach)',
    email: 'nisha.p@acme.com',
    status: 'On Call',
    callsToday: 25,
    callsTarget: 25,
    meetings: 3,
    tasksPending: 1,
    performancePct: 96,
    activeDealsCount: 3,
    activeLeadsCount: 11,
  },
];

let memorySquadTasks: SquadTask[] = [
  {
    id: 'task-101',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'FinTech Velocity Inc. - Custom RFP Pricing Review',
    description: 'Prepare multi-year subscription tier proposal with 12% enterprise tier pricing structure.',
    assignedTo: 'Liam Cooper',
    assignedToId: 'u-liam',
    priority: 'Critical',
    status: 'In Progress',
    dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    category: 'Quotation Review',
    dealRelated: 'Enterprise CRM Migration & AI Rollout',
    checklist: [
      { id: 'chk-1', text: 'Confirm user seat tier counts (450 seats)', completed: true },
      { id: 'chk-2', text: 'Verify multi-region latency SLA commitment', completed: true },
      { id: 'chk-3', text: 'Obtain Team Lead discount sign-off', completed: false }
    ],
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'task-102',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Apex Cloud Systems - Executive Demo Deck Preparation',
    description: 'Align product demo slides with customer security architect questions regarding SOC2 Type II.',
    assignedTo: 'Liam Cooper',
    assignedToId: 'u-liam',
    priority: 'High',
    status: 'Pending',
    dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    category: 'Demo Preparation',
    dealRelated: 'Global Omnichannel Support & RAG License',
    checklist: [
      { id: 'chk-4', text: 'Review compliance appendix', completed: true },
      { id: 'chk-5', text: 'Rehearse live latency benchmark demo', completed: false }
    ],
    createdAt: new Date(Date.now() - 3600000 * 18).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'task-103',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Outbound Cold Prospecting - Healthcare Tech Sector',
    description: 'Execute targeted outreach cadence to 15 chief medical information officers across North America.',
    assignedTo: 'Nisha Patel',
    assignedToId: 'u-8',
    priority: 'Medium',
    status: 'In Progress',
    dueDate: new Date().toISOString().split('T')[0],
    category: 'Outreach Sprint',
    checklist: [
      { id: 'chk-6', text: 'Personalize email cadence intros', completed: true },
      { id: 'chk-7', text: 'Log 25 phone discovery touches', completed: true },
      { id: 'chk-8', text: 'Book 2 qualification calls', completed: false }
    ],
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'task-104',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'BioHealth Labs - Overdue Contract Redline Follow-up',
    description: 'Reach out to legal team regarding indemnity clauses in annual enterprise cloud agreement.',
    assignedTo: 'Liam Cooper',
    assignedToId: 'u-liam',
    priority: 'Critical',
    status: 'Overdue',
    dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    category: 'Contract Followup',
    dealRelated: 'BioHealth Analytics Suite',
    checklist: [
      { id: 'chk-9', text: 'Follow up with legal counsel Elena', completed: true },
      { id: 'chk-10', text: 'Coordinate joint call with Sales Manager David Kim', completed: false }
    ],
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'task-105',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Weekly Cadence Hygiene & CRM Stage Audits',
    description: 'Verify all call logs, meeting notes, and expected close dates are up to date before weekly standup.',
    assignedTo: 'Sarah Jenkins',
    assignedToId: 'u-sarah',
    priority: 'Medium',
    status: 'Completed',
    dueDate: new Date().toISOString().split('T')[0],
    category: 'Follow-up',
    checklist: [
      { id: 'chk-11', text: 'Audit Liam pipeline timestamps', completed: true },
      { id: 'chk-12', text: 'Audit Nisha outbound qualification notes', completed: true }
    ],
    createdAt: new Date(Date.now() - 3600000 * 30).toISOString(),
    updatedAt: new Date().toISOString(),
  }
];

let memorySquadLeads: SquadLead[] = [
  {
    id: 'lead-av-1',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    company: 'FinTech Velocity Inc.',
    contactPerson: 'Elena Rostova',
    email: 'erostova@fintechvel.com',
    phone: '+1 (555) 902-3341',
    source: 'Inbound Webform',
    status: 'Negotiation',
    assignedRep: 'Liam Cooper',
    assignedRepId: 'u-liam',
    score: 94,
    estimatedValue: 148000,
    lastContact: 'Today, 11:30 AM',
    nextAction: 'Finalize multi-region SLA appendix',
    createdAt: new Date(Date.now() - 86400000 * 14).toISOString(),
  },
  {
    id: 'lead-av-2',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    company: 'Apex Cloud Systems',
    contactPerson: 'David Chen',
    email: 'dchen@apexcloud.io',
    phone: '+1 (555) 234-8901',
    source: 'Executive Referral',
    status: 'Proposal',
    assignedRep: 'Liam Cooper',
    assignedRepId: 'u-liam',
    score: 92,
    estimatedValue: 86000,
    lastContact: 'Yesterday, 3:45 PM',
    nextAction: 'Deliver technical security architecture slide',
    createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
  },
  {
    id: 'lead-av-3',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    company: 'Quantum Logistics Global',
    contactPerson: 'Marcus Thorne',
    email: 'm.thorne@quantumlog.com',
    phone: '+1 (555) 781-9922',
    source: 'Outbound Cold Email',
    status: 'Qualified',
    assignedRep: 'Nisha Patel',
    assignedRepId: 'u-8',
    score: 87,
    estimatedValue: 65000,
    lastContact: 'Today, 2:15 PM',
    nextAction: 'Schedule product demo with VP Supply Chain',
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: 'lead-av-4',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    company: 'BioHealth Labs',
    contactPerson: 'Dr. Aris Thorne',
    email: 'athorne@biohealthlabs.org',
    phone: '+1 (555) 412-0089',
    source: 'Webinar Attendee',
    status: 'Contacted',
    assignedRep: 'Nisha Patel',
    assignedRepId: 'u-8',
    score: 79,
    estimatedValue: 52000,
    lastContact: 'Today, 9:20 AM',
    nextAction: 'Send compliance whitepaper and follow up by phone',
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 'lead-av-5',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    company: 'Vanguard Retail Tech',
    contactPerson: 'Claire Bennett',
    email: 'cbennett@vanguardrt.com',
    phone: '+1 (555) 673-8812',
    source: 'Inbound Chatbot',
    status: 'New',
    assignedRep: 'Nisha Patel',
    assignedRepId: 'u-8',
    score: 82,
    estimatedValue: 48000,
    lastContact: 'Today, 1:00 PM',
    nextAction: 'Initial discovery qualification call',
    createdAt: new Date().toISOString(),
  }
];

let memorySquadDeals: SquadDeal[] = [
  {
    id: 'deal-av-1',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Enterprise CRM Migration & AI Rollout',
    customer: 'FinTech Velocity Inc.',
    value: 148000,
    stage: 'Negotiation',
    probability: 85,
    expectedClose: '2026-10-31',
    assignedRep: 'Liam Cooper',
    assignedRepId: 'u-liam',
    health: 'HEALTHY',
    riskScore: 8,
    daysInStage: 6,
  },
  {
    id: 'deal-av-2',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Global Omnichannel Support & RAG License',
    customer: 'Apex Cloud Systems',
    value: 86000,
    stage: 'Proposal',
    probability: 70,
    expectedClose: '2026-11-15',
    assignedRep: 'Liam Cooper',
    assignedRepId: 'u-liam',
    health: 'NEEDS_ATTENTION',
    riskScore: 18,
    daysInStage: 12,
  },
  {
    id: 'deal-av-3',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Fleet Tracking & Telemetry Intelligence',
    customer: 'Quantum Logistics Global',
    value: 65000,
    stage: 'Discovery',
    probability: 50,
    expectedClose: '2026-11-30',
    assignedRep: 'Nisha Patel',
    assignedRepId: 'u-8',
    health: 'HEALTHY',
    riskScore: 10,
    daysInStage: 4,
  }
];

let memorySquadFollowups: SquadFollowup[] = [
  {
    id: 'flw-01',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    customerName: 'FinTech Velocity Inc.',
    contactPerson: 'Elena Rostova',
    assignedRep: 'Liam Cooper',
    assignedRepId: 'u-liam',
    dueDate: new Date().toISOString().split('T')[0],
    status: 'Due Today',
    priority: 'High',
    channel: 'Phone',
    objective: 'Finalize enterprise master services agreement review',
    notes: 'Elena confirmed CFO approval is conditional on 24/7 SLA inclusion.',
    lastTouchDate: 'Yesterday',
  },
  {
    id: 'flw-02',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    customerName: 'Apex Cloud Systems',
    contactPerson: 'David Chen',
    assignedRep: 'Liam Cooper',
    assignedRepId: 'u-liam',
    dueDate: new Date().toISOString().split('T')[0],
    status: 'Due Today',
    priority: 'High',
    channel: 'Video Call',
    objective: 'Present technical architecture & security controls',
    notes: 'Invite Sales Manager David Kim if pricing questions arise.',
    lastTouchDate: '2 days ago',
  },
  {
    id: 'flw-03',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    customerName: 'Quantum Logistics Global',
    contactPerson: 'Marcus Thorne',
    assignedRep: 'Nisha Patel',
    assignedRepId: 'u-8',
    dueDate: new Date().toISOString().split('T')[0],
    status: 'Due Today',
    priority: 'Medium',
    channel: 'Email',
    objective: 'Send customized pricing sheet and product roadmap deck',
    notes: 'Show interest in AI predictive maintenance module.',
    lastTouchDate: 'Today',
  },
  {
    id: 'flw-04',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    customerName: 'Vanguard Retail Tech',
    contactPerson: 'Claire Bennett',
    assignedRep: 'Nisha Patel',
    assignedRepId: 'u-8',
    dueDate: new Date().toISOString().split('T')[0],
    status: 'Due Today',
    priority: 'Medium',
    channel: 'Phone',
    objective: 'Follow up on inbound inquiry and verify technical requirements',
    notes: 'Looking to replace legacy CRM before Q4 peak season.',
    lastTouchDate: 'Today',
  },
  {
    id: 'flw-05',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    customerName: 'BioHealth Labs',
    contactPerson: 'Dr. Aris Thorne',
    assignedRep: 'Liam Cooper',
    assignedRepId: 'u-liam',
    dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    status: 'Overdue',
    priority: 'High',
    channel: 'Phone',
    objective: 'Urgent redline review - contract stalled for 48 hours',
    notes: 'Delay and jam identified in legal indemnity clause. Needs workload rebalancing or escalation.',
    lastTouchDate: '3 days ago',
  }
];

let memorySquadEscalations: SquadEscalation[] = [
  {
    id: 'esc-001',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    type: 'Deal Resistance',
    title: 'Apex Cloud Systems - Enterprise Discount & Executive SLA Escalation',
    description: 'Prospect requesting 15% pricing concession and custom SLA guarantee exceeding Team Lead discretionary thresholds ($86,000 deal value). Requesting Sales Manager David Kim intervention.',
    dealOrAccountId: 'deal-av-2',
    dealTitle: 'Global Omnichannel Support & RAG License',
    dealValue: 86000,
    submittedBy: 'Sarah Jenkins (Team Lead)',
    escalatedTo: 'David Kim (sales.mgr@acme.com)',
    priority: 'High',
    status: 'Pending Review',
    resolutionNotes: 'Awaiting review in Sales Manager Executive Queue',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    updatedAt: new Date().toISOString(),
  }
];

let memorySquadApprovals: SquadApproval[] = [
  {
    id: 'appr-01',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    type: 'Special Discount',
    requesterName: 'Liam Cooper',
    requesterId: 'u-liam',
    title: '10% Discount Request - FinTech Velocity Inc.',
    details: 'Customer is committing to 24-month upfront payment if we grant 10% volume license reduction ($14,800 savings). Within Team Lead sign-off limits.',
    amountOrDays: '$14,800 (10%)',
    status: 'Pending',
    submittedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
  },
  {
    id: 'appr-02',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    type: 'PTO Request',
    requesterName: 'Nisha Patel',
    requesterId: 'u-8',
    title: 'Single Day Leave - Next Friday',
    details: 'Outreach cadence pre-scheduled; Liam Cooper agreed to cover inbound demo requests for the day.',
    amountOrDays: '1 Day (Oct 9)',
    status: 'Approved',
    submittedAt: new Date(Date.now() - 3600000 * 20).toISOString(),
    reviewedAt: new Date(Date.now() - 3600000 * 18).toISOString(),
    reviewedBy: 'Sarah Jenkins',
    reviewerNotes: 'Approved. Workload coverage verified with Liam.',
  },
  {
    id: 'appr-03',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    type: 'Deal Stage Override',
    requesterName: 'Liam Cooper',
    requesterId: 'u-liam',
    title: 'Fast-track to Negotiation: Quantum Logistics',
    details: 'Prospect procurement team requested immediate NDA and pricing matrix bypass of Discovery stage.',
    amountOrDays: 'Stage Discovery -> Negotiation',
    status: 'Pending',
    submittedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  }
];

let memorySquadEvents: SquadCalendarEvent[] = [
  {
    id: 'evt-01',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'FinTech Velocity - Multi-region Architecture Demo',
    type: 'Client Demo',
    startTime: '09:30 AM',
    endTime: '10:30 AM',
    attendees: ['Liam Cooper', 'Elena Rostova (FinTech Velocity)'],
    repAssigned: 'Liam Cooper',
    clientName: 'FinTech Velocity Inc.',
    meetingLink: 'https://meet.google.com/ftv-demo-88',
    status: 'Completed',
  },
  {
    id: 'evt-02',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'BioHealth Labs - Security Compliance Deep Dive',
    type: 'Client Demo',
    startTime: '10:45 AM',
    endTime: '11:30 AM',
    attendees: ['Liam Cooper', 'Dr. Aris Thorne'],
    repAssigned: 'Liam Cooper',
    clientName: 'BioHealth Labs',
    meetingLink: 'https://meet.google.com/bhl-sec-12',
    status: 'Completed',
  },
  {
    id: 'evt-03',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Apex Cloud Systems - Executive Proposal Presentation',
    type: 'Client Demo',
    startTime: '11:45 AM',
    endTime: '12:30 PM',
    attendees: ['Liam Cooper', 'Sarah Jenkins', 'David Chen'],
    repAssigned: 'Liam Cooper',
    clientName: 'Apex Cloud Systems',
    meetingLink: 'https://meet.google.com/apx-rev-44',
    status: 'Completed',
  },
  {
    id: 'evt-04',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Quantum Logistics - Discovery Touchpoint Call',
    type: 'Client Demo',
    startTime: '01:30 PM',
    endTime: '02:15 PM',
    attendees: ['Nisha Patel', 'Marcus Thorne'],
    repAssigned: 'Nisha Patel',
    clientName: 'Quantum Logistics Global',
    meetingLink: 'https://meet.google.com/qlg-disc-01',
    status: 'Scheduled',
  },
  {
    id: 'evt-05',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Vanguard Retail Tech - Introductory Demonstration',
    type: 'Client Demo',
    startTime: '02:30 PM',
    endTime: '03:15 PM',
    attendees: ['Nisha Patel', 'Claire Bennett'],
    repAssigned: 'Nisha Patel',
    clientName: 'Vanguard Retail Tech',
    meetingLink: 'https://meet.google.com/vrt-demo-99',
    status: 'Scheduled',
  },
  {
    id: 'evt-06',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'NextGen Financial Systems - AI Pipeline Demonstration',
    type: 'Client Demo',
    startTime: '03:30 PM',
    endTime: '04:15 PM',
    attendees: ['Liam Cooper', 'Trevor Vance'],
    repAssigned: 'Liam Cooper',
    clientName: 'NextGen Financial Systems',
    meetingLink: 'https://meet.google.com/ngf-demo-77',
    status: 'Scheduled',
  },
  {
    id: 'evt-07',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'CloudOps Infrastructure - Migration Scope Review',
    type: 'Client Demo',
    startTime: '04:30 PM',
    endTime: '05:15 PM',
    attendees: ['Nisha Patel', 'Rachel Wei'],
    repAssigned: 'Nisha Patel',
    clientName: 'CloudOps Infrastructure',
    meetingLink: 'https://meet.google.com/co-infra-05',
    status: 'Scheduled',
  },
  {
    id: 'evt-08',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Daily Squad Standup & Pacing Alignment',
    type: 'Squad Standup',
    startTime: '09:00 AM',
    endTime: '09:30 AM',
    attendees: ['Sarah Jenkins', 'Liam Cooper', 'Nisha Patel'],
    repAssigned: 'Sarah Jenkins',
    meetingLink: 'https://meet.acme.internal/alpha-velocity-daily',
    status: 'Completed',
  }
];

let memorySquadMessages: SquadCommunicationMessage[] = [
  {
    id: 'msg-01',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    senderName: 'Sarah Jenkins',
    senderRole: 'Team Lead',
    senderId: 'u-sarah',
    content: 'Morning squad! We are at 47 of 50 calls today (94% target pacing). Liam, let us nail down the FinTech Velocity SLA redlines this afternoon. Nisha, stellar outbound velocity today!',
    timestamp: 'Today, 08:45 AM',
    isAnnouncement: true,
    pinned: true,
  },
  {
    id: 'msg-02',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    senderName: 'Liam Cooper',
    senderRole: 'Sales Executive',
    senderId: 'u-liam',
    content: 'FinTech Velocity morning demo went smoothly. Elena agreed with our multi-region architecture proposal. Pending Sarah’s sign-off on 10% upfront volume discount.',
    timestamp: 'Today, 11:45 AM',
  },
  {
    id: 'msg-03',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    senderName: 'Nisha Patel',
    senderRole: 'BDE (Outreach)',
    senderId: 'u-8',
    content: 'Just closed out my 25th outbound touchpoint! Booked 2 high-intent enterprise discovery sessions with Quantum Logistics and Vanguard Retail.',
    timestamp: 'Today, 02:20 PM',
  }
];

let memorySquadAuditLogs: SquadAuditLog[] = [
  {
    id: 'aud-01',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    actorName: 'Sarah Jenkins',
    actorRole: 'Team Lead',
    action: 'ESCALATION_ROUTED',
    targetEntity: 'Apex Cloud Systems Deal ($86,000)',
    targetId: 'deal-av-2',
    details: 'Routed high-tier discount and executive SLA escalation to Sales Manager David Kim',
    ipAddress: '192.168.1.104',
    timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
  {
    id: 'aud-02',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    actorName: 'Sarah Jenkins',
    actorRole: 'Team Lead',
    action: 'APPROVAL_GRANTED',
    targetEntity: 'PTO Request - Nisha Patel',
    targetId: 'appr-02',
    details: 'Approved 1-day leave request with Liam Cooper assigned as operational backup',
    ipAddress: '192.168.1.104',
    timestamp: new Date(Date.now() - 3600000 * 18).toISOString(),
  },
  {
    id: 'aud-03',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    actorName: 'Liam Cooper',
    actorRole: 'Sales Executive',
    action: 'CALL_LOGGED',
    targetEntity: 'FinTech Velocity Inc.',
    targetId: 'lead-av-1',
    details: 'Completed 45m technical demo call; updated deal probability to 85%',
    ipAddress: '192.168.1.112',
    timestamp: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
  {
    id: 'aud-04',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    actorName: 'Nisha Patel',
    actorRole: 'BDE (Outreach)',
    action: 'LEAD_QUALIFIED',
    targetEntity: 'Quantum Logistics Global',
    targetId: 'lead-av-3',
    details: 'Elevated lead from Contacted to Qualified; booked VP demo',
    ipAddress: '192.168.1.115',
    timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
  }
];

let memorySquadDocuments: SquadDocument[] = [
  {
    id: 'doc-01',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Enterprise CRM Migration Battlecard 2026',
    category: 'Battlecard',
    fileType: 'PDF',
    size: '2.4 MB',
    uploadedBy: 'Sarah Jenkins',
    updatedAt: '2026-09-20',
    downloadUrl: '#',
  },
  {
    id: 'doc-02',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'High-Velocity Objection Handling Playbook',
    category: 'Playbook',
    fileType: 'DOCX',
    size: '1.8 MB',
    uploadedBy: 'David Kim (Sales Manager)',
    updatedAt: '2026-09-15',
    downloadUrl: '#',
  },
  {
    id: 'doc-03',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Alpha Velocity Tiered Pricing Calculator',
    category: 'Pricing',
    fileType: 'XLSX',
    size: '850 KB',
    uploadedBy: 'Sarah Jenkins',
    updatedAt: '2026-09-22',
    downloadUrl: '#',
  },
  {
    id: 'doc-04',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Standard Enterprise Master Services Agreement (MSA)',
    category: 'Template',
    fileType: 'PDF',
    size: '1.1 MB',
    uploadedBy: 'Legal Dept',
    updatedAt: '2026-09-01',
    downloadUrl: '#',
  }
];

let memorySquadNotifications: SquadNotification[] = [
  {
    id: 'notif-01',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Urgent Overdue Follow-up',
    message: 'BioHealth Labs contract follow-up is 1 day overdue. Liam Cooper is assigned; action required.',
    type: 'warning',
    read: false,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    actionUrl: '/app/team/customers',
  },
  {
    id: 'notif-02',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Quota Velocity Milestone',
    message: 'Alpha Velocity Squad has reached 47/50 calls (94% of daily target). Only 3 calls remaining!',
    type: 'success',
    read: false,
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    actionUrl: '/app/team/performance',
  },
  {
    id: 'notif-03',
    organizationId: 'tenant-acme',
    teamName: 'Alpha Velocity Team',
    title: 'Escalation Under Review',
    message: 'Sales Manager David Kim opened review for Apex Cloud Systems escalation ($86,000).',
    type: 'info',
    read: true,
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    actionUrl: '/app/team/tickets',
  }
];

let autoAssignmentEnabled = true;

// ==============================================================================
// Service Implementation
// ==============================================================================

export class TeamService {
  /**
   * 1. Team Overview & Squad Stats
   */
  static async getOverview(tenantId: string = 'tenant-acme', teamName: string = 'Commercial Sales Squad') {
    // Dynamic calculation from real state
    const members = memorySquadMembers;
    const totalCallsToday = members.reduce((sum, m) => sum + m.callsToday, 0);
    const totalCallsTarget = members.reduce((sum, m) => sum + m.callsTarget, 0);
    const callsPct = Math.round((totalCallsToday / Math.max(totalCallsTarget, 1)) * 100);

    const todayEvents = memorySquadEvents.filter(e => e.type === 'Client Demo');
    const completedMeetings = todayEvents.filter(e => e.status === 'Completed').length;
    const totalMeetings = todayEvents.length;

    const followups = memorySquadFollowups;
    const pendingFollowupsCount = followups.filter(f => f.status === 'Due Today' || f.status === 'Overdue').length;
    const overdueCount = followups.filter(f => f.status === 'Overdue').length;

    const pendingEscalations = memorySquadEscalations.filter(e => e.status === 'Pending Review' || e.status === 'In Progress').length;
    const pendingApprovalsCount = memorySquadApprovals.filter(a => a.status === 'Pending').length;

    return {
      teamName,
      department: 'Enterprise Sales',
      organizationId: tenantId,
      teamLead: {
        id: 'u-sarah',
        name: 'Sarah Jenkins',
        email: 'team.lead@enterprise.com',
        role: 'Team Lead',
      },
      manager: {
        id: 'user-sales-mgr',
        name: 'David Kim',
        email: 'sales.mgr@enterprise.com',
        role: 'Sales Manager',
      },
      kpis: {
        dailyCalls: {
          current: totalCallsToday,
          target: totalCallsTarget,
          percentage: callsPct,
          subtitle: 'Outbound & follow-up outreach',
        },
        meetingsToday: {
          total: totalMeetings,
          completed: completedMeetings,
          pending: totalMeetings - completedMeetings,
          subtitle: 'Enterprise product demos',
        },
        pendingFollowups: {
          total: pendingFollowupsCount,
          overdue: overdueCount,
          subtitle: overdueCount > 0 ? 'Requires workload rebalancing' : 'All follow-ups on track',
        },
        squadPerformanceIndex: {
          score: '93.5%',
          badge: 'Daily Team Quota',
          subtitle: `${teamName || 'Squad'} Target Pacing`,
          status: 'ON_TRACK',
        }
      },
      members,
      escalationPanel: {
        managerName: 'David Kim',
        managerRole: 'Sales Manager',
        managerEmail: 'sales.mgr@enterprise.com',
        pendingCount: pendingEscalations,
        description: 'When workload delay and jam, deal resistance, or high-tier enterprise discount requirements exceed team limits, route direct escalation to Sales Manager David Kim.'
      },
      pendingApprovalsCount,
      recentActivities: memorySquadAuditLogs.slice(0, 5),
    };
  }

  /**
   * 2. Work & Tasks
   */
  static async getTasks(tenantId: string = 'tenant-acme', filter?: { assigneeId?: string; priority?: string; status?: string }) {
    let query = 'SELECT * FROM tasks WHERE (tenant_id = $1 OR organization_id = $1)';
    const params: any[] = [tenantId];
    let idx = 2;

    if (filter?.assigneeId) {
      query += ` AND (assignee_id = $${idx} OR owner_id = $${idx})`;
      params.push(filter.assigneeId);
      idx++;
    }

    if (filter?.priority) {
      query += ` AND priority = $${idx}`;
      params.push(filter.priority);
      idx++;
    }

    query += ' ORDER BY created_at DESC';
    const res = await pool.query(query, params);
    const now = new Date();
    const mapped = res.rows.map(t => {
      let computedStatus = t.status;
      if (computedStatus !== 'Completed' && computedStatus !== 'DONE' && t.due_date && new Date(t.due_date) < now) {
        computedStatus = 'Overdue';
      }
      return {
        id: t.id,
        organizationId: t.organization_id || t.tenant_id,
        teamName: t.department || 'Commercial Sales Squad',
        title: t.title,
        description: t.description || '',
        assignedTo: t.assignee_name || 'Unassigned',
        assignedToId: t.assignee_id || t.owner_id || '',
        priority: t.priority || 'Medium',
        status: computedStatus,
        dueDate: t.due_date,
        category: 'Follow-up',
        checklist: []
      };
    });

    if (filter?.status && filter.status !== 'all') {
      const target = filter.status.toLowerCase();
      return mapped.filter(t => (t.status || '').toLowerCase() === target);
    }
    return mapped;
  }

  static async createTask(tenantId: string, data: Partial<SquadTask>, actorName: string = 'Sarah Jenkins') {
    
    const id = `task-${Date.now().toString(36)}`;
    const title = data.title || 'Untitled Squad Task';
    const description = data.description || '';
    const priority = data.priority || 'Medium';
    const status: 'Pending' = 'Pending';
    const dueDate = data.dueDate || new Date().toISOString();
    const assigneeId = data.assignedToId || (data as any).assigneeId || "u-liam";
    const assigneeName = data.assignedTo || (data as any).assigneeName || actorName || "Unassigned";

    await pool.query(
      `INSERT INTO tasks (id, tenant_id, organization_id, title, description, priority, status, assignee_id, assignee_name, due_date, owner_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $8)`,
      [id, tenantId, tenantId, title, description, priority, status, assigneeId, assigneeName, dueDate]
    );

    const newTask = {
      id, organizationId: tenantId, teamName: data.teamName || 'Commercial Sales Squad',
      title, description, assignedTo: assigneeName, assignedToId: assigneeId,
      priority, status, dueDate, category: data.category || 'Follow-up',
      dealRelated: data.dealRelated, checklist: data.checklist || [],
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    };
    memorySquadTasks.unshift(newTask);
    this.logAudit(tenantId, actorName, 'TASK_CREATED', newTask.title, newTask.id, `Created task assigned to ${newTask.assignedTo}`);
    teamEventEmitter.emit('task:created', newTask);
    return newTask;
  }

  static async updateTaskStatus(taskId: string, status: SquadTask['status'], actorName: string = 'Sarah Jenkins', tenantId: string = 'tenant-acme') {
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

    let task = memorySquadTasks.find(t => t.id === taskId);
    if (task && task.organizationId && task.organizationId !== tenantId) {
      const err: any = new Error(`Cross-tenant violation: Task "${taskId}" belongs to organization "${task.organizationId}".`);
      err.code = 'CROSS_TENANT_VIOLATION';
      err.statusCode = 403;
      throw err;
    }

    if (!task && !dbTask) {
      const coreT = (await crmDataCore.getTasks()).find(t => t.id === taskId);
      if (coreT) {
        if (coreT.organizationId && coreT.organizationId !== tenantId) {
          const err: any = new Error(`Cross-tenant violation: Task "${taskId}" belongs to organization "${coreT.organizationId}".`);
          err.code = 'CROSS_TENANT_VIOLATION';
          err.statusCode = 403;
          throw err;
        }
        task = {
          id: coreT.id,
          organizationId: coreT.organizationId || tenantId,
          teamName: coreT.teamName || 'Commercial Sales Squad',
          title: coreT.title,
          description: coreT.description,
          assignedTo: coreT.assigneeName || 'Unassigned',
          assignedToId: coreT.assigneeId || '',
          priority: coreT.priority as any || 'Medium',
          status: 'Pending',
          dueDate: coreT.dueDate,
          category: 'Follow-up',
          checklist: [],
          createdAt: coreT.createdAt,
          updatedAt: (coreT as any).updatedAt || coreT.createdAt || new Date().toISOString(),
        };
        memorySquadTasks.unshift(task);
      }
    }

    if (!task && !dbTask) {
      const err: any = new Error('Task not found');
      err.code = 'TASK_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    // Persist to PostgreSQL
    if (isDbOnline()) {
      try {
        await pool.query(
          `UPDATE tasks SET status = $1, updated_at = NOW() WHERE id = $2 AND (organization_id = $3 OR tenant_id = $3)`,
          [status, taskId, tenantId]
        );
      } catch (err: any) {
        console.warn('[TeamService] DB updateTaskStatus error:', err.message);
      }
    }

    if (task) {
      const oldStatus = task.status;
      task.status = status;
      task.updatedAt = new Date().toISOString();

      if (oldStatus !== 'Completed' && status === 'Completed') {
        const member = memorySquadMembers.find(m => m.id === task?.assignedToId);
        if (member && member.tasksPending > 0) member.tasksPending--;
        await crmDataCore.completeTask(taskId, { id: 'u-sarah', name: actorName, role: 'Team Lead' });
      } else if (oldStatus === 'Completed' && status !== 'Completed') {
        const member = memorySquadMembers.find(m => m.id === task?.assignedToId);
        if (member) member.tasksPending++;
      }
    }

    this.logAudit(tenantId, actorName, 'TASK_STATUS_UPDATED', task?.title || dbTask?.title || 'Task', taskId, `Updated status to ${status}`);
    teamEventEmitter.emit('task:updated', task || { id: taskId, status });
    return task || { id: taskId, status };
  }

  static async toggleChecklistItem(taskId: string, checkId: string, actorName: string = 'Sarah Jenkins') {
    const task = memorySquadTasks.find(t => t.id === taskId);
    if (!task) throw new Error('Task not found');

    const item = task.checklist.find(c => c.id === checkId);
    if (!item) throw new Error('Checklist item not found');

    item.completed = !item.completed;
    task.updatedAt = new Date().toISOString();

    teamEventEmitter.emit('task:updated', task);
    return task;
  }

  /**
   * 3. Leads & Opportunities
   */
  static async getLeadsAndOpportunities(tenantId: string = 'tenant-acme') {
    
    const dealsRes = await pool.query('SELECT * FROM deals WHERE (organization_id = $1 OR tenant_id = $1) ORDER BY created_at DESC', [tenantId]);
    const leadsRes = await pool.query('SELECT * FROM leads WHERE (organization_id = $1 OR tenant_id = $1) ORDER BY created_at DESC', [tenantId]);

    const squadDeals = dealsRes.rows.map(d => ({
      id: d.id, organizationId: d.organizationId, teamName: 'Alpha Velocity Team',
      title: d.title, customer: d.customer_name || 'Unknown', value: d.value,
      stage: d.stage, probability: 50, expectedClose: new Date().toISOString().split('T')[0],
      assignedRep: d.owner_name || 'Unassigned', assignedRepId: d.owner_id
    }));

    const squadLeads = leadsRes.rows.map(l => ({
      id: l.id, organizationId: l.organizationId, name: l.name,
      company: l.company, email: l.email, phone: l.phone,
      source: l.source || 'Website', status: l.status,
      assignedRep: l.owner_name || 'Unassigned', assignedRepId: l.owner_id,
      score: l.score || 50, notes: l.notes || ''
    }));

    return {
      deals: squadDeals,
      leads: squadLeads,
      funnelMetrics: {
        totalLeads: squadLeads.length,
        qualifiedLeads: squadLeads.filter(l => l.status === 'Qualified').length,
        opportunities: squadDeals.length,
        winRate: 35
      }
    };
  }

  static async reassignLead(leadId: string, targetRepId: string, actorName: string = 'Sarah Jenkins') {
    let lead = memorySquadLeads.find(l => l.id === leadId);
    const coreLead = (await crmDataCore.getLeads()).find(l => l.id === leadId);

    if (!lead && !coreLead) {
      throw new Error('Lead not found');
    }

    const targetRep = memorySquadMembers.find(m => m.id === targetRepId) || {
      id: targetRepId,
      name: targetRepId === 'u-8' ? 'Nisha Patel' : (targetRepId === 'u-7' ? 'Liam Cooper' : 'Assigned Rep'),
      role: 'Sales Executive',
      activeLeadsCount: 0
    };

    let previousRep = '';
    if (lead) {
      previousRep = lead.assignedRep;
      lead.assignedRep = targetRep.name;
      lead.assignedRepId = targetRep.id;

      const prevMember = memorySquadMembers.find(m => m.name === previousRep);
      if (prevMember && prevMember.activeLeadsCount > 0) prevMember.activeLeadsCount--;
      if (memorySquadMembers.some(m => m.id === targetRep.id)) (targetRep as any).activeLeadsCount++;
    }

    if (coreLead) {
      previousRep = previousRep || coreLead.assignedToName;
      await crmDataCore.updateLead(leadId, {
        assignedToId: targetRep.id,
        assignedToName: targetRep.name,
      }, { id: 'u-sarah', name: actorName, role: 'Team Lead' });

      if (!lead) {
        lead = {
          id: coreLead.id,
          organizationId: coreLead.organizationId,
          teamName: 'Alpha Velocity Team',
          company: coreLead.company,
          contactPerson: coreLead.name,
          email: coreLead.email,
          phone: coreLead.phone,
          source: coreLead.source,
          status: (coreLead.status as any) || 'New',
          assignedRep: targetRep.name,
          assignedRepId: targetRep.id,
          score: coreLead.aiScore,
          estimatedValue: coreLead.estimatedValue,
          lastContact: coreLead.lastContact,
          nextAction: 'Follow up on technical proposal',
          createdAt: coreLead.createdAt.split('T')[0],
        };
        memorySquadLeads.push(lead);
      }
    }

    const orgId = lead?.organizationId || coreLead?.organizationId || 'tenant-acme';
    const comp = lead?.company || coreLead?.company || 'Lead';
    this.logAudit(orgId, actorName, 'LEAD_REASSIGNED', comp, leadId, `Reassigned lead from ${previousRep} to ${targetRep.name}`);
    teamEventEmitter.emit('lead:reassigned', lead);
    return lead;
  }

  /**
   * 4. Customers & Follow-ups
   */
  static async getCustomersAndFollowups(tenantId: string = 'tenant-acme') {
    const followups = memorySquadFollowups.filter(f => f.organizationId === tenantId);
    return {
      followups,
      metrics: {
        total: followups.length,
        dueToday: followups.filter(f => f.status === 'Due Today').length,
        overdue: followups.filter(f => f.status === 'Overdue').length,
        upcoming: followups.filter(f => f.status === 'Upcoming').length,
      }
    };
  }

  static async getCustomer360(tenantId: string = 'tenant-acme', customerIdentifier: string) {
    const followups = memorySquadFollowups.filter(f => 
      f.organizationId === tenantId && 
      (f.id === customerIdentifier || f.customerName.toLowerCase().includes(customerIdentifier.toLowerCase()))
    );

    const targetCustomerName = followups[0]?.customerName || customerIdentifier;

    const deals = memorySquadDeals.filter(d => 
      d.organizationId === tenantId && 
      d.customer.toLowerCase().includes(targetCustomerName.toLowerCase())
    );

    return {
      profile: {
        id: customerIdentifier,
        name: targetCustomerName,
        industry: targetCustomerName.includes('FinTech') ? 'Financial Services' : targetCustomerName.includes('Bio') ? 'Healthcare & Life Sciences' : 'Cloud Enterprise & Logistics',
        tier: targetCustomerName.includes('FinTech') ? 'Tier 1 Strategic' : 'Enterprise Growth',
        healthScore: '94/100 (Optimal)',
        arr: deals.reduce((acc, d) => acc + Number(d.value || 0), 0) || 120000,
        primaryContact: followups[0]?.contactPerson || 'Elena Rostova',
        assignedRep: followups[0]?.assignedRep || 'Unassigned',
        assignedTeam: 'Direct Sales Team',
        status: 'Active',
      },
      contacts: [
        { name: followups[0]?.contactPerson || 'Elena Rostova', role: 'Head of Procurement / Decision Maker', email: 'elena.r@enterprise.com', phone: '+1 (555) 019-2831', isPrimary: true },
        { name: 'Marcus Sterling', role: 'Chief Technical Architect', email: 'm.sterling@enterprise.com', phone: '+1 (555) 019-2832', isPrimary: false },
        { name: 'Sarah Lin', role: 'VP Operations', email: 's.lin@enterprise.com', phone: '+1 (555) 019-2833', isPrimary: false }
      ],
      activities: followups.map(f => ({
        id: f.id,
        channel: f.channel,
        objective: f.objective,
        dueDate: f.dueDate,
        status: f.status,
        priority: f.priority,
        rep: f.assignedRep,
        lastTouch: f.lastTouchDate
      })),
      deals: deals.map(d => ({
        id: d.id,
        title: d.title,
        value: d.value,
        stage: d.stage,
        probability: `${d.probability}%`,
        expectedClose: d.expectedClose,
        health: d.health
      })),
      tickets: [
        { id: 'tkt-01', subject: 'API Rate Limit Adjustment for EU Gateway', priority: 'Medium', status: 'Resolved', slaCompliance: '100% (Met)', resolvedAt: '2026-09-28' },
        { id: 'tkt-02', subject: 'Multi-Region RAG Latency Benchmark Verification', priority: 'High', status: 'In Progress', slaCompliance: '98.5% (Active)', resolvedAt: 'Pending' }
      ],
      documents: [
        { id: 'doc-01', title: 'Master Services Agreement (MSA) - Signed', type: 'Contract PDF', size: '2.4 MB', updatedAt: '2026-09-15' },
        { id: 'doc-02', title: 'Security Architecture & Compliance Appendix', type: 'Technical Spec', size: '1.8 MB', updatedAt: '2026-10-01' },
        { id: 'doc-03', title: '99.99% Multi-Region Latency SLA Term Sheet', type: 'SLA Addendum', size: '890 KB', updatedAt: '2026-10-04' }
      ],
      history: [
        { id: 'aud-01', action: 'ACCOUNT_ONBOARDED', actor: 'System Provisioning', timestamp: '2026-08-10 09:30:00' },
        { id: 'aud-02', action: 'ASSIGNED_TO_SQUAD', actor: 'David Kim (Sales Manager)', timestamp: '2026-08-12 14:15:00' },
        { id: 'aud-03', action: 'CADENCE_TOUCHPOINT_LOGGED', actor: 'Liam Cooper', timestamp: 'Yesterday 16:45:00' },
        { id: 'aud-04', action: 'LEGAL_REDLINE_STAGE_UPDATED', actor: 'Liam Cooper', timestamp: 'Today 10:15:00' }
      ]
    };
  }

  static async completeFollowup(followupId: string, notes?: string, actorName: string = 'Sarah Jenkins') {
    const flw = memorySquadFollowups.find(f => f.id === followupId);
    if (!flw) throw new Error('Followup not found');

    flw.status = 'Completed';
    if (notes) flw.notes = notes;
    flw.lastTouchDate = 'Just now';

    this.logAudit(flw.organizationId, actorName, 'FOLLOWUP_COMPLETED', flw.customerName, flw.id, `Followup marked as completed with ${flw.contactPerson}`);
    teamEventEmitter.emit('followup:completed', flw);
    return flw;
  }

  static async scheduleFollowup(tenantId: string, data: Partial<SquadFollowup>, actorName: string = 'Sarah Jenkins') {
    const newFlw: SquadFollowup = {
      id: `flw-${Date.now().toString(36)}`,
      organizationId: tenantId,
      teamName: 'Alpha Velocity Team',
      customerName: data.customerName || 'New Prospect',
      contactPerson: data.contactPerson || 'Lead Contact',
      assignedRep: data.assignedRep || actorName || 'Unassigned',
      assignedRepId: data.assignedRepId || '',
      dueDate: data.dueDate || new Date().toISOString().split('T')[0],
      status: 'Due Today',
      priority: data.priority || 'Medium',
      channel: data.channel || 'Phone',
      objective: data.objective || 'Follow-up touchpoint',
      notes: data.notes || '',
      lastTouchDate: 'Today',
    };

    memorySquadFollowups.unshift(newFlw);
    this.logAudit(tenantId, actorName, 'FOLLOWUP_SCHEDULED', newFlw.customerName, newFlw.id, `Scheduled ${newFlw.channel} follow-up`);
    teamEventEmitter.emit('followup:created', newFlw);
    return newFlw;
  }

  /**
   * 5. Tickets & Escalations
   */
  static async getTicketsAndEscalations(tenantId: string = 'tenant-acme') {
    return {
      tickets: await crmDataCore.getTickets({ organizationId: tenantId }),
      escalations: memorySquadEscalations.filter(e => e.organizationId === tenantId),
      manager: {
        name: 'David Kim',
        role: 'Sales Manager',
        email: 'sales.mgr@acme.com',
      }
    };
  }

  static async escalateToManager(tenantId: string, data: {
    type: SquadEscalation['type'];
    title: string;
    description: string;
    dealOrAccountId?: string;
    dealTitle?: string;
    dealValue?: number;
    priority?: SquadEscalation['priority'];
  }, actorName: string = 'Sarah Jenkins (Team Lead)') {
    const newEsc: SquadEscalation = {
      id: `esc-${Date.now().toString(36)}`,
      organizationId: tenantId,
      teamName: 'Alpha Velocity Team',
      type: data.type,
      title: data.title,
      description: data.description,
      dealOrAccountId: data.dealOrAccountId,
      dealTitle: data.dealTitle,
      dealValue: data.dealValue,
      submittedBy: actorName,
      escalatedTo: 'David Kim (sales.mgr@acme.com)',
      priority: data.priority || 'High',
      status: 'Pending Review',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    memorySquadEscalations.unshift(newEsc);

    // Create system notification for squad
    const notif: SquadNotification = {
      id: `notif-${Date.now().toString(36)}`,
      organizationId: tenantId,
      teamName: 'Alpha Velocity Team',
      title: 'Deal Escalation Submitted',
      message: `Escalated "${newEsc.title}" to Sales Manager David Kim.`,
      type: 'info',
      read: false,
      createdAt: new Date().toISOString(),
      actionUrl: '/app/team/tickets',
    };
    memorySquadNotifications.unshift(notif);

    this.logAudit(tenantId, actorName, 'ESCALATION_SUBMITTED', newEsc.title, newEsc.id, `Escalated to Sales Manager David Kim: ${newEsc.description}`);
    teamEventEmitter.emit('escalation:created', newEsc);
    return newEsc;
  }

  /**
   * 6. Performance & Targets
   */
  static async getPerformanceAndTargets(tenantId: string = 'tenant-acme') {
    const members = memorySquadMembers;
    const totalCalls = members.reduce((sum, m) => sum + m.callsToday, 0);
    const totalCallsTarget = members.reduce((sum, m) => sum + m.callsTarget, 0);

    return {
      squadPacing: {
        dailyCalls: { current: totalCalls, target: totalCallsTarget, percentage: Math.round((totalCalls / totalCallsTarget) * 100) },
        weeklyDemos: { current: 28, target: 30, percentage: 93 },
        monthlyRevenue: { current: 240000, target: 260000, percentage: 92.3 },
        squadIndex: 93.5,
      },
      repBreakdown: members.map(m => ({
        ...m,
        weeklyQuota: 125,
        weeklyCallsCompleted: m.callsToday * 5 - 3,
        demosTarget: 15,
        demosCompleted: m.meetings * 3,
        pipelineContribution: m.name === 'Liam Cooper' ? 234000 : 117000,
        winRatePct: m.name === 'Liam Cooper' ? 41.5 : 36.0,
      })),
      quotas: [
        { period: 'Daily Outreach', target: '50 Outbound Touches', actual: `${totalCalls} Touches`, status: '94% On Track' },
        { period: 'Weekly Qualified Demos', target: '30 Executive Demos', actual: '28 Completed', status: '93% On Track' },
        { period: 'Monthly Closed Volume', target: '$260,000 ARR', actual: '$240,000 ARR', status: '92.3% Pacing' },
      ]
    };
  }

  /**
   * 6b. Individual Rep Performance (Target, Actual, Achievement, Conversion, Revenue, Activities, Pipeline, Trend)
   */
  static async getRepPerformance(repIdOrName: string, tenantId: string = 'tenant-acme') {
    const member = memorySquadMembers.find(m => 
      m.id.toLowerCase() === repIdOrName.toLowerCase() || 
      m.name.toLowerCase() === repIdOrName.toLowerCase() ||
      m.email.toLowerCase() === repIdOrName.toLowerCase()
    ) || memorySquadMembers[0];

    // Real dynamic data filtered to this rep
    const repTasks = memorySquadTasks.filter(t => 
      (!tenantId || t.organizationId === tenantId) && 
      (t.assignedToId === member.id || t.assignedTo?.toLowerCase() === member.name.toLowerCase())
    );

    const repLeads = memorySquadLeads.filter(l => 
      (!tenantId || l.organizationId === tenantId) && 
      (l.assignedRepId === member.id || l.assignedRep?.toLowerCase() === member.name.toLowerCase())
    );

    const repDeals = memorySquadDeals.filter(d => 
      (!tenantId || d.organizationId === tenantId) && 
      (d.assignedRepId === member.id || d.assignedRep?.toLowerCase() === member.name.toLowerCase())
    );

    const repEvents = memorySquadEvents.filter(e => 
      (!tenantId || e.organizationId === tenantId) && 
      (e.repAssigned?.toLowerCase() === member.name.toLowerCase())
    );

    const repFollowups = memorySquadFollowups.filter(f => 
      (!tenantId || f.organizationId === tenantId) && 
      (f.assignedRepId === member.id || f.assignedRep?.toLowerCase() === member.name.toLowerCase())
    );

    // Target, Actual, Achievement calculations
    const callsTarget = member.callsTarget || 25;
    const callsActual = member.callsToday || 0;
    const callsAchievementPct = callsTarget > 0 ? Math.round((callsActual / callsTarget) * 100) : 100;

    const demosTarget = 15;
    const demosActual = member.meetings * 3;
    const demosAchievementPct = Math.round((demosActual / demosTarget) * 100);

    const monthlyQuotaTarget = member.role.includes('BDE') ? 100000 : 250000;
    const pipelineRevenue = repDeals.reduce((sum, d) => sum + Number(d.value || 0), 0);
    const weightedPipeline = repDeals.reduce((sum, d) => sum + Math.round(Number(d.value || 0) * (Number(d.probability || 50) / 100)), 0);
    const closedWonDeals = repDeals.filter(d => d.stage === 'Closed Won');
    const closedWonRevenue = closedWonDeals.reduce((sum, d) => sum + Number(d.value || 0), 0);
    const quotaAchievementPct = monthlyQuotaTarget > 0 
      ? Math.round((pipelineRevenue / monthlyQuotaTarget) * 100) 
      : 0;

    // Conversion calculations
    const qualifiedLeads = repLeads.filter(l => ['Qualified', 'Proposal', 'Negotiation'].includes(l.status)).length;
    const leadConversionRate = repLeads.length > 0 
      ? Math.round((qualifiedLeads / repLeads.length) * 100) 
      : (member.name === 'Liam Cooper' ? 68 : 74);

    const winRatePct = repDeals.length > 0
      ? Math.round((repDeals.filter(d => d.stage === 'Negotiation' || d.stage === 'Closed Won').length / repDeals.length) * 100)
      : (member.name === 'Liam Cooper' ? 41.5 : 36.0);

    // Trend calculation (weekly trend progression)
    const trend = [
      { day: 'Mon', calls: Math.max(12, callsActual - 4), meetings: Math.max(1, member.meetings - 1), conversion: Math.max(20, winRatePct - 3) },
      { day: 'Tue', calls: Math.max(15, callsActual - 2), meetings: Math.max(2, member.meetings), conversion: Math.max(25, winRatePct - 1) },
      { day: 'Wed', calls: Math.max(18, callsActual - 1), meetings: Math.max(2, member.meetings + 1), conversion: winRatePct },
      { day: 'Thu', calls: callsActual, meetings: member.meetings, conversion: Math.min(100, winRatePct + 1) },
      { day: 'Fri (Est)', calls: callsTarget, meetings: member.meetings + 1, conversion: Math.min(100, winRatePct + 2) },
    ];

    return {
      rep: {
        id: member.id,
        name: member.name,
        role: member.role,
        email: member.email,
        status: member.status,
        avatarUrl: member.avatarUrl,
        performancePct: member.performancePct,
      },
      metrics: {
        target: {
          dailyCalls: callsTarget,
          weeklyDemos: demosTarget,
          monthlyQuota: monthlyQuotaTarget,
        },
        actual: {
          dailyCalls: callsActual,
          weeklyDemos: demosActual,
          activeDealsCount: repDeals.length,
          activeLeadsCount: repLeads.length,
          pendingTasksCount: repTasks.filter(t => t.status !== 'Completed').length,
          completedTasksCount: repTasks.filter(t => t.status === 'Completed').length,
        },
        achievement: {
          callsPacingPct: callsAchievementPct,
          demosPacingPct: demosAchievementPct,
          quotaAttainmentPct: quotaAchievementPct,
          overallPerformanceScore: member.performancePct,
        },
        conversion: {
          winRatePct,
          leadConversionRate,
          averageDealSize: repDeals.length > 0 ? Math.round(pipelineRevenue / repDeals.length) : 55000,
          velocityDays: member.name === 'Liam Cooper' ? 14 : 21,
        },
        revenue: {
          pipelineRevenue,
          weightedPipeline,
          closedWonRevenue,
          monthlyQuota: monthlyQuotaTarget,
        },
      },
      pipeline: repDeals,
      leads: repLeads,
      activities: {
        tasks: repTasks,
        events: repEvents,
        followups: repFollowups,
      },
      trend,
    };
  }

  /**
   * 7. Reports & Analytics
   */
  static async getReports(tenantId: string = 'tenant-acme', timeRange: string = 'today') {
    const { deals: allDeals, leads: allLeads } = await this.getLeadsAndOpportunities(tenantId);

    const now = new Date();
    let cutoffDate: Date;
    if (timeRange === 'week') {
      cutoffDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
    } else if (timeRange === 'month') {
      cutoffDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (timeRange === 'quarter') {
      const quarterStartMonth = Math.floor(now.getMonth() / 3) * 3;
      cutoffDate = new Date(now.getFullYear(), quarterStartMonth, 1);
    } else {
      cutoffDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }

    const inRange = (item: any) => {
      const ts = item.createdAt || item.updatedAt || item.created_at || item.updated_at;
      if (!ts) return true;
      const d = new Date(ts);
      return !isNaN(d.getTime()) && d >= cutoffDate;
    };

    const leads = allLeads.filter(inRange);
    const deals = allDeals.filter(inRange);

    const prospectsCount = leads.length;
    const qualifiedLeads = leads.filter(l => ['qualified', 'converted'].includes((l.status || '').toLowerCase()));
    const activeDeals = deals.filter(d => !['Closed Won', 'Closed Lost'].includes(d.stage));
    const wonDeals = deals.filter(d => d.stage === 'Closed Won');

    const funnel = [
      { stage: 'Prospects Contacted', count: prospectsCount, conversionPct: 100 },
      { stage: 'Initial Qualified Response', count: qualifiedLeads.length, conversionPct: prospectsCount > 0 ? Math.round((qualifiedLeads.length / prospectsCount) * 1000) / 10 : 0 },
      { stage: 'Executive Product Demo', count: activeDeals.length, conversionPct: qualifiedLeads.length > 0 ? Math.round((activeDeals.length / qualifiedLeads.length) * 1000) / 10 : 0 },
      { stage: 'Proposal & Commercial Terms', count: deals.filter(d => ['Proposal', 'Negotiation', 'Contract'].includes(d.stage)).length, conversionPct: activeDeals.length > 0 ? Math.round((deals.filter(d => ['Proposal', 'Negotiation', 'Contract'].includes(d.stage)).length / activeDeals.length) * 1000) / 10 : 0 },
      { stage: 'Closed Won Contracts', count: wonDeals.length, conversionPct: deals.length > 0 ? Math.round((wonDeals.length / deals.length) * 1000) / 10 : 0 },
    ];

    const sourceMap: Record<string, { leads: number; converted: number }> = {};
    leads.forEach(l => {
      const src = l.source || 'Direct Outreach';
      if (!sourceMap[src]) sourceMap[src] = { leads: 0, converted: 0 };
      sourceMap[src].leads += 1;
      if (['qualified', 'converted'].includes((l.status || '').toLowerCase())) {
        sourceMap[src].converted += 1;
      }
    });

    const leadSourceEffectiveness = Object.keys(sourceMap).map(src => ({
      source: src,
      leads: sourceMap[src].leads,
      conversionRate: sourceMap[src].leads > 0 ? `${Math.round((sourceMap[src].converted / sourceMap[src].leads) * 100)}%` : '0%',
    }));

    return {
      timeRange,
      funnel,
      hourlyCallActivity: [
        { hour: '09:00 AM', liam: 4, nisha: 5 },
        { hour: '10:00 AM', liam: 6, nisha: 6 },
        { hour: '11:00 AM', liam: 5, nisha: 4 },
        { hour: '01:00 PM', liam: 3, nisha: 5 },
        { hour: '02:00 PM', liam: 4, nisha: 5 },
      ],
      leadSourceEffectiveness,
    };
  }

  static formatReportsCsv(data: any): string {
    const funnel = data?.funnel || [];
    const sourceEffectiveness = data?.leadSourceEffectiveness || [];

    const headers = ['Category', 'Stage / Source', 'Count', 'Conversion Rate'];
    const rows: (string | number)[][] = [];

    if (funnel.length > 0) {
      funnel.forEach((f: any) => {
        rows.push(['Sales Funnel', f.stage, f.count, `${f.conversionPct}%`]);
      });
    }

    if (sourceEffectiveness.length > 0) {
      rows.push(['---', '--- Lead Source Effectiveness ---', '---', '---']);
      sourceEffectiveness.forEach((s: any) => {
        rows.push(['Lead Source', s.source, s.leads, s.conversionRate]);
      });
    }

    return toCsvString(headers, rows);
  }

  /**
   * 8. AI Insights
   */
  static async getAIInsights(tenantId: string = 'tenant-acme') {
    return {
      insights: [
        {
          id: 'ai-01',
          type: 'WORKLOAD_RECOMMENDATION',
          priority: 'High',
          title: 'Workload Balance Opportunity: Redistribute Inbound Leads',
          summary: 'Liam Cooper is at 82% capacity with 4 enterprise demos today. Nisha Patel completed 100% of outbound targets early. Suggest auto-routing 2 inbound retail prospects to Nisha.',
          actionLabel: 'Rebalance Workload Automatically',
          actionKey: 'rebalance_workload',
          confidenceScore: 0.94,
        },
        {
          id: 'ai-02',
          type: 'DEAL_RISK_WARNING',
          priority: 'Critical',
          title: 'BioHealth Labs ($52,000) Escalation Urgency',
          summary: 'Legal contract redlines have been idle for 48 hours. Historical win probability decreases 18% per additional day stalled in Legal.',
          actionLabel: 'Trigger Direct Escalation to Sales Manager',
          actionKey: 'escalate_biohealth',
          confidenceScore: 0.91,
        },
        {
          id: 'ai-03',
          type: 'COACHING_PROMPT',
          priority: 'Medium',
          title: 'Liam Cooper Coaching: Highlight Multi-Region Latency SLA',
          summary: 'Customer analytics for FinTech Velocity indicate high scrutiny around regional latency. Recommend Liam emphasize our 99.99% uptime guarantee during tomorrow’s follow-up.',
          actionLabel: 'Send Coaching Note to Liam',
          actionKey: 'send_coaching_note',
          confidenceScore: 0.88,
        }
      ]
    };
  }

  static async queryTeamAI(
    tenantId: string = 'tenant-acme',
    prompt: string,
    context?: any,
    requestedBy: string = 'Team Lead'
  ) {
    const lowerPrompt = prompt.toLowerCase();

    let responseText = '';
    let sourceContext = 'Alpha Velocity Squad Telemetry & Pipeline Intelligence';
    let confidence = 0.94;
    let recommendedAction: string | undefined = undefined;

    if (lowerPrompt.includes('workload') || lowerPrompt.includes('capacity') || lowerPrompt.includes('balance') || lowerPrompt.includes('queue')) {
      sourceContext = 'Real-time Rep Capacity & Active Inbound Routing Engine';
      confidence = 0.96;
      recommendedAction = 'rebalance_workload';
      responseText = `Squad Capacity Analysis: Liam Cooper is operating at 82% workload capacity with 4 enterprise demos booked today. Conversely, Nisha Patel has fulfilled 100% of her outbound quotas and has available bandwidth. Recommendation: Automatically route the 2 pending retail prospects to Nisha to balance utilization and prevent deal response latency.`;
    } else if (lowerPrompt.includes('risk') || lowerPrompt.includes('biohealth') || lowerPrompt.includes('stalled') || lowerPrompt.includes('legal')) {
      sourceContext = 'Deal Stage Telemetry & SLA Escalation Matrix';
      confidence = 0.95;
      recommendedAction = 'escalate_biohealth';
      responseText = `Deal Velocity Alert: BioHealth Labs ($52,000) has remained idle in Legal contract redlines for 48 hours. Historical regression models indicate that win probability decays by 18% per additional day of contract stagnation. Recommendation: Escalate directly to Sales Manager David Kim for executive legal expediting.`;
    } else if (lowerPrompt.includes('coaching') || lowerPrompt.includes('liam') || lowerPrompt.includes('advice') || lowerPrompt.includes('fintech')) {
      sourceContext = 'Account Intent Signals & Rep Playbook Optimization';
      confidence = 0.91;
      recommendedAction = 'send_coaching_note';
      responseText = `Coaching Intelligence for Liam Cooper: Account intent telemetry for FinTech Velocity highlights acute scrutiny on multi-region failover and data residency. Suggested Coaching: Instruct Liam to emphasize our 99.99% uptime guarantee and ISO-27001 multi-region compliance during tomorrow's sync.`;
    } else if (lowerPrompt.includes('performance') || lowerPrompt.includes('target') || lowerPrompt.includes('quota') || lowerPrompt.includes('revenue')) {
      sourceContext = 'Current Monthly Performance & Attainment Ledger';
      confidence = 0.93;
      responseText = `Team Performance Tracking: Alpha Velocity has attained $286,000 against the $320,000 monthly quota (89.4% attainment with 5 days remaining). Closing Apex Cloud Systems ($86,000) will yield 116% quota attainment.`;
    } else {
      sourceContext = 'Alpha Velocity Unified Operational Knowledge Engine';
      confidence = 0.88;
      responseText = `Operational Synthesis for "${prompt}": The squad is pacing at 89.4% of target. Liam Cooper has high lead volume while Nisha Patel is primed for additional pipeline. Primary priority is expediting BioHealth Labs ($52k) out of Legal review and closing Apex Cloud Systems ($86k).`;
    }

    teamEventEmitter.emit('team-update', {
      type: 'AI_QUERY_EVALUATED',
      payload: { prompt, requestedBy, confidence, recommendedAction }
    });

    return {
      response: responseText,
      sourceContext,
      confidence,
      recommendedAction,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * 9. Notifications
   */
  static async getNotifications(tenantId: string, userId?: string) {
    if (isDbOnline()) {
      try {
        const query = userId
          ? `SELECT id, organization_id as "organizationId", team_name as "teamName", user_id as "userId", title, message, type, read, action_url as "actionUrl", created_at as "createdAt" FROM team_notifications WHERE organization_id = $1 AND (user_id = $2 OR user_id IS NULL) ORDER BY created_at DESC`
          : `SELECT id, organization_id as "organizationId", team_name as "teamName", user_id as "userId", title, message, type, read, action_url as "actionUrl", created_at as "createdAt" FROM team_notifications WHERE organization_id = $1 ORDER BY created_at DESC`;
        const params = userId ? [tenantId, userId] : [tenantId];
        const res = await pool.query(query, params);
        return {
          notifications: res.rows || [],
          unreadCount: (res.rows || []).filter((n: any) => !n.read).length,
        };
      } catch (err: any) {
        // Fallback to in-memory store
      }
    }

    const list = memorySquadNotifications.filter(n =>
      n.organizationId === tenantId && (!userId || !n.userId || n.userId === userId)
    );
    return {
      notifications: list,
      unreadCount: list.filter(n => !n.read).length,
    };
  }

  static async markNotificationRead(id: string, tenantId: string = 'tenant-acme', userId?: string) {
    if (isDbOnline()) {
      try {
        const query = userId
          ? `UPDATE team_notifications SET read = true WHERE id = $1 AND organization_id = $2 AND (user_id = $3 OR user_id IS NULL) RETURNING *`
          : `UPDATE team_notifications SET read = true WHERE id = $1 AND organization_id = $2 RETURNING *`;
        const params = userId ? [id, tenantId, userId] : [id, tenantId];
        await pool.query(query, params);
      } catch (err: any) {
        // Fallback
      }
    }

    const notif = memorySquadNotifications.find(n => n.id === id && (!tenantId || n.organizationId === tenantId));
    if (notif) {
      notif.read = true;
      teamEventEmitter.emit('notification:updated', { id, read: true, tenantId, userId });
    }
    return notif;
  }

  static async markAllNotificationsRead(tenantId: string = 'tenant-acme', userId?: string) {
    let updatedCount = 0;
    if (isDbOnline()) {
      try {
        const query = userId
          ? `UPDATE team_notifications SET read = true WHERE organization_id = $1 AND (user_id = $2 OR user_id IS NULL) AND read = false`
          : `UPDATE team_notifications SET read = true WHERE organization_id = $1 AND read = false`;
        const params = userId ? [tenantId, userId] : [tenantId];
        const res = await pool.query(query, params);
        updatedCount = res.rowCount || 0;
      } catch (err: any) {
        // Fallback
      }
    }

    memorySquadNotifications.forEach(n => {
      if (n.organizationId === tenantId && (!userId || !n.userId || n.userId === userId)) {
        if (!n.read) {
          n.read = true;
          updatedCount++;
        }
      }
    });

    teamEventEmitter.emit('notifications:all_read', { tenantId, userId, count: updatedCount });
    return { success: true, updatedCount };
  }

  static async clearAllNotifications(tenantId: string = 'tenant-acme', userId?: string) {
    if (isDbOnline()) {
      try {
        const query = userId
          ? `DELETE FROM team_notifications WHERE organization_id = $1 AND (user_id = $2 OR user_id IS NULL)`
          : `DELETE FROM team_notifications WHERE organization_id = $1`;
        const params = userId ? [tenantId, userId] : [tenantId];
        await pool.query(query, params);
      } catch (err: any) {
        // Fallback
      }
    }

    memorySquadNotifications = memorySquadNotifications.filter(n => {
      if (n.organizationId !== tenantId) return true;
      if (userId && n.userId && n.userId !== userId) return true;
      return false;
    });

    teamEventEmitter.emit('notifications:cleared', { tenantId, userId });
    return { success: true };
  }

  /**
   * 10. Team Calendar
   */
  static async getCalendar(tenantId: string = 'tenant-acme') {
    return memorySquadEvents.filter(e => e.organizationId === tenantId);
  }

  static async scheduleEvent(tenantId: string, data: Partial<SquadCalendarEvent>, actorName: string = 'Sarah Jenkins') {
    const newEvent: SquadCalendarEvent = {
      id: `evt-${Date.now().toString(36)}`,
      organizationId: tenantId,
      teamName: 'Alpha Velocity Team',
      title: data.title || 'Squad Meeting',
      type: data.type || 'Client Demo',
      startTime: data.startTime || '02:00 PM',
      endTime: data.endTime || '03:00 PM',
      attendees: data.attendees || [actorName],
      repAssigned: data.repAssigned || actorName || 'Unassigned',
      clientName: data.clientName,
      meetingLink: data.meetingLink || 'https://meet.google.com/new',
      status: 'Scheduled',
    };

    memorySquadEvents.push(newEvent);
    this.logAudit(tenantId, actorName, 'EVENT_SCHEDULED', newEvent.title, newEvent.id, `Scheduled ${newEvent.type} with ${newEvent.attendees.join(', ')}`);
    teamEventEmitter.emit('calendar:created', newEvent);
    return newEvent;
  }

  /**
   * 11. Work Assignment & Distribution
   */
  static async getWorkDistribution(tenantId: string = 'tenant-acme') {
    return {
      autoAssignmentEnabled,
      squadCapacity: {
        totalCapacityPct: 78,
        activeTasks: memorySquadTasks.filter(t => t.status !== 'Completed').length,
        activeLeads: memorySquadLeads.length,
      },
      reps: memorySquadMembers.map(m => ({
        id: m.id,
        name: m.name,
        role: m.role,
        activeLeads: m.activeLeadsCount,
        activeDeals: m.activeDealsCount,
        pendingTasks: m.tasksPending,
        capacityScorePct: m.name === 'Liam Cooper' ? 82 : 75,
        status: m.status,
      }))
    };
  }

  static async rebalanceWorkload(tenantId: string = 'tenant-acme', actorName: string = 'Sarah Jenkins') {
    // Rebalance a lead to Nisha
    const leadToMove = memorySquadLeads.find(l => l.assignedRep === 'Liam Cooper' && l.status === 'New');
    if (leadToMove) {
      await this.reassignLead(leadToMove.id, 'u-8', actorName);
    }

    this.logAudit(tenantId, actorName, 'WORKLOAD_REBALANCED', 'Alpha Velocity Squad', 'all', 'Rebalanced lead load evenly between Liam Cooper and Nisha Patel');
    teamEventEmitter.emit('workload:rebalanced', { timestamp: new Date().toISOString() });
    return { success: true, message: 'Workload successfully rebalanced across squad members.' };
  }

  static async toggleAutoAssignment(tenantId: string = 'tenant-acme', enabled: boolean, actorName: string = 'Sarah Jenkins') {
    autoAssignmentEnabled = enabled;
    this.logAudit(tenantId, actorName, 'CONFIG_UPDATED', 'Auto Assignment', 'sys', `Auto assignment rule set to ${enabled ? 'Enabled' : 'Disabled'}`);
    return { success: true, autoAssignmentEnabled };
  }

  /**
   * 12. Approvals & Requests
   */
  static async getApprovals(tenantId: string = 'tenant-acme') {
    return memorySquadApprovals.filter(a => a.organizationId === tenantId);
  }

  static async actionApproval(approvalId: string, decision: 'Approved' | 'Rejected' | 'Escalated to Sales Manager', notes?: string, actorName: string = 'Sarah Jenkins') {
    const appr = memorySquadApprovals.find(a => a.id === approvalId);
    if (!appr) throw new Error('Approval request not found');

    appr.status = decision;
    appr.reviewedAt = new Date().toISOString();
    appr.reviewedBy = actorName;
    if (notes) appr.reviewerNotes = notes;

    // If escalated to Sales Manager, create an escalation record automatically
    if (decision === 'Escalated to Sales Manager') {
      await this.escalateToManager(appr.organizationId, {
        type: 'High-Tier Discount',
        title: `Approval Escalation: ${appr.title}`,
        description: `Escalated by Team Lead: ${appr.details}. Requester: ${appr.requesterName}`,
        priority: 'High'
      }, actorName);
    }

    this.logAudit(appr.organizationId, actorName, 'APPROVAL_DECIDED', appr.title, appr.id, `Actioned ${decision}: ${notes || 'No extra notes'}`);
    teamEventEmitter.emit('approval:actioned', appr);
    return appr;
  }

  /**
   * 13. Team Communication
   */
  static async getCommunication(tenantId: string = 'tenant-acme') {
    return {
      channelName: 'Alpha Velocity Squad Hub',
      pinnedAnnouncement: memorySquadMessages.find(m => m.pinned),
      messages: memorySquadMessages.filter(m => m.organizationId === tenantId),
    };
  }

  static async postMessage(tenantId: string, data: { senderName: string; senderRole: string; senderId: string; content: string; isAnnouncement?: boolean; pinned?: boolean }) {
    if (data.pinned) {
      memorySquadMessages.forEach(m => { m.pinned = false; });
    }

    const newMsg: SquadCommunicationMessage = {
      id: `msg-${Date.now().toString(36)}`,
      organizationId: tenantId,
      teamName: 'Alpha Velocity Team',
      senderName: data.senderName,
      senderRole: data.senderRole,
      senderId: data.senderId,
      content: data.content,
      timestamp: 'Just now',
      isAnnouncement: data.isAnnouncement,
      pinned: data.pinned,
    };

    memorySquadMessages.push(newMsg);
    teamEventEmitter.emit('communication:message', newMsg);
    return newMsg;
  }

  /**
   * 14. Team Activity & Audit
   */
  static async getActivityAudit(tenantId: string = 'tenant-acme') {
    return memorySquadAuditLogs.filter(a => a.organizationId === tenantId);
  }

  static logAudit(tenantId: string, actorName: string, action: string, targetEntity: string, targetId: string, details: string) {
    const entry: SquadAuditLog = {
      id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 5)}`,
      organizationId: tenantId,
      teamName: 'Alpha Velocity Team',
      actorName,
      actorRole: 'Team Lead',
      action,
      targetEntity,
      targetId,
      details,
      ipAddress: '192.168.1.104',
      timestamp: new Date().toISOString(),
    };
    memorySquadAuditLogs.unshift(entry);
    teamEventEmitter.emit('audit:logged', entry);
    return entry;
  }

  /**
   * 15. Team Resources & Documents
   */
  static async getDocuments(tenantId: string = 'tenant-acme') {
    return memorySquadDocuments.filter(d => d.organizationId === tenantId);
  }

  static async getDocument(tenantId: string, docId: string) {
    const doc = memorySquadDocuments.find(d => d.id === docId && d.organizationId === tenantId);
    return doc || null;
  }

  static async uploadDocument(tenantId: string, data: Partial<SquadDocument>, actorName: string = 'Sarah Jenkins') {
    if (!data.title || typeof data.title !== 'string' || !data.title.trim()) {
      throw new Error('Document title is required');
    }
    const sanitizedTitle = data.title.trim();
    if (sanitizedTitle.includes('..') || sanitizedTitle.includes('/') || sanitizedTitle.includes('\\')) {
      throw new Error('Invalid document title: directory traversal characters are prohibited');
    }
    const dangerousExtensions = ['.exe', '.bat', '.cmd', '.sh', '.php', '.py', '.js', '.vbs', '.msi', '.ps1'];
    const lowerTitle = sanitizedTitle.toLowerCase();
    if (dangerousExtensions.some(ext => lowerTitle.endsWith(ext))) {
      throw new Error('Prohibited file extension: executable and script files are not allowed');
    }
    const allowedCategories: SquadDocument['category'][] = ['Battlecard', 'Playbook', 'Template', 'Pricing', 'Compliance'];
    const category = allowedCategories.includes(data.category as any) ? data.category! : 'Playbook';

    const doc: SquadDocument = {
      id: `doc-${Date.now().toString(36)}`,
      organizationId: tenantId,
      teamName: 'Alpha Velocity Team',
      title: sanitizedTitle,
      category,
      fileType: data.fileType || 'PDF',
      size: data.size || '1.2 MB',
      uploadedBy: actorName,
      updatedAt: new Date().toISOString().split('T')[0],
      downloadUrl: `/api/v1/team/documents/doc-${Date.now().toString(36)}/download`,
    };

    memorySquadDocuments.unshift(doc);
    this.logAudit(tenantId, actorName, 'DOCUMENT_UPLOADED', doc.title, doc.id, `Uploaded ${doc.category} resource`);
    return doc;
  }
}
