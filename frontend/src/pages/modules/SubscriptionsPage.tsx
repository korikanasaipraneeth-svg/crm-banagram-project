import React, { useCallback, useEffect, useState } from 'react';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import { useCRMEventListener } from '../../services/realtimeClient';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Plus, RefreshCw, Repeat } from 'lucide-react';

interface SubscriptionRow {
  id: string;
  customer_name: string;
  plan_name: string;
  billing_cycle: string;
  amount: number;
  status: string;
  next_billing_date: string;
}

export const SubscriptionsPage: React.FC = () => {
  const [subscriptions, setSubscriptions] = useState<SubscriptionRow[]>([]);
  const [deals, setDeals] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    customerId: '',
    customerName: '',
    planName: 'Enterprise SaaS Plan',
    billingCycle: 'MONTHLY',
    amount: '499',
    nextBillingDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  });

  const loadSubscriptions = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, dRes, cRes] = await Promise.all([
        fetch('/api/v1/operations/subscriptions', { headers: authApi.getAuthHeaders() }),
        fetch('/api/v1/deals', { headers: authApi.getAuthHeaders() }),
        fetch('/api/v1/customers', { headers: authApi.getAuthHeaders() }),
      ]);
      const [sJson, dJson, cJson] = await Promise.all([
        sRes.json().catch(() => ({})),
        dRes.json().catch(() => ({})),
        cRes.json().catch(() => ({})),
      ]);
      setSubscriptions(Array.isArray(sJson?.data) ? sJson.data : []);
      const dealRows = Array.isArray(dJson?.data) ? dJson.data : [];
      setDeals(
        dealRows.filter(
          (d: any) =>
            Number(d.recurring_revenue ?? d.recurringRevenue ?? 0) > 0 ||
            Number(d.recurring_plan_months ?? d.recurringPlanMonths ?? 0) > 0
        )
      );
      setCustomers(Array.isArray(cJson?.data) ? cJson.data : []);
    } catch {
      appToast.error('Failed to load recurring subscriptions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  useCRMEventListener(['SUBSCRIPTION_UPDATED', '*'], (event) => {
    const payload = (event?.data || event) as any;
    if (event.type === 'SUBSCRIPTION_UPDATED' || payload?.type === 'SUBSCRIPTION_UPDATED') {
      loadSubscriptions();
    }
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim() || !form.planName.trim()) {
      appToast.warning('Customer name and plan name are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/v1/operations/subscriptions', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({
          customerId: form.customerId || undefined,
          customerName: form.customerName.trim(),
          planName: form.planName.trim(),
          billingCycle: form.billingCycle,
          amount: Number(form.amount) || 0,
          nextBillingDate: form.nextBillingDate,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || 'Create failed');
      appToast.success('Subscription created.');
      setForm({
        customerId: '',
        customerName: '',
        planName: 'Enterprise SaaS Plan',
        billingCycle: 'MONTHLY',
        amount: '499',
        nextBillingDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      });
      await loadSubscriptions();
    } catch (err: any) {
      appToast.error(err?.message || 'Could not create subscription.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/v1/operations/subscriptions/${id}`, {
        method: 'PATCH',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || 'Update failed');
      appToast.success(`Subscription ${status.toLowerCase()}.`);
      await loadSubscriptions();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to update subscription.');
    }
  };

  const subMrr = subscriptions
    .filter((s) => s.status === 'ACTIVE')
    .reduce((sum, s) => {
      const amt = Number(s.amount || 0);
      if (s.billing_cycle === 'ANNUAL') return sum + amt / 12;
      if (s.billing_cycle === 'QUARTERLY') return sum + amt / 3;
      return sum + amt;
    }, 0);

  const dealMrr = deals.reduce((sum, d) => {
    const rev = Number(d.recurring_revenue ?? d.recurringRevenue ?? 0);
    const months = Number(d.recurring_plan_months ?? d.recurringPlanMonths ?? 1) || 1;
    return sum + rev / months;
  }, 0);

  const totalMrr = subMrr + dealMrr;
  const activeCount = subscriptions.filter((s) => s.status === 'ACTIVE').length + deals.length;

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Recurring Subscriptions &amp; MRR
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Create recurring billing plans, track MRR/ARR, and manage renewals, pauses, and cancellations.
          </p>
        </div>
        <Button variant="secondary" size="sm" icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />} onClick={loadSubscriptions}>
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-4">
          <div className="text-[10px] font-bold uppercase text-slate-400">Active Subscriptions</div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">{activeCount}</div>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
        <form onSubmit={handleCreate} className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 shadow-sm space-y-3 h-fit">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-brand-blue" />
            <span>New Subscription Plan</span>
          </h3>
          <div>
            <label className="block font-semibold mb-1">Customer (Optional)</label>
            <select
              value={form.customerId}
              onChange={(e) => {
                const c = customers.find((cu) => cu.id === e.target.value);
                setForm({
                  ...form,
                  customerId: e.target.value,
                  customerName: c ? c.company || c.name : form.customerName,
                });
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
            >
              <option value="">-- Select Customer --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.company || c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Customer / Account Name *</label>
            <input
              required
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              placeholder="Acme Corp"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Plan Name *</label>
            <input
              required
              value={form.planName}
              onChange={(e) => setForm({ ...form, planName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Billing Cycle</label>
              <select
                value={form.billingCycle}
                onChange={(e) => setForm({ ...form, billingCycle: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
              >
                <option value="MONTHLY">Monthly</option>
                <option value="QUARTERLY">Quarterly</option>
                <option value="ANNUAL">Annual</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Amount (USD)</label>
              <input
                type="number"
                min={0}
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Next Billing Date</label>
            <input
              type="date"
              value={form.nextBillingDate}
              onChange={(e) => setForm({ ...form, nextBillingDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
            />
          </div>
          <Button type="submit" disabled={saving} className="w-full">
            {saving ? 'Creating...' : 'Create Subscription'}
          </Button>
        </form>

        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Active &amp; Recurring Plans</h3>
          {loading ? (
            <div className="py-10 text-center text-slate-500">Loading subscriptions...</div>
          ) : subscriptions.length === 0 && deals.length === 0 ? (
            <div className="py-10 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              No subscriptions yet. Create a recurring plan on the left or add recurring revenue to a Deal.
            </div>
          ) : (
            <div className="space-y-3">
              {subscriptions.map((sub) => (
                <div
                  key={sub.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/70 dark:bg-surface-dark-subtle/40 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      <Repeat className="w-4 h-4 text-emerald-500" />
                      <span>{sub.plan_name}</span>
                      <Badge
                        variant={
                          sub.status === 'ACTIVE'
                            ? 'success'
                            : sub.status === 'PAUSED'
                            ? 'warning'
                            : 'danger'
                        }
                        size="sm"
                      >
                        {sub.status}
                      </Badge>
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {sub.customer_name} &bull; ${Number(sub.amount).toFixed(2)} / {sub.billing_cycle.toLowerCase()} &bull; Next bill:{' '}
                      {String(sub.next_billing_date).slice(0, 10)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {sub.status !== 'CANCELLED' && (
                      <Button variant="secondary" size="sm" onClick={() => handleStatusChange(sub.id, 'RENEWED')}>
                        Renew +30d
                      </Button>
                    )}
                    {sub.status === 'ACTIVE' && (
                      <Button variant="ghost" size="sm" onClick={() => handleStatusChange(sub.id, 'PAUSED')}>
                        Pause
                      </Button>
                    )}
                    {sub.status === 'PAUSED' && (
                      <Button variant="ghost" size="sm" onClick={() => handleStatusChange(sub.id, 'ACTIVE')}>
                        Resume
                      </Button>
                    )}
                    {sub.status !== 'CANCELLED' && (
                      <Button variant="ghost" size="sm" onClick={() => handleStatusChange(sub.id, 'CANCELLED')}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              ))}

              {deals.map((d) => {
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
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
