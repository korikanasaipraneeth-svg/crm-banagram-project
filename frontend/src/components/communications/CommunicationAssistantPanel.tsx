import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Send,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Mail,
  MessageCircle,
  MessageSquare,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { commIntelligenceApi, CommChannel, ReplyTone } from '../../services/phase4bApi';
import { appToast } from '../../context/ToastContext';

export const CommunicationAssistantPanel: React.FC = () => {
  const [channelStatus, setChannelStatus] = useState<any>(null);
  const [channel, setChannel] = useState<CommChannel>('email');
  const [threadKey, setThreadKey] = useState('default-thread');
  const [recipient, setRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [tone, setTone] = useState<ReplyTone>('professional');
  const [messageContext, setMessageContext] = useState('');

  const [insight, setInsight] = useState<any>(null);
  const [drafts, setDrafts] = useState<any[]>([]);
  const [activeDraftBody, setActiveDraftBody] = useState<Record<string, string>>({});
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const loadInitial = async () => {
    try {
      const [statusRes, draftsRes] = await Promise.all([
        commIntelligenceApi.getChannelStatus(),
        commIntelligenceApi.listDrafts(channel),
      ]);
      setChannelStatus(statusRes.data);
      setDrafts(draftsRes.data || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadInitial();
  }, [channel]);

  const inlineMessages = messageContext.trim()
    ? [{ sender: recipient || 'Customer', body: messageContext.trim(), timestamp: new Date().toISOString() }]
    : undefined;

  const handleSummarize = async () => {
    setBusy('summarize');
    try {
      const res = await commIntelligenceApi.summarize({
        channel,
        threadKey: threadKey.trim() || 'default-thread',
        inlineMessages,
      });
      setInsight(res.data?.insight);
      appToast.success(res.data?.aiAvailable ? 'Conversation summarized' : 'Deterministic summary & signals ready (AI provider unconfigured)');
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to summarize conversation');
    } finally {
      setBusy(null);
    }
  };

  const handleGenerateDraft = async () => {
    setBusy('draft');
    try {
      const res = await commIntelligenceApi.generateDraft({
        channel,
        threadKey: threadKey.trim() || 'default-thread',
        recipient: recipient.trim() || undefined,
        subject: subject.trim() || undefined,
        tone,
        inlineMessages,
      });
      appToast.success('Reply draft created (requires approval before sending)');
      await loadInitial();
      const d = res.data?.draft;
      if (d) {
        setActiveDraftBody((prev) => ({ ...prev, [d.id]: d.edited_body || d.draft_body }));
      }
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to generate draft');
    } finally {
      setBusy(null);
    }
  };

  const handleGenerateFollowUps = async () => {
    setBusy('followup');
    try {
      const res = await commIntelligenceApi.generateFollowUps({
        channel,
        threadKey: threadKey.trim() || 'default-thread',
      });
      setFollowUps(res.data?.recommendations || []);
      appToast.success('Follow-up recommendations updated');
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to generate follow-ups');
    } finally {
      setBusy(null);
    }
  };

  const handleDraftAction = async (draftId: string, action?: 'REVIEW' | 'APPROVE') => {
    setBusy(draftId);
    try {
      await commIntelligenceApi.updateDraft(draftId, {
        editedBody: activeDraftBody[draftId],
        action,
      });
      appToast.success(action ? `Draft marked ${action}` : 'Draft edits saved');
      await loadInitial();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to update draft');
    } finally {
      setBusy(null);
    }
  };

  const handleDeliverDraft = async (draftId: string) => {
    setBusy(`deliver-${draftId}`);
    try {
      const res = await commIntelligenceApi.deliverDraft(draftId, `ui-${draftId}-${Date.now()}`);
      const status = res.data?.draft?.status;
      if (status === 'SENT') {
        appToast.success('Message delivered successfully');
      } else {
        appToast.info(res.data?.draft?.delivery_error || `Delivery status: ${status}`);
      }
      await loadInitial();
    } catch (err: any) {
      appToast.error(err?.message || 'Delivery failed');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Channel Status Banner */}
      {channelStatus && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {[
            { key: 'email', label: 'Email', icon: Mail, info: channelStatus.email },
            { key: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, info: channelStatus.whatsapp },
            { key: 'instagram', label: 'Instagram', icon: MessageSquare, info: channelStatus.instagram },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.key}
                onClick={() => setChannel(c.key as CommChannel)}
                className={`p-3 rounded-xl border cursor-pointer transition-colors ${
                  channel === c.key
                    ? 'border-cyan-500 bg-cyan-50/40 dark:bg-cyan-950/20'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-white">
                  <span className="flex items-center gap-1.5"><Icon className="w-3.5 h-3.5 text-cyan-500" /> {c.label}</span>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-full border ${
                      c.info?.deliveryStatus === 'READY'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                        : c.info?.deliveryStatus === 'NOT_CONFIGURED'
                        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                        : c.info?.deliveryStatus === 'NOT_IMPLEMENTED'
                        ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
                        : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {c.info?.deliveryStatus}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {c.info?.notes || (c.info?.outboundConfigured ? 'Inbound + Outbound SMTP ready' : 'Inbound active; Outbound SMTP unconfigured (Draft-only)')}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Conversation Context & Controls */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block font-medium mb-1">Channel</label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as CommChannel)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="email">Email</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="instagram">Instagram</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Thread / Conversation ID</label>
            <input
              value={threadKey}
              onChange={(e) => setThreadKey(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Recipient</label>
            <input
              value={recipient}
              placeholder={channel === 'email' ? 'client@company.com' : '+15550199'}
              onChange={(e) => setRecipient(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Reply Tone</label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as ReplyTone)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="professional">Professional</option>
              <option value="friendly">Friendly</option>
              <option value="concise">Concise</option>
              <option value="follow_up">Follow-up</option>
              <option value="clarification">Clarification</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-medium mb-1">Subject / Topic</label>
            <input
              value={subject}
              placeholder="Pricing & Onboarding Timeline"
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Customer Message Context (Optional)</label>
            <input
              value={messageContext}
              placeholder="Paste latest customer message if not yet synced..."
              onChange={(e) => setMessageContext(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleSummarize}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {busy === 'summarize' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            Summarize & Analyze Intent
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleGenerateDraft}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold"
          >
            {busy === 'draft' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Generate AI Reply Draft
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleGenerateFollowUps}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Suggest Follow-Ups
          </button>
        </div>
      </div>

      {/* Insight Summary, Intent & Sentiment */}
      {insight && (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-slate-900 dark:text-white">Conversation Summary & Signals</span>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300 font-semibold">
                Intent: {insight.user_corrected_intent || insight.intent}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-semibold">
                Sentiment: {insight.user_corrected_sentiment || insight.sentiment}
              </span>
            </div>
          </div>
          {insight.summary?.aiAvailable === false && (
            <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> {insight.summary.unavailableReason}
            </div>
          )}
          <p className="text-slate-700 dark:text-slate-300">{insight.summary?.mainRequest}</p>
          <div className="text-[11px] text-slate-400">
            Generated: {new Date(insight.generated_at).toLocaleString()} • Sources: {(insight.source_refs || []).length}
          </div>
        </div>
      )}

      {/* Reply Drafts with Approval Lifecycle */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Reply Drafts (Approval Required Before Sending)</h3>
        {drafts.length === 0 ? (
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-400">
            No reply drafts for {channel} yet.
          </div>
        ) : (
          drafts.map((d) => (
            <div key={d.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-slate-900 dark:text-white">
                  {d.subject || '(No Subject)'} • <span className="text-slate-500">{d.recipient || 'No recipient'}</span>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full border font-mono font-bold text-[10px] uppercase tracking-wide ${
                    d.status === 'APPROVED' || d.status === 'SENT'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                      : d.status === 'REVIEWED'
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800'
                      : d.status === 'DRAFT'
                      ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                      : d.status === 'FAILED' || d.status === 'DELIVERY_UNAVAILABLE'
                      ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
                      : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                  }`}
                >
                  {d.status}
                </span>
              </div>
              <textarea
                rows={3}
                disabled={d.status === 'SENT'}
                value={activeDraftBody[d.id] ?? d.edited_body ?? d.draft_body}
                onChange={(e) => setActiveDraftBody((prev) => ({ ...prev, [d.id]: e.target.value }))}
                className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
              {d.delivery_error && (
                <div className="text-amber-600 dark:text-amber-400 text-[11px]">{d.delivery_error}</div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">Tone: {d.tone} • Sources: {(d.source_refs || []).length}</span>
                {d.status !== 'SENT' && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDraftAction(d.id)}
                      className="px-3 py-1 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-semibold transition-colors"
                    >
                      Save Edit
                    </button>
                    {d.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => handleDraftAction(d.id, 'REVIEW')}
                        className="px-3 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/40 dark:hover:bg-sky-900/50 text-sky-700 dark:text-sky-300 font-semibold transition-colors"
                      >
                        Mark Reviewed
                      </button>
                    )}
                    {d.status !== 'APPROVED' && (
                      <button type="button" onClick={() => handleDraftAction(d.id, 'APPROVE')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white">
                        <ShieldCheck className="w-3 h-3" /> Approve
                      </button>
                    )}
                    {d.status === 'APPROVED' || d.status === 'FAILED' || d.status === 'DELIVERY_UNAVAILABLE' ? (
                      <button type="button" onClick={() => handleDeliverDraft(d.id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-600 text-white">
                        <Send className="w-3 h-3" /> {d.retry_count > 0 ? 'Retry Send' : 'Send Approved'}
                      </button>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Follow-Up Recommendations */}
      {followUps.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Follow-Up Recommendations</h3>
          {followUps.map((f) => (
            <div key={f.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">{f.action_title} ({f.priority})</div>
                <div className="text-slate-500">{f.reason}</div>
              </div>
              {f.status === 'PENDING' && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      await commIntelligenceApi.actOnFollowUp(f.id, 'ACCEPT');
                      appToast.success('Follow-up accepted');
                      handleGenerateFollowUps();
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 text-white"
                  >
                    <CheckCircle2 className="w-3 h-3" /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await commIntelligenceApi.actOnFollowUp(f.id, 'DISMISS');
                      handleGenerateFollowUps();
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700"
                  >
                    <XCircle className="w-3 h-3" /> Dismiss
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
