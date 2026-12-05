import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { authApi } from '../../services/authApi';
import { orgAdminApi } from '../../services/orgAdminApi';
import { appToast } from '../../context/ToastContext';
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
  const [activeTab, setActiveTab] = useState<'interactions' | 'rooms' | 'inbound_email' | 'ai_assistant'>('interactions');
  const [rooms, setRooms] = useState<Array<{ id: string; name: string; members: string[]; messages: Array<{ id: string; sender: string; text: string; time: string }> }>>([
    {
      id: 'general',
      name: '#general',
      members: [currentUser?.name || 'You'],
      messages: [{ id: 'm1', sender: 'System', text: 'Welcome to the #general Discuss room.', time: 'Now' }],
    },
    {
      id: 'sales-war-room',
      name: '#sales-war-room',
      members: [currentUser?.name || 'You'],
      messages: [],
    },
  ]);
  const [activeRoomId, setActiveRoomId] = useState('general');
  const [newRoomName, setNewRoomName] = useState('');
  const [roomMsg, setRoomMsg] = useState('');
  const [orgUsers, setOrgUsers] = useState<any[]>([]);
  const [inviteUserId, setInviteUserId] = useState('');
  const [meetingLink, setMeetingLink] = useState<string | null>(null);
  const [meetingTitle, setMeetingTitle] = useState('Quick Team Sync');

  useEffect(() => {
    orgAdminApi
      .getUsers(undefined, currentUser?.organizationId)
      .then((res) => setOrgUsers(Array.isArray(res?.data) ? res.data : []))
      .catch(() => {});
  }, [currentUser?.organizationId]);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0];

  const handleInviteToRoom = async () => {
    const member = orgUsers.find((u) => u.id === inviteUserId);
    if (!member) return;
    setRooms((prev) =>
      prev.map((r) =>
        r.id === activeRoom.id && !r.members.includes(member.name)
          ? {
              ...r,
              members: [...r.members, member.name],
              messages: [
                ...r.messages,
                { id: `inv-${Date.now()}`, sender: 'System', text: `${member.name} was invited to ${r.name}.`, time: new Date().toLocaleTimeString() },
              ],
            }
          : r
      )
    );
    await fetch('/api/v1/notifications', {
      method: 'POST',
      headers: authApi.getAuthHeaders(),
      body: JSON.stringify({
        title: `Discuss Room Invite: ${activeRoom.name}`,
        message: `${currentUser?.name || 'Colleague'} invited ${member.name} to ${activeRoom.name}.`,
        type: 'info',
      }),
    }).catch(() => {});
    setInviteUserId('');
    appToast.success(`Invited ${member.name} to ${activeRoom.name}.`);
  };

  const handleStartMeeting = async () => {
    const slug = `arsp-${activeRoom.id}-${Date.now().toString(36)}`;
    const url = `https://meet.jit.si/${slug}`;
    setMeetingLink(url);
    await fetch('/api/v1/activities', {
      method: 'POST',
      headers: authApi.getAuthHeaders(),
      body: JSON.stringify({
        entityType: 'general',
        entityId: activeRoom.id,
        activityType: 'Meeting',
        summary: `${meetingTitle || 'Discuss Meeting'} (${activeRoom.name})`,
        note: `Meeting room: ${url}`,
        dueDate: new Date().toISOString().slice(0, 10),
      }),
    }).catch(() => {});
    setRooms((prev) =>
      prev.map((r) =>
        r.id === activeRoom.id
          ? {
              ...r,
              messages: [
                ...r.messages,
                { id: `mtg-${Date.now()}`, sender: currentUser?.name || 'Host', text: `Started meeting: ${url}`, time: new Date().toLocaleTimeString() },
              ],
            }
          : r
      )
    );
    appToast.success('Meeting scheduled & link posted to room.');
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
              onClick={() => setActiveTab('rooms')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${activeTab === 'rooms' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              Rooms &amp; Meetings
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

      {activeTab === 'rooms' ? (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 text-xs">
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-4 space-y-3">
            <div className="font-bold text-slate-900 dark:text-white">Discuss Rooms</div>
            <div className="space-y-1">
              {rooms.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setActiveRoomId(r.id)}
                  className={`w-full px-3 py-2 rounded-xl flex items-center justify-between text-left ${
                    r.id === activeRoom.id
                      ? 'bg-brand-blue/10 text-brand-blue font-bold'
                      : 'hover:bg-slate-100 dark:hover:bg-surface-dark-subtle text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-1.5"><Hash className="w-3.5 h-3.5" /> {r.name.replace(/^#/, '')}</span>
                  <Badge variant="neutral" size="sm">{r.members.length}</Badge>
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newRoomName.trim()) return;
                const clean = newRoomName.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
                setRooms((prev) => [...prev, { id: clean, name: `#${clean}`, members: [currentUser?.name || 'You'], messages: [] }]);
                setActiveRoomId(clean);
                setNewRoomName('');
              }}
              className="flex gap-1.5 pt-2 border-t border-slate-100 dark:border-border-dark"
            >
              <input
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="New room..."
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
              />
              <Button type="submit" size="sm" variant="secondary" icon={<Plus className="w-3 h-3" />}>Add</Button>
            </form>
          </div>

          <div className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 flex flex-col justify-between space-y-4 min-h-[420px]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-border-dark pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{activeRoom.name}</h3>
                <div className="text-[11px] text-slate-500">Members: {activeRoom.members.join(', ')}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={inviteUserId}
                  onChange={(e) => setInviteUserId(e.target.value)}
                  aria-label="Select member to invite"
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
                >
                  <option value="">-- Invite member --</option>
                  {orgUsers.map((u) => (
                    <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                  ))}
                </select>
                <Button size="sm" variant="secondary" icon={<UserPlus className="w-3.5 h-3.5" />} onClick={handleInviteToRoom} disabled={!inviteUserId}>
                  Invite
                </Button>
                <input
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                  placeholder="Meeting title"
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle w-36"
                />
                <Button size="sm" variant="primary" icon={<Video className="w-3.5 h-3.5" />} onClick={handleStartMeeting}>
                  Start Meeting
                </Button>
              </div>
            </div>

            {meetingLink && (
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
                <span className="text-emerald-700 dark:text-emerald-300 font-semibold">Live Meeting Ready: {meetingLink}</span>
                <a href={meetingLink} target="_blank" rel="noreferrer" className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold">
                  Join Call
                </a>
              </div>
            )}

            <div className="flex-1 space-y-2 overflow-y-auto max-h-72 py-2">
              {activeRoom.messages.length === 0 ? (
                <div className="text-center text-slate-400 py-8">No messages in {activeRoom.name} yet.</div>
              ) : (
                activeRoom.messages.map((m) => (
                  <div key={m.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <strong className="text-slate-700 dark:text-slate-200">{m.sender}</strong>
                      <span>{m.time}</span>
                    </div>
                    <div className="mt-0.5 text-slate-800 dark:text-slate-100">{m.text}</div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!roomMsg.trim()) return;
                setRooms((prev) =>
                  prev.map((r) =>
                    r.id === activeRoom.id
                      ? { ...r, messages: [...r.messages, { id: `msg-${Date.now()}`, sender: currentUser?.name || 'You', text: roomMsg.trim(), time: new Date().toLocaleTimeString() }] }
                      : r
                  )
                );
                setRoomMsg('');
              }}
              className="flex gap-2 pt-2 border-t border-slate-100 dark:border-border-dark"
            >
              <input
                value={roomMsg}
                onChange={(e) => setRoomMsg(e.target.value)}
                placeholder={`Message ${activeRoom.name}...`}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
              />
              <Button type="submit" size="sm" variant="primary" icon={<Send className="w-3.5 h-3.5" />}>Send</Button>
            </form>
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
