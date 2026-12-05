import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { authApi } from '../../services/authApi';
import { orgAdminApi } from '../../services/orgAdminApi';
import { appToast } from '../../context/ToastContext';
import { useCRMEventListener } from '../../services/realtimeClient';
import { CustomerInteraction } from '../../types/crm';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { InboundEmailPanel } from '../../components/email/InboundEmailPanel';
import { CommunicationAssistantPanel } from '../../components/communications/CommunicationAssistantPanel';
import {
  MessageSquare,
  PhoneCall,
  Mail,
  Send,
  Plus,
  Search,
  Sparkles,
  Smile,
  Frown,
  Meh,
  Video,
  UserPlus,
  Hash
} from 'lucide-react';

export const CommunicationsPage: React.FC = () => {
  const { tenantId, isPlatformAdmin, currentUser } = useAuth();
  const [interactions, setInteractions] = useState<CustomerInteraction[]>(() =>
    crmStorage.getInteractions(tenantId, isPlatformAdmin)
  );
  const [activeTab, setActiveTab] = useState<'interactions' | 'org_chats' | 'org_meets' | 'inbound_email' | 'ai_assistant'>('interactions');
  const [orgRooms, setOrgRooms] = useState<Array<{ id: string; name: string; room_type: string; members: string[] }>>([]);
  const [activeRoomId, setActiveRoomId] = useState<string>('');
  const [roomMessages, setRoomMessages] = useState<Array<{ id: string; room_id: string; sender_name: string; body: string; created_at: string }>>([]);
  const [newRoomName, setNewRoomName] = useState('');
  const [roomMsg, setRoomMsg] = useState('');
  const [orgUsers, setOrgUsers] = useState<any[]>([]);
  const [orgMeets, setOrgMeets] = useState<any[]>([]);
  const [meetingTitle, setMeetingTitle] = useState('Internal Org Sync');
  const [meetingDate, setMeetingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedAttendees, setSelectedAttendees] = useState<string[]>([]);

  useEffect(() => {
    orgAdminApi
      .getUsers(undefined, currentUser?.organizationId)
      .then((res) => setOrgUsers(Array.isArray(res?.data) ? res.data : []))
      .catch(() => {});

    fetch('/api/v1/operations/org-rooms', { headers: authApi.getAuthHeaders() })
      .then((r) => r.json())
      .then((json) => {
        const rows = Array.isArray(json?.data) ? json.data : [];
        setOrgRooms(rows);
        if (rows.length > 0 && !activeRoomId) setActiveRoomId(rows[0].id);
      })
      .catch(() => {});

    fetch('/api/v1/activities', { headers: authApi.getAuthHeaders() })
      .then((r) => r.json())
      .then((json) => {
        const rows = Array.isArray(json?.data) ? json.data : [];
        setOrgMeets(rows.filter((a: any) => String(a.activityType || a.type || '').toLowerCase() === 'meeting'));
      })
      .catch(() => {});
  }, [currentUser?.organizationId]);

  useEffect(() => {
    if (!activeRoomId) return;
    fetch(`/api/v1/operations/org-rooms/${encodeURIComponent(activeRoomId)}/messages`, {
      headers: authApi.getAuthHeaders(),
    })
      .then((r) => r.json())
      .then((json) => {
        if (Array.isArray(json?.data)) setRoomMessages(json.data);
      })
      .catch(() => {});
  }, [activeRoomId]);

  useCRMEventListener(['ORG_CHAT_MESSAGE_CREATED', 'ORG_CHAT_ROOM_CREATED', '*'], (event) => {
    const payload = (event?.data || event) as any;
    if (event.type === 'ORG_CHAT_MESSAGE_CREATED' || payload?.type === 'ORG_CHAT_MESSAGE_CREATED') {
      const m = payload?.message;
      if (m && m.room_id === activeRoomId) {
        setRoomMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      }
    } else if (event.type === 'ORG_CHAT_ROOM_CREATED' || payload?.type === 'ORG_CHAT_ROOM_CREATED') {
      const r = payload?.room;
      if (r) setOrgRooms((prev) => (prev.some((x) => x.id === r.id) ? prev : [...prev, r]));
    }
  });

  const activeRoom = orgRooms.find((r) => r.id === activeRoomId) || orgRooms[0] || null;

  const handleStartDirectChat = async (member: any) => {
    const dmName = `DM: ${member.name}`;
    const existing = orgRooms.find((r) => r.name === dmName || r.name === `DM: ${currentUser?.name} & ${member.name}`);
    if (existing) {
      setActiveRoomId(existing.id);
      return;
    }
    try {
      const res = await fetch('/api/v1/operations/org-rooms', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({ name: dmName, roomType: 'DIRECT', members: [member.name] }),
      });
      const json = await res.json().catch(() => ({}));
      if (json?.data) {
        setOrgRooms((prev) => [...prev, json.data]);
        setActiveRoomId(json.data.id);
      }
    } catch {
      appToast.error('Could not start direct org chat.');
    }
  };

  const handleStartOrgMeet = async (e: React.FormEvent) => {
    e.preventDefault();
    const roomSlug = meetingTitle.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'org-meet';
    const url = `https://meet.jit.si/tenanthrx-${currentUser?.organizationId || 'org'}-${roomSlug}-${Date.now().toString(36)}`;
    try {
      const res = await fetch('/api/v1/activities', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({
          entityType: 'general',
          entityId: `org-meet-${Date.now().toString(36)}`,
          activityType: 'Meeting',
          summary: `${meetingTitle.trim()} (Internal Org Meet)`,
          note: `Internal Organization Meeting Link: ${url}`,
          dueDate: meetingDate,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (json?.data) {
        setOrgMeets((prev) => [json.data, ...prev]);
      }
      for (const uid of selectedAttendees) {
        const u = orgUsers.find((x) => x.id === uid);
        await fetch('/api/v1/notifications', {
          method: 'POST',
          headers: authApi.getAuthHeaders(),
          body: JSON.stringify({
            title: `Internal Org Meet: ${meetingTitle.trim()}`,
            message: `${currentUser?.name || 'Colleague'} invited ${u?.name || 'you'} on ${meetingDate}. Join: ${url}`,
            type: 'MEETING_INVITE',
            entityType: 'meeting',
            actionUrl: '/app/communications',
          }),
        }).catch(() => {});
      }
      setSelectedAttendees([]);
      appToast.success('Internal Org Meet scheduled & team notified.');
    } catch {
      appToast.error('Failed to schedule internal meeting.');
    }
  };
  const customers = crmStorage.getCustomers(tenantId, isPlatformAdmin);

  // New Log State
  const [newLogModal, setNewLogModal] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [channel, setChannel] = useState<'Email' | 'WhatsApp' | 'Phone Call' | 'Meeting'>('Phone Call');
  const [direction, setDirection] = useState<'INBOUND' | 'OUTBOUND'>('OUTBOUND');
  const [summary, setSummary] = useState('');

  const refreshInteractions = () => {
    setInteractions(crmStorage.getInteractions(tenantId, isPlatformAdmin));
  };

  const handleCreateInteraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId || !summary.trim()) return;

    // AI Sentiment Analysis evaluation
    const s = summary.toLowerCase();
    let sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' = 'NEUTRAL';
    let intent = 'General Follow-up Inquiry';

    if (s.includes('approved') || s.includes('agree') || s.includes('excited') || s.includes('deal') || s.includes('sign')) {
      sentiment = 'POSITIVE';
      intent = 'Commercial Closing / Purchase Intent';
    } else if (s.includes('delay') || s.includes('risk') || s.includes('concern') || s.includes('slow') || s.includes('expensive')) {
      sentiment = 'NEGATIVE';
      intent = 'Objection / Risk Discussion';
    }

    crmStorage.createInteraction({
      tenantId,
      customerId: selectedCustomerId,
      channel,
      direction,
      summary,
      sentiment,
      intent,
      loggedByName: currentUser?.name || 'Sales Rep',
    });

    refreshInteractions();
    setNewLogModal(false);
    setSummary('');
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Omnichannel Context & Sentiment Intelligence
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time multi-channel communication streams spanning Email, WhatsApp Business API, Phone call transcripts, and meetings.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-border-dark bg-slate-100 dark:bg-surface-dark-subtle p-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('interactions')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${activeTab === 'interactions' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              Interaction Log
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('org_chats')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${activeTab === 'org_chats' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              Org Chats
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('org_meets')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${activeTab === 'org_meets' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              Org Meets
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('inbound_email')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${activeTab === 'inbound_email' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              Inbound Email &amp; Ingestion
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ai_assistant')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${activeTab === 'ai_assistant' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              AI Reply &amp; Summary
            </button>
          </div>
          {activeTab === 'interactions' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setNewLogModal(true)}
              icon={<Plus className="w-4 h-4" />}
            >
              Log Interaction
            </Button>
          )}
        </div>
      </div>

      {activeTab === 'org_chats' ? (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 text-xs">
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-4 space-y-4">
            <div>
              <div className="font-bold text-slate-900 dark:text-white mb-2">Organization Channels</div>
              <div className="space-y-1">
                {orgRooms.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setActiveRoomId(r.id)}
                    className={`w-full px-3 py-2 rounded-xl flex items-center justify-between text-left ${
                      activeRoom?.id === r.id
                        ? 'bg-brand-blue/10 text-brand-blue font-bold'
                        : 'hover:bg-slate-100 dark:hover:bg-surface-dark-subtle text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate"><Hash className="w-3.5 h-3.5 shrink-0" /> {r.name.replace(/^#/, '')}</span>
                    <Badge variant="neutral" size="sm">{r.room_type === 'DIRECT' ? 'DM' : 'ORG'}</Badge>
                  </button>
                ))}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newRoomName.trim()) return;
                  const clean = `#${newRoomName.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')}`;
                  const res = await fetch('/api/v1/operations/org-rooms', {
                    method: 'POST',
                    headers: authApi.getAuthHeaders(),
                    body: JSON.stringify({ name: clean, roomType: 'CHANNEL' }),
                  });
                  const json = await res.json().catch(() => ({}));
                  if (json?.data) {
                    setOrgRooms((prev) => [...prev, json.data]);
                    setActiveRoomId(json.data.id);
                  }
                  setNewRoomName('');
                }}
                className="flex gap-1.5 pt-2 mt-2 border-t border-slate-100 dark:border-border-dark"
              >
                <input
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  placeholder="New org channel..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
                />
                <Button type="submit" size="sm" variant="secondary" icon={<Plus className="w-3 h-3" />}>Add</Button>
              </form>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-border-dark">
              <div className="font-bold text-slate-900 dark:text-white mb-2">Internal Org Members</div>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {orgUsers.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleStartDirectChat(u)}
                    className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-surface-dark-subtle flex items-center justify-between text-left"
                  >
                    <span className="truncate font-medium text-slate-700 dark:text-slate-200">{u.name}</span>
                    <span className="text-[10px] text-brand-blue font-semibold">Chat</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 flex flex-col justify-between space-y-4 min-h-[440px]">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {activeRoom ? activeRoom.name : 'Select an Org Channel'}
                </h3>
                <div className="text-[11px] text-slate-500">Organization-only internal workspace chat (real-time SSE)</div>
              </div>
              <Badge variant="info" size="sm">Org Internal Only</Badge>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto max-h-80 py-2">
              {roomMessages.length === 0 ? (
                <div className="text-center text-slate-400 py-8">No messages in this internal channel yet.</div>
              ) : (
                roomMessages.map((m) => (
                  <div key={m.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <strong className="text-slate-700 dark:text-slate-200">{m.sender_name}</strong>
                      <span>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="mt-0.5 text-slate-800 dark:text-slate-100">{m.body}</div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!roomMsg.trim() || !activeRoom) return;
                const text = roomMsg.trim();
                setRoomMsg('');
                const res = await fetch(`/api/v1/operations/org-rooms/${encodeURIComponent(activeRoom.id)}/messages`, {
                  method: 'POST',
                  headers: authApi.getAuthHeaders(),
                  body: JSON.stringify({ body: text }),
                });
                const json = await res.json().catch(() => ({}));
                if (json?.data) {
                  setRoomMessages((prev) => (prev.some((x) => x.id === json.data.id) ? prev : [...prev, json.data]));
                }
              }}
              className="flex gap-2 pt-2 border-t border-slate-100 dark:border-border-dark"
            >
              <input
                value={roomMsg}
                onChange={(e) => setRoomMsg(e.target.value)}
                placeholder={activeRoom ? `Message ${activeRoom.name} (org only)...` : 'Select a channel...'}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
              />
              <Button type="submit" size="sm" variant="primary" icon={<Send className="w-3.5 h-3.5" />}>Send</Button>
            </form>
          </div>
        </div>
      ) : activeTab === 'org_meets' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <form onSubmit={handleStartOrgMeet} className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 space-y-3 h-fit">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Video className="w-4 h-4 text-brand-blue" />
              <span>Schedule Internal Org Meet</span>
            </h3>
            <p className="text-[11px] text-slate-500">Restricted to members within your organization.</p>
            <div>
              <label className="block font-semibold mb-1">Meeting Title</label>
              <input
                required
                value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Date</label>
              <input
                type="date"
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Invite Org Members</label>
              <div className="max-h-36 overflow-y-auto space-y-1 border border-slate-200 dark:border-border-dark rounded-xl p-2 bg-slate-50 dark:bg-surface-dark-subtle">
                {orgUsers.map((u) => (
                  <label key={u.id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedAttendees.includes(u.id)}
                      onChange={(e) =>
                        setSelectedAttendees((prev) =>
                          e.target.checked ? [...prev, u.id] : prev.filter((id) => id !== u.id)
                        )
                      }
                    />
                    <span className="truncate">{u.name} ({u.role})</span>
                  </label>
                ))}
              </div>
            </div>
            <Button type="submit" className="w-full" icon={<Video className="w-3.5 h-3.5" />}>
              Launch &amp; Notify Org Team
            </Button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Internal Organization Meetings</h3>
              <Badge variant="info" size="sm">Org Internal Only</Badge>
            </div>
            {orgMeets.length === 0 ? (
              <div className="py-10 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                No internal meetings scheduled yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {orgMeets.map((m) => {
                  const linkMatch = String(m.note || m.notes || '').match(/https:\/\/meet\.jit\.si\/[^\s]+/);
                  return (
                    <div key={m.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/70 dark:bg-surface-dark-subtle/40 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{m.summary}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Date: {String(m.dueDate || m.due_date || '').slice(0, 10) || 'Today'}
                        </div>
                      </div>
                      {linkMatch && (
                        <a
                          href={linkMatch[0]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-500"
                        >
                          Join Org Meet
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'inbound_email' ? (
        <InboundEmailPanel />
      ) : activeTab === 'ai_assistant' ? (
        <CommunicationAssistantPanel />
      ) : (
        <>

      {/* Interactions Feed */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm p-6 space-y-4">
        <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
          Consolidated Interaction Stream ({interactions.length})
        </h3>

        <div className="space-y-3">
          {interactions.map(int => (
            <div
              key={int.id}
              className="p-4 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/50 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-brand-blue/10 text-brand-blue dark:text-cyan-400">
                    {int.channel === 'WhatsApp' ? (
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                    ) : int.channel === 'Phone Call' ? (
                      <PhoneCall className="w-3.5 h-3.5 text-brand-blue" />
                    ) : (
                      <Mail className="w-3.5 h-3.5 text-purple-500" />
                    )}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {int.channel} &bull; {int.direction}
                  </span>
                  <Badge
                    variant={int.sentiment === 'POSITIVE' ? 'success' : int.sentiment === 'NEGATIVE' ? 'danger' : 'neutral'}
                    size="sm"
                  >
                    {int.sentiment}
                  </Badge>
                </div>
                <span className="text-[11px] text-slate-400">
                  {new Date(int.timestamp).toLocaleString()}
                </span>
              </div>

              <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-sans pl-7">
                "{int.summary}"
              </p>

              <div className="pt-2 border-t border-slate-200 dark:border-border-dark/60 flex items-center justify-between text-[11px] text-slate-500 pl-7">
                <span>AI Intent: <strong className="text-brand-blue dark:text-cyan-400">{int.intent}</strong></span>
                <span>Logged by: <strong>{int.loggedByName}</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* New Interaction Modal */}
      {newLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
              Log Omnichannel Customer Communication
            </h3>
            <form onSubmit={handleCreateInteraction} className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Customer Account *</label>
                <select
                  required
                  value={selectedCustomerId}
                  onChange={e => setSelectedCustomerId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                >
                  <option value="">-- Select Customer --</option>
                  {(customers || []).map(c => (
                    <option key={c.id} value={c.id}>{c.company} ({c.name})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Channel</label>
                  <select
                    value={channel}
                    onChange={e => setChannel(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  >
                    <option value="Phone Call">Phone Call</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Email">Email</option>
                    <option value="Meeting">Meeting</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Direction</label>
                  <select
                    value={direction}
                    onChange={e => setDirection(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  >
                    <option value="OUTBOUND">OUTBOUND</option>
                    <option value="INBOUND">INBOUND</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Notes / Transcript Summary *</label>
                <textarea
                  required
                  rows={3}
                  value={summary}
                  onChange={e => setSummary(e.target.value)}
                  placeholder="Record summary of call or client message..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button variant="ghost" size="sm" type="button" onClick={() => setNewLogModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Log Interaction & Extract Sentiment
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
