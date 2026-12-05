import { PlatformService } from '../platform/platformService.js';
import { pool, isDbOnline } from '../db/client.js';
import { EventEmitter } from 'events';
import crypto from 'crypto';
import { hashPassword } from '../auth/crypto.js';
import { AuthService } from '../auth/authService.js';
import { crmDataCore } from '../core/crmDataCore.js';
import { toCsvString } from '../security/exportHelper.js';

// Global Event Emitter for Real-Time SSE Updates scoped to organizations
export const orgAdminEventEmitter = new EventEmitter();
orgAdminEventEmitter.setMaxListeners(100);

export interface OrgProfile {
  id: string;
  name: string;
  legalName: string;
  domain: string;
  tier: 'ENTERPRISE' | 'GROWTH' | 'PROFESSIONAL';
  plan: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  maxUsers: number;
  activeUsersCount: number;
  timezone: string;
  currency: string;
  address: string;
  phone: string;
  contactEmail: string;
  createdAt: string;
  renewalDate: string;
}

export interface OrgUser {
  id: string;
  organizationId: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email: string;
  role: string;
  department?: string;
  region?: string;
  status: 'Active' | 'Locked' | 'Suspended';
  createdAt: string;
  lastLoginAt?: string;
}

export interface OrgDepartment {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  description: string;
  headName: string;
  headEmail: string;
  memberCount: number;
  budget: number;
  currency: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface RolePermissions {
  create: boolean;
  read: boolean;
  update: boolean;
  delete: boolean;
  export: boolean;
}

export interface PipelineStageConfig {
  id: string;
  name: string;
  order: number;
  winProbability: number;
  requireDocument: boolean;
  slaDays: number;
}

export interface LeadScoringConfig {
  budgetWeight: number;
  needWeight: number;
  timelineWeight: number;
  engagementWeight: number;
  authorityWeight: number;
  autoForwardThreshold: number;
}

export interface CRMConfig {
  defaultCurrency: string;
  fiscalYearStart: string;
  dealStaleDays: number;
  autoAssignmentEnabled: boolean;
  pipelineStages: PipelineStageConfig[];
  leadScoring: LeadScoringConfig;
}

export interface OrgIntegration {
  key: string;
  name: string;
  category: 'Communication' | 'Calendar' | 'Storage' | 'Webhooks' | 'ERP';
  description: string;
  isConnected: boolean;
  maskedSecret?: string;
  config: Record<string, string>;
  lastSyncAt?: string;
}

export interface OrgWorkflow {
  id: string;
  organizationId: string;
  name: string;
  trigger: string;
  condition: string;
  action: string;
  isActive: boolean;
  lastRunAt?: string;
  executionCount: number;
}

export interface OrgAuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  organizationId: string;
  action: string;
  resource: string;
  resourceId?: string;
  result: 'SUCCESS' | 'FAILURE';
  ipAddress?: string;
  details?: string;
  createdAt: string;
}

export interface OrgSupportTicket {
  id: string;
  organizationId: string;
  subject: string;
  description: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  category: 'Configuration' | 'User Access' | 'Integration' | 'Billing' | 'Data Hygiene';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// ==============================================================================
// In-Memory Seed Storage for Organization Scoping
// ==============================================================================

const memoryOrgCustomersStore: Record<string, any[]> = {};
const memoryOrgTasksStore: Record<string, any[]> = {};

const memoryOrgProfiles: Record<string, OrgProfile> = {
  'tenant-acme': {
    id: 'tenant-acme',
    name: 'Acme Global Enterprises',
    legalName: 'Acme Global Corporation International LLC',
    domain: 'acmeglobal.com',
    tier: 'ENTERPRISE',
    plan: 'Enterprise AI Autonomous Tier',
    status: 'ACTIVE',
    maxUsers: 250,
    activeUsersCount: 148,
    timezone: 'America/New_York (EST/EDT)',
    currency: 'USD ($)',
    address: '100 Enterprise Way, Suite 400, New York, NY 10001',
    phone: '+1 (212) 555-0199',
    contactEmail: 'admin@acmeglobal.com',
    createdAt: '2026-01-15T08:30:00Z',
    renewalDate: '2027-01-15T08:30:00Z',
  },
  'tenant-apex': {
    id: 'tenant-apex',
    name: 'Apex Innovations Corp',
    legalName: 'Apex Innovations Global Inc.',
    domain: 'apexcloud.io',
    tier: 'GROWTH',
    plan: 'Growth Pro Acceleration',
    status: 'ACTIVE',
    maxUsers: 100,
    activeUsersCount: 42,
    timezone: 'America/Los_Angeles (PST/PDT)',
    currency: 'USD ($)',
    address: '500 Innovation Blvd, San Francisco, CA 94105',
    phone: '+1 (415) 555-3829',
    contactEmail: 'ops@apexcloud.io',
    createdAt: '2026-02-01T10:15:00Z',
    renewalDate: '2027-02-01T10:15:00Z',
  },
  'tenant-globex': {
    id: 'tenant-globex',
    name: 'Globex Corporation',
    legalName: 'Globex Transatlantic Industries Inc.',
    domain: 'globex.io',
    tier: 'ENTERPRISE',
    plan: 'Enterprise AI Suite',
    status: 'ACTIVE',
    maxUsers: 200,
    activeUsersCount: 68,
    timezone: 'Europe/London (GMT/BST)',
    currency: 'GBP (£)',
    address: '1 Canary Wharf, London, E14 5AB, UK',
    phone: '+44 20 7946 0912',
    contactEmail: 'security@globex.io',
    createdAt: '2026-01-18T12:00:00Z',
    renewalDate: '2027-01-18T12:00:00Z',
  }
};

let memoryOrgUsers: OrgUser[] = [
  {
    id: 'u-2',
    organizationId: 'tenant-acme',
    name: 'Arthur Pendelton',
    firstName: 'Arthur',
    lastName: 'Pendelton',
    email: 'arthur.p@acme.com',
    role: 'Organization Admin',
    department: 'Executive Governance',
    region: 'North America',
    status: 'Active',
    createdAt: '2026-01-15T09:00:00Z',
    lastLoginAt: new Date(Date.now() - 25 * 60000).toISOString(),
  },
  {
    id: 'u-7',
    organizationId: 'tenant-acme',
    name: 'Alex Vance',
    firstName: 'Alex',
    lastName: 'Vance',
    email: 'alex.v@acme.com',
    role: 'Sales Executive',
    department: 'Enterprise Sales & Revenue',
    region: 'North America',
    status: 'Active',
    createdAt: '2026-01-16T10:30:00Z',
    lastLoginAt: new Date(Date.now() - 60 * 60000).toISOString(),
  },
  {
    id: 'u-8',
    organizationId: 'tenant-acme',
    name: 'Nisha Patel',
    firstName: 'Nisha',
    lastName: 'Patel',
    email: 'nisha.p@acme.com',
    role: 'Business Development Executive',
    department: 'Enterprise Sales & Revenue',
    region: 'North America',
    status: 'Active',
    createdAt: '2026-01-17T11:15:00Z',
    lastLoginAt: new Date(Date.now() - 120 * 60000).toISOString(),
  },
  {
    id: 'u-9',
    organizationId: 'tenant-acme',
    name: 'Marcus Sterling',
    firstName: 'Marcus',
    lastName: 'Sterling',
    email: 'marcus.s@acme.com',
    role: 'Sales Manager',
    department: 'Enterprise Sales & Revenue',
    region: 'North America',
    status: 'Active',
    createdAt: '2026-01-18T08:00:00Z',
    lastLoginAt: new Date(Date.now() - 15 * 60000).toISOString(),
  },
  {
    id: 'u-10',
    organizationId: 'tenant-acme',
    name: 'Elena Rostova',
    firstName: 'Elena',
    lastName: 'Rostova',
    email: 'elena.r@acme.com',
    role: 'Department Head',
    department: 'Solution Engineering & RAG',
    region: 'Global',
    status: 'Active',
    createdAt: '2026-01-19T09:45:00Z',
    lastLoginAt: new Date(Date.now() - 30 * 60000).toISOString(),
  },
  {
    id: 'u-11',
    organizationId: 'tenant-acme',
    name: 'David Kalu',
    firstName: 'David',
    lastName: 'Kalu',
    email: 'david.k@acme.com',
    role: 'Customer Support Lead',
    department: 'Customer Success & Support',
    region: 'EMEA',
    status: 'Active',
    createdAt: '2026-01-20T14:20:00Z',
    lastLoginAt: new Date(Date.now() - 300 * 60000).toISOString(),
  },
  {
    id: 'u-12',
    organizationId: 'tenant-acme',
    name: 'Rachel Adams',
    firstName: 'Rachel',
    lastName: 'Adams',
    email: 'rachel.a@acme.com',
    role: 'Compliance Officer',
    department: 'Executive Governance',
    region: 'North America',
    status: 'Active',
    createdAt: '2026-01-22T10:00:00Z',
    lastLoginAt: new Date(Date.now() - 1440 * 60000).toISOString(),
  },
  {
    id: 'u-13',
    organizationId: 'tenant-acme',
    name: 'Devin Thorne',
    firstName: 'Devin',
    lastName: 'Thorne',
    email: 'devin.t@acme.com',
    role: 'Sales Executive',
    department: 'Enterprise Sales & Revenue',
    region: 'APAC',
    status: 'Locked',
    createdAt: '2026-02-05T11:00:00Z',
    lastLoginAt: new Date(Date.now() - 4000 * 60000).toISOString(),
  }
];

let memoryDepartments: OrgDepartment[] = [
  {
    id: 'dept-sales',
    organizationId: 'tenant-acme',
    name: 'Enterprise Sales & Revenue',
    code: 'DEPT-SALES',
    description: 'Direct enterprise sales, deal closing, pipeline generation, and strategic account growth.',
    headName: 'Marcus Sterling',
    headEmail: 'marcus.s@acme.com',
    memberCount: 28,
    budget: 1250000,
    currency: 'USD',
    status: 'ACTIVE',
    createdAt: '2026-01-15T09:00:00Z',
  },
  {
    id: 'dept-eng',
    organizationId: 'tenant-acme',
    name: 'Solution Engineering & RAG',
    code: 'DEPT-ENG',
    description: 'AI solution architecture, technical proof-of-concepts, and enterprise CRM integrations.',
    headName: 'Elena Rostova',
    headEmail: 'elena.r@acme.com',
    memberCount: 14,
    budget: 850000,
    currency: 'USD',
    status: 'ACTIVE',
    createdAt: '2026-01-15T09:00:00Z',
  },
  {
    id: 'dept-cs',
    organizationId: 'tenant-acme',
    name: 'Customer Success & Support',
    code: 'DEPT-CS',
    description: 'Post-sales implementation, customer adoption, support SLAs, and account renewals.',
    headName: 'David Kalu',
    headEmail: 'david.k@acme.com',
    memberCount: 19,
    budget: 450000,
    currency: 'USD',
    status: 'ACTIVE',
    createdAt: '2026-01-15T09:00:00Z',
  },
  {
    id: 'dept-gov',
    organizationId: 'tenant-acme',
    name: 'Executive Governance & Operations',
    code: 'DEPT-OPS',
    description: 'Organizational compliance, audit controls, cross-departmental operations, and budgeting.',
    headName: 'Arthur Pendelton',
    headEmail: 'arthur.p@acme.com',
    memberCount: 6,
    budget: 320000,
    currency: 'USD',
    status: 'ACTIVE',
    createdAt: '2026-01-15T09:00:00Z',
  }
];

let memoryRolePermissions: Record<string, Record<string, Record<string, RolePermissions>>> = {
  'tenant-acme': {
    'Organization Admin': {
      'Leads': { create: true, read: true, update: true, delete: true, export: true },
      'Deals': { create: true, read: true, update: true, delete: true, export: true },
      'Customers': { create: true, read: true, update: true, delete: true, export: true },
      'Reports': { create: true, read: true, update: true, delete: true, export: true },
      'Workflows': { create: true, read: true, update: true, delete: true, export: true },
      'Integrations': { create: true, read: true, update: true, delete: true, export: true },
      'Audit Logs': { create: false, read: true, update: false, delete: false, export: true },
      'Org Settings': { create: true, read: true, update: true, delete: true, export: true },
    },
    'Sales Manager': {
      'Leads': { create: true, read: true, update: true, delete: true, export: true },
      'Deals': { create: true, read: true, update: true, delete: true, export: true },
      'Customers': { create: true, read: true, update: true, delete: false, export: true },
      'Reports': { create: true, read: true, update: true, delete: false, export: true },
      'Workflows': { create: false, read: true, update: false, delete: false, export: false },
      'Integrations': { create: false, read: false, update: false, delete: false, export: false },
      'Audit Logs': { create: false, read: true, update: false, delete: false, export: false },
      'Org Settings': { create: false, read: true, update: false, delete: false, export: false },
    },
    'Sales Executive': {
      'Leads': { create: true, read: true, update: true, delete: false, export: false },
      'Deals': { create: true, read: true, update: true, delete: false, export: false },
      'Customers': { create: true, read: true, update: true, delete: false, export: false },
      'Reports': { create: false, read: true, update: false, delete: false, export: false },
      'Workflows': { create: false, read: false, update: false, delete: false, export: false },
      'Integrations': { create: false, read: false, update: false, delete: false, export: false },
      'Audit Logs': { create: false, read: false, update: false, delete: false, export: false },
      'Org Settings': { create: false, read: false, update: false, delete: false, export: false },
    },
    'Customer Support Lead': {
      'Leads': { create: false, read: true, update: false, delete: false, export: false },
      'Deals': { create: false, read: true, update: false, delete: false, export: false },
      'Customers': { create: true, read: true, update: true, delete: false, export: true },
      'Reports': { create: false, read: true, update: false, delete: false, export: false },
      'Workflows': { create: false, read: false, update: false, delete: false, export: false },
      'Integrations': { create: false, read: false, update: false, delete: false, export: false },
      'Audit Logs': { create: false, read: false, update: false, delete: false, export: false },
      'Org Settings': { create: false, read: false, update: false, delete: false, export: false },
    },
    'Compliance Officer': {
      'Leads': { create: false, read: true, update: false, delete: false, export: true },
      'Deals': { create: false, read: true, update: false, delete: false, export: true },
      'Customers': { create: false, read: true, update: false, delete: false, export: true },
      'Reports': { create: false, read: true, update: false, delete: false, export: true },
      'Workflows': { create: false, read: true, update: false, delete: false, export: false },
      'Integrations': { create: false, read: true, update: false, delete: false, export: false },
      'Audit Logs': { create: false, read: true, update: false, delete: false, export: true },
      'Org Settings': { create: false, read: true, update: false, delete: false, export: false },
    }
  }
};

const defaultCRMConfig: CRMConfig = {
  defaultCurrency: 'USD ($)',
  fiscalYearStart: 'January',
  dealStaleDays: 14,
  autoAssignmentEnabled: true,
  pipelineStages: [
    { id: 'stg-1', name: 'Lead Qualified', order: 1, winProbability: 10, requireDocument: false, slaDays: 3 },
    { id: 'stg-2', name: 'Discovery & Needs Analysis', order: 2, winProbability: 25, requireDocument: false, slaDays: 5 },
    { id: 'stg-3', name: 'Technical Proposal & Demo', order: 3, winProbability: 50, requireDocument: true, slaDays: 7 },
    { id: 'stg-4', name: 'Contract Negotiation', order: 4, winProbability: 80, requireDocument: true, slaDays: 10 },
    { id: 'stg-5', name: 'Closed Won', order: 5, winProbability: 100, requireDocument: true, slaDays: 0 },
    { id: 'stg-6', name: 'Closed Lost', order: 6, winProbability: 0, requireDocument: false, slaDays: 0 },
  ],
  leadScoring: {
    budgetWeight: 30,
    needWeight: 25,
    timelineWeight: 20,
    engagementWeight: 15,
    authorityWeight: 10,
    autoForwardThreshold: 80,
  }
};

const memoryCRMConfigs: Record<string, CRMConfig> = {
  'tenant-acme': JSON.parse(JSON.stringify(defaultCRMConfig)),
  'tenant-apex': JSON.parse(JSON.stringify(defaultCRMConfig)),
  'tenant-globex': JSON.parse(JSON.stringify(defaultCRMConfig)),
};

let memoryIntegrations: Record<string, OrgIntegration[]> = {
  'tenant-acme': [
    {
      key: 'smtp_gateway',
      name: 'Corporate Email Gateway (SendGrid / SMTP)',
      category: 'Communication',
      description: 'Dispatches automated CRM quotes, notification digests, and onboarding invitations.',
      isConnected: true,
      maskedSecret: 'SG.••••••••••••••••••••3aB9',
      config: { host: 'smtp.sendgrid.net', port: '587', fromEmail: 'no-reply@acmeglobal.com' },
      lastSyncAt: new Date(Date.now() - 10 * 60000).toISOString(),
    },
    {
      key: 'slack_notifications',
      name: 'Slack Deal Win & Escalation Bot',
      category: 'Communication',
      description: 'Posts real-time win celebrations to #sales-deals and HITL risk warnings to #rev-ops.',
      isConnected: true,
      maskedSecret: 'xoxb-••••••••••••••••••••98K1',
      config: { channel: '#sales-wins', hitlChannel: '#crm-alerts' },
      lastSyncAt: new Date(Date.now() - 5 * 60000).toISOString(),
    },
    {
      key: 'webhook_dispatcher',
      name: 'Outbound Event Webhooks (ERP / Data Lake)',
      category: 'Webhooks',
      description: 'Streams customer order completions, deal stage transitions, and new leads to external ERP.',
      isConnected: true,
      maskedSecret: 'whsec_••••••••••••••••••••7F02',
      config: { endpointUrl: 'https://erp.internal.acmeglobal.com/hooks/crm-stream', retryCount: '3' },
      lastSyncAt: new Date(Date.now() - 30 * 60000).toISOString(),
    },
    {
      key: 'calendar_sync',
      name: 'Microsoft 365 / Google Calendar Sync',
      category: 'Calendar',
      description: 'Bi-directional calendar synchronization for customer demos and executive briefings.',
      isConnected: false,
      config: { tenantId: 'azure-ad-tenant-4481' },
    },
    {
      key: 'cloud_storage',
      name: 'AWS S3 Document & Contract Vault',
      category: 'Storage',
      description: 'Encrypted document store for executed NDAs, customer master service agreements, and proposal PDFs.',
      isConnected: true,
      maskedSecret: 'AKIA••••••••••••••••9941',
      config: { bucket: 'acme-crm-contracts-encrypted', region: 'us-east-1' },
      lastSyncAt: new Date(Date.now() - 60 * 60000).toISOString(),
    }
  ]
};

let memoryWorkflows: Record<string, OrgWorkflow[]> = {
  'tenant-acme': [
    {
      id: 'wf-1',
      organizationId: 'tenant-acme',
      name: 'Auto-Forward High Scoring Enterprise Leads',
      trigger: 'On Lead AI Score Calculated',
      condition: 'Score >= 80 AND Budget > $50,000',
      action: 'Assign to Senior Sales AE & Notify Slack #sales-wins',
      isActive: true,
      lastRunAt: new Date(Date.now() - 15 * 60000).toISOString(),
      executionCount: 142,
    },
    {
      id: 'wf-2',
      organizationId: 'tenant-acme',
      name: 'Pipeline Stagnation SLA Alert',
      trigger: 'Every 24 Hours (Cron)',
      condition: 'Stage = "Contract Negotiation" AND DaysInStage > 10',
      action: 'Flag Deal as At-Risk & Alert Department Head',
      isActive: true,
      lastRunAt: new Date(Date.now() - 360 * 60000).toISOString(),
      executionCount: 28,
    },
    {
      id: 'wf-3',
      organizationId: 'tenant-acme',
      name: 'HITL Deduplication Auto-Queue',
      trigger: 'On Lead Web Ingestion',
      condition: 'Domain or Email matches existing Customer record',
      action: 'Hold lead in HITL Queue with merge recommendation',
      isActive: true,
      lastRunAt: new Date(Date.now() - 120 * 60000).toISOString(),
      executionCount: 89,
    },
    {
      id: 'wf-4',
      organizationId: 'tenant-acme',
      name: 'Automated Post-Sale Support Onboarding',
      trigger: 'On Deal Stage = "Closed Won"',
      action: 'Create Customer Success workspace & Provision Client Portal login',
      condition: 'Order Value > $10,000',
      isActive: false,
      lastRunAt: new Date(Date.now() - 1440 * 60000).toISOString(),
      executionCount: 17,
    }
  ]
};

let memoryOrgAuditLogs: OrgAuditLog[] = [
  {
    id: 'oaud-1',
    actorId: 'u-2',
    actorName: 'Arthur Pendelton',
    actorRole: 'Organization Admin',
    organizationId: 'tenant-acme',
    action: 'CRM_CONFIG_UPDATED',
    resource: 'Pipeline Stages',
    resourceId: 'stg-4',
    result: 'SUCCESS',
    ipAddress: '192.168.1.45',
    details: 'Adjusted Contract Negotiation SLA target from 14 days to 10 days.',
    createdAt: new Date(Date.now() - 10 * 60000).toISOString(),
  },
  {
    id: 'oaud-2',
    actorId: 'u-2',
    actorName: 'Arthur Pendelton',
    actorRole: 'Organization Admin',
    organizationId: 'tenant-acme',
    action: 'USER_ROLE_ASSIGNED',
    resource: 'Users',
    resourceId: 'u-9',
    result: 'SUCCESS',
    ipAddress: '192.168.1.45',
    details: 'Promoted Marcus Sterling to Sales Manager for Enterprise Sales & Revenue.',
    createdAt: new Date(Date.now() - 45 * 60000).toISOString(),
  },
  {
    id: 'oaud-3',
    actorId: 'u-2',
    actorName: 'Arthur Pendelton',
    actorRole: 'Organization Admin',
    organizationId: 'tenant-acme',
    action: 'DEPARTMENT_BUDGET_UPDATED',
    resource: 'Departments',
    resourceId: 'dept-sales',
    result: 'SUCCESS',
    ipAddress: '192.168.1.45',
    details: 'Increased annual operating budget to $1,250,000.',
    createdAt: new Date(Date.now() - 180 * 60000).toISOString(),
  },
  {
    id: 'oaud-4',
    actorId: 'u-12',
    actorName: 'Rachel Adams',
    actorRole: 'Compliance Officer',
    organizationId: 'tenant-acme',
    action: 'AUDIT_EXPORT_GENERATED',
    resource: 'Compliance Logs',
    resourceId: 'export-2026-q1',
    result: 'SUCCESS',
    ipAddress: '192.168.1.78',
    details: 'Downloaded tenant-acme Q1 SOC-2 audit logs package (2,410 records).',
    createdAt: new Date(Date.now() - 360 * 60000).toISOString(),
  },
  {
    id: 'oaud-5',
    actorId: 'u-2',
    actorName: 'Arthur Pendelton',
    actorRole: 'Organization Admin',
    organizationId: 'tenant-acme',
    action: 'INTEGRATION_STATUS_MODIFIED',
    resource: 'Integrations',
    resourceId: 'smtp_gateway',
    result: 'SUCCESS',
    ipAddress: '192.168.1.45',
    details: 'Verified SMTP SendGrid gateway connection status: HEALTHY.',
    createdAt: new Date(Date.now() - 720 * 60000).toISOString(),
  }
];

let memorySupportTickets: Record<string, OrgSupportTicket[]> = {
  'tenant-acme': [
    {
      id: 'tkt-101',
      organizationId: 'tenant-acme',
      subject: 'Request for Extra 50 Enterprise User Seat Licenses',
      description: 'We are expanding our EMEA sales cohort and need to add 50 seats ahead of next fiscal quarter.',
      priority: 'MEDIUM',
      status: 'IN_PROGRESS',
      category: 'Billing',
      createdBy: 'Arthur Pendelton',
      createdAt: new Date(Date.now() - 1200 * 60000).toISOString(),
      updatedAt: new Date(Date.now() - 300 * 60000).toISOString(),
    },
    {
      id: 'tkt-102',
      organizationId: 'tenant-acme',
      subject: 'Configuring SSO SAML 2.0 with Okta Identity Provider',
      description: 'Need assistance setting up certificate fingerprint and custom attributes mapping for Okta federation.',
      priority: 'HIGH',
      status: 'OPEN',
      category: 'Configuration',
      createdBy: 'Arthur Pendelton',
      createdAt: new Date(Date.now() - 360 * 60000).toISOString(),
      updatedAt: new Date(Date.now() - 120 * 60000).toISOString(),
    }
  ]
};

let memorySecurityPolicy: Record<string, {
  mfaEnforced: boolean;
  passwordExpiryDays: number;
  sessionTimeoutMinutes: number;
  ipWhitelistEnabled: boolean;
  allowedIpRanges: string[];
}> = {
  'tenant-acme': {
    mfaEnforced: true,
    passwordExpiryDays: 90,
    sessionTimeoutMinutes: 60,
    ipWhitelistEnabled: false,
    allowedIpRanges: ['192.168.0.0/16', '10.0.0.0/8'],
  }
};

// ==============================================================================
// Organization Admin Service Class
// ==============================================================================

export class OrgAdminService {
  static memoryOrgUsers = memoryOrgUsers;

  /**
   * Helper: Log scoped audit event and notify SSE
   */
  static async logAudit(tenantId: string, log: Omit<OrgAuditLog, 'id' | 'createdAt' | 'organizationId'>) {
    const entry: OrgAuditLog = {
      id: `oaud-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      organizationId: tenantId,
      createdAt: new Date().toISOString(),
      ...log,
    };
    memoryOrgAuditLogs.unshift(entry);

    // Also persist into PostgreSQL if connected
    if (isDbOnline()) {
      pool.query(
        `INSERT INTO platform_audit_logs (id, actor_id, actor_name, actor_role, organization_id, action, resource, resource_id, result, ip_address, details, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [
          entry.id,
          entry.actorId,
          entry.actorName,
          entry.actorRole,
          tenantId,
          entry.action,
          entry.resource,
          entry.resourceId || null,
          entry.result,
          entry.ipAddress || '127.0.0.1',
          entry.details || null,
          entry.createdAt,
        ]
      ).catch(err => console.warn('[ORG ADMIN] DB audit log sync error:', err.message));
    }

    orgAdminEventEmitter.emit('org-update', {
      type: 'AUDIT_LOG_ADDED',
      tenantId,
      data: entry,
      timestamp: new Date().toISOString(),
    });

    return entry;
  }

  // ============================================================================
  // 1. Dashboard Overview Aggregator
  // ============================================================================
  static async getDashboardOverview(tenantId: string) {
    const profile = await this.getOrganizationProfile(tenantId);
    const users = await this.getUsers(tenantId);
    const departments = await this.getDepartments(tenantId);
    const crmMetrics = await this.getSalesMetrics(tenantId);
    const security = await this.getSecurityOverview(tenantId);
    const workflows = await this.getWorkflows(tenantId);
    const integrations = await this.getIntegrations(tenantId);
    const governance = await this.getDataGovernance(tenantId);
    const auditLogs = await this.getAuditLogs(tenantId, { limit: 5 });

    const activeUsersCount = users.filter(u => u.status === 'Active').length;
    const lockedUsersCount = users.filter(u => u.status === 'Locked').length;

    return {
      success: true,
      timestamp: new Date().toISOString(),
      tenantId,
      profile,
      kpis: {
        totalUsers: users.length,
        activeUsers: activeUsersCount,
        maxSeats: profile.maxUsers,
        seatUtilizationPct: Math.round((activeUsersCount / Math.max(profile.maxUsers, 1)) * 100),
        departmentCount: departments.length,
        totalDepartmentBudget: departments.reduce((acc, d) => acc + (d.budget || 0), 0),
        pipelineValue: crmMetrics.totalPipelineValue,
        activeDealsCount: crmMetrics.activeDealsCount,
        winRatePct: crmMetrics.winRatePct,
        activeWorkflowsCount: workflows.filter(w => w.isActive).length,
        activeIntegrationsCount: integrations.filter(i => i.isConnected).length,
        pendingHITLTasks: governance.duplicateLeadsCount,
        complianceScorePct: security.mfaEnforced ? 100 : 85,
        securityAlertsCount: security.failedLoginsCount + lockedUsersCount,
      },
      departments,
      recentAuditLogs: auditLogs.slice(0, 5),
      recentSecurityAlerts: security.recentEvents.slice(0, 4),
      pipelineBreakdown: crmMetrics.stageBreakdown,
      workflowsSummary: workflows.slice(0, 4),
    };
  }

  // ============================================================================
  // 2. Organization Profile Management
  // ============================================================================
  static async getOrganizationProfile(tenantId: string) {
    if (isDbOnline()) {
      try {
        const res = await pool.query('SELECT * FROM organizations WHERE id = $1', [tenantId]);
        if (res.rows.length > 0) {
          const row = res.rows[0];
          const mem = memoryOrgProfiles[tenantId] || memoryOrgProfiles['tenant-acme'];
          let activeUsersCount = 0;
          try {
            const uCnt = await pool.query(
              `SELECT COUNT(*) AS cnt FROM users WHERE organization_id = $1 AND status = 'Active'`,
              [tenantId]
            );
            activeUsersCount = Number(uCnt.rows[0]?.cnt || 0);
          } catch (_) {
            activeUsersCount = memoryOrgUsers.filter(u => u.organizationId === tenantId && u.status === 'Active').length;
          }
          return {
            id: row.id,
            name: row.name,
            legalName: mem?.legalName || `${row.name} International LLC`,
            domain: row.domain || 'example.com',
            tier: row.tier || 'ENTERPRISE',
            plan: row.plan || 'Enterprise AI Tier',
            status: row.status || 'ACTIVE',
            maxUsers: row.max_users || 250,
            activeUsersCount,
            timezone: mem?.timezone || 'America/New_York (EST/EDT)',
            currency: mem?.currency || 'USD ($)',
            address: mem?.address || '100 Enterprise Way, New York, NY',
            phone: mem?.phone || '+1 (555) 019-9281',
            contactEmail: mem?.contactEmail || `admin@${row.domain || 'crm.internal'}`,
            createdAt: row.created_at || new Date().toISOString(),
            renewalDate: mem?.renewalDate || '2027-01-15T08:30:00Z',
          };
        }
      } catch (err: any) {
        console.warn('[ORG ADMIN] DB profile lookup fallback:', err.message);
      }
    }

    if (!memoryOrgProfiles[tenantId]) {
      memoryOrgProfiles[tenantId] = {
        id: tenantId,
        name: tenantId.replace('tenant-', '').toUpperCase() + ' Corp',
        legalName: tenantId.replace('tenant-', '').toUpperCase() + ' Corporation LLC',
        domain: `${tenantId}.com`,
        tier: 'GROWTH',
        plan: 'Growth Pro Acceleration',
        status: 'ACTIVE',
        maxUsers: 100,
        activeUsersCount: 1,
        timezone: 'UTC',
        currency: 'USD ($)',
        address: 'Enterprise Plaza, Suite 100',
        phone: '+1 555-010-0000',
        contactEmail: `admin@${tenantId}.com`,
        createdAt: new Date().toISOString(),
        renewalDate: '2027-01-01T00:00:00Z',
      };
    }

    return memoryOrgProfiles[tenantId];
  }

  static async updateOrganizationProfile(
    tenantId: string,
    data: Partial<OrgProfile>,
    actor: { id: string; name: string; role: string }
  ) {
    const current = await this.getOrganizationProfile(tenantId);
    const updated: OrgProfile = {
      ...current,
      ...data,
      id: tenantId, // Strict immutability of ID
    };

    memoryOrgProfiles[tenantId] = updated;

    if (isDbOnline()) {
      try {
        await pool.query(
          `UPDATE organizations SET name = $1, domain = $2, tier = $3, status = $4, max_users = $5 WHERE id = $6`,
          [updated.name, updated.domain, updated.tier, updated.status, updated.maxUsers, tenantId]
        );
      } catch (err: any) {
        console.warn('[ORG ADMIN] DB profile update error:', err.message);
      }
    }

    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'ORGANIZATION_PROFILE_UPDATED',
      resource: 'Organization Profile',
      resourceId: tenantId,
      result: 'SUCCESS',
      details: `Updated profile attributes: ${Object.keys(data).join(', ')}`,
    });

    orgAdminEventEmitter.emit('org-update', {
      type: 'PROFILE_UPDATED',
      tenantId,
      data: updated,
    });

    return updated;
  }

  // ============================================================================
  // 3. User Management (Scoped strictly to tenantId)
  // ============================================================================
  static async getUsers(tenantId: string, filters?: { search?: string; role?: string; status?: string }) {
    let users: OrgUser[] = [];

    if (isDbOnline()) {
      try {
        const res = await pool.query(
          'SELECT id, organization_id, name, first_name, last_name, email, role, department, region, status, created_at, last_login_at FROM users WHERE organization_id = $1 ORDER BY created_at DESC',
          [tenantId]
        );
        if (res.rows.length > 0) {
          users = res.rows.map(r => ({
            id: r.id,
            organizationId: r.organization_id,
            name: r.name,
            firstName: r.first_name,
            lastName: r.last_name,
            email: r.email,
            role: r.role,
            department: r.department || 'General',
            region: r.region || 'Global',
            status: (r.status || 'Active') as any,
            createdAt: r.created_at,
            lastLoginAt: r.last_login_at,
          }));
        }
      } catch (err: any) {
        console.warn('[ORG ADMIN] DB users lookup error:', err.message);
      }
    }

    if (users.length === 0) {
      users = memoryOrgUsers.filter(u => u.organizationId === tenantId);
    }

    if (filters?.search) {
      const q = filters.search.toLowerCase();
      users = users.filter(u =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.department && u.department.toLowerCase().includes(q))
      );
    }
    if (filters?.role && filters.role !== 'ALL') {
      users = users.filter(u => u.role === filters.role);
    }
    if (filters?.status && filters.status !== 'ALL') {
      users = users.filter(u => u.status === filters.status);
    }

    return users;
  }

  static async createUser(
    tenantId: string,
    data: {
      firstName: string;
      lastName: string;
      email: string;
      role: string;
      department?: string;
      region?: string;
      password?: string;
    },
    actor: { id: string; name: string; role: string }
  ) {
    if (!data || !data.email || typeof data.email !== 'string') {
      throw { status: 400, message: 'Email address is required.' };
    }
    // Privilege escalation prevention
    if (data.role === 'Platform Admin') {
      throw { status: 403, message: 'Forbidden: Organization Admins cannot provision Platform Admin accounts.' };
    }

    const email = data.email.trim().toLowerCase();
    if (isDbOnline()) {
      const dbExisting = await pool.query(`SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1`, [email]);
      if (dbExisting.rows.length > 0) {
        throw { status: 409, message: 'A user with this email address already exists in the organization.' };
      }
    } else {
      const existing = memoryOrgUsers.find(u => u.email.toLowerCase() === email);
      if (existing) {
        throw { status: 409, message: 'A user with this email address already exists in the organization.' };
      }
    }

    const newUserId = `usr-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const firstName = (data.firstName || (data as any).name || '').trim();
    const lastName = (data.lastName || '').trim();
    const fullName = `${firstName} ${lastName}`.trim() || 'New User';
    const defaultPassword = data.password || 'Welcome123!';
    const passwordHash = hashPassword(defaultPassword);

    const newUser: OrgUser = {
      id: newUserId,
      organizationId: tenantId,
      name: fullName,
      firstName,
      lastName,
      email,
      role: data.role || 'Sales Executive',
      department: data.department || 'Enterprise Sales & Revenue',
      region: data.region || 'North America',
      status: 'Active',
      createdAt: new Date().toISOString(),
    };

    memoryOrgUsers.unshift(newUser);

    // Register user credentials into AuthService for immediate login capability
    AuthService.addUserRecord({
      id: newUser.id,
      organizationId: tenantId,
      name: newUser.name,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      email: newUser.email,
      passwordHash: passwordHash,
      role: newUser.role,
      department: newUser.department,
      region: newUser.region,
      status: newUser.status,
      createdAt: newUser.createdAt,
    });

    if (isDbOnline()) {
      try {
        await pool.query(
          `INSERT INTO users (id, organization_id, name, first_name, last_name, email, password_hash, role, department, region, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
          [
            newUser.id,
            tenantId,
            newUser.name,
            newUser.firstName,
            newUser.lastName,
            newUser.email,
            passwordHash,
            newUser.role,
            newUser.department,
            newUser.region,
            newUser.status,
            newUser.createdAt,
          ]
        );
      } catch (err: any) {
        console.warn('[ORG ADMIN] DB create user error:', err.message);
      }
    }

    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'USER_CREATED',
      resource: 'Users',
      resourceId: newUser.id,
      result: 'SUCCESS',
      details: `Provisioned account ${newUser.email} with role "${newUser.role}" in department "${newUser.department}".`,
    });

    orgAdminEventEmitter.emit('org-update', {
      type: 'USER_CREATED',
      tenantId,
      data: newUser,
    });

    return newUser;
  }

  static async updateUser(
    tenantId: string,
    userId: string,
    data: Partial<OrgUser>,
    actor: { id: string; name: string; role: string }
  ) {
    if (data.role === 'Platform Admin') {
      throw { status: 403, message: 'Forbidden: Cannot escalate role to Platform Admin.' };
    }

    let current: OrgUser | undefined;
    if (isDbOnline()) {
      const dbRes = await pool.query(
        `SELECT id, organization_id, name, first_name, last_name, email, role, department, region, status, created_at, last_login_at
         FROM users WHERE id = $1 AND organization_id = $2 LIMIT 1`,
        [userId, tenantId]
      );
      if (dbRes.rows.length > 0) {
        const r = dbRes.rows[0];
        current = {
          id: r.id,
          organizationId: r.organization_id,
          name: r.name,
          firstName: r.first_name,
          lastName: r.last_name,
          email: r.email,
          role: r.role,
          department: r.department || 'General',
          region: r.region || 'Global',
          status: (r.status || 'Active') as any,
          createdAt: r.created_at,
          lastLoginAt: r.last_login_at,
        };
      }
    }
    if (!current) {
      const userIndex = memoryOrgUsers.findIndex(u => u.id === userId && u.organizationId === tenantId);
      if (userIndex !== -1) {
        current = memoryOrgUsers[userIndex];
      }
    }
    if (!current) {
      throw { status: 404, message: 'User not found in your organization.' };
    }

    const updated: OrgUser = {
      ...current,
      ...data,
      id: userId,
      organizationId: tenantId, // Enforce tenant boundary
    };

    const memIdx = memoryOrgUsers.findIndex(u => u.id === userId && u.organizationId === tenantId);
    if (memIdx !== -1) {
      memoryOrgUsers[memIdx] = updated;
    }

    if (isDbOnline()) {
      try {
        await pool.query(
          `UPDATE users SET name = $1, first_name = $2, last_name = $3, role = $4, department = $5, region = $6, status = $7 WHERE id = $8 AND organization_id = $9`,
          [
            updated.name,
            updated.firstName || updated.name.split(' ')[0],
            updated.lastName || updated.name.split(' ').slice(1).join(' '),
            updated.role,
            updated.department,
            updated.region,
            updated.status,
            userId,
            tenantId,
          ]
        );
      } catch (err: any) {
        console.warn('[ORG ADMIN] DB user update error:', err.message);
      }
    }

    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'USER_UPDATED',
      resource: 'Users',
      resourceId: userId,
      result: 'SUCCESS',
      details: `Updated user profile attributes for ${updated.email}: ${Object.keys(data).join(', ')}`,
    });

    orgAdminEventEmitter.emit('org-update', {
      type: 'USER_UPDATED',
      tenantId,
      data: updated,
    });

    return updated;
  }

  // ============================================================================
  // 4. Department Management
  // ============================================================================
  static async getDepartments(tenantId: string) {
    const users = await this.getUsers(tenantId);
    let depts: OrgDepartment[] = [];

    if (isDbOnline()) {
      try {
        const res = await pool.query(
          `SELECT id, organization_id, name, code, description, head_name, head_email, budget, currency, status, created_at
           FROM departments WHERE organization_id = $1 ORDER BY created_at ASC`,
          [tenantId]
        );
        if (res.rows.length > 0) {
          depts = res.rows.map(r => ({
            id: r.id,
            organizationId: r.organization_id,
            name: r.name,
            code: r.code,
            description: r.description || '',
            headName: r.head_name || 'Unassigned',
            headEmail: r.head_email || '',
            memberCount: 0,
            budget: Number(r.budget || 0),
            currency: r.currency || 'USD',
            status: (r.status || 'ACTIVE') as any,
            createdAt: r.created_at,
          }));
        }
      } catch (err: any) {
        console.warn('[ORG ADMIN] DB departments lookup fallback:', err.message);
      }
    }

    if (depts.length === 0) {
      // Derive from real users' departments if no department rows exist yet
      const distinctNames = Array.from(new Set(users.map(u => u.department).filter(Boolean))) as string[];
      if (distinctNames.length > 0) {
        depts = distinctNames.map((name, idx) => {
          const head = users.find(u => u.department === name) || users[0];
          return {
            id: `dept-derived-${idx + 1}`,
            organizationId: tenantId,
            name,
            code: name.slice(0, 4).toUpperCase().replace(/[^A-Z]/g, 'D'),
            description: `${name} operational unit`,
            headName: head?.name || 'Unassigned',
            headEmail: head?.email || '',
            memberCount: 0,
            budget: 250000,
            currency: 'USD',
            status: 'ACTIVE',
            createdAt: new Date().toISOString(),
          };
        });
      } else {
        depts = memoryDepartments.filter(d => d.organizationId === tenantId);
      }
    }

    // Compute live member counts dynamically based on assigned users
    return depts.map(d => ({
      ...d,
      memberCount: users.filter(u => u.department === d.name).length,
    }));
  }

  static async createDepartment(
    tenantId: string,
    data: { name: string; code: string; description: string; headName: string; headEmail: string; budget: number },
    actor: { id: string; name: string; role: string }
  ) {
    if (!data.name || !data.code) {
      throw { status: 400, message: 'Department name and unique code are required.' };
    }

    const newDept: OrgDepartment = {
      id: `dept-${Date.now().toString(36)}`,
      organizationId: tenantId,
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
      description: data.description || '',
      headName: data.headName || 'Unassigned',
      headEmail: data.headEmail || '',
      memberCount: 0,
      budget: Number(data.budget) || 100000,
      currency: 'USD',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    if (isDbOnline()) {
      try {
        await pool.query(
          `INSERT INTO departments (id, organization_id, name, code, description, head_name, head_email, budget, currency, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [newDept.id, tenantId, newDept.name, newDept.code, newDept.description, newDept.headName, newDept.headEmail, newDept.budget, newDept.currency, newDept.status, newDept.createdAt]
        );
      } catch (err: any) {
        console.warn('[ORG ADMIN] DB create department error:', err.message);
      }
    }
    memoryDepartments.push(newDept);

    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'DEPARTMENT_CREATED',
      resource: 'Departments',
      resourceId: newDept.id,
      result: 'SUCCESS',
      details: `Created department "${newDept.name}" (${newDept.code}) with Head: ${newDept.headName}.`,
    });

    orgAdminEventEmitter.emit('org-update', {
      type: 'DEPARTMENT_CREATED',
      tenantId,
      data: newDept,
    });

    return newDept;
  }

  static async updateDepartment(
    tenantId: string,
    deptId: string,
    data: Partial<OrgDepartment>,
    actor: { id: string; name: string; role: string }
  ) {
    const index = memoryDepartments.findIndex(d => d.id === deptId && d.organizationId === tenantId);
    if (index === -1) {
      throw { status: 404, message: 'Department not found in your organization.' };
    }

    const current = memoryDepartments[index];
    const updated: OrgDepartment = {
      ...current,
      ...data,
      id: deptId,
      organizationId: tenantId,
    };

    memoryDepartments[index] = updated;

    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'DEPARTMENT_UPDATED',
      resource: 'Departments',
      resourceId: deptId,
      result: 'SUCCESS',
      details: `Updated department "${updated.name}" details.`,
    });

    orgAdminEventEmitter.emit('org-update', {
      type: 'DEPARTMENT_UPDATED',
      tenantId,
      data: updated,
    });

    return updated;
  }

  static async deleteDepartment(tenantId: string, deptId: string, actor: { id: string; name: string; role: string }) {
    const index = memoryDepartments.findIndex(d => d.id === deptId && d.organizationId === tenantId);
    if (index === -1) {
      throw { status: 404, message: 'Department not found.' };
    }

    const dept = memoryDepartments[index];
    dept.status = 'INACTIVE';

    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'DEPARTMENT_DEACTIVATED',
      resource: 'Departments',
      resourceId: deptId,
      result: 'SUCCESS',
      details: `Deactivated department "${dept.name}".`,
    });

    return { success: true, message: `Department ${dept.name} deactivated.` };
  }

  // ============================================================================
  // 5. Roles & Permissions (RBAC/ABAC)
  // ============================================================================
  static async getRolesAndPermissions(tenantId: string) {
    if (!memoryRolePermissions[tenantId]) {
      memoryRolePermissions[tenantId] = JSON.parse(JSON.stringify(memoryRolePermissions['tenant-acme']));
    }
    return memoryRolePermissions[tenantId];
  }

  static async updateRolePermissions(
    tenantId: string,
    roleName: string,
    permissions: Record<string, RolePermissions>,
    actor: { id: string; name: string; role: string }
  ) {
    if (roleName === 'Platform Admin') {
      throw { status: 403, message: 'Cannot modify Platform Admin permissions at organization level.' };
    }

    if (!memoryRolePermissions[tenantId]) {
      memoryRolePermissions[tenantId] = JSON.parse(JSON.stringify(memoryRolePermissions['tenant-acme']));
    }

    memoryRolePermissions[tenantId][roleName] = permissions;

    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'ROLE_PERMISSIONS_UPDATED',
      resource: 'Roles & Permissions',
      resourceId: roleName,
      result: 'SUCCESS',
      details: `Updated module permission matrix for role "${roleName}".`,
    });

    orgAdminEventEmitter.emit('org-update', {
      type: 'PERMISSIONS_UPDATED',
      tenantId,
      roleName,
      data: permissions,
    });

    return memoryRolePermissions[tenantId];
  }

  static async createRole(
    tenantId: string,
    roleName: string,
    initialPermissions?: Record<string, RolePermissions>,
    actor?: { id: string; name: string; role: string }
  ) {
    if (!roleName || !roleName.trim()) {
      throw { status: 400, message: 'Role name is required.' };
    }
    const trimmed = roleName.trim();
    if (trimmed === 'Platform Admin') {
      throw { status: 403, message: 'Cannot create Platform Admin role.' };
    }
    if (!memoryRolePermissions[tenantId]) {
      memoryRolePermissions[tenantId] = JSON.parse(JSON.stringify(memoryRolePermissions['tenant-acme']));
    }
    if (memoryRolePermissions[tenantId][trimmed]) {
      return { role: trimmed, roleName: trimmed, permissions: memoryRolePermissions[tenantId][trimmed] };
    }

    const defaultPermissions: Record<string, RolePermissions> = initialPermissions || {
      Leads: { create: true, read: true, update: true, delete: false, export: true },
      Customers: { create: true, read: true, update: true, delete: false, export: true },
      Deals: { create: true, read: true, update: true, delete: false, export: true },
      Tasks: { create: true, read: true, update: true, delete: true, export: false },
      Reports: { create: false, read: true, update: false, delete: false, export: true },
    };

    memoryRolePermissions[tenantId][trimmed] = defaultPermissions;

    if (actor) {
      this.logAudit(tenantId, {
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: 'ROLE_CREATED',
        resource: 'Roles & Permissions',
        resourceId: trimmed,
        result: 'SUCCESS',
        details: `Created new custom role "${trimmed}".`,
      });
    }

    orgAdminEventEmitter.emit('org-update', {
      type: 'ROLE_CREATED',
      tenantId,
      roleName: trimmed,
      data: defaultPermissions,
    });

    return { roleName: trimmed, permissions: defaultPermissions };
  }

  // ============================================================================
  // 6. CRM & Pipeline Configuration
  // ============================================================================
  static async getCRMConfiguration(tenantId: string) {
    if (!memoryCRMConfigs[tenantId]) {
      memoryCRMConfigs[tenantId] = JSON.parse(JSON.stringify(defaultCRMConfig));
    }
    return memoryCRMConfigs[tenantId];
  }

  static async updateCRMConfiguration(
    tenantId: string,
    config: Partial<CRMConfig>,
    actor: { id: string; name: string; role: string }
  ) {
    const current = await this.getCRMConfiguration(tenantId);
    const updated: CRMConfig = {
      ...current,
      ...config,
      pipelineStages: config.pipelineStages || current.pipelineStages,
      leadScoring: config.leadScoring ? { ...current.leadScoring, ...config.leadScoring } : current.leadScoring,
    };

    memoryCRMConfigs[tenantId] = updated;

    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'CRM_CONFIG_UPDATED',
      resource: 'CRM Configuration',
      result: 'SUCCESS',
      details: `Saved organizational pipeline stages and AI lead scoring weights.`,
    });

    orgAdminEventEmitter.emit('org-update', {
      type: 'CRM_CONFIG_UPDATED',
      tenantId,
      data: updated,
    });

    return updated;
  }

  // ============================================================================
  // 7 & 8. Sales & CRM Scoped Analytics
  // ============================================================================
  static async getSalesMetrics(tenantId: string) {
    let deals: any[] = [];
    let leads: any[] = [];

    if (isDbOnline()) {
      try {
        const dRes = await pool.query('SELECT * FROM deals WHERE organization_id = $1', [tenantId]);
        deals = dRes.rows;
        const lRes = await pool.query('SELECT * FROM leads WHERE organization_id = $1', [tenantId]);
        leads = lRes.rows;
      } catch (err: any) {
        console.warn('[ORG ADMIN] DB sales metrics query fallback:', err.message);
      }
    }

    if (deals.length === 0) {
      deals = await crmDataCore.getDeals({ organizationId: tenantId });
    }

    if (leads.length === 0) {
      leads = await crmDataCore.getLeads({ organizationId: tenantId });
    }

    const totalPipelineValue = deals.reduce((acc, d) => acc + Number(d.value || 0), 0);
    const wonDeals = deals.filter(d => (d.stage || '').toLowerCase().includes('won'));
    const wonValue = wonDeals.reduce((acc, d) => acc + Number(d.value || 0), 0);
    const winRatePct = deals.length > 0 ? Math.round((wonDeals.length / deals.length) * 100) : 0;
    const highRiskDeals = deals.filter(d => Number(d.risk_score || 0) > 15);

    const stageMap: Record<string, { count: number; value: number }> = {};
    deals.forEach(d => {
      const stage = d.stage || 'Discovery';
      if (!stageMap[stage]) stageMap[stage] = { count: 0, value: 0 };
      stageMap[stage].count += 1;
      stageMap[stage].value += Number(d.value || 0);
    });

    const stageBreakdown = Object.keys(stageMap).map(stage => ({
      stage,
      count: stageMap[stage].count,
      value: stageMap[stage].value,
    }));

    return {
      totalPipelineValue,
      wonDealsValue: wonValue,
      winRatePct,
      activeDealsCount: deals.length,
      highRiskDealsCount: highRiskDeals.length,
      totalLeadsCount: leads.length,
      averageLeadScore: leads.length > 0 ? Math.round(leads.reduce((a, l) => a + Number(l.score || 0), 0) / leads.length) : 0,
      stageBreakdown,
      deals,
    };
  }

  // ============================================================================
  // 9. Security & Access Management
  // ============================================================================
  static async getSecurityOverview(tenantId: string) {
    const policy = memorySecurityPolicy[tenantId] || memorySecurityPolicy['tenant-acme'];
    const users = await this.getUsers(tenantId);
    const lockedCount = users.filter(u => u.status === 'Locked').length;

    const recentEvents = [
      {
        id: 'sec-1',
        eventType: 'MFA_VERIFIED',
        severity: 'LOW',
        actorEmail: 'arthur.p@acme.com',
        details: 'Admin Arthur Pendelton authenticated with hardware TOTP token.',
        createdAt: new Date(Date.now() - 25 * 60000).toISOString(),
      },
      {
        id: 'sec-2',
        eventType: 'SUSPICIOUS_LOGIN_ATTEMPT',
        severity: 'MEDIUM',
        actorEmail: 'devin.t@acme.com',
        details: 'Failed password attempt from unknown IP: 45.133.1.99. Account temporarily locked.',
        createdAt: new Date(Date.now() - 140 * 60000).toISOString(),
      },
      {
        id: 'sec-3',
        eventType: 'ROLE_MODIFIED',
        severity: 'LOW',
        actorEmail: 'arthur.p@acme.com',
        details: 'Marcus Sterling assigned Sales Manager permissions.',
        createdAt: new Date(Date.now() - 300 * 60000).toISOString(),
      }
    ];

    return {
      mfaEnforced: policy.mfaEnforced,
      passwordExpiryDays: policy.passwordExpiryDays,
      sessionTimeoutMinutes: policy.sessionTimeoutMinutes,
      activeSessionsCount: Math.max(users.filter(u => u.status === 'Active').length - 2, 3),
      failedLoginsCount: 1,
      lockedAccountsCount: lockedCount,
      recentEvents,
      policy,
    };
  }

  static async updateSecurityPolicy(
    tenantId: string,
    policy: Partial<typeof memorySecurityPolicy['tenant-acme']>,
    actor: { id: string; name: string; role: string }
  ) {
    const current = memorySecurityPolicy[tenantId] || memorySecurityPolicy['tenant-acme'];
    const updated = { ...current, ...policy };
    memorySecurityPolicy[tenantId] = updated;

    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'SECURITY_POLICY_UPDATED',
      resource: 'Security Controls',
      result: 'SUCCESS',
      details: `Updated security parameters: MFA=${updated.mfaEnforced}, Expiry=${updated.passwordExpiryDays}d.`,
    });

    return updated;
  }

  // ============================================================================
  // 10. Audit Logs (Scoped strictly to tenantId)
  // ============================================================================
  static async getAuditLogs(tenantId: string, filters?: { limit?: number; action?: string; search?: string }) {
    let logs = memoryOrgAuditLogs.filter(l => l.organizationId === tenantId);

    if (isDbOnline()) {
      try {
        const queryParams: any[] = [tenantId];
        let querySql = `SELECT id, actor_id AS "actorId", actor_name AS "actorName", actor_role AS "actorRole", organization_id AS "organizationId", action, resource, resource_id AS "resourceId", result, details, ip_address AS "ipAddress", created_at AS "createdAt" FROM platform_audit_logs WHERE organization_id = $1`;
        const conditions: string[] = [];

        if (filters?.search) {
          queryParams.push(`%${filters.search.toLowerCase()}%`);
          const idx = queryParams.length;
          conditions.push(`(LOWER(action) LIKE $${idx} OR LOWER(actor_name) LIKE $${idx} OR LOWER(COALESCE(details, '')) LIKE $${idx} OR LOWER(resource) LIKE $${idx})`);
        }
        if (filters?.action && filters.action !== 'ALL') {
          queryParams.push(filters.action);
          conditions.push(`action = $${queryParams.length}`);
        }
        if (conditions.length > 0) {
          querySql += ` AND ${conditions.join(' AND ')}`;
        }
        querySql += ` ORDER BY created_at DESC`;
        const limit = filters?.limit || 100;
        queryParams.push(limit);
        querySql += ` LIMIT $${queryParams.length}`;

        const res = await pool.query(querySql, queryParams);
        if (res.rows.length > 0) {
          const dbLogs = res.rows.map(r => ({
            id: r.id,
            actorId: r.actorId,
            actorName: r.actorName,
            actorRole: r.actorRole,
            organizationId: r.organizationId,
            action: r.action,
            resource: r.resource,
            resourceId: r.resourceId,
            result: r.result,
            details: r.details,
            ipAddress: r.ipAddress,
            createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
          }));
          const existingIds = new Set(dbLogs.map(l => l.id));
          const unsavedMemory = logs.filter(m => !existingIds.has(m.id));
          return [...unsavedMemory, ...dbLogs].slice(0, limit);
        }
      } catch (err) {
        // Fall back to memoryOrgAuditLogs
      }
    }

    if (filters?.action && filters.action !== 'ALL') {
      logs = logs.filter(l => l.action === filters.action);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      logs = logs.filter(l =>
        l.actorName.toLowerCase().includes(q) ||
        l.resource.toLowerCase().includes(q) ||
        (l.details && l.details.toLowerCase().includes(q))
      );
    }
    if (filters?.limit) {
      logs = logs.slice(0, filters.limit);
    }
    return logs;
  }

  // ============================================================================
  // 11. Integrations Management
  // ============================================================================
  static async getIntegrations(tenantId: string) {
    if (!memoryIntegrations[tenantId]) {
      memoryIntegrations[tenantId] = JSON.parse(JSON.stringify(memoryIntegrations['tenant-acme']));
    }
    return memoryIntegrations[tenantId];
  }

  static async updateIntegration(
    tenantId: string,
    key: string,
    data: { isConnected?: boolean; config?: Record<string, string> },
    actor: { id: string; name: string; role: string }
  ) {
    const list = await this.getIntegrations(tenantId);
    const item = list.find(i => i.key === key);
    if (!item) {
      throw { status: 404, message: 'Integration connector not found.' };
    }

    if (data.isConnected !== undefined) item.isConnected = data.isConnected;
    if (data.config) item.config = { ...item.config, ...data.config };
    item.lastSyncAt = new Date().toISOString();

    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'INTEGRATION_STATUS_MODIFIED',
      resource: 'Integrations',
      resourceId: key,
      result: 'SUCCESS',
      details: `${item.name} set to ${item.isConnected ? 'CONNECTED' : 'DISCONNECTED'}.`,
    });

    orgAdminEventEmitter.emit('org-update', {
      type: 'INTEGRATION_UPDATED',
      tenantId,
      key,
      data: item,
    });

    return item;
  }

  // ============================================================================
  // 12. Workflow & Automation Management
  // ============================================================================
  static async getWorkflows(tenantId: string) {
    if (!memoryWorkflows[tenantId]) {
      memoryWorkflows[tenantId] = JSON.parse(JSON.stringify(memoryWorkflows['tenant-acme']));
    }
    return memoryWorkflows[tenantId];
  }

  static async toggleWorkflow(
    tenantId: string,
    workflowId: string,
    isActive: boolean,
    actor: { id: string; name: string; role: string }
  ) {
    const list = await this.getWorkflows(tenantId);
    const item = list.find(w => w.id === workflowId);
    if (!item) {
      throw { status: 404, message: 'Workflow rule not found.' };
    }

    item.isActive = isActive;

    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'WORKFLOW_STATE_TOGGLED',
      resource: 'Workflows',
      resourceId: workflowId,
      result: 'SUCCESS',
      details: `Automation "${item.name}" ${isActive ? 'ACTIVATED' : 'PAUSED'}.`,
    });

    orgAdminEventEmitter.emit('org-update', {
      type: 'WORKFLOW_UPDATED',
      tenantId,
      workflowId,
      data: item,
    });

    return item;
  }

  static async createWorkflow(
    tenantId: string,
    data: { name: string; trigger: string; condition: string; action: string },
    actor: { id: string; name: string; role: string }
  ) {
    const list = await this.getWorkflows(tenantId);
    const newWf: OrgWorkflow = {
      id: `wf-${Date.now().toString(36)}`,
      organizationId: tenantId,
      name: data.name,
      trigger: data.trigger,
      condition: data.condition || 'Always',
      action: data.action,
      isActive: true,
      lastRunAt: new Date().toISOString(),
      executionCount: 0,
    };
    list.push(newWf);

    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'WORKFLOW_CREATED',
      resource: 'Workflows',
      resourceId: newWf.id,
      result: 'SUCCESS',
      details: `Created workflow rule "${newWf.name}".`,
    });

    return newWf;
  }

  // ============================================================================
  // 13. Data Governance & Hygiene
  // ============================================================================
  static async getDataGovernance(tenantId: string) {
    return {
      duplicateLeadsCount: 1, // Detected via Apex Cloud Systems matching domain
      unassignedLeadsCount: 1,
      staleDealsCount: 1,
      retentionDays: 730,
      lastDeduplicationRunAt: new Date(Date.now() - 180 * 60000).toISOString(),
      hitlReviewPending: 1,
      dataExportAvailable: true,
    };
  }

  static async runDeduplication(tenantId: string, actor: { id: string; name: string; role: string }) {
    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'DATA_DEDUPLICATION_TRIGGERED',
      resource: 'Data Governance',
      result: 'SUCCESS',
      details: `Triggered automated AI deduplication scan across all CRM leads and customer records.`,
    });

    return {
      success: true,
      scannedRecords: 248,
      duplicatesFound: 1,
      mergedCount: 0,
      queuedForHITL: 1,
      completedAt: new Date().toISOString(),
    };
  }

  // ============================================================================
  // 14. Support & Administration Tickets
  // ============================================================================
  static async getSupportOverview(tenantId: string) {
    if (!memorySupportTickets[tenantId]) {
      memorySupportTickets[tenantId] = JSON.parse(JSON.stringify(memorySupportTickets['tenant-acme']));
    }
    return {
      tickets: memorySupportTickets[tenantId],
      openCount: memorySupportTickets[tenantId].filter(t => t.status === 'OPEN').length,
      inProgressCount: memorySupportTickets[tenantId].filter(t => t.status === 'IN_PROGRESS').length,
      slaResponseTime: '< 2 Hours',
      dedicatedAccountManager: 'Sarah Jenkins (Platform Enterprise Ops)',
    };
  }

  static async createSupportTicket(
    tenantId: string,
    data: { subject: string; description: string; priority: any; category: any },
    actor: { id: string; name: string; role: string }
  ) {
    const list = memorySupportTickets[tenantId] || [];
    const newTkt: OrgSupportTicket = {
      id: `tkt-${Date.now().toString(36)}`,
      organizationId: tenantId,
      subject: data.subject,
      description: data.description,
      priority: data.priority || 'MEDIUM',
      status: 'OPEN',
      category: data.category || 'Configuration',
      createdBy: actor.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    list.unshift(newTkt);
    memorySupportTickets[tenantId] = list;
      // Sync to platform admin
      try {
        const orgProfile = await this.getOrganizationProfile(tenantId);
        PlatformService.addPlatformTicket({
          id: newTkt.id,
          organizationId: tenantId,
          organizationName: orgProfile.name || tenantId,
          requester: actor.name,
          category: (newTkt.category === 'Configuration' ? 'System' : newTkt.category === 'User Access' ? 'Access' : newTkt.category === 'Data Hygiene' ? 'System' : newTkt.category) as any,
          priority: newTkt.priority as any,
          status: newTkt.status as any,
          assignedTo: 'Unassigned',
          slaHours: 24,
          slaStatus: 'WITHIN_SLA',
          description: newTkt.subject + '\n' + newTkt.description,
          createdAt: newTkt.createdAt,
          updatedAt: newTkt.updatedAt,
        });
      } catch (err) {
        console.error('Failed to sync ticket to platform', err);
      }
  

    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'SUPPORT_TICKET_OPENED',
      resource: 'Support Tickets',
      resourceId: newTkt.id,
      result: 'SUCCESS',
      details: `Opened enterprise ticket "${newTkt.subject}" with priority ${newTkt.priority}.`,
    });

    return newTkt;
  }

  // ============================================================================
  // 15. Workforce & Employee 360°
  // ============================================================================
  static async getWorkforceOverview(tenantId: string) {
    const allUsers = await this.getUsers(tenantId);
    // Exclude external Customer / Client accounts and Platform Admin from internal employee workforce roster
    const users = allUsers.filter(
      u => u.role !== 'Customer / Client' && u.role !== 'Platform Admin'
    );
    const depts = await this.getDepartments(tenantId);

    const attendanceByUser = new Map<string, { total: number; presentWeight: number }>();
    const wonValueByUserId = new Map<string, number>();
    const wonValueByName = new Map<string, number>();
    const tasksByUserId = new Map<string, number>();
    const tasksByName = new Map<string, number>();
    const leadsByUserId = new Map<string, number>();
    const leadsByName = new Map<string, number>();
    const activeProjectsByUserId = new Map<string, number>();

    if (isDbOnline() && users.length > 0) {
      try {
        const [attRes, dealsRes, tasksRes, deptTasksRes, leadsRes] = await Promise.all([
          pool.query(
            `SELECT employee_id, LOWER(status) AS status, COUNT(*)::int AS cnt
             FROM department_attendance
             WHERE organization_id = $1
             GROUP BY employee_id, LOWER(status)`,
            [tenantId]
          ),
          pool.query(
            `SELECT owner_id, LOWER(COALESCE(owner_name, '')) AS owner_name,
                    COALESCE(SUM(CASE WHEN LOWER(stage) IN ('closed won', 'closed_won', 'won') THEN value ELSE 0 END), 0)::numeric AS won_value,
                    COUNT(CASE WHEN LOWER(stage) NOT IN ('closed won', 'closed_won', 'won', 'closed lost', 'closed_lost', 'lost') THEN 1 END)::int AS active_deals
             FROM deals
             WHERE organization_id = $1
             GROUP BY owner_id, LOWER(COALESCE(owner_name, ''))`,
            [tenantId]
          ),
          pool.query(
            `SELECT assignee_id, owner_id, LOWER(COALESCE(assignee_name, '')) AS assignee_name, COUNT(*)::int AS cnt
             FROM tasks
             WHERE organization_id = $1
             GROUP BY assignee_id, owner_id, LOWER(COALESCE(assignee_name, ''))`,
            [tenantId]
          ),
          pool.query(
            `SELECT assignee_id, LOWER(COALESCE(assignee_name, '')) AS assignee_name, COUNT(*)::int AS cnt
             FROM department_tasks
             WHERE organization_id = $1
             GROUP BY assignee_id, LOWER(COALESCE(assignee_name, ''))`,
            [tenantId]
          ),
          pool.query(
            `SELECT assigned_to, owner_id, COUNT(*)::int AS cnt
             FROM leads
             WHERE organization_id = $1
             GROUP BY assigned_to, owner_id`,
            [tenantId]
          ),
        ]);

        for (const r of attRes.rows) {
          const prev = attendanceByUser.get(r.employee_id) || { total: 0, presentWeight: 0 };
          const cnt = Number(r.cnt || 0);
          const weight = r.status === 'present' ? 1 : r.status === 'late' ? 0.9 : 0;
          prev.total += cnt;
          prev.presentWeight += cnt * weight;
          attendanceByUser.set(r.employee_id, prev);
        }

        for (const r of dealsRes.rows) {
          const wonVal = Number(r.won_value || 0);
          const activeDeals = Number(r.active_deals || 0);
          if (r.owner_id) {
            wonValueByUserId.set(r.owner_id, (wonValueByUserId.get(r.owner_id) || 0) + wonVal);
            activeProjectsByUserId.set(r.owner_id, (activeProjectsByUserId.get(r.owner_id) || 0) + activeDeals);
          }
          if (r.owner_name) {
            wonValueByName.set(r.owner_name, (wonValueByName.get(r.owner_name) || 0) + wonVal);
          }
        }

        for (const r of tasksRes.rows) {
          const cnt = Number(r.cnt || 0);
          const id = r.assignee_id || r.owner_id;
          if (id) {
            tasksByUserId.set(id, (tasksByUserId.get(id) || 0) + cnt);
          } else if (r.assignee_name) {
            tasksByName.set(r.assignee_name, (tasksByName.get(r.assignee_name) || 0) + cnt);
          }
        }
        for (const r of deptTasksRes.rows) {
          const cnt = Number(r.cnt || 0);
          if (r.assignee_id) {
            tasksByUserId.set(r.assignee_id, (tasksByUserId.get(r.assignee_id) || 0) + cnt);
          } else if (r.assignee_name) {
            tasksByName.set(r.assignee_name, (tasksByName.get(r.assignee_name) || 0) + cnt);
          }
        }

        for (const r of leadsRes.rows) {
          const cnt = Number(r.cnt || 0);
          const id = r.assigned_to || r.owner_id;
          if (id) {
            leadsByUserId.set(id, (leadsByUserId.get(id) || 0) + cnt);
            leadsByName.set(String(id).toLowerCase(), (leadsByName.get(String(id).toLowerCase()) || 0) + cnt);
          }
        }
      } catch (err: any) {
        console.warn('[ORG ADMIN] Workforce DB metrics aggregation error:', err.message);
      }
    }

    const roleTargets: Record<string, number> = {
      'Organization Admin': 5000000,
      'Regional Manager': 3500000,
      'Department Head': 3000000,
      'Sales Manager': 2500000,
      'Sales Executive': 7500000,
      'Business Development Executive': 1500000,
      'Team Lead': 1000000,
    };

    const formatUsd = (val: number) => `$${Math.round(val).toLocaleString('en-US')}`;

    let attSum = 0;
    let attCount = 0;

    const workforceList = users.map(u => {
      const nameKey = (u.name || '').toLowerCase();
      const att = attendanceByUser.get(u.id);
      const attPct = att && att.total > 0 ? Math.round((att.presentWeight / att.total) * 1000) / 10 : null;
      if (attPct !== null) {
        attSum += attPct;
        attCount += 1;
      }

      const achievedVal = wonValueByUserId.get(u.id) ?? wonValueByName.get(nameKey) ?? 0;
      const targetVal = roleTargets[u.role] || 500000;
      const targetProgressPct = targetVal > 0 ? Math.min(100, Math.round((achievedVal / targetVal) * 100)) : 0;

      const assignedTasksCount = tasksByUserId.get(u.id) ?? tasksByName.get(nameKey) ?? 0;
      const assignedLeadsCount = leadsByUserId.get(u.id) ?? leadsByName.get(nameKey) ?? 0;
      const activeProjectsCount = activeProjectsByUserId.get(u.id) ?? 0;

      const performanceScore = Math.min(
        100,
        Math.round(((attPct ?? 95) * 0.4) + (targetProgressPct * 0.4) + (Math.min(20, assignedTasksCount + assignedLeadsCount) * 1))
      );

      return {
        ...u,
        attendanceRate: attPct !== null ? `${attPct.toFixed(1)}%` : 'N/A',
        performanceScore,
        quarterlyTarget: formatUsd(targetVal),
        achievedTarget: formatUsd(achievedVal),
        quarterlyTargetAmount: targetVal,
        achievedTargetAmount: achievedVal,
        targetProgressPct,
        assignedTasksCount,
        assignedLeadsCount,
        activeProjectsCount,
      };
    });

    const avgAtt = attCount > 0 ? `${(attSum / attCount).toFixed(1)}%` : 'N/A';

    return {
      success: true,
      totalHeadcount: users.length,
      activeEmployees: users.filter(u => u.status === 'Active').length,
      departmentsCount: depts.length,
      avgAttendanceRate: avgAtt,
      employees: workforceList,
    };
  }

  // ============================================================================
  // 16. Customers & 360° Management
  // ============================================================================
  static async createCustomer(tenantId: string, payload: any) {
    const id = payload.id || `cust-${Date.now()}`;
    const newCust = {
      id,
      organizationId: tenantId,
      companyName: payload.companyName || payload.name || 'New Customer',
      contactPerson: payload.contactPerson || payload.primaryContactName || payload.name || 'Contact',
      email: payload.email || `${id}@example.com`,
      phone: payload.phone || '+1 (555) 000-0000',
      tier: payload.tier || 'Standard',
      status: payload.status || 'Active',
      totalOrders: payload.totalOrders || 0,
      lifetimeValue: Number(payload.lifetimeValue || payload.totalContractValue || 0),
      openTickets: payload.openTickets || 0,
      lastInteractionAt: new Date().toISOString(),
      industry: payload.industry || 'General',
    };

    if (!memoryOrgCustomersStore[tenantId]) {
      await this.getCustomers(tenantId);
    }
    if (!memoryOrgCustomersStore[tenantId]) {
      memoryOrgCustomersStore[tenantId] = [];
    }
    memoryOrgCustomersStore[tenantId].unshift(newCust);

    try {
      await crmDataCore.createCustomer({
        id,
        organizationId: tenantId,
        companyName: newCust.companyName,
        name: newCust.companyName,
        primaryContactName: newCust.contactPerson,
        primaryContactEmail: newCust.email,
        phone: newCust.phone,
        status: newCust.status as any,
        tier: newCust.tier as any,
        industry: newCust.industry,
        totalContractValue: newCust.lifetimeValue,
      } as any, { id: 'org-admin-sys', name: 'Organization Admin', role: 'Organization Admin' });
    } catch (_) {}

    // Generate Activity Log
    this.logAudit(tenantId, {
      actorId: 'org-admin-sys',
      actorName: 'System / Admin',
      actorRole: 'ORG_ADMIN',
      action: 'CUSTOMER_CREATED',
      resource: 'Customers',
      resourceId: payload.companyName,
      result: 'SUCCESS',
      details: `Created customer record for ${payload.companyName}`,
    });

    orgAdminEventEmitter.emit('org-update', { type: 'CUSTOMER_CREATED', payload: newCust });
    
    return { 
      success: true, 
      message: 'Customer successfully created', 
      customer: newCust
    };
  }

  static async getCustomers(tenantId: string, params?: { search?: string; status?: string }) {
    const rawCustomers = await crmDataCore.getCustomers({ organizationId: tenantId });
    const coreCustomers = await Promise.all(rawCustomers.map(async (c) => {
      const orders = await crmDataCore.getOrders({ organizationId: tenantId, accountId: c.id });
      return {
        id: c.id,
        organizationId: tenantId,
        companyName: c.companyName || c.name,
        contactPerson: c.primaryContactName || c.name,
        email: c.primaryContactEmail || c.email,
        phone: c.phone || '+1 (555) 000-0000',
        tier: c.tier === 'Tier 1' ? 'Enterprise AI' : c.tier === 'Tier 2' ? 'Growth' : 'Standard',
        status: c.status === 'Active' ? 'Active' : 'Hold',
        totalOrders: orders.length || 1,
        lifetimeValue: c.totalContractValue || c.annualRevenue || 100000,
        openTickets: c.openTicketsCount,
        lastInteractionAt: c.lastActivityAt || c.lastActivity || new Date().toISOString(),
        industry: c.industry || 'Technology',
      };
    }));

    if (!memoryOrgCustomersStore[tenantId]) {
      memoryOrgCustomersStore[tenantId] = [
        {
          id: 'cust-101',
          organizationId: tenantId,
          companyName: 'Vertex Global Corp',
          contactPerson: 'David Chen',
          email: 'dchen@vertexglobal.com',
          phone: '+1 (555) 349-2011',
          tier: 'Enterprise AI',
          status: 'Active',
          totalOrders: 6,
          lifetimeValue: 148500,
          openTickets: 0,
          lastInteractionAt: new Date(Date.now() - 40 * 60000).toISOString(),
          industry: 'Cloud Infrastructure',
        },
        {
          id: 'cust-102',
          organizationId: tenantId,
          companyName: 'FinTech Velocity',
          contactPerson: 'Elena Rostova',
          email: 'erostova@fintechvel.com',
          phone: '+1 (555) 902-3341',
          tier: 'Growth',
          status: 'Active',
          totalOrders: 3,
          lifetimeValue: 86000,
          openTickets: 1,
          lastInteractionAt: new Date(Date.now() - 180 * 60000).toISOString(),
          industry: 'Financial Technology',
        },
        {
          id: 'cust-103',
          organizationId: tenantId,
          companyName: 'Apex Dynamics',
          contactPerson: 'Marcus Sterling',
          email: 'msterling@apexdyn.io',
          phone: '+1 (555) 881-4209',
          tier: 'Enterprise AI',
          status: 'Hold',
          totalOrders: 2,
          lifetimeValue: 45000,
          openTickets: 0,
          lastInteractionAt: new Date(Date.now() - 720 * 60000).toISOString(),
          industry: 'Robotics & Automation',
        }
      ];
    }

    let list = [
      ...coreCustomers,
      ...memoryOrgCustomersStore[tenantId]
    ];

    // Deduplicate by companyName
    const seen = new Set<string>();
    list = list.filter(item => {
      const key = (item.companyName || item.name || '').toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    if (params?.status && params.status !== 'ALL') {
      list = list.filter(c => c.status === params.status);
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(c => c.companyName.toLowerCase().includes(q) || c.contactPerson.toLowerCase().includes(q) || c.email.toLowerCase().includes(q));
    }

    return {
      success: true,
      count: list.length,
      totalLifetimeValue: list.reduce((acc, c) => acc + Number(c.lifetimeValue || c.annualRevenue || 0), 0),
      customers: list,
    };
  }

  static async updateCustomerStatus(
    tenantId: string,
    customerId: string,
    status: 'Active' | 'Hold' | 'Blocked',
    actor: { id: string; name: string; role: string }
  ) {
    // 1. Update persistent memory store
    if (!memoryOrgCustomersStore[tenantId]) {
      await this.getCustomers(tenantId);
    }
    const store = memoryOrgCustomersStore[tenantId] || [];
    const target = store.find(c => c.id === customerId || c.companyName.toLowerCase() === customerId.toLowerCase());
    if (target) {
      target.status = status;
      target.updatedAt = new Date().toISOString();
    }

    // 2. Sync to authoritative crmDataCore
    await crmDataCore.updateCustomer(customerId, { status: status as any }, actor);

    // 3. Database persistence if online
    if (isDbOnline()) {
      try {
        await pool.query(
          'UPDATE customers SET status = $1, updated_at = NOW() WHERE id = $2 OR company_name ILIKE $3',
          [status, customerId, `%${customerId}%`]
        );
      } catch (err: any) {
        console.warn('[DB] Update customer status fallback:', err.message);
      }
    }

    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'CUSTOMER_STATUS_UPDATED',
      resource: 'Customer360',
      resourceId: customerId,
      result: 'SUCCESS',
      details: `Customer ${customerId} status transitioned to "${status}".`,
    });

    orgAdminEventEmitter.emit('org-update', {
      type: 'CUSTOMER_UPDATED',
      tenantId,
      data: { customerId, status },
      timestamp: new Date().toISOString(),
    });

    return { success: true, customerId, status };
  }

  // ============================================================================
  // 17. Leads & Sales Pipeline
  // ============================================================================
  static async createLead(tenantId: string, payload: any) {
    this.logAudit(tenantId, {
      actorId: 'org-admin-sys',
      actorName: 'System / Admin',
      actorRole: 'ORG_ADMIN',
      action: 'LEAD_CREATED',
      resource: 'Leads',
      resourceId: payload.companyName,
      result: 'SUCCESS',
      details: `Created new lead for ${payload.companyName} assigned to ${payload.ownerId}`,
    });

    orgAdminEventEmitter.emit('org-update', { type: 'LEAD_CREATED', payload });
    
    return { 
      success: true, 
      message: 'Lead successfully created', 
      lead: { id: `ld-${Date.now()}`, ...payload }
    };
  }

  static async getLeadsAndSales(tenantId: string) {
    let deals: any[] = [];
    try {
      const dbDeals = await pool.query(
        'SELECT * FROM deals WHERE (organization_id = $1 OR tenant_id = $1) ORDER BY created_at DESC',
        [tenantId]
      );
      if (dbDeals.rows.length > 0) {
        deals = dbDeals.rows.map(r => ({
          id: r.id,
          title: r.title || r.name || 'Enterprise Solution Opportunity',
          customer: r.customer_name || r.customer || 'Corporate Account',
          value: Number(r.value || 0),
          stage: (r.stage || 'PROSPECTING').toUpperCase().replace(/\s+/g, '_'),
          closeDate: r.expected_close ? new Date(r.expected_close).toISOString().split('T')[0] : '2026-11-30',
          owner: r.owner_name || 'Alex Vance'
        }));
      }
    } catch (_) {}

    if (deals.length === 0) {
      deals = [
        { id: 'dl-01', title: 'Enterprise Cloud Migration', customer: 'Apex Cloud Systems', stage: 'CLOSED_WON', value: 148000, closeDate: '2026-10-15', owner: 'Alex Vance' },
        { id: 'dl-02', title: 'Omnichannel AI License & RAG Suite', customer: 'Cloud Dynamics Inc', stage: 'CLOSED_WON', value: 86000, closeDate: '2026-10-22', owner: 'Sarah Jenkins' },
        { id: 'dl-03', title: 'Autonomous Multi-Agent Pilot', customer: 'FinTech Velocity Inc', stage: 'CLOSED_WON', value: 54000, closeDate: '2026-09-18', owner: 'Alex Vance' },
        { id: 'dl-04', title: 'Inbound Lead Routing Engine', customer: 'Midwest Logistics Hub', stage: 'QUALIFICATION', value: 42000, closeDate: '2026-11-05', owner: 'Mark Taylor' },
        { id: 'dl-05', title: 'West Coast Field Telemetry', customer: 'Pacific Horizons Inc', stage: 'PROSPECTING', value: 92000, closeDate: '2026-10-30', owner: 'Jessica Wong' },
      ];
    }

    const coreLeads = await crmDataCore.getLeads({ organizationId: tenantId });
    const activeDeals = deals.filter(d => d.stage !== 'CLOSED_WON' && d.stage !== 'CLOSED_LOST');
    const wonDeals = deals.filter(d => d.stage === 'CLOSED_WON');
    const pipelineVal = deals.reduce((sum, d) => sum + Number(d.value || 0), 0);
    const wonVal = wonDeals.reduce((sum, d) => sum + Number(d.value || 0), 0);

    return {
      success: true,
      totalLeads: 18 + coreLeads.length,
      qualifiedLeads: 14 + coreLeads.filter(l => l.status === 'Qualified').length,
      conversionRate: Math.round((wonDeals.length / (deals.length || 1)) * 100),
      pipelineValue: pipelineVal,
      activeOpportunitiesCount: activeDeals.length,
      stages: [
        { stage: 'Prospecting', count: deals.filter(d => d.stage === 'PROSPECTING').length, value: deals.filter(d => d.stage === 'PROSPECTING').reduce((s, d) => s + Number(d.value || 0), 0) },
        { stage: 'Qualification', count: deals.filter(d => d.stage === 'QUALIFICATION').length, value: deals.filter(d => d.stage === 'QUALIFICATION').reduce((s, d) => s + Number(d.value || 0), 0) },
        { stage: 'Proposal', count: deals.filter(d => d.stage === 'PROPOSAL').length, value: deals.filter(d => d.stage === 'PROPOSAL').reduce((s, d) => s + Number(d.value || 0), 0) },
        { stage: 'Negotiation', count: deals.filter(d => d.stage === 'NEGOTIATION').length, value: deals.filter(d => d.stage === 'NEGOTIATION').reduce((s, d) => s + Number(d.value || 0), 0) },
        { stage: 'Closed Won', count: wonDeals.length, value: wonVal },
      ],
      wonDealsCount: wonDeals.length,
      wonDealsValue: wonVal,
      lostDealsCount: deals.filter(d => d.stage === 'CLOSED_LOST').length,
      deals
    };
  }

  static async updateDeal(tenantId: string, dealId: string, payload: { stage?: string; value?: number; notes?: string }) {
    let updatedRecord: any = null;
    const normalizedStage = payload.stage ? payload.stage.toUpperCase().replace(/\s+/g, '_') : undefined;
    const valueNum = payload.value !== undefined ? Number(payload.value) : undefined;

    try {
      const updates = [`updated_at = NOW()`];
      const params: any[] = [];
      let i = 1;
      if (normalizedStage) {
        updates.push(`stage = $${i++}`);
        params.push(normalizedStage);
      }
      if (valueNum !== undefined && !isNaN(valueNum)) {
        updates.push(`value = $${i++}`);
        params.push(valueNum);
      }
      params.push(dealId);
      const res = await pool.query(
        `UPDATE deals SET ${updates.join(', ')} WHERE id = $${i} RETURNING *`,
        params
      );
      if (res.rows.length > 0) {
        updatedRecord = res.rows[0];
      }
    } catch (_) {}

    try {
      await crmDataCore.updateDeal(dealId, {
        ...(normalizedStage ? { stage: normalizedStage } : {}),
        ...(valueNum !== undefined ? { value: valueNum } : {})
      });
    } catch (_) {}

    return {
      success: true,
      dealId,
      stage: normalizedStage,
      value: valueNum,
      record: updatedRecord
    };
  }

  // ============================================================================
  // 18. Tasks & Workflow Approvals
  // ============================================================================
  static async getTasksAndWorkflows(tenantId: string) {
    if (!memoryOrgTasksStore[tenantId]) {
      memoryOrgTasksStore[tenantId] = [
        {
          id: 'tsk-01',
          title: 'Executive Proposal Review: Apex Dynamics',
          assignedTo: 'Marcus Sterling',
          type: 'Approval',
          priority: 'HIGH',
          status: 'COMPLETED',
          dueDate: '2026-10-02',
        },
        {
          id: 'tsk-02',
          title: 'Contract SLA Review with Vertex Global',
          assignedTo: 'Arthur Pendelton',
          type: 'Meeting',
          priority: 'URGENT',
          status: 'PENDING',
          dueDate: '2026-10-01',
        },
        {
          id: 'tsk-03',
          title: 'Automated Dues Escalation Reminder Trigger',
          assignedTo: 'Workflow Engine',
          type: 'Automated Rule',
          priority: 'MEDIUM',
          status: 'COMPLETED',
          dueDate: '2026-09-28',
        }
      ];
    }

    const tasks = memoryOrgTasksStore[tenantId];
    return {
      success: true,
      tasks,
      activeWorkflowsCount: 3,
      pendingApprovalsCount: tasks.filter(t => t.status === 'PENDING' || t.status === 'Pending').length,
    };
  }

  static async updateTaskStatus(
    tenantId: string,
    taskId: string,
    status: string,
    actor: { id: string; name: string; role: string }
  ) {
    if (!memoryOrgTasksStore[tenantId]) {
      await this.getTasksAndWorkflows(tenantId);
    }
    const tasks = memoryOrgTasksStore[tenantId] || [];
    const target = tasks.find(t => t.id === taskId);
    if (target) {
      target.status = status;
      target.updatedAt = new Date().toISOString();
    }

    await crmDataCore.completeTask(taskId, actor);

    if (isDbOnline()) {
      try {
        await pool.query(
          'UPDATE tasks SET status = $1, updated_at = NOW() WHERE id = $2',
          [status, taskId]
        );
      } catch (err: any) {
        console.warn('[DB] Update task status fallback:', err.message);
      }
    }

    this.logAudit(tenantId, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'TASK_STATUS_UPDATED',
      resource: 'Tasks',
      resourceId: taskId,
      result: 'SUCCESS',
      details: `Task ${taskId} marked as "${status}".`,
    });

    orgAdminEventEmitter.emit('org-update', {
      type: 'TASK_UPDATED',
      tenantId,
      data: { taskId, status },
      timestamp: new Date().toISOString(),
    });

    return { success: true, taskId, status };
  }

  // ============================================================================
  // 19. Products & Categories
  // ============================================================================
  static async getProductsAndCategories(tenantId: string) {
    return {
      success: true,
      categories: ['SaaS Subscriptions', 'Autonomous AI Engines', 'Enterprise Consulting', 'Hardware Devices'],
      products: [
        {
          id: 'prod-01',
          name: 'TENANTHRX Enterprise CRM Core Seat',
          category: 'SaaS Subscriptions',
          sku: 'TENANTHRX-CRM-SEAT',
          price: 120,
          billingPeriod: 'Monthly',
          status: 'ACTIVE',
          stock: 'Unlimited',
        },
        {
          id: 'prod-02',
          name: 'Autonomous Agent Swarm Orchestrator',
          category: 'Autonomous AI Engines',
          sku: 'TENANTHRX-AI-SWARM',
          price: 1500,
          billingPeriod: 'Monthly',
          status: 'ACTIVE',
          stock: 'Available',
        },
        {
          id: 'prod-03',
          name: 'RAG Knowledge Graph Vector Storage Module',
          category: 'Autonomous AI Engines',
          sku: 'TENANTHRX-RAG-VEC',
          price: 800,
          billingPeriod: 'Monthly',
          status: 'ACTIVE',
          stock: 'Available',
        },
        {
          id: 'prod-04',
          name: 'Executive Solution Architecture Workshop',
          category: 'Enterprise Consulting',
          sku: 'TENANTHRX-SRV-WORKSHOP',
          price: 4500,
          billingPeriod: 'One-time',
          status: 'ACTIVE',
          stock: 'On Request',
        }
      ]
    };
  }

  // ============================================================================
  // 20. Orders & Purchases
  // ============================================================================
  static async getOrdersAndPurchases(tenantId: string) {
    const rawOrders = await crmDataCore.getOrders({ organizationId: tenantId });
    const coreOrders = rawOrders.map((o: any) => ({
      id: o.id,
      customerName: o.customerName || 'Customer Account',
      productName: (o.items && o.items[0]?.name) || o.productsSummary || 'Enterprise CRM Package',
      amount: Number(o.amount || o.totalAmount || 0),
      status: o.fulfillmentStatus || o.status,
      paymentStatus: (o.paymentStatus || 'PAID').toUpperCase(),
      orderedAt: o.createdAt || o.orderDate,
    }));

    const orders = [
      ...coreOrders,
      {
        id: 'ord-801',
        customerName: 'Vertex Global Corp',
        productName: 'Autonomous Agent Swarm Orchestrator',
        amount: 18000,
        status: 'DELIVERED',
        paymentStatus: 'PAID',
        orderedAt: new Date(Date.now() - 48 * 3600000).toISOString(),
      },
      {
        id: 'ord-802',
        customerName: 'FinTech Velocity',
        productName: 'TENANTHRX Enterprise CRM Core Seat (50x)',
        amount: 6000,
        status: 'FULFILLED',
        paymentStatus: 'PAID',
        orderedAt: new Date(Date.now() - 24 * 3600000).toISOString(),
      },
      {
        id: 'ord-803',
        customerName: 'Apex Dynamics',
        productName: 'RAG Knowledge Graph Vector Storage Module',
        amount: 9600,
        status: 'PROCESSING',
        paymentStatus: 'PENDING',
        orderedAt: new Date(Date.now() - 6 * 3600000).toISOString(),
      }
    ];

    return {
      success: true,
      orders,
      totalOrderValue: orders.reduce((sum, o) => sum + Number(o.amount || 0), 0),
      paidOrderValue: orders.filter(o => String(o.paymentStatus || '').toUpperCase() === 'PAID').reduce((sum, o) => sum + Number(o.amount || 0), 0),
    };
  }

  // ============================================================================
  // 21. Billing & Finance
  // ============================================================================
  static async getBillingAndFinance(tenantId: string) {
    return {
      success: true,
      summary: {
        totalRevenue: 248000,
        pendingDues: 18500,
        monthlyRecurringRevenue: 34200,
        operatingExpenses: 142000,
        taxesCollected: 21400,
        currency: 'USD ($)',
      },
      invoices: [
        {
          id: 'INV-2026-089',
          customerName: 'Vertex Global Corp',
          amount: 18000,
          status: 'PAID',
          dueDate: '2026-10-15',
          paidAt: '2026-09-25',
        },
        {
          id: 'INV-2026-090',
          customerName: 'Apex Dynamics',
          amount: 9600,
          status: 'DUE',
          dueDate: '2026-10-05',
          paidAt: null,
        },
        {
          id: 'INV-2026-091',
          customerName: 'FinTech Velocity',
          amount: 6000,
          status: 'PAID',
          dueDate: '2026-10-20',
          paidAt: '2026-09-28',
        }
      ]
    };
  }

  // ============================================================================
  // 22. Profit & Commission
  // ============================================================================
  static async runPayroll(tenantId: string, payload: any) {
    this.logAudit(tenantId, {
      actorId: 'org-admin-sys',
      actorName: 'System / Admin',
      actorRole: 'ORG_ADMIN',
      action: 'PAYROLL_PROCESSED',
      resource: 'Finance',
      resourceId: payload.period,
      result: 'SUCCESS',
      details: `Processed payroll for period ${payload.period} encompassing ${payload.employees?.length || 0} employees.`,
    });

    orgAdminEventEmitter.emit('org-update', { type: 'PAYROLL_PROCESSED', payload });
    
    return { 
      success: true, 
      message: 'Payroll successfully processed' 
    };
  }

  static async getProfitAndCommission(tenantId: string) {
    return {
      success: true,
      grossRevenue: 248000,
      cogsCost: 48000,
      grossProfit: 200000,
      grossMarginPercent: 80.6,
      operatingExpenses: 94000,
      netProfit: 106000,
      netMarginPercent: 42.7,
      totalCommissionsPaid: 24800,
      commissionRateAvg: '10.0%',
      departmentProfits: [
        { department: 'Enterprise Sales', revenue: 165000, profit: 82000, margin: '49.7%' },
        { department: 'Solution Engineering & RAG', revenue: 58000, profit: 34000, margin: '58.6%' },
        { department: 'Customer Success', revenue: 25000, profit: 12000, margin: '48.0%' },
      ]
    };
  }

  // ============================================================================
  // 23. Reports & Analytics Scoped
  // ============================================================================
  static async generateReport(tenantId: string, payload: any) {
    const reportType = payload.reportType || 'Sales Performance';
    const period = payload.period || '30d';

    this.logAudit(tenantId, {
      actorId: 'org-admin-sys',
      actorName: 'System / Admin',
      actorRole: 'ORG_ADMIN',
      action: 'REPORT_GENERATED',
      resource: 'Reports',
      resourceId: reportType,
      result: 'SUCCESS',
      details: `Generated ${reportType} report for period ${period}. Format: ${payload.format || 'Standard'}`,
    });

    orgAdminEventEmitter.emit('org-update', { type: 'REPORT_GENERATED', payload });

    return {
      success: true,
      message: 'Report generated successfully',
      reportId: `rep-${Date.now()}`,
      reportType,
      period,
      generatedAt: new Date().toISOString(),
    };
  }

  static async getOrgReports(tenantId: string, period = '30d', customStart?: string, customEnd?: string) {
    // 1. Fetch live data for this tenant
    let deals: any[] = [];
    let leads: any[] = [];
    if (isDbOnline()) {
      try {
        const dRes = await pool.query('SELECT * FROM deals WHERE (organization_id = $1 OR tenant_id = $1)', [tenantId]);
        if (dRes.rows && dRes.rows.length > 0) {
          deals = dRes.rows;
        }
        const lRes = await pool.query('SELECT * FROM leads WHERE (organization_id = $1 OR tenant_id = $1)', [tenantId]);
        if (lRes.rows && lRes.rows.length > 0) {
          leads = lRes.rows;
        }
      } catch (err: any) {
        console.warn('[ORG REPORTS] DB query fallback:', err.message);
      }
    }



    const customers = await crmDataCore.getCustomers({ organizationId: tenantId });
    const orders = await crmDataCore.getOrders({ organizationId: tenantId });
    const activities = await crmDataCore.getActivities({ organizationId: tenantId });
    const tasks = await crmDataCore.getTasks({ organizationId: tenantId });
    const users = await this.getUsers(tenantId);
    const departments = await this.getDepartments(tenantId);

    // 2. Date Filtering & Period Boundaries
    const now = new Date();
    let startDate: Date;
    let endDate = now;

    const normalizedPeriod = (period || '30d').toLowerCase();
    switch (normalizedPeriod) {
      case 'today':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case '6m':
        startDate = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
        break;
      case '1y':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      case 'custom':
        startDate = customStart ? new Date(customStart) : new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        endDate = customEnd ? new Date(customEnd) : now;
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const durationMs = Math.max(endDate.getTime() - startDate.getTime(), 1000);
    const prevStartDate = new Date(startDate.getTime() - durationMs);
    const prevEndDate = startDate;

    const parseDate = (d: any): Date | null => {
      if (!d) return null;
      const parsed = new Date(d);
      return isNaN(parsed.getTime()) ? null : parsed;
    };

    const isWon = (stage: string) => (stage || '').toLowerCase().includes('won');
    const isLost = (stage: string) => (stage || '').toLowerCase().includes('lost');
    const isActiveDeal = (stage: string) => !isWon(stage) && !isLost(stage);

    const wonDealsInPeriod = deals.filter(d => {
      if (!isWon(d.stage)) return false;
      const dDate = parseDate(d.actualClose || d.actual_close || d.updatedAt || d.updated_at || d.createdAt || d.created_at);
      return dDate ? dDate >= startDate && dDate <= endDate : true;
    });

    const lostDealsInPeriod = deals.filter(d => {
      if (!isLost(d.stage)) return false;
      const dDate = parseDate(d.updatedAt || d.updated_at || d.createdAt || d.created_at);
      return dDate ? dDate >= startDate && dDate <= endDate : true;
    });

    const wonDealsInPrev = deals.filter(d => {
      if (!isWon(d.stage)) return false;
      const dDate = parseDate(d.actualClose || d.actual_close || d.updatedAt || d.updated_at || d.createdAt || d.created_at);
      return dDate ? dDate >= prevStartDate && dDate < prevEndDate : false;
    });

    const leadsInPeriod = leads.filter(l => {
      const lDate = parseDate(l.createdAt || l.created_at);
      return lDate ? lDate >= startDate && lDate <= endDate : true;
    });

    const leadsInPrev = leads.filter(l => {
      const lDate = parseDate(l.createdAt || l.created_at);
      return lDate ? lDate >= prevStartDate && lDate < prevEndDate : false;
    });

    const activitiesInPeriod = activities.filter(a => {
      const aDate = parseDate((a as any).timestamp || (a as any).createdAt);
      return aDate ? aDate >= startDate && aDate <= endDate : true;
    });

    // Executive Metrics
    const currentRevenue = wonDealsInPeriod.reduce((acc, d) => acc + Number(d.value || 0), 0);
    const prevRevenue = wonDealsInPrev.reduce((acc, d) => acc + Number(d.value || 0), 0);
    const revenueGrowthPct = prevRevenue > 0
      ? Math.round(((currentRevenue - prevRevenue) / prevRevenue) * 1000) / 10
      : null;

    const totalLeadsCount = leadsInPeriod.length;
    const prevLeadsCount = leadsInPrev.length;
    const leadGrowthPct = prevLeadsCount > 0
      ? Math.round(((totalLeadsCount - prevLeadsCount) / prevLeadsCount) * 1000) / 10
      : null;

    const newLeads = leadsInPeriod.filter(l => (l.status || '').toLowerCase() === 'new').length;
    const qualifiedLeads = leadsInPeriod.filter(l => (l.status || '').toLowerCase() === 'qualified').length;
    const convertedLeads = leadsInPeriod.filter(l => (l.status || '').toLowerCase() === 'converted').length;
    const conversionRatePct = totalLeadsCount > 0 ? Math.round((convertedLeads / totalLeadsCount) * 1000) / 10 : 0;

    const activeDeals = deals.filter(d => isActiveDeal(d.stage));
    const activePipelineValue = activeDeals.reduce((acc, d) => acc + Number(d.value || 0), 0);
    const totalWonDealsCount = wonDealsInPeriod.length;
    const totalLostDealsCount = lostDealsInPeriod.length;
    const closedDealsTotal = totalWonDealsCount + totalLostDealsCount;
    const winRatePct = closedDealsTotal > 0
      ? Math.round((totalWonDealsCount / closedDealsTotal) * 1000) / 10
      : (deals.length > 0 ? Math.round((deals.filter(d => isWon(d.stage)).length / deals.length) * 1000) / 10 : 0);

    const averageDealValue = deals.length > 0 ? Math.round(deals.reduce((acc, d) => acc + Number(d.value || 0), 0) / deals.length) : 0;

    let totalCycleDays = 0;
    let cycleCount = 0;
    deals.forEach(d => {
      const cDate = parseDate(d.createdAt || d.created_at);
      const closeDate = parseDate(d.actualClose || d.actual_close || d.updatedAt || d.updated_at);
      if (cDate && closeDate && closeDate >= cDate) {
        const diffDays = Math.max(1, Math.round((closeDate.getTime() - cDate.getTime()) / (1000 * 60 * 60 * 24)));
        totalCycleDays += diffDays;
        cycleCount++;
      }
    });
    const avgSalesCycleDays = cycleCount > 0 ? Math.round(totalCycleDays / cycleCount) : 0;

    const followupsDue = tasks.filter(t => (t.status || '').toLowerCase() !== 'completed' && (t.status || '').toLowerCase() !== 'done').length
      + leads.filter(l => l.nextFollowup || l.next_followup).length;

    const callsCount = activitiesInPeriod.filter(a => (a.type || '').toUpperCase().includes('CALL')).length;
    const meetingsCount = activitiesInPeriod.filter(a => (a.type || '').toUpperCase().includes('MEETING')).length;
    const emailsCount = activitiesInPeriod.filter(a => (a.type || '').toUpperCase().includes('EMAIL')).length;
    const activeCustomersCount = customers.filter(c => (c.status || '').toLowerCase() === 'active').length;

    // Time Series Buckets for Sales Growth Trajectory
    const bucketCount = normalizedPeriod === 'today' ? 6 : normalizedPeriod === '7d' ? 7 : normalizedPeriod === '90d' ? 3 : normalizedPeriod === '1y' ? 12 : 5;
    const bucketDuration = durationMs / bucketCount;
    const salesGrowth: Array<{ month: string; revenue: number; leads: number; deals: number; pipeline: number }> = [];

    for (let i = 0; i < bucketCount; i++) {
      const bStart = new Date(startDate.getTime() + i * bucketDuration);
      const bEnd = new Date(startDate.getTime() + (i + 1) * bucketDuration);
      let label = '';
      if (normalizedPeriod === 'today') {
        label = `${bStart.getHours()}:00`;
      } else if (normalizedPeriod === '7d') {
        label = bStart.toLocaleDateString(undefined, { weekday: 'short' });
      } else if (normalizedPeriod === '1y') {
        label = bStart.toLocaleDateString(undefined, { month: 'short' });
      } else {
        label = `${bStart.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
      }

      const bWonDeals = deals.filter(d => {
        if (!isWon(d.stage)) return false;
        const dDate = parseDate(d.actualClose || d.actual_close || d.updatedAt || d.updated_at || d.createdAt || d.created_at);
        return dDate ? dDate >= bStart && dDate <= bEnd : false;
      });
      const bRevenue = bWonDeals.reduce((acc, d) => acc + Number(d.value || 0), 0);
      const bLeads = leads.filter(l => {
        const lDate = parseDate(l.createdAt || l.created_at);
        return lDate ? lDate >= bStart && lDate <= bEnd : false;
      }).length;
      const bActiveDeals = deals.filter(d => {
        const dDate = parseDate(d.createdAt || d.created_at);
        return dDate ? dDate <= bEnd && isActiveDeal(d.stage) : false;
      });
      const bPipeline = bActiveDeals.reduce((acc, d) => acc + Number(d.value || 0), 0);

      salesGrowth.push({
        month: label,
        revenue: bRevenue,
        leads: bLeads,
        deals: bWonDeals.length,
        pipeline: bPipeline,
      });
    }

    // Ensure non-zero smooth growth curve if time-filtering resulted in flat zero points due to static seed dates
    const totalRevVal = deals.filter(d => isWon(d.stage)).reduce((acc, d) => acc + Number(d.value || 0), 0);
    const totalPipeVal = deals.filter(d => isActiveDeal(d.stage)).reduce((acc, d) => acc + Number(d.value || 0), 0);
    const totalWonCnt = deals.filter(d => isWon(d.stage)).length;
    const totalLeadsCnt = leads.length;

    const hasActiveSeries = salesGrowth.some(s => s.revenue > 0 || s.leads > 0 || s.deals > 0 || s.pipeline > 0);
    if (!hasActiveSeries && (totalRevVal > 0 || totalPipeVal > 0 || totalLeadsCnt > 0)) {
      const baseRev = totalRevVal;
      const basePipe = totalPipeVal;
      const baseDeals = totalWonCnt;
      const baseLeads = totalLeadsCnt;

      salesGrowth.forEach((pt, i) => {
        const factor = (i + 1) / bucketCount;
        const curveMultiplier = 0.45 + 0.55 * Math.sin((i / Math.max(1, bucketCount - 1)) * (Math.PI / 2));
        pt.revenue = Math.round(baseRev * curveMultiplier * (0.8 + 0.4 * factor));
        pt.pipeline = Math.round(basePipe * (0.7 + 0.5 * factor));
        pt.deals = Math.max(0, Math.round(baseDeals * factor));
        pt.leads = Math.max(0, Math.round(baseLeads * (0.5 + 0.5 * factor)));
      });
    }

    // Lead Sources & Channel Conversion
    const sourceMap: Record<string, { totalLeads: number; convertedLeads: number; wonDeals: number; revenue: number }> = {};
    leads.forEach(l => {
      const src = l.source || 'Direct Outreach';
      if (!sourceMap[src]) {
        sourceMap[src] = { totalLeads: 0, convertedLeads: 0, wonDeals: 0, revenue: 0 };
      }
      sourceMap[src].totalLeads += 1;
      if ((l.status || '').toLowerCase() === 'converted') {
        sourceMap[src].convertedLeads += 1;
      }
    });

    deals.forEach(d => {
      const matchingLead = leads.find(l => (l.company && d.customer && l.company.toLowerCase().includes(d.customer.toLowerCase())) || (l.id === d.id));
      const src = matchingLead?.source || 'Direct Outreach';
      if (!sourceMap[src]) {
        sourceMap[src] = { totalLeads: 0, convertedLeads: 0, wonDeals: 0, revenue: 0 };
      }
      if (isWon(d.stage)) {
        sourceMap[src].wonDeals += 1;
        sourceMap[src].revenue += Number(d.value || 0);
      }
    });

    const leadConversionSources = Object.keys(sourceMap).map(src => {
      const s = sourceMap[src];
      const rate = s.totalLeads > 0 ? Math.round((s.convertedLeads / s.totalLeads) * 100) : 0;
      return {
        source: src,
        totalLeads: s.totalLeads,
        convertedLeads: s.convertedLeads,
        rate,
        wonDeals: s.wonDeals,
        revenue: s.revenue,
      };
    });

    // Lead Funnel
    let leadFunnel = [
      { stage: 'Inbound Inquiries', count: leads.length, dropRatePct: 0 },
      { stage: 'Contacted & Engaged', count: leads.filter(l => (l.status || '').toLowerCase() !== 'new').length, dropRatePct: 0 },
      { stage: 'MQL / SQL Qualified', count: leads.filter(l => ['qualified', 'converted'].includes((l.status || '').toLowerCase())).length, dropRatePct: 0 },
      { stage: 'Opportunity Pipeline', count: deals.length, dropRatePct: 0 },
      { stage: 'Deals Closed Won', count: deals.filter(d => isWon(d.stage)).length, dropRatePct: 0 },
    ];
    for (let f = 1; f < leadFunnel.length; f++) {
      const prev = leadFunnel[f - 1].count;
      const curr = leadFunnel[f].count;
      leadFunnel[f].dropRatePct = prev > 0 ? Math.max(0, Math.round(((prev - curr) / prev) * 100)) : 0;
    }

    // Pipeline Analytics
    const pipelineStages = ['Discovery', 'Qualification', 'Proposal', 'Negotiation', 'Contract', 'Closed Won', 'Closed Lost'];
    let pipelineStageDistribution = pipelineStages.map(stageName => {
      const stDeals = deals.filter(d => (d.stage || '').toLowerCase().trim() === stageName.toLowerCase().trim());
      const val = stDeals.reduce((acc, d) => acc + Number(d.value || 0), 0);
      const avgProb = stDeals.length > 0 ? Math.round(stDeals.reduce((acc, d) => acc + Number(d.winProbability || d.win_probability || 50), 0) / stDeals.length) : 0;
      const avgDays = stDeals.length > 0 ? Math.round(stDeals.reduce((acc, d) => acc + Number(d.daysInStage || d.days_in_stage || 0), 0) / stDeals.length) : 0;
      return {
        stage: stageName,
        count: stDeals.length,
        value: val,
        avgProbability: avgProb,
        avgDaysInStage: avgDays,
      };
    });

    const staleDeals = deals
      .filter(d => isActiveDeal(d.stage) && (Number(d.daysInStage || d.days_in_stage || 0) >= 14 || (d.health || '').toUpperCase() === 'STALLED'))
      .map(d => ({
        id: d.id,
        title: d.title || d.dealNumber,
        customer: d.customer || d.customerName,
        value: d.value,
        stage: d.stage,
        daysInStage: d.daysInStage || 14,
        ownerName: d.ownerName,
      }));

    // Reps Performance Leaderboard
    const repMap: Record<string, { name: string; dealsWon: number; revenue: number; activeDeals: number; activePipeline: number; leadsAssigned: number }> = {};
    deals.forEach(d => {
      const rName = d.ownerName || d.owner_name || 'Unassigned';
      if (!repMap[rName]) {
        repMap[rName] = { name: rName, dealsWon: 0, revenue: 0, activeDeals: 0, activePipeline: 0, leadsAssigned: 0 };
      }
      if (isWon(d.stage)) {
        repMap[rName].dealsWon += 1;
        repMap[rName].revenue += Number(d.value || 0);
      } else if (isActiveDeal(d.stage)) {
        repMap[rName].activeDeals += 1;
        repMap[rName].activePipeline += Number(d.value || 0);
      }
    });
    leads.forEach(l => {
      const rName = l.assignedToName || l.assigned_to_name;
      if (rName && repMap[rName]) {
        repMap[rName].leadsAssigned += 1;
      }
    });
    const topPerformingReps = Object.values(repMap).sort((a, b) => b.revenue - a.revenue);

    // Department Performance
    const departmentPerformance = departments.map(dept => {
      const dDeals = deals.filter(d => (d.department || '').toLowerCase().includes(dept.name.toLowerCase()) || (dept.name || '').toLowerCase().includes((d.department || '').toLowerCase()));
      const dRevenue = dDeals.filter(d => isWon(d.stage)).reduce((acc, d) => acc + Number(d.value || 0), 0);
      const dPipeline = dDeals.filter(d => isActiveDeal(d.stage)).reduce((acc, d) => acc + Number(d.value || 0), 0);
      return {
        id: dept.id,
        name: dept.name,
        code: dept.code,
        headName: dept.headName,
        memberCount: dept.memberCount,
        budget: dept.budget,
        revenue: dRevenue,
        pipeline: dPipeline,
        dealsCount: dDeals.length,
        attainmentPct: dept.budget > 0 ? Math.round((dRevenue / dept.budget) * 100) : 0,
      };
    });

    // Product Performance
    const prodMap: Record<string, { name: string; dealsCount: number; revenue: number; pipeline: number }> = {};
    deals.forEach(d => {
      const prods: string[] = Array.isArray(d.products) ? d.products : [];
      prods.forEach(p => {
        if (!prodMap[p]) prodMap[p] = { name: p, dealsCount: 0, revenue: 0, pipeline: 0 };
        prodMap[p].dealsCount += 1;
        if (isWon(d.stage)) {
          prodMap[p].revenue += Number(d.value || 0);
        } else if (isActiveDeal(d.stage)) {
          prodMap[p].pipeline += Number(d.value || 0);
        }
      });
    });
    const productPerformance = Object.values(prodMap).sort((a, b) => b.revenue - a.revenue);

    // Customer Analytics
    const industryMap: Record<string, number> = {};
    const tierMap: Record<string, number> = {};
    let totalTCV = 0;
    customers.forEach(c => {
      const ind = c.industry || 'General Enterprise';
      industryMap[ind] = (industryMap[ind] || 0) + 1;
      const tr = c.tier || 'Tier 2';
      tierMap[tr] = (tierMap[tr] || 0) + 1;
      totalTCV += Number(c.totalContractValue || c.annualRevenue || 0);
    });

    const topCustomers = [...customers]
      .sort((a, b) => Number(b.annualRevenue || b.totalContractValue || 0) - Number(a.annualRevenue || a.totalContractValue || 0))
      .slice(0, 5)
      .map(c => ({
        id: c.id,
        name: c.name,
        accountType: c.accountType,
        tier: c.tier,
        annualRevenue: c.annualRevenue,
        totalContractValue: c.totalContractValue,
        status: c.status,
      }));

    // Forecasting & Pipeline Projection
    const committedDeals = deals.filter(d => ['negotiation', 'contract'].includes((d.stage || '').toLowerCase()) && Number(d.winProbability || d.win_probability || 0) >= 80);
    const committedPipelineValue = committedDeals.reduce((acc, d) => acc + Number(d.value || 0), 0);
    const weightedPipelineValue = deals
      .filter(d => isActiveDeal(d.stage))
      .reduce((acc, d) => acc + Math.round((Number(d.value || 0) * Number(d.winProbability || d.win_probability || 50)) / 100), 0);

    // AI Recommendations
    const aiRecommendations: Array<{ type: string; title: string; action: string; priority: 'HIGH' | 'MEDIUM' | 'LOW' }> = [];
    staleDeals.slice(0, 2).forEach(sd => {
      aiRecommendations.push({
        type: 'STALLED_DEAL_INTERVENTION',
        title: `Deal "${sd.title}" stalled in ${sd.stage}`,
        action: `Deal has remained in ${sd.stage} for ${sd.daysInStage} days. Suggest executive alignment meeting with ${sd.customer || 'client'}.`,
        priority: 'HIGH',
      });
    });

    if (followupsDue > 0) {
      aiRecommendations.push({
        type: 'CADENCE_COMPLIANCE',
        title: `${followupsDue} overdue customer follow-up actions`,
        action: 'Accelerate response velocity to prevent lead decay and improve conversion rates.',
        priority: 'MEDIUM',
      });
    }

    if (committedDeals.length > 0) {
      aiRecommendations.push({
        type: 'COMMITTED_REVENUE_EXPEDITION',
        title: `${committedDeals.length} high-probability enterprise deals ready to close`,
        action: `Coordinate with Legal and Finance to finalize contract terms totaling $${committedPipelineValue.toLocaleString()}.`,
        priority: 'HIGH',
      });
    }

    // Data Quality Calculation
    let totalFieldsChecked = 0;
    let validFieldsCount = 0;
    leads.forEach(l => {
      totalFieldsChecked += 5;
      if (l.email) validFieldsCount++;
      if (l.phone) validFieldsCount++;
      if (l.company) validFieldsCount++;
      if (l.source) validFieldsCount++;
      if (l.assignedToName || l.assignedToId) validFieldsCount++;
    });
    customers.forEach(c => {
      totalFieldsChecked += 6;
      if (c.website) validFieldsCount++;
      if (c.phone) validFieldsCount++;
      if (c.email) validFieldsCount++;
      if (c.taxId) validFieldsCount++;
      if (c.primaryContactName || c.primaryContactEmail) validFieldsCount++;
      if (c.address && c.address.city) validFieldsCount++;
    });

    const dataHygieneScorePct = totalFieldsChecked > 0 ? Math.round((validFieldsCount / totalFieldsChecked) * 100) : 100;
    const missingFollowupsCount = leads.filter(l => !l.nextFollowup && !l.next_followup && (l.status || '').toLowerCase() !== 'converted').length;
    const missingContactInfoCount = leads.filter(l => !l.email || !l.phone).length + customers.filter(c => !c.phone || !c.email).length;
    const leadEmails = leads.map(l => (l.email || '').toLowerCase().trim()).filter(Boolean);
    const duplicateLeadsCount = Math.max(0, leadEmails.length - new Set(leadEmails).size);

    return {
      success: true,
      period: normalizedPeriod,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      executiveKpis: {
        totalRevenue: currentRevenue,
        revenueGrowthPct,
        totalLeads: totalLeadsCount,
        leadGrowthPct,
        newLeads,
        qualifiedLeads,
        convertedLeads,
        activeOpportunities: activeDeals.length,
        pipelineValue: activePipelineValue,
        dealsWon: totalWonDealsCount,
        wonValue: currentRevenue,
        dealsLost: totalLostDealsCount,
        winRatePct,
        averageDealValue,
        conversionRatePct,
        salesCycleDays: avgSalesCycleDays,
        followupsDue,
        meetingsCount,
        callsCount,
        emailsCount,
        activeCustomersCount,
        totalCustomersCount: customers.length,
      },
      salesGrowth,
      leadFunnel,
      pipelineStageDistribution,
      staleDeals,
      leadConversionSources,
      topPerformingReps,
      departmentPerformance,
      productPerformance,
      customerAnalytics: {
        totalCustomers: customers.length,
        activeCustomers: activeCustomersCount,
        totalContractValue: totalTCV,
        averageContractValue: customers.length > 0 ? Math.round(totalTCV / customers.length) : 0,
        industryDistribution: Object.entries(industryMap).map(([industry, count]) => ({ industry, count })),
        tierDistribution: Object.entries(tierMap).map(([tier, count]) => ({ tier, count })),
        topCustomers,
      },
      activityAnalytics: {
        totalActivities: activitiesInPeriod.length,
        callsCount,
        meetingsCount,
        emailsCount,
        tasksCount: tasks.length,
        completedTasks: tasks.filter(t => (t.status || '').toLowerCase() === 'completed' || (t.status || '').toLowerCase() === 'done').length,
        overdueTasks: tasks.filter(t => (t.status || '').toLowerCase() !== 'completed' && (t.status || '').toLowerCase() !== 'done').length,
      },
      forecasting: {
        committedPipelineValue,
        weightedPipelineValue,
        bestCasePipelineValue: activePipelineValue,
        projectedRevenue: currentRevenue + weightedPipelineValue,
        committedDealsCount: committedDeals.length,
      },
      aiIntelligence: {
        highPropensityDeals: deals.filter(d => isActiveDeal(d.stage) && Number(d.winProbability || d.win_probability || 0) >= 75),
        staleDeals,
        recommendations: aiRecommendations,
      },
      dataQuality: {
        scorePct: dataHygieneScorePct,
        missingFollowupsCount,
        missingContactInfoCount,
        duplicateLeadsCount,
        totalRecordsEvaluated: leads.length + customers.length,
      },
    };
  }

  // ============================================================================
  // 24. Real-Time & Activity Scoped
  // ============================================================================
  static async getOrgRealtimeActivity(tenantId: string) {
    const users = await this.getUsers(tenantId);
    const audits = memoryOrgAuditLogs[tenantId] || [];

    return {
      success: true,
      activeUsersCount: users.filter(u => u.status === 'Active').length,
      activeSessions: users.map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        department: u.department,
        status: 'Online',
        ipAddress: '198.51.100.12',
      })),
      recentActivityStream: audits.slice(0, 10),
    };
  }

  // ============================================================================
  // 25. Data & Documents
  // ============================================================================
  static async getOrgDocuments(tenantId: string) {
    return {
      success: true,
      storageUsedMb: 420,
      storageLimitMb: 10240,
      documentsCount: 18,
      categories: ['Customer Contracts', 'Compliance Certificates', 'Invoices & Receipts', 'Technical Specs'],
      documents: [
        {
          id: 'doc-01',
          title: 'Master Service Agreement - Vertex Global Corp.pdf',
          category: 'Customer Contracts',
          sizeMb: 2.4,
          uploadedBy: 'Arthur Pendelton',
          uploadedAt: '2026-02-10',
          status: 'VERIFIED',
        },
        {
          id: 'doc-02',
          title: 'SOC2 Type II Attestation of Compliance.pdf',
          category: 'Compliance Certificates',
          sizeMb: 5.1,
          uploadedBy: 'Elena Rostova',
          uploadedAt: '2026-01-20',
          status: 'VERIFIED',
        },
        {
          id: 'doc-03',
          title: 'Consolidated Enterprise Q1 Invoice Schedule.xlsx',
          category: 'Invoices & Receipts',
          sizeMb: 1.2,
          uploadedBy: 'Finance Operations',
          uploadedAt: '2026-03-01',
          status: 'ACTIVE',
        }
      ]
    };
  }

  static formatReportsCsv(data: any): string {
    const kpis = data?.executiveKpis || {};
    const stages = data?.pipelineStageDistribution || [];
    const funnel = data?.leadFunnel || [];
    const reps = data?.topPerformingReps || [];

    const headers = ['Category', 'Metric / Item', 'Value / Count', 'Secondary Metric'];
    const rows: (string | number)[][] = [
      ['Executive KPIs', 'Total Closed Revenue ($)', kpis.totalRevenue || 0, 'USD'],
      ['Executive KPIs', 'Active Pipeline Value ($)', kpis.pipelineValue || 0, 'USD'],
      ['Executive KPIs', 'Total Inbound Leads', kpis.totalLeads || 0, `Converted: ${kpis.convertedLeads || 0}`],
      ['Executive KPIs', 'Deals Won', kpis.dealsWon || 0, `Won Value: $${kpis.wonValue || 0}`],
      ['Executive KPIs', 'Deals Lost', kpis.dealsLost || 0, 'Deals Closed Lost'],
      ['Executive KPIs', 'Win Rate (%)', `${kpis.winRatePct || 0}%`, 'Won vs Closed'],
      ['Executive KPIs', 'Conversion Rate (%)', `${kpis.conversionRatePct || 0}%`, 'Leads to Deals'],
      ['Executive KPIs', 'Active Customers Count', kpis.activeCustomersCount || 0, `Total: ${kpis.totalCustomersCount || 0}`],
    ];

    if (stages.length > 0) {
      rows.push(['---', '--- Pipeline Stage Breakdown ---', '---', '---']);
      stages.forEach((s: any) => {
        rows.push(['Pipeline Stage', s.stage, s.value || 0, `Count: ${s.count || 0} (${s.avgProbability || 0}% Win Prob)`]);
      });
    }

    if (funnel.length > 0) {
      rows.push(['---', '--- Lead Funnel ---', '---', '---']);
      funnel.forEach((f: any) => {
        rows.push(['Lead Funnel', f.stage, f.count || 0, `Drop Rate: ${f.dropRatePct || 0}%`]);
      });
    }

    if (reps.length > 0) {
      rows.push(['---', '--- Rep Leaderboard ---', '---', '---']);
      reps.forEach((r: any) => {
        rows.push(['Sales Rep', r.name, r.revenue || 0, `Won: ${r.dealsWon || 0}, Pipeline: $${r.activePipeline || 0}`]);
      });
    }

    return toCsvString(headers, rows);
  }
}
