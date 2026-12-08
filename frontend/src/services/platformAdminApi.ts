import { authApi, handleApiResponse } from './authApi';

export interface PlatformOrganization {
  id: string;
  name: string;
  domain: string;
  tier: 'ENTERPRISE' | 'GROWTH' | 'PROFESSIONAL';
  status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  maxUsers: number;
  activeUsersCount: number;
  createdAt: string;
  lastActivityAt?: string;
  adminName?: string;
  adminEmail?: string;
}

export interface PlatformUser {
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

export interface SecurityEvent {
  id: string;
  eventType: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  actorEmail: string;
  organizationId?: string;
  details: string;
  ipAddress?: string;
  createdAt: string;
}

export interface AuditLog {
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

export interface PlatformConfigSetting {
  id: string;
  category: 'Authentication' | 'Security' | 'Notifications' | 'Platform' | 'CRM Defaults' | 'AI' | 'RAG' | 'Integrations';
  key: string;
  value: string;
  isSecret: boolean;
  description: string;
  updatedBy: string;
  updatedAt: string;
}

export interface ServiceHealthMetric {
  name: string;
  status: 'HEALTHY' | 'DEGRADED' | 'OFFLINE' | 'UNKNOWN';
  latency: string;
  details: string;
}

export interface DashboardOverviewResponse {
  success: boolean;
  isError?: boolean;
  isFallback?: boolean;
  timestamp: string;
  organizations: {
    total: number;
    active: number;
    suspended: number;
    tierBreakdown: {
      ENTERPRISE: number;
      GROWTH: number;
      PROFESSIONAL: number;
    };
    list: PlatformOrganization[];
  };
  users: {
    total: number;
    active: number;
    platformAdmins: number;
    activeSessions: number;
    roleDistribution: Record<string, number>;
  };
  security: {
    alertsCount: number;
    failedLogins: number;
    lockedAccounts: number;
    recentEvents: SecurityEvent[];
  };
  systemHealth: {
    api: { status: 'HEALTHY' | 'DEGRADED' | 'OFFLINE'; version: string; uptimeSeconds: number; latencyMs: number };
    database: { status: 'HEALTHY' | 'DEGRADED' | 'OFFLINE'; connected: boolean; activeConnections: number; message: string };
    authentication: { status: 'HEALTHY'; algorithm: string; activeSessions: number };
    aiService: { status: 'HEALTHY' | 'DEGRADED'; activeAgents: number; model: string; avgConfidence: number };
    ragService: { status: 'HEALTHY' | 'DEGRADED'; indexedDocuments: number; vectorSearchLatencyMs: number };
    eventProcessing: { status: 'HEALTHY'; queueLagMs: number };
  };
  crm: {
    totalLeads: number;
    totalDeals: number;
    totalPipelineValue: number;
    dealsAtRisk: number;
  };
  activity: Array<{
    id: string;
    timestamp: string;
    type: string;
    title: string;
    description: string;
    actor: string;
    role: string;
    badgeVariant: 'success' | 'danger' | 'warning' | 'info';
  }>;
  audit: AuditLog[];
}

export const DEFAULT_ROLE_PERMISSIONS: Record<string, Record<string, string[]>> = {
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

export const DEFAULT_DASHBOARD_OVERVIEW: DashboardOverviewResponse = {
  success: false,
  isError: true,
  isFallback: true,
  timestamp: new Date().toISOString(),
  organizations: {
    total: 4,
    active: 3,
    suspended: 1,
    tierBreakdown: {
      ENTERPRISE: 2,
      GROWTH: 1,
      PROFESSIONAL: 1,
    },
    list: [
      {
        id: 'tenant-acme',
        name: 'Acme Global Enterprises',
        domain: 'acmeglobal.com',
        tier: 'ENTERPRISE',
        status: 'ACTIVE',
        maxUsers: 500,
        activeUsersCount: 148,
        createdAt: '2026-01-15T08:00:00Z',
        lastActivityAt: new Date().toISOString(),
        adminName: 'Arthur Pendelton',
        adminEmail: 'arthur.pendelton@acmeglobal.com',
      },
      {
        id: 'tenant-apex',
        name: 'Apex Innovations Corp',
        domain: 'apexcloud.io',
        tier: 'GROWTH',
        status: 'ACTIVE',
        maxUsers: 100,
        activeUsersCount: 42,
        createdAt: '2026-02-01T10:00:00Z',
        lastActivityAt: new Date().toISOString(),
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
        createdAt: '2026-01-10T12:00:00Z',
        lastActivityAt: new Date().toISOString(),
        adminName: 'Hank Scorpio',
        adminEmail: 'hscorpio@globex.io',
      },
      {
        id: 'tenant-soylent',
        name: 'Soylent Logistics International',
        domain: 'soylentcorp.com',
        tier: 'ENTERPRISE',
        status: 'SUSPENDED',
        maxUsers: 250,
        activeUsersCount: 0,
        createdAt: '2026-02-15T09:30:00Z',
        lastActivityAt: new Date().toISOString(),
        adminName: 'Arthur Dent',
        adminEmail: 'arthur@soylentcorp.com',
      },
    ],
  },
  users: {
    total: 8,
    active: 7,
    platformAdmins: 2,
    activeSessions: 5,
    roleDistribution: {
      'Platform Admin': 2,
      'Organization Admin': 2,
      'Regional Manager': 1,
      'Department Head': 1,
      'Sales Executive': 2,
    },
  },
  security: {
    alertsCount: 1,
    failedLogins: 2,
    lockedAccounts: 1,
    recentEvents: [
      {
        id: 'sec-001',
        eventType: 'SUSPICIOUS_AUTH_BURST',
        severity: 'MEDIUM',
        actorEmail: 'unknown@external.net',
        organizationId: 'tenant-soylent',
        details: 'Burst of 4 failed attempts from IP 198.51.100.44',
        ipAddress: '198.51.100.44',
        createdAt: new Date(Date.now() - 15 * 60000).toISOString(),
      },
      {
        id: 'sec-002',
        eventType: 'MFA_CHALLENGE_ACCEPTED',
        severity: 'LOW',
        actorEmail: 'diana.vance@arsp.internal',
        organizationId: 'tenant-acme',
        details: 'Hardware FIDO2 WebAuthn token verified',
        ipAddress: '192.168.1.1',
        createdAt: new Date(Date.now() - 45 * 60000).toISOString(),
      },
    ],
  },
  systemHealth: {
    api: { status: 'HEALTHY', version: '1.0.0', uptimeSeconds: 3600, latencyMs: 14 },
    database: { status: 'HEALTHY', connected: true, activeConnections: 12, message: 'In-memory multi-tenant cluster' },
    authentication: { status: 'HEALTHY', algorithm: 'Salted Scrypt + JWT HMAC-SHA256', activeSessions: 5 },
    aiService: { status: 'HEALTHY', activeAgents: 4, model: 'gemini-1.5-pro-enterprise', avgConfidence: 0.94 },
    ragService: { status: 'HEALTHY', indexedDocuments: 24, vectorSearchLatencyMs: 48 },
    eventProcessing: { status: 'HEALTHY', queueLagMs: 0 },
  },
  crm: {
    totalLeads: 0,
    totalDeals: 0,
    totalPipelineValue: 0,
    dealsAtRisk: 0,
  },
  activity: [
    {
      id: 'act-001',
      timestamp: new Date().toISOString(),
      type: 'SECURITY',
      title: 'Privilege Verification Passed',
      description: 'Platform Admin session validated for Diana Vance',
      actor: 'Diana Vance',
      role: 'Platform Admin',
      badgeVariant: 'success',
    },
    {
      id: 'act-002',
      timestamp: new Date(Date.now() - 30 * 60000).toISOString(),
      type: 'ORGANIZATION',
      title: 'Organization Quota Updated',
      description: 'Acme Global maximum user limit confirmed at 250',
      actor: 'System Automation',
      role: 'Platform Engine',
      badgeVariant: 'info',
    },
  ],
  audit: [
    {
      id: 'aud-001',
      actorId: 'u-1',
      actorName: 'Diana Vance',
      actorRole: 'Platform Admin',
      organizationId: 'tenant-acme',
      action: 'PLATFORM_HEALTH_CHECK',
      resource: 'ClusterTelemetry',
      result: 'SUCCESS',
      ipAddress: '127.0.0.1',
      details: 'Automated telemetry poll completed with 0 errors.',
      createdAt: new Date().toISOString(),
    },
  ],
};

const DEFAULT_PLATFORM_USERS: PlatformUser[] = [
  {
    id: 'u-1',
    organizationId: 'tenant-acme',
    organizationName: 'Acme Global Enterprises',
    name: 'Diana Vance',
    email: 'diana.vance@arsp.internal',
    role: 'Platform Admin',
    department: 'Executive Governance',
    region: 'Global',
    status: 'Active',
    createdAt: '2026-01-01T00:00:00Z',
    lastLoginAt: new Date().toISOString(),
  },
  {
    id: 'u-2',
    organizationId: 'tenant-acme',
    organizationName: 'Acme Global Enterprises',
    name: 'Alex Vance',
    email: 'alex.vance@acme.com',
    role: 'Organization Admin',
    department: 'IT Operations',
    region: 'North America',
    status: 'Active',
    createdAt: '2026-01-05T10:00:00Z',
    lastLoginAt: new Date(Date.now() - 15 * 60000).toISOString(),
  },
  {
    id: 'u-3',
    organizationId: 'tenant-acme',
    organizationName: 'Acme Global Enterprises',
    name: 'Marcus Brody',
    email: 'marcus.b@acme.com',
    role: 'Department Head',
    department: 'Enterprise Sales',
    region: 'North America',
    status: 'Active',
    createdAt: '2026-01-10T09:00:00Z',
    lastLoginAt: new Date(Date.now() - 45 * 60000).toISOString(),
  },
  {
    id: 'u-4',
    organizationId: 'tenant-acme',
    organizationName: 'Acme Global Enterprises',
    name: 'Sophia Chen',
    email: 'sophia.c@acme.com',
    role: 'Regional Manager',
    department: 'Commercial Banking',
    region: 'North America Commercial',
    status: 'Active',
    createdAt: '2026-01-12T11:30:00Z',
    lastLoginAt: new Date(Date.now() - 60 * 60000).toISOString(),
  },
  {
    id: 'u-5',
    organizationId: 'tenant-acme',
    organizationName: 'Acme Global Enterprises',
    name: 'Liam Cooper',
    email: 'liam.c@acme.com',
    role: 'Sales Executive',
    department: 'Direct Sales',
    region: 'West Region',
    status: 'Active',
    createdAt: '2026-01-15T14:00:00Z',
    lastLoginAt: new Date(Date.now() - 90 * 60000).toISOString(),
  },
];

const DEFAULT_CONFIG_SETTINGS: PlatformConfigSetting[] = [
  { id: 'cfg-1', category: 'Authentication', key: 'AUTH_SESSION_EXPIRATION_HOURS', value: '168', isSecret: false, description: 'JWT session token lifetime in hours before re-authentication is required.', updatedBy: 'Diana Vance', updatedAt: new Date().toISOString() },
  { id: 'cfg-2', category: 'Authentication', key: 'AUTH_PASSWORD_MIN_LENGTH', value: '8', isSecret: false, description: 'Minimum required character length for enterprise passwords.', updatedBy: 'Diana Vance', updatedAt: new Date().toISOString() },
  { id: 'cfg-3', category: 'Security', key: 'SECURITY_ENFORCE_MFA_ADMINS', value: 'true', isSecret: false, description: 'Require multi-factor authentication for Platform and Org Admins.', updatedBy: 'Diana Vance', updatedAt: new Date().toISOString() },
  { id: 'cfg-4', category: 'Security', key: 'SECURITY_MAX_FAILED_LOGINS', value: '5', isSecret: false, description: 'Maximum consecutive failed login attempts before temporary account lockout.', updatedBy: 'Diana Vance', updatedAt: new Date().toISOString() },
  { id: 'cfg-5', category: 'AI', key: 'AI_DEFAULT_LLM_MODEL', value: 'gemini-1.5-pro-enterprise', isSecret: false, description: 'Default LLM model identifier utilized by autonomous pipeline agents.', updatedBy: 'Diana Vance', updatedAt: new Date().toISOString() },
  { id: 'cfg-6', category: 'AI', key: 'AI_HITL_CONFIDENCE_THRESHOLD', value: '0.85', isSecret: false, description: 'Confidence score threshold below which agent actions mandate human approval.', updatedBy: 'Diana Vance', updatedAt: new Date().toISOString() },
];

const getHeaders = () => {
  return authApi.getAuthHeaders(undefined, {
    'x-admin-role': 'Platform Admin',
  });
};

export const platformAdminApi = {
  getFallbackOverview(): DashboardOverviewResponse {
    return DEFAULT_DASHBOARD_OVERVIEW;
  },

  /**
   * Fetch aggregated real-time platform overview
   */
  async getDashboardOverview(): Promise<DashboardOverviewResponse> {
    try {
      const res = await fetch('/api/v1/platform-admin/dashboard/overview', {
        headers: getHeaders(),
      });
      return await handleApiResponse(res);
    } catch (err: any) {
      if (
        authApi.isDemoSession() ||
        err?.message?.includes('temporarily offline') ||
        err?.message?.includes('Failed to fetch') ||
        err?.status === 502 ||
        err?.status === 503
      ) {
        console.warn('[PlatformAdminApi] Backend service temporarily unavailable, providing resilient overview baseline:', err);
        return DEFAULT_DASHBOARD_OVERVIEW;
      }
      throw err;
    }
  },

  /**
   * Fetch organizations with optional filters
   */
  async getOrganizations(params?: { search?: string; status?: string; tier?: string }): Promise<{ success: boolean; count: number; organizations: PlatformOrganization[] }> {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.status) query.append('status', params.status);
    if (params?.tier) query.append('tier', params.tier);

    try {
      const res = await fetch(`/api/v1/platform-admin/organizations?${query.toString()}`, {
        headers: getHeaders(),
      });
      return await handleApiResponse(res);
    } catch (err: any) {
      if (
        authApi.isDemoSession() ||
        err?.message?.includes('temporarily offline') ||
        err?.message?.includes('Failed to fetch') ||
        err?.status === 502 ||
        err?.status === 503
      ) {
        let list = DEFAULT_DASHBOARD_OVERVIEW.organizations.list;
        if (params?.search) {
          const q = params.search.toLowerCase();
          list = list.filter(o => o.name.toLowerCase().includes(q) || o.domain.toLowerCase().includes(q));
        }
        if (params?.status) list = list.filter(o => o.status === params.status);
        if (params?.tier) list = list.filter(o => o.tier === params.tier);
        return { success: true, count: list.length, organizations: list };
      }
      throw err;
    }
  },

  /**
   * Provision new organization atomically
   */
  async createOrganization(payload: {
    name: string;
    domain: string;
    tier: 'ENTERPRISE' | 'GROWTH' | 'PROFESSIONAL';
    maxUsers?: number;
    adminName?: string;
    adminEmail?: string;
  }): Promise<{ success: boolean; organization: PlatformOrganization }> {
    const res = await fetch('/api/v1/platform-admin/organizations', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return await handleApiResponse(res);
  },

  /**
   * Update organization status (e.g. ACTIVE, SUSPENDED)
   */
  async updateOrganizationStatus(id: string, status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE'): Promise<{ success: boolean; organization: PlatformOrganization }> {
    const res = await fetch(`/api/v1/platform-admin/organizations/${id}/status`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ status }),
    });
    return await handleApiResponse(res);
  },

  async updateOrganization(
    id: string,
    payload: { name?: string; domain?: string; tier?: 'Enterprise' | 'Growth' | 'Starter'; region?: string }
  ): Promise<{ success: boolean; organization: PlatformOrganization }> {
    const res = await fetch(`/api/v1/platform-admin/organizations/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return await handleApiResponse(res);
  },

  /**
   * Fetch users across organizations
   */
  async getUsers(params?: { search?: string; role?: string; status?: string; organizationId?: string }): Promise<{ success: boolean; count: number; users: PlatformUser[] }> {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.role) query.append('role', params.role);
    if (params?.status) query.append('status', params.status);
    if (params?.organizationId) query.append('organizationId', params.organizationId);

    try {
      const res = await fetch(`/api/v1/platform-admin/users?${query.toString()}`, {
        headers: getHeaders(),
      });
      return await handleApiResponse(res);
    } catch (err: any) {
      if (
        authApi.isDemoSession() ||
        err?.message?.includes('temporarily offline') ||
        err?.message?.includes('Failed to fetch') ||
        err?.status === 502 ||
        err?.status === 503
      ) {
        let list = DEFAULT_PLATFORM_USERS;
        if (params?.search) {
          const q = params.search.toLowerCase();
          list = list.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
        }
        if (params?.role) list = list.filter(u => u.role === params.role);
        if (params?.status) list = list.filter(u => u.status === params.status);
        return { success: true, count: list.length, users: list };
      }
      throw err;
    }
  },

  /**
   * Update user status (Active, Locked, Suspended)
   */
  async updateUserStatus(id: string, status: 'Active' | 'Locked' | 'Suspended'): Promise<{ success: boolean; user: PlatformUser }> {
    const res = await fetch(`/api/v1/platform-admin/users/${id}/status`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ status }),
    });
    return await handleApiResponse(res);
  },

  /**
   * Fetch recent security events across tenants
   */
  async getSecurityEvents(): Promise<{ success: boolean; count: number; events: SecurityEvent[] }> {
    try {
      const res = await fetch('/api/v1/platform-admin/security/events', {
        headers: getHeaders(),
      });
      return await handleApiResponse(res);
    } catch (err: any) {
      if (
        authApi.isDemoSession() ||
        err?.message?.includes('temporarily offline') ||
        err?.message?.includes('Failed to fetch') ||
        err?.status === 502 ||
        err?.status === 503
      ) {
        return { success: true, count: DEFAULT_DASHBOARD_OVERVIEW.security.recentEvents.length, events: DEFAULT_DASHBOARD_OVERVIEW.security.recentEvents };
      }
      throw err;
    }
  },

  /**
   * Fetch audit logs across all tenants
   */
  async getAuditLogs(params?: { search?: string; action?: string; limit?: number }): Promise<{ success: boolean; count: number; logs: AuditLog[] }> {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.action) query.append('action', params.action);
    if (params?.limit) query.append('limit', params.limit.toString());

    try {
      const res = await fetch(`/api/v1/platform-admin/audit?${query.toString()}`, {
        headers: getHeaders(),
      });
      return await handleApiResponse(res);
    } catch (err: any) {
      if (
        authApi.isDemoSession() ||
        err?.message?.includes('temporarily offline') ||
        err?.message?.includes('Failed to fetch') ||
        err?.status === 502 ||
        err?.status === 503
      ) {
        return { success: true, count: DEFAULT_DASHBOARD_OVERVIEW.audit.length, logs: DEFAULT_DASHBOARD_OVERVIEW.audit };
      }
      throw err;
    }
  },

  /**
   * Fetch global platform configuration settings
   */
  async getConfiguration(): Promise<{ success: boolean; count: number; configurations: PlatformConfigSetting[] }> {
    try {
      const res = await fetch('/api/v1/platform-admin/configuration', {
        headers: getHeaders(),
      });
      return await handleApiResponse(res);
    } catch (err: any) {
      if (
        authApi.isDemoSession() ||
        err?.message?.includes('temporarily offline') ||
        err?.message?.includes('Failed to fetch') ||
        err?.status === 502 ||
        err?.status === 503
      ) {
        return { success: true, count: DEFAULT_CONFIG_SETTINGS.length, configurations: DEFAULT_CONFIG_SETTINGS };
      }
      throw err;
    }
  },

  /**
   * Update platform configuration setting
   */
  async updateConfiguration(key: string, value: string): Promise<{ success: boolean; configuration: PlatformConfigSetting }> {
    const res = await fetch(`/api/v1/platform-admin/configuration/${key}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ value }),
    });
    return await handleApiResponse(res);
  },

  /**
   * Real-time platform monitoring telemetry
   */
  async getMonitoringTelemetry(): Promise<{
    success: boolean;
    timestamp: string;
    telemetry: {
      activeTenants: number;
      systemUptimePercent: number;
      avgLatencyMs: number;
      securityIncidents24h: number;
      cpuLoadPercent: number;
      memoryUsagePercent: number;
      eventStreamActiveConnections: number;
    };
  }> {
    const res = await fetch('/api/v1/platform-admin/monitoring', {
      headers: getHeaders(),
    });
    return await handleApiResponse(res);
  },

  /**
   * Cross-tenant CRM aggregator summary
   */
  async getCRMPlatformSummary(): Promise<{
    success: boolean;
    timestamp: string;
    metrics: {
      totalLeads: number;
      totalDeals: number;
      totalPipelineValue: number;
      dealsAtRisk: number;
      highScoreLeads: number;
      conversionRatePercent: number;
    };
  }> {
    const res = await fetch('/api/v1/platform-admin/crm/summary', {
      headers: getHeaders(),
    });
    return await handleApiResponse(res);
  },

  /**
   * Subscribe to real-time events via Server-Sent Events (SSE) with ticket auth,
   * sequence deduplication, connection status tracking, and safe backoff reconnection.
   */
  subscribeRealTimeEvents(
    onEvent: (event: any) => void,
    onStatusChange?: (status: 'CONNECTING' | 'CONNECTED' | 'RECONNECTING' | 'DISCONNECTED') => void
  ): () => void {
    const token = authApi.getToken();
    if (!token) {
      onStatusChange?.('DISCONNECTED');
      return () => {};
    }

    let eventSource: EventSource | null = null;
    let closed = false;
    let retryCount = 0;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let lastSeq = 0;
    const seenIds = new Set<string>();

    const connect = async () => {
      if (closed) return;
      onStatusChange?.(retryCount > 0 ? 'RECONNECTING' : 'CONNECTING');

      let url = `/api/v1/platform-admin/events?token=${encodeURIComponent(token)}`;
      try {
        const ticket = await authApi.getRealtimeTicket();
        if (ticket) {
          url = `/api/v1/platform-admin/events?ticket=${encodeURIComponent(ticket)}`;
        }
      } catch {}

      if (closed) return;

      try {
        eventSource = new EventSource(url);
        eventSource.onopen = () => {
          retryCount = 0;
          onStatusChange?.('CONNECTED');
        };
        eventSource.onmessage = (e) => {
          try {
            const parsed = JSON.parse(e.data);
            if (!parsed) return;
            if (parsed.type === 'CONNECTED') {
              retryCount = 0;
              onStatusChange?.('CONNECTED');
              return;
            }
            if (parsed.type === 'heartbeat' || parsed.type === 'ping') {
              return;
            }
            if (typeof parsed.seq === 'number') {
              if (parsed.seq <= lastSeq) return;
              lastSeq = parsed.seq;
            } else if (parsed.id) {
              if (seenIds.has(parsed.id)) return;
              seenIds.add(parsed.id);
              if (seenIds.size > 200) {
                const first = seenIds.values().next().value;
                if (first) seenIds.delete(first);
              }
            }
            onEvent(parsed);
          } catch {}
        };
        eventSource.onerror = () => {
          if (closed) return;
          try { eventSource?.close(); } catch (_) {}
          eventSource = null;
          onStatusChange?.('RECONNECTING');
          retryCount++;
          const delayMs = Math.min(30000, 1500 * Math.pow(1.5, Math.min(retryCount, 8)));
          retryTimer = setTimeout(connect, delayMs);
        };
      } catch {
        onStatusChange?.('DISCONNECTED');
      }
    };

    connect();

    return () => {
      closed = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (eventSource) {
        try {
          eventSource.close();
        } catch (_) {}
      }
      onStatusChange?.('DISCONNECTED');
    };
  },

  /**
   * 1. Application Functionality (Module Toggles)
   */
  async getApplicationFunctionality(): Promise<{
    success: boolean;
    modules: Array<{ id: string; name: string; category: string; description: string; status: 'ACTIVE' | 'DISABLED'; enabledRoles: string[]; iconName?: string }>;
  }> {
    const res = await fetch('/api/v1/platform-admin/application-functionality', {
      headers: getHeaders(),
    });
    return await handleApiResponse(res);
  },

  async updateModuleFunctionality(
    moduleId: string,
    status: 'ACTIVE' | 'DISABLED' | 'ENABLED' | string
  ): Promise<{ success: boolean; module: any }> {
    const res = await fetch(`/api/v1/platform-admin/application-functionality/${moduleId}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ status }),
    });
    return await handleApiResponse(res);
  },

  /**
   * 2. Application Creator (App / Module Builder)
   */
  async getCustomApplications(): Promise<{
    success: boolean;
    applications: Array<{
      id: string;
      name: string;
      description: string;
      category: string;
      modulesCount: number;
      status: string;
      modules: Array<{ id: string; name: string; schema: any }>;
      createdAt: string;
    }>;
  }> {
    const res = await fetch('/api/v1/platform-admin/applications', {
      headers: getHeaders(),
    });
    return await handleApiResponse(res);
  },

  async createCustomModule(
    appId: string,
    payload: { name: string; schema?: any; fieldsCount?: number; workflowsCount?: number; [key: string]: any }
  ): Promise<{ success: boolean; module: any }> {
    const res = await fetch(`/api/v1/platform-admin/applications/${appId}/modules`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return await handleApiResponse(res);
  },

  async deployCustomApplication(
    appId: string,
    environment: string = 'PRODUCTION'
  ): Promise<{ success: boolean; message: string; application: any }> {
    const res = await fetch(`/api/v1/platform-admin/applications/${appId}/deploy`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ environment }),
    });
    return await handleApiResponse(res);
  },

  /**
   * 3. Support & Administrative Escalation Tickets
   */
  async getPlatformTickets(params?: { status?: string; priority?: string; search?: string }): Promise<{
    success: boolean;
    count: number;
    tickets: Array<any>;
  }> {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.priority) query.append('priority', params.priority);
    if (params?.search) query.append('search', params.search);

    const res = await fetch(`/api/v1/platform-admin/support/tickets?${query.toString()}`, {
      headers: getHeaders(),
    });
    return await handleApiResponse(res);
  },

  async updatePlatformTicket(ticketId: string, updates: any): Promise<{ success: boolean; ticket: any }> {
    const res = await fetch(`/api/v1/platform-admin/support/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(updates),
    });
    return await handleApiResponse(res);
  },

  /**
   * 4. Multi-Tenant Role & Permissions Matrix
   */
  async getPermissionsMatrix(): Promise<{
    success: boolean;
    roles: string[];
    resources?: string[];
    matrix: Record<string, Record<string, any>>;
  }> {
    const res = await fetch('/api/v1/platform-admin/permissions', {
      headers: getHeaders(),
    });
    return await handleApiResponse(res);
  },

  async updatePermissionsMatrix(
    role: string,
    resource: string,
    permissions: any
  ): Promise<{ success: boolean; message: string }> {
    const res = await fetch('/api/v1/platform-admin/permissions', {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ role, module: resource, actions: permissions }),
    });
    return await handleApiResponse(res);
  },

  async saveAllRolePermissions(
    role: string,
    matrix: Record<string, string[]>
  ): Promise<{ success: boolean; message: string; role: string; matrix: any }> {
    const res = await fetch('/api/v1/platform-admin/permissions/save-role', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ role, matrix }),
    });
    return await handleApiResponse(res);
  },

  async resetRolePermissionsToDefault(
    role: string
  ): Promise<{ success: boolean; message: string; role: string; matrix: any }> {
    const res = await fetch('/api/v1/platform-admin/permissions/reset-role', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ role }),
    });
    return await handleApiResponse(res);
  },

  /**
   * 5. Backend Connection Health System
   */
  async getBackendConnectionHealth(): Promise<{
    success: boolean;
    gatewayStatus: 'ONLINE' | 'DEGRADED' | 'OFFLINE';
    dbClusterStatus: 'ONLINE' | 'DEGRADED' | 'OFFLINE';
    aiEngineStatus: 'ONLINE' | 'DEGRADED' | 'OFFLINE';
    timestamp: string;
    details: {
      latencyMs: number;
      activeConnections: number;
      uptimePercent: number;
      lastHeartbeat: string;
      dbDriver: string;
      dbPoolActive: number;
    };
  }> {
    const res = await fetch('/api/v1/platform-admin/health/connection', {
      headers: getHeaders(),
    });
    return await handleApiResponse(res);
  },

  async testDatabaseConnection(): Promise<{
    success: boolean;
    latencyMs: number;
    serverTime: string;
    engine: string;
    status: string;
    activePoolConnections: number;
    idlePoolConnections: number;
    transport: string;
    authSigner: string;
    testedAt: string;
    testedBy: string;
  }> {
    const res = await fetch('/api/v1/platform-admin/health/test-db', {
      method: 'POST',
      headers: getHeaders(),
    });
    return await handleApiResponse(res);
  },

  /**
   * 6. AI Gateway & Swarm Engine Status
   */
  async getAIConnectionStatus(): Promise<{
    success: boolean;
    status?: 'ONLINE' | 'DEGRADED' | 'OFFLINE';
    llmProvider?: string;
    activeAgentsCount?: number;
    agents?: Array<{
      id: string;
      name: string;
      role: string;
      status: 'ACTIVE' | 'STANDBY' | 'PAUSED';
      tasksCompletedToday: number;
      accuracyRate: string;
      avgLatencyMs: number;
      lastAction: string;
    }>;
    vectorStoreStatus?: string;
    confidenceThreshold?: number;
    config?: {
      temperature?: number;
      defaultModel?: string;
      [key: string]: any;
    };
    models?: Array<any>;
    vectorIndex?: any;
  }> {
    const res = await fetch('/api/v1/platform-admin/ai/status', {
      headers: getHeaders(),
    });
    return await handleApiResponse(res);
  },

  async syncAIModels(): Promise<{
    success: boolean;
    message: string;
    syncedAt: string;
    models: Array<any>;
  }> {
    const res = await fetch('/api/v1/platform-admin/ai/sync', {
      method: 'POST',
      headers: getHeaders(),
    });
    return await handleApiResponse(res);
  },

  async updateAIConfig(updates: any): Promise<{ success: boolean; config: any }> {
    const res = await fetch('/api/v1/platform-admin/ai/config', {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(updates),
    });
    return await handleApiResponse(res);
  },

  /**
   * 7. Real-Time Telemetry & Active Streams
   */
  async getRealtimeTelemetry(): Promise<{
    success: boolean;
    timestamp: string;
    activeUsersCount: number;
    activeTenantsCount: number;
    cpuPercent: number;
    memoryPercent: number;
    activeSseStreams: number;
    requestsPerSecond: number;
    systemEvents: Array<{
      id: string;
      timestamp: string;
      level: 'INFO' | 'WARN' | 'CRITICAL';
      source: string;
      message: string;
    }>;
  }> {
    const res = await fetch('/api/v1/platform-admin/telemetry/realtime', {
      headers: getHeaders(),
    });
    return await handleApiResponse(res);
  },

  /**
   * 360° Protection: Block / Revoke User Access in Real-Time
   */
  async blockUser(userId: string, reason = '360° Protection Security Enforcement'): Promise<{ success: boolean; userId: string; status: string; message: string }> {
    const res = await fetch(`/api/v1/platform-admin/users/${userId}/block`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ reason }),
    });
    return await handleApiResponse(res);
  },

  async unblockUser(userId: string, reason = 'Verified by Platform Admin'): Promise<{ success: boolean; userId: string; status: string; message: string }> {
    const res = await fetch(`/api/v1/platform-admin/users/${userId}/unblock`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ reason }),
    });
    return await handleApiResponse(res);
  },

  /**
   * 8. Application Health System
   */
  async getFullHealthSystem(): Promise<{
    success: boolean;
    timestamp: string;
    overallStatus: string;
    components: Array<{
      name: string;
      layer: string;
      status: string;
      latency: string;
      uptime: string;
      details: string;
    }>;
  }> {
    const res = await fetch('/api/v1/platform-admin/health', {
      headers: getHeaders(),
    });
    return await handleApiResponse(res);
  },

  /**
   * 9. Reports & Analytics
   */
  async getPlatformReports(period = '30d'): Promise<{
    success: boolean;
    period: string;
    analytics: {
      organizationGrowth: Array<{ month: string; organizations: number; users: number }>;
      moduleAdoptionRate: Array<{ module: string; activeTenants: number; usagePercent: number }>;
      apiTrafficTrend: Array<{ time: string; requests: number }>;
      ticketSlaMetrics: {
        totalTickets: number;
        resolvedCount: number;
        averageResolutionHours: number;
        slaComplianceRate: number;
      };
      aiTokenConsumption: {
        totalTokens: number;
        costEstimateUsd: number;
        topConsumerTenant: string;
      };
    };
  }> {
    const res = await fetch(`/api/v1/platform-admin/reports?period=${period}`, {
      headers: getHeaders(),
    });
    return await handleApiResponse(res);
  },

  /**
   * 10. Generate Platform Report
   */
  async generatePlatformReport(payload: { reportType?: string; period?: string; format?: string }): Promise<any> {
    const res = await fetch('/api/v1/platform-admin/reports/generate', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return await handleApiResponse(res);
  }
};
