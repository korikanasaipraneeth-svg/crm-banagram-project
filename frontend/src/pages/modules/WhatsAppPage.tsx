import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { authApi } from '../../services/authApi';
import { useAuth } from '../../context/AuthContext';
import { appToast } from '../../context/ToastContext';
import { useCRMEventListener, useCRMRealtime } from '../../services/realtimeClient';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  CheckCheck,
  Clock,
  Copy,
  ExternalLink,
  Megaphone,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  Smartphone,
  X,
} from 'lucide-react';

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

interface ConversationThread {
  phone: string;
  contactName: string;
  lastMessage: WhatsAppMessage;
  messages: WhatsAppMessage[];
}

const TEMPLATES = [
  {
    name: 'welcome_onboarding',
    text: 'Hello! Welcome to our platform. Let us know when you are ready for your kickoff call.',
  },
  {
    name: 'quote_followup',
    text: 'Hi! Checking in on the commercial quotation we shared. Happy to answer any questions.',
  },
  {
    name: 'renewal_reminder',
    text: 'Friendly reminder: your subscription renewal is coming up this month.',
  },
];

function normalizePhone(phone: string): string {
  return String(phone || '').replace(/[^\d]/g, '');
}

export const WhatsAppPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { isConnected } = useCRMRealtime();
  const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [showNewChat, setShowNewChat] = useState(false);
  const [composerMode, setComposerMode] = useState<'OUTBOUND' | 'INBOUND'>('OUTBOUND');
  const [replyText, setReplyText] = useState('');
  const [templateName, setTemplateName] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const bizPhoneKey = `arsp_wa_business_number_${currentUser?.id || 'default'}`;
  const skipPromptKey = `arsp_wa_prompt_skipped_${currentUser?.id || 'default'}`;
  const [businessPhone, setBusinessPhone] = useState<string>(() => {
    try {
      return localStorage.getItem(bizPhoneKey) || (currentUser as any)?.phone || '';
    } catch {
      return (currentUser as any)?.phone || '';
    }
  });
  const [editingBizPhone, setEditingBizPhone] = useState(false);
  const [bizPhoneCountryCode, setBizPhoneCountryCode] = useState('+91');
  const [bizPhoneDraft, setBizPhoneDraft] = useState(businessPhone);
  const [showMobilePrompt, setShowMobilePrompt] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(bizPhoneKey) || (currentUser as any)?.phone || '';
      const skipped = sessionStorage.getItem(skipPromptKey) === '1';
      return !saved && !skipped;
    } catch {
      return false;
    }
  });

  const [newChatForm, setNewChatForm] = useState({
    customerId: '',
    contactName: '',
    phoneNumber: '',
    body: '',
  });
  const [waConfig, setWaConfig] = useState<any>(null);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [configForm, setConfigForm] = useState({
    phoneNumberId: '',
    wabaId: '',
    accessToken: '',
    verifyToken: '',
  });
  const [savingConfig, setSavingConfig] = useState(false);
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastForm, setBroadcastForm] = useState({
    templateName: TEMPLATES[0].name,
    body: TEMPLATES[0].text,
    phonesRaw: '',
  });
  const [broadcasting, setBroadcasting] = useState(false);
  const [broadcastResult, setBroadcastResult] = useState<any>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, cRes, cfgRes] = await Promise.all([
        fetch('/api/v1/marketing/whatsapp', { headers: authApi.getAuthHeaders() }),
        fetch('/api/v1/customers/accounts?limit=200', { headers: authApi.getAuthHeaders() }),
        fetch('/api/v1/marketing/whatsapp/config', { headers: authApi.getAuthHeaders() }),
      ]);
      const [mJson, cJson, cfgJson] = await Promise.all([
        mRes.json().catch(() => ({})),
        cRes.json().catch(() => ({})),
        cfgRes.json().catch(() => ({})),
      ]);
      if (!mRes.ok) {
        appToast.error(mJson?.message || `Failed to load WhatsApp messages (HTTP ${mRes.status}).`);
      }
      const rows: WhatsAppMessage[] = Array.isArray(mJson?.data) ? mJson.data : [];
      setMessages(rows);
      const custRows = Array.isArray(cJson?.data)
        ? cJson.data
        : Array.isArray(cJson?.accounts)
        ? cJson.accounts
        : [];
      setCustomers(custRows);
      if (cfgJson?.data) {
        setWaConfig(cfgJson.data);
        setConfigForm((prev) => ({
          ...prev,
          phoneNumberId: cfgJson.data.phoneNumberId || prev.phoneNumberId,
          wabaId: cfgJson.data.wabaId || prev.wabaId,
          verifyToken: cfgJson.data.verifyToken || prev.verifyToken,
        }));
      }
      if (rows.length > 0) {
        setSelectedPhone((prev) => prev || rows[0].phone_number);
      }
    } catch {
      appToast.error('Failed to load WhatsApp messages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time SSE listener: append new inbound/outbound messages & update statuses live
  useCRMEventListener(['WHATSAPP_MESSAGE_CREATED', 'WHATSAPP_MESSAGE_STATUS', '*'], (event) => {
    const payload = (event?.data || event) as any;
    const msg: WhatsAppMessage | undefined = payload?.message;
    if (!msg || !msg.id) return;

    if (event.type === 'WHATSAPP_MESSAGE_CREATED' || payload?.type === 'WHATSAPP_MESSAGE_CREATED') {
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [msg, ...prev]));
    } else if (
      event.type === 'WHATSAPP_MESSAGE_STATUS' ||
      payload?.type === 'WHATSAPP_MESSAGE_STATUS'
    ) {
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, status: msg.status } : m)));
    }
  });

  const threads = useMemo<ConversationThread[]>(() => {
    const map = new Map<string, ConversationThread>();
    const sortedAsc = [...messages].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    for (const msg of sortedAsc) {
      const key = normalizePhone(msg.phone_number) || msg.phone_number;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          phone: msg.phone_number,
          contactName: msg.contact_name || msg.phone_number,
          lastMessage: msg,
          messages: [msg],
        });
      } else {
        existing.messages.push(msg);
        existing.lastMessage = msg;
        if (msg.contact_name && msg.contact_name !== msg.phone_number) {
          existing.contactName = msg.contact_name;
        }
      }
    }
    const q = searchQuery.trim().toLowerCase();
    return Array.from(map.values())
      .filter((t) =>
        !q
          ? true
          : t.contactName.toLowerCase().includes(q) ||
            t.phone.toLowerCase().includes(q) ||
            t.lastMessage.body.toLowerCase().includes(q)
      )
      .sort(
        (a, b) =>
          new Date(b.lastMessage.created_at).getTime() -
          new Date(a.lastMessage.created_at).getTime()
      );
  }, [messages, searchQuery]);

  const activeThread = useMemo(
    () =>
      threads.find(
        (t) =>
          t.phone === selectedPhone ||
          (selectedPhone && normalizePhone(t.phone) === normalizePhone(selectedPhone))
      ) || threads[0] || null,
    [threads, selectedPhone]
  );

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length]);

  const saveBusinessPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawDraft = bizPhoneDraft.trim();
    if (!rawDraft) {
      appToast.warning('Please enter your mobile / WhatsApp number.');
      return;
    }
    const cleaned = rawDraft.startsWith('+') ? rawDraft : `${bizPhoneCountryCode} ${rawDraft}`;
    setBusinessPhone(cleaned);
    try {
      localStorage.setItem(bizPhoneKey, cleaned);
    } catch {}
    await fetch('/api/v1/auth/profile', {
      method: 'PUT',
      headers: authApi.getAuthHeaders(),
      body: JSON.stringify({ phone: cleaned }),
    }).catch(() => {});
    setEditingBizPhone(false);
    setShowMobilePrompt(false);
    appToast.success('WhatsApp mobile number linked to your account.');
  };

  const dismissMobilePrompt = () => {
    try {
      sessionStorage.setItem(skipPromptKey, '1');
    } catch {}
    setShowMobilePrompt(false);
  };

  const buildWaDirectUrl = (phone: string, text: string): string | null => {
    const digits = normalizePhone(phone);
    if (!digits) return null;
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  };

  const openWaDirect = (phone: string, text: string, preOpenedTab?: Window | null) => {
    const url = buildWaDirectUrl(phone, text);
    if (!url) {
      if (preOpenedTab && !preOpenedTab.closed) preOpenedTab.close();
      return false;
    }
    if (preOpenedTab && !preOpenedTab.closed) {
      preOpenedTab.location.href = url;
      return true;
    }
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    return Boolean(opened);
  };

  const handleSendInThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim() || sending) return;
    const useDirectWa = composerMode === 'OUTBOUND' && !waConfig?.configured;
    const preOpenedTab = useDirectWa ? window.open('about:blank', '_blank') : null;
    setSending(true);
    try {
      if (composerMode === 'OUTBOUND') {
        const res = await fetch('/api/v1/marketing/whatsapp', {
          method: 'POST',
          headers: authApi.getAuthHeaders(),
          body: JSON.stringify({
            contactName: activeThread.contactName,
            phoneNumber: activeThread.phone,
            templateName: templateName || undefined,
            body: replyText.trim(),
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
          if (preOpenedTab && !preOpenedTab.closed) preOpenedTab.close();
          throw new Error(json.message || 'Send failed.');
        }
        if (json.data) {
          setMessages((prev) =>
            prev.some((m) => m.id === json.data.id) ? prev : [json.data, ...prev]
          );
        }
        if (waConfig?.configured) {
          if (json.data?.metaDelivered) {
            appToast.success('Delivered via Meta WhatsApp Cloud API.');
          } else {
            appToast.error(json.data?.metaError || 'Meta Cloud API delivery failed.');
          }
        } else {
          const opened = openWaDirect(activeThread.phone, replyText.trim(), preOpenedTab);
          appToast.success(opened ? 'Logged & opened in WhatsApp.' : 'Logged in CRM. Allow popups or click Open WhatsApp.');
        }
      } else {
        const res = await fetch('/api/v1/marketing/whatsapp/inbound', {
          method: 'POST',
          headers: authApi.getAuthHeaders(),
          body: JSON.stringify({
            contactName: activeThread.contactName,
            phoneNumber: activeThread.phone,
            body: replyText.trim(),
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) throw new Error(json.message || 'Log reply failed.');
        if (json.data) {
          setMessages((prev) =>
            prev.some((m) => m.id === json.data.id) ? prev : [json.data, ...prev]
          );
        }
        appToast.success('Customer reply logged to live thread.');
      }
      setReplyText('');
      setTemplateName('');
    } catch (err: any) {
      if (preOpenedTab && !preOpenedTab.closed) preOpenedTab.close();
      appToast.error(err?.message || 'WhatsApp action failed.');
    } finally {
      setSending(false);
    }
  };

  const handleCreateChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChatForm.phoneNumber.trim() || !newChatForm.body.trim() || sending) return;
    const useDirectWa = !waConfig?.configured;
    const preOpenedTab = useDirectWa ? window.open('about:blank', '_blank') : null;
    setSending(true);
    try {
      const res = await fetch('/api/v1/marketing/whatsapp', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify(newChatForm),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        if (preOpenedTab && !preOpenedTab.closed) preOpenedTab.close();
        throw new Error(json.message || 'Send failed.');
      }
      if (json.data) {
        setMessages((prev) =>
          prev.some((m) => m.id === json.data.id) ? prev : [json.data, ...prev]
        );
      }
      if (waConfig?.configured) {
        if (json.data?.metaDelivered) {
          appToast.success('Started chat & delivered via Meta Cloud API.');
        } else {
          appToast.error(json.data?.metaError || 'Chat logged, but Meta Cloud API delivery failed.');
        }
      } else {
        const opened = openWaDirect(newChatForm.phoneNumber, newChatForm.body.trim(), preOpenedTab);
        appToast.success(opened ? 'Started WhatsApp chat & opened WhatsApp.' : 'Chat logged. Allow popups or click Open WhatsApp.');
      }
      setSelectedPhone(newChatForm.phoneNumber.trim());
      setNewChatForm({ customerId: '', contactName: '', phoneNumber: '', body: '' });
      setShowNewChat(false);
    } catch (err: any) {
      if (preOpenedTab && !preOpenedTab.closed) preOpenedTab.close();
      appToast.error(err?.message || 'Could not start WhatsApp chat.');
    } finally {
      setSending(false);
    }
  };

  const copyDirectLink = () => {
    if (!activeThread) return;
    const digits = normalizePhone(activeThread.phone);
    if (!digits) return;
    const link = `https://wa.me/${digits}`;
    navigator.clipboard?.writeText(link);
    appToast.success('Copied direct WhatsApp link.');
  };

  return (
    <div className="space-y-5 text-left">
      {/* Proactive Mobile / WhatsApp Number Onboarding Modal */}
      {showMobilePrompt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Link your WhatsApp mobile number"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <form
            onSubmit={saveBusinessPhone}
            className="w-full max-w-md rounded-2xl border border-emerald-500/30 bg-white dark:bg-surface-dark p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Enter Your Mobile Number
                </h2>
                <p className="text-slate-500 dark:text-slate-400">
                  Hi {currentUser?.name || 'there'} — link your WhatsApp / mobile number for direct chats and mobile login.
                </p>
              </div>
            </div>
            <div>
              <label htmlFor="wa-onboard-phone" className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Mobile / WhatsApp Number (with country code)
              </label>
              <div className="flex gap-2">
                <select
                  aria-label="Country code"
                  value={bizPhoneCountryCode}
                  onChange={(e) => setBizPhoneCountryCode(e.target.value)}
                  className="px-2.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="+91">IN +91</option>
                  <option value="+1">US/CA +1</option>
                  <option value="+44">UK +44</option>
                  <option value="+61">AU +61</option>
                  <option value="+971">UAE +971</option>
                  <option value="+65">SG +65</option>
                  <option value="+49">DE +49</option>
                  <option value="+81">JP +81</option>
                </select>
                <input
                  id="wa-onboard-phone"
                  type="tel"
                  required
                  autoFocus
                  value={bizPhoneDraft}
                  onChange={(e) => setBizPhoneDraft(e.target.value)}
                  placeholder="98765 43210"
                  className="flex-1 px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <Button type="button" variant="ghost" size="sm" onClick={dismissMobilePrompt}>
                Skip for now
              </Button>
              <Button type="submit" size="sm">
                Save &amp; Link Number
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Header & Zero-Cost Direct Connection Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <MessageCircle className="w-6 h-6 text-emerald-500" />
              WhatsApp Business Live Inbox
            </h1>
            <Badge variant={isConnected ? 'success' : 'info'}>
              {isConnected ? 'Realtime SSE Live' : 'Direct Sync'}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            100% free, zero-ban-risk direct WhatsApp Business integration with real-time team sync.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {editingBizPhone ? (
            <form onSubmit={saveBusinessPhone} className="flex items-center gap-1.5">
              <select
                aria-label="Country code"
                value={bizPhoneCountryCode}
                onChange={(e) => setBizPhoneCountryCode(e.target.value)}
                className="px-2 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark text-slate-900 dark:text-white"
              >
                <option value="+91">IN +91</option>
                <option value="+1">US/CA +1</option>
                <option value="+44">UK +44</option>
                <option value="+61">AU +61</option>
                <option value="+971">UAE +971</option>
                <option value="+65">SG +65</option>
                <option value="+49">DE +49</option>
                <option value="+81">JP +81</option>
              </select>
              <input
                type="text"
                value={bizPhoneDraft}
                onChange={(e) => setBizPhoneDraft(e.target.value)}
                placeholder="9876543210"
                aria-label="Your Business WhatsApp Number"
                className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark"
              />
              <Button type="submit" size="sm">Save</Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditingBizPhone(false)}>
                Cancel
              </Button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                const knownCodes = ['+971', '+91', '+44', '+61', '+65', '+49', '+81', '+1'];
                const matched = knownCodes.find((c) => businessPhone.startsWith(c));
                if (matched) {
                  setBizPhoneCountryCode(matched);
                  setBizPhoneDraft(businessPhone.slice(matched.length).trim());
                } else {
                  setBizPhoneDraft(businessPhone);
                }
                setEditingBizPhone(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-500/20 transition-colors"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{businessPhone ? `Linked: ${businessPhone}` : 'Link Business WhatsApp'}</span>
            </button>
          )}
          <Button
            variant="secondary"
            size="sm"
            icon={<Settings className="w-3.5 h-3.5" />}
            onClick={() => setShowConfigModal(true)}
          >
            {waConfig?.configured ? 'Meta API Connected' : 'Meta API Setup'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Megaphone className="w-3.5 h-3.5" />}
            onClick={() => {
              setBroadcastResult(null);
              setShowBroadcastModal(true);
            }}
          >
            Broadcast
          </Button>
          <Button
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setShowNewChat((v) => !v)}
          >
            New Chat
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            onClick={loadData}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* New Chat Drawer */}
      {showNewChat && (
        <form
          onSubmit={handleCreateChat}
          className="rounded-2xl border border-emerald-500/30 bg-white dark:bg-surface-dark p-5 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3 text-xs"
        >
          <div>
            <label className="block font-semibold mb-1">CRM Customer</label>
            <select
              value={newChatForm.customerId}
              onChange={(e) => {
                const c = customers.find((cu) => cu.id === e.target.value);
                setNewChatForm({
                  ...newChatForm,
                  customerId: e.target.value,
                  contactName: c ? c.company || c.name : newChatForm.contactName,
                  phoneNumber: c?.phone || newChatForm.phoneNumber,
                });
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
            >
              <option value="">-- Optional --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.company || c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Contact Name *</label>
            <input
              required
              value={newChatForm.contactName}
              onChange={(e) => setNewChatForm({ ...newChatForm, contactName: e.target.value })}
              placeholder="Acme Corp"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Phone (E.164) *</label>
            <input
              required
              value={newChatForm.phoneNumber}
              onChange={(e) => setNewChatForm({ ...newChatForm, phoneNumber: e.target.value })}
              placeholder="+14155550199"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
            />
          </div>
          <div className="flex flex-col justify-end gap-1.5">
            <label className="block font-semibold">Opening Message *</label>
            <div className="flex gap-2">
              <input
                required
                value={newChatForm.body}
                onChange={(e) => setNewChatForm({ ...newChatForm, body: e.target.value })}
                placeholder="Hi! Following up..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
              />
              <Button type="submit" size="sm" disabled={sending}>
                Send
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* Two-Pane Real-Time WhatsApp Inbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden min-h-[540px]">
        {/* Left Pane: Thread List */}
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-border-dark flex flex-col">
          <div className="p-3 border-b border-slate-200 dark:border-border-dark">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Search WhatsApp conversations"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search contacts or messages..."
                className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-border-dark max-h-[480px]">
            {loading && threads.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">Loading conversations...</div>
            ) : threads.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No WhatsApp chats yet. Click <strong>New Chat</strong> to message any customer.
              </div>
            ) : (
              threads.map((thread) => {
                const isSelected = activeThread?.phone === thread.phone;
                return (
                  <button
                    key={thread.phone}
                    type="button"
                    onClick={() => setSelectedPhone(thread.phone)}
                    className={`w-full text-left p-3.5 transition-colors flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-l-4 border-l-emerald-500'
                        : 'hover:bg-slate-50 dark:hover:bg-surface-dark-subtle'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-slate-900 dark:text-white truncate">
                        {thread.contactName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {thread.lastMessage.direction === 'INBOUND' ? 'Customer: ' : 'You: '}
                        {thread.lastMessage.body}
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {new Date(thread.lastMessage.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Live Chat Viewport */}
        <div className="lg:col-span-8 flex flex-col bg-slate-50/70 dark:bg-[#0B1628]/40">
          {!activeThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-slate-500">
              <MessageCircle className="w-10 h-10 text-emerald-500/40 mb-2" />
              <p className="font-semibold text-slate-700 dark:text-slate-300">
                Select a conversation or start a New Chat
              </p>
              <p className="mt-1 max-w-sm">
                Messages open directly in your linked WhatsApp Business app and sync in real time across your team.
              </p>
            </div>
          ) : (
            <>
              {/* Active Chat Header */}
              <div className="px-4 py-3 border-b border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {activeThread.contactName}
                    </span>
                    {(() => {
                      const lastInbound = [...activeThread.messages]
                        .reverse()
                        .find((m) => m.direction === 'INBOUND');
                      const within24h =
                        lastInbound &&
                        Date.now() - new Date(lastInbound.created_at).getTime() <= 24 * 60 * 60 * 1000;
                      return (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            within24h
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                          }`}
                        >
                          <Clock className="w-2.5 h-2.5" />
                          {within24h ? '24h Window Open' : 'Template Recommended'}
                        </span>
                      );
                    })()}
                  </div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                    <Phone className="w-3 h-3" />
                    <span>{activeThread.phone}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" icon={<Copy className="w-3.5 h-3.5" />} onClick={copyDirectLink}>
                    Copy wa.me
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<ExternalLink className="w-3.5 h-3.5" />}
                    onClick={() => openWaDirect(activeThread.phone, '')}
                  >
                    Open WhatsApp
                  </Button>
                </div>
              </div>

              {/* Message Bubbles */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[380px]">
                {activeThread.messages.map((m) => {
                  const isOutbound = m.direction !== 'INBOUND';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isOutbound ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs shadow-2xs ${
                          isOutbound
                            ? 'bg-emerald-600 text-white rounded-br-sm'
                            : 'bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark text-slate-800 dark:text-slate-100 rounded-bl-sm'
                        }`}
                      >
                        <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
                        <div
                          className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] ${
                            isOutbound ? 'text-emerald-100' : 'text-slate-400'
                          }`}
                        >
                          <span>
                            {new Date(m.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {isOutbound && (
                            <span className="inline-flex items-center gap-0.5 font-semibold">
                              <CheckCheck className="w-3 h-3" />
                              {m.status}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={chatEndRef} />
              </div>

              {/* Instant Reply Composer */}
              <form
                onSubmit={handleSendInThread}
                className="p-3 border-t border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setComposerMode('OUTBOUND')}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                        composerMode === 'OUTBOUND'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Send via WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => setComposerMode('INBOUND')}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                        composerMode === 'INBOUND'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Log Customer Reply
                    </button>
                  </div>

                  {composerMode === 'OUTBOUND' && (
                    <select
                      aria-label="Quick message template"
                      value={templateName}
                      onChange={(e) => {
                        const t = TEMPLATES.find((tpl) => tpl.name === e.target.value);
                        setTemplateName(e.target.value);
                        if (t) setReplyText(t.text);
                      }}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-[11px]"
                    >
                      <option value="">Quick Template...</option>
                      {TEMPLATES.map((t) => (
                        <option key={t.name} value={t.name}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={
                      composerMode === 'OUTBOUND'
                        ? 'Type message to send & open in WhatsApp...'
                        : 'Paste or type customer reply to log in real time...'
                    }
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                  <Button type="submit" disabled={sending || !replyText.trim()} icon={<Send className="w-3.5 h-3.5" />}>
                    {composerMode === 'OUTBOUND' ? 'Send & Open' : 'Log Reply'}
                  </Button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Meta Cloud API Setup Modal (ported from wacrm config flow) */}
      {showConfigModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Meta WhatsApp Cloud API Setup</h3>
              <button type="button" onClick={() => setShowConfigModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-500 dark:text-slate-400">
              Connect your official Meta WhatsApp Business Phone Number ID and Access Token for direct Cloud API delivery and webhook receipts.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingConfig(true);
                try {
                  const res = await fetch('/api/v1/marketing/whatsapp/config', {
                    method: 'POST',
                    headers: authApi.getAuthHeaders(),
                    body: JSON.stringify(configForm),
                  });
                  const json = await res.json().catch(() => ({}));
                  if (!res.ok || !json.success) throw new Error(json.message || 'Meta API verification failed.');
                  appToast.success('Meta WhatsApp Cloud API connected and verified.');
                  setShowConfigModal(false);
                  await loadData();
                } catch (err: any) {
                  appToast.error(err?.message || 'Failed to save Meta WhatsApp config.');
                } finally {
                  setSavingConfig(false);
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="block font-semibold mb-1">Phone Number ID *</label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  name="wa_phone_number_id"
                  pattern="[0-9]{6,30}"
                  title="Enter a valid numeric Meta Phone Number ID (not an email address)"
                  value={configForm.phoneNumberId}
                  onChange={(e) => setConfigForm({ ...configForm, phoneNumberId: e.target.value })}
                  placeholder="e.g. 109876543210987"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">WABA ID (Optional)</label>
                <input
                  type="text"
                  value={configForm.wabaId}
                  onChange={(e) => setConfigForm({ ...configForm, wabaId: e.target.value })}
                  placeholder="WhatsApp Business Account ID"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Meta Access Token *</label>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  name="wa_meta_access_token"
                  value={configForm.accessToken}
                  onChange={(e) => setConfigForm({ ...configForm, accessToken: e.target.value })}
                  placeholder="EAAG..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Webhook Verify Token</label>
                <input
                  type="text"
                  value={configForm.verifyToken}
                  onChange={(e) => setConfigForm({ ...configForm, verifyToken: e.target.value })}
                  placeholder="arsp_whatsapp_verify_token_2026"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
                />
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[11px] text-slate-600 dark:text-slate-300">Webhook Callback URL</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(`${window.location.origin}/api/v1/webhooks/whatsapp`);
                      appToast.success('Webhook URL copied.');
                    }}
                    className="text-[11px] font-semibold text-brand-blue hover:underline"
                  >
                    Copy URL
                  </button>
                </div>
                <div className="font-mono text-[10px] text-slate-500 break-all">
                  {window.location.origin}/api/v1/webhooks/whatsapp
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowConfigModal(false)}>Cancel</Button>
                <Button type="submit" size="sm" disabled={savingConfig}>
                  {savingConfig ? 'Verifying...' : 'Test & Save Connection'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Template Broadcast Modal */}
      {showBroadcastModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">WhatsApp Template Broadcast</h3>
              <button type="button" onClick={() => setShowBroadcastModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const phones = broadcastForm.phonesRaw
                  .split(/[\n,;]+/)
                  .map((p) => p.trim())
                  .filter(Boolean);
                if (phones.length === 0) {
                  appToast.error('Enter at least one E.164 phone number.');
                  return;
                }
                setBroadcasting(true);
                try {
                  const res = await fetch('/api/v1/marketing/whatsapp/broadcast', {
                    method: 'POST',
                    headers: authApi.getAuthHeaders(),
                    body: JSON.stringify({
                      templateName: broadcastForm.templateName,
                      body: broadcastForm.body,
                      recipients: phones.map((phoneNumber) => ({ phoneNumber })),
                    }),
                  });
                  const json = await res.json().catch(() => ({}));
                  if (!res.ok || !json.success) throw new Error(json.message || 'Broadcast failed.');
                  setBroadcastResult(json.data);
                  appToast.success(`Broadcast finished: ${json.data.sent} sent, ${json.data.failed} failed.`);
                  await loadData();
                } catch (err: any) {
                  appToast.error(err?.message || 'Broadcast failed.');
                } finally {
                  setBroadcasting(false);
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="block font-semibold mb-1">Template</label>
                <select
                  value={broadcastForm.templateName}
                  onChange={(e) => {
                    const tpl = TEMPLATES.find((t) => t.name === e.target.value);
                    setBroadcastForm({
                      ...broadcastForm,
                      templateName: e.target.value,
                      body: tpl ? tpl.text : broadcastForm.body,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
                >
                  {TEMPLATES.map((t) => (
                    <option key={t.name} value={t.name}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Message Body *</label>
                <textarea
                  rows={3}
                  required
                  value={broadcastForm.body}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, body: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Recipient Numbers (E.164, comma or newline separated) *</label>
                <textarea
                  rows={3}
                  required
                  value={broadcastForm.phonesRaw}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, phonesRaw: e.target.value })}
                  placeholder="+15551234567&#10;+919876543210"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle font-mono"
                />
              </div>
              {broadcastResult && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark space-y-1">
                  <div className="font-bold">
                    Sent: <span className="text-emerald-600">{broadcastResult.sent}</span> &bull; Failed: <span className="text-rose-600">{broadcastResult.failed}</span>
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowBroadcastModal(false)}>Close</Button>
                <Button type="submit" size="sm" disabled={broadcasting}>
                  {broadcasting ? 'Sending...' : 'Send Broadcast'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
