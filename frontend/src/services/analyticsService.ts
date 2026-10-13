import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { authApi } from './authApi';
import { isDemoMode } from './crmStorage';

// ==============================================================================
// 1. Authoritative Domain Types for Analytics & Reports
// ==============================================================================

export interface ExecutiveKPIs {
  totalRevenue: number;
  revenueGrowthPct: number | null; // null if no comparison data
  totalLeads: number;
  leadGrowthPct: number | null;
  newLeads: number;
  qualifiedLeads: number;
  convertedLeads: number;
  activeOpportunities: number;
  pipelineValue: number;
  dealsWon: number;
  wonValue: number;
  dealsLost: number;
  winRatePct: number;
  averageDealValue: number;
  conversionRatePct: number;
  salesCycleDays: number;
  followupsDue: number;
  meetingsCount: number;
  callsCount: number;
  emailsCount: number;
  activeCustomersCount: number;
  totalCustomersCount: number;
}

export interface SalesGrowthPoint {
  month: string;
  revenue: number;
  leads: number;
  deals: number;
  pipeline: number;
}

export interface LeadFunnelStage {
  stage: string;
  count: number;
  dropRatePct: number;
}

export interface PipelineStageData {
  stage: string;
  count: number;
  value: number;
  avgProbability: number;
  avgDaysInStage: number;
}

export interface StaleDeal {
  id: string;
  title: string;
  customer?: string;
  value: number;
  stage: string;
  daysInStage: number;
  ownerName?: string;
}

export interface LeadConversionSource {
  source: string;
  totalLeads: number;
  convertedLeads: number;
  rate: number;
  wonDeals: number;
  revenue: number;
}

export interface TopRep {
  name: string;
  dealsWon: number;
  revenue: number;
  activeDeals: number;
  activePipeline: number;
  leadsAssigned: number;
}

export interface DepartmentPerformance {
  id: string;
  name: string;
  code: string;
  headName: string;
  memberCount: number;
  budget: number;
  revenue: number;
  pipeline: number;
  dealsCount: number;
  attainmentPct: number;
}

export interface ProductPerformance {
  name: string;
  dealsCount: number;
  revenue: number;
  pipeline: number;
}

export interface CustomerAnalytics {
  totalCustomers: number;
  activeCustomers: number;
  totalContractValue: number;
  averageContractValue: number;
  industryDistribution: Array<{ industry: string; count: number }>;
  tierDistribution: Array<{ tier: string; count: number }>;
  topCustomers: Array<{
    id: string;
    name: string;
    accountType: string;
    tier: string;
    annualRevenue: number;
    totalContractValue?: number;
    status: string;
  }>;
}

export interface ActivityAnalytics {
  totalActivities: number;
  callsCount: number;
  meetingsCount: number;
  emailsCount: number;
  tasksCount: number;
  completedTasks: number;
  overdueTasks: number;
}

export interface ForecastingData {
  committedPipelineValue: number;
  weightedPipelineValue: number;
  bestCasePipelineValue: number;
  projectedRevenue: number;
  committedDealsCount: number;
}

export interface AIRecommendation {
  type: string;
  title: string;
  action: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface AIIntelligenceData {
  highPropensityDeals: any[];
  staleDeals: StaleDeal[];
  recommendations: AIRecommendation[];
}

export interface DataQualityData {
  scorePct: number;
  missingFollowupsCount: number;
  missingContactInfoCount: number;
  duplicateLeadsCount: number;
  totalRecordsEvaluated: number;
}

export interface OrgReportsResponse {
  success: boolean;
  period: string;
  startDate: string;
  endDate: string;
  executiveKpis: ExecutiveKPIs;
  salesGrowth: SalesGrowthPoint[];
  leadFunnel: LeadFunnelStage[];
  pipelineStageDistribution: PipelineStageData[];
  staleDeals: StaleDeal[];
  leadConversionSources: LeadConversionSource[];
  topPerformingReps: TopRep[];
  departmentPerformance: DepartmentPerformance[];
  productPerformance: ProductPerformance[];
  customerAnalytics: CustomerAnalytics;
  activityAnalytics: ActivityAnalytics;
  forecasting: ForecastingData;
  aiIntelligence: AIIntelligenceData;
  dataQuality: DataQualityData;
}

// ==============================================================================
// 2. Client-Side Event Bus for Reactive Cache Invalidation
// ==============================================================================

type InvalidationListener = () => void;
class AnalyticsEventBus {
  private listeners: Set<InvalidationListener> = new Set();

  subscribe(listener: InvalidationListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify(): void {
    this.listeners.forEach((listener) => {
      try {
        listener();
      } catch (e) {
        console.error('Analytics listener error:', e);
      }
    });
  }
}

export const analyticsEventBus = new AnalyticsEventBus();

// Global function any CRM mutation can call to invalidate analytics queries
export const invalidateAnalytics = () => {
  analyticsService.clearCache();
  analyticsEventBus.notify();
};

// ==============================================================================
// 3. Analytics Service with Query Caching
// ==============================================================================

interface CacheEntry {
  timestamp: number;
  data: OrgReportsResponse;
}

class AnalyticsService {
  private cache: Map<string, CacheEntry> = new Map();
  private readonly CACHE_TTL_MS = 15000; // 15 seconds stale time

  private getCacheKey(tenantId: string, period: string, startDate?: string, endDate?: string): string {
    return `${tenantId}_${period}_${startDate || ''}_${endDate || ''}`;
  }

  public clearCache(): void {
    this.cache.clear();
  }

  public getEmptyReports(period: string = '30d'): OrgReportsResponse {
    return {
      success: true,
      period,
      startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      endDate: new Date().toISOString(),
      executiveKpis: {
        totalRevenue: 0,
        revenueGrowthPct: null,
        totalLeads: 0,
        leadGrowthPct: null,
        newLeads: 0,
        qualifiedLeads: 0,
        convertedLeads: 0,
        activeOpportunities: 0,
        pipelineValue: 0,
        dealsWon: 0,
        wonValue: 0,
        dealsLost: 0,
        winRatePct: 0,
        averageDealValue: 0,
        conversionRatePct: 0,
        salesCycleDays: 0,
        followupsDue: 0,
        meetingsCount: 0,
        callsCount: 0,
        emailsCount: 0,
        activeCustomersCount: 0,
        totalCustomersCount: 0,
      },
      salesGrowth: [],
      leadFunnel: [
        { stage: 'Inbound Inquiries', count: 0, dropRatePct: 0 },
        { stage: 'Contacted & Engaged', count: 0, dropRatePct: 0 },
        { stage: 'MQL / SQL Qualified', count: 0, dropRatePct: 0 },
        { stage: 'Opportunity Pipeline', count: 0, dropRatePct: 0 },
        { stage: 'Deals Closed Won', count: 0, dropRatePct: 0 },
      ],
      pipelineStageDistribution: [
        { stage: 'Discovery', count: 0, value: 0, avgProbability: 20, avgDaysInStage: 0 },
        { stage: 'Qualification', count: 0, value: 0, avgProbability: 40, avgDaysInStage: 0 },
        { stage: 'Proposal', count: 0, value: 0, avgProbability: 60, avgDaysInStage: 0 },
        { stage: 'Negotiation', count: 0, value: 0, avgProbability: 75, avgDaysInStage: 0 },
        { stage: 'Contract', count: 0, value: 0, avgProbability: 90, avgDaysInStage: 0 },
        { stage: 'Closed Won', count: 0, value: 0, avgProbability: 100, avgDaysInStage: 0 },
      ],
      staleDeals: [],
      leadConversionSources: [],
      topPerformingReps: [],
      departmentPerformance: [],
      productPerformance: [],
      customerAnalytics: {
        totalCustomers: 0,
        activeCustomers: 0,
        totalContractValue: 0,
        averageContractValue: 0,
        industryDistribution: [],
        tierDistribution: [],
        topCustomers: [],
      },
      activityAnalytics: {
        totalActivities: 0,
        callsCount: 0,
        meetingsCount: 0,
        emailsCount: 0,
        tasksCount: 0,
        completedTasks: 0,
        overdueTasks: 0,
      },
      forecasting: {
        committedPipelineValue: 0,
        weightedPipelineValue: 0,
        bestCasePipelineValue: 0,
        projectedRevenue: 0,
        committedDealsCount: 0,
      },
      aiIntelligence: {
        highPropensityDeals: [],
        staleDeals: [],
        recommendations: [],
      },
      dataQuality: {
        scorePct: 100,
        missingFollowupsCount: 0,
        missingContactInfoCount: 0,
        duplicateLeadsCount: 0,
        totalRecordsEvaluated: 0,
      },
    };
  }

  public async getReports(
    tenantId: string = 'tenant-acme',
    period: string = '30d',
    startDate?: string,
    endDate?: string,
    forceRefresh: boolean = false
  ): Promise<OrgReportsResponse> {
    const key = this.getCacheKey(tenantId, period, startDate, endDate);
    const now = Date.now();

    if (!forceRefresh && this.cache.has(key)) {
      const entry = this.cache.get(key)!;
      if (now - entry.timestamp < this.CACHE_TTL_MS) {
        return entry.data;
      }
    }

    try {
      const user = authApi.getStoredUser();
      const token = authApi.getToken() || (isDemoMode() ? 'demo-switched-token' : '');
      const params = new URLSearchParams({ period });
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      let endpoint = '/api/v1/organization-admin/reports';
      if (user?.role === 'Business Development' || user?.role === 'Sales Executive' || user?.role === 'Sales Manager') {
        endpoint = '/api/v1/sales/reports';
      } else if (user?.role === 'Executive') {
        endpoint = '/api/v1/executive/reports';
      }

      const res = await fetch(`${endpoint}?${params.toString()}`, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'x-tenant-id': tenantId,
          'x-admin-role': user?.role || 'Organization Admin',
        },
      });

      if (!res.ok) {
        if (!isDemoMode()) {
          throw new Error(`Analytics API error (${res.status} ${res.statusText || 'Request failed'})`);
        }
        return this.getEmptyReports(period);
      }

      const json = await res.json();
      const rawData = (json && json.data) ? json.data : json;
      const data: OrgReportsResponse = this.sanitizeReportsResponse(rawData, period);
      this.cache.set(key, { timestamp: now, data });
      return data;
    } catch (err: any) {
      if (!isDemoMode()) {
        throw err;
      }
      return this.getEmptyReports(period);
    }
  }

  private sanitizeReportsResponse(raw: any, period: string): OrgReportsResponse {
    const empty = this.getEmptyReports(period);
    if (!raw || typeof raw !== 'object') return empty;

    const kpis = raw.executiveKpis || {};
    return {
      success: true,
      period: raw.period || period,
      startDate: raw.startDate || empty.startDate,
      endDate: raw.endDate || empty.endDate,
      executiveKpis: {
        totalRevenue: Number(kpis.totalRevenue) || 0,
        revenueGrowthPct: kpis.revenueGrowthPct != null ? Number(kpis.revenueGrowthPct) : null,
        totalLeads: Number(kpis.totalLeads) || 0,
        leadGrowthPct: kpis.leadGrowthPct != null ? Number(kpis.leadGrowthPct) : null,
        newLeads: Number(kpis.newLeads) || 0,
        qualifiedLeads: Number(kpis.qualifiedLeads) || 0,
        convertedLeads: Number(kpis.convertedLeads) || 0,
        activeOpportunities: Number(kpis.activeOpportunities) || 0,
        pipelineValue: Number(kpis.pipelineValue) || 0,
        dealsWon: Number(kpis.dealsWon) || 0,
        wonValue: Number(kpis.wonValue) || 0,
        dealsLost: Number(kpis.dealsLost) || 0,
        winRatePct: Number(kpis.winRatePct) || 0,
        averageDealValue: Number(kpis.averageDealValue) || 0,
        conversionRatePct: Number(kpis.conversionRatePct) || 0,
        salesCycleDays: Number(kpis.salesCycleDays) || 0,
        followupsDue: Number(kpis.followupsDue) || 0,
        meetingsCount: Number(kpis.meetingsCount) || 0,
        callsCount: Number(kpis.callsCount) || 0,
        emailsCount: Number(kpis.emailsCount) || 0,
        activeCustomersCount: Number(kpis.activeCustomersCount) || 0,
        totalCustomersCount: Number(kpis.totalCustomersCount) || 0,
      },
      salesGrowth: Array.isArray(raw.salesGrowth)
        ? raw.salesGrowth.map((sg: any) => ({
            month: String(sg.month || ''),
            revenue: Number(sg.revenue) || 0,
            leads: Number(sg.leads) || 0,
            deals: Number(sg.deals) || 0,
            pipeline: Number(sg.pipeline) || 0,
          }))
        : (Array.isArray(raw.timeSeries)
            ? raw.timeSeries.map((ts: any) => ({
                month: String(ts.date || ts.month || ''),
                revenue: Number(ts.revenue) || 0,
                leads: Number(ts.leads) || 0,
                deals: Number(ts.deals) || 0,
                pipeline: Number(ts.pipeline) || 0,
              }))
            : []),
      leadFunnel: Array.isArray(raw.leadFunnel)
        ? raw.leadFunnel.map((lf: any) => ({
            stage: String(lf.stage || ''),
            count: Number(lf.count) || 0,
            dropRatePct: Number(lf.dropRatePct) || 0,
          }))
        : empty.leadFunnel,
      pipelineStageDistribution: Array.isArray(raw.pipelineStageDistribution)
        ? raw.pipelineStageDistribution.map((ps: any) => ({
            stage: String(ps.stage || ''),
            count: Number(ps.count) || 0,
            value: Number(ps.value) || 0,
            avgProbability: Number(ps.avgProbability) || 0,
            avgDaysInStage: Number(ps.avgDaysInStage) || 0,
          }))
        : empty.pipelineStageDistribution,
      staleDeals: Array.isArray(raw.staleDeals) ? raw.staleDeals : [],
      leadConversionSources: Array.isArray(raw.leadConversionSources)
        ? raw.leadConversionSources.map((cs: any) => ({
            source: String(cs.source || ''),
            totalLeads: Number(cs.totalLeads) || 0,
            convertedLeads: Number(cs.convertedLeads) || 0,
            rate: Number(cs.rate) || 0,
            wonDeals: Number(cs.wonDeals) || 0,
            revenue: Number(cs.revenue) || 0,
          }))
        : [],
      topPerformingReps: Array.isArray(raw.topPerformingReps) ? raw.topPerformingReps : [],
      departmentPerformance: Array.isArray(raw.departmentPerformance) ? raw.departmentPerformance : [],
      productPerformance: Array.isArray(raw.productPerformance) ? raw.productPerformance : [],
      customerAnalytics: raw.customerAnalytics || empty.customerAnalytics,
      activityAnalytics: raw.activityAnalytics || empty.activityAnalytics,
      forecasting: raw.forecasting || empty.forecasting,
      aiIntelligence: raw.aiIntelligence || empty.aiIntelligence,
      dataQuality: raw.dataQuality || empty.dataQuality,
    };
  }
}

export const analyticsService = new AnalyticsService();

// ==============================================================================
// 4. Reusable Analytics Hooks
// ==============================================================================

export interface AnalyticsQueryOptions {
  period?: string;
  startDate?: string;
  endDate?: string;
  tenantId?: string;
}

/**
 * Single source of truth hook for full dashboard analytics
 */
export function useDashboardAnalytics(options: AnalyticsQueryOptions = {}) {
  const { tenantId: authTenantId, currentUser } = useAuth();
  const tenantId = options.tenantId || currentUser?.organizationId || authTenantId || 'tenant-acme';
  const [period, setPeriod] = useState<string>(options.period || '30d');
  const [customRange, setCustomRange] = useState<{ start?: string; end?: string }>({
    start: options.startDate,
    end: options.endDate,
  });

  const [data, setData] = useState<OrgReportsResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isRealTimeConnected, setIsRealTimeConnected] = useState<boolean>(false);

  const fetchReports = useCallback(
    async (force: boolean = false) => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await analyticsService.getReports(
          tenantId,
          period,
          customRange.start,
          customRange.end,
          force
        );
        setData(result);
        setLastUpdated(new Date());
      } catch (err: any) {
        setError(err.message || 'Failed to load live analytics');
      } finally {
        setIsLoading(false);
      }
    },
    [tenantId, period, customRange.start, customRange.end]
  );

  // Initial load and period changes
  useEffect(() => {
    fetchReports(false);
  }, [fetchReports]);

  // Subscribe to local mutation invalidations
  useEffect(() => {
    const unsubscribe = analyticsEventBus.subscribe(() => {
      fetchReports(true);
    });
    return unsubscribe;
  }, [fetchReports]);

  // Connect to SSE stream for real-time live synchronization
  useEffect(() => {
    const token = authApi.getToken() || (isDemoMode() ? 'demo-switched-token' : '');
    if (!token && !isDemoMode()) return;
    const sseUrl = `/api/v1/organization-admin/events?token=${encodeURIComponent(token)}&tenantId=${encodeURIComponent(tenantId)}`;

    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource(sseUrl);

      eventSource.onopen = () => {
        setIsRealTimeConnected(true);
      };

      eventSource.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (parsed.type && parsed.type !== 'CONNECTED' && parsed.type !== 'HEARTBEAT') {
            // Live mutation detected, refresh analytics without reloading page
            fetchReports(true);
          }
        } catch (_) {}
      };

      eventSource.onerror = () => {
        setIsRealTimeConnected(false);
      };
    } catch (_) {
      setIsRealTimeConnected(false);
    }

    return () => {
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [tenantId, fetchReports]);

  return {
    data,
    executiveKpis: data?.executiveKpis || null,
    salesGrowth: data?.salesGrowth || [],
    leadFunnel: data?.leadFunnel || [],
    pipelineStages: data?.pipelineStageDistribution || [],
    staleDeals: data?.staleDeals || [],
    leadSources: data?.leadConversionSources || [],
    topReps: data?.topPerformingReps || [],
    departments: data?.departmentPerformance || [],
    products: data?.productPerformance || [],
    customers: data?.customerAnalytics || null,
    activities: data?.activityAnalytics || null,
    forecasting: data?.forecasting || null,
    aiIntelligence: data?.aiIntelligence || null,
    dataQuality: data?.dataQuality || null,
    isLoading,
    isError: !!error,
    error,
    period,
    setPeriod,
    customRange,
    setCustomRange: (start?: string, end?: string) => {
      setPeriod('custom');
      setCustomRange({ start, end });
    },
    refresh: () => fetchReports(true),
    lastUpdated,
    isRealTimeConnected,
  };
}

export function useSalesAnalytics(options: AnalyticsQueryOptions = {}) {
  const { data, isLoading, error, refresh } = useDashboardAnalytics(options);
  return {
    salesGrowth: data?.salesGrowth || [],
    revenue: data?.executiveKpis?.totalRevenue || 0,
    winRate: data?.executiveKpis?.winRatePct || 0,
    dealsWon: data?.executiveKpis?.dealsWon || 0,
    isLoading,
    error,
    refresh,
  };
}

export function useLeadAnalytics(options: AnalyticsQueryOptions = {}) {
  const { data, isLoading, error, refresh } = useDashboardAnalytics(options);
  return {
    leadFunnel: data?.leadFunnel || [],
    leadSources: data?.leadConversionSources || [],
    totalLeads: data?.executiveKpis?.totalLeads || 0,
    conversionRate: data?.executiveKpis?.conversionRatePct || 0,
    qualifiedLeads: data?.executiveKpis?.qualifiedLeads || 0,
    isLoading,
    error,
    refresh,
  };
}

export function usePipelineAnalytics(options: AnalyticsQueryOptions = {}) {
  const { data, isLoading, error, refresh } = useDashboardAnalytics(options);
  return {
    pipelineStages: data?.pipelineStageDistribution || [],
    pipelineValue: data?.executiveKpis?.pipelineValue || 0,
    activeOpportunities: data?.executiveKpis?.activeOpportunities || 0,
    staleDeals: data?.staleDeals || [],
    isLoading,
    error,
    refresh,
  };
}

export function useRevenueAnalytics(options: AnalyticsQueryOptions = {}) {
  const { data, isLoading, error, refresh } = useDashboardAnalytics(options);
  return {
    totalRevenue: data?.executiveKpis?.totalRevenue || 0,
    revenueGrowthPct: data?.executiveKpis?.revenueGrowthPct,
    salesGrowth: data?.salesGrowth || [],
    forecasting: data?.forecasting || null,
    isLoading,
    error,
    refresh,
  };
}

export function useActivityAnalytics(options: AnalyticsQueryOptions = {}) {
  const { data, isLoading, error, refresh } = useDashboardAnalytics(options);
  return {
    activities: data?.activityAnalytics || null,
    followupsDue: data?.executiveKpis?.followupsDue || 0,
    callsCount: data?.executiveKpis?.callsCount || 0,
    meetingsCount: data?.executiveKpis?.meetingsCount || 0,
    isLoading,
    error,
    refresh,
  };
}

export function useProductAnalytics(options: AnalyticsQueryOptions = {}) {
  const { data, isLoading, error, refresh } = useDashboardAnalytics(options);
  return {
    productPerformance: data?.productPerformance || [],
    isLoading,
    error,
    refresh,
  };
}

export function useDepartmentAnalytics(options: AnalyticsQueryOptions = {}) {
  const { data, isLoading, error, refresh } = useDashboardAnalytics(options);
  return {
    departmentPerformance: data?.departmentPerformance || [],
    isLoading,
    error,
    refresh,
  };
}

export function useUserPerformanceAnalytics(options: AnalyticsQueryOptions = {}) {
  const { data, isLoading, error, refresh } = useDashboardAnalytics(options);
  return {
    topPerformingReps: data?.topPerformingReps || [],
    isLoading,
    error,
    refresh,
  };
}

export function useCustomerAnalytics(options: AnalyticsQueryOptions = {}) {
  const { data, isLoading, error, refresh } = useDashboardAnalytics(options);
  return {
    customerAnalytics: data?.customerAnalytics || null,
    activeCustomersCount: data?.executiveKpis?.activeCustomersCount || 0,
    isLoading,
    error,
    refresh,
  };
}
