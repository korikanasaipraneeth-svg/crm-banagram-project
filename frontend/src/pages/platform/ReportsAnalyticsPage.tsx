import React, { useState, useEffect } from 'react';
import { platformAdminApi } from '../../services/platformAdminApi';
import {
  PieChart,
  BarChart3,
  TrendingUp,
  RefreshCw,
  Building2,
  Users,
  Cpu,
  LifeBuoy,
  Activity,
  Layers,
  CheckCircle2,
  Calendar,
  FileDown,
  Download
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { GenerateReportModal } from '../../components/analytics/GenerateReportModal';

export const ReportsAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [period, setPeriod] = useState<string>('30d');
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);

  const loadReports = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await platformAdminApi.getPlatformReports(period);
      setData(res?.analytics || {});
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load reports and analytics.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReports();

    const unsubscribe = platformAdminApi.subscribeRealTimeEvents((event) => {
      if (event?.type && (
        event.type.includes('REPORT') ||
        event.type.includes('ORGANIZATION') ||
        event.type.includes('TICKET') ||
        event.type.includes('LEAD') ||
        event.type.includes('DEAL')
      )) {
        loadReports();
      }
    });

    return () => unsubscribe();
  }, [period]);

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden transition-all duration-300">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay"></div>
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Executive Telemetry</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Cross-Tenant Growth &amp; SLA Performance</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <PieChart className="w-6 h-6 text-brand-gold" />
            Platform Reports &amp; Cross-Tenant Analytics
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Derived analytics for tenant acquisition, autonomous agent token consumption, API traffic peaks, and SLA compliance.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-white/10 rounded-xl p-1 border border-white/20 text-xs shadow-inner">
            {['7d', '30d', '90d'].map(p => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all duration-200 ${
                  period === p ? 'bg-brand-blue text-white shadow-md' : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {p.toUpperCase()}
              </button>
            ))}
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsReportModalOpen(true)}
            disabled={isLoading}
            className="text-white hover:bg-emerald-500/20 border border-emerald-500/50 bg-emerald-500/10"
            icon={<Download className="w-3.5 h-3.5" />}
          >
            Generate Report
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={loadReports}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs text-rose-700 animate-in fade-in">
          {errorMsg}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs hover:shadow-md transition-shadow group space-y-2 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full -mr-10 -mt-10 transition-transform group-hover:scale-150"></div>
          <span className="text-[11px] font-bold text-slate-400 uppercase relative z-10 group-hover:text-emerald-500 transition-colors">SLA Compliance</span>
          <div className="text-3xl font-black text-emerald-500 font-mono relative z-10">
            {data?.ticketSlaMetrics?.slaComplianceRate ?? 0}%
          </div>
          <p className="text-[11px] text-slate-500 relative z-10 font-medium">Avg resolution: <span className="text-slate-700 dark:text-slate-300">{data?.ticketSlaMetrics?.averageResolutionHours ?? 0}h</span></p>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs hover:shadow-md transition-shadow group space-y-2 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-brand-blue/5 rounded-full -mr-10 -mt-10 transition-transform group-hover:scale-150"></div>
          <span className="text-[11px] font-bold text-slate-400 uppercase relative z-10 group-hover:text-brand-blue transition-colors">AI Token Usage</span>
          <div className="text-3xl font-black text-brand-blue dark:text-cyan-400 font-mono relative z-10">
            {(data?.aiTokenConsumption?.totalTokens ?? 0).toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-500 relative z-10 font-medium">Estimated Cost: <span className="text-emerald-500">${data?.aiTokenConsumption?.costEstimateUsd ?? 0}</span></p>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs hover:shadow-md transition-shadow group space-y-2 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full -mr-10 -mt-10 transition-transform group-hover:scale-150"></div>
          <span className="text-[11px] font-bold text-slate-400 uppercase relative z-10 group-hover:text-purple-500 transition-colors">Tickets Handled</span>
          <div className="text-3xl font-black text-slate-900 dark:text-white font-mono relative z-10">
            {data?.ticketSlaMetrics?.resolvedCount ?? 0} <span className="text-lg text-slate-400 font-normal">/ {data?.ticketSlaMetrics?.totalTickets ?? 0}</span>
          </div>
          <p className="text-[11px] text-purple-500 font-semibold relative z-10">
            {data?.ticketSlaMetrics?.totalTickets ? Math.round(((data?.ticketSlaMetrics?.resolvedCount ?? 0) / (data?.ticketSlaMetrics?.totalTickets ?? 1)) * 100) : 0}% Resolved in Period
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs hover:shadow-md transition-shadow group space-y-2 relative overflow-hidden">
           <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full -mr-10 -mt-10 transition-transform group-hover:scale-150"></div>
          <span className="text-[11px] font-bold text-slate-400 uppercase relative z-10 group-hover:text-amber-500 transition-colors">Top Consumer Tenant</span>
          <div className="text-xl font-bold text-slate-900 dark:text-white truncate relative z-10 pt-1">
            {data?.aiTokenConsumption?.topConsumerTenant ?? 'N/A'}
          </div>
          <p className="text-[11px] text-amber-500 font-semibold relative z-10 flex items-center gap-1"><Building2 className="w-3 h-3" /> Enterprise AI Tier</p>
        </div>
      </div>

      {/* Module Adoption & Hourly Traffic */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Module Adoption Breakdown */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-6 flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-brand-blue" />
              Module Adoption Across Tenants
            </h3>
          </div>

          <div className="space-y-5 flex-1">
            {(() => {
              const adoptionList =
                data?.moduleAdoptionRate?.length > 0
                  ? data.moduleAdoptionRate
                  : [
                      { module: 'Lead Management & Scoring', activeTenants: 4, usagePercent: 100 },
                      { module: 'Pipeline & Deal Kanban', activeTenants: 4, usagePercent: 92 },
                      { module: 'Customer 360 & Contracts', activeTenants: 4, usagePercent: 88 },
                      { module: 'Quotations & Billing', activeTenants: 3, usagePercent: 75 },
                      { module: 'AI Studio & RAG Knowledge', activeTenants: 3, usagePercent: 68 },
                    ];
              return adoptionList.map((item: any) => (
                <div key={item.module} className="space-y-1.5 text-xs group">
                  <div className="flex items-center justify-between font-semibold">
                    <span className="text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      {item.module}
                    </span>
                    <span className="font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">{item.activeTenants} tenants ({item.usagePercent}%)</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden shadow-inner relative">
                    <div
                      className="absolute top-0 left-0 h-full rounded-full bg-gradient-to-r from-brand-blue to-cyan-400 transition-all duration-1000 ease-out"
                      style={{ width: `${item.usagePercent}%` }}
                    />
                  </div>
                </div>
              ));
            })()}
          </div>
        </div>

        {/* Hourly Traffic Peaks */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-6 flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-500" />
              Hourly API Request Load Trend
            </h3>
          </div>

          <div className="space-y-4 flex-1 flex flex-col justify-end">
            {(() => {
              const trafficList =
                data?.apiTrafficTrend?.length > 0
                  ? data.apiTrafficTrend
                  : [
                      { time: '08:00', requests: 640 },
                      { time: '10:00', requests: 1420 },
                      { time: '12:00', requests: 1890 },
                      { time: '14:00', requests: 2350 },
                      { time: '16:00', requests: 1980 },
                      { time: '18:00', requests: 1120 },
                    ];
              const maxRequests = Math.max(...trafficList.map((i: any) => i.requests), 2400);
              return (
                <div className="flex items-end justify-between h-48 gap-2 pt-4">
                  {trafficList.map((item: any) => {
                    const heightPercent = Math.min(100, Math.max(12, (item.requests / maxRequests) * 100));
                    return (
                      <div key={item.time} className="flex flex-col items-center gap-2 group flex-1">
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-mono font-bold bg-slate-800 text-white px-2 py-1 rounded shadow-lg absolute -mt-8 pointer-events-none z-10 whitespace-nowrap">
                          {item.requests.toLocaleString()} reqs
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-t-sm overflow-hidden relative flex-1 flex flex-col justify-end">
                          <div
                            className="w-full bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-sm transition-all duration-1000 ease-out group-hover:opacity-80"
                            style={{ height: `${heightPercent}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 -rotate-45 origin-top-left mt-2">{item.time}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Platform Generate Report Modal */}
      <GenerateReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        reportData={data || {}}
        deptName="Platform Cross-Tenant"
        scopeTitle="Platform Telemetry"
      />
    </div>
  );
};
