import { authApi, handleApiResponse } from './authApi';

function getHeaders() {
  const token = authApi.getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const leadIntelligenceApi = {
  async getDashboard(leadId: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/ai/lead-intelligence/leads/${leadId}`, { headers: getHeaders() });
    return handleApiResponse(res);
  },

  async generateSummary(leadId: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/ai/lead-intelligence/leads/${leadId}/summary`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },

  async generateQualification(leadId: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/ai/lead-intelligence/leads/${leadId}/qualification`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },

  async generateNextBestActions(leadId: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/ai/lead-intelligence/leads/${leadId}/next-best-actions`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },

  async actOnAction(leadId: string, actionId: string, decision: 'ACCEPT' | 'DISMISS' | 'COMPLETE'): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/ai/lead-intelligence/leads/${leadId}/next-best-actions/${actionId}/act`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ decision }),
    });
    return handleApiResponse(res);
  },

  async submitFeedback(leadId: string, payload: { insightId?: string; executionId?: string; rating: string; comment?: string }): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/ai/lead-intelligence/leads/${leadId}/feedback`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
};
