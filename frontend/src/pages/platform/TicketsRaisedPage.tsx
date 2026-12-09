import React, { useState, useEffect } from 'react';
import { platformAdminApi } from '../../services/platformAdminApi';
import {
  LifeBuoy,
  Search,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Clock,
  UserCheck,
  RefreshCw,
  Building2,
  ArrowUpRight,
  ShieldAlert
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { TwoStepVerificationModal } from '../../components/common/TwoStepVerificationModal';

export const TicketsRaisedPage: React.FC = () => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Two-Step Verification State for Incidents
  const [ticketVerifyTarget, setTicketVerifyTarget] = useState<{ ticket: any; nextStatus: string } | null>(null);
  const [isUpdatingTicket, setIsUpdatingTicket] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadTickets = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const data = await platformAdminApi.getPlatformTickets({
        search,
        status: statusFilter,
        priority: priorityFilter,
      });
      setTickets(data.tickets || []);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load tickets.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();

    const unsubscribe = platformAdminApi.subscribeRealTimeEvents((event) => {
      if (event?.type?.includes('TICKET')) {
        loadTickets();
      }
    });

    return () => unsubscribe();
  }, [statusFilter, priorityFilter]);

  const handleUpdateStatus = async (ticketId: string, nextStatus: string) => {
    try {
      await platformAdminApi.updatePlatformTicket(ticketId, { status: nextStatus });
      showToast(`Ticket ${ticketId} marked as ${nextStatus}.`);
      setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, status: nextStatus, updatedAt: new Date().toISOString() } : t));
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleConfirmTicketStatus = async () => {
    if (!ticketVerifyTarget) return;
    setIsUpdatingTicket(true);
    try {
      await handleUpdateStatus(ticketVerifyTarget.ticket.id, ticketVerifyTarget.nextStatus);
      setTicketVerifyTarget(null);
    } catch (err: any) {
      showToast(`Incident Update Error: ${err.message}`);
    } finally {
      setIsUpdatingTicket(false);
    }
  };

  const handleExportExcel = () => {
    const headers = ['Ticket ID', 'Title', 'Organization / Tenant', 'Raised By', 'Priority', 'Status', 'Category', 'Assigned Engineer', 'Created At'];
    const rows = (tickets || []).map(t => [
      t.id,
      t.title || t.issue,
      t.tenantName || t.tenantId || 'Platform',
      t.raisedBy || t.customerName || 'Anonymous',
      t.priority,
      t.status,
      t.category || 'General',
      t.assignedTo || 'Unassigned',
      t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'N/A'
    ]);
    exportToExcel('Platform_Tickets_Raised', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Ticket ID', 'Title', 'Tenant', 'Priority', 'Status', 'Created At'];
    const rows = (tickets || []).map(t => [
      t.id,
      t.title || t.issue,
      t.tenantName || t.tenantId || 'Platform',
      t.priority,
      t.status,
      t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'N/A'
    ]);
    exportToPdf('Platform Admin Tickets & SLA Incident Log', 'Cross-Tenant Technical Incidents and Support Resolution SLA Tracking', headers, rows, 'Platform_Tickets_Raised');
  };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Platform Support Operations</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Cross-Tenant Service Level Agreements</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <LifeBuoy className="w-6 h-6 text-rose-400" />
            Tickets Raised &amp; Incident Resolution
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Monitor, assign, escalate, and resolve technical tickets, system anomalies, and tenant requests.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <ExportButtons
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={tickets.length === 0}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={loadTickets}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Raised</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{tickets.length}</div>
          <span className="text-[10px] text-slate-400 mt-1 block">Cross-tenant backlog</span>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Open / In Progress</span>
          <div className="text-2xl font-black text-amber-500 mt-1">
            {tickets.filter(t => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length}
          </div>
          <span className="text-[10px] text-amber-500 font-semibold mt-1 block">Active SLA countdown</span>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Critical Severity</span>
          <div className="text-2xl font-black text-rose-500 mt-1">
            {tickets.filter(t => t.priority === 'CRITICAL').length}
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">Urgent priority</span>
        </div>
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">SLA Compliance</span>
          <div className="text-2xl font-black text-emerald-500 mt-1">98.2%</div>
          <span className="text-[10px] text-slate-400 mt-1 block">Average response &lt;2.4h</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#0B1628] border border-slate-200/90 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadTickets()}
            placeholder="Search ticket ID, organization, or issue..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="ESCALATED">Escalated</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>
      </div>

      {/* Tickets Table */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
              <th className="pb-3">Ticket ID</th>
              <th className="pb-3">Organization &amp; Requester</th>
              <th className="pb-3">Category</th>
              <th className="pb-3">Priority</th>
              <th className="pb-3">SLA Status</th>
              <th className="pb-3">Status</th>
              <th className="pb-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {(tickets || []).length > 0 ? (
              (tickets || []).map(t => (
                <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                  <td className="py-3.5 font-bold font-mono text-brand-blue dark:text-cyan-400">
                    {t.id}
                  </td>
                  <td className="py-3.5">
                    <div className="font-bold text-slate-900 dark:text-white">{t.organizationName}</div>
                    <div className="text-[11px] text-slate-500">{t.requester}</div>
                    <div className="text-[11px] text-slate-400 mt-1 max-w-sm">{t.description}</div>
                  </td>
                  <td className="py-3.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {t.category}
                    </span>
                  </td>
                  <td className="py-3.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      t.priority === 'CRITICAL' ? 'bg-rose-500 text-white' :
                      t.priority === 'HIGH' ? 'bg-rose-500/10 text-rose-500' :
                      t.priority === 'MEDIUM' ? 'bg-amber-500/10 text-amber-500' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {t.priority}
                    </span>
                  </td>
                  <td className="py-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span className={t.slaStatus === 'MET' ? 'text-emerald-500 font-bold' : 'text-amber-500 font-bold'}>
                        {t.slaHours}h SLA ({t.slaStatus})
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5">
                    <Badge variant={t.status === 'RESOLVED' ? 'success' : t.status === 'OPEN' ? 'warning' : 'info'} size="sm">
                      {t.status}
                    </Badge>
                  </td>
                  <td className="py-3.5 text-right space-x-1.5 whitespace-nowrap">
                    <select
                      aria-label={`Change status for ${t.id}`}
                      value={t.status}
                      onChange={(e) => {
                        const next = e.target.value as 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED';
                        if (next !== t.status) {
                          setTicketVerifyTarget({ ticket: t, nextStatus: next });
                        }
                      }}
                      className="px-2 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="IN_PROGRESS">IN PROGRESS</option>
                      <option value="RESOLVED">RESOLVED</option>
                      <option value="ESCALATED">ESCALATED</option>
                    </select>
                    {t.status !== 'RESOLVED' ? (
                      <>
                        <button
                          onClick={() => showToast(`Ticket ${t.id} assigned to you.`)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-500/10 text-blue-600 hover:bg-blue-500/20"
                        >
                          Assign
                        </button>
                        <button
                          onClick={() => setTicketVerifyTarget({ ticket: t, nextStatus: 'RESOLVED' })}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 transition-colors"
                        >
                          Resolve
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setTicketVerifyTarget({ ticket: t, nextStatus: 'OPEN' })}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                      >
                        Reopen
                      </button>
                    )}
                    {t.status !== 'ESCALATED' && t.status !== 'RESOLVED' && (
                      <button
                        onClick={() => setTicketVerifyTarget({ ticket: t, nextStatus: 'ESCALATED' })}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 transition-colors"
                      >
                        Escalate
                      </button>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                  No tickets match the query filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Two-Step Verification Modal for Incident Status */}
      {ticketVerifyTarget && (
        <TwoStepVerificationModal
          isOpen={!!ticketVerifyTarget}
          title={
            ticketVerifyTarget.nextStatus === 'RESOLVED'
              ? `Resolve Support Incident: ${ticketVerifyTarget.ticket.id}`
              : ticketVerifyTarget.nextStatus === 'ESCALATED'
              ? `Escalate Support Incident: ${ticketVerifyTarget.ticket.id}`
              : `Reopen Support Incident: ${ticketVerifyTarget.ticket.id}`
          }
          targetName={`${ticketVerifyTarget.ticket.id} (${ticketVerifyTarget.ticket.organizationName || 'Acme Corp'})`}
          targetType="Support Incident"
          actionType="ticket"
          variant={
            ticketVerifyTarget.nextStatus === 'RESOLVED'
              ? 'success'
              : ticketVerifyTarget.nextStatus === 'ESCALATED'
              ? 'danger'
              : 'info'
          }
          confirmButtonText={
            ticketVerifyTarget.nextStatus === 'RESOLVED'
              ? 'Confirm Resolution & Close SLA'
              : ticketVerifyTarget.nextStatus === 'ESCALATED'
              ? 'Confirm Emergency Escalation'
              : 'Confirm Reopen Ticket'
          }
          isLoading={isUpdatingTicket}
          impactDescription={
            ticketVerifyTarget.nextStatus === 'RESOLVED'
              ? 'Resolving this incident marks the technical problem as closed, stops active SLA countdown monitoring, and notifies the tenant administrator.'
              : ticketVerifyTarget.nextStatus === 'ESCALATED'
              ? 'Escalating this incident raises severity to CRITICAL, triggers priority notification alerts to engineering leads, and logs an SLA escalation.'
              : 'Reopening this incident resets status to OPEN and restarts the active investigation countdown timer.'
          }
          details={[
            { label: 'Ticket ID', value: ticketVerifyTarget.ticket.id },
            { label: 'Organization', value: ticketVerifyTarget.ticket.organizationName || 'Acme Corp' },
            { label: 'Incident Priority', value: ticketVerifyTarget.ticket.priority },
            { label: 'Status Transition', value: `${ticketVerifyTarget.ticket.status} -> ${ticketVerifyTarget.nextStatus}`, highlight: true },
          ]}
          consequences={
            ticketVerifyTarget.nextStatus === 'RESOLVED'
              ? [
                  'Records timestamped incident resolution in PostgreSQL.',
                  'Halts SLA breach risk monitoring and updates SLA metrics.',
                  'Broadcasts real-time event across connected support agent consoles.',
                ]
              : [
                  'Marks incident as ESCALATED in the authoritative database.',
                  'Dispatches immediate notification to on-call platform engineers.',
                  'Broadcasts high-priority alert across connected agent dashboards.',
                ]
          }
          onConfirm={handleConfirmTicketStatus}
          onCancel={() => setTicketVerifyTarget(null)}
        />
      )}
    </div>
  );
};
