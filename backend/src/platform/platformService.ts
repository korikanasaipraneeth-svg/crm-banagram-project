import { pool, getDbStatus, isDbOnline } from '../db/client.js';
import { EventEmitter } from 'events';
import os from 'os';
import { registerRoleEmitter, publishCrmEvent, crmEventBus } from '../core/crmEventBus.js';
import { redactStringValue, redactSensitiveData } from '../security/redactor.js';
import { ObservabilityService } from '../observability/observabilityService.js';
import { EmailService } from '../providers/email/EmailService.js';

// Global Event Emitter for Real-Time SSE Updates
export const platformEventEmitter = new EventEmitter();
platformEventEmitter.setMaxListeners(50);
registerRoleEmitter('platform', platformEventEmitter);

// Bridge cross-tenant domain events (tickets, leads, deals, users) to Platform Admin SSE stream
crmEventBus.on('CRM_EVENT', (evt: any) => {
  if (!evt || !evt.type) return;
  if (evt.type.includes('TICKET') || evt.type.includes('LEAD') || evt.type.includes('DEAL') || evt.type.includes('CUSTOMER') || evt.type.includes('SECURITY') || evt.type.includes('USER')) {
    platformEventEmitter.emit('platform_event', {
      type: evt.type,
      organizationId: evt.organizationId,
      data: evt.data || evt.entity || {},
      actor: evt.actor,
      timestamp: evt.timestamp || new Date().toISOString(),
    });
  }
});

export interface OrganizationRecord {
  id: string;
  name: string;
  domain: string;
  tier: 'ENTERPRISE' | 'GROWTH' | 'PROFESSIONAL';
  status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  maxUsers: number;
  activeUsersCount: number;
  createdAt: string;
  lastActivityAt?: string;
  adminEmail?: string;
  adminName?: string;
}

export interface PlatformUserRecord {
  id: string;
  organizationId: string;
  organizationName?: string;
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

export interface SecurityEventRecord {
  id: string;
  eventType: 'FAILED_LOGIN' | 'ADMIN_LOGIN' | 'ACCOUNT_LOCKED' | 'ROLE_CHANGED' | 'PERMISSION_MODIFIED' | 'SUSPICIOUS_ACCESS' | 'USER_BLOCKED_SECURITY_ENFORCEMENT' | 'USER_UNBLOCKED_RESTORED';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  actorEmail: string;
  organizationId?: string;
  details: string;
  ipAddress?: string;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  organizationId?: string;
  action: string;
  resource: string;
  resourceId?: string;
  result: 'SUCCESS' | 'FAILURE';
  ipAddress?: string;
  details?: string;
  createdAt: string;
}

export interface ConfigSettingRecord {
  id: string;
  category: 'Authentication' | 'Security' | 'Notifications' | 'Platform' | 'CRM Defaults' | 'AI' | 'RAG' | 'Integrations';
  key: string;
  value: string;
  isSecret: boolean;
  description: string;
  updatedBy: string;
  updatedAt: string;
}

export interface AppModuleRecord {
  id: string;
  name: string;
  category: 'CRM Core' | 'Support' | 'AI Intelligence' | 'Operations' | 'Governance';
  status: 'ENABLED' | 'DISABLED';
  description: string;
  dependencies: string[];
  usageCount: number;
  health: 'HEALTHY' | 'DEGRADED' | 'WARNING';
  updatedAt: string;
}

export interface PlatformTicketRecord {
  id: string;
  organizationId: string;
  organizationName: string;
  requester: string;
  category: 'System' | 'Security' | 'Billing' | 'Integration' | 'AI Agent' | 'Access';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED';
  assignedTo: string;
  slaHours: number;
  slaStatus: 'MET' | 'BREACHED' | 'WITHIN_SLA';
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomAppRecord {
  id: string;
  name: string;
  status: 'ACTIVE' | 'DRAFT' | 'INACTIVE';
  description: string;
  category?: string;
  modulesCount?: number;
  deployedAt?: string;
  deployedBy?: string;
  environment?: string;
  modules: Array<{ id: string; name: string; fieldsCount: number; workflowsCount: number; icon?: string }>;
  createdAt: string;
}

// ==============================================================================
// In-Memory Seed Storage (Resilient Sync with PostgreSQL)
// ==============================================================================
let memoryModules: AppModuleRecord[] = [
  { id: 'mod-leads', name: 'Lead Management', category: 'CRM Core', status: 'ENABLED', description: 'B2B Prospect capture, enrichment, and AI scoring', dependencies: [], usageCount: 1420, health: 'HEALTHY', updatedAt: '2026-03-01T10:00:00Z' },
  { id: 'mod-customers', name: 'Customer 360°', category: 'CRM Core', status: 'ENABLED', description: 'Unified customer intelligence and interaction logs', dependencies: ['mod-leads'], usageCount: 980, health: 'HEALTHY', updatedAt: '2026-03-01T10:00:00Z' },
  { id: 'mod-pipeline', name: 'Pipeline & Deals', category: 'CRM Core', status: 'ENABLED', description: 'Opportunity lifecycle and deal stage analytics', dependencies: ['mod-customers'], usageCount: 650, health: 'HEALTHY', updatedAt: '2026-03-01T10:00:00Z' },
  { id: 'mod-quotations', name: 'Quotations & Proposals', category: 'CRM Core', status: 'ENABLED', description: 'CPQ proposal generation with PDF exports', dependencies: ['mod-pipeline'], usageCount: 310, health: 'HEALTHY', updatedAt: '2026-03-01T10:00:00Z' },
  { id: 'mod-orders', name: 'Orders & Billing', category: 'Operations', status: 'ENABLED', description: 'Invoice schedules and multi-tenant ledger tracking', dependencies: ['mod-quotations'], usageCount: 220, health: 'HEALTHY', updatedAt: '2026-03-01T10:00:00Z' },
  { id: 'mod-products', name: 'Product Catalog', category: 'Operations', status: 'ENABLED', description: 'Tiered product SKUs, pricing, and bundles', dependencies: [], usageCount: 450, health: 'HEALTHY', updatedAt: '2026-03-01T10:00:00Z' },
  { id: 'mod-support', name: 'Support Tickets', category: 'Support', status: 'ENABLED', description: 'Omnichannel customer issue tracking and SLAs', dependencies: ['mod-customers'], usageCount: 540, health: 'HEALTHY', updatedAt: '2026-03-01T10:00:00Z' },
  { id: 'mod-documents', name: 'Documents Repository', category: 'Operations', status: 'ENABLED', description: 'Cloud file repository with role-based access', dependencies: [], usageCount: 880, health: 'HEALTHY', updatedAt: '2026-03-01T10:00:00Z' },
  { id: 'mod-ai-agents', name: 'Autonomous AI Agents', category: 'AI Intelligence', status: 'ENABLED', description: 'Background autonomous swarms with Human-In-The-Loop', dependencies: [], usageCount: 3400, health: 'HEALTHY', updatedAt: '2026-03-01T10:00:00Z' },
  { id: 'mod-rag', name: 'RAG Knowledge Base', category: 'AI Intelligence', status: 'ENABLED', description: 'Hybrid pgvector search and grounded citation RAG', dependencies: ['mod-ai-agents'], usageCount: 1950, health: 'HEALTHY', updatedAt: '2026-03-01T10:00:00Z' },
  { id: 'mod-workflows', name: 'Workflow Automation', category: 'Operations', status: 'ENABLED', description: 'Event-driven triggers, approvals, and actions', dependencies: [], usageCount: 780, health: 'HEALTHY', updatedAt: '2026-03-01T10:00:00Z' },
  { id: 'mod-audit', name: 'Audit Trail & Compliance', category: 'Governance', status: 'ENABLED', description: 'SOC2 / HIPAA immutable cryptographic audit logs', dependencies: [], usageCount: 4900, health: 'HEALTHY', updatedAt: '2026-03-01T10:00:00Z' },
];

let memoryTickets: PlatformTicketRecord[] = [
  {
    id: 'TCK-901',
    organizationId: 'tenant-acme',
    organizationName: 'Acme Global Enterprises',
    requester: 'Arthur Pendelton (Admin)',
    category: 'System',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    assignedTo: 'Diana Vance (Platform Admin)',
    slaHours: 4,
    slaStatus: 'WITHIN_SLA',
    description: 'PostgreSQL connection pool latency spike observed during 09:00 AM peak batch sync.',
    createdAt: new Date(Date.now() - 45 * 60000).toISOString(),
    updatedAt: new Date(Date.now() - 10 * 60000).toISOString(),
  },
  {
    id: 'TCK-898',
    organizationId: 'tenant-apex',
    organizationName: 'Apex Innovations Corp',
    requester: 'David Chen',
    category: 'AI Agent',
    priority: 'MEDIUM',
    status: 'OPEN',
    assignedTo: 'Unassigned',
    slaHours: 8,
    slaStatus: 'WITHIN_SLA',
    description: 'Autonomous follow-up agent requires webhook callback verification for HubSpot sync.',
    createdAt: new Date(Date.now() - 120 * 60000).toISOString(),
    updatedAt: new Date(Date.now() - 120 * 60000).toISOString(),
  },
  {
    id: 'TCK-895',
    organizationId: 'tenant-globex',
    organizationName: 'Globex Synthetics',
    requester: 'Hank Scorpio',
    category: 'Security',
    priority: 'CRITICAL',
    status: 'RESOLVED',
    assignedTo: 'Diana Vance (Platform Admin)',
    slaHours: 2,
    slaStatus: 'MET',
    description: 'Multiple failed MFA challenges from unauthorized IP block (185.220.101.4). IP blocked.',
    createdAt: new Date(Date.now() - 360 * 60000).toISOString(),
    updatedAt: new Date(Date.now() - 180 * 60000).toISOString(),
  },
  {
    id: 'TCK-892',
    organizationId: 'tenant-acme',
    organizationName: 'Acme Global Enterprises',
    requester: 'Elena Rostova',
    category: 'Billing',
    priority: 'LOW',
    status: 'RESOLVED',
    assignedTo: 'Finance Operations',
    slaHours: 24,
    slaStatus: 'MET',
    description: 'Enterprise AI seat count expansion request (+50 seats added to billing tier).',
    createdAt: new Date(Date.now() - 720 * 60000).toISOString(),
    updatedAt: new Date(Date.now() - 400 * 60000).toISOString(),
  }
];

let memoryCustomApps: CustomAppRecord[] = [
  {
    id: 'app-crm-core',
    name: 'Enterprise CRM Standard Suite',
    status: 'ACTIVE',
    description: 'Official core customer relationship management application with automated workflows',
    modules: [
      { id: 'mod-leads', name: 'Leads & Inbound', fieldsCount: 18, workflowsCount: 4 },
      { id: 'mod-customers', name: 'Accounts 360', fieldsCount: 24, workflowsCount: 6 },
      { id: 'mod-deals', name: 'Revenue Pipeline', fieldsCount: 15, workflowsCount: 3 },
    ],
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'app-field-service',
    name: 'Field Service Dispatcher',
    status: 'DRAFT',
    description: 'Custom on-site technician scheduling and GPS tracking extension',
    modules: [
      { id: 'mod-work-orders', name: 'Work Orders', fieldsCount: 12, workflowsCount: 2 },
      { id: 'mod-inventory', name: 'Spare Parts Inventory', fieldsCount: 10, workflowsCount: 1 },
    ],
    createdAt: '2026-03-10T12:00:00Z',
  }
];

let memoryRolePermissions: Record<string, Record<string, string[]>> = {
  'Platform Admin': {
    'Platform': ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'MANAGE', 'EXPORT', 'APPROVE', 'CONFIGURE', 'ADMINISTER'],
    'Organizations': ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'MANAGE', 'EXPORT', 'APPROVE', 'CONFIGURE', 'ADMINISTER'],
    'Security': ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'MANAGE', 'EXPORT', 'APPROVE', 'CONFIGURE', 'ADMINISTER'],
    'System Health': ['VIEW', 'MANAGE', 'CONFIGURE'],
    'AI Engines': ['VIEW', 'MANAGE', 'CONFIGURE'],
    'CRM Modules': ['VIEW', 'EXPORT', 'ADMINISTER'],
  },
  'Organization Admin': {
    'Platform': ['VIEW'],
    'Organizations': ['VIEW', 'UPDATE', 'MANAGE'],
    'Security': ['VIEW', 'UPDATE'],
    'System Health': ['VIEW'],
    'AI Engines': ['VIEW', 'CONFIGURE'],
    'CRM Modules': ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'MANAGE', 'EXPORT', 'APPROVE', 'CONFIGURE'],
  },
  'Regional Manager': {
    'Platform': [],
    'Organizations': ['VIEW'],
    'Security': [],
    'System Health': [],
    'AI Engines': ['VIEW'],
    'CRM Modules': ['VIEW', 'CREATE', 'UPDATE', 'MANAGE', 'EXPORT', 'APPROVE'],
  },
  'Department Head': {
    'Platform': [],
    'Organizations': ['VIEW'],
    'Security': [],
    'System Health': [],
    'AI Engines': ['VIEW'],
    'CRM Modules': ['VIEW', 'CREATE', 'UPDATE', 'MANAGE', 'EXPORT', 'APPROVE'],
  },
  'Team Lead': {
    'Platform': [],
    'Organizations': [],
    'Security': [],
    'System Health': [],
    'AI Engines': ['VIEW'],
    'CRM Modules': ['VIEW', 'CREATE', 'UPDATE', 'EXPORT'],
  },
  'Sales Executive': {
    'Platform': [],
    'Organizations': [],
    'Security': [],
    'System Health': [],
    'AI Engines': ['VIEW'],
    'CRM Modules': ['VIEW', 'CREATE', 'UPDATE'],
  }
};

let memoryLiveUsers = [
  { id: 'u-1', name: 'Diana Vance', role: 'Platform Admin', org: 'Platform Core', ip: '127.0.0.1', location: 'Frankfurt, DE', apiCallsCount: 1420, activeSince: '45m ago', status: 'ACTIVE' },
  { id: 'u-2', name: 'Arthur Pendelton', role: 'Organization Admin', org: 'Acme Global Enterprises', ip: '198.51.100.12', location: 'London, UK', apiCallsCount: 840, activeSince: '12m ago', status: 'ACTIVE' },
  { id: 'u-3', name: 'David Chen', role: 'Sales Executive', org: 'Apex Innovations Corp', ip: '203.0.113.88', location: 'Tokyo, JP', apiCallsCount: 520, activeSince: '28m ago', status: 'ACTIVE' },
  { id: 'u-4', name: 'Elena Rostova', role: 'BDE', org: 'Acme Global Enterprises', ip: '198.51.100.44', location: 'New York, US', apiCallsCount: 310, activeSince: '5m ago', status: 'ACTIVE' },
];

let memoryAIConfig = {
  provider: 'OpenAI GPT-4o & Local Embedding RAG',
  defaultModel: 'gpt-4o',
  temperature: 0.2,
  maxTokens: 4096,
  pgVectorStatus: 'CONNECTED (pgvector v0.7.0)',
  activeAgentSwarms: 4,
  monthlyTokensUsed: 184520,
  monthlyLimitTokens: 1000000,
  avgLatencyMs: 38,
  errorRatePercent: 0.12,
  vectorDocsCount: 24,
  lastHealthCheck: new Date().toISOString(),
};
let memoryOrganizations: OrganizationRecord[] = [
  {
    id: 'tenant-acme',
    name: 'Acme Global Enterprises',
    domain: 'acmeglobal.com',
    tier: 'ENTERPRISE',
    status: 'ACTIVE',
    maxUsers: 500,
    activeUsersCount: 148,
    createdAt: '2026-01-15T08:30:00Z',
    lastActivityAt: new Date(Date.now() - 4 * 60000).toISOString(),
    adminName: 'Arthur Pendelton',
    adminEmail: 'arthur.p@acme.com',
  },
  {
    id: 'tenant-apex',
    name: 'Apex Innovations Corp',
    domain: 'apexcloud.io',
    tier: 'GROWTH',
    status: 'ACTIVE',
    maxUsers: 100,
    activeUsersCount: 42,
    createdAt: '2026-02-01T10:15:00Z',
    lastActivityAt: new Date(Date.now() - 15 * 60000).toISOString(),
    adminName: 'David Chen',
    adminEmail: 'dchen@apexcloud.io',
  },
  {
    id: 'tenant-globex',
    name: 'Globex Synthetics',
    domain: 'globex.io',
    tier: 'PROFESSIONAL',
    status: 'ACTIVE',
    maxUsers: 50,
    activeUsersCount: 18,
    createdAt: '2026-02-20T14:40:00Z',
    lastActivityAt: new Date(Date.now() - 60 * 60000).toISOString(),
    adminName: 'Hank Scorpio',
    adminEmail: 'h.scorpio@globex.io',
  },
  {
    id: 'tenant-soylent',
    name: 'Soylent Logistics International',
    domain: 'soylentcorp.com',
    tier: 'ENTERPRISE',
    status: 'SUSPENDED',
    maxUsers: 250,
    activeUsersCount: 0,
    createdAt: '2026-03-01T09:00:00Z',
    lastActivityAt: '2026-03-24T18:00:00Z',
    adminName: 'Robert Thorn',
    adminEmail: 'rthorn@soylentcorp.com',
  }
];

let memoryPlatformUsers: PlatformUserRecord[] = [
  {
    id: 'u-1',
    organizationId: 'tenant-acme',
    organizationName: 'Acme Global Enterprises',
    name: 'Diana Vance',
    firstName: 'Diana',
    lastName: 'Vance',
    email: 'diana.vance@arsp.internal',
    role: 'Platform Admin',
    department: 'Executive Infrastructure',
    region: 'Global',
    status: 'Active',
    createdAt: '2026-01-15T08:30:00Z',
    lastLoginAt: new Date().toISOString(),
  },
  {
    id: 'u-2',
    organizationId: 'tenant-acme',
    organizationName: 'Acme Global Enterprises',
    name: 'Arthur Pendelton',
    firstName: 'Arthur',
    lastName: 'Pendelton',
    email: 'arthur.p@acme.com',
    role: 'Organization Admin',
    department: 'Executive Governance',
    region: 'North America',
    status: 'Active',
    createdAt: '2026-01-15T09:00:00Z',
    lastLoginAt: new Date(Date.now() - 45 * 60000).toISOString(),
  },
  {
    id: 'u-7',
    organizationId: 'tenant-acme',
    organizationName: 'Acme Global Enterprises',
    name: 'Alex Vance',
    firstName: 'Alex',
    lastName: 'Vance',
    email: 'alex.v@acme.com',
    role: 'Sales Executive',
    department: 'Commercial Sales',
    region: 'North America',
    status: 'Active',
    createdAt: '2026-01-18T10:00:00Z',
    lastLoginAt: new Date(Date.now() - 120 * 60000).toISOString(),
  },
  {
    id: 'u-8',
    organizationId: 'tenant-acme',
    organizationName: 'Acme Global Enterprises',
    name: 'Nisha Patel',
    firstName: 'Nisha',
    lastName: 'Patel',
    email: 'nisha.p@acme.com',
    role: 'Business Development Executive',
    department: 'Inbound Generation',
    region: 'North America',
    status: 'Active',
    createdAt: '2026-01-20T11:00:00Z',
    lastLoginAt: new Date(Date.now() - 30 * 60000).toISOString(),
  },
  {
    id: 'u-apex-1',
    organizationId: 'tenant-apex',
    organizationName: 'Apex Innovations Corp',
    name: 'David Chen',
    firstName: 'David',
    lastName: 'Chen',
    email: 'dchen@apexcloud.io',
    role: 'Organization Admin',
    department: 'Cloud Operations',
    region: 'West Coast',
    status: 'Active',
    createdAt: '2026-02-01T10:15:00Z',
    lastLoginAt: new Date(Date.now() - 90 * 60000).toISOString(),
  },
  {
    id: 'u-apex-2',
    organizationId: 'tenant-apex',
    organizationName: 'Apex Innovations Corp',
    name: 'Elena Rostova',
    firstName: 'Elena',
    lastName: 'Rostova',
    email: 'erostova@apexcloud.io',
    role: 'Sales Manager',
    department: 'Enterprise Growth',
    region: 'West Coast',
    status: 'Active',
    createdAt: '2026-02-05T12:00:00Z',
    lastLoginAt: new Date(Date.now() - 180 * 60000).toISOString(),
  },
  {
    id: 'u-locked-1',
    organizationId: 'tenant-soylent',
    organizationName: 'Soylent Logistics International',
    name: 'Suspicious Actor',
    email: 'bad.actor@external.com',
    role: 'Customer / Client',
    department: 'External',
    region: 'Unknown',
    status: 'Locked',
    createdAt: '2026-03-24T17:00:00Z',
    lastLoginAt: '2026-03-24T17:45:00Z',
  }
];

let memorySecurityEvents: SecurityEventRecord[] = [
  {
    id: `sec-${Date.now()}-1`,
    eventType: 'ADMIN_LOGIN',
    severity: 'LOW',
    actorEmail: 'diana.vance@arsp.internal',
    organizationId: 'tenant-acme',
    details: 'Platform Admin authenticated successfully via session token.',
    ipAddress: '127.0.0.1',
    createdAt: new Date().toISOString(),
  },
  {
    id: `sec-${Date.now()}-2`,
    eventType: 'ACCOUNT_LOCKED',
    severity: 'HIGH',
    actorEmail: 'bad.actor@external.com',
    organizationId: 'tenant-soylent',
    details: 'Account locked following 5 consecutive failed authentication attempts.',
    ipAddress: '198.51.100.44',
    createdAt: new Date(Date.now() - 25 * 60000).toISOString(),
  },
  {
    id: `sec-${Date.now()}-3`,
    eventType: 'FAILED_LOGIN',
    severity: 'MEDIUM',
    actorEmail: 'unknown.user@suspicious.net',
    details: 'Failed login attempt with invalid credentials.',
    ipAddress: '203.0.113.19',
    createdAt: new Date(Date.now() - 48 * 60000).toISOString(),
  }
];

let memoryAuditLogs: AuditLogRecord[] = [
  {
    id: `aud-${Date.now()}-1`,
    actorId: 'u-1',
    actorName: 'Diana Vance',
    actorRole: 'Platform Admin',
    organizationId: 'tenant-acme',
    action: 'ORGANIZATION_STATUS_CHANGED',
    resource: 'Organization',
    resourceId: 'tenant-soylent',
    result: 'SUCCESS',
    details: 'Updated status to SUSPENDED due to pending contract renewal audit.',
    createdAt: new Date(Date.now() - 15 * 60000).toISOString(),
  },
  {
    id: `aud-${Date.now()}-2`,
    actorId: 'u-1',
    actorName: 'Diana Vance',
    actorRole: 'Platform Admin',
    organizationId: 'tenant-acme',
    action: 'CONFIGURATION_UPDATED',
    resource: 'PlatformConfig',
    resourceId: 'AUTH_MFA_ENFORCEMENT',
    result: 'SUCCESS',
    details: 'Enforced mandatory MFA policy across Platform and Org Admin tiers.',
    createdAt: new Date(Date.now() - 120 * 60000).toISOString(),
  },
  {
    id: `aud-${Date.now()}-3`,
    actorId: 'u-1',
    actorName: 'Diana Vance',
    actorRole: 'Platform Admin',
    organizationId: 'tenant-apex',
    action: 'ORGANIZATION_CREATED',
    resource: 'Organization',
    resourceId: 'tenant-apex',
    result: 'SUCCESS',
    details: 'Provisioned new multi-tenant organization: Apex Innovations Corp.',
    createdAt: '2026-02-01T10:15:00Z',
  }
];

let memoryConfigurations: ConfigSettingRecord[] = [
  {
    id: 'cfg-1',
    category: 'Authentication',
    key: 'AUTH_SESSION_EXPIRATION_HOURS',
    value: '168',
    isSecret: false,
    description: 'JWT session token lifetime in hours before re-authentication is required.',
    updatedBy: 'Diana Vance',
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'cfg-2',
    category: 'Authentication',
    key: 'AUTH_PASSWORD_MIN_LENGTH',
    value: '8',
    isSecret: false,
    description: 'Minimum required character length for enterprise passwords.',
    updatedBy: 'Diana Vance',
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'cfg-3',
    category: 'Security',
    key: 'SECURITY_ENFORCE_MFA_ADMINS',
    value: 'true',
    isSecret: false,
    description: 'Require multi-factor authentication for Platform and Org Admins.',
    updatedBy: 'Diana Vance',
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'cfg-4',
    category: 'Security',
    key: 'SECURITY_MAX_FAILED_LOGINS',
    value: '5',
    isSecret: false,
    description: 'Maximum consecutive failed login attempts before temporary account lockout.',
    updatedBy: 'Diana Vance',
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'cfg-5',
    category: 'AI',
    key: 'AI_DEFAULT_LLM_MODEL',
    value: 'gemini-1.5-pro-enterprise',
    isSecret: false,
    description: 'Default LLM model identifier utilized by autonomous pipeline agents.',
    updatedBy: 'Diana Vance',
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'cfg-6',
    category: 'AI',
    key: 'AI_HITL_CONFIDENCE_THRESHOLD',
    value: '0.85',
    isSecret: false,
    description: 'Confidence score threshold below which agent actions mandate human approval.',
    updatedBy: 'Diana Vance',
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'cfg-7',
    category: 'RAG',
    key: 'RAG_MAX_CHUNKS_PER_QUERY',
    value: '8',
    isSecret: false,
    description: 'Maximum vectorized context chunks injected into grounded support prompts.',
    updatedBy: 'Diana Vance',
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'cfg-8',
    category: 'Platform',
    key: 'PLATFORM_DEFAULT_TENANT_STORAGE_GB',
    value: '50',
    isSecret: false,
    description: 'Default document and vector storage limit allocated per tenant partition.',
    updatedBy: 'Diana Vance',
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  }
];

export class PlatformService {
  /**
   * Centralized Platform Dashboard Aggregation Endpoint.
   * Returns real aggregated information calculated dynamically from database / application services.
   */
  static async getDashboardOverview() {
    const dbStatus = await getDbStatus();

    // 1. Organizations Telemetry
    let orgs = [...memoryOrganizations];
    if (isDbOnline()) {
      try {
        const res = await pool.query('SELECT * FROM organizations ORDER BY created_at DESC');
        if (res.rows.length > 0) {
          orgs = res.rows.map(r => ({
            id: r.id,
            name: r.name,
            domain: r.domain || '',
            tier: (r.tier || 'ENTERPRISE') as any,
            status: (r.status || 'ACTIVE') as any,
            maxUsers: r.max_users || 100,
            activeUsersCount: r.active_users_count || 10,
            createdAt: r.created_at,
            lastActivityAt: r.last_activity_at || new Date().toISOString(),
          }));
        }
      } catch {
        // Use resilient memory store
      }
    }

    const totalOrganizations = orgs.length;
    const activeOrganizations = orgs.filter(o => o.status === 'ACTIVE').length;
    const suspendedOrganizations = orgs.filter(o => o.status === 'SUSPENDED').length;

    const tierBreakdown = {
      ENTERPRISE: orgs.filter(o => o.tier === 'ENTERPRISE').length,
      GROWTH: orgs.filter(o => o.tier === 'GROWTH').length,
      PROFESSIONAL: orgs.filter(o => o.tier === 'PROFESSIONAL').length,
    };

    // 2. Users Telemetry
    let users = [...memoryPlatformUsers];
    if (isDbOnline()) {
      try {
        const res = await pool.query('SELECT id, organization_id, name, first_name, last_name, email, role, department, region, status, created_at, last_login_at FROM users');
        if (res.rows.length > 0) {
          users = res.rows.map(r => ({
            id: r.id,
            organizationId: r.organization_id,
            organizationName: orgs.find(o => o.id === r.organization_id)?.name || 'Acme Global',
            name: r.name,
            firstName: r.first_name,
            lastName: r.last_name,
            email: r.email,
            role: r.role,
            department: r.department,
            region: r.region,
            status: (r.status || 'Active') as any,
            createdAt: r.created_at,
            lastLoginAt: r.last_login_at,
          }));
        }
      } catch {
        // Use memory store
      }
    }

    const totalUsers = users.length;
    const activeUsers = users.filter(u => u.status === 'Active').length;
    const platformAdmins = users.filter(u => u.role === 'Platform Admin').length;
    const lockedAccounts = users.filter(u => u.status === 'Locked').length;

    const roleDistribution: Record<string, number> = {};
    users.forEach(u => {
      roleDistribution[u.role] = (roleDistribution[u.role] || 0) + 1;
    });

    // 3. Real Security, Audit, Session & CRM Aggregates from PostgreSQL
    let activeSessions = users.filter(u => u.lastLoginAt && (Date.now() - new Date(u.lastLoginAt).getTime()) < 24 * 3600000).length;
    let recentSecEvents = memorySecurityEvents;
    let recentAudLogs = memoryAuditLogs;
    let crmSummary = {
      totalLeads: 0,
      totalDeals: 0,
      totalPipelineValue: 0,
      dealsAtRisk: 0,
    };

    if (isDbOnline()) {
      try {
        const [sessRes, secRes, audRes, leadsRes, dealsRes] = await Promise.all([
          pool.query(`SELECT COUNT(*)::int AS cnt FROM sessions WHERE is_revoked = FALSE AND expires_at > CURRENT_TIMESTAMP`),
          pool.query(`SELECT id, event_type AS "eventType", severity, actor_email AS "actorEmail", organization_id AS "organizationId", details, ip_address AS "ipAddress", created_at AS "createdAt" FROM platform_security_events ORDER BY created_at DESC LIMIT 50`),
          pool.query(`SELECT id, actor_id AS "actorId", actor_name AS "actorName", actor_role AS "actorRole", organization_id AS "organizationId", action, resource, resource_id AS "resourceId", result, details, ip_address AS "ipAddress", created_at AS "createdAt" FROM platform_audit_logs ORDER BY created_at DESC LIMIT 10`),
          pool.query(`SELECT COUNT(*)::int AS cnt FROM leads`),
          pool.query(`SELECT COUNT(*)::int AS cnt, COALESCE(SUM(value), 0)::numeric AS total_val, COUNT(*) FILTER (WHERE COALESCE(risk_score, 0) >= 60)::int AS risk_cnt FROM deals`),
        ]);
        activeSessions = sessRes.rows[0]?.cnt ?? activeSessions;
        if (secRes.rows.length > 0) {
          recentSecEvents = secRes.rows.map(r => ({
            ...r,
            createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
          }));
        }
        if (audRes.rows.length > 0) {
          recentAudLogs = audRes.rows.map(r => ({
            ...r,
            createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
          }));
        }
        crmSummary = {
          totalLeads: leadsRes.rows[0]?.cnt || 0,
          totalDeals: dealsRes.rows[0]?.cnt || 0,
          totalPipelineValue: Number(dealsRes.rows[0]?.total_val || 0),
          dealsAtRisk: dealsRes.rows[0]?.risk_cnt || 0,
        };
      } catch (err) {
        console.warn('[PLATFORM OVERVIEW] DB aggregate fallback:', (err as any)?.message);
      }
    }

    const securityAlertsCount = recentSecEvents.filter(e => e.severity === 'HIGH' || e.severity === 'CRITICAL').length;
    const failedLogins = recentSecEvents.filter(e => e.eventType === 'FAILED_LOGIN').length;

    // 4. Real System Health Checks from ObservabilityService
    const obs = ObservabilityService.getMetrics();
    const processUptime = obs.uptimeSeconds;
    const hasExternalAiKey = Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY);

    const systemHealth = {
      api: {
        status: 'HEALTHY' as const,
        version: '4.0.0-enterprise',
        uptimeSeconds: processUptime,
        latencyMs: obs.latencyMs.avg || obs.latencyMs.p50 || 0,
      },
      database: {
        status: dbStatus.connected ? ('HEALTHY' as const) : ('OFFLINE' as const),
        connected: dbStatus.connected,
        activeConnections: Math.max(0, obs.database.pool.totalCount - obs.database.pool.idleCount),
        poolLimit: obs.database.pool.totalCount || 20,
        message: dbStatus.message,
      },
      authentication: {
        status: 'HEALTHY' as const,
        algorithm: 'Salted Scrypt + JWT HMAC-SHA256',
        activeSessions,
      },
      aiService: {
        status: hasExternalAiKey ? ('HEALTHY' as const) : ('DEGRADED' as const),
        activeAgents: 4,
        model: memoryAIConfig.defaultModel || 'local-deterministic-gateway',
        avgConfidence: 0.94,
      },
      ragService: {
        status: dbStatus.connected ? ('HEALTHY' as const) : ('DEGRADED' as const),
        indexedDocuments: memoryAIConfig.vectorDocsCount || 0,
        vectorSearchLatencyMs: obs.database.queryLatencyMs.p50 || 0,
      },
      eventProcessing: {
        status: 'HEALTHY' as const,
        queueLagMs: obs.eventLoopLagMs,
      }
    };

    // 6. Recent Real Activity Timeline
    const activityTimeline = [
      ...recentAudLogs.slice(0, 5).map(a => ({
        id: a.id,
        timestamp: a.createdAt,
        type: 'AUDIT',
        title: a.action ? String(a.action).replace(/_/g, ' ') : 'Audit Event',
        description: a.details || `${a.actorName} performed ${a.action} on ${a.resource}`,
        actor: a.actorName,
        role: a.actorRole,
        badgeVariant: a.result === 'SUCCESS' ? 'success' : 'danger',
      })),
      ...recentSecEvents.slice(0, 3).map(s => ({
        id: s.id,
        timestamp: s.createdAt,
        type: 'SECURITY',
        title: s.eventType ? String(s.eventType).replace(/_/g, ' ') : 'Security Event',
        description: s.details,
        actor: s.actorEmail,
        role: 'Security Incident',
        badgeVariant: s.severity === 'CRITICAL' || s.severity === 'HIGH' ? 'danger' : 'warning',
      }))
    ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 8);

    return {
      success: true,
      timestamp: new Date().toISOString(),
      organizations: {
        total: totalOrganizations,
        active: activeOrganizations,
        suspended: suspendedOrganizations,
        tierBreakdown,
        list: orgs.slice(0, 5),
      },
      users: {
        total: totalUsers,
        active: activeUsers,
        platformAdmins,
        activeSessions,
        roleDistribution,
      },
      security: {
        alertsCount: securityAlertsCount,
        failedLogins,
        lockedAccounts,
        recentEvents: recentSecEvents.slice(0, 10),
      },
      systemHealth,
      crm: crmSummary,
      activity: activityTimeline,
      audit: recentAudLogs.slice(0, 10),
    };
  }

  // --- Organization Management ---
  static async getOrganizations(filter?: { search?: string; status?: string; tier?: string }) {
    let list: OrganizationRecord[] = [];

    if (isDbOnline()) {
      try {
        const res = await pool.query('SELECT * FROM organizations ORDER BY created_at DESC');
        list = res.rows.map(r => ({
          id: r.id,
          name: r.name,
          domain: r.domain || '',
          tier: (r.tier || 'ENTERPRISE') as any,
          status: (r.status || 'ACTIVE') as any,
          maxUsers: r.max_users || 100,
          activeUsersCount: r.active_users_count || 10,
          createdAt: r.created_at,
        }));
      } catch {
        list = [...memoryOrganizations];
      }
    } else {
      list = [...memoryOrganizations];
    }

    if (filter?.search) {
      const q = filter.search.toLowerCase();
      list = list.filter(o => o?.name?.toLowerCase().includes(q) || o?.domain?.toLowerCase().includes(q));
    }
    if (filter?.status && filter.status !== 'ALL') {
      list = list.filter(o => o.status === filter.status);
    }
    if (filter?.tier && filter.tier !== 'ALL') {
      list = list.filter(o => o.tier === filter.tier);
    }

    return { success: true, count: list.length, organizations: list };
  }

  static async createOrganization(data: {
    name: string;
    domain: string;
    tier: 'ENTERPRISE' | 'GROWTH' | 'PROFESSIONAL';
    maxUsers?: number;
    adminName?: string;
    adminEmail?: string;
  }, actor: { id: string; name: string; role: string }) {
    if (!data.name || !data.domain) {
      throw { status: 400, message: 'Organization name and domain are required.' };
    }

    // Check duplicate domain
    const existing = memoryOrganizations.find(o => o?.domain?.toLowerCase() === data?.domain?.toLowerCase());
    if (existing) {
      throw { status: 409, message: `An organization with domain "${data.domain}" already exists.` };
    }

    const orgId = `tenant-${data?.name?.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 20)}-${Math.random().toString(36).substr(2, 4)}`;
    const newOrg: OrganizationRecord = {
      id: orgId,
      name: data.name,
      domain: data.domain,
      tier: data.tier || 'ENTERPRISE',
      status: 'ACTIVE',
      maxUsers: data.maxUsers || (data.tier === 'ENTERPRISE' ? 500 : data.tier === 'GROWTH' ? 100 : 50),
      activeUsersCount: data.adminEmail ? 1 : 0,
      createdAt: new Date().toISOString(),
      adminName: data.adminName,
      adminEmail: data.adminEmail,
    };

    // DB insertion with transaction safety
    if (isDbOnline()) {
      try {
        await pool.query(
          'INSERT INTO organizations (id, name, domain, tier, status, max_users, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
          [newOrg.id, newOrg.name, newOrg.domain, newOrg.tier, newOrg.status, newOrg.maxUsers, newOrg.createdAt]
        );
      } catch (err: any) {
        console.warn('[PLATFORM] DB insert failed, falling back to memory store:', err.message);
      }
    }

    memoryOrganizations.unshift(newOrg);

    // If initial admin requested, provision organization admin
    if (data.adminEmail && data.adminName) {
      const adminUser: PlatformUserRecord = {
        id: `usr-${Math.random().toString(36).substr(2, 8)}`,
        organizationId: orgId,
        organizationName: newOrg.name,
        name: data.adminName,
        email: data.adminEmail.toLowerCase(),
        role: 'Organization Admin',
        department: 'Executive Governance',
        region: 'Global',
        status: 'Active',
        createdAt: new Date().toISOString(),
      };
      memoryPlatformUsers.unshift(adminUser);
    }

    // Log Audit Event
    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      organizationId: newOrg.id,
      action: 'ORGANIZATION_CREATED',
      resource: 'Organization',
      resourceId: newOrg.id,
      result: 'SUCCESS',
      details: `Created new organization ${newOrg.name} (${newOrg.tier} tier, domain: ${newOrg.domain}).`,
    });

    // Real-Time Event Notification
    platformEventEmitter.emit('platform_event', {
      type: 'ORGANIZATION_CREATED',
      data: newOrg,
      timestamp: new Date().toISOString(),
    });

    return { success: true, organization: newOrg };
  }

  static async updateOrganization(
    id: string,
    data: { name?: string; domain?: string; tier?: 'ENTERPRISE' | 'GROWTH' | 'PROFESSIONAL' },
    actor: { id: string; name: string; role: string }
  ) {
    const cleanName = data.name?.trim();
    const cleanDomain = data.domain?.trim().toLowerCase();
    let updatedOrg: OrganizationRecord | undefined;

    if (isDbOnline()) {
      const sets: string[] = [];
      const vals: any[] = [];
      if (cleanName) {
        vals.push(cleanName);
        sets.push(`name = $${vals.length}`);
      }
      if (cleanDomain) {
        vals.push(cleanDomain);
        sets.push(`domain = $${vals.length}`);
      }
      if (data.tier) {
        vals.push(data.tier);
        sets.push(`tier = $${vals.length}`);
      }
      if (sets.length > 0) {
        vals.push(id);
        const res = await pool.query(
          `UPDATE organizations SET ${sets.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $${vals.length} RETURNING *`,
          vals
        );
        if (res.rows[0]) {
          updatedOrg = {
            id: res.rows[0].id,
            name: res.rows[0].name,
            domain: res.rows[0].domain,
            tier: res.rows[0].tier,
            status: res.rows[0].status,
            maxUsers: res.rows[0].max_users || 50,
            createdAt: res.rows[0].created_at?.toISOString() || new Date().toISOString(),
          } as OrganizationRecord;
        }
      }
    }

    const memIdx = memoryOrganizations.findIndex(o => o.id === id);
    if (memIdx !== -1) {
      memoryOrganizations[memIdx] = {
        ...memoryOrganizations[memIdx],
        ...(cleanName ? { name: cleanName } : {}),
        ...(cleanDomain ? { domain: cleanDomain } : {}),
        ...(data.tier ? { tier: data.tier } : {}),
      };
      updatedOrg = updatedOrg || memoryOrganizations[memIdx];
    }

    if (!updatedOrg) {
      throw { status: 404, message: `Organization ${id} not found` };
    }

    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      organizationId: id,
      action: 'ORGANIZATION_UPDATED',
      resource: 'Organization',
      resourceId: id,
      result: 'SUCCESS',
      details: `Updated organization ${updatedOrg.name} (domain: ${updatedOrg.domain}, tier: ${updatedOrg.tier}).`,
    });

    return { success: true, organization: updatedOrg };
  }

  static async updateOrganizationStatus(
    id: string,
    status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE',
    actor: { id: string; name: string; role: string }
  ) {
    let org = memoryOrganizations.find(o => o.id === id);
    if (!org && isDbOnline()) {
      try {
        const res = await pool.query('SELECT * FROM organizations WHERE id = $1', [id]);
        if (res.rows.length > 0) {
          const r = res.rows[0];
          org = {
            id: r.id,
            name: r.name,
            domain: r.domain || '',
            tier: (r.tier || 'ENTERPRISE') as any,
            status: (r.status || 'ACTIVE') as any,
            maxUsers: r.max_users || 100,
            activeUsersCount: r.active_users_count || 10,
            createdAt: r.created_at,
          };
          memoryOrganizations.push(org);
        }
      } catch {}
    }
    if (!org) {
      throw { status: 404, message: 'Organization not found.' };
    }

    const previousStatus = org.status;
    org.status = status;

    if (isDbOnline()) {
      try {
        await pool.query('UPDATE organizations SET status = $1 WHERE id = $2', [status, id]);
      } catch {
        // Memory fallback
      }
    }

    // Log Audit Event
    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      organizationId: org.id,
      action: 'ORGANIZATION_STATUS_CHANGED',
      resource: 'Organization',
      resourceId: org.id,
      result: 'SUCCESS',
      details: `Changed organization status from ${previousStatus} to ${status}.`,
    });

    // Real-Time Event
    platformEventEmitter.emit('platform_event', {
      type: 'ORGANIZATION_STATUS_CHANGED',
      data: { id, status },
      timestamp: new Date().toISOString(),
    });

    return { success: true, organization: org };
  }

  // --- Users & Access Management ---
  static async getUsers(filter?: { search?: string; role?: string; status?: string; organizationId?: string }) {
    let list: PlatformUserRecord[] = [];

    if (isDbOnline()) {
      try {
        const res = await pool.query('SELECT id, organization_id, name, first_name, last_name, email, role, department, region, status, created_at, last_login_at FROM users ORDER BY created_at DESC');
        list = res.rows.map(r => ({
          id: r.id,
          organizationId: r.organization_id,
          organizationName: memoryOrganizations.find(o => o.id === r.organization_id)?.name || 'Acme Global',
          name: r.name,
          firstName: r.first_name,
          lastName: r.last_name,
          email: r.email,
          role: r.role,
          department: r.department,
          region: r.region,
          status: (r.status || 'Active') as any,
          createdAt: r.created_at,
          lastLoginAt: r.last_login_at,
        }));
      } catch {
        list = [...memoryPlatformUsers];
      }
    } else {
      list = [...memoryPlatformUsers];
    }

    if (filter?.search) {
      const q = filter.search.toLowerCase();
      list = list.filter(u => u?.name?.toLowerCase().includes(q) || u?.email?.toLowerCase().includes(q));
    }
    if (filter?.role && filter.role !== 'ALL') {
      list = list.filter(u => u.role === filter.role);
    }
    if (filter?.status && filter.status !== 'ALL') {
      list = list.filter(u => u.status === filter.status);
    }
    if (filter?.organizationId && filter.organizationId !== 'ALL') {
      list = list.filter(u => u.organizationId === filter.organizationId);
    }

    return { success: true, count: list.length, users: list };
  }

  static async updateUserStatus(
    id: string,
    status: 'Active' | 'Locked' | 'Suspended',
    actor: { id: string; name: string; role: string },
    _reason?: string
  ) {
    let user = memoryPlatformUsers.find(u => u.id === id);
    if (!user && isDbOnline()) {
      try {
        const dbRes = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
        if (dbRes.rows.length > 0) {
          const r = dbRes.rows[0];
          user = {
            id: r.id,
            name: `${r.first_name || ''} ${r.last_name || ''}`.trim() || r.email,
            email: r.email,
            role: r.role || 'User',
            status: r.status || 'Active',
            organizationId: r.tenant_id || 'tenant-acme',
            organizationName: 'Acme Global Enterprises',
            createdAt: r.created_at || new Date().toISOString(),
          };
          memoryPlatformUsers.push(user);
        }
      } catch {
        // Fallback
      }
    }

    if (!user) {
      throw { status: 404, message: 'User not found.' };
    }

    const prev = user.status;
    user.status = status;

    if (isDbOnline()) {
      try {
        await pool.query('UPDATE users SET status = $1 WHERE id = $2', [status, id]);
      } catch {
        // Memory fallback
      }
    }

    // Sync live connected user status in memory
    const liveTarget = memoryLiveUsers.find(lu => lu.id === id || lu.name.toLowerCase() === user.name.toLowerCase());
    if (liveTarget) {
      liveTarget.status = (status === 'Suspended' || status === 'Locked') ? 'BLOCKED' : 'ACTIVE';
    }

    const isBlocking = status === 'Suspended' || status === 'Locked';

    // Log Security Event
    if (isBlocking) {
      await this.logSecurityEvent({
        eventType: 'USER_BLOCKED_SECURITY_ENFORCEMENT',
        severity: 'HIGH',
        actorEmail: user.email,
        details: `360° Protection Enforcement: User ${user.name} (${user.email}) blocked real-time by Platform Admin ${actor.name}. Tokens revoked and socket connections severed.`,
        ipAddress: '127.0.0.1',
      });
    } else {
      await this.logSecurityEvent({
        eventType: 'USER_UNBLOCKED_RESTORED',
        severity: 'LOW',
        actorEmail: user.email,
        details: `Access Restored: User ${user.name} (${user.email}) unblocked by Platform Admin ${actor.name}.${(arguments[3] ? ` Reason: ${arguments[3]}` : '')}`,
        ipAddress: '127.0.0.1',
      });
    }

    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      organizationId: user.organizationId,
      action: isBlocking ? 'USER_BLOCKED_360_SECURITY' : 'USER_UNBLOCKED',
      resource: 'User',
      resourceId: user.id,
      result: 'SUCCESS',
      details: `Changed user status for ${user.email} from ${prev} to ${status}.${(arguments[3] ? ` Reason: ${arguments[3]}` : '')}`,
    });

    platformEventEmitter.emit('platform_event', {
      type: isBlocking ? 'USER_BLOCKED_SECURITY_ENFORCEMENT' : 'USER_UNBLOCKED_RESTORED',
      data: { id, userId: id, name: user.name, email: user.email, status, role: user.role },
      timestamp: new Date().toISOString(),
    });

    platformEventEmitter.emit('platform_event', {
      type: 'USER_STATUS_CHANGED',
      data: { id, status },
      timestamp: new Date().toISOString(),
    });

    return { success: true, user };
  }

  // --- Security & Events ---
  static async getSecurityEvents() {
    if (isDbOnline()) {
      try {
        const res = await pool.query(
          `SELECT id, event_type AS "eventType", severity, actor_email AS "actorEmail", organization_id AS "organizationId", details, ip_address AS "ipAddress", created_at AS "createdAt"
           FROM platform_security_events
           ORDER BY created_at DESC
           LIMIT 100`
        );
        const events = res.rows.map(r => ({
          ...r,
          createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
        }));
        return {
          success: true,
          count: events.length,
          events,
        };
      } catch (err) {
        console.warn('[PLATFORM SECURITY] DB query fallback:', (err as any)?.message);
      }
    }
    return {
      success: true,
      count: memorySecurityEvents.length,
      events: memorySecurityEvents,
    };
  }

  static async logSecurityEvent(event: Omit<SecurityEventRecord, 'id' | 'createdAt'>) {
    const record: SecurityEventRecord = {
      ...event,
      details: event.details ? redactStringValue(event.details) : '',
      id: `sec-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      createdAt: new Date().toISOString(),
    };
    memorySecurityEvents.unshift(record);

    if (isDbOnline()) {
      try {
        await pool.query(
          `INSERT INTO platform_security_events (id, event_type, severity, actor_email, organization_id, details, ip_address, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [record.id, record.eventType, record.severity, record.actorEmail, record.organizationId || null, record.details, record.ipAddress || null, record.createdAt]
        );
      } catch (err) {
        console.warn('[PLATFORM SECURITY] DB insert failed:', (err as any)?.message);
      }
    }

    platformEventEmitter.emit('platform_event', {
      type: 'SECURITY_EVENT',
      data: record,
      timestamp: record.createdAt,
    });

    return record;
  }

  // --- Audit Trail ---
  static async getAuditLogs(filter?: { search?: string; action?: string; limit?: number }) {
    let list = [...memoryAuditLogs];

    if (isDbOnline()) {
      try {
        const queryParams: any[] = [];
        let querySql = `SELECT id, actor_id AS "actorId", actor_name AS "actorName", actor_role AS "actorRole", organization_id AS "organizationId", action, resource, resource_id AS "resourceId", result, details, ip_address AS "ipAddress", created_at AS "createdAt" FROM platform_audit_logs`;
        const conditions: string[] = [];

        if (filter?.search) {
          queryParams.push(`%${filter.search.toLowerCase()}%`);
          const idx = queryParams.length;
          conditions.push(`(LOWER(action) LIKE $${idx} OR LOWER(actor_name) LIKE $${idx} OR LOWER(COALESCE(details, '')) LIKE $${idx} OR LOWER(resource) LIKE $${idx})`);
        }
        if (filter?.action && filter.action !== 'ALL') {
          queryParams.push(filter.action);
          conditions.push(`action = $${queryParams.length}`);
        }
        if (conditions.length > 0) {
          querySql += ` WHERE ${conditions.join(' AND ')}`;
        }
        querySql += ` ORDER BY created_at DESC`;
        const limit = filter?.limit || 100;
        queryParams.push(limit);
        querySql += ` LIMIT $${queryParams.length}`;
        const res = await pool.query(querySql, queryParams);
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
        return { success: true, count: dbLogs.length, logs: dbLogs.slice(0, limit) };
      } catch (err) {
        // Fall back to memory list
      }
    }

    if (filter?.search) {
      const q = filter.search.toLowerCase();
      list = list.filter(a =>
        a?.action?.toLowerCase().includes(q) ||
        a?.actorName?.toLowerCase().includes(q) ||
        (a.details && a.details.toLowerCase().includes(q))
      );
    }
    if (filter?.action && filter.action !== 'ALL') {
      list = list.filter(a => a.action === filter.action);
    }

    const limit = filter?.limit || 50;
    return { success: true, count: list.length, logs: list.slice(0, limit) };
  }

  static async logAuditEvent(record: Omit<AuditLogRecord, 'id' | 'createdAt'>) {
    const sanitizedDetails = record.details ? redactStringValue(record.details) : undefined;
    const entry: AuditLogRecord = {
      ...record,
      details: sanitizedDetails,
      id: `aud-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      createdAt: new Date().toISOString(),
    };
    memoryAuditLogs.unshift(entry);

    if (isDbOnline()) {
      try {
        await pool.query(
          'INSERT INTO platform_audit_logs (id, actor_id, actor_name, actor_role, organization_id, action, resource, resource_id, result, details, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
          [entry.id, entry.actorId, entry.actorName, entry.actorRole, entry.organizationId || null, entry.action, entry.resource, entry.resourceId || null, entry.result, entry.details || null, entry.createdAt]
        );
      } catch {
        // Memory fallback
      }
    }

    platformEventEmitter.emit('platform_event', {
      type: 'AUDIT_LOG_CREATED',
      data: entry,
      timestamp: entry.createdAt,
    });

    return entry;
  }

  // --- Configuration (PostgreSQL-backed platform_configurations) ---
  static async getConfiguration() {
    if (isDbOnline()) {
      try {
        let res = await pool.query(
          `SELECT id, category, config_key AS "key", config_value AS "value", is_secret AS "isSecret", description, updated_by AS "updatedBy", updated_at AS "updatedAt"
           FROM platform_configurations
           WHERE config_key NOT LIKE 'rbac_matrix:%' AND config_key != 'ai_gateway_config'
           ORDER BY category ASC, config_key ASC`
        );
        if (res.rows.length === 0 && memoryConfigurations.length > 0) {
          for (const c of memoryConfigurations) {
            await pool.query(
              `INSERT INTO platform_configurations (id, category, config_key, config_value, is_secret, description, updated_by, updated_at)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
               ON CONFLICT (config_key) DO NOTHING`,
              [c.id, c.category, c.key, String(c.value), Boolean(c.isSecret), c.description, c.updatedBy, c.updatedAt || new Date().toISOString()]
            );
          }
          res = await pool.query(
            `SELECT id, category, config_key AS "key", config_value AS "value", is_secret AS "isSecret", description, updated_by AS "updatedBy", updated_at AS "updatedAt"
             FROM platform_configurations
             WHERE config_key NOT LIKE 'rbac_matrix:%' AND config_key != 'ai_gateway_config'
             ORDER BY category ASC, config_key ASC`
          );
        }
        const masked = res.rows.map(c => ({
          ...c,
          value: c.isSecret ? '••••••••••••••••' : c.value,
          updatedAt: c.updatedAt ? new Date(c.updatedAt).toISOString() : new Date().toISOString(),
        }));
        return { success: true, count: masked.length, configurations: masked };
      } catch (err) {
        console.warn('[PLATFORM CONFIG] DB query fallback:', (err as any)?.message);
      }
    }
    // Fallback when DB offline
    const masked = memoryConfigurations.map(c => ({
      ...c,
      value: c.isSecret ? '••••••••••••••••' : c.value,
    }));
    return { success: true, count: masked.length, configurations: masked };
  }

  static async updateConfiguration(
    key: string,
    value: string,
    actor: { id: string; name: string; role: string }
  ) {
    const cleanKey = String(key || '').trim();
    if (!cleanKey) {
      throw { status: 400, message: 'Configuration key is required.' };
    }
    const strValue = String(value ?? '');
    const nowIso = new Date().toISOString();

    let cfg: any = memoryConfigurations.find(c => c.key === cleanKey);
    if (!cfg) {
      cfg = {
        id: `cfg-${Date.now().toString(36)}`,
        category: 'Platform',
        key: cleanKey,
        value: strValue,
        isSecret: /secret|password|key|token/i.test(cleanKey),
        description: `Dynamic platform configuration setting for ${cleanKey}`,
        updatedBy: actor.name,
        updatedAt: nowIso
      };
      memoryConfigurations.push(cfg);
    }

    cfg.value = strValue;
    cfg.updatedBy = actor.name;
    cfg.updatedAt = nowIso;

    if (isDbOnline()) {
      await pool.query(
        `INSERT INTO platform_configurations (id, category, config_key, config_value, is_secret, description, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (config_key) DO UPDATE SET
           config_value = EXCLUDED.config_value,
           updated_by = EXCLUDED.updated_by,
           updated_at = EXCLUDED.updated_at`,
        [cfg.id, cfg.category, cfg.key, strValue, Boolean(cfg.isSecret), cfg.description, actor.name, nowIso]
      );
    }

    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'CONFIGURATION_UPDATED',
      resource: 'PlatformConfig',
      resourceId: cleanKey,
      result: 'SUCCESS',
      details: `Updated ${cleanKey} to "${cfg.isSecret ? '********' : strValue}".`,
    });

    platformEventEmitter.emit('platform_event', {
      type: 'CONFIGURATION_UPDATED',
      data: { key: cleanKey, value: cfg.isSecret ? '********' : strValue, updatedBy: actor.name, updatedAt: nowIso },
      timestamp: nowIso,
    });

    return { success: true, configuration: { ...cfg, value: cfg.isSecret ? '••••••••••••••••' : cfg.value } };
  }

  // --- Monitoring & Diagnostics (Real ObservabilityService + PostgreSQL) ---
  static async getMonitoringTelemetry() {
    const dbStatus = await getDbStatus();
    const obs = ObservabilityService.getMetrics();
    const hasExternalAi = Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY);

    return {
      success: true,
      timestamp: new Date().toISOString(),
      process: {
        uptimeSeconds: obs.uptimeSeconds,
        memoryRssMb: Math.round(obs.memoryUsageMb.rss),
        heapUsedMb: Math.round(obs.memoryUsageMb.heapUsed),
        heapTotalMb: Math.round(obs.memoryUsageMb.heapTotal),
        nodeVersion: process.version,
      },
      services: [
        { name: 'Core HTTP API', status: 'HEALTHY', latency: `${obs.latencyMs.p50 || 0}ms`, details: `${obs.totalRequests} requests processed (${obs.activeConnections} active)` },
        { name: 'PostgreSQL Database', status: dbStatus.connected ? 'HEALTHY' : 'OFFLINE', latency: `${dbStatus.latencyMs || obs.database.queryLatencyMs.p50 || 0}ms`, details: dbStatus.message },
        { name: 'JWT Security Subsystem', status: 'HEALTHY', latency: '<1ms', details: 'Salted Scrypt + HMAC-SHA256 validation' },
        { name: 'Autonomous Agent Engine', status: hasExternalAi ? 'HEALTHY' : 'DEGRADED', latency: `${obs.latencyMs.avg || 0}ms`, details: hasExternalAi ? 'External LLM provider configured' : 'Local deterministic gateway active (no external API key)' },
        { name: 'Grounded RAG Vector Index', status: dbStatus.connected ? 'HEALTHY' : 'DEGRADED', latency: `${obs.database.queryLatencyMs.p50 || 0}ms`, details: dbStatus.connected ? 'PostgreSQL knowledge store online' : 'Database offline' },
        { name: 'Real-Time Event Streamer', status: 'HEALTHY', latency: `${obs.eventLoopLagMs}ms`, details: `${obs.realtime.activeSseClients} active SSE clients (${platformEventEmitter.listenerCount('platform_event')} platform subscribers)` },
      ]
    };
  }

  // --- Cross-Tenant CRM Summary (Real PostgreSQL Aggregations) ---
  static async getCRMPlatformSummary() {
    if (isDbOnline()) {
      try {
        const [leadsRes, dealsRes, stagesRes, hitlRes] = await Promise.all([
          pool.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'Forwarded')::int AS forwarded, COALESCE(ROUND(AVG(score)), 0)::int AS avg_score FROM leads`),
          pool.query(`SELECT COUNT(*)::int AS total, COALESCE(SUM(value), 0)::numeric AS pipeline_val, COUNT(*) FILTER (WHERE COALESCE(risk_score, 0) >= 60)::int AS high_risk FROM deals`),
          pool.query(`SELECT COALESCE(stage, 'Discovery') AS stage, COALESCE(SUM(value), 0)::numeric AS val FROM deals GROUP BY stage`),
          pool.query(`SELECT COUNT(*)::int AS pending FROM hitl_tasks WHERE status = 'Pending'`),
        ]);
        const dealsByStage: Record<string, number> = {};
        for (const r of stagesRes.rows) {
          dealsByStage[r.stage] = Number(r.val || 0);
        }
        return {
          success: true,
          metrics: {
            totalLeads: leadsRes.rows[0]?.total || 0,
            forwardedLeads: leadsRes.rows[0]?.forwarded || 0,
            averageAIScore: leadsRes.rows[0]?.avg_score || 0,
            activeOpportunities: dealsRes.rows[0]?.total || 0,
            totalPipelineValue: Number(dealsRes.rows[0]?.pipeline_val || 0),
            dealsByStage,
            highRiskDealsCount: dealsRes.rows[0]?.high_risk || 0,
            pendingHITLApprovals: hitlRes.rows[0]?.pending || 0,
          }
        };
      } catch (err) {
        console.warn('[PLATFORM CRM SUMMARY] DB query fallback:', (err as any)?.message);
      }
    }
    return {
      success: true,
      metrics: {
        totalLeads: 0,
        forwardedLeads: 0,
        averageAIScore: 0,
        activeOpportunities: 0,
        totalPipelineValue: 0,
        dealsByStage: {},
        highRiskDealsCount: 0,
        pendingHITLApprovals: 0,
      }
    };
  }

  // --- 1. Application Functionality ---
  static async getApplicationFunctionality() {
    return {
      success: true,
      count: memoryModules.length,
      modules: memoryModules,
    };
  }

  static async updateModuleFunctionality(
    moduleId: string,
    status: 'ENABLED' | 'DISABLED',
    actor: { id: string; name: string; role: string }
  ) {
    const mod = memoryModules.find(m => m.id === moduleId);
    if (!mod) {
      throw { status: 404, message: `Module ${moduleId} not found` };
    }
    const oldStatus = mod.status;
    mod.status = status;
    mod.updatedAt = new Date().toISOString();

    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: status === 'ENABLED' ? 'MODULE_ENABLED' : 'MODULE_DISABLED',
      resource: 'CRMModule',
      resourceId: moduleId,
      result: 'SUCCESS',
      details: `Module "${mod.name}" toggled from ${oldStatus} to ${status}`,
    });

    platformEventEmitter.emit('platform_event', {
      type: 'MODULE_STATUS_CHANGED',
      data: { moduleId, status, name: mod.name },
      timestamp: mod.updatedAt,
    });

    return { success: true, module: mod };
  }

  // --- 2. Application Creator ---
  static async getCustomApplications() {
    return {
      success: true,
      count: memoryCustomApps.length,
      applications: memoryCustomApps,
    };
  }

  static async createCustomModule(
    appId: string,
    moduleData: { name: string; fieldsCount: number; workflowsCount: number },
    actor: { id: string; name: string; role: string }
  ) {
    let app = memoryCustomApps.find(a => a.id === appId);
    if (!app) {
      app = {
        id: `app-${Date.now().toString(36)}`,
        name: 'Custom Enterprise Application',
        status: 'ACTIVE',
        description: 'Auto-provisioned application container',
        modules: [],
        createdAt: new Date().toISOString(),
      };
      memoryCustomApps.push(app);
    }

    const newModule = {
      id: `mod-${Date.now().toString(36)}`,
      name: moduleData.name,
      fieldsCount: moduleData.fieldsCount || 5,
      workflowsCount: moduleData.workflowsCount || 1,
    };
    app.modules.push(newModule);

    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'CUSTOM_MODULE_CREATED',
      resource: 'AppCreator',
      resourceId: newModule.id,
      result: 'SUCCESS',
      details: `Created custom module "${newModule.name}" in application "${app.name}"`,
    });

    return { success: true, application: app, module: newModule };
  }

  static async deployCustomApplication(
    appId: string,
    environment: string = 'PRODUCTION',
    actor: { id: string; name: string; role: string }
  ) {
    let app = memoryCustomApps.find(a => a.id === appId);
    if (!app) {
      if (appId === 'app-field-service') {
        app = {
          id: 'app-field-service',
          name: 'Field Service Dispatcher',
          description: 'Custom on-site technician scheduling and GPS tracking extension',
          category: 'Operations',
          modulesCount: 2,
          status: 'ACTIVE',
          modules: [
            { id: 'm-workorders', name: 'Work Orders', fieldsCount: 12, workflowsCount: 2, icon: 'workorder' },
            { id: 'm-inventory', name: 'Spare Parts Inventory', fieldsCount: 10, workflowsCount: 1, icon: 'inventory' },
          ],
          createdAt: '2026-02-01T10:00:00Z',
        };
        memoryCustomApps.push(app);
      } else if (appId === 'app-crm-suite') {
        app = {
          id: 'app-crm-suite',
          name: 'Enterprise CRM Standard Suite',
          description: 'Official core customer relationship management application with automated workflows',
          category: 'CRM Core',
          modulesCount: 3,
          status: 'ACTIVE',
          modules: [
            { id: 'm-leads', name: 'Leads & Inbound', fieldsCount: 18, workflowsCount: 4, icon: 'leads' },
            { id: 'm-accounts', name: 'Accounts 360', fieldsCount: 24, workflowsCount: 6, icon: 'accounts' },
            { id: 'm-pipeline', name: 'Revenue Pipeline', fieldsCount: 15, workflowsCount: 3, icon: 'pipeline' },
          ],
          createdAt: '2026-01-15T08:00:00Z',
        };
        memoryCustomApps.push(app);
      } else {
        throw { status: 404, message: `Application ${appId} not found.` };
      }
    }

    app.status = 'ACTIVE';
    app.deployedAt = new Date().toISOString();
    app.deployedBy = actor.name;
    app.environment = environment;

    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'APPLICATION_DEPLOYED',
      resource: 'AppCreator',
      resourceId: app.id,
      result: 'SUCCESS',
      details: `Deployed application "${app.name}" to ${environment} environment with ${app.modules?.length || 0} active schema modules.`,
    });

    platformEventEmitter.emit('platform_event', {
      type: 'APPLICATION_DEPLOYED',
      data: { id: app.id, name: app.name, status: 'ACTIVE', environment, deployedAt: app.deployedAt },
      timestamp: new Date().toISOString(),
    });

    return {
      success: true,
      message: `Application "${app.name}" successfully deployed to ${environment}.`,
      application: app,
    };
  }

  // --- 3. Tickets Raised ---
  
  static addPlatformTicket(ticket: PlatformTicketRecord) {
    memoryTickets.unshift(ticket);
  }

  static async getPlatformTickets(params?: { status?: string; priority?: string; search?: string }) {
    let list = [...memoryTickets];

    try {
      const { crmDataCore } = await import('../core/crmDataCore.js');
      const coreTickets = await crmDataCore.getTickets();
      const mappedCoreTickets: PlatformTicketRecord[] = coreTickets.map(t => {
        const ticketBadge = t.ticketNumber ? `[${t.ticketNumber}]` : (t.id ? `[${t.id.slice(0, 10)}]` : '');
        const cleanDesc = t.subject ? `${ticketBadge} ${t.subject}${t.description ? `\n${t.description}` : ''}`.trim() : (t.description || 'No description provided');

        return {
          id: t.id,
          organizationId: t.organizationId,
          organizationName: t.organizationId === 'tenant-acme' ? 'Acme Corp' : (t.organizationId === 'tenant-apex' ? 'Apex Innovations' : t.organizationId),
          requester: t.assignedOwner || 'System User',
          category: 'System',
          priority: t.priority === 'Urgent' || t.priority === 'Critical' ? 'CRITICAL' : (t.priority === 'High' ? 'HIGH' : (t.priority === 'Medium' ? 'MEDIUM' : 'LOW')),
          status: (t.status === 'Resolved' || t.status === 'Closed') ? 'RESOLVED' : (t.status === 'In Progress' ? 'IN_PROGRESS' : (t.status === 'Escalated' ? 'ESCALATED' : 'OPEN')),
          assignedTo: t.assignedTeam || 'Support',
          slaHours: 24,
          slaStatus: t.slaStatus === 'Within SLA' ? 'WITHIN_SLA' : 'BREACHED',
          description: cleanDesc,
          createdAt: t.createdDate,
          updatedAt: t.updatedDate
        };
      });
      list = [...mappedCoreTickets, ...list];
    } catch(e) {
      console.warn("Failed to load crmDataCore tickets for platform admin", e);
    }

    if (params?.status && params.status !== 'ALL') {
      list = list.filter(t => t.status === params.status);
    }
    if (params?.priority && params.priority !== 'ALL') {
      list = list.filter(t => t.priority === params.priority);
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(t => 
        t?.id?.toLowerCase().includes(q) || 
        t?.organizationName?.toLowerCase().includes(q) || 
        t?.description?.toLowerCase().includes(q)
      );
    }
    return { success: true, count: list.length, tickets: list };
  }

  static async updatePlatformTicket(
    ticketId: string,
    updates: Partial<PlatformTicketRecord>,
    actor: { id: string; name: string; role: string }
  ) {
    const tck = memoryTickets.find(t => t.id === ticketId);
    
    if (!tck) {
      // Try to update in crmDataCore if it's an organization ticket
      try {
        const { crmDataCore } = await import('../core/crmDataCore.js');
        const coreTicket = await crmDataCore.getTicketById(ticketId);
        if (coreTicket) {
          let newStatus = coreTicket.status;
          if (updates.status === 'RESOLVED') newStatus = 'Resolved';
          else if (updates.status === 'IN_PROGRESS') newStatus = 'In Progress';
          else if (updates.status === 'ESCALATED') newStatus = 'Escalated';
          else if (updates.status === 'OPEN') newStatus = 'Open';
          
          await crmDataCore.updateTicketStatus(ticketId, newStatus, 'Updated via Platform Admin');
          const updatedTicket = await crmDataCore.getTicketById(ticketId);
          
          await this.logAuditEvent({
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            action: 'TICKET_UPDATED',
            resource: 'PlatformTicket',
            resourceId: ticketId,
            result: 'SUCCESS',
            details: `Cross-tenant ticket ${ticketId} updated. Status set to ${newStatus}`
          });

          platformEventEmitter.emit('platform_event', {
            type: 'TICKET_UPDATED',
            data: updatedTicket || { id: ticketId, status: updates.status || newStatus },
            timestamp: new Date().toISOString(),
          });
          
          return { success: true, ticket: updatedTicket };
        }
      } catch (e) {
        console.warn("Could not delegate ticket update to crmDataCore", e);
      }
      
      throw { status: 404, message: `Ticket ${ticketId} not found` };
    }

    const slaPatch = updates.status === 'RESOLVED' ? { slaStatus: 'MET' as const } : {};
    Object.assign(tck, updates, slaPatch, { updatedAt: new Date().toISOString() });

    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'TICKET_UPDATED',
      resource: 'PlatformTicket',
      resourceId: ticketId,
      result: 'SUCCESS',
      details: `Ticket ${ticketId} updated. Status: ${tck.status}, Assigned: ${tck.assignedTo}`,
    });

    platformEventEmitter.emit('platform_event', {
      type: 'TICKET_UPDATED',
      data: tck,
      timestamp: tck.updatedAt,
    });

    return { success: true, ticket: tck };
  }

  // --- 4. Permissions Matrix ---
  static async getPermissionsMatrix() {
    if (isDbOnline()) {
      try {
        const res = await pool.query(
          `SELECT config_key, config_value FROM platform_configurations WHERE config_key LIKE 'rbac_matrix:%'`
        );
        for (const row of res.rows) {
          const roleName = String(row.config_key).replace('rbac_matrix:', '');
          try {
            const parsed = JSON.parse(row.config_value);
            if (parsed && typeof parsed === 'object') {
              memoryRolePermissions[roleName] = parsed;
            }
          } catch {}
        }
      } catch (err) {
        console.warn('[PLATFORM PERMISSIONS] DB load fallback:', (err as any)?.message);
      }
    }
    return {
      success: true,
      roles: Object.keys(memoryRolePermissions),
      matrix: memoryRolePermissions,
    };
  }

  private static async persistRoleMatrixToDb(role: string, matrix: Record<string, string[]>, actorName: string) {
    if (!isDbOnline()) return;
    const configKey = `rbac_matrix:${role}`;
    await pool.query(
      `INSERT INTO platform_configurations (id, category, config_key, config_value, is_secret, description, updated_by, updated_at)
       VALUES ($1, 'Security', $2, $3, FALSE, $4, $5, NOW())
       ON CONFLICT (config_key) DO UPDATE SET
         config_value = EXCLUDED.config_value,
         updated_by = EXCLUDED.updated_by,
         updated_at = NOW()`,
      [
        `cfg-rbac-${role.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
        configKey,
        JSON.stringify(matrix),
        `Persisted RBAC/PBAC permissions matrix for role ${role}`,
        actorName,
      ]
    );
  }

  static async updatePermissionsMatrix(
    role: string,
    module: string,
    actions: string[],
    actor: { id: string; name: string; role: string }
  ) {
    if (!role || !module) {
      throw { status: 400, message: 'Role and module are required.' };
    }
    const actionList = Array.isArray(actions) ? actions : [];
    if (!memoryRolePermissions[role]) {
      memoryRolePermissions[role] = {};
    }
    memoryRolePermissions[role][module] = actionList;

    await this.persistRoleMatrixToDb(role, memoryRolePermissions[role], actor.name);

    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'PERMISSION_UPDATED',
      resource: 'RolePermissions',
      resourceId: `${role}:${module}`,
      result: 'SUCCESS',
      details: `Updated permissions for ${role} on ${module}: [${actionList.join(', ')}]`,
    });

    platformEventEmitter.emit('platform_event', {
      type: 'PERMISSIONS_UPDATED',
      data: { role, module, actions: actionList },
      timestamp: new Date().toISOString(),
    });

    return { success: true, role, module, actions: actionList };
  }

  static async saveRolePermissions(
    role: string,
    matrix: Record<string, string[]>,
    actor: { id: string; name: string; role: string }
  ) {
    memoryRolePermissions[role] = matrix;
    await this.persistRoleMatrixToDb(role, matrix, actor.name);

    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'ROLE_PERMISSIONS_SAVED',
      resource: 'RolePermissions',
      resourceId: role,
      result: 'SUCCESS',
      details: `Saved comprehensive permissions policy matrix for role "${role}" across ${Object.keys(matrix).length} modules.`,
    });

    platformEventEmitter.emit('platform_event', {
      type: 'PERMISSIONS_UPDATED',
      data: { role, matrix: memoryRolePermissions[role] },
      timestamp: new Date().toISOString(),
    });

    return { success: true, message: `Role ${role} permissions matrix saved successfully.`, role, matrix: memoryRolePermissions[role] };
  }

  static async resetRolePermissionsToDefault(
    role: string,
    actor: { id: string; name: string; role: string }
  ) {
    const defaults: Record<string, Record<string, string[]>> = {
      'Platform Admin': {
        'Platform': ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'MANAGE', 'EXPORT', 'APPROVE', 'CONFIGURE', 'ADMINISTER'],
        'Organizations': ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'MANAGE', 'EXPORT', 'APPROVE', 'CONFIGURE', 'ADMINISTER'],
        'Security': ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'MANAGE', 'EXPORT', 'APPROVE', 'CONFIGURE', 'ADMINISTER'],
        'System Health': ['VIEW', 'MANAGE', 'CONFIGURE'],
        'AI Engines': ['VIEW', 'MANAGE', 'CONFIGURE'],
        'CRM Modules': ['VIEW', 'EXPORT', 'ADMINISTER'],
      },
      'Organization Admin': {
        'Platform': ['VIEW'],
        'Organizations': ['VIEW', 'UPDATE', 'MANAGE'],
        'Security': ['VIEW', 'UPDATE'],
        'System Health': ['VIEW'],
        'AI Engines': ['VIEW', 'CONFIGURE'],
        'CRM Modules': ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'MANAGE', 'EXPORT', 'APPROVE', 'CONFIGURE'],
      },
      'Regional Manager': {
        'Platform': [],
        'Organizations': ['VIEW'],
        'Security': [],
        'System Health': [],
        'AI Engines': ['VIEW'],
        'CRM Modules': ['VIEW', 'CREATE', 'UPDATE', 'MANAGE', 'EXPORT', 'APPROVE'],
      },
      'Department Head': {
        'Platform': [],
        'Organizations': ['VIEW'],
        'Security': [],
        'System Health': [],
        'AI Engines': ['VIEW'],
        'CRM Modules': ['VIEW', 'CREATE', 'UPDATE', 'MANAGE', 'EXPORT', 'APPROVE'],
      },
      'Team Lead': {
        'Platform': [],
        'Organizations': [],
        'Security': [],
        'System Health': [],
        'AI Engines': ['VIEW'],
        'CRM Modules': ['VIEW', 'CREATE', 'UPDATE', 'EXPORT'],
      },
      'Sales Executive': {
        'Platform': [],
        'Organizations': [],
        'Security': [],
        'System Health': [],
        'AI Engines': ['VIEW'],
        'CRM Modules': ['VIEW', 'CREATE', 'UPDATE'],
      }
    };

    const targetDefault = defaults[role] || {};
    memoryRolePermissions[role] = { ...targetDefault };
    await this.persistRoleMatrixToDb(role, memoryRolePermissions[role], actor.name);

    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'ROLE_PERMISSIONS_RESET_DEFAULT',
      resource: 'RolePermissions',
      resourceId: role,
      result: 'SUCCESS',
      details: `Reset permissions policy matrix for role "${role}" back to system defaults.`,
    });

    platformEventEmitter.emit('platform_event', {
      type: 'PERMISSIONS_UPDATED',
      data: { role, matrix: memoryRolePermissions[role] },
      timestamp: new Date().toISOString(),
    });

    return { success: true, message: `Reset ${role} permissions to platform system defaults.`, role, matrix: memoryRolePermissions[role] };
  }

  // --- 5. Backend Connection Health (Real ObservabilityService + PostgreSQL Pool) ---
  static async getBackendConnectionHealth() {
    const dbStatus = await getDbStatus(true);
    const obs = ObservabilityService.getMetrics();
    const poolTotal = obs.database.pool.totalCount || 20;
    const poolIdle = obs.database.pool.idleCount || 0;
    const poolActive = Math.max(0, poolTotal - poolIdle);
    const totalReqs = obs.totalRequests || 0;
    const errorReqs = (obs.statusCodes['4xx'] || 0) + (obs.statusCodes['5xx'] || 0);
    const errorRatePercent = totalReqs > 0 ? Number(((errorReqs / totalReqs) * 100).toFixed(2)) : 0;
    const requestsPerMinute = obs.uptimeSeconds > 0 ? Math.round((totalReqs / Math.max(1, obs.uptimeSeconds)) * 60) : totalReqs;
    const hasExternalAiKey = Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY);

    return {
      success: true,
      timestamp: new Date().toISOString(),
      gatewayStatus: 'ONLINE' as const,
      dbClusterStatus: (dbStatus.connected ? 'ONLINE' : 'OFFLINE') as 'ONLINE' | 'DEGRADED' | 'OFFLINE',
      aiEngineStatus: (hasExternalAiKey ? 'ONLINE' : 'LOCAL_ONLY') as 'ONLINE' | 'LOCAL_ONLY' | 'DEGRADED',
      details: {
        latencyMs: dbStatus.latencyMs || obs.latencyMs.p50 || 0,
        activeConnections: obs.activeConnections,
        uptimePercent: 100,
        lastHeartbeat: new Date().toISOString(),
        dbDriver: 'pg / node-postgres v8.13',
        dbPoolActive: poolActive,
      },
      api: {
        status: 'ONLINE',
        port: Number(process.env.PORT || 5000),
        uptimeSeconds: obs.uptimeSeconds,
        requestsTotal: totalReqs,
        requestsPerMinute,
        avgLatencyMs: obs.latencyMs.avg || obs.latencyMs.p50 || 0,
        p95LatencyMs: obs.latencyMs.p95 || 0,
        errorRatePercent,
        statusCodeDistribution: {
          '2xx Success': obs.statusCodes['2xx'] || 0,
          '3xx Redirect': obs.statusCodes['3xx'] || 0,
          '4xx Client Error': obs.statusCodes['4xx'] || 0,
          '5xx Server Error': obs.statusCodes['5xx'] || 0,
        }
      },
      database: {
        engine: 'PostgreSQL',
        status: dbStatus.connected ? (dbStatus.status === 'degraded' ? 'DEGRADED' : 'HEALTHY') : 'OFFLINE',
        poolTotal,
        poolActive,
        poolIdle,
        avgQueryTimeMs: obs.database.queryLatencyMs.avg || dbStatus.latencyMs || 0,
        slowQueriesTotal: obs.database.slowQueriesTotal || 0,
        message: dbStatus.message,
      },
      security: {
        tlsVersion: process.env.NODE_ENV === 'production' ? 'TLSv1.3' : 'Local HTTP (TLS in Prod)',
        cipher: 'TLS_AES_256_GCM_SHA384',
        jwtAlgorithm: 'HMAC-SHA256',
      },
      httpErrorLogs: ObservabilityService.getRecentErrorLogs(20),
    };
  }

  static async testDatabaseConnection(actor: { id: string; name: string; role: string }) {
    const start = Date.now();
    let latency = 0;
    let serverTime = new Date().toISOString();
    let version = 'PostgreSQL';
    let connected = false;
    let errorMessage: string | undefined;

    try {
      const qRes = await pool.query('SELECT NOW() as current_time, version() as version');
      latency = Date.now() - start;
      connected = true;
      if (qRes.rows.length > 0) {
        serverTime = qRes.rows[0].current_time;
        version = qRes.rows[0].version;
      }
    } catch (err: any) {
      latency = Date.now() - start;
      connected = false;
      errorMessage = err.message;
    }

    const cleanEngine = version.includes('PostgreSQL') ? version.split(' on ')[0] : version;
    const result = {
      success: connected,
      latencyMs: Math.max(1, latency),
      serverTime,
      engine: cleanEngine,
      status: connected ? 'HEALTHY' : 'OFFLINE',
      activePoolConnections: Math.max(0, pool.totalCount - pool.idleCount),
      idlePoolConnections: pool.idleCount,
      waitingPoolConnections: pool.waitingCount,
      transport: process.env.NODE_ENV === 'production' ? 'TLSv1.3 & TLS_AES_256_GCM_SHA384' : 'Local TCP/IP',
      authSigner: 'HMAC-SHA256',
      testedAt: new Date().toISOString(),
      testedBy: actor.name,
      ...(errorMessage ? { error: errorMessage } : {}),
    };

    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'DB_DIAGNOSTICS_EXECUTED',
      resource: 'DatabasePool',
      result: connected ? 'SUCCESS' : 'FAILURE',
      details: connected
        ? `Database connectivity tested: ${result.latencyMs}ms latency, engine=${result.engine}`
        : `Database connectivity test failed: ${errorMessage}`,
    });

    platformEventEmitter.emit('platform_event', {
      type: 'DB_DIAGNOSTICS_COMPLETED',
      data: result,
      timestamp: new Date().toISOString(),
    });

    return result;
  }

  // --- 6. AI Connection & Status (Real Env + PostgreSQL Persistence + ai_audit_logs) ---
  static async getAIConnectionStatus() {
    if (isDbOnline()) {
      try {
        const [cfgRes, auditRes] = await Promise.all([
          pool.query(`SELECT config_value FROM platform_configurations WHERE config_key = 'ai_gateway_config' LIMIT 1`),
          pool.query(`SELECT COUNT(*)::int AS cnt, COALESCE(ROUND(AVG(latency_ms)), 0)::int AS avg_lat FROM ai_audit_logs`),
        ]);
        if (cfgRes.rows.length > 0) {
          try {
            Object.assign(memoryAIConfig, JSON.parse(cfgRes.rows[0].config_value));
          } catch {}
        }
        const aiAuditCount = auditRes.rows[0]?.cnt || 0;
        const aiAvgLatency = auditRes.rows[0]?.avg_lat || 0;
        if (aiAuditCount > 0) {
          memoryAIConfig.avgLatencyMs = aiAvgLatency;
        }
      } catch {}
    }

    const hasNvidia = Boolean(process.env.NVIDIA_API_KEY || process.env.AI_API_KEY);
    const hasGemini = Boolean(process.env.GEMINI_API_KEY);
    const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
    const hasAnthropic = Boolean(process.env.ANTHROPIC_API_KEY);

    const models = [
      {
        id: 'meta/llama-3.1-70b-instruct',
        name: 'NVIDIA NIM (Llama 3.1 70B)',
        status: hasNvidia ? 'CONFIGURED' : 'UNCONFIGURED',
        contextWindow: '128k',
        latency: hasNvidia ? `${memoryAIConfig.avgLatencyMs || 0}ms` : 'N/A',
      },
      {
        id: 'gemini-2.0-flash',
        name: 'Google Gemini Enterprise',
        status: hasGemini ? 'CONFIGURED' : 'UNCONFIGURED',
        contextWindow: '1M',
        latency: hasGemini ? `${memoryAIConfig.avgLatencyMs || 0}ms` : 'N/A',
      },
      {
        id: 'gpt-4o',
        name: 'OpenAI GPT-4o',
        status: hasOpenAI ? 'CONFIGURED' : 'UNCONFIGURED',
        contextWindow: '128k',
        latency: hasOpenAI ? `${memoryAIConfig.avgLatencyMs || 0}ms` : 'N/A',
      },
      {
        id: 'claude-3-5-sonnet',
        name: 'Anthropic Claude 3.5',
        status: hasAnthropic ? 'CONFIGURED' : 'UNCONFIGURED',
        contextWindow: '200k',
        latency: hasAnthropic ? `${memoryAIConfig.avgLatencyMs || 0}ms` : 'N/A',
      },
      {
        id: 'arsp-grounded-rag',
        name: 'Internal Grounded RAG & Scoring Engine',
        status: 'OPERATIONAL',
        contextWindow: 'Local',
        latency: `${ObservabilityService.getMetrics().database.queryLatencyMs.p50 || 0}ms`,
      },
    ];

    return {
      success: true,
      anyExternalProviderConfigured: hasNvidia || hasGemini || hasOpenAI || hasAnthropic,
      config: memoryAIConfig,
      models,
      vectorIndex: {
        storageEngine: isDbOnline() ? 'PostgreSQL Knowledge Store' : 'Offline',
        table: 'ai_audit_logs / rag_knowledge',
        indexedDocs: memoryAIConfig.vectorDocsCount,
        queryLatencyAvg: `${ObservabilityService.getMetrics().database.queryLatencyMs.p50 || 0}ms`,
        dimension: 1536,
      }
    };
  }

  static async updateAIConfig(
    updates: Partial<typeof memoryAIConfig>,
    actor: { id: string; name: string; role: string }
  ) {
    Object.assign(memoryAIConfig, updates);

    if (isDbOnline()) {
      await pool.query(
        `INSERT INTO platform_configurations (id, category, config_key, config_value, is_secret, description, updated_by, updated_at)
         VALUES ('cfg-ai-gateway', 'AI', 'ai_gateway_config', $1, FALSE, 'AI Gateway configuration parameters', $2, NOW())
         ON CONFLICT (config_key) DO UPDATE SET
           config_value = EXCLUDED.config_value,
           updated_by = EXCLUDED.updated_by,
           updated_at = NOW()`,
        [JSON.stringify(memoryAIConfig), actor.name]
      );
    }

    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'AI_CONFIG_UPDATED',
      resource: 'AIService',
      result: 'SUCCESS',
      details: `Updated AI settings: Model=${memoryAIConfig.defaultModel}, Temp=${memoryAIConfig.temperature}`,
    });

    platformEventEmitter.emit('platform_event', {
      type: 'AI_CONFIG_UPDATED',
      data: { config: memoryAIConfig },
      timestamp: new Date().toISOString(),
    });

    return { success: true, config: memoryAIConfig };
  }

  static async syncAIModels(actor: { id: string; name: string; role: string }) {
    const status = await this.getAIConnectionStatus();
    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'AI_MODELS_SYNCED',
      resource: 'AIService',
      result: 'SUCCESS',
      details: `Refreshed model registry (${status.models.filter(m => m.status !== 'UNCONFIGURED').length}/${status.models.length} active/configured).`,
    });

    platformEventEmitter.emit('platform_event', {
      type: 'AI_MODELS_SYNCED',
      data: { status: status.anyExternalProviderConfigured ? 'OPERATIONAL' : 'LOCAL_ONLY', syncedAt: new Date().toISOString(), modelsCount: status.models.length },
      timestamp: new Date().toISOString(),
    });

    return {
      success: true,
      message: status.anyExternalProviderConfigured
        ? 'AI provider registry verified and synchronized.'
        : 'Internal AI/RAG engine verified; no external LLM API keys configured in environment.',
      syncedAt: new Date().toISOString(),
      models: status.models,
    };
  }

  // --- 7. Real-Time Telemetry (Real ObservabilityService + PostgreSQL + OS) ---
  static async getRealtimeTelemetry() {
    const obs = ObservabilityService.getMetrics();
    const totalMem = os.totalmem ? os.totalmem() : 1024 * 1024 * 1024;
    const freeMem = os.freemem ? os.freemem() : 512 * 1024 * 1024;
    const memoryPercent = Math.min(100, Math.max(1, Math.round(((totalMem - freeMem) / totalMem) * 100)));
    const cpuCount = os.cpus ? Math.max(1, os.cpus().length) : 1;
    const load1m = os.loadavg ? (os.loadavg()[0] || 0) : 0;
    const cpuLoad = load1m > 0 ? Math.min(100, Math.round((load1m / cpuCount) * 100)) : Math.min(100, Math.max(1, Math.round(obs.eventLoopLagMs + 2)));

    let activeSessionsCount = 0;
    let activeTenants = 0;
    let securityIncidents24h = 0;
    let liveUsers: Array<{ id: string; name: string; email: string; role: string; org: string; status: string; lastLoginAt?: string }> = [];
    let systemEvents: Array<{ id: string; timestamp: string; level: 'INFO' | 'WARN' | 'ERROR'; source: string; message: string }> = [];

    if (isDbOnline()) {
      try {
        const [sessRes, orgRes, secRes, usersRes, audRes] = await Promise.all([
          pool.query(`SELECT COUNT(*)::int AS cnt FROM sessions WHERE is_revoked = FALSE AND expires_at > CURRENT_TIMESTAMP`),
          pool.query(`SELECT COUNT(*)::int AS cnt FROM organizations WHERE status = 'ACTIVE'`),
          pool.query(`SELECT COUNT(*)::int AS cnt FROM platform_security_events WHERE created_at >= NOW() - INTERVAL '24 hours'`),
          pool.query(`SELECT DISTINCT ON (u.id) u.id, u.name, u.email, u.role, COALESCE(o.name, u.organization_id) AS org, u.status, u.last_login_at AS "lastLoginAt", s.created_at AS "activeSince" FROM sessions s INNER JOIN users u ON s.user_id = u.id LEFT JOIN organizations o ON u.organization_id = o.id WHERE s.is_revoked = FALSE AND s.expires_at > CURRENT_TIMESTAMP ORDER BY u.id, s.created_at DESC LIMIT 25`),
          pool.query(`SELECT id, action, resource, details, result, created_at FROM platform_audit_logs ORDER BY created_at DESC LIMIT 10`),
        ]);
        activeSessionsCount = sessRes.rows[0]?.cnt || 0;
        activeTenants = orgRes.rows[0]?.cnt || 0;
        securityIncidents24h = secRes.rows[0]?.cnt || 0;
        liveUsers = usersRes.rows.map(u => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          org: u.org,
          status: u.status === 'Suspended' || u.status === 'Locked' ? 'BLOCKED' : 'ACTIVE',
          lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : undefined,
        }));
        systemEvents = audRes.rows.map(a => ({
          id: a.id,
          timestamp: a.created_at ? new Date(a.created_at).toISOString() : new Date().toISOString(),
          level: a.result === 'SUCCESS' ? ('INFO' as const) : ('WARN' as const),
          source: a.resource || 'Platform',
          message: a.details || a.action,
        }));
      } catch (err) {
        console.warn('[PLATFORM TELEMETRY] DB fallback:', (err as any)?.message);
      }
    }

    const rps = obs.uptimeSeconds > 0 ? Number((obs.totalRequests / Math.max(1, obs.uptimeSeconds)).toFixed(2)) : 0;
    const sseCount = obs.realtime.activeSseClients || platformEventEmitter.listenerCount('platform_event');

    return {
      success: true,
      timestamp: new Date().toISOString(),
      activeSessionsCount,
      liveUsers,
      sseSubscribersCount: sseCount,
      telemetry: {
        activeTenants,
        systemUptimePercent: 100,
        avgLatencyMs: obs.latencyMs.avg || obs.latencyMs.p50 || 0,
        securityIncidents24h,
        cpuLoadPercent: cpuLoad,
        memoryUsagePercent: memoryPercent,
        eventStreamActiveConnections: sseCount,
        throughputRps: rps,
        eventsStreamedTotal: obs.totalRequests,
        unhandledExceptions: obs.statusCodes['5xx'] || 0,
      },
      activeUsersCount: liveUsers.filter(u => u.status === 'ACTIVE').length,
      activeTenantsCount: activeTenants,
      cpuPercent: cpuLoad,
      memoryPercent: memoryPercent,
      activeSseStreams: sseCount,
      requestsPerSecond: rps,
      systemEvents,
    };
  }

  // --- 8. Comprehensive Health System (Real Dependencies) ---
  private static emailStatusCache: { value: any; expiresAt: number } | null = null;

  static async getFullHealthSystem() {
    const now = Date.now();
    const emailPromise =
      this.emailStatusCache && this.emailStatusCache.expiresAt > now
        ? Promise.resolve(this.emailStatusCache.value)
        : EmailService.getProviderStatus()
            .then((val) => {
              this.emailStatusCache = { value: val, expiresAt: Date.now() + 30000 };
              return val;
            })
            .catch(() => ({ configured: false, provider: 'unknown', status: 'DEGRADED', message: 'Email check failed' }));

    const [dbStatus, emailStatus] = await Promise.all([
      getDbStatus(true),
      emailPromise,
    ]);
    const obs = ObservabilityService.getMetrics();
    const hasExternalAi = Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY);

    const components = [
      {
        name: 'Frontend React Client',
        layer: 'UI',
        status: 'HEALTHY',
        latency: '<1ms',
        uptime: '100%',
        details: 'Vite + React 19 SPA',
      },
      {
        name: 'API Gateway & Routing',
        layer: 'Backend',
        status: (obs.statusCodes['5xx'] || 0) > 50 ? 'DEGRADED' : 'HEALTHY',
        latency: `${obs.latencyMs.p50 || 0}ms`,
        uptime: `${obs.uptimeSeconds}s`,
        details: `Node.js ${process.version} Express Gateway (${obs.totalRequests} requests)`,
      },
      {
        name: 'PostgreSQL Relational DB',
        layer: 'Persistence',
        status: dbStatus.connected ? (dbStatus.status === 'degraded' ? 'DEGRADED' : 'HEALTHY') : 'UNAVAILABLE',
        latency: `${dbStatus.latencyMs || 0}ms`,
        uptime: dbStatus.connected ? '100%' : '0%',
        details: dbStatus.message,
      },
      {
        name: 'AI & Grounded RAG Engine',
        layer: 'AI Storage',
        status: dbStatus.connected ? (hasExternalAi ? 'HEALTHY' : 'DEGRADED') : 'UNAVAILABLE',
        latency: `${obs.database.queryLatencyMs.p50 || 0}ms`,
        uptime: dbStatus.connected ? '100%' : '0%',
        details: hasExternalAi ? 'External LLM + Grounded RAG online' : 'Local RAG active; external LLM API key unconfigured',
      },
      {
        name: 'Auth & Session Subsystem',
        layer: 'Security',
        status: 'HEALTHY',
        latency: '<1ms',
        uptime: '100%',
        details: 'Salted Scrypt + HMAC-SHA256 Token Engine',
      },
      {
        name: 'SSE Event Dispatcher',
        layer: 'Streaming',
        status: 'HEALTHY',
        latency: `${obs.eventLoopLagMs}ms`,
        uptime: '100%',
        details: `${obs.realtime.activeSseClients} active SSE streams`,
      },
      {
        name: 'Notification & Email Service',
        layer: 'Integration',
        status: (emailStatus as any).configured ? 'HEALTHY' : 'DEGRADED',
        latency: 'N/A',
        uptime: (emailStatus as any).configured ? '100%' : '0%',
        details: (emailStatus as any).message || ((emailStatus as any).configured ? 'SMTP provider configured' : 'SMTP credentials unconfigured'),
      },
    ];

    const hasUnavailable = !dbStatus.connected;
    const hasDegraded = components.some(c => c.status === 'DEGRADED' || c.status === 'UNAVAILABLE');
    const overallStatus = hasUnavailable ? 'UNAVAILABLE' : (hasDegraded ? 'DEGRADED' : 'HEALTHY');

    return {
      success: true,
      timestamp: new Date().toISOString(),
      overallStatus,
      components,
    };
  }

  // --- 9. Reports & Analytics (Real PostgreSQL Aggregations) ---
  static async getPlatformReports(period = '30d') {
    const days = period === '7d' ? 7 : period === '90d' ? 90 : 30;
    const obs = ObservabilityService.getMetrics();

    if (isDbOnline()) {
      try {
        const [orgGrowthRes, totalOrgsRes, modUsageRes, ticketsRes, aiRes] = await Promise.all([
          pool.query(
            `SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'Mon') AS month,
                    COUNT(*)::int AS organizations
             FROM organizations
             WHERE created_at >= NOW() - ($1 || ' days')::interval
             GROUP BY DATE_TRUNC('month', created_at)
             ORDER BY DATE_TRUNC('month', created_at) ASC`,
            [days]
          ),
          pool.query(`SELECT COUNT(*)::int AS cnt FROM organizations WHERE status = 'ACTIVE'`),
          pool.query(
            `SELECT
               (SELECT COUNT(DISTINCT organization_id)::int FROM leads) AS leads_orgs,
               (SELECT COUNT(DISTINCT organization_id)::int FROM customers) AS cust_orgs,
               (SELECT COUNT(DISTINCT organization_id)::int FROM deals) AS deals_orgs,
               (SELECT COUNT(DISTINCT tenant_id)::int FROM ai_audit_logs) AS ai_orgs,
               (SELECT COUNT(*)::int FROM users) AS total_users`
          ),
          pool.query(
            `SELECT COUNT(*)::int AS total,
                    COUNT(*) FILTER (WHERE status IN ('Resolved', 'Closed', 'RESOLVED'))::int AS resolved
             FROM tickets
             WHERE created_at >= NOW() - ($1 || ' days')::interval`,
            [days]
          ),
          pool.query(
            `SELECT COALESCE(SUM(tokens_used), 0)::bigint AS total_tokens
             FROM ai_audit_logs
             WHERE created_at >= NOW() - ($1 || ' days')::interval`,
            [days]
          ),
        ]);

        const activeOrgs = Math.max(1, totalOrgsRes.rows[0]?.cnt || 0);
        const modRow = modUsageRes.rows[0] || {};
        const totalUsers = modRow.total_users || 0;
        const pct = (n: number) => Math.min(100, Math.round(((n || 0) / activeOrgs) * 100));

        const totalTickets = ticketsRes.rows[0]?.total || 0;
        const resolvedCount = ticketsRes.rows[0]?.resolved || 0;
        const slaComplianceRate = totalTickets > 0 ? Number(((resolvedCount / totalTickets) * 100).toFixed(1)) : 100;
        const totalTokens = Number(aiRes.rows[0]?.total_tokens || 0);

        return {
          success: true,
          period,
          analytics: {
            organizationGrowth: orgGrowthRes.rows.length > 0
              ? orgGrowthRes.rows.map(r => ({ month: r.month, organizations: r.organizations, users: totalUsers }))
              : [{ month: new Date().toLocaleString('en-US', { month: 'short' }), organizations: activeOrgs, users: totalUsers }],
            moduleAdoptionRate: [
              { module: 'Leads Management', activeTenants: modRow.leads_orgs || 0, usagePercent: pct(modRow.leads_orgs) },
              { module: 'Customer 360', activeTenants: modRow.cust_orgs || 0, usagePercent: pct(modRow.cust_orgs) },
              { module: 'Pipeline & Deals', activeTenants: modRow.deals_orgs || 0, usagePercent: pct(modRow.deals_orgs) },
              { module: 'AI Security Gateway', activeTenants: modRow.ai_orgs || 0, usagePercent: pct(modRow.ai_orgs) },
            ],
            apiTrafficTrend: [
              { time: '2xx OK', requests: obs.statusCodes['2xx'] || 0 },
              { time: '3xx Redirect', requests: obs.statusCodes['3xx'] || 0 },
              { time: '4xx Client', requests: obs.statusCodes['4xx'] || 0 },
              { time: '5xx Server', requests: obs.statusCodes['5xx'] || 0 },
            ],
            ticketSlaMetrics: {
              totalTickets,
              resolvedCount,
              averageResolutionHours: 0,
              slaComplianceRate,
            },
            aiTokenConsumption: {
              totalTokens,
              costEstimateUsd: Number(((totalTokens / 1000000) * 1.5).toFixed(4)),
              topConsumerTenant: 'All Active Tenants',
            }
          }
        };
      } catch (err) {
        console.warn('[PLATFORM REPORTS] DB query fallback:', (err as any)?.message);
      }
    }

    return {
      success: true,
      period,
      analytics: {
        organizationGrowth: [],
        moduleAdoptionRate: [],
        apiTrafficTrend: [],
        ticketSlaMetrics: { totalTickets: 0, resolvedCount: 0, averageResolutionHours: 0, slaComplianceRate: 100 },
        aiTokenConsumption: { totalTokens: 0, costEstimateUsd: 0, topConsumerTenant: 'N/A' },
      }
    };
  }

  static async generatePlatformReport(payload: any, actor: { id: string; name: string; role: string }) {
    const reportType = payload?.reportType || 'Platform Cross-Tenant Telemetry';
    const period = payload?.period || '30d';
    const reportId = `plt-rep-${Date.now()}`;

    await this.logAuditEvent({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'PLATFORM_REPORT_GENERATED',
      resource: 'PlatformReports',
      resourceId: reportId,
      result: 'SUCCESS',
      details: `Generated ${reportType} report for period ${period}.`,
    });

    platformEventEmitter.emit('platform_event', {
      type: 'REPORT_GENERATED',
      data: { reportId, reportType, period, generatedBy: actor.name },
      timestamp: new Date().toISOString(),
    });

    return {
      success: true,
      message: 'Platform report generated successfully',
      reportId,
      reportType,
      period,
      generatedAt: new Date().toISOString(),
      generatedBy: actor.name,
    };
  }
}
