import React, { useCallback, useEffect, useState } from 'react';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Mail, Plus, RefreshCw, Send, X } from 'lucide-react';

interface EmailCampaign {
  id: string;
  name: string;
  subject: string;
  segment: string;
  body: string;
  status: string;
  recipients_count: number;
  sent_count: number;
  opened_count: number;
  created_at: string;
}

export const EmailMarketingPage: React.FC = () => {
  const [campaigns, setCampaigns] = useState<EmailCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    subject: '',
    segment: 'ALL_LEADS',
    body: '',
  });

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/marketing/campaigns', { headers: authApi.getAuthHeaders() });
      const json = await res.json().catch(() => ({}));
      setCampaigns(Array.isArray(json?.data) ? json.data : []);
    } catch {
      appToast.error('Failed to load email campaigns.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/marketing/campaigns', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify(form),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || 'Create failed.');
      appToast.success('Campaign created.');
      setShowModal(false);
      setForm({ name: '', subject: '', segment: 'ALL_LEADS', body: '' });
      await loadCampaigns();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to create campaign.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSend = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/marketing/campaigns/${encodeURIComponent(id)}/send`, {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || 'Dispatch failed.');
      appToast.success(`Campaign dispatched to ${json.data?.recipients_count ?? 0} recipient(s).`);
      await loadCampaigns();
    } catch (err: any) {
      appToast.error(err?.message || 'Could not dispatch campaign.');
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Email Marketing Campaigns
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Build segmented email blasts for CRM Leads and Customer accounts with live dispatch counts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadCampaigns}>
            Refresh
          </Button>
          <Button variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setShowModal(true)}>
            New Campaign
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 shadow-sm space-y-3 text-xs">
        {loading ? (
          <div className="py-10 text-center text-slate-500">Loading campaigns...</div>
        ) : campaigns.length === 0 ? (
          <div className="py-10 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
            No email campaigns yet. Create your first campaign to reach Leads or Customers.
          </div>
        ) : (
          campaigns.map((cmp) => (
            <div key={cmp.id} className="p-4 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/70 dark:bg-surface-dark-subtle/40 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Mail className="w-4 h-4 text-brand-blue" />
                  <span>{cmp.name}</span>
                  <Badge variant={cmp.status === 'SENT' ? 'success' : 'warning'} size="sm">{cmp.status}</Badge>
                </div>
                <div className="text-slate-600 dark:text-slate-300">Subject: <strong>{cmp.subject}</strong> &bull; Segment: {cmp.segment}</div>
                <div className="text-[11px] text-slate-400">
                  Sent: {cmp.sent_count} &bull; Recipients: {cmp.recipients_count} &bull; Created {new Date(cmp.created_at).toLocaleDateString()}
                </div>
              </div>
              {cmp.status !== 'SENT' && (
                <Button size="sm" variant="primary" icon={<Send className="w-3.5 h-3.5" />} onClick={() => handleSend(cmp.id)}>
                  Send Now
                </Button>
              )}
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">New Email Campaign</h3>
              <button type="button" onClick={() => setShowModal(false)} aria-label="Close modal"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Campaign Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Subject Line *</label>
                <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Audience Segment</label>
                <select value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle">
                  <option value="ALL_LEADS">All CRM Leads</option>
                  <option value="CUSTOMERS">Active Customers</option>
                  <option value="CUSTOMERS_AND_CLIENTS">All Customers &amp; Clients (Combined)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Email Body *</label>
                <textarea required rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle" />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm" disabled={submitting}>{submitting ? 'Creating...' : 'Create Campaign'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
