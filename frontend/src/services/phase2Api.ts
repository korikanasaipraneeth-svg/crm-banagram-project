import { authApi, handleApiResponse } from './authApi';

export type ChatterEntityType = 'lead' | 'opportunity' | 'deal' | 'customer' | 'contact' | 'ticket' | 'quotation';
export type ChatterMessageType = 'note' | 'email' | 'comment' | 'system' | 'activity_log';
export type ChatterVisibility = 'internal' | 'public';

export interface ChatterAttachment {
  id?: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  uploadedBy?: string;
  createdAt?: string;
}

export interface ChatterMessage {
  id: string;
  organizationId: string;
  entityType: ChatterEntityType;
  entityId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  messageType: ChatterMessageType;
  visibility: ChatterVisibility;
  body: string;
  mentions: string[];
  metadata: Record<string, any>;
  editHistory: { previousBody: string; editedBy: string; editedAt: string }[];
  editedAt: string | null;
  createdAt: string;
  attachments: ChatterAttachment[];
}

export interface RecordFollower {
  id: string;
  userId: string;
  userName: string;
  userEmail: string | null;
  subscribedEvents: string[];
  createdAt: string;
}

export type ActivityCategory = 'call' | 'email' | 'meeting' | 'demo' | 'follow_up' | 'task' | 'reminder' | 'custom';
export type ActivityPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface CrmActivity {
  id: string;
  organizationId: string;
  entityType: string;
  entityId: string;
  activityType: ActivityCategory;
  summary: string;
  notes: string;
  dueDate: string;
  priority: ActivityPriority;
  status: 'planned' | 'completed' | 'cancelled';
  isOverdue: boolean;
  dueBucket: 'overdue' | 'today' | 'planned' | 'completed' | 'cancelled';
  assignedToId: string;
  assignedToName: string;
  planId: string | null;
  planStepOrder: number | null;
  autoTriggerNext: boolean;
  completionNotes: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface ActivityPlan {
  id: string;
  name: string;
  entity_type: string;
  description: string | null;
  steps: {
    id: string;
    step_order: number;
    activity_type: ActivityCategory;
    summary: string;
    delay_days: number;
    notes: string | null;
  }[];
}

export interface PipelineKanbanCard {
  id: string;
  dealNumber: string;
  title: string;
  customerId: string;
  customerName: string;
  stage: string;
  status: 'ACTIVE' | 'WON' | 'LOST';
  expectedRevenue: number;
  probability: number;
  weightedRevenue: number;
  ownerId: string;
  ownerName: string;
  salesTeam: string | null;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  expectedClose: string | null;
  lostReasonId: string | null;
  lostReasonText: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  recurringRevenue?: number;
  recurringPlanMonths?: number;
  mrr?: number;
  version: number;
  nextActivity: { activity_type: string; summary: string; due_date: string } | null;
  activityIndicators: { overdueCount: number; todayCount: number; plannedCount: number };
}

export interface PipelineKanbanColumn {
  stage: string;
  sortOrder: number;
  defaultProbability: number;
  isWon: boolean;
  isLost: boolean;
  color: string;
  count: number;
  totalExpectedRevenue: number;
  totalWeightedRevenue: number;
  cards: PipelineKanbanCard[];
}

export interface PipelineKanbanResponse {
  columns: PipelineKanbanColumn[];
  summary: {
    totalDeals: number;
    totalExpectedRevenue: number;
    totalWeightedRevenue: number;
    wonRevenue: number;
  };
}

function getHeaders(json = true): HeadersInit {
  const token = authApi.getToken();
  return {
    ...(json ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const chatterApi = {
  async listMessages(
    entityType: ChatterEntityType,
    entityId: string,
    opts: { limit?: number; offset?: number; messageType?: string } = {}
  ): Promise<{ data: ChatterMessage[]; pagination: { total: number; limit: number; offset: number } }> {
    const qs = new URLSearchParams();
    if (opts.limit) qs.set('limit', String(opts.limit));
    if (opts.offset) qs.set('offset', String(opts.offset));
    if (opts.messageType) qs.set('messageType', opts.messageType);
    const res = await fetch(`/api/v1/chatter/${entityType}/${encodeURIComponent(entityId)}/messages?${qs.toString()}`, {
      headers: getHeaders(false),
    });
    return handleApiResponse(res);
  },

  async createMessage(
    entityType: ChatterEntityType,
    entityId: string,
    payload: {
      messageType?: ChatterMessageType;
      visibility?: ChatterVisibility;
      body: string;
      mentions?: string[];
      attachments?: ChatterAttachment[];
      attachmentIds?: string[];
    }
  ): Promise<{ data: ChatterMessage }> {
    const res = await fetch(`/api/v1/chatter/${entityType}/${encodeURIComponent(entityId)}/messages`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async uploadAttachments(
    entityType: ChatterEntityType,
    entityId: string,
    files: File[]
  ): Promise<{ data: ChatterAttachment[] }> {
    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));
    const token = authApi.getToken();
    const res = await fetch(`/api/v1/chatter/${entityType}/${encodeURIComponent(entityId)}/attachments`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    return handleApiResponse(res);
  },

  async downloadAttachment(attachmentId: string, fileName: string): Promise<void> {
    const res = await fetch(`/api/v1/chatter/attachments/${encodeURIComponent(attachmentId)}/download`, {
      headers: getHeaders(false),
    });
    if (!res.ok) {
      await handleApiResponse(res);
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  async deleteAttachment(attachmentId: string): Promise<{ data: { deleted: boolean; id: string } }> {
    const res = await fetch(`/api/v1/chatter/attachments/${encodeURIComponent(attachmentId)}`, {
      method: 'DELETE',
      headers: getHeaders(false),
    });
    return handleApiResponse(res);
  },

  async editMessage(messageId: string, body: string): Promise<{ data: ChatterMessage }> {
    const res = await fetch(`/api/v1/chatter/messages/${encodeURIComponent(messageId)}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ body }),
    });
    return handleApiResponse(res);
  },

  async deleteMessage(messageId: string): Promise<{ data: { deleted: boolean; id: string } }> {
    const res = await fetch(`/api/v1/chatter/messages/${encodeURIComponent(messageId)}`, {
      method: 'DELETE',
      headers: getHeaders(false),
    });
    return handleApiResponse(res);
  },

  async getFollowers(entityType: ChatterEntityType, entityId: string): Promise<{ data: RecordFollower[] }> {
    const res = await fetch(`/api/v1/chatter/${entityType}/${encodeURIComponent(entityId)}/followers`, {
      headers: getHeaders(false),
    });
    return handleApiResponse(res);
  },

  async follow(entityType: ChatterEntityType, entityId: string): Promise<{ data: RecordFollower }> {
    const res = await fetch(`/api/v1/chatter/${entityType}/${encodeURIComponent(entityId)}/follow`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({}),
    });
    return handleApiResponse(res);
  },

  async unfollow(entityType: ChatterEntityType, entityId: string): Promise<{ data: { unfollowed: boolean } }> {
    const res = await fetch(`/api/v1/chatter/${entityType}/${encodeURIComponent(entityId)}/follow`, {
      method: 'DELETE',
      headers: getHeaders(false),
    });
    return handleApiResponse(res);
  },
};

export const activitiesApi = {
  async getDashboard(): Promise<{
    data: {
      overdue: CrmActivity[];
      today: CrmActivity[];
      planned: CrmActivity[];
      completed: CrmActivity[];
      counts: { overdue: number; today: number; planned: number; completed: number };
    };
  }> {
    const res = await fetch('/api/v1/activities/dashboard', { headers: getHeaders(false) });
    return handleApiResponse(res);
  },

  async list(filter: { entityType?: string; entityId?: string; status?: string; bucket?: string } = {}): Promise<{ data: CrmActivity[] }> {
    const qs = new URLSearchParams();
    if (filter.entityType) qs.set('entityType', filter.entityType);
    if (filter.entityId) qs.set('entityId', filter.entityId);
    if (filter.status) qs.set('status', filter.status);
    if (filter.bucket) qs.set('bucket', filter.bucket);
    const res = await fetch(`/api/v1/activities?${qs.toString()}`, { headers: getHeaders(false) });
    return handleApiResponse(res);
  },

  async create(payload: {
    entityType: string;
    entityId: string;
    activityType: ActivityCategory;
    summary: string;
    notes?: string;
    dueDate: string;
    priority?: ActivityPriority;
  }): Promise<{ data: CrmActivity }> {
    const res = await fetch('/api/v1/activities', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async complete(id: string, completionNotes?: string, triggerNext = true): Promise<{ data: { completed: CrmActivity; nextActivity: CrmActivity | null } }> {
    const res = await fetch(`/api/v1/activities/${encodeURIComponent(id)}/complete`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ completionNotes, triggerNext }),
    });
    return handleApiResponse(res);
  },

  async reschedule(id: string, dueDate: string, notes?: string): Promise<{ data: CrmActivity }> {
    const res = await fetch(`/api/v1/activities/${encodeURIComponent(id)}/reschedule`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ dueDate, notes }),
    });
    return handleApiResponse(res);
  },

  async listPlans(): Promise<{ data: ActivityPlan[] }> {
    const res = await fetch('/api/v1/activities/plans', { headers: getHeaders(false) });
    return handleApiResponse(res);
  },

  async applyPlan(planId: string, entityType: string, entityId: string): Promise<{ data: CrmActivity }> {
    const res = await fetch(`/api/v1/activities/plans/${encodeURIComponent(planId)}/apply`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ entityType, entityId }),
    });
    return handleApiResponse(res);
  },
};

export const pipelineApi = {
  async getStages(): Promise<{ data: any[] }> {
    const res = await fetch('/api/v1/pipeline/stages', { headers: getHeaders(false) });
    return handleApiResponse(res);
  },

  async upsertStage(payload: {
    name: string;
    sortOrder: number;
    defaultProbability: number;
    isWon?: boolean;
    isLost?: boolean;
    color?: string;
  }): Promise<{ data: any }> {
    const res = await fetch('/api/v1/pipeline/stages', {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async getLostReasons(): Promise<{ data: { id: string; reason: string; category: string }[] }> {
    const res = await fetch('/api/v1/pipeline/lost-reasons', { headers: getHeaders(false) });
    return handleApiResponse(res);
  },

  async getKanban(filter: { ownerId?: string; priority?: string; search?: string } = {}): Promise<{ data: PipelineKanbanResponse }> {
    const qs = new URLSearchParams();
    if (filter.ownerId) qs.set('ownerId', filter.ownerId);
    if (filter.priority) qs.set('priority', filter.priority);
    if (filter.search) qs.set('search', filter.search);
    const res = await fetch(`/api/v1/pipeline/kanban?${qs.toString()}`, { headers: getHeaders(false) });
    return handleApiResponse(res);
  },

  async moveDeal(
    dealId: string,
    payload: {
      targetStage: string;
      probabilityOverride?: number;
      lostReasonId?: string;
      lostReasonText?: string;
      expectedVersion?: number;
    }
  ): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/pipeline/deals/${encodeURIComponent(dealId)}/move`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
};

export const leadLifecycleApi = {
  async findDuplicates(params: { email?: string; phone?: string; company?: string; excludeLeadId?: string }): Promise<{ data: any[] }> {
    const qs = new URLSearchParams();
    if (params.email) qs.set('email', params.email);
    if (params.phone) qs.set('phone', params.phone);
    if (params.company) qs.set('company', params.company);
    if (params.excludeLeadId) qs.set('excludeLeadId', params.excludeLeadId);
    const res = await fetch(`/api/v1/leads/duplicates?${qs.toString()}`, { headers: getHeaders(false) });
    return handleApiResponse(res);
  },

  async mergeLeads(primaryLeadId: string, duplicateLeadIds: string[]): Promise<{ data: any }> {
    const res = await fetch('/api/v1/leads/merge', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ primaryLeadId, duplicateLeadIds }),
    });
    return handleApiResponse(res);
  },

  async convertTransactional(
    leadId: string,
    payload: { createOpportunity?: boolean; opportunityTitle?: string; opportunityValue?: number; expectedClose?: string } = {}
  ): Promise<{
    data: {
      leadId: string;
      customerId: string;
      contactId: string;
      dealId: string | null;
      preservedCounts: { chatterMessages: number; attachments: number; followers: number; plannedActivitiesMoved: number };
    };
  }> {
    const res = await fetch(`/api/v1/leads/${encodeURIComponent(leadId)}/convert-transactional`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async previewCsvImport(csvText: string): Promise<{
    data: {
      headers: string[];
      totalRows: number;
      validRows: any[];
      duplicateRows: Array<{ rowNumber: number; email: string; company: string; matchedLeadId: string | null; reason: string }>;
      invalidRows: Array<{ rowNumber: number; errors: string[]; raw: Record<string, string> }>;
    };
  }> {
    const res = await fetch('/api/v1/leads/import/preview', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ csvText }),
    });
    return handleApiResponse(res);
  },

  async executeCsvImport(csvText: string, skipDuplicates = true): Promise<{
    data: {
      importedCount: number;
      skippedDuplicatesCount: number;
      invalidCount: number;
      createdLeadIds: string[];
    };
  }> {
    const res = await fetch('/api/v1/leads/import/execute', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ csvText, skipDuplicates }),
    });
    return handleApiResponse(res);
  },
};

export const quotationsApi = {
  async list(): Promise<{ data: any[] }> {
    const res = await fetch('/api/v1/quotations', { headers: getHeaders(false) });
    return handleApiResponse(res);
  },
  async create(payload: any): Promise<{ data: any }> {
    const res = await fetch('/api/v1/quotations', { method: 'POST', headers: getHeaders(), body: JSON.stringify(payload) });
    return handleApiResponse(res);
  },
  async update(id: string, patch: { discountPct?: number; status?: string; terms?: string }): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/quotations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(patch),
    });
    return handleApiResponse(res);
  },
  async remove(id: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/quotations/${encodeURIComponent(id)}`, { method: 'DELETE', headers: getHeaders(false) });
    return handleApiResponse(res);
  },
  async listProposals(): Promise<{ data: any[] }> {
    const res = await fetch('/api/v1/quotations/proposals', { headers: getHeaders(false) });
    return handleApiResponse(res);
  },
  async createProposal(payload: any): Promise<{ data: any }> {
    const res = await fetch('/api/v1/quotations/proposals', { method: 'POST', headers: getHeaders(), body: JSON.stringify(payload) });
    return handleApiResponse(res);
  },
  async importLegacy(quotations: any[]): Promise<{ data: { imported: number; skipped: number } }> {
    const res = await fetch('/api/v1/quotations/import-legacy', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ quotations }),
    });
    return handleApiResponse(res);
  },
};
