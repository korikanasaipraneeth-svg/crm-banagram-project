import { authApi, handleApiResponse } from './authApi';

function getHeaders() {
  const token = authApi.getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ============================================================================
// 1. ADVANCED REPORTING API
// ============================================================================
export const reportingApi = {
  async runPivot(payload: {
    dataset: 'deals' | 'leads';
    groupBy: string;
    filters?: Record<string, any>;
    page?: number;
    limit?: number;
  }): Promise<{ data: any }> {
    const res = await fetch('/api/v1/reports/run', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
  async exportCsv(payload: { dataset: 'deals' | 'leads'; groupBy: string; filters?: Record<string, any> }): Promise<Blob> {
    const res = await fetch('/api/v1/reports/export/csv', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('CSV export failed');
    return res.blob();
  },
  async listSaved(): Promise<{ data: any[] }> {
    const res = await fetch('/api/v1/reports/saved', { headers: getHeaders() });
    return handleApiResponse(res);
  },
  async saveReport(payload: { name: string; dataset: 'deals' | 'leads'; groupBy: string; filters?: Record<string, any>; isShared?: boolean }): Promise<{ data: any }> {
    const res = await fetch('/api/v1/reports/saved', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
  async deleteSaved(id: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/reports/saved/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleApiResponse(res);
  },
};

// ============================================================================
// 2. SALES FORECASTING API
// ============================================================================
export const forecastingApi = {
  async getForecast(): Promise<{ data: any }> {
    const res = await fetch('/api/v1/forecasting', { headers: getHeaders() });
    return handleApiResponse(res);
  },
  async upsertTarget(payload: {
    periodType: 'monthly' | 'quarterly';
    periodKey: string;
    scopeType: 'tenant' | 'team' | 'user';
    scopeId: string;
    scopeName: string;
    targetAmount: number;
  }): Promise<{ data: any }> {
    const res = await fetch('/api/v1/forecasting/targets', {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
};

// ============================================================================
// 3. AUTOMATION RULE ENGINE API
// ============================================================================
export const automationApi = {
  async listRules(): Promise<{ data: any[] }> {
    const res = await fetch('/api/v1/automation/rules', { headers: getHeaders() });
    return handleApiResponse(res);
  },
  async createRule(payload: {
    name: string;
    description?: string;
    triggerEvent: string;
    conditions?: { field: string; operator: string; value: string | number }[];
    actions: { type: string; params: Record<string, any> }[];
    requiresHumanApproval?: boolean;
  }): Promise<{ data: any }> {
    const res = await fetch('/api/v1/automation/rules', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
  async updateRule(id: string, payload: { isActive?: boolean; name?: string }): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/automation/rules/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleApiResponse(res);
  },
  async dryRun(id: string, samplePayload: Record<string, any>): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/automation/rules/${encodeURIComponent(id)}/dry-run`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(samplePayload),
    });
    return handleApiResponse(res);
  },
  async listExecutions(): Promise<{ data: any[] }> {
    const res = await fetch('/api/v1/automation/executions', { headers: getHeaders() });
    return handleApiResponse(res);
  },
  async retryExecution(id: string): Promise<{ data: any }> {
    const res = await fetch(`/api/v1/automation/executions/${encodeURIComponent(id)}/retry`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({}),
    });
    return handleApiResponse(res);
  },
  async listAudit(): Promise<{ data: any[] }> {
    const res = await fetch('/api/v1/automation/audit', { headers: getHeaders() });
    return handleApiResponse(res);
  },
  async runScheduledSweep(): Promise<{ data: { evaluatedRules?: number; triggeredExecutions?: number; [key: string]: any } }> {
    const res = await fetch('/api/v1/automation/run-scheduled', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({}),
    });
    return handleApiResponse(res);
  },
};
