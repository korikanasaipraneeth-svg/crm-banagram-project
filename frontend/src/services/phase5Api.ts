import { authApi, handleApiResponse } from './authApi';

function getHeaders() {
  const token = authApi.getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const customerSuccessApi = {
  async getSuccessOverview(customerId: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/customer-success/customers/${encodeURIComponent(customerId)}/success-overview`, {
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },

  async assessHealth(customerId: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/customer-success/customers/${encodeURIComponent(customerId)}/health/assess`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },

  async assessSatisfaction(customerId: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/customer-success/customers/${encodeURIComponent(customerId)}/satisfaction/assess`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },

  async assessRetentionActions(customerId: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/customer-success/customers/${encodeURIComponent(customerId)}/retention-actions/assess`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },

  async updateRetentionAction(recommendationId: string, payload: { status: string; dismissReason?: string }): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/customer-success/retention-actions/${encodeURIComponent(recommendationId)}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async assessGrowthOpportunities(customerId: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/customer-success/customers/${encodeURIComponent(customerId)}/growth-opportunities/assess`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },

  async updateGrowthOpportunity(opportunityId: string, payload: { status: string; dismissReason?: string }): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/customer-success/growth-opportunities/${encodeURIComponent(opportunityId)}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async createSuccessAction(
    customerId: string,
    payload: { title: string; description?: string; priority?: string; dueDate?: string; recommendationId?: string }
  ): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/customer-success/customers/${encodeURIComponent(customerId)}/success-actions`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },

  async updateSuccessAction(actionId: string, payload: { status?: string; resolutionNotes?: string }): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/customer-success/success-actions/${encodeURIComponent(actionId)}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
};
