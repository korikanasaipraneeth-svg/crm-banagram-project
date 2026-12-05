import React, { useState } from 'react';
import { HITLApproval } from '../../types/ai';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/authApi';
import { crmStorage } from '../../services/crmStorage';
import { ShieldCheck, CheckCircle2, XCircle, Edit3, X, AlertTriangle } from 'lucide-react';
import { Button } from '../common/Button';

interface HITLModalProps {
  approval: HITLApproval | null;
  isOpen: boolean;
  onClose: () => void;
  onResolved: () => void;
}

export const HITLModal: React.FC<HITLModalProps> = ({
  approval,
  isOpen,
  onClose,
  onResolved,
}) => {
  const { currentUser } = useAuth();
  const [reviewNotes, setReviewNotes] = useState('');
  const [decision, setDecision] = useState<'APPROVED' | 'REJECTED' | 'MODIFIED' | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !approval) return null;

  const handleDecision = async (choice: 'APPROVED' | 'REJECTED' | 'MODIFIED') => {
    if (!currentUser) return;
    const action = choice === 'REJECTED' ? 'reject' : 'approve';
    try {
      await fetch(`/api/v1/approvals/${encodeURIComponent(approval.id)}/${action}`, {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({ notes: reviewNotes }),
      });
    } catch {}
    crmStorage.resolveHITLApproval(approval.id, choice, currentUser, reviewNotes);
    onResolved();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Human-in-the-Loop AI Review"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-xl rounded-2xl border border-cyan-500/30 bg-[#0B1628] text-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-400/20 text-cyan-400 border border-cyan-400/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold font-heading text-white">
                Human-in-the-Loop (HITL) AI Review
              </h3>
              <p className="text-xs text-slate-400">
                Governed Agent Decision Review & Immutable Audit Pipeline
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
            <div>
              <span className="text-slate-400 block text-[11px]">Autonomous Agent</span>
              <span className="font-bold text-cyan-400 text-sm">{approval.agentName}</span>
            </div>
            <div className="text-right">
              <span className="text-slate-400 block text-[11px]">AI Confidence Score</span>
              <span className="font-bold text-emerald-400 text-sm">
                {Math.round(approval.confidenceScore * 100)}%
              </span>
            </div>
          </div>

          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Trigger Event
            </span>
            <div className="p-2.5 rounded-lg bg-white/5 text-slate-200">
              {approval.triggerEvent}
            </div>
          </div>

          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Proposed Action
            </span>
            <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-cyan-200 font-medium">
              {approval.proposedAction}
            </div>
          </div>

          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Reasoning & Signals
            </span>
            <div className="p-3 rounded-xl bg-black/40 text-slate-300 italic border border-white/5">
              "{approval.reasoning}"
            </div>
          </div>

          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Source Data References
            </span>
            <div className="flex flex-wrap gap-1.5">
              {approval.sourceReferences.map((ref, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-md bg-white/10 text-slate-300 text-[11px] font-mono"
                >
                  {ref}
                </span>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Reviewer Notes / Modification Rationale
            </label>
            <textarea
              value={reviewNotes}
              onChange={e => setReviewNotes(e.target.value)}
              placeholder="Add optional compliance feedback or modification details..."
              className="w-full px-3 py-2 rounded-xl bg-surface-dark-elevated border border-white/10 text-white placeholder-slate-500 text-xs focus:ring-1 focus:ring-cyan-400 focus:outline-none"
              rows={2}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-4 border-t border-white/10 bg-black/30 flex items-center justify-end gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
          >
            Cancel
          </Button>

          <button
            onClick={() => handleDecision('REJECTED')}
            className="px-3.5 py-2 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/30 hover:bg-rose-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <XCircle className="w-4 h-4" />
            Reject Action
          </button>

          <button
            onClick={() => handleDecision('MODIFIED')}
            className="px-3.5 py-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <Edit3 className="w-4 h-4" />
            Modify & Approve
          </button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => handleDecision('APPROVED')}
            icon={<CheckCircle2 className="w-4 h-4" />}
          >
            Approve & Execute
          </Button>
        </div>
      </div>
    </div>
  );
};
