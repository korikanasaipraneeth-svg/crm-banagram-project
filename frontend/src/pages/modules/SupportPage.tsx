import React, { useState, useEffect, useCallback } from 'react';
import { authApi } from '../../services/authApi';
import { orgAdminApi } from '../../services/orgAdminApi';
import { useAuth } from '../../context/AuthContext';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { RecordChatter } from '../../components/chatter/RecordChatter';
import { ActivityPanel } from '../../components/activities/ActivityPanel';
import {
  Plus,
  CheckCircle2,
  Clock,
  Sparkles,
  MessageSquare,
  X,
  RefreshCw,
  Play,
  RotateCcw,
} from 'lucide-react';

interface LiveTicket {
  id: string;
  ticketNumber: string;
  customerId: string;
  customerName: string;
  issue: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  assignedTo: string;
  aiSuggestedSolution?: string;
  createdAt: string;
  resolvedAt?: string;
}

export const SupportPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [tickets, setTickets] = useState<LiveTicket[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<LiveTicket | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    customerId: '',
    subject: '',
    priority: 'Medium',
    description: '',
  });

  const refreshTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tRes, cRes, uRes] = await Promise.all([
        fetch('/api/v1/tickets', { headers: authApi.getAuthHeaders() }),
        fetch('/api/v1/customers', { headers: authApi.getAuthHeaders() }),
        orgAdminApi.getUsers(undefined, currentUser?.organizationId).catch(() => ({ data: [] })),
      ]);
      setAgents(Array.isArray(uRes?.data) ? uRes.data.filter((u: any) => u.role !== 'Customer') : []);
      const [tJson, cJson] = await Promise.all([
        tRes.json().catch(() => ({})),
        cRes.json().catch(() => ({})),
      ]);
      if (!tRes.ok) throw new Error(tJson.error || tJson.message || 'Failed to load tickets.');

      const custRows = Array.isArray(cJson?.data) ? cJson.data : [];
      setCustomers(custRows);
      const custById = new Map<string, string>(
        custRows.map((c: any) => [c.id, c.company || c.name || c.id])
      );

      const rows = Array.isArray(tJson?.data) ? tJson.data : [];
      setTickets(
        rows.map((t: any) => {
          const cid = t.customerId || t.customer_id || '';
          return {
            id: t.id,
            ticketNumber: t.ticketNumber || t.ticket_number || t.id,
            customerId: cid,
            customerName: t.customerName || t.customer_name || custById.get(cid) || 'Customer Account',
            issue: t.issue || t.subject || 'Support Request',
            description: t.description || '',
            category: t.category || 'Technical',
            priority: String(t.priority || 'Medium').toUpperCase(),
            status: String(t.status || 'Open').toUpperCase().replace(/\s+/g, '_'),
            assignedTo: t.assignedTo || t.assigned_to || 'Unassigned',
            aiSuggestedSolution: t.aiSuggestedSolution || t.ai_suggested_solution,
            createdAt: t.createdAt || t.created_at || new Date().toISOString(),
            resolvedAt: t.resolvedAt || t.resolved_at,
          };
        })
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to load support tickets.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshTickets();
  }, [refreshTickets]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/tickets', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({
          customerId: form.customerId || undefined,
          subject: form.subject.trim(),
          priority: form.priority,
          description: form.description.trim(),
          status: 'Open',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.error || json.message || 'Failed to create ticket.');
      }
      appToast.success('Support ticket created.');
      setShowCreateModal(false);
      setForm({ customerId: '', subject: '', priority: 'Medium', description: '' });
      await refreshTickets();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to create ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignAgent = async (ticketId: string, agentId: string) => {
    const agent = agents.find((a) => a.id === agentId);
    if (!agent) return;
    try {
      const res = await fetch(`/api/v1/tickets/${encodeURIComponent(ticketId)}`, {
        method: 'PATCH',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({ assignedToId: agent.id, assignedTo: agent.name }),
      });
      if (!res.ok) throw new Error('Assign failed.');
      appToast.success(`Assigned to ${agent.name}.`);
      await refreshTickets();
    } catch {
      appToast.error('Failed to assign agent.');
    }
  };

  const handleUpdateStatus = async (ticketId: string, nextStatus: string) => {
    try {
      const res = await fetch(`/api/v1/tickets/${encodeURIComponent(ticketId)}`, {
        method: 'PATCH',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.error || json.message || 'Failed to update ticket.');
      }
      appToast.success(`Ticket moved to ${nextStatus}.`);
      await refreshTickets();
    } catch (err: any) {
      appToast.error(err?.message || 'Status update failed.');
    }
  };

  const handleExportExcel = () => {
    const headers = ['Ticket Number', 'Customer Name', 'Issue', 'Category', 'Priority', 'Status', 'Assigned Agent', 'Created Date', 'Resolved Date'];
    const rows = filteredTickets.map(t => [
      t.ticketNumber,
      t.customerName,
      t.issue,
      t.category,
      t.priority,
      t.status,
      t.assignedTo || 'Unassigned',
      t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'N/A',
      t.resolvedAt ? new Date(t.resolvedAt).toLocaleDateString() : 'N/A',
    ]);
    exportToExcel('Customer_Support_Tickets', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Ticket Number', 'Customer Name', 'Issue', 'Category', 'Priority', 'Status', 'Created Date'];
    const rows = filteredTickets.map(t => [
      t.ticketNumber,
      t.customerName,
      t.issue,
      t.category,
      t.priority,
      t.status,
      t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'N/A',
    ]);
    exportToPdf('Customer Support & SLA Resolution Report', 'Omnichannel support cases and SLA tracking', headers, rows, 'Customer_Support_Tickets');
  };

  const filteredTickets = tickets.filter(t => {
    const matchStatus = statusFilter === 'ALL' || t.status === statusFilter;
    const matchPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;
    return matchStatus && matchPriority;
  });

  const openCount = tickets.filter(t => t.status === 'OPEN').length;
  const inProgressCount = tickets.filter(t => t.status === 'IN_PROGRESS').length;
  const highPriorityCount = tickets.filter(t => ['HIGH', 'URGENT', 'CRITICAL'].includes(t.priority) && t.status !== 'RESOLVED').length;
  const resolvedCount = tickets.filter(t => t.status === 'RESOLVED' || t.status === 'CLOSED').length;

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Helpdesk &amp; Customer Support
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage enterprise support tickets, SLA priorities, stage workflows, and RAG-assisted resolutions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={refreshTickets}>
            Refresh
          </Button>
          <ExportButtons
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={filteredTickets.length === 0}
          />
          <Button variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setShowCreateModal(true)}>
            New Ticket
          </Button>
        </div>
      </div>

      {/* SLA & Stage Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Open</div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{openCount}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">In Progress</div>
          <div className="text-xl font-extrabold text-brand-blue mt-0.5">{inProgressCount}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Urgent / High SLA</div>
          <div className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-0.5">{highPriorityCount}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Resolved</div>
          <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">{resolvedCount}</div>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Tickets List */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
            Support Tickets ({filteredTickets.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
            >
              <option value="ALL">All Stages</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority"
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
            >
              <option value="ALL">All Priorities</option>
              <option value="URGENT">Urgent</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>
        </div>

        <div className="space-y-3">
          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading support tickets...</div>
          ) : filteredTickets.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              No support tickets match the selected filters.
            </div>
          ) : (
            filteredTickets.map(ticket => (
              <div
                key={ticket.id}
                className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/50 space-y-3 text-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                      {ticket.ticketNumber}
                    </span>
                    <Badge variant={ticket.priority === 'HIGH' || ticket.priority === 'URGENT' || ticket.priority === 'CRITICAL' ? 'danger' : 'warning'} size="sm">
                      {ticket.priority} Priority
                    </Badge>
                    <Badge variant="neutral" size="sm">
                      {ticket.category}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={ticket.status === 'RESOLVED' || ticket.status === 'CLOSED' ? 'success' : 'warning'} size="sm">
                      {ticket.status}
                    </Badge>
                    <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(ticket.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    {ticket.issue}
                  </h4>
                  {ticket.description && (
                    <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {ticket.description}
                    </p>
                  )}
                  <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-2">
                    <span>Account: <strong>{ticket.customerName}</strong> &bull; Assigned to: <strong>{ticket.assignedTo}</strong></span>
                    {agents.length > 0 && (
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) handleAssignAgent(ticket.id, e.target.value);
                        }}
                        aria-label={`Assign agent for ${ticket.ticketNumber}`}
                        className="px-2 py-0.5 rounded border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-[11px]"
                      >
                        <option value="">Reassign...</option>
                        {agents.map((a) => (
                          <option key={a.id} value={a.id}>{a.name}</option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {ticket.aiSuggestedSolution && (
                  <div className="p-3.5 rounded-xl bg-cyan-950/20 border border-cyan-500/25 text-cyan-800 dark:text-cyan-200 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-600 dark:text-cyan-300 uppercase">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>RAG Suggested Resolution</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">{ticket.aiSuggestedSolution}</p>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap justify-end gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelectedTicket(ticket)}
                    icon={<MessageSquare className="w-3.5 h-3.5" />}
                  >
                    Chatter &amp; Activities
                  </Button>
                  {ticket.status === 'OPEN' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleUpdateStatus(ticket.id, 'In Progress')}
                      icon={<Play className="w-3.5 h-3.5" />}
                    >
                      Start Work
                    </Button>
                  )}
                  {ticket.status !== 'RESOLVED' && ticket.status !== 'CLOSED' ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleUpdateStatus(ticket.id, 'Resolved')}
                      icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                    >
                      Resolve Ticket
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleUpdateStatus(ticket.id, 'Open')}
                      icon={<RotateCcw className="w-3.5 h-3.5" />}
                    >
                      Reopen
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Create Ticket Modal */}
      {showCreateModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Create Support Ticket
              </h3>
              <button type="button" onClick={() => setShowCreateModal(false)} aria-label="Close modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateTicket} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Customer Account</label>
                <select
                  value={form.customerId}
                  onChange={(e) => setForm({ ...form, customerId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                >
                  <option value="">-- Optional Customer --</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.company || c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Subject / Issue *</label>
                <input
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="e.g., SSO Login failing for tenant users"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Priority</label>
                <select
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Steps to reproduce or customer impact..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Ticket'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedTicket && (
        <div role="dialog" aria-modal="true" aria-labelledby="ticket-drawer-title" className="fixed inset-0 z-50 flex justify-end bg-slate-950/50">
          <div className="w-full max-w-2xl h-full overflow-y-auto bg-[#F8FAFC] dark:bg-[#07111F] border-l border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h2 id="ticket-drawer-title" className="text-lg font-bold text-slate-900 dark:text-white">
                  {selectedTicket.ticketNumber} — {selectedTicket.issue}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedTicket.customerName} • Status: {selectedTicket.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                aria-label="Close ticket drawer"
                className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ActivityPanel entityType="ticket" entityId={selectedTicket.id} title="Ticket Activities" />
            <RecordChatter entityType="ticket" entityId={selectedTicket.id} title="Ticket Chatter" />
          </div>
        </div>
      )}
    </div>
  );
};
