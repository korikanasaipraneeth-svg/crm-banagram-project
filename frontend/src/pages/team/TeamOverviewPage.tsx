import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { teamApi, TeamOverviewData, TeamTask, TeamEscalation } from '../../services/teamApi';
import { KPICard } from '../../components/cards/KPICard';
import { PremiumKPICard } from '../../components/cards/PremiumKPICard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { isDemoMode } from '../../services/crmStorage';
import { useDashboardAnalytics } from '../../services/analyticsService';
import { LiveTrajectoryChart } from '../../components/analytics/LiveTrajectoryChart';
import { ThreeDPieChart } from '../../components/analytics/ThreeDPieChart';
import { LeadFunnelChart } from '../../components/analytics/LeadFunnelChart';
import {
  Users,
  PhoneCall,
  Calendar,
  AlertCircle,
  TrendingUp,
  Send,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Clock,
  Briefcase,
  ShieldAlert,
  Radio,
  RefreshCw,
  Plus,
  Scale
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const TeamOverviewPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [overview, setOverview] = useState<TeamOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLive, setIsLive] = useState(false);
  const [isEscalateModalOpen, setIsEscalateModalOpen] = useState(false);
  const [isRebalanceModalOpen, setIsRebalanceModalOpen] = useState(false);
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);
  const [newTaskData, setNewTaskData] = useState({
    title: '',
    description: '',
    assignedTo: '',
    priority: 'Medium' as TeamTask['priority'],
    dueDate: new Date().toISOString().split('T')[0],
    category: 'Follow-up' as TeamTask['category'],
  });
  const [submittingTask, setSubmittingTask] = useState(false);
  const [escalationData, setEscalationData] = useState({
    type: 'Deal Resistance' as TeamEscalation['type'],
    title: '',
    description: '',
    dealTitle: 'Apex Cloud Systems ($86,000)',
    priority: 'High' as TeamEscalation['priority'],
  });
  const [submittingEscalation, setSubmittingEscalation] = useState(false);
  const [rebalancing, setRebalancing] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Squad Live Analytics (Single Source of Truth)
  const { data: analyticsData, isLoading: isAnalyticsLoading } = useDashboardAnalytics({ period: '30D' });

  const fetchOverview = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const data = await teamApi.getOverview();
      setOverview(data);
    } catch (err: any) {
      console.error('Error fetching team overview:', err);
      setErrorMsg(err.message || 'Error fetching team overview');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();

    // Subscribe to SSE
    const unsubscribe = teamApi.subscribeToTeamEvents((event, data) => {
      if (event === 'connected') {
        setIsLive(true);
      } else if (event === 'disconnected') {
        setIsLive(false);
      } else {
        setIsLive(true);
      }
      if (['task:created', 'task:updated', 'lead:reassigned', 'followup:completed', 'escalation:created', 'workload:rebalanced'].includes(event)) {
        fetchOverview();
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const handleEscalationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!escalationData.title || !escalationData.description) return;

    try {
      setSubmittingEscalation(true);
      await teamApi.escalateToManager({
        type: escalationData.type,
        title: escalationData.title,
        description: escalationData.description,
        dealTitle: escalationData.dealTitle,
        dealValue: escalationData.dealTitle.includes('86,000') ? 86000 : 148000,
        priority: escalationData.priority,
      });
      setIsEscalateModalOpen(false);
      setEscalationData({
        type: 'Deal Resistance',
        title: '',
        description: '',
        dealTitle: 'Apex Cloud Systems ($86,000)',
        priority: 'High',
      });
      setFeedbackMsg('Escalation routed to Sales Manager David Kim successfully!');
      setTimeout(() => setFeedbackMsg(null), 4000);
      fetchOverview();
    } catch (err: any) {
      console.error('Error submitting escalation:', err);
    } finally {
      setSubmittingEscalation(false);
    }
  };

  const handleExecuteRebalance = async () => {
    try {
      setRebalancing(true);
      await teamApi.rebalanceWorkload();
      setIsRebalanceModalOpen(false);
      setFeedbackMsg('Workload redistributed smoothly across squad members!');
      setTimeout(() => setFeedbackMsg(null), 4000);
      fetchOverview();
    } catch (err: any) {
      console.error('Error rebalancing workload:', err);
    } finally {
      setRebalancing(false);
    }
  };

  const handleCreateTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskData.title) return;
    try {
      setSubmittingTask(true);
      await teamApi.createTask({
        title: newTaskData.title,
        description: newTaskData.description,
        assignedTo: newTaskData.assignedTo || currentUser?.name || 'Account Executive',
        assignedToId: currentUser?.id || 'u-rep',
        priority: newTaskData.priority,
        category: newTaskData.category,
        dueDate: newTaskData.dueDate,
        status: 'Pending',
      });
      setIsCreateTaskModalOpen(false);
      setNewTaskData({
        title: '',
        description: '',
        assignedTo: '',
        priority: 'Medium',
        dueDate: new Date().toISOString().split('T')[0],
        category: 'Follow-up',
      });
      setFeedbackMsg('New squad task created and assigned successfully!');
      setTimeout(() => setFeedbackMsg(null), 4000);
      fetchOverview();
    } catch (err: any) {
      console.error('Error creating task:', err);
    } finally {
      setSubmittingTask(false);
    }
  };


  const exportExcel = () => {
    const headers = ['Representative', 'Role', 'Status', 'Calls Today', 'Meetings', 'Pending Tasks', 'Active Leads', 'Performance Goal (%)'];
    const rows = (overview?.members || []).map((m) => [
      m.name,
      m.role,
      m.status,
      m.callsToday,
      m.meetings,
      m.tasksPending,
      m.activeLeadsCount,
      m.performancePct
    ]);
    exportToExcel('Alpha_Velocity_Squad_Daily_Operations.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Representative', 'Role', 'Status', 'Calls', 'Meetings', 'Tasks', 'Goal (%)'];
    const rows = (overview?.members || []).map((m) => [
      m.name,
      m.role,
      m.status,
      m.callsToday,
      m.meetings,
      m.tasksPending,
      `${m.performancePct}%`
    ]);
    exportToPdf(`Daily Squad Operations Report — ${currentUser?.name || 'Squad Lead'}`, `${overview?.teamName || currentUser?.teamName || 'Primary Squad'} operational metrics audit`, headers, rows, 'Squad_Daily_Operations_Report.pdf');
  };

  if (loading && !overview) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <div className="w-9 h-9 border-3 border-brand-blue border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Loading {currentUser?.teamName || 'Squad'} Live State...</p>
      </div>
    );
  }

  if (!overview && !loading && errorMsg) {
    return (
      <div className="p-8 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center space-y-4 max-w-lg mx-auto my-12">
        <AlertCircle className="w-12 h-12 text-rose-400 mx-auto" />
        <h3 className="text-lg font-bold text-white">Failed to Load Squad Overview</h3>
        <p className="text-xs text-rose-300">{errorMsg}</p>
        <Button variant="secondary" size="sm" onClick={fetchOverview} icon={<RefreshCw className="w-3.5 h-3.5" />}>
          Retry Connection
        </Button>
      </div>
    );
  }

  const demoFallbackKpis = {
    dailyCalls: { current: 47, target: 50, percentage: 94, subtitle: '[DEMO] Outbound & follow-up outreach' },
    meetingsToday: { total: 7, completed: 3, pending: 4, subtitle: '[DEMO] Enterprise product demos' },
    pendingFollowups: { total: 5, overdue: 1, subtitle: '[DEMO] Requires workload rebalancing' },
    squadPerformanceIndex: { score: '93.5%', badge: '[DEMO] Daily Quota', subtitle: `${currentUser?.teamName || 'Squad'} Target Pacing`, status: 'ON_TRACK' }
  };

  const liveEmptyKpis = {
    dailyCalls: { current: 0, target: 0, percentage: 0, subtitle: 'No squad calls logged today' },
    meetingsToday: { total: 0, completed: 0, pending: 0, subtitle: 'No squad meetings scheduled' },
    pendingFollowups: { total: 0, overdue: 0, subtitle: 'No pending followups' },
    squadPerformanceIndex: { score: '0.0%', badge: 'Pacing Quota', subtitle: `${currentUser?.teamName || 'Squad'} Target Pacing`, status: 'NEEDS_DATA' }
  };

  const members = overview?.members || [];

  const computedFromMembers = members.length > 0 ? {
    dailyCalls: {
      current: members.reduce((acc, m) => acc + (m.callsToday || 0), 0),
      target: members.reduce((acc, m) => acc + (m.callsTarget || 0), 0) || (members.length * 15),
      percentage: (() => {
        const tgt = members.reduce((acc, m) => acc + (m.callsTarget || 0), 0) || (members.length * 15);
        const cur = members.reduce((acc, m) => acc + (m.callsToday || 0), 0);
        return tgt > 0 ? Math.min(100, Math.round((cur / tgt) * 100)) : 0;
      })(),
      subtitle: `${members.length} active squad members`
    },
    meetingsToday: {
      total: members.reduce((acc, m) => acc + (m.meetings || 0), 0),
      completed: 0,
      pending: members.reduce((acc, m) => acc + (m.meetings || 0), 0),
      subtitle: 'Recorded client sessions'
    },
    pendingFollowups: {
      total: members.reduce((acc, m) => acc + (m.tasksPending || 0), 0),
      overdue: 0,
      subtitle: 'Pending rep action items'
    },
    squadPerformanceIndex: {
      score: `${(members.reduce((acc, m) => acc + (m.performancePct || 0), 0) / members.length).toFixed(1)}%`,
      badge: 'Squad Average',
      subtitle: `${currentUser?.teamName || 'Squad'} Performance Pacing`,
      status: 'ON_TRACK'
    }
  } : null;

  const kpis = overview?.kpis || computedFromMembers || (isDemoMode() ? demoFallbackKpis : liveEmptyKpis);

  return (
    <div className="space-y-6 text-left">
      {/* Feedback Banner */}
      {feedbackMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{feedbackMsg}</span>
          </div>
          <button onClick={() => setFeedbackMsg(null)} className="text-slate-400 hover:text-white">&times;</button>
        </div>
      )}

      {/* Error Banner when refreshing */}
      {errorMsg && overview && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-slate-400 hover:text-white">&times;</button>
        </div>
      )}

      {/* Top Banner Matching Screenshot */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0C203B] to-brand-blue text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-white/10 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <Badge variant="gold" size="sm">Team Lead Operations</Badge>
            <span className="text-xs text-slate-300 font-medium">&bull; {overview?.teamName || currentUser?.teamName || 'Commercial Sales Squad'}</span>
            <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
              isLive
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isLive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              <span>{isLive ? 'Live Engine Connected' : 'Live Engine Connecting...'}</span>
            </div>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Daily Squad Operations — {overview?.teamLead?.name || currentUser?.name || 'Sarah Jenkins'}
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl leading-relaxed">
            Supervise team activities, balance lead workloads across reps, track daily calls and meetings, and escalate stuck opportunities to Sales Management.
          </p>
        </div>

        <div className="flex items-center gap-2.5 relative z-10 shrink-0 flex-wrap">
          <ExportButtons onDark onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchOverview}
            disabled={loading}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Link to="/app/team/performance">
            <Button variant="premium" size="sm" icon={<TrendingUp className="w-4 h-4" />}>
              Daily Performance Metrics
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards Matching User Screenshot Exact Values */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Team Daily Calls"
          value={`${kpis.dailyCalls.current} / ${kpis.dailyCalls.target}`}
          change={`${kpis.dailyCalls.percentage}% Complete`}
          changeType="positive"
          icon={<PhoneCall className="w-5 h-5 text-brand-blue" />}
          subtitle={kpis.dailyCalls.subtitle}
        />

        <KPICard
          title="Client Meetings Today"
          value={kpis.meetingsToday.total.toString()}
          change={`${kpis.meetingsToday.completed} Completed`}
          changeType="positive"
          icon={<Calendar className="w-5 h-5 text-purple-500" />}
          subtitle={kpis.meetingsToday.subtitle}
        />

        <KPICard
          title="Pending Follow-ups"
          value={kpis.pendingFollowups.total.toString()}
          change={`${kpis.pendingFollowups.overdue} Overdue`}
          changeType="negative"
          icon={<AlertCircle className="w-5 h-5 text-rose-500" />}
          subtitle={kpis.pendingFollowups.subtitle}
        />

        <PremiumKPICard
          title={kpis.squadPerformanceIndex.subtitle}
          value={kpis.squadPerformanceIndex.score}
          subtitle={`${overview?.teamName || currentUser?.teamName || 'Squad'} Target Pacing`}
          icon={<TrendingUp className="w-5 h-5 text-brand-gold" />}
          badgeText={kpis.squadPerformanceIndex.badge}
        />
      </div>

      {/* Squad Activity & Deal Trajectory */}
      <LiveTrajectoryChart
        data={analyticsData?.salesGrowth || []}
        period="30D"
        title="Squad Sales Velocity & Deal Trajectory"
        subtitle="Live tracking of closed deals, squad pipeline value, and converted opportunities"
        isLoading={isAnalyticsLoading}
      />

      {/* Squad Lead Conversion Funnel & Pipeline Stage Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LeadFunnelChart
          funnel={analyticsData?.leadFunnel || []}
          title="Squad Lead Conversion Funnel"
          subtitle="Pipeline progression across supervised sales reps"
        />
        <ThreeDPieChart
          data={(analyticsData?.pipelineStageDistribution || []).map((st) => ({
            label: st.stage,
            value: st.value,
            sublabel: `${st.count} deals`,
          }))}
          title="3D Squad Pipeline Distribution"
          subtitle="Distribution of opportunity capital across active deal stages"
          unit="$"
          centerLabel="Squad Pipeline"
        />
      </div>

      {/* Main Grid: Supervised Members + Escalate Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Supervised Team Members */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                  Direct Supervised Team Members
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Real-time call tracking, active pipeline volume, and capacity allocation
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsCreateTaskModalOpen(true)}
                icon={<Plus className="w-3.5 h-3.5 text-brand-blue" />}
              >
                New Task
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsRebalanceModalOpen(true)}
                icon={<Scale className="w-3.5 h-3.5 text-brand-blue" />}
              >
                Rebalance Squad Load
              </Button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-border-dark/60 text-xs">
              {(members || []).map((member, idx) => (
                <div key={idx} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900 dark:text-white">{member.name || 'Unknown Member'}</span>
                      <span className="text-slate-500">({member.role || 'Team Member'})</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        member.status === 'Active Now' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-brand-blue/10 text-brand-blue'
                      }`}>
                        {member.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-500">
                      <span>Calls: <strong className="text-slate-800 dark:text-slate-200">{member.callsToday}</strong></span>
                      <span>&bull;</span>
                      <span>Meetings: <strong className="text-slate-800 dark:text-slate-200">{member.meetings}</strong></span>
                      <span>&bull;</span>
                      <span>Tasks: <strong className="text-brand-blue">{member.tasksPending} pending</strong></span>
                      <span>&bull;</span>
                      <span>Active Leads: <strong className="text-slate-700 dark:text-slate-300">{member.activeLeadsCount}</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-emerald-500 font-heading">
                      {member.performancePct}% Daily Goal
                    </span>
                    <button
                      onClick={() => setIsRebalanceModalOpen(true)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-border-dark hover:bg-slate-50 dark:hover:bg-surface-dark-elevated font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      Balance Workload
                    </button>
                    <Link
                      to="/app/team/tasks"
                      className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-surface-dark-elevated hover:bg-brand-blue hover:text-white font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      View Tasks
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Hub Navigation Cards to All 15 Modules */}
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-3">
              {overview?.teamName || currentUser?.teamName || 'Squad'} Operations Modules
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <Link to="/app/team/tasks" className="p-3 rounded-xl border border-slate-200 dark:border-border-dark/60 hover:border-brand-blue hover:bg-brand-blue/5 transition-all flex flex-col gap-1">
                <span className="font-bold text-slate-900 dark:text-white">Work & Tasks</span>
                <span className="text-[11px] text-slate-500">Track rep deliverables</span>
              </Link>
              <Link to="/app/team/leads" className="p-3 rounded-xl border border-slate-200 dark:border-border-dark/60 hover:border-brand-blue hover:bg-brand-blue/5 transition-all flex flex-col gap-1">
                <span className="font-bold text-slate-900 dark:text-white">Leads & Opps</span>
                <span className="text-[11px] text-slate-500">Pipeline & reassignments</span>
              </Link>
              <Link to="/app/team/customers" className="p-3 rounded-xl border border-slate-200 dark:border-border-dark/60 hover:border-brand-blue hover:bg-brand-blue/5 transition-all flex flex-col gap-1">
                <span className="font-bold text-slate-900 dark:text-white">Customers & Follow-ups</span>
                <span className="text-[11px] text-slate-500">5 active touchpoints</span>
              </Link>
              <Link to="/app/team/tickets" className="p-3 rounded-xl border border-slate-200 dark:border-border-dark/60 hover:border-brand-blue hover:bg-brand-blue/5 transition-all flex flex-col gap-1">
                <span className="font-bold text-slate-900 dark:text-white">Tickets & Escalations</span>
                <span className="text-[11px] text-slate-500">Sales Manager sync</span>
              </Link>
              <Link to="/app/team/calendar" className="p-3 rounded-xl border border-slate-200 dark:border-border-dark/60 hover:border-brand-blue hover:bg-brand-blue/5 transition-all flex flex-col gap-1">
                <span className="font-bold text-slate-900 dark:text-white">Team Calendar</span>
                <span className="text-[11px] text-slate-500">7 client demos today</span>
              </Link>
              <Link to="/app/team/work-assignment" className="p-3 rounded-xl border border-slate-200 dark:border-border-dark/60 hover:border-brand-blue hover:bg-brand-blue/5 transition-all flex flex-col gap-1">
                <span className="font-bold text-slate-900 dark:text-white">Work Assignment</span>
                <span className="text-[11px] text-slate-500">Capacity & round-robin</span>
              </Link>
              <Link to="/app/team/approvals" className="p-3 rounded-xl border border-slate-200 dark:border-border-dark/60 hover:border-brand-blue hover:bg-brand-blue/5 transition-all flex flex-col gap-1">
                <span className="font-bold text-slate-900 dark:text-white">Approvals & Requests</span>
                <span className="text-[11px] text-slate-500">Discounts & PTO sign-offs</span>
              </Link>
              <Link to="/app/team/communication" className="p-3 rounded-xl border border-slate-200 dark:border-border-dark/60 hover:border-brand-blue hover:bg-brand-blue/5 transition-all flex flex-col gap-1">
                <span className="font-bold text-slate-900 dark:text-white">Communication Hub</span>
                <span className="text-[11px] text-slate-500">Squad chat & briefings</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Right: Escalate Panel + Pending Actions */}
        <div className="lg:col-span-4 space-y-5">
          {/* Escalate to Sales Manager Panel Matching User Screenshot */}
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 space-y-3.5 shadow-sm">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-500" />
                <span>Escalate to Sales Manager</span>
              </h4>
              <Badge variant="neutral" size="sm">
                To: David Kim
              </Badge>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              When workload delay and jam, deal resistance, or high-tier enterprise discount requirements exceed team limits, route direct escalation to Sales Manager David Kim.
            </p>

            <button
              onClick={() => setIsEscalateModalOpen(true)}
              className="w-full py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-brand-blue border border-blue-200 dark:bg-brand-navy dark:hover:bg-[#071322] dark:text-white dark:border-transparent text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-sm dark:shadow-md active:scale-[0.99]"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Review Deals For Escalation</span>
            </button>
          </div>

          {/* AI Workload Pacing Recommendation */}
          <div className="rounded-2xl border border-purple-500/20 bg-purple-500/5 dark:bg-purple-950/20 p-5 space-y-3">
            <div className="flex items-center gap-2 text-purple-400 font-bold text-xs">
              <Sparkles className="w-4 h-4" />
              <span>AI Squad Optimization</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {overview?.members?.[0]?.name || currentUser?.name || 'Primary Representative'} is handling scheduled enterprise demos today. {overview?.members?.[1]?.name || 'Outreach Specialist'} completed scheduled outbound calls. We recommend auto-routing inbound leads to sustain pipeline velocity.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExecuteRebalance}
              loading={rebalancing}
              className="w-full text-xs text-purple-400 border-purple-500/30 hover:bg-purple-500/10"
            >
              Auto-Balance Workload Now
            </Button>
          </div>

          {/* Recent Squad Actions Feed */}
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 space-y-3 shadow-sm">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Live Activity Stream</span>
            </h4>
            <div className="space-y-2.5 text-xs">
              {overview?.recentActivities?.slice(0, 3).map((act, i) => (
                <div key={i} className="p-2.5 rounded-lg bg-slate-50 dark:bg-surface-dark-elevated border border-slate-100 dark:border-border-dark/60">
                  <div className="font-semibold text-slate-800 dark:text-slate-200">{act.details}</div>
                  <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
                    <span>{act.actorName}</span>
                    <span>Just now</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Escalation Modal */}
      {isEscalateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-500" />
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Escalate to Sales Manager</h3>
              </div>
              <button
                onClick={() => setIsEscalateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white text-lg font-bold"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleEscalationSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Target Sales Manager</label>
                <input
                  type="text"
                  readOnly
                  value="David Kim (sales.mgr@acme.com) • Enterprise Sales"
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-surface-dark-elevated text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-border-dark cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Escalation Reason / Type</label>
                <select
                  value={escalationData.type}
                  onChange={(e) => setEscalationData({ ...escalationData, type: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-surface-dark-elevated text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-border-dark"
                >
                  <option value="Deal Resistance">Deal Resistance & Executive Pushback</option>
                  <option value="High-Tier Discount">High-Tier Enterprise Discount Approval (&gt;15%)</option>
                  <option value="Workload Bottleneck">Rep Workload Delay and Jam / Over-capacity</option>
                  <option value="Executive Access Required">C-Suite Sponsorship Required</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Deal / Account</label>
                <select
                  value={escalationData.dealTitle}
                  onChange={(e) => setEscalationData({ ...escalationData, dealTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-surface-dark-elevated text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-border-dark"
                >
                  <option value="Apex Cloud Systems ($86,000)">Apex Cloud Systems ($86,000) - RAG License</option>
                  <option value="FinTech Velocity Inc. ($148,000)">FinTech Velocity Inc. ($148,000) - CRM Migration</option>
                  <option value="BioHealth Labs ($52,000)">BioHealth Labs ($52,000) - Security Suite</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Escalation Subject</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Cloud Systems - 15% discount request requiring manager sign-off"
                  value={escalationData.title}
                  onChange={(e) => setEscalationData({ ...escalationData, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-surface-dark-elevated text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-border-dark"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Operational Context & Details</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe the delay and jam, client requirement, and required manager action..."
                  value={escalationData.description}
                  onChange={(e) => setEscalationData({ ...escalationData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-surface-dark-elevated text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-border-dark"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEscalateModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={submittingEscalation}
                  icon={<Send className="w-3.5 h-3.5" />}
                >
                  Route to Sales Manager
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Workload Rebalance Modal */}
      {isRebalanceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-brand-blue" />
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Squad Workload Rebalance</h3>
              </div>
              <button
                onClick={() => setIsRebalanceModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white text-lg font-bold"
              >
                &times;
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Redistribute open inbound inquiries and pending outreach touches across {overview?.teamName || currentUser?.teamName || 'squad'} members based on current capacity:
            </p>

            <div className="space-y-2 text-xs">
              {(overview?.members && overview.members.length > 0 ? overview.members : [
                { id: '1', name: currentUser?.name || 'Assigned Rep', role: currentUser?.role || 'Sales Executive', callsToday: 22, meetings: 4, tasksPending: 2, performancePct: 82 },
                { id: '2', name: 'Territory Specialist', role: 'BDE Outreach', callsToday: 25, meetings: 3, tasksPending: 1, performancePct: 75 },
              ]).map((m: any) => (
                <div key={m.id || m.name} className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{m.name} ({m.role})</div>
                    <div className="text-[11px] text-slate-500">{m.callsToday || 0} calls &bull; {m.meetings || 0} demos &bull; {m.tasksPending || 0} tasks pending</div>
                  </div>
                  <Badge variant={(m.performancePct || 80) > 80 ? 'warning' : 'success'} size="sm">{(m.performancePct || 80)}% Capacity</Badge>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsRebalanceModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleExecuteRebalance}
                loading={rebalancing}
                icon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Execute Rebalance
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE SQUAD TASK MODAL */}
      {isCreateTaskModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-brand-blue" /> Create Squad Task
              </h3>
              <button
                onClick={() => setIsCreateTaskModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white text-lg font-bold"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateTaskSubmit} className="space-y-3">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Prepare Enterprise RAG Demo Deck"
                  value={newTaskData.title}
                  onChange={(e) => setNewTaskData({ ...newTaskData, title: e.target.value })}
                  className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Task Description</label>
                <textarea
                  rows={2}
                  placeholder="Details for the assigned squad rep..."
                  value={newTaskData.description}
                  onChange={(e) => setNewTaskData({ ...newTaskData, description: e.target.value })}
                  className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Assign To Rep</label>
                  <select
                    value={newTaskData.assignedTo}
                    onChange={(e) => setNewTaskData({ ...newTaskData, assignedTo: e.target.value })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
                  >
                    <option value="">Select squad member...</option>
                    {(overview?.members || []).map((m) => (
                      <option key={m.id || m.name} value={m.name}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                    {currentUser?.name && (
                      <option value={currentUser.name}>{currentUser.name} (You)</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Priority</label>
                  <select
                    value={newTaskData.priority}
                    onChange={(e) => setNewTaskData({ ...newTaskData, priority: e.target.value as any })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Category</label>
                  <select
                    value={newTaskData.category}
                    onChange={(e) => setNewTaskData({ ...newTaskData, category: e.target.value as any })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
                  >
                    <option value="Follow-up">Follow-up</option>
                    <option value="Demo Preparation">Demo Preparation</option>
                    <option value="Quotation Review">Quotation Review</option>
                    <option value="Outreach Sprint">Outreach Sprint</option>
                    <option value="Contract Followup">Contract Followup</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Due Date</label>
                  <input
                    type="date"
                    required
                    value={newTaskData.dueDate}
                    onChange={(e) => setNewTaskData({ ...newTaskData, dueDate: e.target.value })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => setIsCreateTaskModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  type="submit"
                  loading={submittingTask}
                >
                  Save &amp; Assign Task
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
