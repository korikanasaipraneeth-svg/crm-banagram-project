import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { salesApi, subscribeToSalesEvents } from '../../services/salesApi';
import { KPICard } from '../../components/cards/KPICard';
import { PremiumKPICard } from '../../components/cards/PremiumKPICard';
import { AIInsightCard } from '../../components/cards/AIInsightCard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  Briefcase,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  RefreshCw,
  Send,
  Radio,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDashboardAnalytics } from '../../services/analyticsService';
import { LiveTrajectoryChart } from '../../components/analytics/LiveTrajectoryChart';
import { ThreeDPieChart } from '../../components/analytics/ThreeDPieChart';
import { LeadFunnelChart } from '../../components/analytics/LeadFunnelChart';

import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const SalesDashboardPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const {
    salesGrowth,
    leadFunnel,
    pipelineStages,
    period: analyticsPeriod,
    isLoading: isAnalyticsLoading,
  } = useDashboardAnalytics({ tenantId });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [isLive, setIsLive] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [toastMessage, setToastMessage] = useState<string>('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await salesApi.getOverview();
      setData(res.data);
      setLastRefreshed(new Date());
    } catch (err: any) {
      setError(err.message || 'Unable to load sales overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const unsubscribe = subscribeToSalesEvents(
      'Enterprise Sales',
      () => {
        loadData();
      },
      () => {
        setIsLive(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const handleExportExcel = () => {
    const headers = ['Representative', 'Role', 'Active Deals', 'Pipeline Managed ($)', 'Target Attainment (%)'];
    const rows = (data?.teamReps || []).map((rep: any) => [
      rep.name,
      rep.role,
      `${rep.activeDeals} deals`,
      rep.pipelineManaged,
      `${rep.targetPct}%`
    ]);
    exportToExcel('Sales_Manager_Overview', headers, rows);
    showToast('Exported Sales Overview to Excel');
  };

  const handleExportPdf = () => {
    const headers = ['Representative', 'Role', 'Active Deals', 'Pipeline Managed ($)', 'Target Attainment (%)'];
    const rows = (data?.teamReps || []).map((rep: any) => [
      rep.name,
      rep.role,
      `${rep.activeDeals} deals`,
      `$${rep.pipelineManaged?.toLocaleString()}`,
      `${rep.targetPct}%`
    ]);
    exportToPdf('Sales Manager Executive Overview', 'Department: Enterprise Sales', headers, rows, 'Sales_Manager_Overview');
    showToast('Exported Sales Overview to PDF');
  };

  if (loading && !data) {
    return (
      <div className="p-8 space-y-6">
        <div className="h-32 bg-slate-200 dark:bg-slate-800 rounded-3xl animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-80 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
          <div className="lg:col-span-4 h-80 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="p-12 text-center max-w-lg mx-auto space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Unable to Load Sales Dashboard</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">{error}</p>
        <Button variant="primary" onClick={loadData} icon={<RefreshCw className="w-4 h-4" />}>
          Retry Connection
        </Button>
      </div>
    );
  }

  const summary = data?.summary || {};
  const teamReps = data?.teamReps || [];
  const stages = data?.stageDistribution || [];
  const aiHighlight = data?.aiHighlight;
  const health = data?.health || {};

  return (
    <div className="space-y-6 text-left p-6 max-w-7xl mx-auto">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 p-4 rounded-2xl bg-emerald-900 text-white border border-emerald-500 shadow-2xl flex items-center gap-2.5 text-xs font-bold animate-in fade-in slide-in-from-top-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Banner (Aligns with User Screenshot) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#10243E] to-brand-blue text-white shadow-lg">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Sales Management Desk</Badge>
            <span className="text-xs text-slate-300">&bull; Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-mono ml-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Connected
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Sales Manager Overview — {currentUser?.name || 'David Kim'}
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Monitor sales team capacity, assign inbound leads, track proposal progression, mitigate deal risk, and review monthly quota forecasts.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            className="text-white border-white/20 hover:bg-white/10"
          >
            Refresh
          </Button>
          <Link to="/app/sales/pipeline">
            <Button variant="premium" size="sm" icon={<Briefcase className="w-4 h-4" />}>
              Pipeline Control
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards (Matches Screenshot 2) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Total Pipeline Value"
          value={`$${(summary.totalPipeline / 1000).toFixed(1)}k`}
          change="+$48k this month"
          changeType="positive"
          icon={<DollarSign className="w-5 h-5 text-emerald-500" />}
          subtitle="Enterprise commercial opportunities"
        />

        <KPICard
          title="Team Deals Under Mgmt"
          value={summary.activeDealsCount || 2}
          change="2 In Negotiation"
          changeType="positive"
          icon={<Briefcase className="w-5 h-5 text-brand-blue" />}
          subtitle={currentUser?.teamName ? `${currentUser.teamName} & Regional Squads` : 'Commercial Sales Squads'}
        />

        <KPICard
          title="At-Risk Deal Alerts"
          value={summary.atRiskDealsCount || 1}
          change="Action Required"
          changeType="negative"
          icon={<AlertTriangle className="w-5 h-5 text-rose-500" />}
          subtitle="Stagnant duration >14 days"
        />

        <PremiumKPICard
          title="Sales Target Achievement"
          value={`${summary.targetAchievementPct || 89.6}%`}
          subtitle={`$${Math.round((summary.salesTarget || 280000) / 1000)}k Target / $${Math.round((summary.committedAmount || 251000) / 1000)}k Committed`}
          icon={<TrendingUp className="w-5 h-5 text-brand-gold" />}
          badgeText="Department Revenue"
        />
      </div>

      {/* Sales Health Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark text-xs">
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${health.pipelineHealth === 'HEALTHY' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          <span className="text-slate-500 dark:text-slate-400">Pipeline Health:</span>
          <span className="font-bold text-slate-800 dark:text-slate-200">{health.pipelineHealth || 'HEALTHY'}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${health.targetHealth === 'OPTIMAL' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
          <span className="text-slate-500 dark:text-slate-400">Target Attainment:</span>
          <span className="font-bold text-slate-800 dark:text-slate-200">{health.targetHealth || 'OPTIMAL'}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${health.dealHealth === 'CLEAN' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
          <span className="text-slate-500 dark:text-slate-400">Deal Risk Status:</span>
          <span className="font-bold text-rose-600 dark:text-rose-400">1 Deal At Risk</span>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${health.followupHealth === 'CLEAN' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          <span className="text-slate-500 dark:text-slate-400">Overdue Actions:</span>
          <span className="font-bold text-amber-600 dark:text-amber-400">{summary.overdueFollowupsCount || 1} Follow-up Pending</span>
        </div>
      </div>

      {/* Live Sales Velocity & Trajectory Chart */}
      <LiveTrajectoryChart
        data={salesGrowth}
        period={analyticsPeriod}
        title="Department Sales Velocity & Closed Revenue Trajectory"
        subtitle="Live multi-period pipeline progression, revenue curves, and deal closure rates"
        isLoading={isAnalyticsLoading}
      />

      {/* 3D Pipeline Composition & Conversion Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LeadFunnelChart
          funnel={leadFunnel}
          title="Team Lead Conversion & Drop-Off Funnel"
          subtitle="Conversion rates from inbound prospect assignment to Closed Won deals"
        />
        <ThreeDPieChart
          data={(pipelineStages || []).map((st) => ({
            label: st.stage,
            value: st.value,
            sublabel: `${st.count} deals`,
          }))}
          title="3D Opportunity Stage Composition"
          subtitle="Capital distribution across active negotiation and contract stages"
          unit="$"
          centerLabel="Active Pipeline"
        />
      </div>

      {/* Main Grid: Team Performance Table + AI Insights & Stages */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Team Capacity Table */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Direct Sales Team Capacity & Quota Performance
              </h3>
              <Link to="/app/sales/teams" className="text-xs text-brand-blue hover:underline flex items-center gap-1 font-semibold">
                Manage Teams <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {teamReps.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No sales representatives active in this department.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-border-dark text-[11px] font-bold uppercase text-slate-400">
                      <th className="pb-3">Representative</th>
                      <th className="pb-3">Role</th>
                      <th className="pb-3">Active Deals</th>
                      <th className="pb-3">Pipeline Managed</th>
                      <th className="pb-3">Target %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
                    {teamReps.map((rep: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors">
                        <td className="py-3 font-bold text-slate-900 dark:text-white">{rep.name}</td>
                        <td className="py-3 text-slate-500">{rep.role}</td>
                        <td className="py-3 font-semibold">{rep.activeDeals} deals</td>
                        <td className="py-3 font-bold font-heading text-brand-blue dark:text-cyan-400">
                          ${rep.pipelineManaged?.toLocaleString()}
                        </td>
                        <td className="py-3">
                          <span className="font-bold text-emerald-500">{rep.targetPct}%</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Quick Route to Overdue Follow-ups */}
          <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Overdue Manager Action: Vance Refrigeration Call
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Account executive requested manager sponsor participation. Exceeded SLA window by 24h.
                </p>
              </div>
            </div>
            <Link to="/app/sales/followups">
              <Button variant="secondary" size="sm">
                View Follow-ups
              </Button>
            </Link>
          </div>
        </div>

        {/* Right Column: AI Insight + Stage Distribution */}
        <div className="lg:col-span-4 space-y-6">
          {/* AI Sales Insight Card (Direct match to Screenshot 2) */}
          {aiHighlight ? (
            <AIInsightCard
              title={aiHighlight.title}
              confidenceScore={aiHighlight.confidenceScore}
              recommendation={aiHighlight.recommendation}
              supportingData={aiHighlight.supportingData}
              actionLabel={aiHighlight.actionLabel}
              onAction={() => {
                window.location.href = '/app/sales/deals';
              }}
            />
          ) : (
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-xs text-slate-500">
              No critical AI alerts detected for current sales pipeline.
            </div>
          )}

          {/* Pipeline Stage Distribution */}
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Department Pipeline Stages
              </h4>
              <Link to="/app/sales/pipeline" className="text-[11px] text-brand-blue hover:underline">
                Full Kanban
              </Link>
            </div>

            <div className="space-y-3 text-xs">
              {stages.length === 0 ? (
                <p className="text-slate-400 text-xs">No active stages.</p>
              ) : (
                stages.map((stg: any, idx: number) => (
                  <div key={idx} className="flex justify-between items-center">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">{stg.stage}</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      ${stg.value?.toLocaleString()} <span className="text-slate-400 text-[11px]">({stg.count} Deals)</span>
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
