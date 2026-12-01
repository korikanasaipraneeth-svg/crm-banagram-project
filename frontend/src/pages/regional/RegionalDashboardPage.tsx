import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { regionalApi, RegionalMetrics, RegionalBranchItem, RegionalTeamItem } from '../../services/regionalApi';
import {
  Globe,
  MapPin,
  Users,
  Target,
  Briefcase,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Building2,
  LifeBuoy,
  ChevronRight,
  ShieldCheck,
  CheckSquare,
  Sparkles,
  ArrowUpRight,
  Activity
} from 'lucide-react';
import { KPICard } from '../../components/cards/KPICard';
import { PremiumKPICard } from '../../components/cards/PremiumKPICard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Link } from 'react-router-dom';
import { useDashboardAnalytics } from '../../services/analyticsService';
import { LiveTrajectoryChart } from '../../components/analytics/LiveTrajectoryChart';
import { ThreeDPieChart } from '../../components/analytics/ThreeDPieChart';
import { LeadFunnelChart } from '../../components/analytics/LeadFunnelChart';

export const RegionalDashboardPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const regionName = currentUser?.regionName || (currentUser as any)?.region || 'North America';

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Regional Live Analytics (Single Source of Truth)
  const { data: analyticsData, isLoading: isAnalyticsLoading } = useDashboardAnalytics({ period: '30D' });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadOverview = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await regionalApi.getOverview(regionName, tenantId);
      setData(res.data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load regional overview.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();

    // SSE Real-time events
    const unsubscribe = regionalApi.subscribeToRegionalEvents(regionName, (event) => {
      if (event.type === 'CONNECTED') {
        setIsLiveConnected(true);
      } else if (event.type === 'DISCONNECTED') {
        setIsLiveConnected(false);
      } else if (event.type === 'heartbeat' || event.type === 'ping' || event.type === 'handshake') {
        return;
      } else {
        showToast(`Regional Event: ${event.type.replace(/_/g, ' ')}`);
        loadOverview();
      }
    });

    return () => {
      unsubscribe();
    };
  }, [regionName, tenantId]);

  if (isLoading && !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <div className="w-9 h-9 border-3 border-brand-blue border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Loading {regionName} Regional Command State...</p>
      </div>
    );
  }

  if (!data && errorMsg && !isLoading) {
    return (
      <div className="p-12 text-center max-w-lg mx-auto space-y-4 my-12">
        <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Unable to Load Regional Operations</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">{errorMsg}</p>
        <Button variant="primary" onClick={loadOverview} icon={<RefreshCw className="w-4 h-4" />}>
          Retry Connection
        </Button>
      </div>
    );
  }

  const metrics: RegionalMetrics = data?.metrics || {
    totalUsers: 0,
    totalDepartments: 0,
    totalBranches: 0,
    totalCustomers: 0,
    totalLeads: 0,
    activeOpportunities: 0,
    activeDeals: 0,
    regionalPipeline: 0,
    regionalRevenue: 0,
    targetRevenue: 0,
    targetAchievementPct: 0,
    openTickets: 0,
    pendingApprovals: 0,
  };

  const branches: RegionalBranchItem[] = data?.branches || [];
  const teams: RegionalTeamItem[] = data?.teams || [];
  const approvals = data?.pendingApprovalsList || [];
  const activity = data?.recentActivity || [];

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Banner - Bento Header */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0C2442] to-[#124B88] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <Badge variant="gold" size="sm">Regional Territory Command Center</Badge>
            <span className="text-xs text-slate-300 font-mono flex items-center gap-1">
              &bull; Region: <strong className="text-white">{regionName} Commercial</strong>
            </span>
            <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
              isLiveConnected
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isLiveConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              {isLiveConnected ? 'Live Real-Time Active' : 'Connecting to Live Engine...'}
            </div>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold font-heading text-white tracking-tight">
            Regional Operations — {currentUser?.name || 'Sophia Chen'}
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Oversee multi-branch territory pipelines, monitor team quota attainment, review pending contract approvals, and maintain operational SLAs across all {metrics.totalBranches} regional branches.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5 shrink-0 flex-wrap">
          <Button
            variant="ghost"
            size="sm"
            onClick={loadOverview}
            disabled={isLoading}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            className="bg-white/10 border border-white/20 text-white hover:bg-white/20"
          >
            Refresh
          </Button>
          <Link to="/app/regional/sales-customers">
            <Button variant="premium" size="sm" icon={<Globe className="w-4 h-4" />}>
              Territory Pipeline
            </Button>
          </Link>
        </div>
      </div>

      {/* Error state */}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <p className="text-xs font-semibold">{errorMsg}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={loadOverview}>
            Retry
          </Button>
        </div>
      )}

      {/* Primary KPI Grid (Section 6.1) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Regional Territory Pipeline"
          value={isLoading ? '...' : `$${((Number(metrics.regionalPipeline) || 0) / 1000).toFixed(1)}k`}
          change="+18% YoY"
          changeType="positive"
          icon={<Globe className="w-5 h-5 text-brand-blue" />}
          subtitle={`${regionName} Commercial Division`}
        />

        <KPICard
          title="Supervised Regional Teams"
          value={isLoading ? '...' : `${teams.length} Teams (${metrics.totalUsers} Reps)`}
          change="Full Capacity"
          changeType="positive"
          icon={<Users className="w-5 h-5 text-purple-500" />}
          subtitle="Alpha, Midwest, West Coast"
        />

        <KPICard
          title="Active Regional Accounts"
          value={isLoading ? '...' : metrics.totalCustomers}
          change="+6 This Quarter"
          changeType="positive"
          icon={<MapPin className="w-5 h-5 text-emerald-500" />}
          subtitle={`Across ${metrics.totalBranches} Metropolitan Hubs`}
        />

        <PremiumKPICard
          title="Territory Quota Achievement"
          value={isLoading ? '...' : `${metrics.targetAchievementPct}%`}
          subtitle={`$${(metrics.regionalRevenue / 1000).toFixed(0)}k / $${(metrics.targetRevenue / 1000).toFixed(0)}k Q3 Benchmark`}
          icon={<TrendingUp className="w-5 h-5 text-brand-gold" />}
          badgeText="Regional Pacing"
        />
      </div>

      {/* Regional Live Trajectory Chart */}
      <LiveTrajectoryChart
        data={analyticsData?.salesGrowth || []}
        period="30D"
        title="Regional Sales & Territory Revenue Trajectory"
        subtitle="Tracking multi-period quota attainment, pipeline growth, and closed deal velocity"
        isLoading={isAnalyticsLoading}
      />

      {/* Territory Conversion Velocity & 3D Opportunity Stage Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LeadFunnelChart
          funnel={analyticsData?.leadFunnel || []}
          title="Territory Conversion Velocity"
          subtitle="Regional prospect qualification through to closed accounts"
        />
        <ThreeDPieChart
          data={(analyticsData?.pipelineStageDistribution || []).map((st) => ({
            label: st.stage,
            value: st.value,
            sublabel: `${st.count} deals`,
          }))}
          title="3D Territory Pipeline Distribution"
          subtitle="Distribution of opportunity capital across active deal stages"
          unit="$"
          centerLabel="Territory"
        />
      </div>

      {/* Bento Row 2: Team Performance Benchmark & Territory Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Team Benchmark Table */}
        <div className="lg:col-span-8 p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Regional Team Benchmark & Conversion Comparison
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Live quota attainment and closed revenue across supervised regional teams
              </p>
            </div>
            <Link to="/app/regional/teams-performance" className="text-xs font-bold text-brand-blue hover:underline flex items-center gap-1">
              View All Teams <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-border-dark text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="pb-3 font-semibold">Team Name</th>
                  <th className="pb-3 font-semibold">Team Lead</th>
                  <th className="pb-3 font-semibold">Active Reps</th>
                  <th className="pb-3 font-semibold">Revenue Closed</th>
                  <th className="pb-3 font-semibold">Quota %</th>
                  <th className="pb-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {teams.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 font-bold text-slate-900 dark:text-white">
                      {t.name}
                      <span className="block text-[10px] text-slate-400 font-normal">{t.branchName}</span>
                    </td>
                    <td className="py-3.5 text-slate-600 dark:text-slate-300">{t.leadName}</td>
                    <td className="py-3.5 text-slate-600 dark:text-slate-300">{t.repsCount} sales reps</td>
                    <td className="py-3.5 font-semibold text-brand-blue dark:text-cyan-400">
                      ${t.actualRevenue.toLocaleString()}
                    </td>
                    <td className="py-3.5">
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${t.quotaPct >= 90 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}`}>
                          {t.quotaPct}%
                        </span>
                        <div className="w-16 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${t.quotaPct >= 90 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                            style={{ width: `${Math.min(t.quotaPct, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 text-right">
                      <Badge variant={t.status === 'OPTIMAL' ? 'emerald' : 'amber'} size="sm">
                        {t.status === 'OPTIMAL' ? 'Pacing Optimal' : 'Pacing Gap'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Territory Alerts Card */}
        <div className="lg:col-span-4 p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
                <AlertTriangle className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                  Regional Territory Alerts
                </h3>
                <span className="text-[10px] text-slate-400">Automated workload pacing checks</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-900 dark:text-amber-200">Midwest Team Pacing Gap</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold">Action Needed</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                Midwest team is at 81.4% quota; requires 2 enterprise leads reassigned from regional velocity backlog to maintain Q3 milestone.
              </p>
              <Link to="/app/regional/workforce" className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-300 hover:underline pt-1 text-xs">
                Initiate Lead Rebalance &rarr;
              </Link>
            </div>

            {/* Pending Approvals Summary */}
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Pending Regional Approvals</span>
                <span className="font-bold text-brand-blue">{approvals.length} requests</span>
              </div>
              <div className="space-y-2">
                {approvals.slice(0, 2).map((appr: any) => (
                  <div key={appr.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-[11px] flex items-center justify-between">
                    <span className="truncate max-w-[180px] font-medium text-slate-800 dark:text-slate-200">{appr.title}</span>
                    <Badge variant="blue" size="sm">Review</Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <Link to="/app/regional/approvals-escalations" className="mt-4">
            <Button variant="outline" size="sm" className="w-full text-xs">
              Open Approvals Console
            </Button>
          </Link>
        </div>
      </div>

      {/* Bento Row 3: Branches Snapshot & Live Regional Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Branches Snapshot (Section 6.4) */}
        <div className="lg:col-span-7 p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Authorized Regional Branches
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Operating hubs, employee headcount, and revenue pacing
              </p>
            </div>
            <Link to="/app/regional/branches-territories" className="text-xs font-bold text-brand-blue hover:underline flex items-center gap-1">
              Manage Branches <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {branches.map((b) => (
              <div key={b.id} className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 hover:border-brand-blue/40 transition-colors">
                <div className="flex items-start justify-between mb-2">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-brand-blue dark:text-cyan-400 font-mono font-bold tracking-wider">{b.code}</span>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">{b.name}</h4>
                  </div>
                  <Badge variant={b.status === 'OPERATIONAL' ? 'emerald' : 'amber'} size="sm">
                    {b.status}
                  </Badge>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1">
                  <MapPin className="w-3 h-3 shrink-0" /> {b.location}
                </p>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800 text-center">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Reps</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{b.employeeCount}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Pipeline</span>
                    <span className="text-xs font-bold text-brand-blue">${(b.pipelineValue / 1000).toFixed(0)}k</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Revenue</span>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">${(b.actualRevenue / 1000).toFixed(0)}k</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Regional Activity Feed (Section 6.5) */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-purple-500/10 text-purple-500">
                <Activity className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                  Live Regional Activity
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">Real-time audit log stream</span>
              </div>
            </div>
            <Link to="/app/regional/audit" className="text-xs font-bold text-brand-blue hover:underline">
              Full Audit Trail
            </Link>
          </div>

          <div className="space-y-3">
            {activity.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                No recent activity recorded for this region.
              </div>
            ) : (
              activity.slice(0, 5).map((log: any) => (
                <div key={log.id} className="p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-brand-blue/10 text-brand-blue dark:text-cyan-400 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                    {log.action.substring(0, 2)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{log.action.replace(/_/g, ' ')}</span>
                      <span className="text-[10px] text-slate-400 shrink-0 font-mono">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-1">{log.details}</p>
                    <span className="text-[10px] text-slate-400 mt-1 block">By {log.actorName} ({log.actorRole})</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
