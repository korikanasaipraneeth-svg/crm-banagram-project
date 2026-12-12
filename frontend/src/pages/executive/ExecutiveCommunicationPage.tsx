import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { executiveApi, ExecCommunicationThread } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { Mail, MessageSquare, Send, RefreshCw, UserCheck, Forward, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const ExecutiveCommunicationPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [comms, setComms] = useState<ExecCommunicationThread | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedThread, setSelectedThread] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [liveSynced, setLiveSynced] = useState(false);

  const loadComms = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getCommunications();
      setComms(data);
      if (data.recentThreads.length > 0) {
        setSelectedThread(data.recentThreads[0].id);
      }
    } catch (err) {
      console.error('Failed to load communications', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComms();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      loadComms();
    });
    return () => unsubscribe();
  }, []);

  const [sendingReply, setSendingReply] = useState(false);
  const [isForwardModalOpen, setIsForwardModalOpen] = useState(false);
  const [forwardEmail, setForwardEmail] = useState('');
  const [forwardNotes, setForwardNotes] = useState('');
  const [sendingForward, setSendingForward] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleExportExcel = () => {
    if (!comms) return;
    const headers = ['Recipient Account', 'Subject', 'Channel', 'Snippet', 'Timestamp'];
    const rows = comms.recentThreads.map(t => [t.recipient || 'Unknown', t.subject || 'No Subject', t.channel || 'Unknown', t.snippet || '', t.timestamp || '']);
    exportToExcel('Executive_Communication_Threads.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    if (!comms) return;
    const headers = ['Recipient', 'Subject', 'Channel', 'Snippet'];
    const rows = comms.recentThreads.map(t => [t.recipient || 'Unknown', t.subject || 'No Subject', t.channel || 'Unknown', t.snippet || '']);
    exportToPdf('Executive Omnichannel Communications Log', 'Customer Email & Messaging History', headers, rows, 'Executive_Communication.pdf');
  };

  const activeThread = comms?.recentThreads.find(t => t.id === selectedThread);

  const handleSendReply = async () => {
    if (!activeThread || !replyText.trim()) return;
    try {
      setSendingReply(true);
      await executiveApi.replyCommunication(activeThread.id, replyText.trim());
      setStatusMessage('Reply successfully dispatched and recorded.');
      setReplyText('');
      await loadComms();
    } catch (err: any) {
      appToast.error(err.message || 'Failed to dispatch reply');
    } finally {
      setSendingReply(false);
    }
  };

  const handleForward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !forwardEmail.trim()) return;
    try {
      setSendingForward(true);
      const res: any = await executiveApi.forwardCommunication(activeThread.id, forwardEmail.trim(), forwardNotes.trim());
      setIsForwardModalOpen(false);
      setForwardEmail('');
      setForwardNotes('');
      const delivered = res?.emailDelivered ?? res?.data?.emailDelivered;
      if (delivered === false) {
        appToast.warning(
          `Logged forward to ${forwardEmail.trim()}, but SMTP email delivery is not configured on the server.`
        );
        setStatusMessage(`Forward logged to ${forwardEmail.trim()} (SMTP not configured on server).`);
      } else {
        setStatusMessage(`Thread successfully forwarded via email to ${forwardEmail.trim()}.`);
      }
      await loadComms();
    } catch (err: any) {
      appToast.error(err.message || 'Failed to forward communication');
    } finally {
      setSendingForward(false);
    }
  };

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Customer Outreach Hub</Badge>
            <span className="text-xs text-slate-300">&bull; {currentUser?.name || 'Executive'} Inbox</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Communication Threads & Omnichannel Messages
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Customer inquiries, technical SLA negotiation emails, and internal sales collaboration.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="neutral"
            size="sm"
            onClick={loadComms}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Split Thread Interface */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Threads List */}
        <div className="md:col-span-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-4 shadow-sm space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100 px-2">
            Active Threads ({comms?.recentThreads.length || 0})
          </h3>

          <div className="space-y-2">
            {comms?.recentThreads.map(thread => (
              <button
                key={thread.id}
                onClick={() => setSelectedThread(thread.id)}
                className={`w-full text-left p-3.5 rounded-xl border text-xs transition-all ${
                  selectedThread === thread.id
                    ? 'border-brand-blue bg-blue-50/30 dark:bg-blue-900/20 shadow-sm'
                    : 'border-slate-100 dark:border-border-dark hover:bg-slate-50 dark:hover:bg-surface-dark-subtle'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white truncate">{thread.recipient || 'Unknown'}</span>
                  <span className="text-[10px] text-slate-400">{thread.timestamp || ''}</span>
                </div>
                <div className="font-semibold text-slate-700 dark:text-slate-300 text-[11px] mt-1 truncate">
                  {thread.subject || 'No Subject'}
                </div>
                <p className="text-[11px] text-slate-500 line-clamp-2 mt-1">
                  {thread.snippet || 'No preview available'}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Message Thread View */}
        <div className="md:col-span-7 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm flex flex-col justify-between space-y-4">
          {activeThread ? (
            <>
              <div className="space-y-4">
                <div className="pb-3 border-b border-slate-100 dark:border-border-dark flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                      {activeThread.subject || 'No Subject'}
                    </h3>
                    <p className="text-xs text-slate-500">With {activeThread.recipient || 'Unknown'} &bull; Channel: {activeThread.channel || 'Unknown'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="neutral"
                      size="sm"
                      onClick={() => setIsForwardModalOpen(true)}
                      icon={<Forward className="w-3.5 h-3.5" />}
                    >
                      Forward
                    </Button>
                    <Badge variant="info" size="sm">
                      {activeThread.channel || 'Unknown'}
                    </Badge>
                  </div>
                </div>

                {statusMessage && (
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 rounded-xl text-xs flex items-center justify-between">
                    <span>{statusMessage}</span>
                    <button onClick={() => setStatusMessage(null)} className="text-emerald-500 hover:text-emerald-700 font-bold">&times;</button>
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark text-xs space-y-2 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 text-[11px]">
                    <span className="font-bold text-slate-800 dark:text-white">{activeThread.recipient || 'Unknown'}</span>
                    <span>{activeThread.timestamp || 'No time'}</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {activeThread.snippet || 'No message content'}
                  </p>
                </div>
              </div>

              {/* Reply Box */}
              <div className="pt-4 border-t border-slate-100 dark:border-border-dark space-y-2">
                <textarea
                  rows={3}
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  placeholder={`Write your response to ${activeThread.recipient}...`}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                />
                <div className="flex justify-end">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleSendReply}
                    disabled={sendingReply || !replyText.trim()}
                    icon={<Send className="w-3.5 h-3.5" />}
                  >
                    {sendingReply ? 'Sending...' : 'Send Reply'}
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-slate-400 text-xs">
              Select a thread to view conversation.
            </div>
          )}
        </div>
      </div>

      {/* Forward Modal */}
      {isForwardModalOpen && activeThread && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-surface-dark rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200 dark:border-border-dark text-left">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-border-dark">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Forward className="w-4 h-4 text-brand-blue" />
                Forward Communication Thread
              </h3>
              <button
                onClick={() => setIsForwardModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleForward} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Recipient Email *
                </label>
                <input
                  type="email"
                  required
                  placeholder="colleague@enterprise.com"
                  value={forwardEmail}
                  onChange={e => setForwardEmail(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Forwarding Notes / Executive Summary
                </label>
                <textarea
                  rows={3}
                  placeholder="Optional context for the recipient..."
                  value={forwardNotes}
                  onChange={e => setForwardNotes(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                />
              </div>

              <div className="p-3 bg-slate-50 dark:bg-surface-dark-subtle rounded-lg border border-slate-200 dark:border-border-dark text-[11px] text-slate-500">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Original Thread:</span> {activeThread.subject}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-border-dark">
                <Button
                  type="button"
                  variant="neutral"
                  size="sm"
                  onClick={() => setIsForwardModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={sendingForward || !forwardEmail.trim()}
                >
                  {sendingForward ? 'Forwarding...' : 'Confirm & Forward'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default ExecutiveCommunicationPage;
