import React, { useCallback, useEffect, useState } from 'react';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Repeat, RefreshCw } from 'lucide-react';

export const SubscriptionsPage: React.FC = () => {
  const [deals, setDeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSubscriptions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/deals', { headers: authApi.getAuthHeaders() });
      const json = await res.json().catch(() => ({}));
      const rows = Array.isArray(json?.data) ? json.data : [];
      setDeals(rows.filter((d: any) => Number(d.recurring_revenue ?? d.recurringRevenue ?? 0) > 0 || Number(d.recurring_plan_months ?? d.recurringPlanMonths ?? 0) > 0));
    } catch {
      appToast.error('Failed to load recurring subscriptions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  const totalMrr = deals.reduce((sum, d) => {
    const rev = Number(d.recurring_revenue ?? d.recurringRevenue ?? 0);
    const months = Number(d.recurring_plan_months ?? d.recurringPlanMonths ?? 1) || 1;
    return sum + rev / months;
  }, 0);

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Recurring Subscriptions &amp; MRR
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track Monthly Recurring Revenue (MRR), Annual Recurring Revenue (ARR), and active billing plans from CRM deals.
          </p>
        </div>
        <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadSubscriptions}>
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-4">
          <div className="text-[10px] font-bold uppercase text-slate-400">Active Subscriptions</div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">{deals.length}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-4">
          <div className="text-[10px] font-bold uppercase text-slate-400">Monthly Recurring (MRR)</div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">${totalMrr.toFixed(2)}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-4">
          <div className="text-[10px] font-bold uppercase text-slate-400">Annual Run Rate (ARR)</div>
          <div className="text-2xl font-extrabold text-brand-blue mt-1">${(totalMrr * 12).toFixed(2)}</div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 shadow-sm space-y-3 text-xs">
        {loading ? (
          <div className="py-10 text-center text-slate-500">Loading subscriptions...</div>
        ) : deals.length === 0 ? (
          <div className="py-10 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
            No recurring subscriptions yet. Add a Recurring Revenue plan on a Lead or Deal to track MRR here.
          </div>
        ) : (
          deals.map((d) => {
            const rev = Number(d.recurring_revenue ?? d.recurringRevenue ?? 0);
            const months = Number(d.recurring_plan_months ?? d.recurringPlanMonths ?? 1) || 1;
            const mrr = rev / months;
            return (
              <div key={d.id} className="p-4 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/70 dark:bg-surface-dark-subtle/40 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <Repeat className="w-4 h-4 text-emerald-500" />
                    <span>{d.title}</span>
                  </div>
                  <div className="text-slate-500 mt-0.5">{d.customerName || d.customer_name || d.customer} &bull; Plan: {months} month(s)</div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="success" size="sm">MRR: ${mrr.toFixed(2)}/mo</Badge>
                  <Badge variant="info" size="sm">{d.stage}</Badge>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
