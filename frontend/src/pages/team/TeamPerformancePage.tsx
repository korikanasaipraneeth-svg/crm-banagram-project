import React, { useState, useEffect } from 'react';
import { teamApi } from '../../services/teamApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import {
  TrendingUp,
  Target,
  Award,
  PhoneCall,
  Calendar,
  DollarSign,
  UserCheck,
  RefreshCw,
  BarChart2,
  ChevronRight
} from 'lucide-react';
import { RepPerformanceDrawer } from '../../components/crm/RepPerformanceDrawer';
import { useAuth } from '../../context/AuthContext';

export const TeamPerformancePage: React.FC = () => {
  const { currentUser } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [liveSynced, setLiveSynced] = useState(false);
  const [selectedRep, setSelectedRep] = useState<any | null>(null);
  const [isRepDrawerOpen, setIsRepDrawerOpen] = useState(false);

  const fetchPerf = async () => {
    try {
      setLoading(true);
      const res = await teamApi.getPerformanceAndTargets();
      setData(res);
    } catch (err) {
      console.error('Error fetching performance:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPerf();
    const unsubscribe = teamApi.subscribeToTeamEvents((event) => {
      setLiveSynced(true);
      if (['task:completed', 'workload:rebalanced'].includes(event)) {
        fetchPerf();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchPerf();
    setTimeout(() => setIsRefreshing(false), 500);
  };
  
  const handleViewRep = (rep: any) => {
    setSelectedRep(rep);
    setIsRepDrawerOpen(true);
  };

  const handleExportExcel = () => {
    if (!data) return;
    const headers = ['Rep Name', 'Role', 'Calls Today', 'Calls Target', 'Demos Today', 'Pipeline Contribution', 'Win Rate (%)', 'Daily Goal Pacing (%)', 'Status'];
    const rows = (data.repBreakdown || []).map((r: any) => [r.name || 'Unknown', r.role || 'N/A', r.callsToday || 0, r.callsTarget || 0, r.meetings || 0, r.pipelineContribution || 0, r.winRatePct || 0, r.performancePct || 0, r.status || 'Offline']);
    exportToExcel('Squad_Performance_Report.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    if (!data) return;
    const headers = ['Rep Name', 'Role', 'Calls', 'Demos', 'Pipeline', 'Goal Pacing'];
    const rows = (data.repBreakdown || []).map((r: any) => [r.name || 'Unknown', r.role || 'N/A', `${r.callsToday || 0}/${r.callsTarget || 0}`, r.meetings || 0, `$${(r.pipelineContribution || 0).toLocaleString()}`, `${r.performancePct || 0}%`]);
    exportToPdf('Squad Quota Pacing & Performance Report', 'Individual Rep Activity & Conversion Target Attainment', headers, rows, 'Squad_Performance.pdf');
  };

  if (loading && !data) {
    return (
      <div className="flex justify-center p-20">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-slate-200 border-t-brand-blue rounded-full animate-spin" />
          <span className="text-slate-500 font-medium">Loading performance data...</span>
        </div>
      </div>
    );
  }

  const pacing = data?.squadPacing || {
    dailyCalls: { current: 0, target: 0, percentage: 0 },
    weeklyDemos: { current: 0, target: 0, percentage: 0 },
    monthlyRevenue: { current: 0, target: 0, percentage: 0 },
    squadIndex: 0,
  };

  const reps = data?.repBreakdown || [];

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm" className="bg-gradient-to-r from-purple-200 to-pink-300 text-purple-900 border-none shadow-sm">Velocity Intelligence</Badge>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{currentUser?.teamName || 'Commercial Sales Squad'}</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Performance & Quota Targets
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Monitor real-time pacing, individual rep KPIs, and team quota attainment with advanced analytics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-brand-blue dark:text-blue-300 text-sm font-bold shadow-sm border border-blue-200 dark:border-blue-800">
            <Award className="w-4 h-4 text-brand-gold shrink-0" />
            <span>Squad Index: {pacing.squadIndex || 0}%</span>
          </div>
          <Button variant="outline" size="sm" onClick={handleRefresh} icon={<RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />}>
            Refresh
          </Button>
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
        </div>
      </div>

      {/* Quota Progress Pacing */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-6 rounded-2xl bg-gradient-to-b from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark-elevated border border-slate-200 dark:border-border-dark shadow-md hover:shadow-lg transition-all space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <PhoneCall className="w-4 h-4 text-brand-blue" />
              </div>
              <span className="text-sm font-bold text-slate-700 dark:text-slate-200">Daily Calls Quota</span>
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-black font-heading text-slate-900 dark:text-white">
                {pacing.dailyCalls?.current || 0}
              </span>
              <span className="text-lg font-bold text-slate-400">/ {pacing.dailyCalls?.target || 0}</span>
            </div>
            <span className="text-sm font-black text-brand-blue bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded-lg">{pacing.dailyCalls?.percentage || 0}%</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 overflow-hidden shadow-inner">
            <div className="bg-gradient-to-r from-blue-400 to-brand-blue h-full rounded-full transition-all duration-1000 ease-out" style={{ width: `${pacing.dailyCalls?.percentage || 0}%` }} />
          </div>
          <p className="text-xs font-medium text-slate-500 bg-white dark:bg-surface-dark p-2 rounded-lg border border-slate-100 dark:border-border-dark inline-block">
            {Math.max(0, (pacing.dailyCalls?.target || 0) - (pacing.dailyCalls?.current || 0))} calls remaining for squad goal
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-gradient-to-b from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark-elevated border border-slate-200 dark:border-border-dark shadow-md hover:shadow-lg transition-all space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                <Calendar className="w-4 h-4 text-purple-500" />
              </div>
              <span className="text-sm font-bold text-slate-700 dark:text-slate-200">Weekly Product Demos</span>
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-black font-heading text-slate-900 dark:text-white">
                {pacing.weeklyDemos?.current || 0}
              </span>
              <span className="text-lg font-bold text-slate-400">/ {pacing.weeklyDemos?.target || 0}</span>
            </div>
            <span className="text-sm font-black text-purple-600 bg-purple-50 dark:bg-purple-900/20 px-2 py-1 rounded-lg">{pacing.weeklyDemos?.percentage || 0}%</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 overflow-hidden shadow-inner">
            <div className="bg-gradient-to-r from-purple-400 to-purple-600 h-full rounded-full transition-all duration-1000 ease-out" style={{ width: `${pacing.weeklyDemos?.percentage || 0}%` }} />
          </div>
          <p className="text-xs font-medium text-slate-500 bg-white dark:bg-surface-dark p-2 rounded-lg border border-slate-100 dark:border-border-dark inline-block">
            {Math.max(0, (pacing.weeklyDemos?.target || 0) - (pacing.weeklyDemos?.current || 0))} completed demos needed by Friday
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-gradient-to-b from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark-elevated border border-slate-200 dark:border-border-dark shadow-md hover:shadow-lg transition-all space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <DollarSign className="w-4 h-4 text-brand-gold" />
              </div>
              <span className="text-sm font-bold text-slate-700 dark:text-slate-200">Monthly Revenue</span>
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-black font-heading text-slate-900 dark:text-white">
                ${((pacing.monthlyRevenue?.current || 0) / 1000).toFixed(0)}k
              </span>
              <span className="text-lg font-bold text-slate-400">/ ${((pacing.monthlyRevenue?.target || 0) / 1000).toFixed(0)}k</span>
            </div>
            <span className="text-sm font-black text-brand-gold bg-amber-50 dark:bg-amber-900/20 px-2 py-1 rounded-lg">{pacing.monthlyRevenue?.percentage || 0}%</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 overflow-hidden shadow-inner">
            <div className="bg-gradient-to-r from-amber-400 to-brand-gold h-full rounded-full transition-all duration-1000 ease-out" style={{ width: `${pacing.monthlyRevenue?.percentage || 0}%` }} />
          </div>
          <p className="text-xs font-medium text-slate-500 bg-white dark:bg-surface-dark p-2 rounded-lg border border-slate-100 dark:border-border-dark inline-block">
            Tracking ahead of standard run-rate
          </p>
        </div>
      </div>

      {/* Rep Breakdown Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark overflow-hidden shadow-lg">
        <div className="p-5 border-b border-slate-100 dark:border-border-dark flex items-center justify-between bg-slate-50/50 dark:bg-surface-dark-elevated/20">
          <div className="flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-brand-blue" />
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Squad Individual Pacing Breakdown</h3>
          </div>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider bg-slate-200/50 dark:bg-slate-800 px-3 py-1 rounded-full">Live Rep Analytics</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-surface-dark-elevated text-slate-600 dark:text-slate-300 uppercase font-black text-[10px] tracking-widest border-b border-slate-200 dark:border-border-dark">
              <tr>
                <th className="px-6 py-4">Rep Name / Role</th>
                <th className="px-6 py-4">Calls Today</th>
                <th className="px-6 py-4">Demos Today</th>
                <th className="px-6 py-4">Pipeline Managed</th>
                <th className="px-6 py-4">Win Rate</th>
                <th className="px-6 py-4">Daily Goal</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark">
              {reps.map((rep: any, idx: number) => (
                <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-surface-dark-elevated/60 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-brand-blue/10 flex items-center justify-center text-brand-blue font-bold text-lg">
                        {(rep.name || 'U')[0].toUpperCase()}
                      </div>
                      <div>
                        <div className="font-extrabold text-slate-900 dark:text-white text-base">{rep.name || 'Unknown'}</div>
                        <div className="text-xs font-medium text-slate-500 mt-0.5">{rep.role || 'N/A'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-baseline gap-1">
                      <span className="font-black text-slate-800 dark:text-slate-200 text-lg">{rep.callsToday || 0}</span>
                      <span className="text-xs font-bold text-slate-400">/ {rep.callsTarget || 0}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-black text-slate-800 dark:text-slate-200 text-lg bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-lg">
                      {rep.meetings || 0}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-black text-slate-900 dark:text-white text-base">
                    ${(rep.pipelineContribution || 0).toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                     <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-1 rounded-md">
                       <TrendingUp className="w-3.5 h-3.5" />
                       {rep.winRatePct || 0}%
                     </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-brand-blue text-lg">
                        {rep.performancePct || 0}%
                      </span>
                      <div className="w-12 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                         <div className="h-full bg-brand-blue" style={{ width: `${Math.min(100, rep.performancePct || 0)}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider ${
                      rep.status === 'Active Now' ? 'bg-emerald-500 text-white shadow-sm' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}>
                      {rep.status || 'Offline'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleViewRep(rep)}
                      className="p-2 rounded-lg text-slate-400 hover:text-brand-blue hover:bg-brand-blue/10 transition-colors"
                      title="View Rep Details"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
              {reps.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-slate-500 font-medium">
                    No rep performance data available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rep Performance Intelligence Drawer */}
      <RepPerformanceDrawer
        isOpen={isRepDrawerOpen}
        onClose={() => {
          setIsRepDrawerOpen(false);
          setSelectedRep(null);
        }}
        rep={selectedRep}
      />
    </div>
  );
};
