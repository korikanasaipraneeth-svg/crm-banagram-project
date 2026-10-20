import { authApi } from './authApi';
import { crmStorage, GlobalSearchResult } from './crmStorage';

export interface SearchApiResponse {
  success: boolean;
  query: string;
  totalCount: number;
  counts: Record<string, number>;
  results: GlobalSearchResult[];
  error?: string;
}

let activeAbortController: AbortController | null = null;

export const searchApi = {
  /**
   * Authoritative Unified Global Search across Leads, Customers, Deals, Tickets, Tasks, Employees.
   * Cancels prior in-flight requests and falls back to resilient offline storage if needed.
   */
  async search(
    query: string,
    category = 'ALL',
    limit = 20,
    tenantId?: string,
    role?: string,
    isPlatformAdmin = false
  ): Promise<SearchApiResponse> {
    const q = (query || '').trim();

    // Cancel prior pending request to avoid stale race conditions
    if (activeAbortController) {
      activeAbortController.abort();
    }
    activeAbortController = new AbortController();
    const currentSignal = activeAbortController.signal;

    const token = authApi.getToken();
    const effectiveTenant = tenantId || authApi.getTenantId() || 'tenant-acme';

    // If authenticated, perform authoritative PostgreSQL search via backend API
    if (token) {
      try {
        const params = new URLSearchParams();
        if (q) params.set('q', q);
        if (category && category !== 'ALL') params.set('category', category);
        if (limit) params.set('limit', String(limit));
        if (effectiveTenant) params.set('tenantId', effectiveTenant);

        const url = `/api/v1/search?${params.toString()}`;
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'x-tenant-id': effectiveTenant,
        };

        const res = await fetch(url, {
          method: 'GET',
          headers,
          signal: currentSignal,
        });

        if (res.ok) {
          const data: SearchApiResponse = await res.json();
          return data;
        }

        // If backend returned 403 or specific auth error, rethrow/handle cleanly
        if (res.status === 401 || res.status === 403) {
          console.warn('[SearchApi] Server authorization restricted search:', res.status);
        }
      } catch (err: any) {
        if (err.name === 'AbortError') {
          // Handled silently by caller
          throw err;
        }
        console.warn('[SearchApi] Backend search request failed, checking offline fallback:', err.message);
      }
    }

    // Resilient fallback to local storage index (e.g. offline demo mode)
    const localRes = crmStorage.universalGlobalSearch(q, effectiveTenant, isPlatformAdmin, role);
    let filtered = localRes.results;
    if (category && category !== 'ALL') {
      filtered = filtered.filter(r => r.type.toUpperCase() === category.toUpperCase());
    }

    return {
      success: true,
      query: q,
      totalCount: filtered.length,
      counts: localRes.categoryCounts,
      results: filtered.slice(0, limit),
    };
  },
};
