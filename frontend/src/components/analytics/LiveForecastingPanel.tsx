import React, { useEffect, useState } from 'react';
import { Target, RefreshCw, Info, TrendingUp } from 'lucide-react';
import { forecastingApi } from '../../services/phase3cApi';
import { useAuth } from '../../context/AuthContext';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

export const LiveForecastingPanel: React.FC = () => {
  const { tenantId, currentUser } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [targetAmount, setTargetAmount] = useState('250000');
  const [periodKey, setPeriodKey] = useState('2026-Q4');

  const canSetTargets = ['Platform Admin', 'Org Admin', 'Regional Manager', 'Department Head', 'Sales Manager', 'Team Lead'].includes(currentUser?.role || '');

  const loadForecast = async () => {
    setLoading(true);
    try {
      const res = await forecastingApi.getForecast();
      setData(res.data);
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to load live forecast.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadForecast();
  }, []);

  const handleSetTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await forecastingApi.upsertTarget({
        periodType: 'quarterly',
        periodKey,
        scopeType: 'tenant',
        scopeId: tenantId,
        scopeName: tenantId,
        targetAmount: Number(targetAmount),
      });
      appToast.success('Quarterly target updated.');
      loadForecast();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to save target.');
    }
  };

  if (loading || !data) {
    return <div className="p-6 text-xs text-slate-500">Calculating deduplicated PostgreSQL revenue forecast...</div>;
  }

  const s = data.summary;

  return (
    <div className="space-y-6 text-xs">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark">
          <div className="text-[11px] text-slate-500">Closed Won</div>
          <div className="text-xl font-extrabold font-heading text-emerald-600 mt-1">${s.wonRevenue.toLocaleString()}</div>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark">
          <div className="text-[11px] text-slate-500">Weighted Open Pipeline</div>
          <div className="text-xl font-extrabold font-heading text-brand-blue mt-1">${s.weightedPipelineRevenue.toLocaleString()}</div>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark">
          <div className="text-[11px] text-slate-500">Expected (Unweighted)</div>
          <div className="text-xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">${s.expectedRevenue.toLocaleString()}</div>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark">
          <div className="text-[11px] text-slate-500">Total Forecast (Won + Weighted)</div>
          <div className="text-xl font-extrabold font-heading text-cyan-600 mt-1">${s.totalForecast.toLocaleString()}</div>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark">
          <div className="text-[11px] text-slate-500">Closed Lost (Excluded)</div>
          <div className="text-xl font-extrabold font-heading text-rose-500 mt-1">${s.lostRevenue.toLocaleString()}</div>
        </div>
      </div>

      {/* Target vs Actual */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <Target className="w-4 h-4 text-brand-blue" /> Target vs Actual Forecast
          </div>
          <div className="text-slate-500 mt-1">
            Target: <strong>${s.tenantTarget.toLocaleString()}</strong> &bull; Attainment: <strong>{s.targetAttainmentPct !== null ? `${s.targetAttainmentPct}%` : 'No target set'}</strong>
          </div>
        </div>
        {canSetTargets && (
          <form onSubmit={handleSetTarget} className="flex flex-wrap items-center gap-2">
            <input value={periodKey} onChange={(e) => setPeriodKey(e.target.value)} className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
            <input type="number" min={0} value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} className="w-32 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
            <Button type="submit" size="sm" variant="primary">Set Target</Button>
            <Button type="button" size="sm" variant="secondary" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadForecast}>Refresh</Button>
          </form>
        )}
      </div>

      {/* Confidence Breakdown & Quarterly */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 space-y-3">
          <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-brand-blue" /> Confidence Category Breakdown
          </h4>
          <div className="space-y-2">
            {(data.categories || []).map((c: any) => (
              <div key={c.category} className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white">{c.category}</span>
                  <span className="text-slate-400 ml-2">({c.dealCount} deals)</span>
                </div>
                <div className="text-right">
                  <span className="font-bold">${c.weightedValue.toLocaleString()}</span>
                  <span className="text-slate-400 ml-1">/ ${c.totalValue.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 space-y-3">
          <h4 className="font-bold text-sm text-slate-900 dark:text-white">Salesperson &amp; Team Forecasts</h4>
          <div className="space-y-2">
            {(data.bySalesperson || []).map((r: any, idx: number) => (
              <div key={idx} className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white">{r.ownerName}</span>
                  <span className="text-slate-400 ml-2">({r.dealCount} deals)</span>
                </div>
                <Badge variant="info" size="sm">Forecast: ${r.totalForecast.toLocaleString()}</Badge>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Methodology */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-slate-50/70 dark:bg-surface-dark-subtle p-4 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
        <div className="font-bold flex items-center gap-1.5 text-slate-900 dark:text-white">
          <Info className="w-3.5 h-3.5 text-brand-blue" /> Forecast Calculation Methodology
        </div>
        <div>&bull; <strong>Deduplication:</strong> {data.methodology?.deduplication}</div>
        <div>&bull; <strong>Weighted Pipeline:</strong> {data.methodology?.weightedPipelineRevenue}</div>
        <div>&bull; <strong>Total Forecast:</strong> {data.methodology?.totalForecast}</div>
      </div>
    </div>
  );
};
