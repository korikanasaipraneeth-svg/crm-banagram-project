import React, { useCallback, useEffect, useState } from 'react';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { MessageCircle, RefreshCw, Send } from 'lucide-react';

interface WhatsAppMessage {
  id: string;
  contact_name: string;
  phone_number: string;
  direction: string;
  template_name?: string | null;
  body: string;
  status: string;
  sent_by?: string | null;
  created_at: string;
}

const TEMPLATES = [
  { name: 'welcome_onboarding', text: 'Hello! Welcome to our platform. Let us know when you are ready for your kickoff call.' },
  { name: 'quote_followup', text: 'Hi! Checking in on the commercial quotation we shared. Happy to answer any questions.' },
  { name: 'renewal_reminder', text: 'Friendly reminder: your subscription renewal is coming up this month.' },
];

export const WhatsAppPage: React.FC = () => {
  const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({
    customerId: '',
    contactName: '',
    phoneNumber: '',
    templateName: '',
    body: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, cRes] = await Promise.all([
        fetch('/api/v1/marketing/whatsapp', { headers: authApi.getAuthHeaders() }),
        fetch('/api/v1/customers', { headers: authApi.getAuthHeaders() }),
      ]);
      const [mJson, cJson] = await Promise.all([
        mRes.json().catch(() => ({})),
        cRes.json().catch(() => ({})),
      ]);
      setMessages(Array.isArray(mJson?.data) ? mJson.data : []);
      setCustomers(Array.isArray(cJson?.data) ? cJson.data : []);
    } catch {
      appToast.error('Failed to load WhatsApp messages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.phoneNumber.trim() || !form.body.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch('/api/v1/marketing/whatsapp', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify(form),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || 'Send failed.');
      appToast.success('WhatsApp message logged & queued.');
      setForm({ customerId: '', contactName: '', phoneNumber: '', templateName: '', body: '' });
      await loadData();
    } catch (err: any) {
      appToast.error(err?.message || 'Could not send WhatsApp message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            WhatsApp Business Console
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Send approved WhatsApp templates and direct messages to CRM customers.
          </p>
        </div>
        <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadData}>
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
        {/* Composer */}
        <form onSubmit={handleSend} className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-emerald-500" />
            <span>Send WhatsApp Message</span>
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
                  contactName: c ? c.company || c.name : form.contactName,
                  phoneNumber: c?.phone || form.phoneNumber,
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
            <label className="block font-semibold mb-1">Contact Name *</label>
            <input
              required
              value={form.contactName}
              onChange={(e) => setForm({ ...form, contactName: e.target.value })}
              placeholder="e.g., Acme Corp"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Phone Number (E.164) *</label>
            <input
              required
              value={form.phoneNumber}
              onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
              placeholder="+1 555 0199"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Template Quick-Fill</label>
            <select
              value={form.templateName}
              onChange={(e) => {
                const tpl = TEMPLATES.find((t) => t.name === e.target.value);
                setForm({ ...form, templateName: e.target.value, body: tpl ? tpl.text : form.body });
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
            >
              <option value="">-- Custom Message --</option>
              {TEMPLATES.map((t) => (
                <option key={t.name} value={t.name}>{t.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Message Body *</label>
            <textarea
              required
              rows={3}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
            />
          </div>
          <Button type="submit" variant="primary" size="sm" disabled={sending} icon={<Send className="w-3.5 h-3.5" />}>
            {sending ? 'Sending...' : 'Send WhatsApp'}
          </Button>
        </form>

        {/* Message History */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Message Log ({messages.length})
          </h3>
          {loading ? (
            <div className="py-10 text-center text-slate-500">Loading WhatsApp history...</div>
          ) : messages.length === 0 ? (
            <div className="py-10 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              No WhatsApp messages sent yet.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[480px] overflow-y-auto">
              {messages.map((m) => (
                <div key={m.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/70 dark:bg-surface-dark-subtle/40 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">{m.contact_name} ({m.phone_number})</span>
                    <div className="flex items-center gap-1.5">
                      {m.template_name && <Badge variant="neutral" size="sm">{m.template_name}</Badge>}
                      <Badge variant="success" size="sm">{m.status}</Badge>
                    </div>
                  </div>
                  <p className="text-slate-700 dark:text-slate-200">{m.body}</p>
                  <div className="text-[10px] text-slate-400">
                    {m.sent_by || 'System'} &bull; {new Date(m.created_at).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
