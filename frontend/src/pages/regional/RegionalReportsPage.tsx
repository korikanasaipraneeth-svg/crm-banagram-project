import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { regionalApi } from '../../services/regionalApi';
import {
  Download,
  RefreshCw,
  TrendingUp,
  BarChart3,
  Building2,
  DollarSign,
  Filter,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const RegionalReportsPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const regionName = currentUser?.regionName || (currentUser as any)?.region || 'North America';

  const [data, setData] = useState<any>(null);
  const [period, setPeriod] = useState<string>('30d');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadReports = async () => {
    setIsLoading(true);
    try {
      const res = await regionalApi.getReports(period, regionName, tenantId);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [period, regionName, tenantId]);

  const handleExport = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Branch,Pipeline,Revenue,Target,Attainment\n"
      + (data?.branchPerformance || []).map((b: any) => `"${b.branch}",${b.pipeline},${b.revenue},${b.target},${b.attainment}%`).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `regional_report_${regionName.toLowerCase().replace(/\s+/g, '_')}_${period}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const branchPerf = data?.branchPerformance || [];
  const funnel = data?.conversionFunnel || [];
  const timeSeries = data?.timeSeries || [];

  const maxTimeSeriesPipeline = Math.max(...timeSeries.map((ts: any) => ts.pipeline || 1), 1);
  const maxFunnelValue = Math.max(...funnel.map((f: any) => f.value || 1), 1);

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="blue" size="sm">Regional Executive Intelligence</Badge>
            <span className="text-xs text-slate-400 font-mono">&bull; Region: {regionName}</span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-brand-blue" />
            Reports &amp; Analytics Workspace
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real-time exportable performance metrics, multi-branch comparisons, and period sales conversion funnels ({period}).
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
            {['7d', '30d', '90d', 'YTD'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all transform active:scale-95 ${
                  period === p
                    ? 'bg-gradient-to-r from-brand-blue to-blue-600 text-white shadow-md shadow-brand-blue/20'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-700/50'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={loadReports}
            disabled={isLoading}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>

          <Button
            variant="premium"
            size="sm"
            icon={<Download className="w-4 h-4" />}
            onClick={handleExport}
          >
            Export CSV
          </Button>
        </div>
      </div>

      {/* Grid: Conversion Funnel & Time Series */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Conversion Funnel */}
        <div className="lg:col-span-6 p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Regional Sales Conversion Funnel
              </h2>
              <span className="px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 font-mono font-bold text-xs">
                Period: {period}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lead stage velocity and pipeline volume throughput across stages
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {funnel.map((f: any, i: number) => {
              const pctOfMax = Math.round((f.value / maxFunnelValue) * 100);
              return (
                <div key={i} className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-brand-blue" />
                      {f.stage}
                    </span>
                    <span className="font-mono font-bold text-brand-blue dark:text-cyan-400">
                      ${(f.value / 1000).toLocaleString()}k ({f.count} deals)
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-200/70 dark:bg-slate-900 overflow-hidden relative shadow-inner">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-blue via-cyan-400 to-indigo-500 transition-all duration-500"
                      style={{ width: `${Math.max(8, pctOfMax)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Time-Series Trajectory */}
        <div className="lg:col-span-6 p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Period Pipeline vs Revenue Velocity
              </h2>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono font-bold text-xs flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                Real-Time
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Trailing performance trajectory for {regionName} ({period})
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {timeSeries.map((ts: any, i: number) => {
              const revPct = Math.round((ts.revenue / (ts.pipeline || 1)) * 100);
              return (
                <div key={i} className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
                  <div className="space-y-1">
                    <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">{ts.period}</h4>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {ts.leads} Leads &bull; {ts.deals} Opportunities
                    </span>
                  </div>

                  <div className="text-right space-y-1">
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 block font-mono">
                      ${ts.revenue.toLocaleString()} Revenue
                    </span>
                    <span className="text-[11px] text-brand-blue dark:text-cyan-400 font-mono block">
                      ${ts.pipeline.toLocaleString()} Pipeline ({revPct}% conv)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Branch Performance Benchmark Table */}
      <div className="p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm">
        <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white mb-1">
          Branch Attainment &amp; Performance Benchmark
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Comparative analysis of physical operating branches across revenue targets ({period})
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="pb-3 font-semibold">Branch Operating Hub</th>
                <th className="pb-3 font-semibold">Pipeline Volume</th>
                <th className="pb-3 font-semibold">Target Revenue</th>
                <th className="pb-3 font-semibold">Closed Revenue</th>
                <th className="pb-3 font-semibold text-right">Quota Attainment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {branchPerf.map((b: any, i: number) => (
                <tr key={i} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-3.5 font-bold text-slate-900 dark:text-white">{b.branch}</td>
                  <td className="py-3.5 font-mono text-brand-blue dark:text-cyan-400">${b.pipeline.toLocaleString()}</td>
                  <td className="py-3.5 text-slate-600 dark:text-slate-300 font-mono">${b.target.toLocaleString()}</td>
                  <td className="py-3.5 font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                    ${b.revenue.toLocaleString()}
                  </td>
                  <td className="py-3.5 text-right font-bold">
                    <span className={b.attainment >= 90 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}>
                      {b.attainment}%
                    </span>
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
