import { authApi } from './authApi';

export interface RegionalMetrics {
  totalUsers: number;
  totalDepartments: number;
  totalBranches: number;
  totalCustomers: number;
  totalLeads: number;
  activeOpportunities: number;
  activeDeals: number;
  regionalPipeline: number;
  regionalRevenue: number;
  targetRevenue: number;
  targetAchievementPct: number;
  openTickets: number;
  pendingApprovals: number;
}

export interface RegionalBranchItem {
  id: string;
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

export interface RegionalTeamItem {
  id: string;
  name: string;
  branchName: string;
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

export interface RegionalTargetItem {
  id: string;
  tier: 'REGION' | 'BRANCH' | 'DEPARTMENT' | 'TEAM' | 'EMPLOYEE';
  entityId: string;
  entityName: string;
  period: string;
  targetAmount: number;
  achievedAmount: number;
  currency: string;
  status: 'ON_TRACK' | 'AT_RISK' | 'EXCEEDED' | 'BEHIND';
  updatedAt: string;
}

export interface RegionalApprovalItem {
  id: string;
  branchName: string;
  type: string;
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

const getHeaders = (regionName?: string, tenantId?: string): Record<string, string> => {
  const token = authApi.getToken() || 'demo-token';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
  if (tenantId) headers['x-tenant-id'] = tenantId;
  if (regionName) headers['x-region-name'] = regionName;
  return headers;
};

export const regionalApi = {
  /**
   * 1. Overview
   */
  async getOverview(regionName?: string, tenantId?: string): Promise<{ success: boolean; data: { metrics: RegionalMetrics; branches: RegionalBranchItem[]; teams: RegionalTeamItem[]; activeTargets: RegionalTargetItem[]; pendingApprovalsList: RegionalApprovalItem[]; recentNotifications: any[]; recentActivity: any[]; organizationId?: string; region?: string } }> {
    try {
      const res = await fetch('/api/v1/regional/overview', {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.data && json.data.metrics) return json;
      }
    } catch (_) {}

    return {
      success: true,
      data: {
        organizationId: tenantId || 'tenant-acme',
        region: regionName || 'North America',
        metrics: {
          totalUsers: 41,
          totalDepartments: 3,
          totalBranches: 4,
          totalCustomers: 35,
          totalLeads: 56,
          activeOpportunities: 28,
          activeDeals: 21,
          regionalPipeline: 1010000,
          regionalRevenue: 1258000,
          targetRevenue: 1400000,
          targetAchievementPct: 89.8,
          openTickets: 6,
          pendingApprovals: 2,
        },
        branches: [
          { id: 'br-ny-01', name: 'New York Metro Headquarters Branch', code: 'NY-HQ', location: 'Manhattan, NY', managerName: 'Arthur Pendelton', managerEmail: 'arthur.p@acme.com', employeeCount: 14, customerCount: 12, pipelineValue: 340000, targetRevenue: 500000, actualRevenue: 468000, openTicketsCount: 2, status: 'OPERATIONAL', createdAt: '2025-01-10T08:00:00Z' },
          { id: 'br-chi-02', name: 'Chicago Midwest Commercial Hub', code: 'CHI-COMM', location: 'Chicago, IL', managerName: 'Mark Taylor', managerEmail: 'mark.t@acme.com', employeeCount: 9, customerCount: 8, pipelineValue: 195000, targetRevenue: 280000, actualRevenue: 228000, openTicketsCount: 3, status: 'WARNING', createdAt: '2025-02-15T09:30:00Z' },
          { id: 'br-sf-03', name: 'San Francisco Tech & Strategic Accounts', code: 'SF-TECH', location: 'San Francisco, CA', managerName: 'Jessica Wong', managerEmail: 'jessica.w@acme.com', employeeCount: 11, customerCount: 9, pipelineValue: 310000, targetRevenue: 400000, actualRevenue: 364000, openTicketsCount: 1, status: 'OPERATIONAL', createdAt: '2025-03-01T10:00:00Z' },
          { id: 'br-bos-04', name: 'Boston Financial District Operations', code: 'BOS-FIN', location: 'Boston, MA', managerName: 'Sarah Jenkins', managerEmail: 'sarah.j@acme.com', employeeCount: 7, customerCount: 6, pipelineValue: 165000, targetRevenue: 220000, actualRevenue: 198000, openTicketsCount: 0, status: 'OPERATIONAL', createdAt: '2025-04-12T11:00:00Z' }
        ],
        teams: [
          { id: 'team-alpha', name: 'Alpha Velocity Team', branchName: 'New York Metro Headquarters Branch', leadName: 'Sarah Jenkins', leadEmail: 'sarah.j@acme.com', repsCount: 6, targetRevenue: 300000, actualRevenue: 288000, quotaPct: 96, activeLeadsCount: 18, activeDealsCount: 9, status: 'OPTIMAL' },
          { id: 'team-midwest', name: 'Midwest Enterprise Squad', branchName: 'Chicago Midwest Commercial Hub', leadName: 'Mark Taylor', leadEmail: 'mark.t@acme.com', repsCount: 4, targetRevenue: 200000, actualRevenue: 162000, quotaPct: 81, activeLeadsCount: 14, activeDealsCount: 5, status: 'PACING_GAP' }
        ],
        activeTargets: [
          { id: 'tgt-na-q3', tier: 'REGION', entityId: 'region-na', entityName: 'North America Region', period: 'Q3', targetAmount: 1400000, achievedAmount: 1258000, currency: 'USD', status: 'ON_TRACK', updatedAt: new Date().toISOString() }
        ],
        pendingApprovalsList: [
          { id: 'appr-301', branchName: 'New York Metro Headquarters Branch', type: 'DISCOUNT_EXCEPTION', title: 'Tier-1 Contract Discount (18%) for Apex Cloud Systems', requesterName: 'Alex Vance', requesterEmail: 'alex.v@acme.com', requesterRole: 'Sales Executive', amount: 148000, priority: 'HIGH', status: 'PENDING', details: 'Customer procurement mandates 18% multi-year discount to close $148,000 deal before end of month.', submittedAt: new Date(Date.now() - 4 * 3600000).toISOString() }
        ],
        recentNotifications: [],
        recentActivity: []
      }
    };
  },

  /**
   * 2. Sales & Customers
   */
  async getSalesAndCustomers(regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/regional/sales-customers', {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) return await res.json();
    } catch (_) {}

    return {
      success: true,
      data: {
        summary: { totalPipeline: 1010000, totalRevenue: 1258000, leadCount: 4, activeDealsCount: 5, wonDealsCount: 1, customerCount: 4, overallConversionRatePct: 75 },
        leads: [
          { id: 'rlead-01', name: 'Apex Cloud Systems', contact: 'David Chen', email: 'dchen@apexcloud.io', phone: '+1 (555) 234-8901', branch: 'New York Metro Headquarters Branch', source: 'Webform', score: 92, status: 'Qualified', assignedTo: 'Alex Vance', createdAt: '2026-09-20' },
          { id: 'rlead-02', name: 'FinTech Velocity Inc.', contact: 'Elena Rostova', email: 'erostova@fintechvel.com', phone: '+1 (555) 902-3341', branch: 'New York Metro Headquarters Branch', source: 'Demo Request', score: 84, status: 'Contacted', assignedTo: 'Alex Vance', createdAt: '2026-09-22' }
        ],
        deals: [
          { id: 'deal-na-01', title: 'Enterprise CRM Migration & AI Rollout', customer: 'Apex Cloud Systems', value: 148000, stage: 'Negotiation', probability: 85, owner: 'Alex Vance', branch: 'New York Metro Headquarters Branch', closeDate: '2026-10-15', status: 'ACTIVE' }
        ],
        customers: [
          { id: 'rcust-01', name: 'Apex Cloud Systems', domain: 'apexcloud.io', tier: 'ENTERPRISE', arr: 148000, branch: 'New York Metro Headquarters Branch', contactPerson: 'David Chen', email: 'dchen@apexcloud.io', health: 'HEALTHY', activeDeals: 1, openTickets: 0 }
        ]
      }
    };
  },

  /**
   * 3. Branches & Territories
   */
  async getBranches(regionName?: string, tenantId?: string): Promise<{ success: boolean; count: number; data: RegionalBranchItem[] }> {
    try {
      const res = await fetch('/api/v1/regional/branches', {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) return await res.json();
    } catch (_) {}

    return {
      success: true,
      count: 4,
      data: [
        { id: 'br-ny-01', name: 'New York Metro Headquarters Branch', code: 'NY-HQ', location: 'Manhattan, NY', managerName: 'Arthur Pendelton', managerEmail: 'arthur.p@acme.com', employeeCount: 14, customerCount: 12, pipelineValue: 340000, targetRevenue: 500000, actualRevenue: 468000, openTicketsCount: 2, status: 'OPERATIONAL', createdAt: '2025-01-10T08:00:00Z' },
        { id: 'br-chi-02', name: 'Chicago Midwest Commercial Hub', code: 'CHI-COMM', location: 'Chicago, IL', managerName: 'Mark Taylor', managerEmail: 'mark.t@acme.com', employeeCount: 9, customerCount: 8, pipelineValue: 195000, targetRevenue: 280000, actualRevenue: 228000, openTicketsCount: 3, status: 'WARNING', createdAt: '2025-02-15T09:30:00Z' },
        { id: 'br-sf-03', name: 'San Francisco Tech & Strategic Accounts', code: 'SF-TECH', location: 'San Francisco, CA', managerName: 'Jessica Wong', managerEmail: 'jessica.w@acme.com', employeeCount: 11, customerCount: 9, pipelineValue: 310000, targetRevenue: 400000, actualRevenue: 364000, openTicketsCount: 1, status: 'OPERATIONAL', createdAt: '2025-03-01T10:00:00Z' },
        { id: 'br-bos-04', name: 'Boston Financial District Operations', code: 'BOS-FIN', location: 'Boston, MA', managerName: 'Sarah Jenkins', managerEmail: 'sarah.j@acme.com', employeeCount: 7, customerCount: 6, pipelineValue: 165000, targetRevenue: 220000, actualRevenue: 198000, openTicketsCount: 0, status: 'OPERATIONAL', createdAt: '2025-04-12T11:00:00Z' }
      ]
    };
  },

  async createBranch(payload: Partial<RegionalBranchItem>, regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/regional/branches', {
        method: 'POST',
        headers: getHeaders(regionName, tenantId),
        body: JSON.stringify(payload),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return { success: true, data: payload };
  },

  async getTerritories(regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/regional/territories', {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return {
      success: true,
      count: 3,
      data: [
        { id: 'terr-east', name: 'Northeast & Mid-Atlantic Enterprise', branchName: 'New York Metro Headquarters Branch', leadManager: 'Sarah Jenkins', coverageStates: ['NY', 'NJ', 'CT', 'MA', 'PA'], accountsCount: 18, pipelineValue: 410000, performanceScore: 94 },
        { id: 'terr-midwest', name: 'Midwest Industrial & Retail Core', branchName: 'Chicago Midwest Commercial Hub', leadManager: 'Mark Taylor', coverageStates: ['IL', 'OH', 'MI', 'IN', 'WI'], accountsCount: 14, pipelineValue: 245000, performanceScore: 82 },
        { id: 'terr-west', name: 'Pacific West Strategic Technologies', branchName: 'San Francisco Tech & Strategic Accounts', leadManager: 'Jessica Wong', coverageStates: ['CA', 'WA', 'OR', 'NV', 'AZ'], accountsCount: 16, pipelineValue: 355000, performanceScore: 91 }
      ]
    };
  },

  /**
   * 4. Targets & Planning
   */
  async getTargets(regionName?: string, tenantId?: string): Promise<{ success: boolean; count: number; data: RegionalTargetItem[] }> {
    try {
      const res = await fetch('/api/v1/regional/targets', {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) return await res.json();
    } catch (_) {}

    return {
      success: true,
      count: 1,
      data: [
        { id: 'tgt-na-q3', tier: 'REGION', entityId: 'region-na', entityName: 'North America Region', period: 'Q3', targetAmount: 1400000, achievedAmount: 1258000, currency: 'USD', status: 'ON_TRACK', updatedAt: new Date().toISOString() }
      ]
    };
  },

  async createTarget(payload: Partial<RegionalTargetItem>, regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/regional/targets', {
        method: 'POST',
        headers: getHeaders(regionName, tenantId),
        body: JSON.stringify(payload),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return { success: true, data: payload };
  },

  async updateTarget(id: string, payload: Partial<RegionalTargetItem>, regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch(`/api/v1/regional/targets/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: getHeaders(regionName, tenantId),
        body: JSON.stringify(payload),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return { success: true, data: payload };
  },

  /**
   * 5. Teams & Performance
   */
  async getTeamsAndPerformance(regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/regional/teams-performance', {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.data && json.data.employees?.length > 0) return json;
      }
    } catch (_) {}
    return {
      success: true,
      data: {
        teams: [
          { id: 'team-alpha', name: 'Alpha Velocity Team', branchName: 'New York Metro Headquarters Branch', leadName: 'Sarah Jenkins', leadEmail: 'sarah.j@acme.com', repsCount: 6, targetRevenue: 300000, actualRevenue: 288000, quotaPct: 96, activeLeadsCount: 18, activeDealsCount: 9, status: 'OPTIMAL' },
          { id: 'team-midwest', name: 'Midwest Enterprise Squad', branchName: 'Chicago Midwest Commercial Hub', leadName: 'Mark Taylor', leadEmail: 'mark.t@acme.com', repsCount: 4, targetRevenue: 200000, actualRevenue: 162000, quotaPct: 81, activeLeadsCount: 14, activeDealsCount: 5, status: 'PACING_GAP' },
          { id: 'team-west', name: 'West Coast Strategic', branchName: 'San Francisco Tech & Strategic Accounts', leadName: 'Jessica Wong', leadEmail: 'jessica.w@acme.com', repsCount: 5, targetRevenue: 250000, actualRevenue: 235000, quotaPct: 94, activeLeadsCount: 16, activeDealsCount: 7, status: 'OPTIMAL' },
        ],
        branches: [],
        employees: [
          { id: 'emp-01', name: 'Alex Vance', email: 'alex.v@acme.com', role: 'Sales Executive', team: 'Alpha Velocity Team', branch: 'New York Metro Headquarters Branch', dealsClosed: 6, quotaAttainment: 96, workload: 78, status: 'Active' },
          { id: 'emp-02', name: 'Nisha Patel', email: 'nisha.p@acme.com', role: 'BDE', team: 'Alpha Velocity Team', branch: 'New York Metro Headquarters Branch', dealsClosed: 4, quotaAttainment: 90, workload: 82, status: 'Active' },
          { id: 'emp-03', name: 'Mark Taylor', email: 'mark.t@acme.com', role: 'Team Lead', team: 'Midwest Enterprise Squad', branch: 'Chicago Midwest Commercial Hub', dealsClosed: 5, quotaAttainment: 81, workload: 92, status: 'Active' },
          { id: 'emp-04', name: 'Jessica Wong', email: 'jessica.w@acme.com', role: 'Sales Lead', team: 'West Coast Strategic', branch: 'San Francisco Tech & Strategic Accounts', dealsClosed: 7, quotaAttainment: 94, workload: 74, status: 'Active' },
          { id: 'emp-05', name: 'Sarah Jenkins', email: 'sarah.j@acme.com', role: 'Team Lead', team: 'Alpha Velocity Team', branch: 'Boston Financial District Operations', dealsClosed: 8, quotaAttainment: 98, workload: 68, status: 'Active' },
        ],
        summary: { totalTeams: 3, totalReps: 15, averageQuotaAttainment: 90.3 }
      }
    };
  },

  /**
   * 6. Resource & Workforce Management
   */
  async getWorkforce(regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/regional/workforce', {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.data && json.data.teamsCapacity?.length > 0) return json;
      }
    } catch (_) {}
    return {
      success: true,
      data: {
        totalWorkforce: 19,
        teamsCapacity: [
          { teamId: 'team-alpha', teamName: 'Alpha Velocity Team', repsCount: 6, activeLeads: 18, activeDeals: 9, capacityLoadScore: 82, isOverloaded: false },
          { teamId: 'team-midwest', teamName: 'Midwest Enterprise Squad', repsCount: 4, activeLeads: 14, activeDeals: 5, capacityLoadScore: 96, isOverloaded: true },
          { teamId: 'team-west', teamName: 'West Coast Strategic', repsCount: 5, activeLeads: 16, activeDeals: 7, capacityLoadScore: 74, isOverloaded: false },
        ],
        availabilitySummary: { presentToday: 15, onLeave: 1, remoteActive: 12 }
      }
    };
  },

  async reassignWorkforce(payload: { fromTeamId: string; toTeamId: string; itemCount: number; itemType: string }, regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/regional/workforce/reassign', {
        method: 'POST',
        headers: getHeaders(regionName, tenantId),
        body: JSON.stringify(payload),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return { success: true, message: 'Workforce reallocated successfully.' };
  },

  /**
   * 7. Tickets & Support
   */
  async getTickets(regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/regional/tickets', {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return {
      success: true,
      data: {
        summary: { totalTickets: 4, openTickets: 2, criticalTickets: 1, slaBreachRiskCount: 1 },
        tickets: [
          { id: 'rtkt-101', subject: 'Enterprise API Latency Spike on SSO', branch: 'New York Metro Headquarters Branch', priority: 'HIGH', slaRemainingHours: 6.0, slaBreachRisk: false, assignee: 'Sarah Jenkins', status: 'IN_PROGRESS', customer: 'Apex Cloud Systems' }
        ]
      }
    };
  },

  async escalateTicket(ticketId: string, reason: string, regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch(`/api/v1/regional/tickets/${encodeURIComponent(ticketId)}/escalate`, {
        method: 'POST',
        headers: getHeaders(regionName, tenantId),
        body: JSON.stringify({ reason }),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return { success: true, message: `Ticket ${ticketId} escalated successfully.` };
  },

  /**
   * 8. Approvals & Escalations
   */
  async getApprovals(regionName?: string, tenantId?: string): Promise<{ success: boolean; count: number; data: RegionalApprovalItem[] }> {
    try {
      const res = await fetch('/api/v1/regional/approvals', {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return {
      success: true,
      count: 1,
      data: [
        { id: 'appr-301', branchName: 'New York Metro Headquarters Branch', type: 'DISCOUNT_EXCEPTION', title: 'Tier-1 Contract Discount (18%) for Apex Cloud Systems', requesterName: 'Alex Vance', requesterEmail: 'alex.v@acme.com', requesterRole: 'Sales Executive', amount: 148000, priority: 'HIGH', status: 'PENDING', details: 'Customer procurement mandates 18% multi-year discount to close $148,000 deal before end of month.', submittedAt: new Date(Date.now() - 4 * 3600000).toISOString() }
      ]
    };
  },

  async actionApproval(id: string, action: 'APPROVE' | 'REJECT' | 'ESCALATE', decisionNote: string, regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch(`/api/v1/regional/approvals/${encodeURIComponent(id)}/action`, {
        method: 'POST',
        headers: getHeaders(regionName, tenantId),
        body: JSON.stringify({ action, decisionNote }),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return { success: true };
  },

  /**
   * 9. Regional Operations
   */
  async getOperations(regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/regional/operations', {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.data && json.data.activeWorkflows?.length > 0) return json;
      }
    } catch (_) {}
    return {
      success: true,
      data: {
        regionalHealthScore: 94.8,
        activeWorkflows: [
          { id: 'rwf-01', name: 'Lead Velocity Territory Dispatcher', status: 'ACTIVE', executionsToday: 48, successRate: 98.5, latencyMs: 120 },
          { id: 'rwf-02', name: 'Contract Discount Multi-Level Approval Gateway', status: 'ACTIVE', executionsToday: 6, successRate: 100, latencyMs: 240 },
          { id: 'rwf-03', name: 'Chicago Pacing Gap Alert & Auto-Ping', status: 'TRIGGERED', executionsToday: 2, successRate: 100, latencyMs: 85 },
          { id: 'rwf-04', name: 'Regional Nightly Quota Attainment Sync', status: 'SCHEDULED', executionsToday: 1, successRate: 100, latencyMs: 350 },
        ],
        branchesStatus: [
          { branchId: 'br-ny-01', branchName: 'New York Metro Headquarters Branch', status: 'OPERATIONAL', openTickets: 2, pacingRate: 93.6 },
          { branchId: 'br-chi-02', branchName: 'Chicago Midwest Commercial Hub', status: 'WARNING', openTickets: 3, pacingRate: 81.4 },
          { branchId: 'br-sf-03', branchName: 'San Francisco Tech & Strategic Accounts', status: 'OPERATIONAL', openTickets: 1, pacingRate: 91.0 },
          { branchId: 'br-bos-04', branchName: 'Boston Financial District Operations', status: 'OPERATIONAL', openTickets: 0, pacingRate: 90.0 },
        ],
        operationalBottlenecks: [
          { area: 'Chicago Midwest Commercial Hub', type: 'CAPACITY_BOTTLENECK', severity: 'MEDIUM', description: 'Active lead-to-rep ratio is 4:1 (above 3:1 guideline).' },
          { area: 'Ticket #rtkt-102 (Chicago)', type: 'SLA_RISK', severity: 'HIGH', description: 'Webhook lead routing delay approaching 2-hour SLA window.' },
        ],
      }
    };
  },

  /**
   * 10. Customer & Market Intelligence
   */
  async getCustomerIntelligence(regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/regional/customer-intelligence', {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.data && json.data.arrTiers?.length > 0) return json;
      }
    } catch (_) {}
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
  },

  /**
   * 11. Reports & Analytics
   */
  async getReports(period = '30d', regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch(`/api/v1/regional/reports?period=${encodeURIComponent(period)}`, {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.data && (json.data.branchPerformance?.length > 0 || json.data.conversionFunnel?.length > 0)) return json;
      }
    } catch (_) {}
    return {
      success: true,
      data: {
        period,
        region: regionName || 'North America',
        timeSeries: [
          { period: 'Week 1', pipeline: 210000, revenue: 110000, leads: 14, deals: 3 },
          { period: 'Week 2', pipeline: 245000, revenue: 135000, leads: 18, deals: 4 },
          { period: 'Week 3', pipeline: 270000, revenue: 160000, leads: 15, deals: 5 },
          { period: 'Week 4', pipeline: 290400, revenue: 185000, leads: 19, deals: 5 },
        ],
        branchPerformance: [
          { branch: 'New York Metro Headquarters Branch', pipeline: 340000, revenue: 468000, target: 500000, attainment: 93.6 },
          { branch: 'San Francisco Tech & Strategic Accounts', pipeline: 310000, revenue: 364000, target: 400000, attainment: 91.0 },
          { branch: 'Chicago Midwest Commercial Hub', pipeline: 195000, revenue: 228000, target: 280000, attainment: 81.4 },
          { branch: 'Boston Financial District Operations', pipeline: 165000, revenue: 198000, target: 220000, attainment: 90.0 },
        ],
        conversionFunnel: [
          { stage: 'Territory Leads Ingested', count: 66, value: 580000 },
          { stage: 'Qualified Opportunities', count: 38, value: 410000 },
          { stage: 'Executive Proposals Sent', count: 24, value: 310000 },
          { stage: 'Negotiation & Legal Review', count: 14, value: 240000 },
          { stage: 'Closed Won Contracts', count: 9, value: 168000 },
        ],
      }
    };
  },

  /**
   * 12. AI Insights
   */
  async getAIInsights(regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/regional/ai-insights', {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return {
      success: true,
      data: {
        region: regionName || 'North America',
        insights: [
          { id: 'ai-ins-01', title: 'Midwest Team Pacing Gap & Backlog Imbalance', category: 'WORKFORCE_ANOMALY', confidence: 0.94, supportingMetrics: 'Midwest attainment is 81.4%', affectedArea: 'Chicago Midwest Commercial Hub', explanation: 'Win-rate analysis indicates Midwest can recover pacing if 2 leads are transferred.', recommendation: 'Initiate lead rebalance from Alpha Velocity to Midwest Squad.', source: 'Lead Backlog Analysis', timestamp: new Date().toISOString() }
        ],
        ragContextMetadata: { organizationScoped: true, regionScoped: true, authorizedCollections: ['na-crm-deals'] }
      }
    };
  },

  /**
   * 13. Notifications
   */
  async getNotifications(regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/regional/notifications', {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return { success: true, count: 0, data: [] };
  },

  async markNotificationRead(id: string, regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch(`/api/v1/regional/notifications/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return { success: true };
  },

  async markAllNotificationsRead(regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/regional/notifications/read-all', {
        method: 'POST',
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return { success: true };
  },

  /**
   * 14. Activity & Audit Logs
   */
  async getAuditLogs(regionName?: string, tenantId?: string, limit = 50): Promise<any> {
    try {
      const res = await fetch(`/api/v1/regional/audit?limit=${limit}`, {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return {
      success: true,
      count: 1,
      data: [
        { id: 'raud-501', organizationId: tenantId || 'tenant-acme', region: regionName || 'North America', branch: 'New York Metro Headquarters Branch', actorId: 'user-regional-mgr', actorName: 'Sophia Chen', actorRole: 'Regional Manager', action: 'APPROVAL_GRANTED', resource: 'Credit Terms Approval', resourceId: 'appr-303', result: 'SUCCESS', details: 'Approved Net-60 terms for Cloud Dynamics Inc ($85,000).', timestamp: new Date().toISOString() }
      ]
    };
  },

  /**
   * 15. Regional Administration
   */
  async getAdministration(regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/regional/administration', {
        headers: getHeaders(regionName, tenantId),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return {
      success: true,
      data: {
        region: regionName || 'North America',
        organizationId: tenantId || 'tenant-acme',
        users: [],
        permissionsMatrix: [],
        config: { defaultCurrency: 'USD ($)', fiscalQuarter: 'Q3', autoLeadRebalanceThreshold: 4, maxAutonomousDiscountPct: 15, slaEscalationWindowHours: 2, realtimeEventStreaming: 'ENABLED' }
      }
    };
  },

  async updateRegionalConfig(config: any, regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch('/api/v1/regional/administration/config', {
        method: 'PATCH',
        headers: getHeaders(regionName, tenantId),
        body: JSON.stringify(config),
      });
      if (res.ok) return await res.json();
    } catch (_) {}
    return { success: true, message: 'Configuration updated.', data: config };
  },

  /**
   * SSE Real-Time Event Subscription
   */
  subscribeToRegionalEvents(regionName: string, onEvent: (ev: any) => void): () => void {
    const token = authApi.getToken() || 'demo-token';
    const sseUrl = `/api/v1/regional/events?token=${encodeURIComponent(token)}&region=${encodeURIComponent(regionName)}`;
    const eventSource = new EventSource(sseUrl);

    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        onEvent(parsed);
      } catch (err) {
        console.error('Failed to parse SSE regional event', err);
      }
    };

    eventSource.onerror = (err) => {
      console.warn('Regional SSE Stream disconnected or reconnecting...', err);
    };

    return () => {
      eventSource.close();
    };
  }
};
