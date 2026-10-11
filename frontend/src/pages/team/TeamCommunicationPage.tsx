import React, { useState, useEffect } from 'react';
import { teamApi, TeamMessage } from '../../services/teamApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useAuth } from '../../context/AuthContext';
import {
  MessageSquare,
  Pin,
  Send,
  User,
  Clock,
  Sparkles,
  Megaphone
} from 'lucide-react';

export const TeamCommunicationPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState<TeamMessage[]>([]);
  const [pinnedAnnouncement, setPinnedAnnouncement] = useState<TeamMessage | null>(null);
  const [channelName, setChannelName] = useState(`${currentUser?.teamName || 'Commercial Sales'} Hub`);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [isAnnouncement, setIsAnnouncement] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [sending, setSending] = useState(false);
  const [liveSynced, setLiveSynced] = useState(false);

  const fetchComm = async () => {
    try {
      setLoading(true);
      const res = await teamApi.getCommunication();
      setMessages(res.messages);
      if (res.pinnedAnnouncement) setPinnedAnnouncement(res.pinnedAnnouncement);
      if (res.channelName) setChannelName(res.channelName);
    } catch (err) {
      console.error('Error fetching communication:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComm();

    const unsub = teamApi.subscribeToTeamEvents((event, data) => {
      setLiveSynced(true);
      if (event === 'communication:message') {
        fetchComm();
      }
    });

    return () => unsub();
  }, []);

  const handleExportExcel = () => {
    const headers = ['Sender', 'Role', 'Content', 'Timestamp', 'Is Announcement', 'Is Pinned'];
    const rows = messages.map(m => [m.senderName, m.senderRole, m.content, m.timestamp, m.isAnnouncement ? 'Yes' : 'No', m.pinned ? 'Yes' : 'No']);
    exportToExcel('Squad_Communication_Transcript.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Sender', 'Role', 'Message', 'Timestamp'];
    const rows = messages.map(m => [m.senderName, m.senderRole, m.content, m.timestamp]);
    exportToPdf('Squad Communication & Briefing Logs', `Channel: ${channelName}`, headers, rows, 'Squad_Communication.pdf');
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    try {
      setSending(true);
      await teamApi.postMessage(content, isAnnouncement, isPinned);
      setContent('');
      setIsAnnouncement(false);
      setIsPinned(false);
      fetchComm();
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-gradient-to-r from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark/80 rounded-2xl border border-slate-200 dark:border-border-dark shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="gold" size="sm">Squad Hub</Badge>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{currentUser?.teamName || 'Primary Squad'}</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-3 tracking-tight">
            <div className="p-2 bg-brand-blue/10 rounded-xl">
              <MessageSquare className="w-6 h-6 text-brand-blue" />
            </div>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-300">
              {channelName}
            </span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-xl">
            Internal communication stream for morning briefings, rep deal alerts, and pacing updates.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
        </div>
      </div>

      {/* Pinned Morning Briefing Banner */}
      {pinnedAnnouncement && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-brand-navy via-brand-navy/90 to-brand-blue text-white shadow-lg shadow-brand-blue/20 border border-white/20 flex items-start gap-4 transform transition-all hover:scale-[1.01]">
          <div className="p-2.5 rounded-xl bg-white/20 shrink-0 backdrop-blur-sm shadow-inner">
            <Pin className="w-5 h-5 text-brand-gold animate-bounce" />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-brand-gold uppercase tracking-widest bg-brand-gold/10 px-2 py-0.5 rounded-md">
                Pinned Morning Briefing
              </span>
              <span className="text-[10px] text-slate-300 font-medium bg-black/20 px-2 py-0.5 rounded-full">
                By {pinnedAnnouncement.senderName}
              </span>
            </div>
            <p className="text-sm text-slate-100 leading-relaxed font-medium">
              {pinnedAnnouncement.content}
            </p>
          </div>
        </div>
      )}

      {/* Message Feed */}
      <div className="flex flex-col h-[600px] rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-xl overflow-hidden relative">
        <div className="px-6 py-4 bg-slate-50 dark:bg-surface-dark-elevated border-b border-slate-200 dark:border-border-dark flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-brand-blue" />
            Squad Message Thread
          </h3>
          <span className="text-xs text-slate-500">{messages.length} Messages</span>
        </div>

        {loading ? (
          <div className="flex-1 flex justify-center items-center">
            <div className="w-10 h-10 border-4 border-brand-blue border-t-transparent rounded-full animate-spin shadow-lg" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-slate-400">
            <MessageSquare className="w-16 h-16 mb-4 opacity-20" />
            <p className="text-lg font-medium text-slate-500">No messages yet</p>
            <p className="text-sm">Be the first to break the silence!</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`group flex flex-col ${msg.isAnnouncement ? 'items-center' : 'items-start'} max-w-[85%] ${msg.isAnnouncement ? 'mx-auto w-full' : ''}`}
              >
                {msg.isAnnouncement ? (
                  <div className="w-full relative p-5 rounded-2xl bg-gradient-to-br from-brand-blue/10 to-brand-blue/5 border border-brand-blue/20 shadow-sm text-center">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-brand-blue text-white text-[10px] font-bold shadow-md flex items-center gap-1 uppercase tracking-wider">
                      <Sparkles className="w-3 h-3" /> Announcement
                    </div>
                    <div className="mt-2 text-sm text-slate-800 dark:text-slate-200 font-medium">
                      {msg.content}
                    </div>
                    <div className="mt-3 text-[10px] text-slate-500 flex items-center justify-center gap-2">
                      <span className="font-bold">{msg.senderName}</span>
                      <span>•</span>
                      <span>{msg.timestamp}</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-3 w-full">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-600 flex items-center justify-center shrink-0 shadow-sm">
                      <User className="w-4 h-4 text-slate-500 dark:text-slate-300" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-baseline gap-2 mb-1">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">{msg.senderName}</span>
                        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-surface-dark-elevated px-1.5 py-0.5 rounded">
                          {msg.senderRole}
                        </span>
                        <span className="text-[10px] text-slate-400 flex items-center gap-1 ml-auto">
                          <Clock className="w-3 h-3" />
                          {msg.timestamp}
                        </span>
                      </div>
                      <div className="p-3.5 rounded-2xl rounded-tl-sm bg-white dark:bg-surface-dark-elevated border border-slate-200 dark:border-border-dark shadow-sm text-sm text-slate-700 dark:text-slate-300 leading-relaxed relative group-hover:shadow-md transition-shadow">
                        {msg.content}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Message Composer */}
        <div className="p-4 bg-slate-50 dark:bg-surface-dark-elevated border-t border-slate-200 dark:border-border-dark">
          <form onSubmit={handleSendMessage} className="space-y-3">
            <div className="flex items-center gap-6 px-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer group">
                <div className="relative flex items-center justify-center">
                  <input
                    type="checkbox"
                    checked={isAnnouncement}
                    onChange={(e) => setIsAnnouncement(e.target.checked)}
                    className="peer sr-only"
                  />
                  <div className="w-4 h-4 border-2 border-slate-300 rounded transition-colors peer-checked:bg-brand-blue peer-checked:border-brand-blue group-hover:border-brand-blue" />
                  <svg className="w-3 h-3 text-white absolute opacity-0 peer-checked:opacity-100 transition-opacity" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                </div>
                <span className="group-hover:text-brand-blue transition-colors">Highlight as Announcement</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer group">
                <div className="relative flex items-center justify-center">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="peer sr-only"
                  />
                  <div className="w-4 h-4 border-2 border-slate-300 rounded transition-colors peer-checked:bg-brand-gold peer-checked:border-brand-gold group-hover:border-brand-gold" />
                  <svg className="w-3 h-3 text-white absolute opacity-0 peer-checked:opacity-100 transition-opacity" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                </div>
                <span className="group-hover:text-brand-gold transition-colors">Pin to Squad Top</span>
              </label>
            </div>

            <div className="flex items-end gap-3">
              <div className="flex-1 relative">
                <textarea
                  required
                  rows={2}
                  placeholder="Type a message to the squad..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark focus:ring-2 focus:ring-brand-blue/50 focus:border-brand-blue text-sm text-slate-800 dark:text-slate-200 resize-none shadow-sm transition-all"
                />
              </div>
              <Button
                variant="primary"
                size="md"
                type="submit"
                loading={sending}
                icon={<Send className="w-4 h-4" />}
                className="h-[52px] px-6 rounded-xl shadow-md hover:shadow-lg transition-all"
              >
                Send
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
