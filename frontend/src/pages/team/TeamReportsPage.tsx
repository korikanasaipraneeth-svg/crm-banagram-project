import React, { useState, useEffect } from 'react';
import { teamApi } from '../../services/teamApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import {
  PieChart,
  Download,
  Calendar,
  Filter,
  BarChart3,
  TrendingUp,
  FileSpreadsheet,
  Activity,
  Zap,
  Layers,
  RefreshCw,
  Target
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const TeamReportsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [reports, setReports] = useState<any>(null);
  const [timeRange, setTimeRange] = useState('today');
  const [loading, setLoading] = useState(true);
  const [liveSynced, setLiveSynced] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await teamApi.getReports(timeRange);
      setReports(res);
    } catch (err) {
      console.error('Error fetching reports:', err);
      setError('Failed to load reports. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
    const unsubscribe = teamApi.subscribeToTeamEvents(() => {
      setLiveSynced(true);
      fetchReports();
    });
    return () => unsubscribe();
  }, [timeRange]);

  const handleExportExcel = () => {
    if (!reports) return;
    const headers = ['Stage', 'Record Count', 'Conversion Rate (%)'];
    const rows = (reports.funnel || []).map((f: any) => [f.stage, f.count, f.conversionPct]);
    exportToExcel(`Squad_Analytics_${timeRange}.xlsx`, headers, rows);
  };

  const handleExportPdf = () => {
    if (!reports) return;
    const headers = ['Stage', 'Record Count', 'Conversion Rate (%)'];
    const rows = (reports.funnel || []).map((f: any) => [f.stage, f.count, `${f.conversionPct}%`]);
    exportToPdf('Squad Velocity & Funnel Analytics Report', `Time Horizon: ${timeRange}`, headers, rows, `Squad_Analytics_${timeRange}.pdf`);
  };

  const handleExportCSV = () => {
    if (!reports) return;
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Stage,Count,ConversionRate\n"
      + reports.funnel.map((f: any) => `${f.stage},${f.count},${f.conversionPct}%`).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `alpha_velocity_report_${timeRange}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const [aiReport, setAiReport] = useState<any>(null);

  const handleGenerateCustom = async () => {
    try {
      setGenerating(true);
      const res = await teamApi.queryTeamAI(
        `Generate comprehensive squad velocity, conversion rates, and outreach recommendations for horizon: ${timeRange}`,
        {
          funnel: reports?.funnel,
          hourlyCalls: reports?.hourlyCallActivity,
          sourceWinRates: reports?.leadSourceEffectiveness,
        }
      );
      setAiReport(res);
      if (reports?.funnel) {
        exportToPdf(
          'Squad AI Executive Intelligence Report',
          `Generated: ${new Date().toLocaleDateString()} | Horizon: ${timeRange}`,
          ['Stage', 'Count', 'Conversion %'],
          reports.funnel.map((f: any) => [f.stage, String(f.count), `${f.conversionPct}%`]),
          `squad_ai_report_${timeRange}.pdf`
        );
      }
    } catch (err: any) {
      console.error('Failed to generate AI report:', err);
    } finally {
      setGenerating(false);
    }
  };

  if (error) {
    return (
      <div className="p-8 text-center bg-white dark:bg-surface-dark rounded-2xl border border-red-200 dark:border-red-900/30">
        <p className="text-red-500 mb-4">{error}</p>
        <Button onClick={fetchReports} variant="primary">Retry</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Analytical Intelligence</Badge>
            <span className="text-xs text-slate-500 dark:text-slate-400">{currentUser?.teamName || 'Commercial Sales Squad'}</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.2)]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-3xl font-bold font-heading text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-300">
            Reports & Velocity Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Conversion funnel analysis, outbound call heatmaps, and lead source efficiency.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-border-dark bg-white/50 backdrop-blur-sm dark:bg-surface-dark-elevated text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm"
          >
            <option value="today">Today's Pacing</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="quarter">This Quarter</option>
          </select>
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="primary"
            size="sm"
            onClick={handleGenerateCustom}
            icon={generating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
          >
            {generating ? 'Generating...' : 'Generate AI Report'}
          </Button>
        </div>
      </div>

      {loading && !reports ? (
        <div className="flex justify-center p-12">
          <div className="w-8 h-8 border-2 border-brand-blue border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* AI Executive Intelligence Result */}
          {aiReport && (
            <div className="p-6 rounded-2xl bg-gradient-to-r from-blue-900/40 via-indigo-900/30 to-purple-900/40 border border-blue-500/30 shadow-lg space-y-3 animate-in fade-in duration-300">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-400" />
                  <h3 className="font-bold text-base text-white">AI Executive Velocity Synthesis</h3>
                  <Badge variant="gold" size="sm">Confidence: {Math.round((aiReport.confidence || 0.94) * 100)}%</Badge>
                </div>
                <button onClick={() => setAiReport(null)} className="text-slate-400 hover:text-white text-xs">
                  Dismiss
                </button>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed font-sans">{aiReport.response}</p>
              {aiReport.recommendedAction && (
                <div className="p-3 rounded-xl bg-white/10 border border-white/10 text-xs text-cyan-200 font-medium">
                  <strong>Recommended Action:</strong> {aiReport.recommendedAction}
                </div>
              )}
            </div>
          )}

          {/* Conversion Funnel */}
          <div className="p-6 rounded-2xl bg-gradient-to-br from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark-elevated border border-slate-200 dark:border-border-dark shadow-lg shadow-slate-200/20 dark:shadow-none space-y-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-32 bg-brand-blue/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-brand-blue" />
              {currentUser?.teamName || 'Squad'} Pipeline Conversion Funnel
            </h3>

            <div className="space-y-4 relative z-10">
              {reports?.funnel?.map((item: any, idx: number) => (
                <div key={idx} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{item.stage}</span>
                    <span className="font-bold text-slate-900 dark:text-white">{item.count} Records <span className="text-brand-blue ml-1">({item.conversionPct}%)</span></span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 overflow-hidden shadow-inner">
                    <div
                      className="bg-gradient-to-r from-brand-blue via-cyan-400 to-teal-400 h-full rounded-full transition-all duration-1000 ease-out"
                      style={{ width: `${Math.max(item.conversionPct, 15)}%` }}
                    />
                  </div>
                </div>
              ))}
              {(!reports?.funnel || reports.funnel.length === 0) && (
                <div className="text-center py-4 text-slate-500 text-sm">No funnel data available for this period.</div>
              )}
            </div>
          </div>

          {/* Two columns: Hourly Call Activity & Lead Source Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Hourly Call Distribution */}
            <div className="p-6 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm hover:shadow-md transition-shadow space-y-4">
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-purple-500" />
                Hourly Outreach Pacing (Liam vs Nisha)
              </h3>
              <div className="space-y-3 text-sm">
                {reports?.hourlyCallActivity?.map((hour: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-surface-dark-elevated dark:hover:bg-slate-800 transition-colors">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{hour.hour}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-brand-blue font-bold flex items-center gap-1">Liam <Badge variant="neutral" size="sm">{hour.liam}</Badge></span>
                      <span className="text-purple-500 font-bold flex items-center gap-1">Nisha <Badge variant="neutral" size="sm">{hour.nisha}</Badge></span>
                    </div>
                  </div>
                ))}
                {(!reports?.hourlyCallActivity || reports.hourlyCallActivity.length === 0) && (
                  <div className="text-center py-4 text-slate-500 text-sm">No hourly activity data available.</div>
                )}
              </div>
            </div>

            {/* Lead Source Effectiveness */}
            <div className="p-6 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm hover:shadow-md transition-shadow space-y-4">
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Target className="w-5 h-5 text-emerald-500" />
                Lead Source Win Rate
              </h3>
              <div className="space-y-3 text-sm">
                {reports?.leadSourceEffectiveness?.map((src: any, idx: number) => (
                  <div key={idx} className="p-3.5 rounded-xl border border-slate-100 dark:border-border-dark/60 flex items-center justify-between bg-gradient-to-r hover:from-slate-50 hover:to-white dark:hover:from-surface-dark-elevated dark:hover:to-surface-dark transition-all">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{src.source}</div>
                      <div className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold mt-0.5">{src.leads} Inquiries</div>
                    </div>
                    <Badge variant="success" size="sm" className="shadow-sm">
                      {src.conversionRate} Win
                    </Badge>
                  </div>
                ))}
                {(!reports?.leadSourceEffectiveness || reports.leadSourceEffectiveness.length === 0) && (
                  <div className="text-center py-4 text-slate-500 text-sm">No source effectiveness data available.</div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
