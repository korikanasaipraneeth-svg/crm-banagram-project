import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { departmentApi, DeptOverviewResponse } from '../../services/departmentApi';
import {
  Building2,
  Users,
  Target,
  Briefcase,
  Layers,
  CreditCard,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  ArrowUpRight,
  ShieldCheck,
  CheckSquare,
  LifeBuoy,
  FileText,
  Activity,
  Radio,
  ChevronRight,
  Calendar,
  Sparkles
} from 'lucide-react';
import { KPICard } from '../../components/cards/KPICard';
import { PremiumKPICard } from '../../components/cards/PremiumKPICard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { Link } from 'react-router-dom';
import { useDashboardAnalytics } from '../../services/analyticsService';
import { LiveTrajectoryChart } from '../../components/analytics/LiveTrajectoryChart';
import { ThreeDPieChart } from '../../components/analytics/ThreeDPieChart';
import { LeadFunnelChart } from '../../components/analytics/LeadFunnelChart';

export const DepartmentDashboardPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [data, setData] = useState<DeptOverviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Department Live Analytics (Single Source of Truth)
  const { data: analyticsData, isLoading: isAnalyticsLoading } = useDashboardAnalytics({ period: '30D' });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadOverview = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await departmentApi.getOverview(deptName, tenantId);
      if (res) {
        setData(res);
        setErrorMsg('');
      }
    } catch (err: any) {
      console.error('Department overview loading failed:', err);
      setErrorMsg(err.message || 'Failed to load department overview. Please verify connection and retry.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();

    // SSE Real-time events
    const unsubscribe = departmentApi.subscribeToDeptEvents(deptName, (event) => {
      if (event.type === 'CONNECTED') {
        setIsLiveConnected(true);
      } else if (event.type === 'DISCONNECTED') {
        setIsLiveConnected(false);
      } else if (event.type === 'heartbeat' || event.type === 'ping' || event.type === 'handshake') {
        // Internal SSE keepalive; do not reload or display toast
        return;
      } else {
        showToast(`Real-Time Update: ${event.type.replace(/_/g, ' ')}`);
        loadOverview();
      }
    });

    return () => {
      unsubscribe();
    };
  }, [deptName, tenantId]);

  const kpis = data?.kpis;
  const workload = data?.workload;
  const attendance = data?.attendance;
  const sales = data?.salesOverview;
  const dept = data?.department;

  const synchronizedGrowthData = React.useMemo(() => {
    if (analyticsData?.salesGrowth && analyticsData.salesGrowth.length > 0) {
      return analyticsData.salesGrowth;
    }
    const rev = Number(kpis?.revenue || 0);
    const pipe = Number(kpis?.pipelineValue || 0);
    const leadsCount = Number(kpis?.activeLeads || 0);
    const dealsCount = Number(sales?.wonDealsCount || 0);
    if (rev === 0 && pipe === 0 && leadsCount === 0) return [];
    return [1, 2, 3, 4].map((wk) => ({
      month: `W${wk}`,
      revenue: Math.round(rev / 4),
      leads: Math.round(leadsCount / 4),
      deals: Math.round(dealsCount / 4),
      pipeline: Math.round(pipe / 4),
    }));
  }, [analyticsData?.salesGrowth, kpis, sales]);

  const synchronizedFunnel = React.useMemo(() => {
    if (analyticsData?.leadFunnel && analyticsData.leadFunnel.length > 0 && analyticsData.leadFunnel.some(f => f.count > 0)) {
      return analyticsData.leadFunnel;
    }
    const totalLeads = Number(kpis?.activeLeads || 0);
    const activeDeals = Number(sales?.activeDeals || 0);
    const wonDeals = Number(sales?.wonDealsCount || 0);
    if (totalLeads === 0 && activeDeals === 0 && wonDeals === 0) return [];
    const base = Math.max(totalLeads, 1);
    return [
      { stage: 'Inbound Inquiries', count: totalLeads, dropRatePct: 0 },
      { stage: 'Qualified Opportunities', count: activeDeals + wonDeals, dropRatePct: Math.max(0, Math.round(((base - (activeDeals + wonDeals)) / base) * 100)) },
      { stage: 'Active Pipeline Deals', count: activeDeals, dropRatePct: Math.max(0, Math.round(((Math.max(activeDeals + wonDeals, 1) - activeDeals) / Math.max(activeDeals + wonDeals, 1)) * 100)) },
      { stage: 'Deals Closed Won', count: wonDeals, dropRatePct: Math.max(0, Math.round(((Math.max(activeDeals, 1) - wonDeals) / Math.max(activeDeals, 1)) * 100)) },
    ];
  }, [analyticsData?.leadFunnel, kpis, sales]);

  const synchronizedStages = React.useMemo(() => {
    if (analyticsData?.pipelineStageDistribution && analyticsData.pipelineStageDistribution.length > 0) {
      return analyticsData.pipelineStageDistribution.map((st) => ({
        label: st.stage,
        value: st.value,
        sublabel: `${st.count} deals`,
      }));
    }
    const pipe = Number(kpis?.pipelineValue || 0);
    const rev = Number(kpis?.revenue || 0);
    const activeDeals = Number(sales?.activeDeals || 0);
    const wonDeals = Number(sales?.wonDealsCount || 0);
    if (pipe === 0 && rev === 0) return [];
    return [
      { label: 'Active Pipeline', value: pipe, sublabel: `${activeDeals} deals` },
      { label: 'Closed Won', value: rev, sublabel: `${wonDeals} deals` },
    ];
  }, [analyticsData?.pipelineStageDistribution, kpis, sales]);

  const handleExportExcel = () => {
    const exportData = [
      { Metric: 'Department Name', Value: dept?.name || deptName },
      { Metric: 'Manager / Head', Value: dept?.headName || currentUser?.name || 'N/A' },
      { Metric: 'Active Employees', Value: kpis?.activeEmployees ?? 0 },
      { Metric: 'Total Employees', Value: kpis?.totalEmployees ?? 0 },
      { Metric: 'Workforce Utilization %', Value: `${attendance?.utilizationPct ?? 0}%` },
      { Metric: 'Open Tasks', Value: kpis?.openTasks ?? 0 },
      { Metric: 'Tasks In Progress', Value: workload?.inProgress ?? 0 },
      { Metric: 'Tasks Overdue', Value: workload?.overdue ?? 0 },
      { Metric: 'Managed Pipeline Value', Value: `$${(kpis?.pipelineValue ?? 0).toLocaleString()}` },
      { Metric: 'Active Key Accounts / Deals', Value: sales?.activeDeals ?? 0 },
      { Metric: 'Open Tickets', Value: kpis?.openTickets ?? 0 },
      { Metric: 'High Risk Tickets', Value: kpis?.highRiskTickets ?? 0 },
      { Metric: 'Target Achievement %', Value: `${kpis?.targetAchievementPct ?? 0}%` },
      { Metric: 'Actual Revenue', Value: `$${(kpis?.revenue ?? 0).toLocaleString()}` },
      { Metric: 'Annual Operating Budget', Value: `$${(dept?.budget ?? 0).toLocaleString()}` },
    ];
    exportToExcel(
      `department_overview_${(dept?.name || deptName).toLowerCase().replace(/[^a-z0-9]/g, '_')}.xlsx`,
      ['Metric', 'Value'],
      exportData.map(d => [d.Metric, d.Value])
    );
  };

  const handleExportPdf = () => {
    const exportData = [
      { Metric: 'Department Name', Value: dept?.name || deptName },
      { Metric: 'Manager / Head', Value: dept?.headName || currentUser?.name || 'N/A' },
      { Metric: 'Active Employees', Value: `${kpis?.activeEmployees ?? 0} / ${kpis?.totalEmployees ?? 0}` },
      { Metric: 'Workforce Utilization %', Value: `${attendance?.utilizationPct ?? 0}%` },
      { Metric: 'Open Tasks', Value: String(kpis?.openTasks ?? 0) },
      { Metric: 'Tasks In Progress', Value: String(workload?.inProgress ?? 0) },
      { Metric: 'Tasks Overdue', Value: String(workload?.overdue ?? 0) },
      { Metric: 'Managed Pipeline Value', Value: `$${(kpis?.pipelineValue ?? 0).toLocaleString()}` },
      { Metric: 'Open Tickets', Value: String(kpis?.openTickets ?? 0) },
      { Metric: 'Target Achievement %', Value: `${kpis?.targetAchievementPct ?? 0}%` },
      { Metric: 'Actual Revenue', Value: `$${(kpis?.revenue ?? 0).toLocaleString()}` },
    ];
    exportToPdf(
      `Department Executive Report - ${dept?.name || deptName}`,
      `Generated: ${new Date().toLocaleDateString()}`,
      ['Metric', 'Value'],
      exportData.map(d => [d.Metric, d.Value]),
      `department_overview_${(dept?.name || deptName).toLowerCase().replace(/[^a-z0-9]/g, '_')}.pdf`
    );
  };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner - Premium Enterprise Bento Header */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <Badge variant="gold" size="sm">Executive Department Oversight</Badge>
            <span className="text-[11px] font-mono text-slate-300">
              &bull; {dept?.name || deptName || 'Unknown'} ({dept?.code || 'ESR'})
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              &bull; Manager: {dept?.headName || currentUser?.name || 'Unknown'}
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <Layers className="w-6 h-6 text-cyan-400" />
            Department Command Hub
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Real-time management command center: monitor workforce capacity, pipeline velocity, SLA risks, and operational targets.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-xs text-slate-200">
            <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span>{isLiveConnected ? 'Connected (Live)' : 'Reconnecting...'}</span>
          </div>

          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />

          <Button
            variant="ghost"
            size="sm"
            onClick={loadOverview}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>

          <Link to="/app/department/assignments">
            <Button variant="primary" size="sm" className="bg-brand-blue hover:bg-blue-600 shadow-md">
              Assign Work
            </Button>
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <Button variant="neutral" size="xs" onClick={loadOverview} icon={<RefreshCw className="w-3 h-3" />}>
            Retry
          </Button>
        </div>
      )}

      {isLoading && !data && (
        <div className="flex flex-col items-center justify-center min-h-[300px] space-y-3 p-12 bg-white dark:bg-[#0B1628] rounded-3xl border border-slate-200 dark:border-slate-800">
          <RefreshCw className="w-8 h-8 text-brand-blue animate-spin" />
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Loading department overview metrics...
          </p>
        </div>
      )}

      {!data && !isLoading && errorMsg && (
        <div className="p-12 text-center rounded-3xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Department Overview Unavailable</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">{errorMsg}</p>
          </div>
          <Button variant="primary" size="sm" onClick={loadOverview} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Retry Loading Overview
          </Button>
        </div>
      )}

      {/* KPI ROW - 5 Compact Enterprise Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1: Employees */}
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Department Staff</span>
            <Users className="w-4 h-4 text-brand-blue" />
          </div>
          <p className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            {kpis?.activeEmployees ?? 0}
            <span className="text-xs text-slate-400 font-normal"> / {kpis?.totalEmployees ?? 0}</span>
          </p>
          <div className="flex items-center text-[11px] text-emerald-600 font-medium gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>{attendance?.utilizationPct ?? 0}% workforce active</span>
          </div>
        </div>

        {/* Card 2: Open Tasks */}
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Active Tasks</span>
            <CheckSquare className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            {kpis?.openTasks ?? 0}
          </p>
          <span className="text-[11px] text-slate-400">
            {workload?.inProgress ?? 0} in progress, {workload?.overdue ?? 0} overdue
          </span>
        </div>

        {/* Card 3: Active Leads & Deals */}
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Managed Pipeline</span>
            <Briefcase className="w-4 h-4 text-cyan-500" />
          </div>
          <p className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            ${((kpis?.pipelineValue ?? 0) / 1000).toFixed(1)}k
          </p>
          <div className="flex items-center text-[11px] text-emerald-600 font-medium gap-1">
            <ArrowUpRight className="w-3 h-3" />
            <span>{sales?.activeDeals ?? 0} key accounts</span>
          </div>
        </div>

        {/* Card 4: Tickets & SLA */}
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Open Tickets</span>
            <LifeBuoy className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            {kpis?.openTickets ?? 0}
          </p>
          <span className={`text-[11px] font-medium ${
            (kpis?.highRiskTickets ?? 0) > 0 ? 'text-rose-500' : 'text-slate-400'
          }`}>
            {kpis?.highRiskTickets ?? 0} approaching SLA deadline
          </span>
        </div>

        {/* Card 5: Target Pacing */}
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Target Pacing</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold font-heading text-emerald-600 dark:text-emerald-400">
            {kpis?.targetAchievementPct ?? 0}%
          </p>
          <span className="text-[11px] text-slate-400">
            Actual: ${(kpis?.revenue ?? 0).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Department Sales & Revenue Trajectory */}
      <LiveTrajectoryChart
        data={synchronizedGrowthData}
        period="30D"
        title="Department Revenue & Performance Trajectory"
        subtitle="Live multi-period closed deal velocity, pipeline growth, and target pacing"
        isLoading={isAnalyticsLoading}
      />

      {/* Lead Conversion Funnel & Pipeline Stage Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LeadFunnelChart
          funnel={synchronizedFunnel}
          title="Department Lead Conversion Funnel"
          subtitle="Conversion progression from discovery through to won deals"
        />
        <ThreeDPieChart
          data={synchronizedStages}
          title="3D Pipeline Stage Composition"
          subtitle="Distribution of opportunity capital across active sales stages"
          unit="$"
          centerLabel="Active Pipeline"
        />
      </div>

      {/* BENTO GRID: ANALYTICS & OPERATIONS ROWS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Workload Distribution + Functional Divisions */}
        <div className="lg:col-span-8 space-y-6">
          {/* Workload & Operations Panel */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-brand-blue" />
                  Workforce Workload &amp; Task Pipeline
                </h2>
                <p className="text-xs text-slate-500">Department team allocations and real-time execution status</p>
              </div>
              <Link to="/app/department/tasks" className="text-xs font-semibold text-brand-blue hover:underline">
                View Bill Board &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 uppercase font-semibold">Total Assigned</span>
                <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">{workload?.assigned ?? 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/30">
                <span className="text-[11px] text-blue-500 uppercase font-semibold">In Progress</span>
                <p className="text-xl font-bold text-blue-600 dark:text-blue-400 mt-1">{workload?.inProgress ?? 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/30">
                <span className="text-[11px] text-emerald-500 uppercase font-semibold">Completed</span>
                <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{workload?.completed ?? 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-rose-50/50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/30">
                <span className="text-[11px] text-rose-500 uppercase font-semibold">Overdue</span>
                <p className="text-xl font-bold text-rose-600 dark:text-rose-400 mt-1">{workload?.overdue ?? 0}</p>
              </div>
            </div>

            {/* Quick Actions to Sub-Modules */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              <Link
                to="/app/department/employees"
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-brand-blue hover:bg-slate-50 dark:hover:bg-slate-900/40 transition flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <span>Employees</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </Link>
              <Link
                to="/app/department/hierarchy"
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-brand-blue hover:bg-slate-50 dark:hover:bg-slate-900/40 transition flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <span>Hierarchy</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </Link>
              <Link
                to="/app/department/leads-sales"
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-brand-blue hover:bg-slate-50 dark:hover:bg-slate-900/40 transition flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <span>Leads &amp; Sales</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </Link>
              <Link
                to="/app/department/performance"
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-brand-blue hover:bg-slate-50 dark:hover:bg-slate-900/40 transition flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <span>Targets</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </Link>
            </div>
          </div>

          {/* Department Functional Divisions */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-500" />
                Key Functional Teams &amp; Lead Reps
              </h2>
              <Link to="/app/department/employees" className="text-xs font-semibold text-brand-blue hover:underline">
                Manage All Staff &rarr;
              </Link>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm">David Kim — Sales Manager</div>
                  <div className="text-slate-500 text-[11px]">Direct Team: 3 Reps &bull; Active Managed Deals: $110,400</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-emerald-500 font-heading">92% Achievement</span>
                  <Link to="/app/department/leads-sales" className="text-brand-blue dark:text-cyan-400 font-semibold hover:underline">
                    View Pipeline &rarr;
                  </Link>
                </div>
              </div>

              <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm">Alex Vance — Senior Account Executive</div>
                  <div className="text-slate-500 text-[11px]">Enterprise Accounts &bull; 4 Closed Commitments</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-emerald-500 font-heading">92% Target</span>
                  <Link to="/app/department/performance" className="text-brand-blue dark:text-cyan-400 font-semibold hover:underline">
                    Metrics &rarr;
                  </Link>
                </div>
              </div>

              <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm">{currentUser?.name ? `${currentUser.name} — Representative` : 'Inbound Sales Specialist'}</div>
                  <div className="text-slate-500 text-[11px]">Inbound Demand &bull; 14 Leads Forwarded</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-emerald-500 font-heading">95% Conversion</span>
                  <Link to="/app/department/leads-sales" className="text-brand-blue dark:text-cyan-400 font-semibold hover:underline">
                    Funnel &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Live Activity + Escalation Alerts */}
        <div className="lg:col-span-4 space-y-6">
          {/* Stuck Deals Escalation Alert */}
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Stuck Deals Requiring Escalation
            </h3>
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 text-xs space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">Vance Refrigeration ($24,000)</div>
              <p className="text-[11px] text-slate-500">
                Stagnant in Proposal stage for 18 days. Negative sentiment detected in email thread.
              </p>
              <div className="pt-2">
                <Link to="/app/department/assignments" className="text-rose-600 dark:text-rose-400 font-bold hover:underline inline-flex items-center gap-1">
                  Reassign Executive Sponsor &rarr;
                </Link>
              </div>
            </div>
          </div>

          {/* Department Budget & Finance Snapshot */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-emerald-500" />
                Department Budget Allocation
              </h3>
              <Link to="/app/department/finance" className="text-[11px] font-semibold text-brand-blue hover:underline">
                Ledger &rarr;
              </Link>
            </div>

            <div>
              <p className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white">
                ${(dept?.budget ?? 0).toLocaleString()}
              </p>
              <span className="text-[11px] text-slate-400">Annual Authorized Operating Budget</span>
            </div>

            {dept?.budget && dept.budget > 0 ? (
              <>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all"
                    style={{ width: `${Math.min(100, Math.round(((kpis?.revenue ?? 0) / dept.budget) * 100))}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>Utilized: {Math.min(100, Math.round(((kpis?.revenue ?? 0) / dept.budget) * 100))}% (${Math.round((kpis?.revenue ?? 0) / 1000)}k)</span>
                  <span>Available: {Math.max(0, 100 - Math.round(((kpis?.revenue ?? 0) / dept.budget) * 100))}%</span>
                </div>
              </>
            ) : (
              <div className="text-[11px] text-slate-400 italic py-1">No budget limit set for this fiscal cycle</div>
            )}
          </div>

          {/* Recent Live Activity Stream */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-brand-blue" />
                Recent Department Activity
              </h3>
              <Link to="/app/department/audit" className="text-[11px] font-semibold text-brand-blue hover:underline">
                Full Audit &rarr;
              </Link>
            </div>

            <div className="space-y-2.5">
              {(data?.recentActivity || []).map((act: any) => (
                <div key={act.id} className="p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/60 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-800 dark:text-slate-200">{act.action}</span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(act.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">{act.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
