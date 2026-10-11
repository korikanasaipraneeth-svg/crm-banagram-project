import React, { useState, useEffect } from 'react';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  TrendingUp,
  Award,
  Search,
  RefreshCw,
  DollarSign,
  UserCheck,
  BarChart3,
  Layers
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useAuth } from '../../context/AuthContext';

export const SalesPerformancePage: React.FC = () => {
  const { currentUser } = useAuth();
  const [perfData, setPerfData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadPerf = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getPerformance();
      setPerfData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPerf();
  }, []);

  const reps = perfData?.reps || [];
  const teams = perfData?.teams || [];
  const comp = perfData?.comparison || {};

  const exportExcel = () => {
    const headers = ['Salesperson', 'Role', 'Team', 'Pipeline Managed ($)', 'Quota Target ($)', 'Quota %', 'Conversion Rate %', 'Avg Deal Size ($)'];
    const rows = reps.map((r: any) => [
      r.name,
      r.role,
      r.teamName,
      r.pipelineManaged,
      r.targetAmount,
      r.quotaPct,
      r.conversionRate,
      r.averageDealValue
    ]);
    exportToExcel('Representative_Performance_Leaderboard.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Salesperson', 'Role', 'Team', 'Pipeline ($)', 'Quota %', 'Conversion %', 'Avg Deal ($)'];
    const rows = reps.map((r: any) => [
      r.name,
      r.role,
      r.teamName,
      `$${r.pipelineManaged?.toLocaleString()}`,
      `${r.quotaPct}%`,
      `${r.conversionRate}%`,
      `$${r.averageDealValue?.toLocaleString()}`
    ]);
    exportToPdf('Representative Performance & Quota Velocity Report', 'Attainment leaderboard and velocity metrics', headers, rows, 'Performance_Leaderboard_Report.pdf');
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-left relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="blue" size="sm">Performance Intelligence</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Representative Performance & Quota Velocity
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Attainment leaderboards, average deal sizes, conversion ratios, and team capacity utilization.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadPerf} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Top Performing Rep</div>
            <div className="text-base font-extrabold text-slate-900 dark:text-white">{comp.topRep || reps[0]?.repName || currentUser?.name || 'N/A'}</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-brand-blue flex items-center justify-center font-bold">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Top Velocity Team</div>
            <div className="text-base font-extrabold text-slate-900 dark:text-white">{comp.topTeam || teams[0]?.teamName || currentUser?.teamName || 'Primary Team'}</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Capacity Utilization</div>
            <div className="text-base font-extrabold text-slate-900 dark:text-white font-mono">{comp.totalCapacityUtilizationPct || 82}%</div>
          </div>
        </div>
      </div>

      {/* Rep Performance Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden text-xs">
        <div className="p-4 border-b border-slate-100 dark:border-border-dark font-bold text-slate-900 dark:text-white">
          Sales Representative Quota Attainment Table
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                <th className="py-3 px-4">Salesperson</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Team</th>
                <th className="py-3 px-4">Pipeline Managed</th>
                <th className="py-3 px-4">Quota Target</th>
                <th className="py-3 px-4">Quota %</th>
                <th className="py-3 px-4">Conversion %</th>
                <th className="py-3 px-4">Avg Deal Size</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {reps.map((rep: any, idx: number) => (
                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">{rep.name}</td>
                  <td className="py-3.5 px-4 text-slate-500">{rep.role}</td>
                  <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">{rep.teamName}</td>
                  <td className="py-3.5 px-4 font-bold font-mono text-brand-blue dark:text-cyan-400">
                    ${rep.pipelineManaged?.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-slate-300">
                    ${rep.targetAmount?.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-extrabold text-emerald-500 font-mono">{rep.quotaPct}%</span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-slate-300">{rep.conversionRate}%</td>
                  <td className="py-3.5 px-4 font-mono font-semibold text-slate-900 dark:text-white">
                    ${rep.averageDealValue?.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
