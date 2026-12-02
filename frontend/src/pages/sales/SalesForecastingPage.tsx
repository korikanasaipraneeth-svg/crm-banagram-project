import React, { useState, useEffect } from 'react';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  TrendingUp,
  RefreshCw,
  Sparkles,
  PieChart,
  DollarSign,
  Layers,
  ArrowRight
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { LiveForecastingPanel } from '../../components/analytics/LiveForecastingPanel';
import { SalesIntelligenceDashboard } from '../../components/sales/SalesIntelligenceDashboard';

export const SalesForecastingPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'live' | 'variance'>('live');

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getForecasting();
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const exportExcel = () => {
    if (!data) return;
    const headers = ['Entity Type', 'Name', 'Target Revenue ($)', 'Forecast Revenue ($)', 'Pacing / Probability (%)'];
    const rows: (string | number)[][] = [];

    (data?.breakdowns?.teams || []).forEach((t: any) => {
      rows.push(['Team Squad', t.team, t.target, t.forecast, t.achievementPct]);
    });

    (data?.breakdowns?.reps || []).forEach((r: any) => {
      rows.push(['Individual Representative', r.rep, r.target, r.forecast, r.confidence]);
    });

    exportToExcel('Revenue_Forecasting_Report.xlsx', headers, rows);
  };

  const exportPdf = () => {
    if (!data) return;
    const headers = ['Entity Type', 'Name', 'Target ($)', 'Forecast ($)', 'Pacing / Probability'];
    const rows: (string | number)[][] = [];

    (data?.breakdowns?.teams || []).forEach((t: any) => {
      rows.push(['Team Squad', t.team, `$${t.target?.toLocaleString()}`, `$${t.forecast?.toLocaleString()}`, `${t.achievementPct}%`]);
    });

    (data?.breakdowns?.reps || []).forEach((r: any) => {
      rows.push(['Representative', r.rep, `$${r.target?.toLocaleString()}`, `$${r.forecast?.toLocaleString()}`, `${r.confidence}%`]);
    });

    exportToPdf('Revenue Forecasting & Variance Engine Report', 'Predictive weighted sales forecasting and AI model confidence', headers, rows, 'Revenue_Forecasting_Report.pdf');
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-left relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="blue" size="sm">Predictive Analytics</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Revenue Forecasting & Variance Engine
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Weighted pipeline forecasts, model confidence indices, committed deal projections, and rep attainment probabilities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-border-dark bg-slate-100 dark:bg-surface-dark-subtle p-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('live')}
              className={`px-3 py-1.5 rounded-lg font-semibold ${activeTab === 'live' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              Live Revenue Forecast
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('variance')}
              className={`px-3 py-1.5 rounded-lg font-semibold ${activeTab === 'variance' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              Variance Breakdown
            </button>
          </div>
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadData} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Recalculate Forecast
          </Button>
        </div>
      </div>

      {activeTab === 'live' ? (
        <LiveForecastingPanel />
      ) : (
        <>

      {/* Model Confidence Pill */}
      {data && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-600/10 via-purple-600/10 to-cyan-500/10 border border-purple-500/20 flex items-center justify-between text-xs shadow-sm">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span className="font-bold text-slate-900 dark:text-white">Forecast Model Confidence:</span>
            <span className="text-purple-600 dark:text-purple-300 font-extrabold">{data.confidencePct}%</span>
            <span className="text-slate-400">&bull; {data.confidenceMethodology}</span>
          </div>
          <Badge variant="ai" size="sm">AI Validated</Badge>
        </div>
      )}

      {/* Forecast KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Q3 Quota Target</div>
          <div className="text-xl font-extrabold font-heading text-slate-900 dark:text-white font-mono mt-1">
            ${data?.targetRevenue?.toLocaleString()}
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Projected Revenue</div>
          <div className="text-xl font-extrabold font-heading text-brand-blue dark:text-cyan-400 font-mono mt-1">
            ${data?.forecastRevenue?.toLocaleString()}
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Closed Actuals</div>
          <div className="text-xl font-extrabold font-heading text-emerald-500 font-mono mt-1">
            ${data?.actualRevenue?.toLocaleString()}
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Variance to Target</div>
          <div className="text-xl font-extrabold font-heading text-amber-500 font-mono mt-1">
            -${data?.varianceAmount?.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Team and Rep Breakdowns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 space-y-4 text-xs shadow-sm">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">Squad Forecast Projections</h3>
          <div className="space-y-3">
            {data?.breakdowns?.teams?.map((t: any, i: number) => (
              <div key={i} className="p-3.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark flex justify-between items-center">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{t.team}</div>
                  <div className="text-[11px] text-slate-400">Target: ${t.target?.toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold font-mono text-brand-blue dark:text-cyan-400">${t.forecast?.toLocaleString()}</div>
                  <span className="text-emerald-500 font-bold">{t.achievementPct}% Pacing</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 space-y-4 text-xs shadow-sm">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">Individual Representative Projections</h3>
          <div className="space-y-3">
            {data?.breakdowns?.reps?.map((r: any, i: number) => (
              <div key={i} className="p-3.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark flex justify-between items-center">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{r.rep}</div>
                  <div className="text-[11px] text-slate-400">Target: ${r.target?.toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold font-mono text-slate-900 dark:text-white">${r.forecast?.toLocaleString()}</div>
                  <span className="text-purple-500 font-bold">{r.confidence}% Probability</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
        </>
      )}
      <SalesIntelligenceDashboard />
    </div>
  );
};
