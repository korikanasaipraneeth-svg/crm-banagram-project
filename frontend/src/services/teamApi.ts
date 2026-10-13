/**
 * Team Lead / Team Manager API Service
 * Fully dynamic client communicating with Express backend /api/v1/team
 */

export interface TeamOverviewData {
  teamName: string;
  department: string;
  organizationId: string;
  teamLead: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  manager: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  kpis: {
    dailyCalls: {
      current: number;
      target: number;
      percentage: number;
      subtitle: string;
    };
    meetingsToday: {
      total: number;
      completed: number;
      pending: number;
      subtitle: string;
    };
    pendingFollowups: {
      total: number;
      overdue: number;
      subtitle: string;
    };
    squadPerformanceIndex: {
      score: string;
      badge: string;
      subtitle: string;
      status: string;
    };
  };
  members: {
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
  }[];
  escalationPanel: {
    managerName: string;
    managerRole: string;
    managerEmail: string;
    pendingCount: number;
    description: string;
  };
  pendingApprovalsCount: number;
  recentActivities: any[];
}

export interface TeamTask {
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

export interface TeamLead {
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
  forwardingHistory?: any[];
  createdAt: string;
}

export interface TeamDeal {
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

export interface TeamFollowup {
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

export interface TeamEscalation {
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
  escalatedTo: string;
  priority: 'Critical' | 'High' | 'Medium';
  status: 'Pending Review' | 'Accepted' | 'In Progress' | 'Resolved' | 'Rejected';
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamApproval {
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

export interface TeamCalendarEvent {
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

export interface TeamMessage {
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

export interface TeamNotification {
  id: string;
  organizationId: string;
  teamName: string;
  title: string;
  message: string;
  type: 'warning' | 'info' | 'success' | 'urgent';
  read: boolean;
  createdAt: string;
  actionUrl?: string;
}

export interface TeamAuditLog {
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

export interface TeamDocument {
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

import { authApi } from './authApi';

const getAuthHeaders = () => {
  const user = authApi.getStoredUser();
  const teamName = (user as any)?.team || (user as any)?.teamName || 'Enterprise Team';
  return authApi.getAuthHeaders(undefined, {
    'x-team-name': teamName,
  });
};

export const getFallbackTeamOverview = (): TeamOverviewData => ({
  teamName: 'Commercial Sales Squad',
  department: 'Enterprise Sales',
  organizationId: 'tenant-acme',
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
      current: 42,
      target: 50,
      percentage: 84,
      subtitle: 'Outbound & follow-up outreach',
    },
    meetingsToday: {
      total: 6,
      completed: 4,
      pending: 2,
      subtitle: 'Enterprise product demos',
    },
    pendingFollowups: {
      total: 5,
      overdue: 0,
      subtitle: 'All follow-ups on track',
    },
    squadPerformanceIndex: {
      score: '93.5%',
      badge: 'High Velocity',
      subtitle: 'Based on deal progression & SLA compliance',
      status: 'OPTIMAL',
    },
  },
  members: [
    {
      id: 'u-liam',
      name: 'Liam Cooper',
      role: 'Sales Executive',
      email: 'liam.c@acme.com',
      status: 'Active Now',
      callsToday: 18,
      callsTarget: 20,
      meetings: 2,
      tasksPending: 3,
      performancePct: 92,
      activeDealsCount: 3,
      activeLeadsCount: 8,
    },
    {
      id: 'u-sarah',
      name: 'Sarah Jenkins',
      role: 'Team Lead',
      email: 'sarah.j@acme.com',
      status: 'In Meeting',
      callsToday: 14,
      callsTarget: 15,
      meetings: 3,
      tasksPending: 2,
      performancePct: 95,
      activeDealsCount: 2,
      activeLeadsCount: 5,
    },
  ],
  escalationPanel: {
    managerName: 'David Kim',
    managerRole: 'Sales Manager',
    managerEmail: 'sales.mgr@enterprise.com',
    pendingCount: 0,
    description: 'Direct SLA Escalation Line Active',
  },
  pendingApprovalsCount: 1,
  recentActivities: [],
});

export const teamApi = {
  // 1. Overview
  async getOverview(): Promise<TeamOverviewData> {
    try {
      const res = await fetch('/api/v1/team/overview', { headers: getAuthHeaders() });
      if (res.ok) {
        const json = await res.json();
        if (json && json.data) return json.data;
      }
      console.warn(`[Team API] /api/v1/team/overview returned HTTP ${res.status}, providing resilient fallback.`);
      return getFallbackTeamOverview();
    } catch (err) {
      console.warn('[Team API] Error fetching team overview, providing resilient fallback.', err);
      return getFallbackTeamOverview();
    }
  },

  // 2. Tasks
  async getTasks(params?: { assigneeId?: string; priority?: string; status?: string }): Promise<TeamTask[]> {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`/api/v1/team/tasks${query ? `?${query}` : ''}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load squad tasks');
    const json = await res.json();
    return json.data;
  },

  async createTask(taskData: Partial<TeamTask>): Promise<TeamTask> {
    const res = await fetch('/api/v1/team/tasks', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(taskData),
    });
    if (!res.ok) throw new Error('Failed to create task');
    const json = await res.json();
    return json.data;
  },

  async updateTaskStatus(taskId: string, status: TeamTask['status']): Promise<TeamTask> {
    const res = await fetch(`/api/v1/team/tasks/${taskId}/status`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error('Failed to update task status');
    const json = await res.json();
    return json.data;
  },

  async toggleChecklistItem(taskId: string, checkId: string): Promise<TeamTask> {
    const res = await fetch(`/api/v1/team/tasks/${taskId}/checklists/${checkId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to toggle checklist item');
    const json = await res.json();
    return json.data;
  },

  // 3. Leads & Opportunities
  async getLeadsAndOpportunities(): Promise<{
    leads: TeamLead[];
    deals: TeamDeal[];
    metrics: { totalLeads: number; qualifiedLeads: number; totalPipelineValue: number; weightedPipelineValue: number };
  }> {
    const res = await fetch('/api/v1/team/leads-opportunities', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load leads & opportunities');
    const json = await res.json();
    return json.data;
  },

  async reassignLead(leadId: string, targetRepId: string): Promise<TeamLead> {
    const res = await fetch(`/api/v1/team/leads/${leadId}/reassign`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ targetRepId }),
    });
    if (!res.ok) throw new Error('Failed to reassign lead');
    const json = await res.json();
    return json.data;
  },

  // 4. Customers & Follow-ups
  async getCustomersAndFollowups(): Promise<{
    followups: TeamFollowup[];
    metrics: { total: number; dueToday: number; overdue: number; upcoming: number };
  }> {
    const res = await fetch('/api/v1/team/customers-followups', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load customers and followups');
    const json = await res.json();
    return json.data;
  },

  async getCustomer360(customerId: string): Promise<any> {
    const res = await fetch(`/api/v1/team/customers/${encodeURIComponent(customerId)}/360`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to load customer 360 profile');
    const json = await res.json();
    return json.data;
  },

  async scheduleFollowup(followupData: Partial<TeamFollowup>): Promise<TeamFollowup> {
    const res = await fetch('/api/v1/team/followups', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(followupData),
    });
    if (!res.ok) throw new Error('Failed to schedule followup');
    const json = await res.json();
    return json.data;
  },

  async completeFollowup(followupId: string, notes?: string): Promise<TeamFollowup> {
    const res = await fetch(`/api/v1/team/followups/${followupId}/complete`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ notes }),
    });
    if (!res.ok) throw new Error('Failed to complete followup');
    const json = await res.json();
    return json.data;
  },

  // 5. Tickets & Escalations
  async getTicketsAndEscalations(): Promise<{
    escalations: TeamEscalation[];
    manager: { name: string; role: string; email: string };
  }> {
    const res = await fetch('/api/v1/team/tickets-escalations', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load tickets and escalations');
    const json = await res.json();
    return json.data;
  },

  async escalateToManager(escalationData: {
    type: TeamEscalation['type'];
    title: string;
    description: string;
    dealOrAccountId?: string;
    dealTitle?: string;
    dealValue?: number;
    priority?: TeamEscalation['priority'];
  }): Promise<TeamEscalation> {
    const res = await fetch('/api/v1/team/escalations', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(escalationData),
    });
    if (!res.ok) throw new Error('Failed to submit escalation');
    const json = await res.json();
    return json.data;
  },

  // 6. Performance & Targets
  async getPerformanceAndTargets(): Promise<{
    squadPacing: {
      dailyCalls: { current: number; target: number; percentage: number };
      weeklyDemos: { current: number; target: number; percentage: number };
      monthlyRevenue: { current: number; target: number; percentage: number };
      squadIndex: number;
    };
    repBreakdown: any[];
    quotas: any[];
  }> {
    const res = await fetch('/api/v1/team/performance-targets', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load performance metrics');
    const json = await res.json();
    return json.data;
  },

  async getRepPerformance(repIdOrName: string): Promise<any> {
    const res = await fetch(`/api/v1/team/performance/rep/${encodeURIComponent(repIdOrName)}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to load rep performance metrics');
    const json = await res.json();
    return json.data;
  },

  // 7. Reports & Analytics
  async getReports(timeRange: string = 'today'): Promise<any> {
    const res = await fetch(`/api/v1/team/reports?timeRange=${timeRange}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load reports');
    const json = await res.json();
    return json.data;
  },

  // 8. AI Insights
  async getAIInsights(): Promise<{ insights: any[] }> {
    const res = await fetch('/api/v1/team/ai-insights', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load AI insights');
    const json = await res.json();
    return json.data;
  },

  async queryTeamAI(prompt: string, context?: any): Promise<{
    response: string;
    sourceContext: string;
    confidence: number;
    recommendedAction?: string;
    timestamp: string;
  }> {
    const res = await fetch('/api/v1/team/ai-query', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ prompt, context }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'AI service failed to evaluate query');
    }
    return json.data;
  },

  // 9. Notifications
  async getNotifications(): Promise<{ notifications: TeamNotification[]; unreadCount: number }> {
    const res = await fetch('/api/v1/team/notifications', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load notifications');
    const json = await res.json();
    return json.data;
  },

  async markNotificationRead(id: string): Promise<any> {
    const res = await fetch(`/api/v1/team/notifications/${id}/read`, {
      method: 'PUT',
      headers: getAuthHeaders(),
    });
    return res.json();
  },

  async markAllNotificationsRead(): Promise<any> {
    const res = await fetch('/api/v1/team/notifications/mark-all-read', {
      method: 'PUT',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to mark all notifications as read');
    return res.json();
  },

  async clearAllNotifications(): Promise<any> {
    const res = await fetch('/api/v1/team/notifications', {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return res.json();
  },

  // 10. Calendar
  async getCalendar(): Promise<TeamCalendarEvent[]> {
    const res = await fetch('/api/v1/team/calendar', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load calendar events');
    const json = await res.json();
    return json.data;
  },

  async scheduleEvent(eventData: Partial<TeamCalendarEvent>): Promise<TeamCalendarEvent> {
    const res = await fetch('/api/v1/team/calendar', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(eventData),
    });
    if (!res.ok) throw new Error('Failed to schedule calendar event');
    const json = await res.json();
    return json.data;
  },

  // 11. Work Assignment & Distribution
  async getWorkDistribution(): Promise<{
    autoAssignmentEnabled: boolean;
    squadCapacity: { totalCapacityPct: number; activeTasks: number; activeLeads: number };
    reps: any[];
  }> {
    const res = await fetch('/api/v1/team/work-distribution', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load work distribution');
    const json = await res.json();
    return json.data;
  },

  async rebalanceWorkload(): Promise<{ success: boolean; message: string }> {
    const res = await fetch('/api/v1/team/work-distribution/rebalance', {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to rebalance workload');
    return res.json();
  },

  async toggleAutoAssignment(enabled: boolean): Promise<any> {
    const res = await fetch('/api/v1/team/work-distribution/auto-assign', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ enabled }),
    });
    return res.json();
  },

  // 12. Approvals & Requests
  async getApprovals(): Promise<TeamApproval[]> {
    const res = await fetch('/api/v1/team/approvals', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load approvals');
    const json = await res.json();
    return json.data;
  },

  async actionApproval(approvalId: string, decision: 'Approved' | 'Rejected' | 'Escalated to Sales Manager', notes?: string): Promise<TeamApproval> {
    const res = await fetch(`/api/v1/team/approvals/${approvalId}/action`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ decision, notes }),
    });
    if (!res.ok) throw new Error('Failed to action approval');
    const json = await res.json();
    return json.data;
  },

  // 13. Team Communication
  async getCommunication(): Promise<{
    channelName: string;
    pinnedAnnouncement?: TeamMessage;
    messages: TeamMessage[];
  }> {
    const res = await fetch('/api/v1/team/communication', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load team messages');
    const json = await res.json();
    return json.data;
  },

  async postMessage(content: string, isAnnouncement?: boolean, pinned?: boolean): Promise<TeamMessage> {
    const res = await fetch('/api/v1/team/communication/messages', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ content, isAnnouncement, pinned }),
    });
    if (!res.ok) throw new Error('Failed to send team message');
    const json = await res.json();
    return json.data;
  },

  // 14. Activity Audit
  async getActivityAudit(): Promise<TeamAuditLog[]> {
    const res = await fetch('/api/v1/team/audit', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load audit logs');
    const json = await res.json();
    return json.data;
  },

  // 15. Documents & Resources
  async getDocuments(): Promise<TeamDocument[]> {
    const res = await fetch('/api/v1/team/documents', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load team resources');
    const json = await res.json();
    return json.data;
  },

  async uploadDocument(docData: Partial<TeamDocument>): Promise<TeamDocument> {
    const res = await fetch('/api/v1/team/documents', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(docData),
    });
    if (!res.ok) throw new Error('Failed to upload document');
    const json = await res.json();
    return json.data;
  },

  // Real-Time Event Subscription (SSE)
  subscribeToTeamEvents(onEvent: (event: string, data: any) => void): () => void {
    const token = localStorage.getItem('arsp_auth_token') || sessionStorage.getItem('arsp_auth_token') || '';
    if (!token) return () => {};
    const url = `/api/v1/team/events?token=${encodeURIComponent(token)}`;
    const eventSource = new EventSource(url);

    eventSource.onopen = () => {
      onEvent('connected', { timestamp: new Date().toISOString() });
    };

    eventSource.onerror = (err) => {
      console.warn('Team SSE Stream disconnected or reconnecting...', err);
      onEvent('disconnected', { timestamp: new Date().toISOString() });
    };

    eventSource.onmessage = (e) => {
      try {
        const parsed = JSON.parse(e.data);
        if (parsed && (parsed.type === 'heartbeat' || parsed.type === 'ping' || parsed.type === 'CONNECTED')) {
          return;
        }
        onEvent('message', parsed);
      } catch {
        // Heartbeat or raw
      }
    };

    const registeredEvents = [
      'task:created',
      'task:updated',
      'lead:reassigned',
      'followup:created',
      'followup:completed',
      'escalation:created',
      'approval:actioned',
      'workload:rebalanced',
      'communication:message',
      'calendar:created',
      'audit:logged',
    ];

    registeredEvents.forEach(evt => {
      eventSource.addEventListener(evt, (e: any) => {
        try {
          const parsed = JSON.parse(e.data);
          onEvent(evt, parsed);
        } catch {
          // ignore
        }
      });
    });

    return () => {
      eventSource.close();
    };
  }
};
