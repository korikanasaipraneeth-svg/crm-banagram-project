import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { regionalApi } from '../../services/regionalApi';
import {
  LifeBuoy,
  AlertTriangle,
  Clock,
  CheckCircle2,
  RefreshCw,
  Search,
  ArrowUpRight,
  ShieldCheck,
  Building2
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const RegionalTicketsSupportPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const regionName = currentUser?.regionName || (currentUser as any)?.region || 'North America';

  const [data, setData] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [escalateModal, setEscalateModal] = useState<any>(null);
  const [escalateReason, setEscalateReason] = useState<string>('');
  const [toast, setToast] = useState<string>('');

  const loadTickets = async () => {
    setIsLoading(true);
    try {
      const res = await regionalApi.getTickets(regionName, tenantId);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, [regionName, tenantId]);

  const handleEscalate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!escalateModal) return;
    if (!escalateReason.trim() || escalateReason.trim().length < 5) {
      appToast.error('Please provide an escalation rationale of at least 5 characters.');
      return;
    }
    try {
      await regionalApi.escalateTicket(escalateModal.id, escalateReason, regionName, tenantId);
      
      // Real-time local state update
      setData((prev: any) => {
        if (!prev) return prev;
        const updated = (prev.tickets || []).map((t: any) => {
          if (t.id === escalateModal.id) {
            return { ...t, status: 'ESCALATED', priority: 'CRITICAL', isEscalated: true, escalatedReason: escalateReason };
          }
          return t;
        });
        return {
          ...prev,
          summary: {
            ...prev.summary,
            criticalTickets: (prev.summary?.criticalTickets || 0) + 1,
          },
          tickets: updated,
        };
      });

      setToast(`Ticket #${escalateModal.id} escalated in real-time to Executive Organization Admin!`);
      setEscalateModal(null);
      setEscalateReason('');
      setTimeout(() => setToast(''), 4000);
    } catch (err: any) {
      appToast.error(err.message || 'Failed to escalate ticket');
    }
  };

  const summary = data?.summary || { totalTickets: 0, openTickets: 0, criticalTickets: 0, slaBreachRiskCount: 0 };
  const tickets = (data?.tickets || []).filter((t: any) =>
    (t.subject || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
    (t.customer || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
    (t.branch || '').toLowerCase().includes((searchTerm || '').toLowerCase())
  );

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="blue" size="sm">Regional Support Governance</Badge>
            <span className="text-xs text-slate-400 font-mono">&bull; Region: {regionName}</span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            Tickets &amp; Support Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Monitor client support tickets across regional branches, prevent SLA breaches, and escalate critical issues.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadTickets}
          disabled={isLoading}
          icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
        >
          Refresh
        </Button>
      </div>

      {toast && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center gap-2.5 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span>{toast}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-xs">
          <span className="text-xs text-slate-400 block font-medium">Total Regional Tickets</span>
          <span className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1 block">
            {summary.totalTickets}
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block">Managed by branch leads</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-xs">
          <span className="text-xs text-slate-400 block font-medium">Active In-Progress</span>
          <span className="text-2xl font-extrabold font-heading text-brand-blue dark:text-cyan-400 mt-1 block">
            {summary.openTickets}
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block">Within normal SLA limits</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-xs">
          <span className="text-xs text-slate-400 block font-medium">Critical Priority</span>
          <span className="text-2xl font-extrabold font-heading text-rose-600 dark:text-rose-400 mt-1 block">
            {summary.criticalTickets}
          </span>
          <span className="text-[11px] text-rose-500 mt-1 block">Requires executive triage</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-xs">
          <span className="text-xs text-slate-400 block font-medium">SLA Breach Risk (&lt;2h)</span>
          <span className="text-2xl font-extrabold font-heading text-amber-500 mt-1 block">
            {summary.slaBreachRiskCount}
          </span>
          <span className="text-[11px] text-amber-500 mt-1 block">Automated alert triggered</span>
        </div>
      </div>

      {/* Tickets Table */}
      <div className="p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white">
              Regional Support Tickets Queue ({tickets.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live support tickets routed to branches within {regionName}
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search tickets or branches..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="pb-3 font-semibold">Subject &amp; Customer</th>
                <th className="pb-3 font-semibold">Servicing Branch</th>
                <th className="pb-3 font-semibold">Priority</th>
                <th className="pb-3 font-semibold">SLA Status</th>
                <th className="pb-3 font-semibold">Assignee</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {(tickets || []).map((t: any) => (
                <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-3.5 font-bold text-slate-900 dark:text-white">
                    {t.subject}
                    <span className="block text-[10px] text-slate-400 font-normal">{t.customer} &bull; #{t.id}</span>
                  </td>
                  <td className="py-3.5 text-slate-600 dark:text-slate-300">
                    <span className="truncate max-w-[140px] block">{t.branch}</span>
                  </td>
                  <td className="py-3.5">
                    <Badge variant={t.priority === 'CRITICAL' ? 'rose' : (t.priority === 'HIGH' ? 'amber' : 'blue')} size="sm">
                      {t.priority}
                    </Badge>
                  </td>
                  <td className="py-3.5">
                    <div className="flex items-center gap-1.5">
                      <Clock className={`w-3.5 h-3.5 ${t.slaBreachRisk ? 'text-rose-500 animate-pulse' : 'text-slate-400'}`} />
                      <span className={`font-mono font-semibold ${t.slaBreachRisk ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-slate-700 dark:text-slate-300'}`}>
                        {t.slaRemainingHours}h left
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 text-slate-600 dark:text-slate-300">{t.assignee}</td>
                  <td className="py-3.5">
                    <Badge variant={t.status === 'RESOLVED' ? 'emerald' : t.status === 'ESCALATED' ? 'purple' : 'blue'} size="sm">
                      {t.status}
                    </Badge>
                  </td>
                  <td className="py-3.5 text-right">
                    <Button
                      variant={t.status === 'ESCALATED' ? 'ghost' : 'outline'}
                      size="sm"
                      disabled={t.status === 'ESCALATED'}
                      className={t.status === 'ESCALATED' ? 'text-[11px] text-slate-400 cursor-not-allowed' : 'text-[11px] text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 border-rose-200'}
                      onClick={() => setEscalateModal(t)}
                    >
                      {t.status === 'ESCALATED' ? 'Escalated' : 'Escalate'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Escalate Modal */}
      {escalateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 shadow-2xl text-left space-y-4">
            <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-500" />
              Escalate to Executive Org Admin
            </h3>
            <p className="text-xs text-slate-500">
              Escalate ticket <strong>#{escalateModal.id}</strong> ({escalateModal.subject}) to corporate executive oversight.
            </p>

            <form onSubmit={handleEscalate} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Escalation Rationale</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Detail why regional management requires corporate executive or engineering intervention..."
                  value={escalateReason}
                  onChange={(e) => setEscalateReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setEscalateModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="premium" size="sm" className="bg-rose-600 hover:bg-rose-700">
                  Confirm Escalation
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
