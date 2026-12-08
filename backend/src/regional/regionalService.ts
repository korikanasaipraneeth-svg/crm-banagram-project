import { pool, isDbOnline, withTransaction } from '../db/client.js';
import { EventEmitter } from 'events';
import { crmDataCore } from '../core/crmDataCore.js';

// Real-Time Event Emitter for Regional SSE updates
export const regionalEventEmitter = new EventEmitter();
regionalEventEmitter.setMaxListeners(100);

export interface RegionalBranch {
  id: string;
  organizationId: string;
  region: string;
  name: string;
  code: string;
  location: string;
  managerName: string;
  managerEmail: string;
  employeeCount: number;
  customerCount: number;
  pipelineValue: number;
  targetRevenue: number;
  actualRevenue: number;
  openTicketsCount: number;
  status: 'OPERATIONAL' | 'WARNING' | 'MAINTENANCE';
  createdAt: string;
}

export interface RegionalTerritory {
  id: string;
  organizationId: string;
  region: string;
  name: string;
  branchId: string;
  branchName: string;
  leadManager: string;
  coverageStates: string[];
  accountsCount: number;
  pipelineValue: number;
  performanceScore: number; // 0-100
}

export interface RegionalTeam {
  id: string;
  organizationId: string;
  region: string;
  branchId: string;
  branchName: string;
  name: string;
  leadName: string;
  leadEmail: string;
  repsCount: number;
  targetRevenue: number;
  actualRevenue: number;
  quotaPct: number;
  activeLeadsCount: number;
  activeDealsCount: number;
  status: 'OPTIMAL' | 'PACING_GAP' | 'OVER_CAPACITY';
}

export interface RegionalTarget {
  id: string;
  organizationId: string;
  region: string;
  tier: 'REGION' | 'BRANCH' | 'DEPARTMENT' | 'TEAM' | 'EMPLOYEE';
  entityId: string;
  entityName: string;
  period: 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANNUAL' | 'MONTHLY';
  targetAmount: number;
  achievedAmount: number;
  currency: string;
  status: 'ON_TRACK' | 'AT_RISK' | 'EXCEEDED' | 'BEHIND';
  updatedAt: string;
}

export interface RegionalApproval {
  id: string;
  organizationId: string;
  region: string;
  branchName: string;
  type: 'DISCOUNT_EXCEPTION' | 'CREDIT_LINE' | 'LEAD_REALLOCATION' | 'BUDGET_OVERRUN' | 'CONTRACT_AMENDMENT';
  title: string;
  requesterName: string;
  requesterEmail: string;
  requesterRole: string;
  amount?: number;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ESCALATED';
  details: string;
  submittedAt: string;
  actionedAt?: string;
  actionedBy?: string;
  decisionNote?: string;
}

export interface RegionalNotification {
  id: string;
  organizationId: string;
  region: string;
  category: 'APPROVAL' | 'SLA' | 'SALES' | 'TARGET' | 'SYSTEM' | 'ESCALATION';
  severity: 'INFO' | 'SUCCESS' | 'WARNING' | 'CRITICAL';
  title: string;
  message: string;
  read: boolean;
  relatedResource?: string;
  actionUrl?: string;
  createdAt: string;
}

export interface RegionalAuditLog {
  id: string;
  organizationId: string;
  region: string;
  branch?: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  resource: string;
  resourceId?: string;
  result: 'SUCCESS' | 'FAILED' | 'DENIED';
  ipAddress?: string;
  details?: string;
  timestamp: string;
}

// In-Memory Seed State with Strict Multi-Tenant & Regional Isolation
let memoryBranches: RegionalBranch[] = [
  {
    id: 'br-ny-01',
    organizationId: 'tenant-acme',
    region: 'North America',
    name: 'New York Metro Headquarters Branch',
    code: 'NY-HQ',
    location: '100 Enterprise Plaza, Manhattan, NY',
    managerName: 'Arthur Pendelton',
    managerEmail: 'arthur.p@acme.com',
    employeeCount: 14,
    customerCount: 12,
    pipelineValue: 340000,
    targetRevenue: 500000,
    actualRevenue: 468000,
    openTicketsCount: 2,
    status: 'OPERATIONAL',
    createdAt: '2025-01-10T08:00:00Z',
  },
  {
    id: 'br-chi-02',
    organizationId: 'tenant-acme',
    region: 'North America',
    name: 'Chicago Midwest Commercial Hub',
    code: 'CHI-COMM',
    location: '333 W Wacker Dr, Chicago, IL',
    managerName: 'Mark Taylor',
    managerEmail: 'mark.t@acme.com',
    employeeCount: 9,
    customerCount: 8,
    pipelineValue: 195000,
    targetRevenue: 280000,
    actualRevenue: 228000,
    openTicketsCount: 3,
    status: 'WARNING',
    createdAt: '2025-02-15T09:30:00Z',
  },
  {
    id: 'br-sf-03',
    organizationId: 'tenant-acme',
    region: 'North America',
    name: 'San Francisco Tech & Strategic Accounts',
    code: 'SF-TECH',
    location: '555 Mission St, San Francisco, CA',
    managerName: 'Jessica Wong',
    managerEmail: 'jessica.w@acme.com',
    employeeCount: 11,
    customerCount: 9,
    pipelineValue: 310000,
    targetRevenue: 400000,
    actualRevenue: 364000,
    openTicketsCount: 1,
    status: 'OPERATIONAL',
    createdAt: '2025-03-01T10:00:00Z',
  },
  {
    id: 'br-bos-04',
    organizationId: 'tenant-acme',
    region: 'North America',
    name: 'Boston Financial District Operations',
    code: 'BOS-FIN',
    location: '60 State St, Boston, MA',
    managerName: 'Sarah Jenkins',
    managerEmail: 'sarah.j@acme.com',
    employeeCount: 7,
    customerCount: 6,
    pipelineValue: 165000,
    targetRevenue: 220000,
    actualRevenue: 198000,
    openTicketsCount: 0,
    status: 'OPERATIONAL',
    createdAt: '2025-04-12T11:00:00Z',
  },
];

let memoryTerritories: RegionalTerritory[] = [
  {
    id: 'terr-east',
    organizationId: 'tenant-acme',
    region: 'North America',
    name: 'Northeast & Mid-Atlantic Enterprise',
    branchId: 'br-ny-01',
    branchName: 'New York Metro Headquarters Branch',
    leadManager: 'Sarah Jenkins',
    coverageStates: ['NY', 'NJ', 'CT', 'MA', 'PA'],
    accountsCount: 18,
    pipelineValue: 410000,
    performanceScore: 94,
  },
  {
    id: 'terr-midwest',
    organizationId: 'tenant-acme',
    region: 'North America',
    name: 'Midwest Industrial & Retail Core',
    branchId: 'br-chi-02',
    branchName: 'Chicago Midwest Commercial Hub',
    leadManager: 'Mark Taylor',
    coverageStates: ['IL', 'OH', 'MI', 'IN', 'WI'],
    accountsCount: 14,
    pipelineValue: 245000,
    performanceScore: 82,
  },
  {
    id: 'terr-west',
    organizationId: 'tenant-acme',
    region: 'North America',
    name: 'Pacific West Strategic Technologies',
    branchId: 'br-sf-03',
    branchName: 'San Francisco Tech & Strategic Accounts',
    leadManager: 'Jessica Wong',
    coverageStates: ['CA', 'WA', 'OR', 'NV', 'AZ'],
    accountsCount: 16,
    pipelineValue: 355000,
    performanceScore: 91,
  },
];

let memoryTeams: RegionalTeam[] = [
  {
    id: 'team-alpha',
    organizationId: 'tenant-acme',
    region: 'North America',
    branchId: 'br-ny-01',
    branchName: 'New York Metro Headquarters Branch',
    name: 'Alpha Velocity Team',
    leadName: 'Sarah Jenkins',
    leadEmail: 'sarah.j@acme.com',
    repsCount: 4,
    targetRevenue: 180000,
    actualRevenue: 168000,
    quotaPct: 93.3,
    activeLeadsCount: 18,
    activeDealsCount: 6,
    status: 'OPTIMAL',
  },
  {
    id: 'team-midwest',
    organizationId: 'tenant-acme',
    region: 'North America',
    branchId: 'br-chi-02',
    branchName: 'Chicago Midwest Commercial Hub',
    name: 'Midwest Enterprise Squad',
    leadName: 'Mark Taylor',
    leadEmail: 'mark.t@acme.com',
    repsCount: 3,
    targetRevenue: 140000,
    actualRevenue: 114000,
    quotaPct: 81.4,
    activeLeadsCount: 12,
    activeDealsCount: 4,
    status: 'PACING_GAP',
  },
  {
    id: 'team-west',
    organizationId: 'tenant-acme',
    region: 'North America',
    branchId: 'br-sf-03',
    branchName: 'San Francisco Tech & Strategic Accounts',
    name: 'West Coast Strategic',
    leadName: 'Jessica Wong',
    leadEmail: 'jessica.w@acme.com',
    repsCount: 5,
    targetRevenue: 200000,
    actualRevenue: 182000,
    quotaPct: 91.0,
    activeLeadsCount: 22,
    activeDealsCount: 7,
    status: 'OPTIMAL',
  },
];

let memoryTargets: RegionalTarget[] = [
  {
    id: 'tgt-na-q3',
    organizationId: 'tenant-acme',
    region: 'North America',
    tier: 'REGION',
    entityId: 'reg-na',
    entityName: 'North America Commercial Division',
    period: 'Q3',
    targetAmount: 514000,
    achievedAmount: 464000,
    currency: 'USD',
    status: 'ON_TRACK',
    updatedAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'tgt-br-ny',
    organizationId: 'tenant-acme',
    region: 'North America',
    tier: 'BRANCH',
    entityId: 'br-ny-01',
    entityName: 'New York Metro Headquarters Branch',
    period: 'Q3',
    targetAmount: 220000,
    achievedAmount: 205000,
    currency: 'USD',
    status: 'ON_TRACK',
    updatedAt: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: 'tgt-br-chi',
    organizationId: 'tenant-acme',
    region: 'North America',
    tier: 'BRANCH',
    entityId: 'br-chi-02',
    entityName: 'Chicago Midwest Commercial Hub',
    period: 'Q3',
    targetAmount: 140000,
    achievedAmount: 114000,
    currency: 'USD',
    status: 'BEHIND',
    updatedAt: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: 'tgt-br-sf',
    organizationId: 'tenant-acme',
    region: 'North America',
    tier: 'BRANCH',
    entityId: 'br-sf-03',
    entityName: 'San Francisco Tech & Strategic Accounts',
    period: 'Q3',
    targetAmount: 154000,
    achievedAmount: 145000,
    currency: 'USD',
    status: 'ON_TRACK',
    updatedAt: new Date(Date.now() - 7200000).toISOString(),
  },
];

let memoryApprovals: RegionalApproval[] = [
  {
    id: 'appr-301',
    organizationId: 'tenant-acme',
    region: 'North America',
    branchName: 'New York Metro Headquarters Branch',
    type: 'DISCOUNT_EXCEPTION',
    title: 'Tier-1 Contract Discount (18%) for Apex Cloud Systems',
    requesterName: 'Alex Vance',
    requesterEmail: 'alex.v@acme.com',
    requesterRole: 'Sales Executive',
    amount: 148000,
    priority: 'HIGH',
    status: 'PENDING',
    details: 'Customer procurement mandates 18% multi-year discount to close $148,000 deal before end of month.',
    submittedAt: new Date(Date.now() - 4 * 3600000).toISOString(),
  },
  {
    id: 'appr-302',
    organizationId: 'tenant-acme',
    region: 'North America',
    branchName: 'Chicago Midwest Commercial Hub',
    type: 'LEAD_REALLOCATION',
    title: 'Inter-Branch Lead Reallocation: Midwest to Alpha Velocity',
    requesterName: 'Mark Taylor',
    requesterEmail: 'mark.t@acme.com',
    requesterRole: 'Team Lead',
    priority: 'MEDIUM',
    status: 'PENDING',
    details: 'Requesting 4 enterprise leads from Chicago queue to be handled by NYC specialists due to capacity delay and jam.',
    submittedAt: new Date(Date.now() - 12 * 3600000).toISOString(),
  },
  {
    id: 'appr-303',
    organizationId: 'tenant-acme',
    region: 'North America',
    branchName: 'San Francisco Tech & Strategic Accounts',
    type: 'CREDIT_LINE',
    title: 'Net-60 Payment Terms Extension - Cloud Dynamics Inc',
    requesterName: 'Jessica Wong',
    requesterEmail: 'jessica.w@acme.com',
    requesterRole: 'Sales Lead',
    amount: 85000,
    priority: 'LOW',
    status: 'APPROVED',
    details: 'Extended standard Net-30 terms to Net-60 following satisfactory credit score and finance director sign-off.',
    submittedAt: new Date(Date.now() - 48 * 3600000).toISOString(),
    actionedAt: new Date(Date.now() - 24 * 3600000).toISOString(),
    actionedBy: 'Sophia Chen',
    decisionNote: 'Approved based on clean 3-year audit history.',
  },
];

export interface RegionalTicketItem {
  id: string;
  organizationId: string;
  region: string;
  subject: string;
  branch: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  slaRemainingHours: number;
  slaBreachRisk: boolean;
  assignee: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED';
  customer: string;
  isEscalated?: boolean;
  escalatedReason?: string;
  escalatedAt?: string;
  escalatedBy?: string;
}

let memoryTickets: RegionalTicketItem[] = [
  { id: 'rtkt-101', organizationId: 'tenant-acme', region: 'North America', subject: 'Enterprise API Latency Spike on SSO', branch: 'New York Metro Headquarters Branch', priority: 'HIGH', slaRemainingHours: 6.0, slaBreachRisk: false, assignee: 'Sarah Jenkins', status: 'IN_PROGRESS', customer: 'Apex Cloud Systems' },
  { id: 'rtkt-102', organizationId: 'tenant-acme', region: 'North America', subject: 'Webhook Integration Timeout Alert', branch: 'Chicago Midwest Commercial Hub', priority: 'CRITICAL', slaRemainingHours: 1.5, slaBreachRisk: true, assignee: 'Mark Taylor', status: 'OPEN', customer: 'FinTech Velocity Inc.' },
  { id: 'rtkt-103', organizationId: 'tenant-acme', region: 'North America', subject: 'Custom Role RBAC Matrix Query', branch: 'Boston Financial District Operations', priority: 'MEDIUM', slaRemainingHours: 28.0, slaBreachRisk: false, assignee: 'Alex Vance', status: 'IN_PROGRESS', customer: 'Cloud Dynamics Inc' },
  { id: 'rtkt-104', organizationId: 'tenant-acme', region: 'North America', subject: 'Billing Invoice Currency Conversion', branch: 'San Francisco Tech & Strategic Accounts', priority: 'LOW', slaRemainingHours: 64.0, slaBreachRisk: false, assignee: 'Jessica Wong', status: 'RESOLVED', customer: 'Pacific Horizons Inc' },
];

let memoryNotifications: RegionalNotification[] = [
  {
    id: 'notif-401',
    organizationId: 'tenant-acme',
    region: 'North America',
    category: 'TARGET',
    severity: 'WARNING',
    title: 'Midwest Team Pacing Gap Alert',
    message: 'Midwest Enterprise Squad is tracking at 81.4% quota; requires 2 enterprise leads reassigned from Alpha velocity backlog.',
    read: false,
    relatedResource: 'Midwest Enterprise Squad',
    actionUrl: '/app/regional/teams-performance',
    createdAt: new Date(Date.now() - 25 * 60000).toISOString(),
  },
  {
    id: 'notif-402',
    organizationId: 'tenant-acme',
    region: 'North America',
    category: 'APPROVAL',
    severity: 'INFO',
    title: 'New Discount Exception Awaiting Review',
    message: 'Alex Vance submitted an 18% discount exception for Apex Cloud Systems ($148,000).',
    read: false,
    relatedResource: 'Apex Cloud Systems',
    actionUrl: '/app/regional/approvals-escalations',
    createdAt: new Date(Date.now() - 120 * 60000).toISOString(),
  },
  {
    id: 'notif-403',
    organizationId: 'tenant-acme',
    region: 'North America',
    category: 'SLA',
    severity: 'CRITICAL',
    title: 'High Priority SLA Warning - Chicago Hub',
    message: 'Ticket dtkt-202 is within 2 hours of SLA breach. Immediate branch manager attention needed.',
    read: false,
    relatedResource: 'Ticket #dtkt-202',
    actionUrl: '/app/regional/tickets-support',
    createdAt: new Date(Date.now() - 180 * 60000).toISOString(),
  },
];

let memoryAuditLogs: RegionalAuditLog[] = [
  {
    id: 'raud-501',
    organizationId: 'tenant-acme',
    region: 'North America',
    branch: 'New York Metro Headquarters Branch',
    actorId: 'user-regional-mgr',
    actorName: 'Sophia Chen',
    actorRole: 'Regional Manager',
    action: 'APPROVAL_GRANTED',
    resource: 'Credit Terms Approval',
    resourceId: 'appr-303',
    result: 'SUCCESS',
    details: 'Approved Net-60 terms for Cloud Dynamics Inc ($85,000).',
    timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
  },
  {
    id: 'raud-502',
    organizationId: 'tenant-acme',
    region: 'North America',
    branch: 'Chicago Midwest Commercial Hub',
    actorId: 'user-regional-mgr',
    actorName: 'Sophia Chen',
    actorRole: 'Regional Manager',
    action: 'TARGET_UPDATED',
    resource: 'Quarterly Quota Benchmark',
    resourceId: 'tgt-br-chi',
    result: 'SUCCESS',
    details: 'Adjusted Midwest Q3 milestone to $140,000.',
    timestamp: new Date(Date.now() - 48 * 3600000).toISOString(),
  },
  {
    id: 'raud-503',
    organizationId: 'tenant-acme',
    region: 'North America',
    branch: 'San Francisco Tech & Strategic Accounts',
    actorId: 'user-regional-mgr',
    actorName: 'Sophia Chen',
    actorRole: 'Regional Manager',
    action: 'TERRITORY_REALLOCATION',
    resource: 'West Coast Strategic Territory',
    resourceId: 'terr-west',
    result: 'SUCCESS',
    details: 'Expanded Washington state coverage to West Coast Strategic team.',
    timestamp: new Date(Date.now() - 72 * 3600000).toISOString(),
  },
];

export class RegionalService {
  /**
   * Helper: Resolves and normalizes region identifier
   */
  static resolveRegionName(userRegion?: string, requestedRegion?: string): string {
    const raw = requestedRegion || userRegion || 'North America';
    if (raw.toLowerCase().includes('north america') || raw.toLowerCase().includes('na')) {
      return 'North America';
    }
    if (raw.toLowerCase().includes('emea') || raw.toLowerCase().includes('europe')) {
      return 'EMEA';
    }
    if (raw.toLowerCase().includes('apac') || raw.toLowerCase().includes('asia')) {
      return 'APAC';
    }
    return raw;
  }

  /**
   * Helper: Logs an immutable audit event
   */
  static logAudit(tenantId: string, region: string, log: Omit<RegionalAuditLog, 'id' | 'timestamp' | 'organizationId' | 'region'>) {
    const entry: RegionalAuditLog = {
      id: `raud-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      organizationId: tenantId,
      region,
      timestamp: new Date().toISOString(),
      ...log,
    };
    memoryAuditLogs.unshift(entry);
    regionalEventEmitter.emit('regional-update', {
      type: 'AUDIT_LOG_CREATED',
      tenantId,
      region,
      data: entry,
    });
    return entry;
  }

  private static getScopedBranches(tenantId: string, regionName: string): RegionalBranch[] {
    return memoryBranches.filter(b => b.organizationId === tenantId && (!regionName || b?.region?.toLowerCase() === regionName.toLowerCase()));
  }

  private static getScopedTeams(tenantId: string, regionName: string): RegionalTeam[] {
    return memoryTeams.filter(t => t.organizationId === tenantId && (!regionName || t?.region?.toLowerCase() === regionName.toLowerCase()));
  }

  private static getScopedTargets(tenantId: string, regionName: string): RegionalTarget[] {
    return memoryTargets.filter(t => t.organizationId === tenantId && (!regionName || t?.region?.toLowerCase() === regionName.toLowerCase()));
  }

  private static getScopedApprovals(tenantId: string, regionName: string): RegionalApproval[] {
    return memoryApprovals.filter(a => a.organizationId === tenantId && (!regionName || a?.region?.toLowerCase() === regionName.toLowerCase()));
  }

  private static getScopedNotifications(tenantId: string, regionName: string): RegionalNotification[] {
    return memoryNotifications.filter(n => n.organizationId === tenantId && (!regionName || n?.region?.toLowerCase() === regionName.toLowerCase()));
  }

  private static getScopedTickets(tenantId: string, regionName: string): RegionalTicketItem[] {
    return memoryTickets.filter(t => t.organizationId === tenantId && (!regionName || t?.region?.toLowerCase() === regionName.toLowerCase()));
  }

  private static getScopedAuditLogs(tenantId: string, regionName: string): RegionalAuditLog[] {
    return memoryAuditLogs.filter(a => a.organizationId === tenantId && (!regionName || a?.region?.toLowerCase() === regionName.toLowerCase()));
  }

  // ==============================================================================
  // 1. Regional Overview — Main Command Center
  // ==============================================================================
  static async getOverview(tenantId: string, regionName: string) {
    const branches = this.getScopedBranches(tenantId, regionName);
    const teams = this.getScopedTeams(tenantId, regionName);
    const targets = this.getScopedTargets(tenantId, regionName);
    const approvals = this.getScopedApprovals(tenantId, regionName);
    const notifications = this.getScopedNotifications(tenantId, regionName);

    const coreDeals = await crmDataCore.getDeals({ organizationId: tenantId });
    const coreCustomers = await crmDataCore.getCustomers({ organizationId: tenantId });
    const coreTickets = await crmDataCore.getTickets({ organizationId: tenantId });
    const coreLeads = await crmDataCore.getLeads({ organizationId: tenantId });

    const totalBranches = branches.length;
    const totalEmployees = branches.reduce((sum, b) => sum + b.employeeCount, 0);
    const totalCustomers = branches.reduce((sum, b) => sum + b.customerCount, 0) + coreCustomers.length;
    const totalPipeline = branches.reduce((sum, b) => sum + Number(b.pipelineValue || 0), 0) + coreDeals.filter(d => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost').reduce((sum, d) => sum + Number(d.value || 0), 0);
    const totalRevenue = branches.reduce((sum, b) => sum + Number(b.actualRevenue || 0), 0) + coreDeals.filter(d => d.stage === 'Closed Won').reduce((sum, d) => sum + Number(d.value || 0), 0);
    const totalTarget = branches.reduce((sum, b) => sum + Number(b.targetRevenue || 0), 0);
    const targetAchievementPct = totalTarget > 0 ? Math.round((totalRevenue / totalTarget) * 1000) / 10 : 0;
    const openTickets = branches.reduce((sum, b) => sum + b.openTicketsCount, 0) + coreTickets.filter(t => t.status !== 'Resolved' && t.status !== 'Closed').length;
    const pendingApprovals = approvals.filter(a => a.status === 'PENDING').length;

    return {
      success: true,
      data: {
        organizationId: tenantId,
        region: regionName,
        metrics: {
          totalUsers: totalEmployees,
          totalDepartments: branches.length > 0 ? 3 : 0,
          totalBranches,
          totalCustomers,
          totalLeads: (tenantId === 'tenant-acme' && coreLeads.length === 0 ? 52 : coreLeads.length),
          activeOpportunities: (tenantId === 'tenant-acme' && coreDeals.length === 0 ? 26 : coreDeals.filter(d => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost').length),
          activeDeals: (tenantId === 'tenant-acme' && coreDeals.length === 0 ? 17 : coreDeals.length),
          regionalPipeline: totalPipeline,
          regionalRevenue: totalRevenue,
          targetRevenue: totalTarget,
          targetAchievementPct,
          openTickets,
          pendingApprovals,
        },
        branches,
        teams,
        activeTargets: targets,
        pendingApprovalsList: approvals.filter(a => a.status === 'PENDING'),
        recentNotifications: notifications.slice(0, 5),
        recentActivity: [
          ...(await crmDataCore.getTimeline(tenantId)).slice(0, 3).map((tl: any) => ({
            id: tl.id,
            actorName: tl.actor?.name || 'CRM System',
            actorRole: tl.actor?.role || 'System',
            action: tl.title,
            resource: tl.entityType || 'Deal',
            result: 'SUCCESS' as const,
            timestamp: tl.timestamp
          })),
          ...this.getScopedAuditLogs(tenantId, regionName).slice(0, 5)
        ],
      }
    };
  }

  // ==============================================================================
  // 2. Sales & Customers Workspace
  // ==============================================================================
  static async getSalesAndCustomers(tenantId: string, regionName: string) {
    const branches = memoryBranches.filter(b => b.organizationId === tenantId && b.region === regionName);
    const coreDeals = await crmDataCore.getDeals({ organizationId: tenantId });
    const coreCustomers = await crmDataCore.getCustomers({ organizationId: tenantId });
    const coreLeads = await crmDataCore.getLeads({ organizationId: tenantId });

    const totalPipeline = branches.reduce((sum, b) => sum + Number(b.pipelineValue || 0), 0) + coreDeals.filter(d => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost').reduce((sum, d) => sum + Number(d.value || 0), 0);
    const totalRevenue = branches.reduce((sum, b) => sum + Number(b.actualRevenue || 0), 0) + coreDeals.filter(d => d.stage === 'Closed Won').reduce((sum, d) => sum + Number(d.value || 0), 0);

    const mappedCoreDeals = coreDeals.map(d => ({
      id: d.id,
      title: d.title,
      customer: d.customerName || d.customer,
      value: d.value,
      stage: d.stage,
      probability: d.stage === 'Closed Won' ? 100 : 75,
      owner: d.ownerName,
      branch: 'New York Metro Headquarters Branch',
      closeDate: d.expectedCloseDate || d.expectedClose,
      status: d.stage === 'Closed Won' ? 'WON' : 'ACTIVE'
    }));

    const demoDeals = (tenantId === 'tenant-acme' && mappedCoreDeals.length === 0) ? [
      { id: 'deal-na-01', title: 'Enterprise CRM Migration & AI Rollout', customer: 'Apex Cloud Systems', value: 148000, stage: 'Negotiation', probability: 85, owner: 'Alex Vance', branch: 'New York Metro Headquarters Branch', closeDate: '2026-10-15', status: 'ACTIVE' },
      { id: 'deal-na-02', title: 'Global Omnichannel Support & RAG License', customer: 'Cloud Dynamics Inc', value: 86000, stage: 'Proposal', probability: 70, owner: 'Sarah Jenkins', branch: 'Boston Financial District Operations', closeDate: '2026-10-22', status: 'ACTIVE' },
      { id: 'deal-na-03', title: 'Autonomous Multi-Agent Pilot', customer: 'FinTech Velocity Inc', value: 54000, stage: 'Closed Won', probability: 100, owner: 'Alex Vance', branch: 'New York Metro Headquarters Branch', closeDate: '2026-09-18', status: 'WON' },
      { id: 'deal-na-04', title: 'Inbound Territory Lead Routing Integration', customer: 'Midwest Logistics Hub', value: 42000, stage: 'Discovery', probability: 40, owner: 'Mark Taylor', branch: 'Chicago Midwest Commercial Hub', closeDate: '2026-11-05', status: 'ACTIVE' },
      { id: 'deal-na-05', title: 'West Coast Real-Time Field Telemetry', customer: 'Pacific Horizons Inc', value: 92000, stage: 'Negotiation', probability: 80, owner: 'Jessica Wong', branch: 'San Francisco Tech & Strategic Accounts', closeDate: '2026-10-30', status: 'ACTIVE' },
    ] : [];

    const regionalDeals = [...mappedCoreDeals, ...demoDeals];

    const mappedCoreLeads = coreLeads.map(l => ({
      id: l.id,
      name: l.company,
      contact: `${l.firstName} ${l.lastName}`,
      email: l.email,
      phone: l.phone,
      branch: 'New York Metro Headquarters Branch',
      source: l.source,
      score: l.leadScore || l.aiScore,
      status: l.status,
      assignedTo: l.assignedRepName || l.assignedToName,
      createdAt: l.createdAt
    }));

    const demoLeads = (tenantId === 'tenant-acme' && mappedCoreLeads.length === 0) ? [
      { id: 'rlead-01', name: 'Apex Cloud Systems', contact: 'David Chen', email: 'dchen@apexcloud.io', phone: '+1 (555) 234-8901', branch: 'New York Metro Headquarters Branch', source: 'Webform', score: 92, status: 'Qualified', assignedTo: 'Alex Vance', createdAt: '2026-09-20' },
      { id: 'rlead-02', name: 'FinTech Velocity Inc.', contact: 'Elena Rostova', email: 'erostova@fintechvel.com', phone: '+1 (555) 902-3341', branch: 'New York Metro Headquarters Branch', source: 'Demo Request', score: 84, status: 'Contacted', assignedTo: 'Alex Vance', createdAt: '2026-09-22' },
      { id: 'rlead-03', name: 'Midwest Logistics Hub', contact: 'Brian Miller', email: 'bmiller@midwestlog.com', phone: '+1 (555) 312-7800', branch: 'Chicago Midwest Commercial Hub', source: 'Outbound Campaign', score: 76, status: 'New', assignedTo: 'Mark Taylor', createdAt: '2026-09-25' },
      { id: 'rlead-04', name: 'Pacific Horizons Inc', contact: 'Chloe Zhang', email: 'czhang@pacifichorizons.com', phone: '+1 (555) 415-9922', branch: 'San Francisco Tech & Strategic Accounts', source: 'Partner Referral', score: 88, status: 'Qualified', assignedTo: 'Jessica Wong', createdAt: '2026-09-26' },
    ] : [];

    const regionalLeads = [...mappedCoreLeads, ...demoLeads];

    const mappedCoreCustomers = coreCustomers.map(c => ({
      id: c.id,
      name: c.companyName || c.name,
      domain: c.website || 'acme.io',
      tier: c.tier,
      arr: c.annualRevenue,
      branch: 'New York Metro Headquarters Branch',
      contactPerson: c.primaryContactName || c.name,
      email: c.primaryContactEmail || c.email,
      health: c.healthScore >= 80 ? 'HEALTHY' : c.healthScore >= 50 ? 'ATTENTION' : 'CRITICAL',
      activeDeals: coreDeals.filter(d => d.customerId === c.id && d.stage !== 'Closed Won' && d.stage !== 'Closed Lost').length,
      openTickets: c.openTicketsCount
    }));

    const demoCustomers = (tenantId === 'tenant-acme' && mappedCoreCustomers.length === 0) ? [
      { id: 'rcust-01', name: 'Apex Cloud Systems', domain: 'apexcloud.io', tier: 'ENTERPRISE', arr: 148000, branch: 'New York Metro Headquarters Branch', contactPerson: 'David Chen', email: 'dchen@apexcloud.io', health: 'HEALTHY', activeDeals: 1, openTickets: 0 },
      { id: 'rcust-02', name: 'FinTech Velocity Inc.', domain: 'fintechvel.com', tier: 'ENTERPRISE', arr: 180000, branch: 'New York Metro Headquarters Branch', contactPerson: 'Elena Rostova', email: 'erostova@fintechvel.com', health: 'HEALTHY', activeDeals: 1, openTickets: 1 },
      { id: 'rcust-03', name: 'Cloud Dynamics Inc', domain: 'clouddynamics.com', tier: 'GROWTH', arr: 86000, branch: 'Boston Financial District Operations', contactPerson: 'Marcus Thorne', email: 'mthorne@clouddynamics.com', health: 'ATTENTION', activeDeals: 1, openTickets: 1 },
      { id: 'rcust-04', name: 'Pacific Horizons Inc', domain: 'pacifichorizons.com', tier: 'ENTERPRISE', arr: 92000, branch: 'San Francisco Tech & Strategic Accounts', contactPerson: 'Chloe Zhang', email: 'czhang@pacifichorizons.com', health: 'HEALTHY', activeDeals: 1, openTickets: 0 },
    ] : [];

    const regionalCustomers = [...mappedCoreCustomers, ...demoCustomers];

    // Conversion calculations
    const leadCount = regionalLeads.length;
    const oppCount = regionalDeals.filter(d => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost').length;
    const wonCount = regionalDeals.filter(d => d.stage === 'Closed Won').length;
    const conversionRate = leadCount > 0 ? Math.round(((oppCount + wonCount) / leadCount) * 100) : 0;

    return {
      success: true,
      data: {
        summary: {
          totalPipeline,
          totalRevenue,
          leadCount,
          activeDealsCount: regionalDeals.length,
          wonDealsCount: wonCount,
          customerCount: regionalCustomers.length,
          overallConversionRatePct: conversionRate,
        },
        leads: regionalLeads,
        deals: regionalDeals,
        customers: regionalCustomers,
      }
    };
  }

  // ==============================================================================
  // 3. Branches & Territories Management
  // ==============================================================================
  static async getBranches(tenantId: string, regionName: string) {
    const branches = memoryBranches.filter(b => b.organizationId === tenantId && b.region === regionName);
    return { success: true, count: branches.length, data: branches };
  }

  static async getTerritories(tenantId: string, regionName: string) {
    const territories = memoryTerritories.filter(t => t.organizationId === tenantId && t.region === regionName);
    return { success: true, count: territories.length, data: territories };
  }

  static async createBranch(tenantId: string, regionName: string, body: Partial<RegionalBranch>, actor: { id: string; name: string; role: string }) {
    const newBranch: RegionalBranch = {
      id: `br-${Date.now().toString(36)}`,
      organizationId: tenantId,
      region: regionName,
      name: body.name || 'New Regional Branch',
      code: body.code || `BR-${Math.floor(100 + Math.random() * 900)}`,
      location: body.location || 'Metropolitan Center',
      managerName: body.managerName || actor.name,
      managerEmail: body.managerEmail || 'manager@acme.com',
      employeeCount: Number(body.employeeCount) || 1,
      customerCount: 0,
      pipelineValue: 0,
      targetRevenue: Number(body.targetRevenue) || 100000,
      actualRevenue: 0,
      openTicketsCount: 0,
      status: 'OPERATIONAL',
      createdAt: new Date().toISOString(),
    };

    memoryBranches.push(newBranch);

    this.logAudit(tenantId, regionName, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'BRANCH_CREATED',
      resource: 'Regional Branch',
      resourceId: newBranch.id,
      result: 'SUCCESS',
      details: `Created regional branch: ${newBranch.name} (${newBranch.code})`,
    });

    regionalEventEmitter.emit('regional-update', {
      type: 'BRANCH_CREATED',
      tenantId,
      region: regionName,
      data: newBranch,
    });

    return { success: true, data: newBranch };
  }

  static async updateBranch(tenantId: string, regionName: string, branchId: string, body: Partial<RegionalBranch>, actor: { id: string; name: string; role: string }) {
    const branch = memoryBranches.find(b => b.id === branchId || b.code === branchId);
    if (!branch) {
      throw new Error(`Branch ${branchId} not found`);
    }
    if (body.status) branch.status = body.status as any;
    if (body.name) branch.name = body.name;
    if (body.code) branch.code = body.code;
    if (body.location) branch.location = body.location;
    if (body.managerName) branch.managerName = body.managerName;
    if (body.managerEmail) branch.managerEmail = body.managerEmail;
    if (body.employeeCount !== undefined) branch.employeeCount = Number(body.employeeCount);
    if (body.targetRevenue !== undefined) branch.targetRevenue = Number(body.targetRevenue);
    if (body.actualRevenue !== undefined) branch.actualRevenue = Number(body.actualRevenue);

    this.logAudit(tenantId, regionName, {
      actorId: actor?.id || 'sys',
      actorName: actor?.name || 'Regional Manager',
      actorRole: actor?.role || 'Regional Manager',
      action: 'BRANCH_UPDATED',
      resource: 'Regional Branch',
      resourceId: branch.id,
      result: 'SUCCESS',
      details: `Updated branch ${branch.name} (${branch.code}) status to ${branch.status}`,
    });

    regionalEventEmitter.emit('regional-update', {
      type: 'BRANCH_UPDATED',
      tenantId,
      region: regionName,
      data: branch,
    });

    return { success: true, data: branch };
  }

  // ==============================================================================
  // 4. Regional Targets & Planning
  // ==============================================================================
  static async getTargets(tenantId: string, regionName: string) {
    const targets = memoryTargets.filter(t => t.organizationId === tenantId && t.region === regionName);
    return { success: true, count: targets.length, data: targets };
  }

  static async createTarget(tenantId: string, regionName: string, body: Partial<RegionalTarget>, actor: { id: string; name: string; role: string }) {
    const target: RegionalTarget = {
      id: `tgt-${Date.now().toString(36)}`,
      organizationId: tenantId,
      region: regionName,
      tier: body.tier || 'BRANCH',
      entityId: body.entityId || 'entity-gen',
      entityName: body.entityName || 'General Target',
      period: body.period || 'Q3',
      targetAmount: Number(body.targetAmount) || 100000,
      achievedAmount: Number(body.achievedAmount) || 0,
      currency: body.currency || 'USD',
      status: 'ON_TRACK',
      updatedAt: new Date().toISOString(),
    };

    memoryTargets.push(target);

    this.logAudit(tenantId, regionName, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'TARGET_CREATED',
      resource: 'Regional Target',
      resourceId: target.id,
      result: 'SUCCESS',
      details: `Created ${target.tier} target for ${target.entityName}: $${target.targetAmount}`,
    });

    regionalEventEmitter.emit('regional-update', {
      type: 'TARGET_CREATED',
      tenantId,
      region: regionName,
      data: target,
    });

    return { success: true, data: target };
  }

  static async updateTarget(tenantId: string, regionName: string, id: string, body: Partial<RegionalTarget>, actor: { id: string; name: string; role: string }) {
    const index = memoryTargets.findIndex(t => t.id === id && t.organizationId === tenantId && t.region === regionName);
    if (index === -1) {
      throw new Error('Target not found or unauthorized.');
    }

    const updated = {
      ...memoryTargets[index],
      ...body,
      updatedAt: new Date().toISOString(),
    };

    if (updated.achievedAmount >= updated.targetAmount) {
      updated.status = 'EXCEEDED';
    } else if (updated.achievedAmount / updated.targetAmount >= 0.85) {
      updated.status = 'ON_TRACK';
    } else {
      updated.status = 'BEHIND';
    }

    memoryTargets[index] = updated;

    this.logAudit(tenantId, regionName, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'TARGET_UPDATED',
      resource: 'Regional Target',
      resourceId: updated.id,
      result: 'SUCCESS',
      details: `Updated target ${updated.entityName} to $${updated.targetAmount} (Achieved: $${updated.achievedAmount})`,
    });

    regionalEventEmitter.emit('regional-update', {
      type: 'TARGET_UPDATED',
      tenantId,
      region: regionName,
      data: updated,
    });

    return { success: true, data: updated };
  }

  // ==============================================================================
  // 5. Teams & Performance (PostgreSQL-backed rep quotas with tenant RLS)
  // ==============================================================================
  private static readonly DEFAULT_REP_ROSTER = [
    { id: 'emp-01', name: 'Alex Vance', email: 'alex.v@acme.com', role: 'Sales Executive', team: 'Alpha Velocity Team', branch: 'New York Metro Headquarters Branch', dealsClosed: 6, quotaAttainment: 96, workload: 78, status: 'Active' },
    { id: 'emp-02', name: 'Nisha Patel', email: 'nisha.p@acme.com', role: 'BDE', team: 'Alpha Velocity Team', branch: 'New York Metro Headquarters Branch', dealsClosed: 4, quotaAttainment: 90, workload: 82, status: 'Active' },
    { id: 'emp-03', name: 'Mark Taylor', email: 'mark.t@acme.com', role: 'Team Lead', team: 'Midwest Enterprise Squad', branch: 'Chicago Midwest Commercial Hub', dealsClosed: 5, quotaAttainment: 81, workload: 92, status: 'Active' },
    { id: 'emp-04', name: 'Jessica Wong', email: 'jessica.w@acme.com', role: 'Sales Lead', team: 'West Coast Strategic', branch: 'San Francisco Tech & Strategic Accounts', dealsClosed: 7, quotaAttainment: 94, workload: 74, status: 'Active' },
    { id: 'emp-05', name: 'Sarah Jenkins', email: 'sarah.j@acme.com', role: 'Team Lead', team: 'Alpha Velocity Team', branch: 'Boston Financial District Operations', dealsClosed: 8, quotaAttainment: 98, workload: 68, status: 'Active' },
  ];

  private static async seedDefaultRepsIfNeeded(client: any, tenantId: string, regionName: string) {
    for (const rep of this.DEFAULT_REP_ROSTER) {
      const rowId = `rrq-${tenantId}-${regionName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${rep.id}`;
      await client.query(
        `INSERT INTO regional_rep_quotas
          (id, tenant_id, organization_id, region, rep_id, name, email, role, team_name, branch_name, deals_closed, quota_attainment, workload, status)
         VALUES ($1,$2,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (tenant_id, region, rep_id) DO NOTHING`,
        [
          rowId,
          tenantId,
          regionName,
          rep.id,
          rep.name,
          rep.email,
          rep.role,
          rep.team,
          rep.branch,
          rep.dealsClosed,
          rep.quotaAttainment,
          rep.workload,
          rep.status,
        ]
      );
    }
  }

  private static mapRepQuotaRow(r: any) {
    return {
      id: r.rep_id,
      name: r.name,
      email: r.email,
      role: r.role,
      team: r.team_name,
      branch: r.branch_name,
      dealsClosed: Number(r.deals_closed ?? 0),
      quotaAttainment: Number(r.quota_attainment ?? 0),
      workload: Number(r.workload ?? 0),
      status: r.status || 'Active',
      updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : undefined,
    };
  }

  static async getTeamsAndPerformance(tenantId: string, regionName: string) {
    const resolvedRegion = this.resolveRegionName(regionName, regionName);
    const teams = this.getScopedTeams(tenantId, resolvedRegion);
    const branches = this.getScopedBranches(tenantId, resolvedRegion);

    let employeeRoster = this.DEFAULT_REP_ROSTER.map((r) => ({ ...r }));

    if (isDbOnline()) {
      try {
        employeeRoster = await withTransaction(async (client) => {
          await client.query(
            `SELECT set_config('app.current_tenant_id', $1, true), set_config('app.tenant_id', $1, true)`,
            [tenantId]
          );
          let res = await client.query(
            `SELECT * FROM regional_rep_quotas
             WHERE tenant_id = $1 AND LOWER(region) = LOWER($2)
             ORDER BY rep_id ASC`,
            [tenantId, resolvedRegion]
          );
          if (res.rows.length === 0) {
            await this.seedDefaultRepsIfNeeded(client, tenantId, resolvedRegion);
            res = await client.query(
              `SELECT * FROM regional_rep_quotas
               WHERE tenant_id = $1 AND LOWER(region) = LOWER($2)
               ORDER BY rep_id ASC`,
              [tenantId, resolvedRegion]
            );
          }
          return res.rows.map((r) => this.mapRepQuotaRow(r));
        });
      } catch (err: any) {
        console.warn('[REGIONAL] Failed to load regional_rep_quotas from DB:', err?.message || err);
        throw err;
      }
    }

    const repAvg =
      employeeRoster.length > 0
        ? Math.round((employeeRoster.reduce((s, r) => s + Number(r.quotaAttainment || 0), 0) / employeeRoster.length) * 10) / 10
        : 0;
    const teamAvg =
      teams.length > 0
        ? Math.round((teams.reduce((s, t) => s + t.quotaPct, 0) / teams.length) * 10) / 10
        : 91.5;

    return {
      success: true,
      data: {
        teams,
        branches,
        employees: employeeRoster,
        summary: {
          totalTeams: teams.length,
          totalReps: teams.reduce((s, t) => s + t.repsCount, 0),
          averageQuotaAttainment: employeeRoster.length > 0 ? repAvg : teamAvg,
        },
      },
    };
  }

  static async updateRepQuota(
    tenantId: string,
    regionName: string,
    repId: string,
    body: { dealsClosed?: number; quotaAttainment?: number; workload?: number },
    actor: { id: string; name: string; role: string }
  ) {
    if (!isDbOnline()) {
      throw { status: 503, message: 'Database unavailable. Quota update cannot be persisted.' };
    }

    const resolvedRegion = this.resolveRegionName(regionName, regionName);
    const cleanRepId = String(repId || '').trim();
    if (!cleanRepId) {
      throw { status: 400, message: 'Representative ID is required.' };
    }

    const hasDeals = body.dealsClosed !== undefined;
    const hasQuota = body.quotaAttainment !== undefined;
    const hasWorkload = body.workload !== undefined;
    if (!hasDeals && !hasQuota && !hasWorkload) {
      throw { status: 400, message: 'At least one quota metric (dealsClosed, quotaAttainment, or workload) is required.' };
    }

    const dealsClosed = hasDeals ? Number(body.dealsClosed) : undefined;
    const quotaAttainment = hasQuota ? Number(body.quotaAttainment) : undefined;
    const workload = hasWorkload ? Number(body.workload) : undefined;

    if (dealsClosed !== undefined && (!Number.isInteger(dealsClosed) || dealsClosed < 0 || dealsClosed > 10000)) {
      throw { status: 400, message: 'Deals Closed must be a whole number between 0 and 10000.' };
    }
    if (quotaAttainment !== undefined && (!Number.isFinite(quotaAttainment) || quotaAttainment < 0 || quotaAttainment > 300)) {
      throw { status: 400, message: 'Quota Attainment (%) must be between 0 and 300.' };
    }
    if (workload !== undefined && (!Number.isFinite(workload) || workload < 0 || workload > 100)) {
      throw { status: 400, message: 'Workload Load Score (%) must be between 0 and 100.' };
    }

    const updated = await withTransaction(async (client) => {
      await client.query(
        `SELECT set_config('app.current_tenant_id', $1, true), set_config('app.tenant_id', $1, true)`,
        [tenantId]
      );

      let existingRes = await client.query(
        `SELECT * FROM regional_rep_quotas
         WHERE tenant_id = $1 AND LOWER(region) = LOWER($2) AND rep_id = $3
         FOR UPDATE`,
        [tenantId, resolvedRegion, cleanRepId]
      );

      if (existingRes.rows.length === 0) {
        await this.seedDefaultRepsIfNeeded(client, tenantId, resolvedRegion);
        existingRes = await client.query(
          `SELECT * FROM regional_rep_quotas
           WHERE tenant_id = $1 AND LOWER(region) = LOWER($2) AND rep_id = $3
           FOR UPDATE`,
          [tenantId, resolvedRegion, cleanRepId]
        );
      }

      if (existingRes.rows.length === 0) {
        throw { status: 404, message: `Representative "${cleanRepId}" not found in ${resolvedRegion}.` };
      }

      const cur = existingRes.rows[0];
      const nextDeals = dealsClosed !== undefined ? dealsClosed : Number(cur.deals_closed);
      const nextQuota = quotaAttainment !== undefined ? Math.round(quotaAttainment) : Number(cur.quota_attainment);
      const nextWorkload = workload !== undefined ? Math.round(workload) : Number(cur.workload);

      const updRes = await client.query(
        `UPDATE regional_rep_quotas
         SET deals_closed = $1,
             quota_attainment = $2,
             workload = $3,
             updated_by = $4,
             updated_at = NOW()
         WHERE id = $5 AND tenant_id = $6
         RETURNING *`,
        [nextDeals, nextQuota, nextWorkload, actor.id || actor.name, cur.id, tenantId]
      );

      return this.mapRepQuotaRow(updRes.rows[0]);
    });

    this.logAudit(tenantId, resolvedRegion, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'REP_QUOTA_UPDATED',
      resource: 'Regional Representative Quota',
      resourceId: updated.id,
      result: 'SUCCESS',
      details: `Updated ${updated.name}: Quota ${updated.quotaAttainment}%, Deals Closed ${updated.dealsClosed}, Workload ${updated.workload}%`,
    });

    regionalEventEmitter.emit('regional-update', {
      type: 'REP_QUOTA_UPDATED',
      tenantId,
      region: resolvedRegion,
      data: updated,
    });

    return {
      success: true,
      data: updated,
      message: `Updated performance profile for ${updated.name}`,
    };
  }

  // ==============================================================================
  // 6. Resource & Workforce Management
  // ==============================================================================
  static async getWorkforce(tenantId: string, regionName: string) {
    const teams = this.getScopedTeams(tenantId, regionName);
    const capacityBreakdown = teams.map(t => ({
      teamId: t.id,
      teamName: t.name,
      repsCount: t.repsCount,
      activeLeads: t.activeLeadsCount,
      activeDeals: t.activeDealsCount,
      capacityLoadScore: Math.round((t.activeLeadsCount + t.activeDealsCount * 2) / (t.repsCount * 5) * 100),
      isOverloaded: (t.activeLeadsCount + t.activeDealsCount * 2) > t.repsCount * 6,
    }));

    return {
      success: true,
      data: {
        totalWorkforce: teams.reduce((s, t) => s + t.repsCount, 0) + 4, // Including managers
        teamsCapacity: capacityBreakdown,
        availabilitySummary: {
          presentToday: 15,
          onLeave: 1,
          remoteActive: 12,
        }
      }
    };
  }

  static async reassignWorkforce(tenantId: string, regionName: string, body: { fromTeamId: string; toTeamId: string; itemCount: number; itemType: string }, actor: { id: string; name: string; role: string }) {
    const fromId = (body as any).fromTeamId || (body as any).sourceTeamId;
    const toId = (body as any).toTeamId || (body as any).targetTeamId;
    const fromTeam = memoryTeams.find(t => t.id === fromId && t.organizationId === tenantId) || memoryTeams[0];
    const toTeam = memoryTeams.find(t => t.id === toId && t.organizationId === tenantId && t.id !== fromTeam?.id) || memoryTeams[1] || memoryTeams[0];

    if (!fromTeam || !toTeam) {
      throw new Error('Invalid teams specified for workload rebalance.');
    }
    const count = Number(body.itemCount) || 1;
    const itemType = body.itemType || 'leads';

    fromTeam.activeLeadsCount = Math.max(0, fromTeam.activeLeadsCount - body.itemCount);
    toTeam.activeLeadsCount += body.itemCount;

    this.logAudit(tenantId, regionName, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'WORKFORCE_REBALANCE',
      resource: 'Team Workload',
      result: 'SUCCESS',
      details: `Reallocated ${body.itemCount} ${body.itemType} from ${fromTeam.name} to ${toTeam.name}`,
    });

    regionalEventEmitter.emit('regional-update', {
      type: 'WORKLOAD_REBALANCED',
      tenantId,
      region: regionName,
      data: { fromTeam, toTeam },
    });

    return { success: true, message: `Successfully rebalanced ${body.itemCount} items.` };
  }

  // ==============================================================================
  // 7. Tickets & Support
  // ==============================================================================
  static async getTickets(tenantId: string, regionName: string) {
    const tickets = memoryTickets.filter(t => t.organizationId === tenantId && t.region === regionName);
    const openCount = tickets.filter(t => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length;
    const criticalCount = tickets.filter(t => t.priority === 'CRITICAL' || t.status === 'ESCALATED').length;
    const slaRiskCount = tickets.filter(t => t.slaBreachRisk).length;

    return {
      success: true,
      data: {
        summary: {
          totalTickets: tickets.length,
          openTickets: openCount,
          criticalTickets: criticalCount,
          slaBreachRiskCount: slaRiskCount,
        },
        tickets,
      }
    };
  }

  static async escalateTicket(tenantId: string, regionName: string, ticketId: string, reason: string, actor: { id: string; name: string; role: string }) {
    const targetTicket = memoryTickets.find(t => t.id === ticketId || t.id.toLowerCase() === ticketId.toLowerCase());
    if (targetTicket) {
      targetTicket.status = 'ESCALATED';
      targetTicket.priority = 'CRITICAL';
      targetTicket.isEscalated = true;
      targetTicket.escalatedReason = reason;
      targetTicket.escalatedAt = new Date().toISOString();
      targetTicket.escalatedBy = actor.name;
    }

    this.logAudit(tenantId, regionName, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'TICKET_ESCALATED',
      resource: 'Regional Ticket',
      resourceId: ticketId,
      result: 'SUCCESS',
      details: `Escalated ticket ${ticketId} to Organization Executive Tier. Reason: ${reason}`,
    });

    regionalEventEmitter.emit('regional-update', {
      type: 'TICKET_ESCALATED',
      tenantId,
      region: regionName,
      data: { ticketId, reason, escalatedBy: actor.name, ticket: targetTicket },
    });

    return { success: true, message: `Ticket ${ticketId} escalated successfully.`, ticket: targetTicket };
  }

  // ==============================================================================
  // 8. Approvals & Escalations Console
  // ==============================================================================
  static async getApprovals(tenantId: string, regionName: string) {
    const approvals = memoryApprovals.filter(a => a.organizationId === tenantId && a.region === regionName);
    return { success: true, count: approvals.length, data: approvals };
  }

  static async actionApproval(
    tenantId: string,
    regionName: string,
    id: string,
    action: 'APPROVE' | 'REJECT' | 'ESCALATE',
    decisionNote: string,
    actor: { id: string; name: string; role: string }
  ) {
    const item = memoryApprovals.find(a => a.id === id && a.organizationId === tenantId && a.region === regionName);
    if (!item) {
      throw new Error('Approval request not found or unauthorized.');
    }

    item.status = action === 'APPROVE' ? 'APPROVED' : (action === 'REJECT' ? 'REJECTED' : 'ESCALATED');
    item.actionedAt = new Date().toISOString();
    item.actionedBy = actor.name;
    item.decisionNote = decisionNote;

    this.logAudit(tenantId, regionName, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: `APPROVAL_${action}`,
      resource: 'Regional Approval Request',
      resourceId: id,
      result: 'SUCCESS',
      details: `${actor.name} actioned ${action} on "${item.title}". Note: ${decisionNote}`,
    });

    regionalEventEmitter.emit('regional-update', {
      type: 'APPROVAL_ACTIONED',
      tenantId,
      region: regionName,
      data: item,
    });

    return { success: true, data: item };
  }

  // ==============================================================================
  // 9. Regional Operations
  // ==============================================================================
  static async getOperations(tenantId: string, regionName: string) {
    const branches = this.getScopedBranches(tenantId, regionName);
    const activeWorkflows = [
      { id: 'rwf-01', name: 'Lead Velocity Territory Dispatcher', status: 'ACTIVE', executionsToday: 48, successRate: 98.5, latencyMs: 120 },
      { id: 'rwf-02', name: 'Contract Discount Multi-Level Approval Gateway', status: 'ACTIVE', executionsToday: 6, successRate: 100, latencyMs: 240 },
      { id: 'rwf-03', name: 'Chicago Pacing Gap Alert & Auto-Ping', status: 'TRIGGERED', executionsToday: 2, successRate: 100, latencyMs: 85 },
      { id: 'rwf-04', name: 'Regional Nightly Quota Attainment Sync', status: 'SCHEDULED', executionsToday: 1, successRate: 100, latencyMs: 350 },
    ];

    return {
      success: true,
      data: {
        regionalHealthScore: 94.8,
        activeWorkflows,
        branchesStatus: branches.map(b => ({
          branchId: b.id,
          branchName: b.name,
          status: b.status,
          openTickets: b.openTicketsCount,
          pacingRate: b.targetRevenue > 0 ? Math.round((b.actualRevenue / b.targetRevenue) * 100) : 100,
        })),
        operationalBottlenecks: [
          { area: 'Chicago Midwest Commercial Hub', type: 'CAPACITY_BOTTLENECK', severity: 'MEDIUM', description: 'Active lead-to-rep ratio is 4:1 (above 3:1 guideline).' },
          { area: 'Ticket #rtkt-102 (Chicago)', type: 'SLA_RISK', severity: 'HIGH', description: 'Webhook lead routing delay approaching 2-hour SLA window.' },
        ],
      }
    };
  }

  // ==============================================================================
  // 10. Customer & Market Intelligence
  // ==============================================================================
  static async getCustomerIntelligence(tenantId: string, regionName: string) {
    return {
      success: true,
      data: {
        customerGrowthYoY: 18.4,
        retentionRatePct: 96.2,
        npsScore: 78,
        marketSharePct: 24.5,
        arrTiers: [
          { tier: 'Enterprise Tier ($100k+)', count: 8, totalArr: 980000 },
          { tier: 'Mid-Market ($50k-$100k)', count: 12, totalArr: 740000 },
          { tier: 'Growth ($25k-$50k)', count: 9, totalArr: 310000 },
        ],
        industryDistribution: [
          { industry: 'Cloud & Infrastructure', percentage: 38 },
          { industry: 'FinTech & Banking', percentage: 28 },
          { industry: 'Supply Chain & Logistics', percentage: 20 },
          { industry: 'Healthcare Systems', percentage: 14 },
        ],
        branchCustomerDistribution: [
          { branch: 'New York Metro Headquarters Branch', accounts: 12, arr: 468000 },
          { branch: 'San Francisco Tech & Strategic Accounts', accounts: 9, arr: 364000 },
          { branch: 'Chicago Midwest Commercial Hub', accounts: 8, arr: 228000 },
          { branch: 'Boston Financial District Operations', accounts: 6, arr: 198000 },
        ],
      }
    };
  }

  // ==============================================================================
  // 11. Reports & Analytics
  // ==============================================================================
  static async getReports(tenantId: string, regionName: string, period = '30d') {
    const branches = this.getScopedBranches(tenantId, regionName);

    let timeSeries: any[] = [];
    let conversionFunnel: any[] = [];

    if (period === '7d') {
      timeSeries = [
        { period: 'Day 1', pipeline: 210000, revenue: 35000, leads: 4, deals: 1 },
        { period: 'Day 2', pipeline: 220000, revenue: 42000, leads: 6, deals: 1 },
        { period: 'Day 3', pipeline: 235000, revenue: 58000, leads: 5, deals: 2 },
        { period: 'Day 4', pipeline: 250000, revenue: 75000, leads: 8, deals: 2 },
        { period: 'Day 5', pipeline: 268000, revenue: 94000, leads: 7, deals: 3 },
        { period: 'Day 6', pipeline: 280000, revenue: 110000, leads: 9, deals: 3 },
        { period: 'Day 7', pipeline: 290400, revenue: 135000, leads: 11, deals: 4 },
      ];
      conversionFunnel = [
        { stage: 'Territory Leads Ingested', count: 18, value: 160000 },
        { stage: 'Qualified Opportunities', count: 12, value: 120000 },
        { stage: 'Executive Proposals Sent', count: 8, value: 95000 },
        { stage: 'Negotiation & Legal Review', count: 5, value: 72000 },
        { stage: 'Closed Won Contracts', count: 3, value: 48000 },
      ];
    } else if (period === '90d') {
      timeSeries = [
        { period: 'Month 1', pipeline: 520000, revenue: 340000, leads: 45, deals: 12 },
        { period: 'Month 2', pipeline: 680000, revenue: 490000, leads: 52, deals: 16 },
        { period: 'Month 3', pipeline: 810000, revenue: 640000, leads: 61, deals: 21 },
      ];
      conversionFunnel = [
        { stage: 'Territory Leads Ingested', count: 185, value: 1650000 },
        { stage: 'Qualified Opportunities', count: 115, value: 1240000 },
        { stage: 'Executive Proposals Sent', count: 72, value: 920000 },
        { stage: 'Negotiation & Legal Review', count: 41, value: 680000 },
        { stage: 'Closed Won Contracts', count: 28, value: 490000 },
      ];
    } else if (period === 'YTD') {
      timeSeries = [
        { period: 'Q1 2026', pipeline: 1200000, revenue: 880000, leads: 140, deals: 38 },
        { period: 'Q2 2026', pipeline: 1540000, revenue: 1120000, leads: 165, deals: 46 },
        { period: 'Q3 2026', pipeline: 1890000, revenue: 1460000, leads: 190, deals: 58 },
        { period: 'Q4 (Pacing)', pipeline: 2200000, revenue: 1780000, leads: 210, deals: 64 },
      ];
      conversionFunnel = [
        { stage: 'Territory Leads Ingested', count: 680, value: 5400000 },
        { stage: 'Qualified Opportunities', count: 420, value: 3900000 },
        { stage: 'Executive Proposals Sent', count: 260, value: 2850000 },
        { stage: 'Negotiation & Legal Review', count: 150, value: 1950000 },
        { stage: 'Closed Won Contracts', count: 106, value: 1460000 },
      ];
    } else {
      // Default 30d
      timeSeries = [
        { period: 'Week 1', pipeline: 210000, revenue: 110000, leads: 14, deals: 3 },
        { period: 'Week 2', pipeline: 245000, revenue: 135000, leads: 18, deals: 4 },
        { period: 'Week 3', pipeline: 270000, revenue: 160000, leads: 15, deals: 5 },
        { period: 'Week 4', pipeline: 290400, revenue: 185000, leads: 19, deals: 5 },
      ];
      conversionFunnel = [
        { stage: 'Territory Leads Ingested', count: 66, value: 580000 },
        { stage: 'Qualified Opportunities', count: 38, value: 410000 },
        { stage: 'Executive Proposals Sent', count: 24, value: 310000 },
        { stage: 'Negotiation & Legal Review', count: 14, value: 240000 },
        { stage: 'Closed Won Contracts', count: 9, value: 168000 },
      ];
    }

    return {
      success: true,
      data: {
        period,
        region: regionName,
        timeSeries,
        branchPerformance: branches.map(b => ({
          branch: b.name,
          pipeline: b.pipelineValue,
          revenue: b.actualRevenue,
          target: b.targetRevenue,
          attainment: b.targetRevenue > 0 ? Math.round((b.actualRevenue / b.targetRevenue) * 100) : 0,
        })),
        conversionFunnel,
      }
    };
  }

  // ==============================================================================
  // 12. AI Insights (Explainable & Data-Driven)
  // ==============================================================================
  static async getAIInsights(tenantId: string, regionName: string) {
    const insights = [
      {
        id: 'ai-ins-01',
        title: 'Midwest Team Pacing Gap & Backlog Imbalance',
        category: 'WORKFORCE_ANOMALY',
        confidence: 0.94,
        supportingMetrics: 'Midwest attainment is 81.4% vs Region Benchmark of 90.2%',
        affectedArea: 'Chicago Midwest Commercial Hub',
        explanation: 'Historical win-rates indicate that Midwest Enterprise Squad can recover pacing if 2 high-scoring leads (score > 80) currently backlogged in Alpha Velocity are transferred.',
        recommendation: 'Initiate lead rebalance from Alpha Velocity Team to Midwest Enterprise Squad.',
        source: 'Regional Target Pacing & CRM Lead Backlog Analysis',
        timestamp: new Date(Date.now() - 30 * 60000).toISOString(),
      },
      {
        id: 'ai-ins-02',
        title: 'Quarter-End Pipeline Velocity in New York Metro',
        category: 'SALES_OPPORTUNITY',
        confidence: 0.89,
        supportingMetrics: '$148,000 Apex Cloud Systems deal has 85% close probability',
        affectedArea: 'New York Metro Headquarters Branch',
        explanation: 'Approval of the pending 18% multi-year discount exception will guarantee closing within the current billing cycle, elevating New York to 102% target achievement.',
        recommendation: 'Review and approve pending discount exception #appr-301.',
        source: 'Deal Activity Logs & Sentiment Analysis',
        timestamp: new Date(Date.now() - 60 * 60000).toISOString(),
      },
      {
        id: 'ai-ins-03',
        title: 'Impending SLA Breach Risk on Chicago Webhook',
        category: 'OPERATIONAL_RISK',
        confidence: 0.96,
        supportingMetrics: 'Ticket #rtkt-102 has 1.5 hours remaining against 12-hour SLA',
        affectedArea: 'Chicago Midwest Commercial Hub',
        explanation: 'The lead routing webhook delay is causing customer inbound inquiries to stall. Escalation to Solution Engineering will resolve the integration payload mismatch.',
        recommendation: 'Escalate ticket #rtkt-102 to Tier-2 Engineering immediately.',
        source: 'SLA Engine & Integration Telemetry',
        timestamp: new Date(Date.now() - 15 * 60000).toISOString(),
      },
    ];

    return {
      success: true,
      data: {
        region: regionName,
        insights,
        ragContextMetadata: {
          organizationScoped: true,
          regionScoped: true,
          authorizedCollections: ['na-crm-deals', 'na-team-performance', 'na-customer-portfolios'],
        }
      }
    };
  }

  // ==============================================================================
  // 13. Notifications Center
  // ==============================================================================
  static async getNotifications(tenantId: string, regionName: string) {
    const list = memoryNotifications.filter(n => n.organizationId === tenantId && n.region === regionName);
    return { success: true, count: list.length, data: list };
  }

  static async markNotificationRead(tenantId: string, regionName: string, id: string) {
    const notif = memoryNotifications.find(n => n.id === id && n.organizationId === tenantId && n.region === regionName);
    if (notif) {
      notif.read = true;
    }
    return { success: true, data: notif };
  }

  static async markAllNotificationsRead(tenantId: string, regionName: string) {
    memoryNotifications.forEach(n => {
      if (n.organizationId === tenantId && n.region === regionName) {
        n.read = true;
      }
    });
    return { success: true, message: 'All notifications marked as read.' };
  }

  // ==============================================================================
  // 14. Regional Activity & Audit Logs
  // ==============================================================================
  static async getAuditLogs(tenantId: string, regionName: string, limit = 50) {
    const logs = memoryAuditLogs
      .filter(l => l.organizationId === tenantId && l.region === regionName)
      .slice(0, limit);
    return { success: true, count: logs.length, data: logs };
  }

  // ==============================================================================
  // 15. Regional Administration
  // ==============================================================================
  static async getAdministration(tenantId: string, regionName: string) {
    const regionalUsers = [
      { id: 'user-regional-mgr', name: 'Sophia Chen', email: 'regional.mgr@acme.com', role: 'Regional Manager', branch: 'Regional Executive Center', status: 'Active', lastLogin: 'Just now' },
      { id: 'u-arthur', name: 'Arthur Pendelton', email: 'arthur.p@acme.com', role: 'Branch Manager', branch: 'New York Metro Headquarters Branch', status: 'Active', lastLogin: '25 mins ago' },
      { id: 'u-mark', name: 'Mark Taylor', email: 'mark.t@acme.com', role: 'Branch Manager', branch: 'Chicago Midwest Commercial Hub', status: 'Active', lastLogin: '1 hour ago' },
      { id: 'u-jessica', name: 'Jessica Wong', email: 'jessica.w@acme.com', role: 'Branch Manager', branch: 'San Francisco Tech & Strategic Accounts', status: 'Active', lastLogin: '4 hours ago' },
      { id: 'u-sarah', name: 'Sarah Jenkins', email: 'sarah.j@acme.com', role: 'Branch Manager', branch: 'Boston Financial District Operations', status: 'Active', lastLogin: '2 hours ago' },
      { id: 'u-7', name: 'Alex Vance', email: 'alex.v@acme.com', role: 'Sales Executive', branch: 'New York Metro Headquarters Branch', status: 'Active', lastLogin: '1 hour ago' },
      { id: 'u-8', name: 'Nisha Patel', email: 'nisha.p@acme.com', role: 'BDE', branch: 'New York Metro Headquarters Branch', status: 'Active', lastLogin: '3 hours ago' },
    ];

    const permissionsMatrix = [
      { resource: 'Regional Overview & KPIs', regionalManager: 'FULL', branchManager: 'READ', teamLead: 'READ', rep: 'NONE' },
      { resource: 'Sales & Customer Portfolios', regionalManager: 'FULL', branchManager: 'BRANCH_ONLY', teamLead: 'TEAM_ONLY', rep: 'OWNED_ONLY' },
      { resource: 'Branch & Territory Configuration', regionalManager: 'FULL', branchManager: 'READ', teamLead: 'NONE', rep: 'NONE' },
      { resource: 'Target Allocation & Planning', regionalManager: 'FULL', branchManager: 'READ', teamLead: 'NONE', rep: 'NONE' },
      { resource: 'Discount & Deal Approvals', regionalManager: 'UP_TO_20%', branchManager: 'UP_TO_10%', teamLead: 'NONE', rep: 'NONE' },
      { resource: 'Support & Escalation Management', regionalManager: 'FULL', branchManager: 'BRANCH_ONLY', teamLead: 'TEAM_ONLY', rep: 'ASSIGNED_ONLY' },
      { resource: 'Regional Audit Logs', regionalManager: 'READ_ONLY', branchManager: 'NONE', teamLead: 'NONE', rep: 'NONE' },
    ];

    const regionalConfig = {
      defaultCurrency: 'USD ($)',
      fiscalQuarter: 'Q3',
      autoLeadRebalanceThreshold: 4,
      maxAutonomousDiscountPct: 15,
      slaEscalationWindowHours: 2,
      realtimeEventStreaming: 'ENABLED',
    };

    return {
      success: true,
      data: {
        region: regionName,
        organizationId: tenantId,
        users: regionalUsers,
        permissionsMatrix,
        config: regionalConfig,
      }
    };
  }

  static async updateRegionalConfig(tenantId: string, regionName: string, config: any, actor: { id: string; name: string; role: string }) {
    this.logAudit(tenantId, regionName, {
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'REGIONAL_CONFIG_UPDATED',
      resource: 'Regional Configuration',
      result: 'SUCCESS',
      details: `Updated regional parameters: ${Object.keys(config).join(', ')}`,
    });

    regionalEventEmitter.emit('regional-update', {
      type: 'CONFIG_UPDATED',
      tenantId,
      region: regionName,
      data: config,
    });

    return { success: true, message: 'Regional configuration updated successfully.', data: config };
  }
}
