import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { regionalApi } from '../../services/regionalApi';
import {
  TrendingUp,
  Users,
  Building2,
  PieChart,
  RefreshCw,
  Award,
  ArrowUpRight,
  ShieldCheck,
  Briefcase
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const RegionalCustomerIntelligencePage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const regionName = currentUser?.regionName || (currentUser as any)?.region || 'North America';

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await regionalApi.getCustomerIntelligence(regionName, tenantId);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [regionName, tenantId]);

  const arrTiers = data?.arrTiers || [];
  const industries = data?.industryDistribution || [];
  const branchDist = data?.branchCustomerDistribution || [];

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="purple" size="sm">Regional Market Intelligence</Badge>
            <span className="text-xs text-slate-400 font-mono">&bull; Region: {regionName}</span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            Customer & Market Intelligence
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Account retention, ARR concentration by tier, industry breakdown, and branch client distribution.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadData}
          disabled={isLoading}
          icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
        >
          Refresh Insights
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-xs">
          <span className="text-xs text-slate-400 block font-medium">Customer Growth (YoY)</span>
          <span className="text-2xl font-extrabold font-heading text-emerald-600 dark:text-emerald-400 mt-1 block">
            +{data?.customerGrowthYoY || 18.4}%
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block">Net new logo velocity</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-xs">
          <span className="text-xs text-slate-400 block font-medium">Net Retention Rate</span>
          <span className="text-2xl font-extrabold font-heading text-brand-blue dark:text-cyan-400 mt-1 block">
            {data?.retentionRatePct || 96.2}%
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block">Low regional churn</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-xs">
          <span className="text-xs text-slate-400 block font-medium">Regional NPS Score</span>
          <span className="text-2xl font-extrabold font-heading text-purple-600 dark:text-purple-400 mt-1 block">
            +{data?.npsScore || 78}
          </span>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 block">World-class benchmark</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-xs">
          <span className="text-xs text-slate-400 block font-medium">Regional Market Share</span>
          <span className="text-2xl font-extrabold font-heading text-brand-gold mt-1 block">
            {data?.marketSharePct || 24.5}%
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block">Top-2 provider in territory</span>
        </div>
      </div>

      {/* Grid: ARR Tiers & Industry Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ARR Tier Concentration */}
        <div className="lg:col-span-6 p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm">
          <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white mb-1">
            ARR Tier Concentration
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Distribution of contracted annual recurring revenue across account tiers
          </p>

          <div className="space-y-4">
            {arrTiers.map((t: any, i: number) => (
              <div key={i} className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-xs text-slate-900 dark:text-white">{t.tier}</span>
                  <span className="font-mono font-bold text-xs text-brand-blue dark:text-cyan-400">
                    ${t.totalArr.toLocaleString()}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand-blue to-cyan-400"
                    style={{ width: `${Math.min((t.totalArr / 1000000) * 100, 100)}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-500 mt-1.5 block">{t.count} active enterprise accounts</span>
              </div>
            ))}
          </div>
        </div>

        {/* Industry Segments */}
        <div className="lg:col-span-6 p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm">
          <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white mb-1">
            Industry Vertical Penetration
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Client segmentation and market adoption across vertical domains
          </p>

          <div className="space-y-4">
            {industries.map((ind: any, i: number) => (
              <div key={i} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{ind.industry}</span>
                  <span className="font-bold text-slate-900 dark:text-white">{ind.percentage}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-brand-blue"
                    style={{ width: `${ind.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Branch Distribution Table */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-3">
              Branch Client Holdings
            </h3>
            <div className="space-y-2">
              {branchDist.map((b: any, i: number) => (
                <div key={i} className="flex items-center justify-between text-xs p-2 rounded-xl bg-slate-50 dark:bg-slate-800/40">
                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[200px]">{b.branch}</span>
                  <span className="font-bold text-brand-blue">${(b.arr / 1000).toFixed(0)}k ARR ({b.accounts} accts)</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
