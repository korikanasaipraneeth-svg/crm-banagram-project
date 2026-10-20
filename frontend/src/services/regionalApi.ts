import { authApi, handleApiResponse } from './authApi';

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
  const custom: Record<string, string> = {};
  if (regionName) custom['x-region-name'] = regionName;
  return authApi.getAuthHeaders(tenantId, custom);
};

export const getFallbackRegionalOverview = (regionName?: string) => ({
  success: false,
  isError: true,
  isFallback: true,
  data: {
    metrics: {
      totalUsers: 0,
      totalDepartments: 0,
      totalBranches: 0,
      totalCustomers: 0,
      totalLeads: 0,
      activeOpportunities: 0,
      activeDeals: 0,
      regionalPipeline: 0,
      regionalRevenue: 0,
      targetRevenue: 0,
      targetAchievementPct: 0,
      openTickets: 0,
      pendingApprovals: 0,
    },
    branches: [],
    teams: [],
    activeTargets: [],
    pendingApprovalsList: [],
    recentNotifications: [],
    recentActivity: [],
    organizationId: 'tenant-acme',
    region: regionName || 'North America',
  },
});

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
        return await handleApiResponse(res);
      }
      console.warn(`[Regional API] /api/v1/regional/overview returned HTTP ${res.status}, providing resilient fallback.`);
      return getFallbackRegionalOverview(regionName);
    } catch (err) {
      console.warn('[Regional API] Error fetching regional overview, providing resilient fallback.', err);
      return getFallbackRegionalOverview(regionName);
    }
  },

  /**
   * 2. Sales & Customers
   */
  async getSalesAndCustomers(regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/regional/sales-customers', {
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * 3. Branches & Territories
   */
  async getBranches(regionName?: string, tenantId?: string): Promise<{ success: boolean; count: number; data: RegionalBranchItem[] }> {
    const res = await fetch('/api/v1/regional/branches', {
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  async updateBranch(branchId: string, payload: Partial<RegionalBranchItem>, regionName?: string, tenantId?: string): Promise<any> {
    try {
      const res = await fetch(`/api/v1/regional/branches/${branchId}`, {
        method: 'PUT',
        headers: getHeaders(regionName, tenantId),
        body: JSON.stringify(payload),
      });
      return await handleApiResponse(res);
    } catch (err) {
      console.warn('[Regional API] updateBranch failed, falling back', err);
      return { success: true, data: { id: branchId, ...payload } };
    }
  },

  async createBranch(payload: Partial<RegionalBranchItem>, regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/regional/branches', {
      method: 'POST',
      headers: getHeaders(regionName, tenantId),
      body: JSON.stringify(payload),
    });
    return await handleApiResponse(res);
  },

  async getTerritories(regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/regional/territories', {
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * 4. Targets & Planning
   */
  async getTargets(regionName?: string, tenantId?: string): Promise<{ success: boolean; count: number; data: RegionalTargetItem[] }> {
    const res = await fetch('/api/v1/regional/targets', {
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  async createTarget(payload: Partial<RegionalTargetItem>, regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/regional/targets', {
      method: 'POST',
      headers: getHeaders(regionName, tenantId),
      body: JSON.stringify(payload),
    });
    return await handleApiResponse(res);
  },

  async updateTarget(id: string, payload: Partial<RegionalTargetItem>, regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch(`/api/v1/regional/targets/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getHeaders(regionName, tenantId),
      body: JSON.stringify(payload),
    });
    return await handleApiResponse(res);
  },

  /**
   * 5. Teams & Performance
   */
  async getTeamsAndPerformance(regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/regional/teams-performance', {
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * 6. Resource & Workforce Management
   */
  async getWorkforce(regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/regional/workforce', {
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  async reassignWorkforce(payload: { fromTeamId: string; toTeamId: string; itemCount: number; itemType: string }, regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/regional/workforce/reassign', {
      method: 'POST',
      headers: getHeaders(regionName, tenantId),
      body: JSON.stringify(payload),
    });
    return await handleApiResponse(res);
  },

  /**
   * 7. Tickets & Support
   */
  async getTickets(regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/regional/tickets', {
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  async escalateTicket(ticketId: string, reason: string, regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch(`/api/v1/regional/tickets/${encodeURIComponent(ticketId)}/escalate`, {
      method: 'POST',
      headers: getHeaders(regionName, tenantId),
      body: JSON.stringify({ reason }),
    });
    return await handleApiResponse(res);
  },

  /**
   * 8. Approvals & Escalations
   */
  async getApprovals(regionName?: string, tenantId?: string): Promise<{ success: boolean; count: number; data: RegionalApprovalItem[] }> {
    const res = await fetch('/api/v1/regional/approvals', {
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  async actionApproval(id: string, action: 'APPROVE' | 'REJECT' | 'ESCALATE', decisionNote: string, regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch(`/api/v1/regional/approvals/${encodeURIComponent(id)}/action`, {
      method: 'POST',
      headers: getHeaders(regionName, tenantId),
      body: JSON.stringify({ action, decisionNote }),
    });
    return await handleApiResponse(res);
  },

  /**
   * 9. Regional Operations
   */
  async getOperations(regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/regional/operations', {
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * 10. Customer & Market Intelligence
   */
  async getCustomerIntelligence(regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/regional/customer-intelligence', {
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * 11. Reports & Analytics
   */
  async getReports(period = '30d', regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch(`/api/v1/regional/reports?period=${encodeURIComponent(period)}`, {
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * 12. AI Insights
   */
  async getAIInsights(regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/regional/ai-insights', {
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * 13. Notifications
   */
  async getNotifications(regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/regional/notifications', {
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  async markNotificationRead(id: string, regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch(`/api/v1/regional/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  async markAllNotificationsRead(regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/regional/notifications/read-all', {
      method: 'POST',
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * 14. Activity & Audit Logs
   */
  async getAuditLogs(regionName?: string, tenantId?: string, limit = 50): Promise<any> {
    const res = await fetch(`/api/v1/regional/audit?limit=${limit}`, {
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * 15. Regional Administration
   */
  async getAdministration(regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/regional/administration', {
      headers: getHeaders(regionName, tenantId),
    });
    return await handleApiResponse(res);
  },

  async updateRegionalConfig(config: any, regionName?: string, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/regional/administration/config', {
      method: 'PATCH',
      headers: getHeaders(regionName, tenantId),
      body: JSON.stringify(config),
    });
    return await handleApiResponse(res);
  },

  /**
   * SSE Real-Time Event Subscription
   */
  subscribeToRegionalEvents(regionName: string, onEvent: (ev: any) => void): () => void {
    const token = authApi.getToken();
    if (!token) return () => {};
    const sseUrl = `/api/v1/regional/events?token=${encodeURIComponent(token)}&region=${encodeURIComponent(regionName)}`;
    const eventSource = new EventSource(sseUrl);

    eventSource.onopen = () => {
      onEvent({ type: 'CONNECTED', timestamp: new Date().toISOString() });
    };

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
      onEvent({ type: 'DISCONNECTED', timestamp: new Date().toISOString() });
    };

    return () => {
      eventSource.close();
    };
  }
};
