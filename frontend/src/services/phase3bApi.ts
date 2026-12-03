import { authApi, handleApiResponse } from './authApi';

function getHeaders() {
  const token = authApi.getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ============================================================================
// 1. INBOUND EMAIL INTEGRATION API
// ============================================================================
export interface InboundEmailAccount {
  id: string;
  name: string;
  emailAddress: string;
  provider: 'webhook' | 'imap_relay' | 'sendgrid' | 'mailgun' | 'postmark';
  webhookSecret?: string;
  webhookSecretMasked: string;
  autoCreateLead: boolean;
  defaultLeadSource: string;
  defaultTeamId?: string | null;
  isActive: boolean;
  lastSyncedAt?: string | null;
  createdAt: string;
}

export interface InboundEmailMessage {
  id: string;
  accountId: string | null;
  providerMessageId: string;
  inReplyTo: string | null;
  references: string[];
  threadId: string | null;
  fromEmail: string;
  fromName: string | null;
  toEmails: string[];
  subject: string;
  bodyText: string;
  entityType: string | null;
  entityId: string | null;
  chatterMessageId: string | null;
  attachmentIds: string[];
  status: string;
  receivedAt: string;
}

export interface InboundEmailFailure {
  id: string;
  accountId: string | null;
  providerMessageId: string | null;
  fromEmail: string | null;
  subject: string | null;
  errorMessage: string;
  retryCount: number;
  status: string;
  lastAttemptAt: string;
  createdAt: string;
}

export const inboundEmailApi = {
  async listAccounts(): Promise<{ data: InboundEmailAccount[] }> {
    const res = await fetch('/api/v1/email/accounts', { headers: getHeaders() });
    return handleApiResponse(res);
  },
  async createAccount(payload: {
    name: string;
    emailAddress: string;
    provider?: string;
    autoCreateLead?: boolean;
    defaultLeadSource?: string;
  }): Promise<{ data: InboundEmailAccount }> {
    const res = await fetch('/api/v1/email/accounts', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
  async updateAccount(id: string, payload: { isActive?: boolean; autoCreateLead?: boolean; rotateSecret?: boolean }): Promise<{ data: InboundEmailAccount }> {
    const res = await fetch(`/api/v1/email/accounts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
  async listMessages(filters?: { entityType?: string; entityId?: string; limit?: number }): Promise<{ data: InboundEmailMessage[] }> {
    const params = new URLSearchParams();
    if (filters?.entityType) params.set('entityType', filters.entityType);
    if (filters?.entityId) params.set('entityId', filters.entityId);
    if (filters?.limit) params.set('limit', String(filters.limit));
    const res = await fetch(`/api/v1/email/messages?${params.toString()}`, { headers: getHeaders() });
    return handleApiResponse(res);
  },
  async listFailures(): Promise<{ data: InboundEmailFailure[] }> {
    const res = await fetch('/api/v1/email/failures', { headers: getHeaders() });
    return handleApiResponse(res);
  },
  async retryFailure(id: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/email/failures/${encodeURIComponent(id)}/retry`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({}),
    });
    return handleApiResponse(res);
  },
  async ignoreFailure(id: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/email/failures/${encodeURIComponent(id)}/ignore`, {
      method: 'PATCH',
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },
};

// ============================================================================
// 2. SALES TEAMS & INTELLIGENT LEAD ASSIGNMENT API
// ============================================================================
export interface SalesTeamMember {
  id: string;
  userId: string;
  userName: string;
  userEmail: string | null;
  teamRole: 'lead' | 'senior_rep' | 'member';
  maxActiveLeads: number;
  isAvailable: boolean;
  activeLeadCount: number;
  convertedLeadCount: number;
}

export interface SalesTeam {
  id: string;
  name: string;
  description: string;
  assignmentMode: 'manual' | 'round_robin' | 'workload';
  isActive: boolean;
  members: SalesTeamMember[];
  performance: {
    totalLeads: number;
    activeLeads: number;
    convertedLeads: number;
    conversionRatePct: number;
  };
}

export interface AssignmentRule {
  id: string;
  name: string;
  priority: number;
  teamId: string;
  teamName: string;
  matchSource: string | null;
  matchCompanyContains: string | null;
  matchMinScore: number | null;
  assignmentMode: 'round_robin' | 'workload';
  isActive: boolean;
}

export const salesTeamsApi = {
  async listUsers(): Promise<{ data: { id: string; name: string; email: string; role: string }[] }> {
    const res = await fetch('/api/v1/sales-teams/users', { headers: getHeaders() });
    return handleApiResponse(res);
  },
  async listTeams(): Promise<{ data: SalesTeam[] }> {
    const res = await fetch('/api/v1/sales-teams', { headers: getHeaders() });
    return handleApiResponse(res);
  },
  async createTeam(payload: { name: string; description?: string; assignmentMode?: string }): Promise<{ data: any }> {
    const res = await fetch('/api/v1/sales-teams', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
  async addMember(teamId: string, payload: { userId: string; userName: string; userEmail?: string; teamRole?: string; maxActiveLeads?: number }): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/sales-teams/${encodeURIComponent(teamId)}/members`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
  async updateMember(teamId: string, userId: string, payload: { isAvailable?: boolean; maxActiveLeads?: number }): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/sales-teams/${encodeURIComponent(teamId)}/members/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
  async listRules(): Promise<{ data: AssignmentRule[] }> {
    const res = await fetch('/api/v1/sales-teams/rules', { headers: getHeaders() });
    return handleApiResponse(res);
  },
  async createRule(payload: { name: string; priority?: number; teamId: string; matchSource?: string; matchMinScore?: number; assignmentMode?: string }): Promise<{ data: any }> {
    const res = await fetch('/api/v1/sales-teams/rules', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
  async deleteRule(ruleId: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/sales-teams/rules/${encodeURIComponent(ruleId)}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },
  async listUnassignedLeads(): Promise<{ data: any[] }> {
    const res = await fetch('/api/v1/sales-teams/unassigned-leads', { headers: getHeaders() });
    return handleApiResponse(res);
  },
  async assignLead(leadId: string, payload: { mode?: 'manual' | 'round_robin' | 'workload' | 'rule_auto'; teamId?: string; targetUserId?: string; reason?: string }): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/sales-teams/leads/${encodeURIComponent(leadId)}/assign`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
  async getLeadHistory(leadId: string): Promise<{ data: any[] }> {
    const res = await fetch(`/api/v1/sales-teams/leads/${encodeURIComponent(leadId)}/history`, { headers: getHeaders() });
    return handleApiResponse(res);
  },
};

// ============================================================================
// 3. DETERMINISTIC LEAD SCORING API
// ============================================================================
export interface ScoringRule {
  id: string;
  name: string;
  category: string;
  fieldName: string;
  operator: string;
  matchValue: string;
  points: number;
  isActive: boolean;
}

export interface ScoreBreakdownItem {
  ruleId: string;
  ruleName: string;
  category: string;
  points: number;
  matchedReason: string;
}

export const leadScoringApi = {
  async getConfig(): Promise<{ data: { config: { highThreshold: number; mediumThreshold: number; maxScore: number }; rules: ScoringRule[] } }> {
    const res = await fetch('/api/v1/lead-scoring/config', { headers: getHeaders() });
    return handleApiResponse(res);
  },
  async updateConfig(payload: { highThreshold: number; mediumThreshold: number; maxScore?: number }): Promise<{ data: any }> {
    const res = await fetch('/api/v1/lead-scoring/config', {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
  async createRule(payload: { name: string; category: string; fieldName: string; operator: string; matchValue?: string; points: number }): Promise<{ data: ScoringRule }> {
    const res = await fetch('/api/v1/lead-scoring/rules', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
  async toggleRule(ruleId: string, isActive: boolean): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/lead-scoring/rules/${encodeURIComponent(ruleId)}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ isActive }),
    });
    return handleApiResponse(res);
  },
  async getLeadDetail(leadId: string): Promise<{ data: { leadId: string; leadName: string; score: number; priority: 'HIGH' | 'MEDIUM' | 'LOW'; thresholds: any; latestBreakdown: ScoreBreakdownItem[]; history: any[] } }> {
    const res = await fetch(`/api/v1/lead-scoring/leads/${encodeURIComponent(leadId)}`, { headers: getHeaders() });
    return handleApiResponse(res);
  },
  async calculate(leadId: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/lead-scoring/leads/${encodeURIComponent(leadId)}/calculate`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({}),
    });
    return handleApiResponse(res);
  },
  async override(leadId: string, score: number, reason: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/lead-scoring/leads/${encodeURIComponent(leadId)}/override`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ score, reason }),
    });
    return handleApiResponse(res);
  },
  async getPredictive(leadId: string): Promise<{
    data: {
      leadId: string;
      probability: number;
      confidence: 'High' | 'Medium' | 'Low';
      sampleSize: number;
      totalWon: number;
      totalLost: number;
      factors: Array<{
        variable: string;
        value: string;
        wonCount: number;
        lostCount: number;
        winRatePct: number;
        impact: 'positive' | 'negative' | 'neutral';
      }>;
    };
  }> {
    const res = await fetch(`/api/v1/lead-scoring/leads/${encodeURIComponent(leadId)}/predictive`, {
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },
};
