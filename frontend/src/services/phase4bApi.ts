import { authApi, handleApiResponse } from './authApi';

function getHeaders() {
  const token = authApi.getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export type CommChannel = 'email' | 'whatsapp' | 'instagram';
export type ReplyTone = 'professional' | 'friendly' | 'concise' | 'follow_up' | 'clarification';

export const commIntelligenceApi = {
  async getChannelStatus(): Promise<{ data: any }> {
    const res = await fetch('/api/v1/ai/communications/channels/status', { headers: getHeaders() });
    return handleApiResponse(res);
  },

  async summarize(payload: {
    channel: CommChannel;
    threadKey: string;
    entityType?: string;
    entityId?: string;
    inlineMessages?: { sender: string; body: string; timestamp?: string }[];
  }): Promise<{ data: any }> {
    const res = await fetch('/api/v1/ai/communications/summarize', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async correctClassification(insightId: string, payload: { intent?: string; sentiment?: string }): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/ai/communications/insights/${insightId}/classification`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async listDrafts(channel?: CommChannel): Promise<{ data: any[] }> {
    const qs = channel ? `?channel=${channel}` : '';
    const res = await fetch(`/api/v1/ai/communications/drafts${qs}`, { headers: getHeaders() });
    return handleApiResponse(res);
  },

  async generateDraft(payload: {
    channel: CommChannel;
    threadKey: string;
    entityType?: string;
    entityId?: string;
    recipient?: string;
    subject?: string;
    tone: ReplyTone;
    inlineMessages?: { sender: string; body: string; timestamp?: string }[];
  }): Promise<{ data: any }> {
    const res = await fetch('/api/v1/ai/communications/drafts', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async updateDraft(draftId: string, payload: { editedBody?: string; subject?: string; action?: 'REVIEW' | 'APPROVE' }): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/ai/communications/drafts/${draftId}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async deliverDraft(draftId: string, idempotencyKey?: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/ai/communications/drafts/${draftId}/deliver`, {
      method: 'POST',
      headers: {
        ...getHeaders(),
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      },
      body: JSON.stringify({ idempotencyKey }),
    });
    return handleApiResponse(res);
  },

  async generateFollowUps(payload: { channel: CommChannel; threadKey: string; entityType?: string; entityId?: string }): Promise<{ data: any }> {
    const res = await fetch('/api/v1/ai/communications/follow-ups', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async actOnFollowUp(recId: string, decision: 'ACCEPT' | 'DISMISS'): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/ai/communications/follow-ups/${recId}/act`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ decision }),
    });
    return handleApiResponse(res);
  },
};
