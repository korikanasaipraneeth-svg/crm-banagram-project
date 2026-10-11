import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  RotateCcw,
  X
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const SalesApprovalsPage: React.FC = () => {
  const [approvals, setApprovals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedApproval, setSelectedApproval] = useState<any>(null);
  const [decisionNote, setDecisionNote] = useState('');
  const [actionType, setActionType] = useState<'APPROVE' | 'REJECT' | 'RETURN' | 'ESCALATE'>('APPROVE');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const loadApprovals = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getApprovals();
      setApprovals(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApprovals();
  }, []);

  const handleAction = async () => {
    if (!selectedApproval) return;
    try {
      await salesApi.actionApproval(selectedApproval.id, actionType, decisionNote);
      showToast(`Approval request ${actionType.toLowerCase()}d successfully.`);
      setIsModalOpen(false);
      setSelectedApproval(null);
      setDecisionNote('');
      loadApprovals();
    } catch (err: any) {
      appToast.error(err.message || 'Failed to process approval');
    }
  };

  const exportExcel = () => {
    const headers = ['Approval Title', 'Type', 'Customer', 'Requester', 'Requester Role', 'Amount ($)', 'Discount (%)', 'Status', 'Submitted At'];
    const rows = approvals.map((a) => [
      a.title,
      a.type,
      a.customer,
      a.requesterName,
      a.requesterRole,
      a.amount,
      a.discountPct,
      a.status,
      a.submittedAt
    ]);
    exportToExcel('Executive_Approvals_Report.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Title', 'Type', 'Customer', 'Requester', 'Amount ($)', 'Discount', 'Status'];
    const rows = approvals.map((a) => [
      a.title,
      a.type,
      a.customer,
      a.requesterName,
      `$${a.amount?.toLocaleString()}`,
      `${a.discountPct}%`,
      a.status
    ]);
    exportToPdf('Approval Management & Exception Control Report', 'Executive commercial discount & exception audit', headers, rows, 'Executive_Approvals_Report.pdf');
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
            <Badge variant="gold" size="sm">Executive Governance</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Approval Management & Exception Control
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Review commercial discount requests, terms adjustments, special pricing authorizations, and deal sign-offs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadApprovals} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Approvals Cards */}
      <div className="space-y-4">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading pending requests...</div>
        ) : approvals.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">No approval requests currently pending.</div>
        ) : (
          approvals.map((appr) => (
            <div
              key={appr.id}
              className="p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm space-y-4 text-xs"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-border-dark pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-base text-slate-900 dark:text-white">{appr.title}</span>
                    <Badge variant={appr.status === 'APPROVED' ? 'emerald' : appr.status === 'REJECTED' ? 'rose' : 'amber'} size="sm">
                      {appr.status}
                    </Badge>
                    <Badge variant="blue" size="sm">{appr.type}</Badge>
                  </div>
                  <div className="text-slate-500">
                    Customer: <strong className="text-slate-800 dark:text-slate-200">{appr.customer}</strong> &bull; Requester: <strong className="text-slate-800 dark:text-slate-200">{appr.requesterName}</strong> ({appr.requesterRole})
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Contract Amount</div>
                  <div className="text-lg font-extrabold font-heading text-slate-900 dark:text-white font-mono">
                    ${appr.amount?.toLocaleString()}
                  </div>
                  {appr.discountPct > 0 && (
                    <div className="text-rose-500 font-bold text-[11px]">{appr.discountPct}% Discount Requested</div>
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-slate-800 dark:text-slate-200">Justification: </span>
                {appr.reason}
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="text-[11px] text-slate-400 font-mono">
                  Submitted {new Date(appr.submittedAt).toLocaleString()}
                </div>

                {appr.status === 'PENDING' && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setSelectedApproval(appr);
                        setActionType('APPROVE');
                        setIsModalOpen(true);
                      }}
                      icon={<CheckCircle className="w-3.5 h-3.5" />}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setSelectedApproval(appr);
                        setActionType('REJECT');
                        setIsModalOpen(true);
                      }}
                      icon={<XCircle className="w-3.5 h-3.5" />}
                      className="text-rose-500 hover:text-rose-600"
                    >
                      Reject
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedApproval(appr);
                        setActionType('ESCALATE');
                        setIsModalOpen(true);
                      }}
                      icon={<ArrowUpRight className="w-3.5 h-3.5" />}
                    >
                      Escalate to Regional
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Action Modal */}
      {isModalOpen && selectedApproval && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {actionType === 'APPROVE' ? 'Confirm Approval' : actionType === 'REJECT' ? 'Reject Exception' : 'Escalate Exception'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-slate-500">
              {selectedApproval.title} for {selectedApproval.customer} (${selectedApproval.amount?.toLocaleString()})
            </p>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Manager Decision Note / Rationale</label>
              <textarea
                required
                rows={3}
                placeholder="Enter audit rationale for this governance action..."
                value={decisionNote}
                onChange={(e) => setDecisionNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <Button variant="secondary" size="sm" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleAction}>
                Confirm {actionType}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
