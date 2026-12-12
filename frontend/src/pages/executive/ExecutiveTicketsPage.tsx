import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { executiveApi, ExecTicket } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { LifeBuoy, AlertTriangle, Clock, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const ExecutiveTicketsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [tickets, setTickets] = useState<ExecTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [liveSynced, setLiveSynced] = useState(false);

  const loadTickets = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getTickets();
      setTickets(data);
    } catch (err) {
      console.error('Failed to load tickets', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      loadTickets();
    });
    return () => unsubscribe();
  }, []);

  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showCreateTicketModal, setShowCreateTicketModal] = useState(false);
  const [ticketSubmitting, setTicketSubmitting] = useState(false);
  const [ticketFormData, setTicketFormData] = useState({
    subject: '',
    customer: '',
    category: 'Technical Integration' as ExecTicket['category'],
    priority: 'Medium' as ExecTicket['priority'],
    description: '',
  });

  const handleCreateTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketFormData.subject.trim()) return;
    try {
      setTicketSubmitting(true);
      await executiveApi.createTicket(ticketFormData);
      setShowCreateTicketModal(false);
      setTicketFormData({
        subject: '',
        customer: '',
        category: 'Technical Integration',
        priority: 'Medium',
        description: '',
      });
      await loadTickets();
    } catch (err: any) {
      appToast.error(`Failed to create ticket: ${err.message}`);
    } finally {
      setTicketSubmitting(false);
    }
  };

  const filteredTickets = (tickets || []).filter(t => {
    const matchesPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;
    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
    return matchesPriority && matchesStatus;
  });

  const handleExportExcel = () => {
    const headers = ['Ticket #', 'Subject', 'Description', 'Customer', 'Category', 'Priority', 'Status', 'SLA Deadline'];
    const rows = filteredTickets.map(t => [t.ticketNumber || 'N/A', t.subject || 'Untitled', t.description || 'No description', t.customer || 'Unknown', t.category || 'Uncategorized', t.priority || 'Normal', t.status || 'Open', t.slaDeadline || 'N/A']);
    exportToExcel('Executive_Support_Tickets.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Ticket #', 'Customer', 'Category', 'Priority', 'Status', 'SLA Deadline'];
    const rows = filteredTickets.map(t => [t.ticketNumber || 'N/A', t.customer || 'Unknown', t.category || 'Uncategorized', t.priority || 'Normal', t.status || 'Open', t.slaDeadline || 'N/A']);
    exportToPdf('Executive Customer Support Tickets Log', 'Open Account Support Issues & Technical SLAs', headers, rows, 'Executive_Tickets.pdf');
  };

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Customer Support Desk</Badge>
            <span className="text-xs text-slate-300">&bull; {currentUser?.name || 'Executive'} Accounts</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Support Tickets & Technical Redlines
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Monitor resolution velocity, customer escalation SLAs, and technical questions on your deals.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="primary" size="sm" onClick={() => setShowCreateTicketModal(true)}>
            Create Ticket
          </Button>
          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="neutral"
            size="sm"
            onClick={loadTickets}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Tickets Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-border-dark">
          <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
            Open & Tracked Support Issues ({filteredTickets.length})
          </h3>
          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs text-slate-900 dark:text-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Escalated">Escalated</option>
              <option value="Resolved">Resolved</option>
            </select>
            <select
              value={priorityFilter}
              onChange={e => setPriorityFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs text-slate-900 dark:text-white"
            >
              <option value="ALL">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark text-[11px] font-bold uppercase text-slate-400">
                <th className="pb-3">Ticket #</th>
                <th className="pb-3">Subject</th>
                <th className="pb-3">Account</th>
                <th className="pb-3">Category</th>
                <th className="pb-3">Priority</th>
                <th className="pb-3">SLA Deadline</th>
                <th className="pb-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {filteredTickets.map(t => (
                <tr key={t.id || Math.random().toString()} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors">
                  <td className="py-3.5 font-mono font-bold text-slate-900 dark:text-white">{t.ticketNumber || 'N/A'}</td>
                  <td className="py-3.5">
                    <div className="font-semibold text-slate-900 dark:text-white">{t.subject || 'Untitled'}</div>
                    <div className="text-[11px] text-slate-400">{t.description || 'No description provided.'}</div>
                  </td>
                  <td className="py-3.5 font-medium text-slate-700 dark:text-slate-300">{t.customer || 'Unknown'}</td>
                  <td className="py-3.5 text-slate-500">{t.category || 'Uncategorized'}</td>
                  <td className="py-3.5">
                    <Badge variant={t.priority === 'Critical' ? 'danger' : t.priority === 'High' ? 'warning' : 'neutral'} size="xs">
                      {t.priority || 'Normal'}
                    </Badge>
                  </td>
                  <td className="py-3.5 text-slate-500 flex items-center gap-1.5 pt-4">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    <span>{t.slaDeadline || 'No Deadline'}</span>
                  </td>
                  <td className="py-3.5 text-right whitespace-nowrap">
                    <Badge variant={t.status === 'Resolved' ? 'success' : 'info'} size="sm" className="whitespace-nowrap">
                      {t.status || 'Open'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Ticket Modal */}
      {showCreateTicketModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark rounded-3xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-border-dark shadow-2xl text-xs animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-border-dark">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Raise Support Ticket</h3>
              <button onClick={() => setShowCreateTicketModal(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <form onSubmit={handleCreateTicketSubmit} className="space-y-3">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={ticketFormData.subject}
                  onChange={e => setTicketFormData({ ...ticketFormData, subject: e.target.value })}
                  placeholder="e.g. Technical Integration - Webhook Delivery Failure"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Customer / Account</label>
                <input
                  type="text"
                  required
                  value={ticketFormData.customer}
                  onChange={e => setTicketFormData({ ...ticketFormData, customer: e.target.value })}
                  placeholder="e.g. FinTech Velocity Inc."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Category</label>
                  <select
                    value={ticketFormData.category}
                    onChange={e => setTicketFormData({ ...ticketFormData, category: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                  >
                    <option value="Technical Integration">Technical Integration</option>
                    <option value="Contract Redline">Contract Redline</option>
                    <option value="Billing">Billing</option>
                    <option value="SLA Question">SLA Question</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Priority</label>
                  <select
                    value={ticketFormData.priority}
                    onChange={e => setTicketFormData({ ...ticketFormData, priority: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={ticketFormData.description}
                  onChange={e => setTicketFormData({ ...ticketFormData, description: e.target.value })}
                  placeholder="Detailed description of technical inquiry or escalation..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <Button type="button" variant="neutral" size="sm" onClick={() => setShowCreateTicketModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={ticketSubmitting}>
                  {ticketSubmitting ? 'Raising...' : 'Raise Ticket'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default ExecutiveTicketsPage;
