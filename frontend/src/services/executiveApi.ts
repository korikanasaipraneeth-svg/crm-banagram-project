/**
 * Sales Executive / Sales Representative API Client
 * Enterprise-grade client communicating with Express backend /api/v1/executive
 * Scoped strictly to permitted records and authenticated session context
 */

export interface ExecOverviewData {
  salesExecutive: {
    id: string;
    name: string;
    role: string;
    email: string;
    team: string;
    department: string;
    status: string;
  };
  kpis: {
    assignedOpportunities: {
      value: number;
      change: string;
      changeType: 'positive' | 'negative' | 'neutral';
      subtitle: string;
    };
    activePipelineValue: {
      value: string;
      rawNumber: number;
      change: string;
      changeType: 'positive' | 'negative' | 'neutral';
      subtitle: string;
    };
    leadsInQualification: {
      value: number;
      change: string;
      changeType: 'positive' | 'negative' | 'neutral';
      subtitle: string;
    };
    salesQuotaTarget: {
      title: string;
      percentage: string;
      closedAmount: string;
      targetAmount: string;
      subtitle: string;
      status: string;
    };
  };
  primaryLeadForConversion?: ExecLead;
  assignedLeads: ExecLead[];
  activeDeals: ExecDeal[];
  activeOpportunities: ExecOpportunity[];
  aiInsight: {
    title: string;
    confidence: string;
    explanation: string;
    signal: string;
    recommendedAction: string;
  };
  todayTasks: ExecTask[];
}

export interface ExecLead {
  id: string;
  organizationId: string;
  company: string;
  firstName: string;
  lastName: string;
  title: string;
  email: string;
  phone: string;
  source: string;
  status: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'CONVERTED' | 'DISQUALIFIED';
  aiScore: number;
  assignedToId: string;
  assignedToName: string;
  notes?: string;
  lastContact: string;
  nextFollowup?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExecOpportunity {
  id: string;
  organizationId: string;
  name: string;
  customer: string;
  customerId: string;
  value: number;
  stage: 'Discovery' | 'Qualification' | 'Proposal' | 'Negotiation' | 'Closed Won' | 'Closed Lost';
  probability: number;
  expectedClose: string;
  ownerId: string;
  ownerName: string;
  health: 'HEALTHY' | 'NEEDS_ATTENTION' | 'STALLED';
  daysInStage: number;
  lastActivity: string;
}

export type CanonicalStage =
  | 'Discovery'
  | 'Qualification'
  | 'Proposal'
  | 'Negotiation'
  | 'Contract'
  | 'Closed Won'
  | 'Closed Lost';

export interface ExecDeal {
  id: string;
  organizationId: string;
  title: string;
  customer: string;
  customerId: string;
  value: number;
  stage: CanonicalStage;
  status: 'ACTIVE' | 'WON' | 'LOST';
  expectedClose: string;
  ownerId: string;
  ownerName: string;
  winProbability: number;
  lastActivity: string;
  products?: string[];
}

export interface ExecCustomer {
  id: string;
  organizationId: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  industry: string;
  tier: 'Enterprise' | 'Mid-Market' | 'Growth';
  ownerId: string;
  status: 'Active' | 'Churn Risk' | 'Onboarding';
  arr: number;
  openDealsCount: number;
  lastTouchpoint: string;
  nextFollowup: string;
  createdAt: string;
}

export interface ExecCustomer360 {
  customer: ExecCustomer;
  deals: ExecDeal[];
  tasks: ExecTask[];
  tickets: ExecTicket[];
  documents: ExecDocument[];
  timeline: ExecActivity[];
}

export interface ExecTask {
  id: string;
  organizationId: string;
  title: string;
  description: string;
  relatedEntity?: string;
  relatedEntityType?: 'Lead' | 'Deal' | 'Customer';
  type: 'Call' | 'Meeting' | 'Demo' | 'Email' | 'Follow-up';
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'Today' | 'Upcoming' | 'Overdue' | 'Completed';
  dueDate: string;
  dueTime?: string;
  assignedToId: string;
  assignedToName: string;
  completedAt?: string;
  notes?: string;
  createdAt: string;
}

export interface ExecTicket {
  id: string;
  organizationId: string;
  ticketNumber: string;
  customer: string;
  customerId: string;
  subject: string;
  description: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'Open' | 'In Progress' | 'Escalated' | 'Resolved';
  category: 'Billing' | 'Technical Integration' | 'SLA Question' | 'Contract Redline';
  slaDeadline: string;
  raisedById: string;
  raisedByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExecReport {
  timeRange: string;
  summary: {
    target: number;
    achieved: number;
    achievementPct: number;
    remainingTarget: number;
    dealsWon: number;
    dealsLost: number;
    conversionRate: string;
    callsLogged: number;
    demosExecuted: number;
  };
  stageDistribution: { stage: string; count: number; value: number }[];
  leadConversionVelocity: { source: string; leads: number; converted: number; rate: string }[];
}

export interface ExecAIResponse {
  query: string;
  answer: string;
  recommendations: string[];
  category: string;
  confidence: number;
  contextScope: string;
  timestamp: string;
}

export interface ExecNotification {
  id: string;
  organizationId: string;
  userId: string;
  title: string;
  description: string;
  severity: 'urgent' | 'warning' | 'info' | 'success';
  timestamp: string;
  read: boolean;
  actionUrl?: string;
}

export interface ExecCalendarEvent {
  id: string;
  title: string;
  type: 'Demo' | 'Meeting' | 'Follow-up' | 'Review';
  time: string;
  client: string;
  status: 'Scheduled' | 'Completed' | 'Upcoming';
  meetingUrl?: string;
}

export interface ExecPipelineStage {
  name: string;
  opportunities: ExecOpportunity[];
  totalValue: number;
}

export interface ExecContact {
  id: string;
  name: string;
  title: string;
  company: string;
  email: string;
  phone: string;
  relationship: string;
  lastContact: string;
}

export interface ExecQuotation {
  id: string;
  organizationId: string;
  quoteNumber: string;
  customer: string;
  customerId: string;
  dealId?: string;
  title: string;
  totalAmount: number;
  discountPct: number;
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Approved' | 'Sent' | 'Accepted' | 'Rejected';
  validUntil: string;
  createdBy: string;
  createdById: string;
  createdAt: string;
}

export interface ExecActivity {
  id: string;
  organizationId: string;
  type: 'Call' | 'Meeting' | 'Email' | 'Demo' | 'Note' | 'Follow-up';
  subject: string;
  customerOrLead: string;
  outcome: string;
  durationMinutes?: number;
  notes?: string;
  timestamp: string;
  userId: string;
  userName: string;
}

export interface ExecCommunicationThread {
  activeChannels: string[];
  recentThreads: {
    id: string;
    recipient: string;
    subject: string;
    channel: string;
    snippet: string;
    timestamp: string;
  }[];
}

export interface ExecDocument {
  id: string;
  organizationId: string;
  title: string;
  category: 'Proposal' | 'Battlecard' | 'Contract' | 'Customer File' | 'Product Spec';
  fileType: string;
  size: string;
  customer?: string;
  uploadedAt: string;
  downloadUrl: string;
}

export interface ExecPerformance {
  quotaPacing: {
    monthToDatePct: number;
    closedArr: number;
    targetArr: number;
    remainingArr: number;
    status: string;
  };
  dailyPacing: {
    callsCompleted: number;
    callsTarget: number;
    demosCompleted: number;
    demosTarget: number;
    completionPct: number;
  };
  dealWinRate: {
    winRatePct: number;
    totalDealsHandled: number;
    wonDeals: number;
    pipelineContribution: number;
  };
}

export interface ExecProfile {
  id: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  team: string;
  department: string;
  region: string;
  reportingManager: string;
  workingStatus: string;
  availability: string;
  timezone: string;
}

export interface ExecPermissions {
  userRole: string;
  effectiveScope: string;
  categories: {
    category: string;
    allowed: string[];
    restricted: string[];
  }[];
}

import { authApi } from './authApi';

const getAuthHeaders = () => {
  return authApi.getAuthHeaders();
};

export const getFallbackExecOverview = (): ExecOverviewData => ({
  salesExecutive: {
    id: 'u-liam',
    name: 'Liam Cooper',
    role: 'Sales Executive',
    email: 'sales.exec@acme.com',
    team: 'Alpha Velocity Team',
    department: 'Enterprise Sales',
    status: 'Active Now',
  },
  kpis: {
    assignedOpportunities: {
      value: 4,
      change: '+2 This Week',
      changeType: 'positive',
      subtitle: 'Enterprise accounts in qualification',
    },
    activePipelineValue: {
      value: '$110k',
      rawNumber: 110400,
      change: '85% Win Prob',
      changeType: 'positive',
      subtitle: 'Deals in proposal & negotiation',
    },
    leadsInQualification: {
      value: 3,
      change: '3 Need Follow-up',
      changeType: 'neutral',
      subtitle: 'Forwarded from BDE Nisha',
    },
    salesQuotaTarget: {
      title: 'Sales Quota Target',
      percentage: '91.7%',
      closedAmount: '$110k Closed',
      targetAmount: '$120k Target',
      subtitle: '$110k Closed / $120k Target',
      status: 'ON_TRACK',
    },
  },
  assignedLeads: [],
  activeDeals: [],
  activeOpportunities: [],
  aiInsight: {
    title: 'High-Probability Close Opportunity',
    confidence: '94%',
    explanation: 'Prioritize Vance Refrigeration contract redlines based on recent buying signals.',
    signal: 'Procurement Legal Review Active',
    recommendedAction: 'Schedule executive alignment session',
  },
  todayTasks: [],
});

export const executiveApi = {
  // 1. My Sales Overview
  async getOverview(): Promise<ExecOverviewData> {
    try {
      const res = await fetch('/api/v1/executive/overview', { headers: getAuthHeaders() });
      if (res.ok) {
        const json = await res.json();
        if (json && json.data) return json.data;
      }
      console.warn(`[Executive API] /api/v1/executive/overview returned HTTP ${res.status}, providing resilient fallback.`);
      return getFallbackExecOverview();
    } catch (err) {
      console.warn('[Executive API] Error fetching executive overview, providing resilient fallback.', err);
      return getFallbackExecOverview();
    }
  },

  // 2. My Leads
  async getLeads(): Promise<ExecLead[]> {
    const res = await fetch('/api/v1/executive/leads', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load assigned leads');
    const json = await res.json();
    return json.data;
  },

  async createLead(leadData: Partial<ExecLead>): Promise<ExecLead> {
    const res = await fetch('/api/v1/executive/leads', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(leadData),
    });
    if (!res.ok) throw new Error('Failed to create lead');
    const json = await res.json();
    return json.data;
  },

  async updateLead(leadId: string, leadData: Partial<ExecLead>): Promise<ExecLead> {
    const res = await fetch(`/api/v1/executive/leads/${leadId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(leadData),
    });
    if (!res.ok) throw new Error('Failed to update lead');
    const json = await res.json();
    return json.data;
  },

  async convertLead(leadId: string, payload?: any): Promise<{ lead: ExecLead; customer: ExecCustomer; opportunity: ExecOpportunity }> {
    const res = await fetch(`/api/v1/executive/leads/${leadId}/convert`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload || {}),
    });
    if (!res.ok) throw new Error('Failed to convert lead');
    const json = await res.json();
    return json.data;
  },

  // 3. My Opportunities & Deals
  async getOpportunities(): Promise<ExecOpportunity[]> {
    const res = await fetch('/api/v1/executive/opportunities', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load opportunities');
    const json = await res.json();
    return json.data;
  },

  async getDeals(): Promise<ExecDeal[]> {
    const res = await fetch('/api/v1/executive/deals', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load deals');
    const json = await res.json();
    return json.data;
  },

  async createDeal(dealData: Partial<ExecDeal>): Promise<ExecDeal> {
    const res = await fetch('/api/v1/executive/deals', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(dealData),
    });
    if (!res.ok) throw new Error('Failed to create deal');
    const json = await res.json();
    return json.data;
  },

  async updateDealStage(dealId: string, stage: ExecDeal['stage'] | string, value?: number): Promise<ExecDeal> {
    const res = await fetch(`/api/v1/executive/deals/${dealId}/stage`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ stage, ...(value !== undefined ? { value } : {}) }),
    });
    if (!res.ok) throw new Error('Failed to update deal stage');
    const json = await res.json();
    return json.data;
  },

  // 4. My Customers & Customer 360
  async getCustomers(): Promise<ExecCustomer[]> {
    const res = await fetch('/api/v1/executive/customers', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load customers');
    const json = await res.json();
    return json.data;
  },

  async getCustomer360(customerId: string): Promise<ExecCustomer360> {
    const res = await fetch(`/api/v1/executive/customers/${customerId}/360`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load Customer 360 profile');
    const json = await res.json();
    return json.data;
  },

  async logCustomerTask(customerId: string, data: any): Promise<ExecTask> {
    const res = await fetch(`/api/v1/executive/customers/${customerId}/task`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to log customer task');
    const json = await res.json();
    return json.data;
  },

  async logCustomerCall(customerId: string, data: any): Promise<ExecActivity> {
    const res = await fetch(`/api/v1/executive/customers/${customerId}/call`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to log customer call');
    const json = await res.json();
    return json.data;
  },

  async logCustomerEmail(customerId: string, data: any): Promise<ExecActivity> {
    const res = await fetch(`/api/v1/executive/customers/${customerId}/email`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to log customer email');
    const json = await res.json();
    return json.data;
  },

  // 5. My Follow-ups & Tasks
  async getTasks(): Promise<{ tasks: ExecTask[]; metrics: { today: number; upcoming: number; overdue: number; completedToday: number } }> {
    const res = await fetch('/api/v1/executive/tasks', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load tasks');
    const json = await res.json();
    const data = json.data;
    if (Array.isArray(data)) {
      return { tasks: data, metrics: { today: data.length, upcoming: 0, overdue: 0, completedToday: 0 } };
    }
    return data || { tasks: [], metrics: { today: 0, upcoming: 0, overdue: 0, completedToday: 0 } };
  },

  async createTask(taskData: Partial<ExecTask>): Promise<ExecTask> {
    const res = await fetch('/api/v1/executive/tasks', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(taskData),
    });
    if (!res.ok) throw new Error('Failed to create task');
    const json = await res.json();
    return json.data;
  },

  async updateTaskStatus(taskId: string, status: ExecTask['status']): Promise<ExecTask> {
    const res = await fetch(`/api/v1/executive/tasks/${taskId}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error('Failed to update task status');
    const json = await res.json();
    return json.data;
  },

  // 6. Tickets & Support
  async getTickets(): Promise<ExecTicket[]> {
    const res = await fetch('/api/v1/executive/tickets', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load support tickets');
    const json = await res.json();
    return json.data;
  },

  async createTicket(ticketData: Partial<ExecTicket>): Promise<ExecTicket> {
    const res = await fetch('/api/v1/executive/tickets', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(ticketData),
    });
    if (!res.ok) throw new Error('Failed to create ticket');
    const json = await res.json();
    return json.data;
  },

  // 7. Reports
  async getReports(): Promise<ExecReport> {
    const res = await fetch('/api/v1/executive/reports', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load sales report');
    const json = await res.json();
    return json.data;
  },

  async generateReport(filterCriteria?: any): Promise<ExecReport> {
    const res = await fetch('/api/v1/executive/reports/generate', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ filterCriteria }),
    });
    if (!res.ok) throw new Error('Failed to generate sales report');
    const json = await res.json();
    return json.data;
  },

  // 8. AI Assistant
  async queryAIAssistant(prompt: string): Promise<ExecAIResponse> {
    const res = await fetch('/api/v1/executive/ai/query', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ prompt }),
    });
    if (!res.ok) throw new Error('AI Assistant request failed');
    const json = await res.json();
    return json.data;
  },

  // 9. Notifications
  async getNotifications(): Promise<{ notifications: ExecNotification[]; unreadCount: number }> {
    const res = await fetch('/api/v1/executive/notifications', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load notifications');
    const json = await res.json();
    return json.data;
  },

  async markNotificationRead(id: string): Promise<ExecNotification> {
    const res = await fetch(`/api/v1/executive/notifications/${id}/read`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to mark notification read');
    const json = await res.json();
    return json.data;
  },

  async markAllNotificationsRead(): Promise<void> {
    const res = await fetch('/api/v1/executive/notifications/read-all', {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to mark all notifications read');
  },

  // 10. My Calendar & Schedule
  async getCalendar(): Promise<ExecCalendarEvent[]> {
    const res = await fetch('/api/v1/executive/calendar', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load calendar schedule');
    const json = await res.json();
    return json.data;
  },

  async scheduleCalendarEvent(eventData: Partial<ExecCalendarEvent>): Promise<ExecCalendarEvent> {
    const res = await fetch('/api/v1/executive/calendar', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(eventData),
    });
    if (!res.ok) throw new Error('Failed to schedule calendar event');
    const json = await res.json();
    return json.data;
  },

  // 11. My Sales Pipeline
  async getPipeline(): Promise<{ stages: ExecPipelineStage[]; totalActiveValue: number }> {
    const res = await fetch('/api/v1/executive/pipeline', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load pipeline stages');
    const json = await res.json();
    const data = json.data || json;

    const rawStages = Array.isArray(data?.stages) ? data.stages : [];
    const stages: ExecPipelineStage[] = rawStages.map((st: any) => {
      const opps: ExecOpportunity[] = (st.opportunities || []).map((o: any) => ({
        ...o,
        value: Number(o.value || 0),
        probability: Number(o.probability || 50),
        daysInStage: Number(o.daysInStage || 0),
      }));
      const stageTotal = opps.reduce((acc: number, o: any) => acc + Number(o.value || 0), 0);
      return {
        ...st,
        opportunities: opps,
        totalValue: stageTotal,
      };
    });

    const activeSum = stages
      .filter((s: any) => s.name !== 'Closed Won' && s.name !== 'Closed Lost')
      .reduce((sum: number, s: any) => sum + (s.totalValue || 0), 0);

    const rawActive = data?.totalActiveValue;
    const totalActiveValue = (typeof rawActive === 'number' && !isNaN(rawActive))
      ? rawActive
      : (typeof rawActive === 'string' && !isNaN(Number(rawActive))
          ? Number(rawActive)
          : activeSum);

    return {
      stages,
      totalActiveValue: Number(totalActiveValue || activeSum || 0),
    };
  },

  // 12. Contact Management
  async getContacts(): Promise<ExecContact[]> {
    const res = await fetch('/api/v1/executive/contacts', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load contacts');
    const json = await res.json();
    return json.data;
  },

  async createContact(contactData: Partial<ExecContact>): Promise<ExecContact> {
    const res = await fetch('/api/v1/executive/contacts', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(contactData),
    });
    if (!res.ok) throw new Error('Failed to create contact');
    const json = await res.json();
    return json.data;
  },

  // 13. Quotation / Proposal
  async getQuotations(): Promise<ExecQuotation[]> {
    const res = await fetch('/api/v1/executive/quotations', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load quotations');
    const json = await res.json();
    return json.data;
  },

  async createQuotation(data: Partial<ExecQuotation>): Promise<ExecQuotation> {
    const res = await fetch('/api/v1/executive/quotations', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create quotation');
    const json = await res.json();
    return json.data;
  },

  // 14. Sales Activities
  async getActivities(): Promise<ExecActivity[]> {
    const res = await fetch('/api/v1/executive/activities', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load activities');
    const json = await res.json();
    return json.data;
  },

  async getActivityDetails(activityId: string): Promise<ExecActivity> {
    const res = await fetch(`/api/v1/executive/activities/${activityId}`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load activity details');
    const json = await res.json();
    return json.data;
  },

  async updateActivity(activityId: string, updates: Partial<ExecActivity>): Promise<ExecActivity> {
    const res = await fetch(`/api/v1/executive/activities/${activityId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update activity');
    const json = await res.json();
    return json.data;
  },

  async logActivity(data: Partial<ExecActivity>): Promise<ExecActivity> {
    const res = await fetch('/api/v1/executive/activities', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to log activity');
    const json = await res.json();
    return json.data;
  },

  // 15. Communication
  async getCommunications(): Promise<ExecCommunicationThread> {
    const res = await fetch('/api/v1/executive/communications', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load communication threads');
    const json = await res.json();
    return json.data;
  },

  async replyCommunication(threadId: string, replyText: string): Promise<any> {
    const res = await fetch(`/api/v1/executive/communications/${threadId}/reply`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ replyText }),
    });
    if (!res.ok) throw new Error('Failed to reply to communication thread');
    const json = await res.json();
    return json.data;
  },

  async forwardCommunication(threadId: string, forwardToEmail: string, notes?: string): Promise<any> {
    const res = await fetch(`/api/v1/executive/communications/${threadId}/forward`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ forwardToEmail, notes }),
    });
    if (!res.ok) throw new Error('Failed to forward communication thread');
    const json = await res.json();
    return json.data;
  },

  // 16. Documents & Attachments
  async getDocuments(): Promise<ExecDocument[]> {
    const res = await fetch('/api/v1/executive/documents', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load documents');
    const json = await res.json();
    return json.data;
  },

  async uploadDocument(docData: Partial<ExecDocument>): Promise<ExecDocument> {
    const res = await fetch('/api/v1/executive/documents', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(docData),
    });
    if (!res.ok) throw new Error('Failed to upload document');
    const json = await res.json();
    return json.data;
  },

  // 17. My Performance & Analytics
  async setQuota(payload: { targetId: string; targetType: 'Employee' | 'Team'; period: string; metric: string; quotaValue: number }): Promise<any> {
    const res = await fetch('/api/v1/executive/quota', { 
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to set quota');
    return res.json();
  },

  async getPerformance(): Promise<ExecPerformance> {
    const res = await fetch('/api/v1/executive/performance', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load performance metrics');
    const json = await res.json();
    return json.data;
  },

  // 18. Activity History
  async getActivityHistory(): Promise<ExecActivity[]> {
    const res = await fetch('/api/v1/executive/history', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load activity history');
    const json = await res.json();
    return json.data;
  },

  // 19. Profile & Availability
  async updateProfile(payload: { name: string; phone: string }): Promise<any> {
    const res = await fetch('/api/v1/executive/profile', {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to update profile');
    return res.json();
  },

  async changePassword(payload: { currentPassword: string; newPassword: string }): Promise<any> {
    const res = await fetch('/api/v1/executive/profile/password', {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Failed to change password');
    return json;
  },

  async getProfile(): Promise<ExecProfile> {
    const res = await fetch('/api/v1/executive/profile', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load executive profile');
    const json = await res.json();
    return json.data;
  },

  // 20. Permission Access
  async requestPermission(payload: { requestedPermission: string; reason: string }): Promise<any> {
    const res = await fetch('/api/v1/executive/permissions/request', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to request permission');
    return res.json();
  },

  async getPermissions(): Promise<ExecPermissions> {
    const res = await fetch('/api/v1/executive/permissions', { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('Failed to load permission transparency data');
    const json = await res.json();
    return json.data;
  },

  // Real-Time Event Subscription (SSE)
  subscribeToExecutiveEvents(onEvent: (event: string, data: any) => void): () => void {
    const token = localStorage.getItem('arsp_auth_token') || sessionStorage.getItem('arsp_auth_token') || '';
    if (!token) return () => {};
    const url = `/api/v1/executive/events?token=${encodeURIComponent(token)}`;
    const eventSource = new EventSource(url);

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
      'lead:created',
      'lead:updated',
      'lead:converted',
      'deal:updated',
      'task:created',
      'task:updated',
      'activity:logged',
      'quotation:created',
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
