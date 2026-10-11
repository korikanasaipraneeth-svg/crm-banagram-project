import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { regionalApi, RegionalApprovalItem } from '../../services/regionalApi';
import {
  CheckSquare,
  CheckCircle2,
  XCircle,
  ArrowUpRight,
  AlertTriangle,
  RefreshCw,
  Clock,
  Building2,
  DollarSign
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const RegionalApprovalsPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const regionName = currentUser?.regionName || (currentUser as any)?.region || 'North America';

  const [approvals, setApprovals] = useState<RegionalApprovalItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedItem, setSelectedItem] = useState<RegionalApprovalItem | null>(null);
  const [decisionNote, setDecisionNote] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<string>('');

  const loadApprovals = async () => {
    setIsLoading(true);
    try {
      const res = await regionalApi.getApprovals(regionName, tenantId);
      setApprovals(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadApprovals();
  }, [regionName, tenantId]);

  const handleAction = async (action: 'APPROVE' | 'REJECT' | 'ESCALATE') => {
    if (!selectedItem) return;
    try {
      await regionalApi.actionApproval(selectedItem.id, action, decisionNote, regionName, tenantId);
      setToastMsg(`Request ${action === 'APPROVE' ? 'Approved' : (action === 'REJECT' ? 'Rejected' : 'Escalated')} successfully!`);
      setSelectedItem(null);
      setDecisionNote('');
      loadApprovals();
      setTimeout(() => setToastMsg(''), 4000);
    } catch (err: any) {
      appToast.error(err.message || 'Failed to action approval request');
    }
  };

  const pendingCount = approvals.filter(a => a.status === 'PENDING').length;

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Regional Executive Governance</Badge>
            <span className="text-xs text-slate-400 font-mono">&bull; Region: {regionName}</span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            Approvals & Escalations Console
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Review branch commercial exceptions, contract discount approvals, and lead rebalancing requests.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadApprovals}
          disabled={isLoading}
          icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
        >
          Refresh
        </Button>
      </div>

      {toastMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center gap-2.5 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Grid of Approvals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white">
              Pending Authorization Queue ({pendingCount})
            </h2>
            <span className="text-xs text-slate-400">{approvals.length} total logged</span>
          </div>

          <div className="space-y-3">
            {approvals.map((a) => (
              <div
                key={a.id}
                onClick={() => { setSelectedItem(a); setDecisionNote(''); }}
                className={`p-5 rounded-3xl border transition-all cursor-pointer ${
                  selectedItem?.id === a.id
                    ? 'bg-slate-50 dark:bg-slate-800/80 border-brand-blue ring-2 ring-brand-blue/20 shadow-md'
                    : 'bg-white dark:bg-surface-dark border-slate-200/90 dark:border-border-dark hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold text-brand-blue uppercase">{a.type.replace(/_/g, ' ')}</span>
                      <span className="text-slate-300">&bull;</span>
                      <span className="text-xs text-slate-400">{a.branchName}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{a.title}</h3>
                  </div>
                  <Badge variant={a.status === 'PENDING' ? 'amber' : (a.status === 'APPROVED' ? 'emerald' : 'rose')} size="sm">
                    {a.status}
                  </Badge>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 mb-3 line-clamp-2">
                  {a.details}
                </p>

                <div className="flex items-center justify-between text-[11px] pt-3 border-t border-slate-100 dark:border-slate-800/60 text-slate-500">
                  <span>Requested by: <strong>{a.requesterName}</strong> ({a.requesterRole})</span>
                  {a.amount && <span className="font-bold text-brand-blue">${a.amount.toLocaleString()} Deal Value</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Decision Pane */}
        <div className="lg:col-span-4 p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm">
          {selectedItem ? (
            <div className="space-y-4">
              <h3 className="text-sm font-bold font-heading text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                Review Request #{selectedItem.id}
              </h3>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white">{selectedItem.title}</h4>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11px]">{selectedItem.details}</p>
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800 text-[10px] text-slate-400">
                  Branch: {selectedItem.branchName}
                </div>
              </div>

              {selectedItem.status === 'PENDING' ? (
                <div className="space-y-3 pt-2">
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1 text-xs">
                      Executive Note / Stipulation
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Add stipulations, audit reasoning, or conditions for this decision..."
                      value={decisionNote}
                      onChange={(e) => setDecisionNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="space-y-2 pt-1">
                    <Button
                      variant="premium"
                      size="sm"
                      className="w-full bg-emerald-600 hover:bg-emerald-700"
                      icon={<CheckCircle2 className="w-4 h-4" />}
                      onClick={() => handleAction('APPROVE')}
                    >
                      Authorize & Approve
                    </Button>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 border-rose-200"
                        icon={<XCircle className="w-3.5 h-3.5" />}
                        onClick={() => handleAction('REJECT')}
                      >
                        Reject Request
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={<ArrowUpRight className="w-3.5 h-3.5" />}
                        onClick={() => handleAction('ESCALATE')}
                      >
                        Escalate Up
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 text-xs space-y-1">
                  <span className="font-bold text-emerald-800 dark:text-emerald-300">Action Completed</span>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Decision by {selectedItem.actionedBy} on {new Date(selectedItem.actionedAt || '').toLocaleDateString()}.
                  </p>
                  {selectedItem.decisionNote && (
                    <p className="text-[11px] text-slate-700 dark:text-slate-300 italic pt-1">
                      "{selectedItem.decisionNote}"
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-16 space-y-2 text-slate-400">
              <CheckSquare className="w-8 h-8 mx-auto stroke-1" />
              <p className="text-xs">Select an approval request from the queue to review details and record decision.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
