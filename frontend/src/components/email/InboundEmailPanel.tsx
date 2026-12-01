import React, { useEffect, useState } from 'react';
import { Mail, Plus, RefreshCw, AlertTriangle, CheckCircle2, Copy, ShieldCheck, XCircle } from 'lucide-react';
import { inboundEmailApi, InboundEmailAccount, InboundEmailMessage, InboundEmailFailure } from '../../services/phase3bApi';
import { useAuth } from '../../context/AuthContext';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

export const InboundEmailPanel: React.FC = () => {
  const { tenantId, currentUser } = useAuth();
  const [accounts, setAccounts] = useState<InboundEmailAccount[]>([]);
  const [messages, setMessages] = useState<InboundEmailMessage[]>([]);
  const [failures, setFailures] = useState<InboundEmailFailure[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newSecretBanner, setNewSecretBanner] = useState<{ id: string; secret: string } | null>(null);

  const [name, setName] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [provider, setProvider] = useState<'webhook' | 'imap_relay' | 'sendgrid' | 'mailgun' | 'postmark'>('webhook');
  const [autoCreateLead, setAutoCreateLead] = useState(true);

  const canManage = ['Platform Admin', 'Org Admin', 'Regional Manager', 'Department Head', 'Sales Manager'].includes(currentUser?.role || '');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [acctRes, msgRes] = await Promise.all([
        inboundEmailApi.listAccounts(),
        inboundEmailApi.listMessages({ limit: 40 }),
      ]);
      setAccounts(acctRes.data || []);
      setMessages(msgRes.data || []);
      if (canManage) {
        const failRes = await inboundEmailApi.listFailures();
        setFailures(failRes.data || []);
      }
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to load inbound email data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await inboundEmailApi.createAccount({
        name,
        emailAddress,
        provider,
        autoCreateLead,
        defaultLeadSource: 'Inbound Email',
      });
      if (res.data.webhookSecret) {
        setNewSecretBanner({ id: res.data.id, secret: res.data.webhookSecret });
      }
      setShowNewModal(false);
      setName('');
      setEmailAddress('');
      appToast.success('Inbound email account configured.');
      loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to create mailbox.');
    }
  };

  const handleRetry = async (id: string) => {
    try {
      await inboundEmailApi.retryFailure(id);
      appToast.success('Email re-ingested successfully.');
      loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Retry failed.');
    }
  };

  const handleIgnore = async (id: string) => {
    try {
      await inboundEmailApi.ignoreFailure(id);
      appToast.success('Failure marked as ignored.');
      loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to ignore.');
    }
  };

  return (
    <div className="space-y-6">
      {newSecretBanner && (
        <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Webhook Secret Created (shown once)
            </div>
            <div className="text-slate-600 dark:text-slate-300 mt-1 font-mono break-all">
              Account: {newSecretBanner.id} &bull; Secret: <strong>{newSecretBanner.secret}</strong>
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setNewSecretBanner(null)}>Dismiss</Button>
        </div>
      )}

      {/* Mailbox Accounts */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
              Configured Inbound Mailboxes ({accounts.length})
            </h3>
            <p className="text-xs text-slate-500">
              Incoming emails automatically thread onto existing Leads/Contacts or create new Leads.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadAll}>
              Refresh
            </Button>
            {canManage && (
              <Button variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setShowNewModal(true)}>
                Add Mailbox
              </Button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="text-xs text-slate-500 py-4">Loading inbound email mailboxes...</div>
        ) : accounts.length === 0 ? (
          <div className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
            No inbound email accounts configured yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {accounts.map((acc) => {
              const webhookUrl = `${window.location.origin}/api/v1/email/inbound/webhook/${tenantId}/${acc.id}`;
              return (
                <div key={acc.id} className="p-4 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/70 dark:bg-surface-dark-subtle space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Mail className="w-4 h-4 text-brand-blue" /> {acc.name}
                    </div>
                    <Badge variant={acc.isActive ? 'success' : 'neutral'} size="sm">
                      {acc.isActive ? 'Active' : 'Paused'}
                    </Badge>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    Address: <strong>{acc.emailAddress}</strong> &bull; Provider: <span className="uppercase">{acc.provider}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 flex items-center justify-between gap-2 bg-white dark:bg-surface-dark px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-border-dark">
                    <span className="truncate font-mono">{webhookUrl}</span>
                    <button
                      type="button"
                      onClick={() => { navigator.clipboard?.writeText(webhookUrl); appToast.success('Webhook URL copied'); }}
                      className="text-brand-blue hover:underline shrink-0 flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span>Auto-create Lead: <strong>{acc.autoCreateLead ? 'Yes' : 'No'}</strong></span>
                    <span>Secret: <span className="font-mono">{acc.webhookSecretMasked}</span></span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Inbound Email Thread Inbox */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm p-5 space-y-4">
        <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
          Inbound Email Conversation History ({messages.length})
        </h3>
        {messages.length === 0 ? (
          <div className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
            No inbound emails ingested yet.
          </div>
        ) : (
          <div className="space-y-3 text-xs">
            {messages.map((m) => (
              <div key={m.id} className="p-4 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-slate-900 dark:text-white">{m.subject}</div>
                  <div className="flex items-center gap-2">
                    {m.entityType && m.entityId && (
                      <Badge variant="info" size="sm">
                        Linked: {m.entityType.toUpperCase()} ({m.entityId})
                      </Badge>
                    )}
                    <Badge variant="success" size="sm">{m.status}</Badge>
                  </div>
                </div>
                <div className="text-[11px] text-slate-500">
                  From: <strong className="text-slate-700 dark:text-slate-300">{m.fromName ? `${m.fromName} <${m.fromEmail}>` : m.fromEmail}</strong>
                  {' '}&bull; {new Date(m.receivedAt).toLocaleString()}
                  {m.attachmentIds.length > 0 && ` • ${m.attachmentIds.length} attachment(s)`}
                </div>
                <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap line-clamp-3 pt-1">
                  {m.bodyText}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Failed Ingestion Review Queue */}
      {canManage && failures.length > 0 && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-700/50 bg-white dark:bg-surface-dark shadow-sm p-5 space-y-3">
          <h3 className="text-base font-bold font-heading text-amber-700 dark:text-amber-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Ingestion Failure Queue ({failures.filter((f) => f.status === 'PENDING_REVIEW').length} pending)
          </h3>
          <div className="space-y-2 text-xs">
            {failures.map((f) => (
              <div key={f.id} className="p-3 rounded-xl border border-slate-200 dark:border-border-dark flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{f.subject || '(No Subject)'} — {f.fromEmail || 'Unknown sender'}</div>
                  <div className="text-rose-600 dark:text-rose-400 text-[11px]">{f.errorMessage} (Retries: {f.retryCount})</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={f.status === 'RESOLVED' ? 'success' : f.status === 'IGNORED' ? 'neutral' : 'warning'} size="sm">
                    {f.status}
                  </Badge>
                  {f.status === 'PENDING_REVIEW' && (
                    <>
                      <Button size="sm" variant="secondary" icon={<CheckCircle2 className="w-3.5 h-3.5" />} onClick={() => handleRetry(f.id)}>
                        Retry
                      </Button>
                      <Button size="sm" variant="ghost" icon={<XCircle className="w-3.5 h-3.5" />} onClick={() => handleIgnore(f.id)}>
                        Ignore
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Mailbox Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Configure Inbound Email Account</h3>
            <form onSubmit={handleCreateAccount} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1 text-slate-600 dark:text-slate-300">Mailbox Name *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Enterprise Sales Inbox" className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white" />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-slate-600 dark:text-slate-300">Email Address *</label>
                <input required type="email" value={emailAddress} onChange={(e) => setEmailAddress(e.target.value)} placeholder="sales@company.com" className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white" />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-slate-600 dark:text-slate-300">Integration Mode</label>
                <select value={provider} onChange={(e) => setProvider(e.target.value as any)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white">
                  <option value="webhook">Signed Provider Webhook (HMAC-SHA256)</option>
                  <option value="sendgrid">SendGrid Inbound Parse</option>
                  <option value="mailgun">Mailgun Route</option>
                  <option value="postmark">Postmark Inbound</option>
                  <option value="imap_relay">IMAP Relay</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <input type="checkbox" checked={autoCreateLead} onChange={(e) => setAutoCreateLead(e.target.checked)} />
                Auto-create CRM Lead when sender is unknown
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setShowNewModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary">Create Mailbox</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
