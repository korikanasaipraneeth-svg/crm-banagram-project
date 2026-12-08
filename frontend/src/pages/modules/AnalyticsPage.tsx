import React, { useCallback, useEffect, useState } from 'react';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';
import {
  BarChart3,
  Briefcase,
  CheckSquare,
  DollarSign,
  LifeBuoy,
  Package,
  RefreshCw,
  TrendingUp,
  Users,
} from 'lucide-react';

interface AnalyticsData {
  leads: { total: number; converted: number };
  deals: { total: number; pipeline_value: number; won_value: number };
  customers: { total: number };
  invoices: { total: number; paid_revenue: number };
  tickets: { total: number; open_tickets: number };
  tasks: { total: number; completed: number };
  products: { total: number };
}

const formatCurrency = (val: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number(val || 0));

const pct = (part: number, total: number) => {
  if (!total) return 0;
  return Math.min(100, Math.round((part / total) * 100));
};

export const AnalyticsPage: React.FC = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/operations/analytics', {
        headers: authApi.getAuthHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load analytics');
      setData(json.data);
    } catch (err: any) {
      appToast.error('Analytics', err.message || 'Unable to load application analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const leadConvRate = data ? pct(data.leads.converted, data.leads.total) : 0;
  const taskCompletionRate = data ? pct(data.tasks.completed, data.tasks.total) : 0;
  const ticketResolutionRate = data
    ? pct(data.tickets.total - data.tickets.open_tickets, data.tickets.total)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-indigo-600" />
            Application Analytics
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Live cross-module telemetry across CRM, Revenue, Support, Tasks, and Catalog.
          </p>
        </div>
        <Button variant="secondary" onClick={loadAnalytics} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {loading && !data ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Aggregating application metrics...
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase">
                <span>Paid Revenue</span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">
                {formatCurrency(data.invoices.paid_revenue)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Across {data.invoices.total} total invoices
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase">
                <span>Pipeline Value</span>
                <Briefcase className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">
                {formatCurrency(data.deals.pipeline_value)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Won: {formatCurrency(data.deals.won_value)} ({data.deals.total} deals)
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase">
                <span>Customers &amp; Leads</span>
                <Users className="w-4 h-4 text-sky-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">
                {data.customers.total} Customers
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {data.leads.total} leads ({data.leads.converted} converted)
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase">
                <span>Catalog &amp; Desk</span>
                <Package className="w-4 h-4 text-violet-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">
                {data.products.total} Products
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {data.tickets.open_tickets} open / {data.tickets.total} support tickets
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-indigo-600" />
                  Lead Conversion Rate
                </span>
                <span className="text-sm font-bold text-indigo-600">{leadConvRate}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all"
                  style={{ width: `${leadConvRate}%` }}
                />
              </div>
              <p className="text-xs text-slate-500">
                {data.leads.converted} of {data.leads.total} leads converted into opportunities.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-emerald-600" />
                  Task Completion Rate
                </span>
                <span className="text-sm font-bold text-emerald-600">{taskCompletionRate}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all"
                  style={{ width: `${taskCompletionRate}%` }}
                />
              </div>
              <p className="text-xs text-slate-500">
                {data.tasks.completed} of {data.tasks.total} workspace tasks completed.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <LifeBuoy className="w-4 h-4 text-sky-600" />
                  Helpdesk Resolution Rate
                </span>
                <span className="text-sm font-bold text-sky-600">{ticketResolutionRate}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-600 rounded-full transition-all"
                  style={{ width: `${ticketResolutionRate}%` }}
                />
              </div>
              <p className="text-xs text-slate-500">
                {data.tickets.total - data.tickets.open_tickets} resolved out of{' '}
                {data.tickets.total} total tickets.
              </p>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};
