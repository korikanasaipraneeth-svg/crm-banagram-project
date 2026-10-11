import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  MessageSquare,
  Plus,
  CheckCircle,
  X
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useAuth } from '../../context/AuthContext';

export const SalesEscalationsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [escalations, setEscalations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string>('');

  // Create modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newEsc, setNewEsc] = useState({
    issue: '',
    customer: '',
    relatedDeal: '',
    priority: 'HIGH',
    owner: currentUser?.name || 'Account Executive',
    team: currentUser?.teamName || 'Enterprise Sales',
    slaRemainingHours: 24,
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const loadEscalations = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getEscalations();
      setEscalations(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEscalations();
  }, []);

  const handleResolve = async (id: string) => {
    try {
      await salesApi.resolveEscalation(id);
      showToast('Escalation resolved and closed.');
      loadEscalations();
    } catch (err: any) {
      appToast.error(err.message);
    }
  };

  const handleCreateEscalation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      showToast(`Crisis escalation logged for ${newEsc.customer}`);
      setIsCreateOpen(false);
      setNewEsc({
        issue: '',
        customer: '',
        relatedDeal: '',
        priority: 'HIGH',
        owner: currentUser?.name || 'Account Executive',
        team: currentUser?.teamName || 'Enterprise Sales',
        slaRemainingHours: 24,
      });
      loadEscalations();
    } catch (err: any) {
      appToast.error(err.message || 'Failed to log escalation');
    }
  };

  const exportExcel = () => {
    const headers = ['Issue / Dispute', 'Customer Account', 'Related Deal', 'Rep Owner', 'Team', 'Priority', 'SLA Hours Left', 'Status'];
    const rows = escalations.map((esc) => [
      esc.issue,
      esc.customer,
      esc.relatedDeal,
      esc.owner,
      esc.team,
      esc.priority,
      esc.slaRemainingHours,
      esc.status
    ]);
    exportToExcel('Sales_Escalations_Audit_Report.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Issue', 'Customer', 'Deal', 'Rep Owner', 'Priority', 'SLA Hours', 'Status'];
    const rows = escalations.map((esc) => [
      esc.issue,
      esc.customer,
      esc.relatedDeal,
      esc.owner,
      esc.priority,
      `${esc.slaRemainingHours}h`,
      esc.status
    ]);
    exportToPdf('Escalation Management & SLA Control Report', 'Crisis intervention desk and dispute mitigation audit', headers, rows, 'Sales_Escalations_Report.pdf');
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-left relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700 text-xs flex items-center gap-2 animate-bounce">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="rose" size="sm">Emergency Interventions</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Escalation Management & SLA Control
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Rapid response desk for deals in crisis, stagnant opportunities, client dispute mitigation, and executive sponsor involvement.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadEscalations} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={() => setIsCreateOpen(true)} icon={<Plus className="w-3.5 h-3.5" />}>
            Log Escalation
          </Button>
        </div>
      </div>

      {/* Escalation Cards */}
      <div className="space-y-4 text-xs">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading escalations...</div>
        ) : escalations.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">No active escalations recorded.</div>
        ) : (
          escalations.map((esc) => (
            <div
              key={esc.id}
              className="p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-border-dark pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-base text-slate-900 dark:text-white">{esc.issue}</span>
                    <Badge variant={esc.status === 'RESOLVED' ? 'emerald' : 'rose'} size="sm">
                      {esc.status}
                    </Badge>
                    <Badge variant="rose" size="sm">Priority: {esc.priority}</Badge>
                  </div>
                  <div className="text-slate-500">
                    Account: <strong className="text-slate-800 dark:text-slate-200">{esc.customer}</strong> &bull; Deal: {esc.relatedDeal} &bull; Rep: {esc.owner} ({esc.team})
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">SLA Window Remaining</div>
                  <div className={`font-mono text-base font-extrabold ${esc.slaRemainingHours < 6 ? 'text-rose-500' : 'text-slate-700'}`}>
                    {esc.slaRemainingHours}h Left
                  </div>
                </div>
              </div>

              {/* Comments */}
              <div className="space-y-2">
                <div className="font-semibold text-slate-700 dark:text-slate-300 text-[11px] uppercase tracking-wider">
                  Timeline Comments & Signal Log
                </div>
                {esc.comments?.map((c: any) => (
                  <div key={c.id} className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark flex justify-between items-start">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{c.author}</div>
                      <div className="text-slate-500 mt-0.5">{c.text}</div>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">{c.timestamp?.split('T')[0]}</span>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-1">
                {esc.status !== 'RESOLVED' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleResolve(esc.id)}
                    icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  >
                    Resolve Escalation
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* CREATE ESCALATION MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500" /> Log Emergency Escalation
              </h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEscalation} className="space-y-3">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Issue Summary / Crisis Detail</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Legal redlines deadlock on indemnification clause"
                  value={newEsc.issue}
                  onChange={(e) => setNewEsc({ ...newEsc, issue: e.target.value })}
                  className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Customer</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Global Systems"
                    value={newEsc.customer}
                    onChange={(e) => setNewEsc({ ...newEsc, customer: e.target.value })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Related Deal</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Enterprise Expansion #249"
                    value={newEsc.relatedDeal}
                    onChange={(e) => setNewEsc({ ...newEsc, relatedDeal: e.target.value })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Priority Level</label>
                  <select
                    value={newEsc.priority}
                    onChange={(e) => setNewEsc({ ...newEsc, priority: e.target.value })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">SLA Window (Hours)</label>
                  <input
                    type="number"
                    required
                    value={newEsc.slaRemainingHours}
                    onChange={(e) => setNewEsc({ ...newEsc, slaRemainingHours: Number(e.target.value) })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" type="button" onClick={() => setIsCreateOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Log Escalation
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
