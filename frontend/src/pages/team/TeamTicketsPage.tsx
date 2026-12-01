import React, { useState, useEffect } from 'react';
import { teamApi, TeamEscalation } from '../../services/teamApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import {
  LifeBuoy,
  ShieldAlert,
  Send,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  User,
  ArrowRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const TeamTicketsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [escalations, setEscalations] = useState<TeamEscalation[]>([]);
  const [manager, setManager] = useState({ name: 'David Kim', role: 'Sales Manager', email: 'sales.mgr@enterprise.com' });
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newEscalation, setNewEscalation] = useState({
    type: 'Deal Resistance' as TeamEscalation['type'],
    title: '',
    description: '',
    dealTitle: 'Apex Cloud Systems ($86,000)',
    priority: 'High' as TeamEscalation['priority'],
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [liveSynced, setLiveSynced] = useState(false);

  const fetchEscalations = async () => {
    try {
      setLoading(true);
      const res = await teamApi.getTicketsAndEscalations();
      setEscalations(res.escalations);
      if (res.manager) setManager(res.manager);
    } catch (err) {
      console.error('Error fetching tickets & escalations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEscalations();
    const unsubscribe = teamApi.subscribeToTeamEvents((event) => {
      setLiveSynced(true);
      if (['escalation:created'].includes(event)) {
        fetchEscalations();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const headers = ['Category', 'Priority', 'Title', 'Description', 'Deal Title', 'Submitted By', 'Escalated To', 'Status', 'Date'];
    const rows = escalations.map(e => [e.type, e.priority, e.title, e.description, e.dealTitle || 'N/A', e.submittedBy, e.escalatedTo, e.status, new Date(e.createdAt).toLocaleDateString()]);
    exportToExcel('Squad_Tickets_Escalations.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Category', 'Priority', 'Escalation Subject', 'Escalated To', 'Status'];
    const rows = escalations.map(e => [e.type, e.priority, e.title, e.escalatedTo, e.status]);
    exportToPdf('Squad Tickets & Governance Escalations', 'Manager Escalation Log & Deal Resistance Summary', headers, rows, 'Squad_Escalations.pdf');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEscalation.title || !newEscalation.description) return;

    try {
      setSubmitting(true);
      await teamApi.escalateToManager({
        type: newEscalation.type,
        title: newEscalation.title,
        description: newEscalation.description,
        dealTitle: newEscalation.dealTitle,
        priority: newEscalation.priority,
      });
      setIsModalOpen(false);
      setNewEscalation({
        type: 'Deal Resistance',
        title: '',
        description: '',
        dealTitle: 'Apex Cloud Systems ($86,000)',
        priority: 'High',
      });
      setSuccessMsg('Escalation routed to Sales Manager David Kim successfully!');
      setTimeout(() => setSuccessMsg(null), 4000);
      fetchEscalations();
    } catch (err) {
      console.error('Error submitting escalation:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Feedback Banner */}
      {successMsg && (
        <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-500/20 to-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-sm font-semibold flex items-center justify-between shadow-sm animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-emerald-500/20 rounded-full">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="hover:bg-emerald-500/20 p-1 rounded-full transition-colors text-xl leading-none">
            &times;
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-gradient-to-r from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark/80 rounded-2xl border border-slate-200 dark:border-border-dark shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="gold" size="sm">Governance & Escalations</Badge>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{currentUser?.teamName || 'Commercial Sales Squad'}</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-3 tracking-tight">
            <div className="p-2 bg-rose-500/10 rounded-xl">
              <ShieldAlert className="w-6 h-6 text-rose-500" />
            </div>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-300">
              Tickets & Sales Escalations
            </span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-xl">
            Resolve customer service blocks and route deal delay and jam directly to Sales Management.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="primary"
            size="md"
            onClick={() => setIsModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
            className="shadow-md hover:shadow-lg transition-all"
          >
            New Escalation
          </Button>
        </div>
      </div>

      {/* Manager Route Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-brand-navy via-brand-navy/95 to-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-6 border border-white/10 shadow-xl overflow-hidden relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-gold/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-gold/30 to-brand-gold/10 flex items-center justify-center font-bold font-heading text-brand-gold text-2xl border border-brand-gold/20 shadow-inner">
            DK
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg">{manager.name}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-blue/20 text-brand-blue border border-brand-blue/30">
                {manager.role}
              </span>
            </div>
            <div className="text-sm text-slate-300 mt-1 flex items-center gap-2">
              <span>{manager.email}</span>
              <span className="text-slate-500">•</span>
              <span>Enterprise Sales Governance</span>
            </div>
          </div>
        </div>
        <div className="text-sm text-slate-300 max-w-sm text-left sm:text-right relative z-10 bg-white/5 p-3 rounded-xl backdrop-blur-sm border border-white/10">
          Direct escalation path for deal concessions &gt;15%, legal redlines, and executive resource requests.
        </div>
      </div>

      {/* Escalations List */}
      {loading ? (
        <div className="flex justify-center p-20">
          <div className="w-10 h-10 border-4 border-brand-blue border-t-transparent rounded-full animate-spin shadow-lg" />
        </div>
      ) : escalations.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 rounded-2xl border-2 border-dashed border-slate-300 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark/50">
          <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mb-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-500" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">No active escalations</h3>
          <p className="text-sm text-slate-500 max-w-md text-center">All squad deals and customer tickets are currently progressing within standard operational thresholds. Great job!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {escalations.map((esc) => (
            <div
              key={esc.id}
              className="group p-6 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col h-full relative overflow-hidden"
            >
              <div className={`absolute top-0 left-0 w-1 h-full ${esc.priority === 'Critical' ? 'bg-rose-500' : 'bg-amber-500'}`} />
              
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1.5 shadow-sm ${
                    esc.priority === 'Critical' 
                      ? 'bg-rose-500 text-white' 
                      : 'bg-amber-500 text-white'
                  }`}>
                    <AlertTriangle className="w-3 h-3" />
                    {esc.priority} Priority
                  </span>
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-surface-dark-elevated border border-slate-200 dark:border-border-dark">
                    {esc.type}
                  </span>
                </div>

                <Badge variant={esc.status === 'Resolved' ? 'success' : 'warning'} size="sm" className="shadow-sm">
                  {esc.status}
                </Badge>
              </div>

              <div className="flex-1">
                <h3 className="font-bold text-base text-slate-900 dark:text-white mb-2 group-hover:text-brand-blue transition-colors">
                  {esc.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                  {esc.description}
                </p>
              </div>

              {esc.dealTitle && (
                <div className="mt-4 p-3 rounded-xl bg-brand-blue/5 border border-brand-blue/10 flex items-center gap-2">
                  <div className="p-1.5 bg-brand-blue/20 rounded-lg">
                    <AlertTriangle className="w-4 h-4 text-brand-blue" />
                  </div>
                  <span className="text-xs text-brand-blue font-bold">
                    Deal: {esc.dealTitle}
                  </span>
                </div>
              )}

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-border-dark/60 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5" />
                  <span className="font-medium text-slate-700 dark:text-slate-300">{esc.submittedBy}</span>
                  <ArrowRight className="w-3 h-3 mx-1 text-slate-300" />
                  <span className="font-medium text-slate-700 dark:text-slate-300">{esc.escalatedTo}</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  {new Date(esc.createdAt).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Escalation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-fade-in">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden transform scale-100 transition-transform">
            <div className="px-6 py-4 bg-slate-50 dark:bg-surface-dark-elevated border-b border-slate-200 dark:border-border-dark flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-brand-blue" />
                Route Escalation
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-2xl leading-none">
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5 text-sm">
              <div className="p-4 rounded-xl bg-brand-blue/5 border border-brand-blue/20 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-brand-blue/20 flex items-center justify-center font-bold text-brand-blue text-sm">DK</div>
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">Routing to David Kim</div>
                  <div className="text-xs text-slate-500">Sales Manager • Enterprise Sales Governance</div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">Escalation Category</label>
                  <select
                    value={newEscalation.type}
                    onChange={(e) => setNewEscalation({ ...newEscalation, type: e.target.value as any })}
                    className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-surface-dark text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-border-dark focus:ring-2 focus:ring-brand-blue/50 focus:border-brand-blue transition-all shadow-sm"
                  >
                    <option value="Deal Resistance">Deal Resistance & Concession Request</option>
                    <option value="High-Tier Discount">High-Tier Enterprise Discount Approval (&gt;15%)</option>
                    <option value="Workload Bottleneck">Rep Workload Delay and Jam / Over-capacity</option>
                    <option value="Executive Access Required">Executive C-Suite Sponsorship</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">Subject</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Cloud Systems - 15% discount approval"
                    value={newEscalation.title}
                    onChange={(e) => setNewEscalation({ ...newEscalation, title: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-surface-dark text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-border-dark focus:ring-2 focus:ring-brand-blue/50 focus:border-brand-blue transition-all shadow-sm"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">Details & Rationale</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Explain why this requires Sales Manager intervention..."
                    value={newEscalation.description}
                    onChange={(e) => setNewEscalation({ ...newEscalation, description: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-white dark:bg-surface-dark text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-border-dark focus:ring-2 focus:ring-brand-blue/50 focus:border-brand-blue transition-all shadow-sm resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-border-dark">
                <Button variant="outline" size="md" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                <Button variant="primary" size="md" type="submit" loading={submitting} icon={<Send className="w-4 h-4" />} className="shadow-md">
                  Submit Escalation
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
