import { authApi, handleApiResponse } from './authApi';

function getHeaders() {
  const token = authApi.getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const salesIntelligenceApi = {
  async assessDealRisk(dealId: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/ai/sales-intelligence/deals/${encodeURIComponent(dealId)}/risk`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },

  async assessWinProbability(dealId: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/ai/sales-intelligence/deals/${encodeURIComponent(dealId)}/win-probability`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },

  async generateDealActions(dealId: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/ai/sales-intelligence/deals/${encodeURIComponent(dealId)}/actions`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },

  async actOnAction(actionId: string, decision: 'ACCEPT' | 'DISMISS'): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/ai/sales-intelligence/actions/${encodeURIComponent(actionId)}/act`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ decision }),
    });
    return handleApiResponse(res);
  },

  async getPipelineIntelligence(): Promise<{ data: any }> {
    const res = await fetch('/api/v1/ai/sales-intelligence/pipeline', { headers: getHeaders() });
    return handleApiResponse(res);
  },

  async getForecastExplanation(): Promise<{ data: any }> {
    const res = await fetch('/api/v1/ai/sales-intelligence/forecast-explanation', { headers: getHeaders() });
    return handleApiResponse(res);
  },

  async getSalesPerformance(salespersonId?: string): Promise<{ data: any }> {
    const q = salespersonId ? `?salespersonId=${encodeURIComponent(salespersonId)}` : '';
    const res = await fetch(`/api/v1/ai/sales-intelligence/performance${q}`, { headers: getHeaders() });
    return handleApiResponse(res);
  },

  async submitFeedback(insightId: string, rating: 'HELPFUL' | 'NOT_HELPFUL', notes?: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/ai/sales-intelligence/insights/${encodeURIComponent(insightId)}/feedback`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ rating, notes }),
    });
    return handleApiResponse(res);
  },

  async getHistory(): Promise<{ data: any }> {
    const res = await fetch('/api/v1/ai/sales-intelligence/history', { headers: getHeaders() });
    return handleApiResponse(res);
  },
};
