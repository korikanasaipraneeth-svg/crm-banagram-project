import React, { useState, useEffect } from 'react';
import { teamApi, TeamApproval } from '../../services/teamApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useAuth } from '../../context/AuthContext';
import {
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Clock,
  User,
  AlertCircle
} from 'lucide-react';

export const TeamApprovalsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [approvals, setApprovals] = useState<TeamApproval[]>([]);
  const [loading, setLoading] = useState(true);
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [liveSynced, setLiveSynced] = useState(false);

  const fetchApprovals = async () => {
    try {
      setLoading(true);
      const res = await teamApi.getApprovals();
      setApprovals(res);
    } catch (err) {
      console.error('Error fetching approvals:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
    const unsubscribe = teamApi.subscribeToTeamEvents((event) => {
      setLiveSynced(true);
      if (['approval:actioned'].includes(event)) {
        fetchApprovals();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const headers = ['Type', 'Requester', 'Title', 'Details', 'Amount / Duration', 'Status', 'Submitted Date'];
    const rows = approvals.map(a => [a.type, a.requesterName, a.title, a.details, a.amountOrDays || 'N/A', a.status, new Date(a.submittedAt).toLocaleDateString()]);
    exportToExcel('Squad_Approvals_Requests.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Type', 'Requester', 'Request Title', 'Amount / Duration', 'Status'];
    const rows = approvals.map(a => [a.type, a.requesterName, a.title, a.amountOrDays || 'N/A', a.status]);
    exportToPdf('Squad Approvals & Rep Requests Log', 'Commercial Concession & Leave Request Decision Audit', headers, rows, 'Squad_Approvals.pdf');
  };

  const handleAction = async (id: string, decision: 'Approved' | 'Rejected' | 'Escalated to Sales Manager') => {
    try {
      setActioningId(id);
      await teamApi.actionApproval(id, decision);
      setFeedbackMsg(`Request successfully marked as ${decision}!`);
      setTimeout(() => setFeedbackMsg(null), 4000);
      fetchApprovals();
    } catch (err) {
      console.error('Error actioning approval:', err);
    } finally {
      setActioningId(null);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Feedback banner */}
      {feedbackMsg && (
        <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-500/20 to-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-sm font-semibold flex items-center justify-between shadow-sm animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-emerald-500/20 rounded-full">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <span>{feedbackMsg}</span>
          </div>
          <button onClick={() => setFeedbackMsg(null)} className="hover:bg-emerald-500/20 p-1 rounded-full transition-colors text-xl leading-none">
            &times;
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-gradient-to-r from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark/80 rounded-2xl border border-slate-200 dark:border-border-dark shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="gold" size="sm">Governance & Authority</Badge>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{currentUser?.teamName || 'Primary Squad'}</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white flex items-center gap-3 tracking-tight">
            <div className="p-2 bg-brand-navy/10 rounded-xl">
              <CheckCircle2 className="w-6 h-6 text-brand-navy" />
            </div>
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-300">
              Approvals & Rep Requests
            </span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-xl">
            Review commercial discount requests (&lt;15%), PTO leave approvals, and deal stage overrides.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center p-20">
          <div className="w-10 h-10 border-4 border-brand-blue border-t-transparent rounded-full animate-spin shadow-lg" />
        </div>
      ) : approvals.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 rounded-2xl border-2 border-dashed border-slate-300 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark/50">
          <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mb-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-500" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">No requests pending review</h3>
          <p className="text-sm text-slate-500 max-w-md text-center">All squad requests have been reviewed and processed. Your queue is clear!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {approvals.map((appr) => (
            <div
              key={appr.id}
              className="group p-6 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm hover:shadow-md transition-shadow relative overflow-hidden"
            >
              {appr.status === 'Pending' && (
                <div className="absolute top-0 left-0 w-1 h-full bg-brand-blue" />
              )}
              
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                <div className="flex-1 space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-blue/10 text-brand-blue border border-brand-blue/20">
                      {appr.type}
                    </span>
                    <Badge
                      variant={
                        appr.status === 'Approved' ? 'success' :
                        appr.status === 'Rejected' ? 'danger' :
                        appr.status.includes('Escalated') ? 'warning' : 'neutral'
                      }
                      size="sm"
                      className="shadow-sm"
                    >
                      {appr.status}
                    </Badge>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-lg text-slate-900 dark:text-white group-hover:text-brand-blue transition-colors">
                      {appr.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed max-w-3xl">
                      {appr.details}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    <div className="flex items-center gap-2 bg-slate-50 dark:bg-surface-dark-elevated px-3 py-1.5 rounded-lg border border-slate-100 dark:border-border-dark">
                      <User className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-500">Requester:</span>
                      <strong className="text-slate-900 dark:text-white">{appr.requesterName}</strong>
                    </div>
                    
                    {appr.amountOrDays && (
                      <div className="flex items-center gap-2 bg-brand-gold/5 px-3 py-1.5 rounded-lg border border-brand-gold/20">
                        <span className="text-slate-500">Amount / Duration:</span>
                        <strong className="text-brand-gold">{appr.amountOrDays}</strong>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-2 text-slate-400 ml-auto">
                      <Clock className="w-4 h-4" />
                      <span>{new Date(appr.submittedAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {appr.reviewerNotes && (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated border-l-4 border-slate-300 text-sm text-slate-600 dark:text-slate-300 italic shadow-inner mt-2">
                      <strong className="not-italic text-slate-700 dark:text-slate-200 block mb-1">Reviewer Note:</strong>
                      "{appr.reviewerNotes}"
                    </div>
                  )}
                </div>

                {appr.status === 'Pending' && (
                  <div className="flex flex-row md:flex-col items-stretch gap-2 shrink-0 md:w-48">
                    <button
                      disabled={actioningId === appr.id}
                      onClick={() => handleAction(appr.id, 'Approved')}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-bold flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve</span>
                    </button>
                    <button
                      disabled={actioningId === appr.id}
                      onClick={() => handleAction(appr.id, 'Rejected')}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-white dark:bg-surface-dark border-2 border-rose-100 dark:border-rose-900/30 hover:border-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 text-rose-600 dark:text-rose-400 font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Reject</span>
                    </button>
                    <button
                      disabled={actioningId === appr.id}
                      onClick={() => handleAction(appr.id, 'Escalated to Sales Manager')}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg disabled:opacity-50"
                    >
                      <ShieldAlert className="w-4 h-4 text-brand-gold" />
                      <span>Escalate</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
