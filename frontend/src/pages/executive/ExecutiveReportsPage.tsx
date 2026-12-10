import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { executiveApi, ExecReport } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { BarChart3, TrendingUp, DollarSign, Target, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const ExecutiveReportsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [report, setReport] = useState<ExecReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [liveSynced, setLiveSynced] = useState(false);

  const loadReport = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getReports();
      setReport(data);
    } catch (err) {
      console.error('Failed to load reports', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      loadReport();
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    if (!report || !report.stageDistribution) return;
    const headers = ['Stage Name', 'Deal Count', 'Capital Value ($)'];
    const rows = report.stageDistribution.map(s => [s.stage || 'Unknown', s.count || 0, s.value || 0]);
    exportToExcel('Executive_Sales_Reports.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    if (!report || !report.stageDistribution || !report.summary) return;
    const headers = ['Stage', 'Deal Count', 'Capital Value'];
    const rows = report.stageDistribution.map(s => [s.stage || 'Unknown', s.count || 0, `$${(s.value || 0).toLocaleString()}`]);
    exportToPdf('Executive Sales & Quota Attainment Report', `Monthly Target: $${(report.summary.target || 0).toLocaleString()} | Achieved: $${(report.summary.achieved || 0).toLocaleString()} (${report.summary.achievementPct || 0}%)`, headers, rows, 'Executive_Reports.pdf');
  };

  const [timeRange, setTimeRange] = useState('month');
  const [generating, setGenerating] = useState(false);
  const [generationNotice, setGenerationNotice] = useState<string | null>(null);

  const handleGenerateReport = async () => {
    try {
      setGenerating(true);
      const updated = await executiveApi.generateReport({ timeRange });
      setReport(updated);
      setGenerationNotice(`Sales report for (${timeRange}) generated successfully.`);
      setTimeout(() => setGenerationNotice(null), 4000);
    } catch (err: any) {
      appToast.error(`Report generation failed: ${err.message}`);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Performance Reports</Badge>
            <span className="text-xs text-slate-300">&bull; {currentUser?.name || 'Executive'} Analytics</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Sales Reports & Attainment Analytics
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Detailed breakdown of quota pacing, conversion velocity by inbound source, and pipeline distribution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={timeRange}
            onChange={e => {
              setTimeRange(e.target.value);
            }}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-blue-400/30 bg-white dark:bg-surface-dark-elevated text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-blue"
          >
            <option value="month">This Month</option>
            <option value="quarter">This Quarter</option>
            <option value="year">Year to Date</option>
          </select>
          <Button variant="primary" size="sm" onClick={handleGenerateReport} disabled={generating}>
            {generating ? 'Generating...' : 'Generate Report'}
          </Button>
          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="neutral"
            size="sm"
            onClick={loadReport}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {generationNotice && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center justify-between animate-fadeIn">
          <span>{generationNotice}</span>
          <button onClick={() => setGenerationNotice(null)} className="font-bold">✕</button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark space-y-1 shadow-sm">
          <span className="text-[10px] uppercase font-bold text-slate-400">Target ARR</span>
          <div className="text-xl font-bold font-heading text-slate-900 dark:text-white">
            ${(report?.summary?.target ?? 0).toLocaleString()}
          </div>
          <span className="text-[10px] text-slate-400">Monthly Quota</span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark space-y-1 shadow-sm">
          <span className="text-[10px] uppercase font-bold text-slate-400">Closed ARR</span>
          <div className="text-xl font-bold font-heading text-emerald-600 dark:text-emerald-400">
            ${(report?.summary?.achieved ?? 0).toLocaleString()}
          </div>
          <span className="text-[10px] text-emerald-600 font-bold">{report?.summary?.achievementPct || 0}% Attainment</span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark space-y-1 shadow-sm">
          <span className="text-[10px] uppercase font-bold text-slate-400">Win Rate</span>
          <div className="text-xl font-bold font-heading text-brand-blue">
            {report?.summary?.conversionRate ?? '0%'}
          </div>
          <span className="text-[10px] text-slate-400">{report?.summary?.dealsWon || 0} Won / {report?.summary?.dealsLost || 0} Lost</span>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark space-y-1 shadow-sm">
          <span className="text-[10px] uppercase font-bold text-slate-400">Activity Velocity</span>
          <div className="text-xl font-bold font-heading text-purple-600">
            {report?.summary?.callsLogged ?? 0} Calls
          </div>
          <span className="text-[10px] text-slate-400">{report?.summary?.demosExecuted || 0} Product Demos</span>
        </div>
      </div>

      {/* Stage Distribution and Source Conversion */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm space-y-4 text-xs">
          <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-border-dark">
            Pipeline Stage Distribution
          </h3>

          <div className="space-y-3">
            {(report?.stageDistribution || []).map((stg, i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-800 dark:text-white">{stg.stage || 'Unknown'} ({stg.count || 0} deals)</span>
                  <span className="text-slate-900 dark:text-white font-heading">${(stg.value || 0).toLocaleString()}</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-border-dark h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-brand-blue h-full rounded-full"
                    style={{ width: `${Math.min(((stg.value || 0) / 150000) * 100, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm space-y-4 text-xs">
          <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-border-dark">
            Lead Source Conversion Velocity
          </h3>

          <div className="space-y-3">
            {(report?.leadConversionVelocity || []).map((src, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{src.source || 'Unknown Source'}</div>
                  <div className="text-[11px] text-slate-500">{src.leads || 0} Leads &bull; {src.converted || 0} Converted</div>
                </div>
                <Badge variant="success" size="sm">
                  {src.rate || '0%'} Conv Rate
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
export default ExecutiveReportsPage;
