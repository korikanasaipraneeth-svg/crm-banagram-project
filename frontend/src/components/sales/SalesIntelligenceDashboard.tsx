import React, { useEffect, useState } from 'react';
import { BarChart3, AlertTriangle, TrendingUp, Users, RefreshCw } from 'lucide-react';
import { salesIntelligenceApi } from '../../services/phase4cApi';

export const SalesIntelligenceDashboard: React.FC = () => {
  const [pipeline, setPipeline] = useState<any>(null);
  const [forecast, setForecast] = useState<any>(null);
  const [performance, setPerformance] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [pRes, fRes, perfRes] = await Promise.all([
        salesIntelligenceApi.getPipelineIntelligence(),
        salesIntelligenceApi.getForecastExplanation(),
        salesIntelligenceApi.getSalesPerformance(),
      ]);
      setPipeline(pRes.data);
      setForecast(fRes.data);
      setPerformance(perfRes.data);
    } catch (e: any) {
      setError(e?.message || 'Failed to load sales intelligence.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  if (loading) {
    return (
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark text-sm text-slate-500">
        Loading Phase 4C Sales Intelligence...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl border border-rose-500/30 bg-rose-500/5 text-sm text-rose-600 dark:text-rose-400 flex items-center justify-between">
        <span>{error}</span>
        <button type="button" onClick={loadAll} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold">
          Retry
        </button>
      </div>
    );
  }

  const ps = pipeline?.summary || {};
  const rev = forecast?.revenueAndTarget || {};
  const exp = forecast?.explanation || {};

  return (
    <div className="space-y-6" data-testid="sales-intelligence-dashboard">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-brand-blue dark:text-cyan-400" />
            Executive Pipeline &amp; Forecast Intelligence
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Deterministic pipeline health, forecast gap analysis, and scoped performance metrics.
          </p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-dark text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark">
          <div className="text-xs text-slate-500">Total Open Pipeline</div>
          <div className="text-xl font-extrabold font-mono text-slate-900 dark:text-white mt-1">
            ${Number(ps.totalOpenPipeline || 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Weighted: ${Number(ps.weightedPipeline || 0).toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark">
          <div className="text-xs text-slate-500">Target Attainment</div>
          <div className="text-xl font-extrabold font-mono text-brand-blue dark:text-cyan-400 mt-1">
            {rev.attainmentPct ?? 0}%
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Gap to Target: ${Number(rev.revenueGap || 0).toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark">
          <div className="text-xs text-slate-500">Stagnant Deals (&gt;14d)</div>
          <div className="text-xl font-extrabold font-mono text-amber-500 mt-1">
            {ps.stagnantDealsCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Overdue Close Dates: {ps.overdueCloseDatesCount ?? 0}
          </div>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark">
          <div className="text-xs text-slate-500">Top Deal Concentration</div>
          <div className="text-xl font-extrabold font-mono text-slate-900 dark:text-white mt-1">
            {ps.topDealConcentrationPct ?? 0}%
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            No Recent Activity: {ps.dealsWithoutActivityCount ?? 0}
          </div>
        </div>
      </div>

      {/* Forecast Explanation + Stage Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            Forecast Explanation &amp; Revenue Gap
          </h3>
          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{exp.executiveSummary}</p>
          {Array.isArray(exp.positiveIndicators) && exp.positiveIndicators.length > 0 && (
            <div className="space-y-1">
              <div className="font-semibold text-emerald-600 dark:text-emerald-400">Positive Signals</div>
              <ul className="list-disc pl-4 text-slate-600 dark:text-slate-300 space-y-0.5">
                {exp.positiveIndicators.map((item: string, i: number) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}
          {Array.isArray(exp.risksAndUncertainties) && exp.risksAndUncertainties.length > 0 && (
            <div className="space-y-1">
              <div className="font-semibold text-amber-600 dark:text-amber-400">Risks &amp; Caveats</div>
              <ul className="list-disc pl-4 text-slate-600 dark:text-slate-400 space-y-0.5">
                {exp.risksAndUncertainties.map((item: string, i: number) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            Pipeline Stage Distribution
          </h3>
          <div className="space-y-2">
            {(pipeline?.stageDistribution || []).length === 0 ? (
              <div className="text-slate-400">No open deals in pipeline.</div>
            ) : (
              pipeline.stageDistribution.map((row: any, i: number) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark"
                >
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">{row.stage}</span>
                    <span className="ml-2 text-slate-400">({row.deal_count} deals)</span>
                  </div>
                  <div className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    ${Number(row.total_value || 0).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Scoped Sales Performance */}
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-brand-blue dark:text-cyan-400" />
            Sales Performance Intelligence
          </h3>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            Scope: {performance?.scope || 'SELF_ONLY'}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {(performance?.bySalesperson || []).map((rep: any) => (
            <div
              key={rep.ownerId}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark space-y-1"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 dark:text-white">{rep.ownerName || rep.ownerId}</span>
                {rep.insufficientSample && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold">
                    Small Sample
                  </span>
                )}
              </div>
              <div className="text-slate-500">
                Won: <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">${Number(rep.wonRevenue || 0).toLocaleString()}</span> • Weighted: <span className="font-mono font-bold">${Number(rep.weightedPipeline || 0).toLocaleString()}</span>
              </div>
              <div className="text-slate-400">
                Deals: {rep.dealCount} • Win Rate: {rep.winRatePct ?? 0}%
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
