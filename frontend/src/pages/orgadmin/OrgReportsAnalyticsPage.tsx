import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useDashboardAnalytics } from '../../services/analyticsService';
import {
  BarChart3,
  TrendingUp,
  Award,
  Filter,
  RefreshCw,
  Users,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  PieChart,
  Calendar,
  Layers,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  Briefcase,
  Building2,
  PhoneCall,
  Video,
  Mail,
  Clock,
  ShieldCheck,
  Package,
  Activity,
  FileCheck2,
  Zap,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ThreeDPieChart } from '../../components/analytics/ThreeDPieChart';
import { ThreeDBarChart } from '../../components/analytics/ThreeDBarChart';
import { LiveTrajectoryChart } from '../../components/analytics/LiveTrajectoryChart';
import { LeadFunnelChart } from '../../components/analytics/LeadFunnelChart';
import { GenerateReportModal } from '../../components/analytics/GenerateReportModal';

export const OrgReportsAnalyticsPage: React.FC = () => {
  const { tenantId: authTenantId, currentUser } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';

  // Custom date range modal state
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [customStartInput, setCustomStartInput] = useState('');
  const [customEndInput, setCustomEndInput] = useState('');
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Use the authoritative single-source-of-truth analytics hook
  const {
    data,
    executiveKpis,
    salesGrowth,
    leadFunnel,
    pipelineStages,
    staleDeals,
    leadSources,
    topReps,
    departments,
    products,
    customers,
    activities,
    forecasting,
    aiIntelligence,
    dataQuality,
    isLoading,
    isError,
    error,
    period,
    setPeriod,
    setCustomRange,
    refresh,
    lastUpdated,
    isRealTimeConnected,
  } = useDashboardAnalytics({ tenantId });

  const handleApplyCustomRange = (e: React.FormEvent) => {
    e.preventDefault();
    if (customStartInput && customEndInput) {
      setCustomRange(customStartInput, customEndInput);
      setIsCustomModalOpen(false);
    }
  };

  // Convert pipeline stages to Pie items safely
  const pipelinePieData = (pipelineStages || []).map((st) => ({
    label: st?.stage || 'Stage',
    value: Number(st?.value || 0),
    sublabel: `${st?.count || 0} deals`,
  }));

  // Convert lead sources to Pie items safely
  const leadSourcesPieData = (leadSources || []).map((ls) => ({
    label: ls?.source || 'Source',
    value: Number(ls?.totalLeads || 0),
    sublabel: `${ls?.rate || 0}% win rate`,
  }));

  // Convert products to Bar items safely
  const productsBarData = (products || []).map((p) => ({
    label: p?.name || 'Product',
    value: Number(p?.revenue || 0),
    secondaryValue: Number(p?.pipeline || 0),
    category: `${p?.dealsCount || 0} deals`,
  }));

  // Convert departments to Bar items safely
  const departmentsBarData = (departments || []).map((d) => ({
    label: (d?.name || 'Dept').replace('&', '+'),
    value: Number(d?.revenue || 0),
    secondaryValue: Number(d?.budget || 0),
    category: `${d?.memberCount || 0} reps`,
  }));

  return (
    <div className={`space-y-8 text-left selection:bg-brand-blue selection:text-white pb-16 w-full ${isFullscreen ? 'p-6 bg-slate-50 dark:bg-[#07111F] min-h-screen overflow-y-auto' : ''}`}>
      {/* 1. Header Banner & Period Filter */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <Badge variant="gold" size="sm">Executive BI &amp; Analytics Hub</Badge>
            <span className="text-[11px] font-mono text-slate-300">
              &bull; Single Source of Truth &bull; Scoped: {tenantId}
            </span>
            {isRealTimeConnected ? (
              <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live SSE Connected
              </span>
            ) : (
              <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Auto-Sync Mode
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2.5">
            <BarChart3 className="w-7 h-7 text-indigo-400" />
            Enterprise Live Analytics &amp; Reports
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            All visual metrics, sales pipelines, channel conversions, product revenues, and rep leaderboards are
            dynamically driven by actual CRM transactions. Zero synthetic data.
          </p>
        </div>

        {/* Global Period Filter Pills */}
        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap items-center bg-white/10 rounded-xl p-1 border border-white/20 text-xs">
            {[
              { id: 'today', label: 'Today' },
              { id: '7d', label: '7D' },
              { id: '30d', label: '30D' },
              { id: '90d', label: '90D' },
              { id: '6m', label: '6M' },
              { id: '1y', label: '1Y' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setPeriod(p.id)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  period === p.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
            <button
              onClick={() => setIsCustomModalOpen(true)}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1 ${
                period === 'custom'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Calendar className="w-3 h-3" />
              <span>Custom</span>
            </button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={refresh}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleFullscreen}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-indigo-300" /> : <Maximize2 className="w-3.5 h-3.5 text-indigo-300" />}
            title={isFullscreen ? 'Exit Fullscreen View' : 'Toggle Fullscreen Mode'}
          >
            {isFullscreen ? 'Exit Fullscreen' : 'Full Screen'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsReportModalOpen(true)}
            icon={<FileCheck2 className="w-3.5 h-3.5" />}
          >
            Generate Report
          </Button>
        </div>
      </div>

      {/* Custom Date Range Modal */}
      {isCustomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#0B1628] rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-brand-blue" />
              Select Custom Analytics Period
            </h3>
            <form onSubmit={handleApplyCustomRange} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={customStartInput}
                  onChange={(e) => setCustomStartInput(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-brand-blue"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={customEndInput}
                  onChange={(e) => setCustomEndInput(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-brand-blue"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsCustomModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Apply Filter
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. SECTION 1: EXECUTIVE KPI SUMMARY (18 Live Cards) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            1. Executive Performance Indicators ({period.toUpperCase()})
          </h2>
          <span className="text-[11px] font-mono text-slate-400">
            Last Synced: {lastUpdated instanceof Date ? lastUpdated.toLocaleTimeString() : new Date().toLocaleTimeString()}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Total Revenue */}
          <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Closed Revenue</span>
              <div className="w-6 h-6 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center">
                <DollarSign className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-xl font-bold font-mono text-slate-900 dark:text-white">
              ${(executiveKpis?.totalRevenue || 0).toLocaleString()}
            </p>
            <div className="text-[10px] font-mono font-medium">
              {executiveKpis?.revenueGrowthPct !== null && executiveKpis?.revenueGrowthPct !== undefined ? (
                <span className={executiveKpis.revenueGrowthPct >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                  {executiveKpis.revenueGrowthPct >= 0 ? '+' : ''}
                  {executiveKpis.revenueGrowthPct}% vs prev
                </span>
              ) : (
                <span className="text-slate-400">No comparison data</span>
              )}
            </div>
          </div>

          {/* Pipeline Value */}
          <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Pipeline Value</span>
              <div className="w-6 h-6 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center">
                <TrendingUp className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-xl font-bold font-mono text-slate-900 dark:text-white">
              ${(executiveKpis?.pipelineValue || 0).toLocaleString()}
            </p>
            <span className="text-[10px] text-blue-600 dark:text-blue-400 font-mono">
              {executiveKpis?.activeOpportunities || 0} active deals
            </span>
          </div>

          {/* Total Leads */}
          <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Leads</span>
              <div className="w-6 h-6 rounded-md bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 flex items-center justify-center">
                <Users className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-xl font-bold font-mono text-slate-900 dark:text-white">
              {(executiveKpis?.totalLeads || 0).toLocaleString()}
            </p>
            <div className="text-[10px] font-mono font-medium">
              {executiveKpis?.leadGrowthPct !== null && executiveKpis?.leadGrowthPct !== undefined ? (
                <span className={executiveKpis.leadGrowthPct >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                  {executiveKpis.leadGrowthPct >= 0 ? '+' : ''}
                  {executiveKpis.leadGrowthPct}% vs prev
                </span>
              ) : (
                <span className="text-slate-400">Cross-channel</span>
              )}
            </div>
          </div>

          {/* Qualified Leads */}
          <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>MQL / SQL</span>
              <div className="w-6 h-6 rounded-md bg-purple-50 dark:bg-purple-950/40 text-purple-600 flex items-center justify-center">
                <Target className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-xl font-bold font-mono text-slate-900 dark:text-white">
              {(executiveKpis?.qualifiedLeads || 0).toLocaleString()}
            </p>
            <span className="text-[10px] text-purple-600 dark:text-purple-400 font-mono">
              {executiveKpis?.conversionRatePct || 0}% conv rate
            </span>
          </div>

          {/* Deals Won */}
          <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Deals Won</span>
              <div className="w-6 h-6 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-xl font-bold font-mono text-slate-900 dark:text-white">
              {(executiveKpis?.dealsWon || 0).toLocaleString()}
            </p>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono">
              Win Rate: {executiveKpis?.winRatePct || 0}%
            </span>
          </div>

          {/* Average Deal Value */}
          <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Avg Deal Value</span>
              <div className="w-6 h-6 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center">
                <Award className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-xl font-bold font-mono text-slate-900 dark:text-white">
              ${(executiveKpis?.averageDealValue || 0).toLocaleString()}
            </p>
            <span className="text-[10px] text-slate-400 font-mono">
              Cycle: {executiveKpis?.salesCycleDays || 0}d
            </span>
          </div>
        </div>

        {/* Secondary KPI bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <div className="p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-500">
              <Building2 className="w-3.5 h-3.5" />
              <span>Active Accounts</span>
            </div>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
              {executiveKpis?.activeCustomersCount || 0}
            </span>
          </div>

          <div className="p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-500">
              <Clock className="w-3.5 h-3.5" />
              <span>Follow-ups Due</span>
            </div>
            <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
              {executiveKpis?.followupsDue || 0}
            </span>
          </div>

          <div className="p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-500">
              <Video className="w-3.5 h-3.5" />
              <span>Meetings Logged</span>
            </div>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
              {executiveKpis?.meetingsCount || 0}
            </span>
          </div>

          <div className="p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-500">
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Calls Logged</span>
            </div>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
              {executiveKpis?.callsCount || 0}
            </span>
          </div>

          <div className="p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Data Hygiene</span>
            </div>
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
              {dataQuality?.scorePct || 100}%
            </span>
          </div>

          <div className="p-3 rounded-xl border border-slate-200/70 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-500">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Forecast Comtd</span>
            </div>
            <span className="font-mono font-bold text-brand-blue dark:text-blue-400">
              ${((forecasting?.committedPipelineValue || 0) / 1000).toFixed(0)}k
            </span>
          </div>
        </div>
      </div>

      {/* 3. SECTION 2: SALES & REVENUE GROWTH TRAJECTORY */}
      <LiveTrajectoryChart
        data={salesGrowth}
        period={period}
        title="Sales & Revenue Growth Trajectory"
        subtitle={`Aggregated sales curves, closed revenue, and pipeline creation for period: ${period.toUpperCase()}`}
        isLoading={isLoading}
      />

      {/* 4. SECTION 3 & 4: LEAD ANALYTICS & 3D PIPELINE STAGE COMPOSITION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lead Funnel */}
        <LeadFunnelChart
          funnel={leadFunnel}
          title="Lead Acquisition & Conversion Funnel"
          subtitle="Real-time conversion and drop-off analysis from initial inbound contact to Closed Won"
        />

        {/* 3D Pipeline Stage Distribution */}
        <ThreeDPieChart
          data={pipelinePieData}
          title="3D Pipeline Stage Composition"
          subtitle="Distribution of opportunity value across operational sales stages"
          unit="$"
          centerLabel="Active Pipeline"
        />
      </div>

      {/* Stale Deals Alert Strip if any */}
      {staleDeals && staleDeals.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/60 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-amber-900 dark:text-amber-200">
                {staleDeals.length} Opportunities Requiring Executive Intervention
              </p>
              <p className="text-amber-700 dark:text-amber-300">
                Deals have remained stalled without stage transition for &ge; 14 days.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {staleDeals.slice(0, 2).map((d) => (
              <span
                key={d.id}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#0B1628] border border-amber-200 dark:border-amber-900 text-slate-800 dark:text-slate-200 font-mono text-[11px]"
              >
                {d.title} ({d.daysInStage}d)
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 5. SECTION 5: CHANNEL CONVERSION ATTRIBUTION */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <PieChart className="w-4 h-4 text-emerald-500" />
              Channel Conversion Attribution &amp; Revenue
            </h3>
            <p className="text-xs text-slate-500">Inbound source breakdown, win-rates, and direct attributed revenue</p>
          </div>
          <span className="text-xs font-mono text-slate-400">
            {(leadSources || []).length} Channels Tracked
          </span>
        </div>

        {!leadSources || leadSources.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">No channel records available for this period.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {(leadSources || []).map((ls, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200">{ls?.source || 'Channel'}</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    ${(ls?.revenue ?? 0).toLocaleString()}
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(ls?.rate ?? 0, 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                  <span>{ls?.totalLeads ?? 0} Leads ({ls?.convertedLeads ?? 0} Converted)</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">{ls?.rate ?? 0}% Win</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 6. SECTION 7 & 8: 3D PRODUCT & DEPARTMENT PERFORMANCE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Product Revenue 3D Bar */}
        <ThreeDBarChart
          data={productsBarData}
          title="Product Revenue Contribution"
          subtitle="Closed sales and pipeline value segmented by software tier"
          unit="$"
          valueLabel="Revenue"
        />

        {/* Department Revenue 3D Bar */}
        <ThreeDBarChart
          data={departmentsBarData}
          title="Department Target Attainment"
          subtitle="Closed sales by organizational division vs allocated operational budget"
          unit="$"
          valueLabel="Closed Sales"
        />
      </div>

      {/* 7. SECTION 9 & 10: USER / REP PERFORMANCE & ENTERPRISE ACCOUNTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Reps Leaderboard */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-500" />
                Account Executive Performance Rankings
              </h3>
              <p className="text-xs text-slate-500">Real closed revenue and active pipeline managed per representative</p>
            </div>
          </div>

          {!topReps || topReps.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No rep transactions recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {(topReps || []).map((rep, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-bold font-mono flex items-center justify-center">
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{rep?.name || 'Representative'}</p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {rep?.dealsWon ?? 0} won &bull; {rep?.leadsAssigned ?? 0} leads &bull; ${(rep?.activePipeline ?? 0).toLocaleString()} active
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                      ${(rep?.revenue ?? 0).toLocaleString()}
                    </p>
                    <span className="text-[10px] text-slate-400">Closed Revenue</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Enterprise Accounts */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <Building2 className="w-4 h-4 text-brand-blue" />
                Key Enterprise Accounts
              </h3>
              <p className="text-xs text-slate-500">Top enterprise client accounts by Annual Contract Value (ACV)</p>
            </div>
            <span className="text-xs font-mono text-slate-400">
              {customers?.totalCustomers || 0} Total Clients
            </span>
          </div>

          {!customers?.topCustomers || customers.topCustomers.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No customer accounts registered yet.</p>
          ) : (
            <div className="space-y-2.5">
              {(customers.topCustomers || []).map((cust, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 flex items-center justify-between"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{cust?.name || 'Account'}</p>
                      <Badge variant="blue" size="sm">{cust?.tier || 'Enterprise'}</Badge>
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono">{cust?.accountType || 'Client'} &bull; Status: {cust?.status || 'Active'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold font-mono text-slate-900 dark:text-white">
                      ${(cust?.annualRevenue ?? 0).toLocaleString()}
                    </p>
                    <span className="text-[10px] text-slate-400">Annual Contract</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 8. SECTION 12, 13 & 14: FORECASTING, AI SALES INTELLIGENCE & DATA HYGIENE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Committed Pipeline & Forecasting */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Zap className="w-4 h-4 text-indigo-500" />
              Forecasting &amp; Projections
            </h3>
            <p className="text-xs text-slate-500">Weighted pipeline projection for current sales cycle</p>
          </div>

          <div className="p-4 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/60 space-y-3">
            <div>
              <span className="text-xs text-slate-500">Committed Revenue (&ge; 80% Prob)</span>
              <p className="text-2xl font-extrabold font-mono text-indigo-600 dark:text-indigo-400">
                ${(forecasting?.committedPipelineValue || 0).toLocaleString()}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-indigo-100 dark:border-indigo-900/40 text-xs font-mono">
              <div>
                <span className="text-slate-400 text-[10px]">Weighted Pipeline</span>
                <p className="font-bold text-slate-800 dark:text-slate-200">
                  ${(forecasting?.weightedPipelineValue || 0).toLocaleString()}
                </p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px]">Projected Total</span>
                <p className="font-bold text-slate-800 dark:text-slate-200">
                  ${(forecasting?.projectedRevenue || 0).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* AI Recommendations */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              AI Sales Intelligence
            </h3>
            <p className="text-xs text-slate-500">Live recommendations derived from real pipeline delay and jam</p>
          </div>

          {!aiIntelligence?.recommendations || aiIntelligence.recommendations.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Pipeline is running cleanly with no current risk flags.</p>
          ) : (
            <div className="space-y-2.5">
              {aiIntelligence.recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-200">{rec.title}</span>
                    <Badge variant={rec.priority === 'HIGH' ? 'danger' : 'gold'} size="sm">
                      {rec.priority}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">{rec.action}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Data Quality & Hygiene */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-emerald-500" />
              Data Quality &amp; Hygiene
            </h3>
            <p className="text-xs text-slate-500">Real completeness score across leads, accounts, and tasks</p>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500">Overall Hygiene Score</span>
                <p className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                  {dataQuality?.scorePct || 100}%
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
            </div>

            <div className="space-y-1 pt-2 border-t border-emerald-100 dark:border-emerald-900/40 text-xs font-mono text-slate-600 dark:text-slate-400">
              <div className="flex justify-between">
                <span>Duplicate Leads:</span>
                <span className="font-bold text-slate-900 dark:text-white">{dataQuality?.duplicateLeadsCount || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>Missing Contact Info:</span>
                <span className="font-bold text-slate-900 dark:text-white">{dataQuality?.missingContactInfoCount || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>Missing Follow-ups:</span>
                <span className="font-bold text-slate-900 dark:text-white">{dataQuality?.missingFollowupsCount || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Generate Report Modal */}
      <GenerateReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        reportData={{
          salesGrowth,
          leadSources,
          pipelineStages,
          products,
          departments,
          topReps,
          executiveKpis,
        }}
        deptName="Enterprise Organization"
        tenantId={tenantId}
      />
    </div>
  );
};
