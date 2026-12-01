import React, { useState, useEffect } from 'react';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  BarChart3,
  Download,
  RefreshCw,
  Calendar,
  TrendingUp,
  DollarSign,
  PieChart
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { PivotReportingPanel } from '../../components/analytics/PivotReportingPanel';

export const SalesReportsPage: React.FC = () => {
  const [period, setPeriod] = useState('30d');
  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'pivot' | 'summary'>('pivot');

  const loadReports = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getReports(period);
      setReportData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [period]);

  const summary = reportData?.summary || {};
  const timeSeries = reportData?.timeSeries || [];

  const exportExcel = () => {
    const headers = ['Period Date', 'Cumulative Pipeline ($)', 'Revenue Closed ($)'];
    const rows = timeSeries.map((row: any) => [
      row.date,
      row.pipeline,
      row.revenue
    ]);
    exportToExcel(`Sales_Analytics_${period}.xlsx`, headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Period Date', 'Cumulative Pipeline ($)', 'Revenue Closed ($)'];
    const rows = timeSeries.map((row: any) => [
      row.date,
      `$${row.pipeline?.toLocaleString()}`,
      `$${row.revenue?.toLocaleString()}`
    ]);
    exportToPdf(`Commercial Analytics & Sales Reports (${period})`, `Executive sales performance & velocity summary`, headers, rows, `Sales_Analytics_${period}.pdf`);
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-left relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="blue" size="sm">Executive Reporting</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Commercial Analytics & Sales Reports
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pipeline generation velocity, closed contract summaries, conversion funnels, and exportable audit reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-border-dark bg-slate-100 dark:bg-surface-dark-subtle p-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('pivot')}
              className={`px-3 py-1.5 rounded-lg font-semibold ${activeTab === 'pivot' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              Pivot &amp; Saved Reports
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('summary')}
              className={`px-3 py-1.5 rounded-lg font-semibold ${activeTab === 'summary' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              Executive Summary
            </button>
          </div>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="text-xs px-3 py-2 rounded-xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="YTD">Year to Date (YTD)</option>
          </select>
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadReports} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
        </div>
      </div>

      {activeTab === 'pivot' ? (
        <PivotReportingPanel />
      ) : (
        <>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Revenue Closed</div>
          <div className="text-xl font-extrabold font-heading text-slate-900 dark:text-white font-mono mt-1">
            ${summary.totalRevenueClosed?.toLocaleString()}
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Pipeline Generated</div>
          <div className="text-xl font-extrabold font-heading text-brand-blue dark:text-cyan-400 font-mono mt-1">
            ${summary.totalPipelineGenerated?.toLocaleString()}
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Deal Win Rate</div>
          <div className="text-xl font-extrabold font-heading text-emerald-500 font-mono mt-1">
            {summary.winRatePct}%
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Avg Sales Cycle</div>
          <div className="text-xl font-extrabold font-heading text-purple-500 font-mono mt-1">
            {summary.avgSalesCycleDays} Days
          </div>
        </div>
      </div>

      {/* Time Series Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 space-y-4 text-xs shadow-sm">
        <h3 className="font-bold text-slate-900 dark:text-white text-sm">Weekly Velocity Time-Series Trend</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark text-[11px] font-bold uppercase text-slate-400">
                <th className="pb-3">Period Date</th>
                <th className="pb-3">Cumulative Pipeline</th>
                <th className="pb-3">Revenue Closed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {timeSeries.map((row: any, idx: number) => (
                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors">
                  <td className="py-3 font-mono text-slate-700 dark:text-slate-300">{row.date}</td>
                  <td className="py-3 font-bold font-mono text-brand-blue dark:text-cyan-400">${row.pipeline?.toLocaleString()}</td>
                  <td className="py-3 font-bold font-mono text-emerald-600 dark:text-emerald-400">${row.revenue?.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
