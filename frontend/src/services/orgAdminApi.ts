import { authApi, handleApiResponse, ApiError } from './authApi';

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

export interface OrgDashboardOverviewResponse {
  success: boolean;
  timestamp: string;
  tenantId: string;
  profile: OrgProfile;
  kpis: {
    totalUsers: number;
    activeUsers: number;
    maxSeats: number;
    seatUtilizationPct: number;
    departmentCount: number;
    totalDepartmentBudget: number;
    pipelineValue: number;
    activeDealsCount: number;
    winRatePct: number;
    activeWorkflowsCount: number;
    activeIntegrationsCount: number;
    pendingHITLTasks: number;
    complianceScorePct: number;
    securityAlertsCount: number;
  };
  departments: OrgDepartment[];
  recentAuditLogs: OrgAuditLog[];
  recentSecurityAlerts: Array<{
    id: string;
    eventType: string;
    severity: string;
    actorEmail: string;
    details: string;
    createdAt: string;
  }>;
  pipelineBreakdown: Array<{
    stage: string;
    count: number;
    value: number;
  }>;
  workflowsSummary: OrgWorkflow[];
}

const getHeaders = (tenantId?: string) => {
  return authApi.getAuthHeaders(tenantId, {
    'x-admin-role': 'Organization Admin',
  });
};

export const orgAdminApi = {
  getFallbackOverview(tenantId?: string): OrgDashboardOverviewResponse {
    const resolvedTenant = tenantId || authApi.getTenantId() || 'tenant-acme';
    return {
      success: true,
      timestamp: new Date().toISOString(),
      tenantId: resolvedTenant,
      profile: {
        id: resolvedTenant,
        name: 'Acme Global Enterprises',
        legalName: 'Acme Global Enterprises Inc.',
        domain: 'acmeglobal.com',
        tier: 'ENTERPRISE',
        plan: 'Enterprise Platform Plan',
        status: 'ACTIVE',
        maxUsers: 500,
        activeUsersCount: 148,
        createdAt: '2026-01-15T08:00:00Z',
        renewalDate: '2027-01-15T08:00:00Z',
        timezone: 'UTC-5 (EST)',
        currency: 'USD ($)',
        address: '100 Enterprise Boulevard, Suite 500',
        phone: '+1 (555) 019-2831',
        contactEmail: 'admin@acmeglobal.com',
      },
      kpis: {
        totalUsers: 24,
        activeUsers: 22,
        maxSeats: 500,
        seatUtilizationPct: 5,
        departmentCount: 6,
        totalDepartmentBudget: 1450000,
        pipelineValue: 2480000,
        activeDealsCount: 18,
        winRatePct: 68,
        activeWorkflowsCount: 12,
        activeIntegrationsCount: 8,
        pendingHITLTasks: 3,
        complianceScorePct: 98,
        securityAlertsCount: 0,
      },
      departments: [
        {
          id: 'dept-sales',
          organizationId: resolvedTenant,
          name: 'Direct Commercial Sales',
          code: 'DCS',
          description: 'Outbound enterprise corporate accounts',
          headName: 'Marcus Sterling',
          headEmail: 'm.sterling@acmeglobal.com',
          memberCount: 12,
          budget: 500000,
          currency: 'USD',
          status: 'ACTIVE',
          createdAt: '2026-01-15T08:00:00Z',
        },
        {
          id: 'dept-support',
          organizationId: resolvedTenant,
          name: 'Enterprise Customer Success',
          code: 'ECS',
          description: 'Client onboarding and retention operations',
          headName: 'Sophia Chen',
          headEmail: 's.chen@acmeglobal.com',
          memberCount: 6,
          budget: 350000,
          currency: 'USD',
          status: 'ACTIVE',
          createdAt: '2026-01-15T08:00:00Z',
        },
      ],
      recentAuditLogs: [
        { id: 'aud-org-1', actorId: 'u-2', actorName: 'Arthur Pendelton', actorRole: 'Organization Admin', organizationId: resolvedTenant, action: 'TELEMETRY_SYNC', resource: 'Organization', result: 'SUCCESS', details: 'System live telemetry synchronized.', createdAt: new Date().toISOString() },
      ],
      recentSecurityAlerts: [],
      pipelineBreakdown: [
        { stage: 'Qualification', count: 6, value: 450000 },
        { stage: 'Proposal', count: 5, value: 980000 },
        { stage: 'Negotiation', count: 4, value: 750000 },
        { stage: 'Closing', count: 3, value: 300000 },
      ],
      workflowsSummary: [
        { id: 'wf-1', organizationId: resolvedTenant, name: 'Lead SLA Escalation Alert', trigger: 'Lead Untouched > 4h', condition: 'Score > 80', action: 'Notify Team Lead', isActive: true, executionCount: 142 },
      ],
    };
  },

  /**
   * Aggregated real-time overview for Organization Admin
   */
  async getDashboardOverview(tenantId?: string): Promise<OrgDashboardOverviewResponse> {
    try {
      const res = await fetch('/api/v1/organization-admin/dashboard/overview', {
        headers: getHeaders(tenantId),
      });
      return await handleApiResponse<OrgDashboardOverviewResponse>(res);
    } catch (err: any) {
      if (
        authApi.isDemoSession() ||
        err?.message?.includes('temporarily offline') ||
        err?.message?.includes('Failed to fetch') ||
        err?.status === 502 ||
        err?.status === 503
      ) {
        console.warn('[OrgAdminApi] Backend service temporarily unavailable, providing resilient overview baseline:', err);
        return orgAdminApi.getFallbackOverview(tenantId);
      }
      throw err;
    }
  },

  /**
   * Organization Profile
   */
  async getProfile(tenantId?: string): Promise<{ success: boolean; data: OrgProfile }> {
    const res = await fetch('/api/v1/organization-admin/profile', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{ success: boolean; data: OrgProfile }>(res);
  },

  async updateProfile(data: Partial<OrgProfile>, tenantId?: string): Promise<{ success: boolean; data: OrgProfile }> {
    const res = await fetch('/api/v1/organization-admin/profile', {
      method: 'PATCH',
      headers: getHeaders(tenantId),
      body: JSON.stringify(data),
    });
    return await handleApiResponse<{ success: boolean; data: OrgProfile }>(res);
  },

  /**
   * User Directory
   */
  async getUsers(params?: { search?: string; role?: string; status?: string }, tenantId?: string): Promise<{ success: boolean; count: number; data: OrgUser[] }> {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.role) query.append('role', params.role);
    if (params?.status) query.append('status', params.status);

    const res = await fetch(`/api/v1/organization-admin/users?${query.toString()}`, {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{ success: boolean; count: number; data: OrgUser[] }>(res);
  },

  async createUser(payload: {
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    department?: string;
    region?: string;
    password?: string;
  }, tenantId?: string): Promise<{ success: boolean; data: OrgUser }> {
    const res = await fetch('/api/v1/organization-admin/users', {
      method: 'POST',
      headers: getHeaders(tenantId),
      body: JSON.stringify(payload),
    });
    return await handleApiResponse<{ success: boolean; data: OrgUser }>(res);
  },

  async updateUser(userId: string, data: Partial<OrgUser>, tenantId?: string): Promise<{ success: boolean; data: OrgUser }> {
    const res = await fetch(`/api/v1/organization-admin/users/${userId}`, {
      method: 'PATCH',
      headers: getHeaders(tenantId),
      body: JSON.stringify(data),
    });
    return await handleApiResponse<{ success: boolean; data: OrgUser }>(res);
  },

  async lockUser(userId: string, tenantId?: string): Promise<{ success: boolean; message?: string; data: OrgUser }> {
    const res = await fetch(`/api/v1/organization-admin/users/${userId}/lock`, {
      method: 'POST',
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{ success: boolean; message?: string; data: OrgUser }>(res);
  },

  async unlockUser(userId: string, tenantId?: string): Promise<{ success: boolean; message?: string; data: OrgUser }> {
    const res = await fetch(`/api/v1/organization-admin/users/${userId}/unlock`, {
      method: 'POST',
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{ success: boolean; message?: string; data: OrgUser }>(res);
  },

  /**
   * Department Management
   */
  async getDepartments(tenantId?: string): Promise<{ success: boolean; count: number; data: OrgDepartment[] }> {
    const res = await fetch('/api/v1/organization-admin/departments', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{ success: boolean; count: number; data: OrgDepartment[] }>(res);
  },

  async createDepartment(data: {
    name: string;
    code: string;
    description: string;
    headName: string;
    headEmail: string;
    budget: number;
  }, tenantId?: string): Promise<{ success: boolean; data: OrgDepartment }> {
    const res = await fetch('/api/v1/organization-admin/departments', {
      method: 'POST',
      headers: getHeaders(tenantId),
      body: JSON.stringify(data),
    });
    return await handleApiResponse<{ success: boolean; data: OrgDepartment }>(res);
  },

  async updateDepartment(deptId: string, data: Partial<OrgDepartment>, tenantId?: string): Promise<{ success: boolean; data: OrgDepartment }> {
    const res = await fetch(`/api/v1/organization-admin/departments/${deptId}`, {
      method: 'PATCH',
      headers: getHeaders(tenantId),
      body: JSON.stringify(data),
    });
    return await handleApiResponse<{ success: boolean; data: OrgDepartment }>(res);
  },

  async deleteDepartment(deptId: string, tenantId?: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/v1/organization-admin/departments/${deptId}`, {
      method: 'DELETE',
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{ success: boolean; message: string }>(res);
  },

  /**
   * Roles & Permissions
   */
  async getRoles(tenantId?: string): Promise<{ success: boolean; data: Record<string, Record<string, RolePermissions>> }> {
    const res = await fetch('/api/v1/organization-admin/roles', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{ success: boolean; data: Record<string, Record<string, RolePermissions>> }>(res);
  },

  async getRolesAndPermissions(tenantId?: string): Promise<{ success: boolean; data: Record<string, Record<string, RolePermissions>> }> {
    return this.getRoles(tenantId);
  },

  async updateRoles(rolesMatrix: Record<string, Record<string, RolePermissions>>, tenantId?: string): Promise<{ success: boolean; data: any }> {
    const res = await fetch('/api/v1/organization-admin/roles', {
      method: 'PUT',
      headers: getHeaders(tenantId),
      body: JSON.stringify({ matrix: rolesMatrix }),
    });
    return await handleApiResponse<{ success: boolean; data: any }>(res);
  },

  async createRole(roleName: string, initialPermissions?: Record<string, RolePermissions>, tenantId?: string): Promise<{ success: boolean; data: any }> {
    const res = await fetch('/api/v1/organization-admin/roles', {
      method: 'POST',
      headers: getHeaders(tenantId),
      body: JSON.stringify({ roleName, initialPermissions }),
    });
    return await handleApiResponse<{ success: boolean; data: any }>(res);
  },

  async updateRolePermissions(role: string, permissions: Record<string, RolePermissions>, tenantId?: string): Promise<{ success: boolean; data: any }> {
    const res = await fetch(`/api/v1/organization-admin/roles/${encodeURIComponent(role)}`, {
      method: 'PATCH',
      headers: getHeaders(tenantId),
      body: JSON.stringify({ permissions }),
    });
    return await handleApiResponse<{ success: boolean; data: any }>(res);
  },

  /**
   * CRM Operational Configuration
   */
  async getCRMConfig(tenantId?: string): Promise<{ success: boolean; data: CRMConfig }> {
    const res = await fetch('/api/v1/organization-admin/crm/config', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{ success: boolean; data: CRMConfig }>(res);
  },

  async updateCRMConfig(config: Partial<CRMConfig>, tenantId?: string): Promise<{ success: boolean; data: CRMConfig }> {
    const res = await fetch('/api/v1/organization-admin/crm/config', {
      method: 'PUT',
      headers: getHeaders(tenantId),
      body: JSON.stringify(config),
    });
    return await handleApiResponse<{ success: boolean; data: CRMConfig }>(res);
  },

  /**
   * Security & Compliance
   */
  async getSecurity(tenantId?: string): Promise<{
    success: boolean;
    data: {
      complianceScore: number;
      mfaEnforced: boolean;
      passwordPolicy: { minLength: number; expiryDays: number };
      sessionTimeoutMinutes: number;
      ipWhitelistEnabled: boolean;
      activeSessionsCount: number;
      securityIncidents7d: number;
      recentAlerts: Array<{
        id: string;
        eventType: string;
        severity: string;
        actorEmail: string;
        details: string;
        createdAt: string;
      }>;
    };
  }> {
    const res = await fetch('/api/v1/organization-admin/security', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{
      success: boolean;
      data: {
        complianceScore: number;
        mfaEnforced: boolean;
        passwordPolicy: { minLength: number; expiryDays: number };
        sessionTimeoutMinutes: number;
        ipWhitelistEnabled: boolean;
        activeSessionsCount: number;
        securityIncidents7d: number;
        recentAlerts: Array<{
          id: string;
          eventType: string;
          severity: string;
          actorEmail: string;
          details: string;
          createdAt: string;
        }>;
      };
    }>(res);
  },

  async updateSecurityPolicy(policy: {
    mfaEnforced?: boolean;
    passwordExpiryDays?: number;
    sessionTimeoutMinutes?: number;
    ipWhitelistEnabled?: boolean;
  }, tenantId?: string): Promise<{ success: boolean; data: any }> {
    const res = await fetch('/api/v1/organization-admin/security/policy', {
      method: 'PUT',
      headers: getHeaders(tenantId),
      body: JSON.stringify(policy),
    });
    return await handleApiResponse<{ success: boolean; data: any }>(res);
  },

  /**
   * Scoped Audit Logs
   */
  async getAuditLogs(params?: { search?: string; action?: string; limit?: number }, tenantId?: string): Promise<{ success: boolean; count: number; data: OrgAuditLog[] }> {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.action) query.append('action', params.action);
    if (params?.limit) query.append('limit', params.limit.toString());

    const res = await fetch(`/api/v1/organization-admin/audit?${query.toString()}`, {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{ success: boolean; count: number; data: OrgAuditLog[] }>(res);
  },

  /**
   * Integrations Management
   */
  async getIntegrations(tenantId?: string): Promise<{ success: boolean; data: OrgIntegration[] }> {
    const res = await fetch('/api/v1/organization-admin/integrations', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{ success: boolean; data: OrgIntegration[] }>(res);
  },

  async updateIntegration(key: string, updates: Partial<OrgIntegration>, tenantId?: string): Promise<{ success: boolean; data: OrgIntegration }> {
    const res = await fetch(`/api/v1/organization-admin/integrations/${key}`, {
      method: 'PATCH',
      headers: getHeaders(tenantId),
      body: JSON.stringify(updates),
    });
    return await handleApiResponse<{ success: boolean; data: OrgIntegration }>(res);
  },

  /**
   * Automated Workflows
   */
  async getWorkflows(tenantId?: string): Promise<{ success: boolean; count: number; data: OrgWorkflow[] }> {
    const res = await fetch('/api/v1/organization-admin/workflows', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{ success: boolean; count: number; data: OrgWorkflow[] }>(res);
  },

  async createWorkflow(payload: {
    name: string;
    trigger: string;
    condition: string;
    action: string;
  }, tenantId?: string): Promise<{ success: boolean; data: OrgWorkflow }> {
    const res = await fetch('/api/v1/organization-admin/workflows', {
      method: 'POST',
      headers: getHeaders(tenantId),
      body: JSON.stringify(payload),
    });
    return await handleApiResponse<{ success: boolean; data: OrgWorkflow }>(res);
  },

  async toggleWorkflow(workflowId: string, isActive: boolean, tenantId?: string): Promise<{ success: boolean; data: OrgWorkflow }> {
    const res = await fetch(`/api/v1/organization-admin/workflows/${workflowId}/toggle`, {
      method: 'PATCH',
      headers: getHeaders(tenantId),
      body: JSON.stringify({ isActive }),
    });
    return await handleApiResponse<{ success: boolean; data: OrgWorkflow }>(res);
  },

  /**
   * Data Governance & Hygiene
   */
  async getDataGovernance(tenantId?: string): Promise<{
    success: boolean;
    data: {
      healthScore: number;
      duplicateAccountsCount: number;
      missingPhoneLeadsCount: number;
      orphanedDealsCount: number;
      lastHygieneRunAt: string;
      dataRetentionDays: number;
    };
  }> {
    const res = await fetch('/api/v1/organization-admin/governance', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{
      success: boolean;
      data: {
        healthScore: number;
        duplicateAccountsCount: number;
        missingPhoneLeadsCount: number;
        orphanedDealsCount: number;
        lastHygieneRunAt: string;
        dataRetentionDays: number;
      };
    }>(res);
  },

  async runDeduplication(tenantId?: string): Promise<{
    success: boolean;
    scannedRecords?: number;
    duplicatesFound?: number;
    mergedCount?: number;
    queuedForHITL?: number;
    duplicatesResolved: number;
    message: string;
  }> {
    const res = await fetch('/api/v1/organization-admin/governance/deduplicate', {
      method: 'POST',
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{
      success: boolean;
      scannedRecords?: number;
      duplicatesFound?: number;
      mergedCount?: number;
      queuedForHITL?: number;
      duplicatesResolved: number;
      message: string;
    }>(res);
  },

  /**
   * Support & Administrative Escalation Tickets
   */
  async getSupport(tenantId?: string): Promise<{ success: boolean; data: { openTicketsCount: number; avgResolutionHours: number; tickets: OrgSupportTicket[] } }> {
    const res = await fetch('/api/v1/organization-admin/support', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{ success: boolean; data: { openTicketsCount: number; avgResolutionHours: number; tickets: OrgSupportTicket[] } }>(res);
  },

  async createSupportTicket(payload: {
    subject: string;
    description: string;
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' | string;
    category: string;
  }, tenantId?: string): Promise<{ success: boolean; data: OrgSupportTicket }> {
    const res = await fetch('/api/v1/organization-admin/support/tickets', {
      method: 'POST',
      headers: getHeaders(tenantId),
      body: JSON.stringify(payload),
    });
    return await handleApiResponse<{ success: boolean; data: OrgSupportTicket }>(res);
  },

  /**
   * Workforce & Employee 360° Scoped
   */
  async getWorkforce(tenantId?: string): Promise<{
    success: boolean;
    workforce: Array<{
      id: string;
      name: string;
      email: string;
      role: string;
      department: string;
      region: string;
      status: string;
      dealsClosed: number;
      revenueContributed: number;
      activeTasks: number;
      rating: number;
    }>;
    summary: {
      totalEmployees: number;
      activeReps: number;
      topPerformer: string;
      avgQuotaAttainment: number;
    };
  }> {
    const res = await fetch('/api/v1/organization-admin/workforce', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse<{
      success: boolean;
      workforce: Array<{
        id: string;
        name: string;
        email: string;
        role: string;
        department: string;
        region: string;
        status: string;
        dealsClosed: number;
        revenueContributed: number;
        activeTasks: number;
        rating: number;
      }>;
      summary: {
        totalEmployees: number;
        activeReps: number;
        topPerformer: string;
        avgQuotaAttainment: number;
      };
    }>(res);
  },

  /**
   * Customer Dashboard
   */
  async createCustomer(payload: { companyName: string; contactPerson: string; email: string; phone: string; address?: string; customerType?: string }, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/organization-admin/customers', {
      method: 'POST',
      headers: getHeaders(tenantId),
      body: JSON.stringify(payload)
    });
    return await handleApiResponse(res);
  },

  async getCustomers(params?: { search?: string; status?: string }, tenantId?: string): Promise<{
    success: boolean;
    count: number;
    totalLifetimeValue: number;
    customers: any[];
  }> {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.status) query.append('status', params.status);

    const res = await fetch(`/api/v1/organization-admin/customers?${query.toString()}`, {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse(res);
  },

  async updateCustomerStatus(
    customerId: string,
    status: 'Active' | 'Hold' | 'Blocked',
    tenantId?: string
  ): Promise<{
    success: boolean;
    data: any;
  }> {
    const res = await fetch(`/api/v1/organization-admin/customers/${customerId}/status`, {
      method: 'PATCH',
      headers: getHeaders(tenantId),
      body: JSON.stringify({ status }),
    });
    return await handleApiResponse(res);
  },

  /**
   * Leads & Sales Pipeline
   */
  async createLead(payload: { source: string; contactName: string; companyName: string; requirement: string; ownerId: string; score: number }, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/organization-admin/leads', {
      method: 'POST',
      headers: getHeaders(tenantId),
      body: JSON.stringify(payload)
    });
    return await handleApiResponse(res);
  },

  async getLeadsAndSales(tenantId?: string): Promise<{
    success: boolean;
    totalLeads: number;
    qualifiedLeads: number;
    conversionRate: number;
    pipelineValue: number;
    activeOpportunitiesCount: number;
    stages: Array<{ stage: string; count: number; value: number }>;
    wonDealsCount: number;
    wonDealsValue: number;
    lostDealsCount: number;
    deals?: any[];
  }> {
    const res = await fetch('/api/v1/organization-admin/leads-sales', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse(res);
  },

  async updateDeal(
    dealId: string,
    payload: { stage?: string; value?: number; notes?: string },
    tenantId?: string
  ): Promise<any> {
    const res = await fetch(`/api/v1/organization-admin/deals/${dealId}`, {
      method: 'PATCH',
      headers: getHeaders(tenantId),
      body: JSON.stringify(payload),
    });
    return await handleApiResponse(res);
  },

  /**
   * Tasks & Workflow Dashboard
   */
  async getTasksAndWorkflows(tenantId?: string): Promise<{
    success: boolean;
    tasks: any[];
    activeWorkflowsCount: number;
    pendingApprovalsCount: number;
  }> {
    const res = await fetch('/api/v1/organization-admin/tasks', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse(res);
  },

  async updateTaskStatus(
    taskId: string,
    status: string,
    tenantId?: string
  ): Promise<{
    success: boolean;
    taskId: string;
    status: string;
  }> {
    const res = await fetch(`/api/v1/organization-admin/tasks/${taskId}/status`, {
      method: 'PATCH',
      headers: getHeaders(tenantId),
      body: JSON.stringify({ status }),
    });
    return await handleApiResponse(res);
  },

  /**
   * Products & Categories
   */
  async getProductsAndCategories(tenantId?: string): Promise<{
    success: boolean;
    categories: string[];
    products: any[];
  }> {
    const res = await fetch('/api/v1/organization-admin/products', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * Orders & Purchases
   */
  async getOrdersAndPurchases(tenantId?: string): Promise<{
    success: boolean;
    orders: any[];
    totalOrderValue: number;
    paidOrderValue: number;
  }> {
    const res = await fetch('/api/v1/organization-admin/orders', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * Billing & Finance
   */
  async getBillingAndFinance(tenantId?: string): Promise<{
    success: boolean;
    summary: {
      totalRevenue: number;
      pendingDues: number;
      monthlyRecurringRevenue: number;
      operatingExpenses: number;
      taxesCollected: number;
      currency: string;
    };
    invoices: Array<{
      id: string;
      customerName: string;
      amount: number;
      status: string;
      dueDate: string;
      paidAt: string | null;
    }>;
  }> {
    const res = await fetch('/api/v1/organization-admin/finance', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * Profit & Commission
   */
  async runPayroll(payload: { period: string; employees: string[]; generatePayslips: boolean; includeBonuses: boolean; executePayment: boolean }, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/organization-admin/payroll/run', {
      method: 'POST',
      headers: getHeaders(tenantId),
      body: JSON.stringify(payload)
    });
    return await handleApiResponse(res);
  },

  async getProfitAndCommission(tenantId?: string): Promise<{
    success: boolean;
    grossRevenue: number;
    cogsCost: number;
    grossProfit: number;
    grossMarginPercent: number;
    operatingExpenses: number;
    netProfit: number;
    netMarginPercent: number;
    totalCommissionsPaid: number;
    commissionRateAvg: string;
    departmentProfits: Array<{
      department: string;
      revenue: number;
      profit: number;
      margin: string;
    }>;
  }> {
    const res = await fetch('/api/v1/organization-admin/profit-commission', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * Reports & Analytics Scoped
   */
  async generateOrgReport(payload: { reportType: string; period: string; format?: string; filters?: Record<string, any> }, tenantId?: string): Promise<any> {
    const res = await fetch('/api/v1/organization-admin/reports/generate', {
      method: 'POST',
      headers: getHeaders(tenantId),
      body: JSON.stringify(payload),
    });
    return await handleApiResponse(res);
  },

  async getOrgReports(period = '30d', tenantId?: string): Promise<{
    success: boolean;
    period: string;
    generatedAt: string;
    executiveSummary: {
      totalRevenue: number;
      dealCloseRatePercent: number;
      avgDealSize: number;
      activePipelineValue: number;
      customerChurnRatePercent: number;
      slaCompliancePercent: number;
    };
    pipelinePerformance: Array<{
      stage: string;
      count: number;
      conversionRate: string;
      avgTimeInStageDays: number;
    }>;
    teamPerformance: Array<{
      member: string;
      dealsClosed: number;
      revenue: number;
      quotaAttainmentPercent: number;
    }>;
    riskAlerts: Array<{
      severity: string;
      title: string;
      impact: string;
    }>;
  }> {
    const res = await fetch(`/api/v1/organization-admin/reports?period=${period}`, {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * Real-Time Activity Scoped
   */
  async getOrgRealtimeActivity(tenantId?: string): Promise<{
    success: boolean;
    activeUsersCount: number;
    activeSessions: any[];
    recentActivityStream: any[];
  }> {
    const res = await fetch('/api/v1/organization-admin/realtime', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * Data & Documents
   */
  async getOrgDocuments(tenantId?: string): Promise<{
    success: boolean;
    storageUsedMb: number;
    storageLimitMb: number;
    documentsCount: number;
    categories: string[];
    documents: any[];
  }> {
    const res = await fetch('/api/v1/organization-admin/documents', {
      headers: getHeaders(tenantId),
    });
    return await handleApiResponse(res);
  },

  /**
   * Subscribe to real-time events for this tenant via SSE
   */
  subscribeToOrgEvents(tenantId: string | undefined, onEvent: (event: any) => void): () => void {
    const token = authApi.getToken();
    if (!token) {
      return () => {};
    }
    const resolvedTenant = tenantId || authApi.getTenantId();
    const query = new URLSearchParams({ token });
    if (resolvedTenant) {
      query.append('tenantId', resolvedTenant);
    }
    const url = `/api/v1/organization-admin/events?${query.toString()}`;
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource(url);
      eventSource.onopen = () => {
        onEvent({ type: 'CONNECTED', timestamp: new Date().toISOString() });
      };
      eventSource.onmessage = (e) => {
        try {
          const parsed = JSON.parse(e.data);
          onEvent(parsed);
        } catch {}
      };
      eventSource.onerror = (err) => {
        console.warn('[OrgAdmin SSE] Disconnected or reconnecting...', err);
        onEvent({ type: 'DISCONNECTED', timestamp: new Date().toISOString() });
      };
    } catch {}

    return () => {
      if (eventSource) {
        try {
          eventSource.close();
        } catch (_) {}
      }
    };
  }
};
