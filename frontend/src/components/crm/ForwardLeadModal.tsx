import React, { useState } from 'react';
import { Lead } from '../../types/crm';
import { User } from '../../types/auth';
import { useAuth } from '../../context/AuthContext';
import { crmStorage, isDemoMode } from '../../services/crmStorage';
import { executiveApi } from '../../services/executiveApi';
import { Send, X, ArrowRight, UserCheck, Shield, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { OwnershipTimeline } from './OwnershipTimeline';

interface ForwardLeadModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onForwarded: () => void;
}

export const ForwardLeadModal: React.FC<ForwardLeadModalProps> = ({
  lead,
  isOpen,
  onClose,
  onForwarded,
}) => {
  const { currentUser, allDemoUsers } = useAuth();
  const [selectedUserId, setSelectedUserId] = useState('');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (!isOpen || !lead) return null;

  // Issue #24 & #25: Filter possible assignees strictly based on organizational workflow
  // BDE -> Sales Manager ONLY (BDE cannot forward to Sales Executive)
  // Sales Manager -> Sales Executive OR Team Lead ONLY (within authorized scope)
  const isBde = currentUser?.role === 'Business Development Executive' || (currentUser?.role as string) === 'BDE';
  const isSalesManager = currentUser?.role === 'Sales Manager';
  const isAdmin = currentUser?.role === 'Organization Admin' || currentUser?.role === 'Platform Admin';

  const targetUsers = allDemoUsers.filter(u => {
    // Exclude current user and inactive accounts
    if (u.id === currentUser?.id) return false;
    if (u.status === 'INACTIVE') return false;

    // Multi-tenant boundary check: must belong to the same organization/tenant
    if (currentUser?.organizationId && u.organizationId && u.organizationId !== currentUser.organizationId) {
      return false;
    }

    // Issue #24: BDE may ONLY forward to Sales Manager
    if (isBde) {
      return u.role === 'Sales Manager';
    }

    // Issue #25: Sales Manager may ONLY route to Sales Executive or Team Lead
    if (isSalesManager) {
      return u.role === 'Sales Executive' || u.role === 'Team Lead';
    }

    // Admin / Executive override
    if (isAdmin) {
      return ['Sales Manager', 'Team Lead', 'Sales Executive', 'Business Development Executive'].includes(u.role);
    }

    return false;
  });

  const validateReason = (val: string): boolean => {
    const trimmed = val.trim();
    if (!trimmed) {
      setReasonError('Forwarding reason is required.');
      return false;
    }
    if (trimmed.length < 10) {
      setReasonError(`Reason must be at least 10 characters (currently ${trimmed.length}).`);
      return false;
    }
    const blocked = ['test', 'abc', 'asdf', 'n/a', 'na', 'none', 'testing', '123', '1234', '12345', 'blank', 'no reason'];
    if (blocked.includes(trimmed.toLowerCase())) {
      setReasonError('Please avoid generic placeholder text. Describe qualification criteria or customer requirements.');
      return false;
    }
    setReasonError(null);
    return true;
  };

  const handleReasonChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setReason(val);
    if (reasonError || val.length >= 10) {
      validateReason(val);
    }
  };

  const handleForward = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!selectedUserId) {
      setSubmitError('Please select an eligible assignee.');
      return;
    }

    if (!validateReason(reason)) {
      return;
    }

    if (!currentUser) {
      setSubmitError('You must be logged in to forward leads.');
      return;
    }

    const newOwner = allDemoUsers.find(u => u.id === selectedUserId);
    if (!newOwner) {
      setSubmitError('Selected assignee could not be found.');
      return;
    }

    try {
      setIsSubmitting(true);
      crmStorage.forwardLead({
        leadId: lead.id,
        forwardedByUser: currentUser,
        newOwner,
        reason: reason.trim(),
      });

      if (!isDemoMode()) {
        try {
          await executiveApi.updateLead(lead.id, {
            assignedToId: newOwner.id,
            assignedToName: newOwner.name,
            status: 'QUALIFIED',
          });
        } catch (apiErr: any) {
          console.warn('[ForwardLeadModal] Backend updateLead sync note:', apiErr);
        }
      }

      setIsSubmitting(false);
      onForwarded();
      onClose();
    } catch (err: any) {
      setIsSubmitting(false);
      setSubmitError(err.message || 'Failed to forward lead.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-border-dark flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue dark:text-cyan-400">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Forward Lead Ownership
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Audited CRM handoff preserving ownership history
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lead Info & Form */}
        <form onSubmit={handleForward}>
          <div className="p-6 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
            
            {/* Policy Context Alert */}
            {isBde && (
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/50 flex items-start gap-2 text-blue-900 dark:text-blue-200">
                <Info className="w-4 h-4 text-brand-blue shrink-0 mt-0.5" />
                <div className="text-[11px] leading-relaxed">
                  <strong className="font-bold">BDE Policy (Issue #24):</strong> Business Development Executives must forward leads directly to a <strong>Sales Manager</strong>. Handoff to Sales Executives is prohibited until management reviews and routes the lead.
                </div>
              </div>
            )}

            {isSalesManager && (
              <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/50 flex items-start gap-2 text-purple-900 dark:text-purple-200">
                <Shield className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-relaxed">
                  <strong className="font-bold">Sales Manager Routing (Issue #25):</strong> You may route this qualified lead to a <strong>Sales Executive</strong> or <strong>Team Lead</strong> within your authorized organization scope.
                </div>
              </div>
            )}

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark border border-slate-200 dark:border-border-dark">
              <div className="font-semibold text-slate-900 dark:text-white text-sm">
                {lead.firstName} {lead.lastName}
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                {lead.title} at <strong className="text-slate-700 dark:text-slate-300">{lead.company}</strong>
              </div>
              <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500">
                <span>Current Owner: <strong className="text-brand-blue dark:text-cyan-400">{lead.assignedToName || 'Unassigned'}</strong></span>
                <span>&bull;</span>
                <span>Status: <strong className="text-emerald-500">{lead.status}</strong></span>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5">
                Select New Owner (Role-Based Handoff) *
              </label>
              {targetUsers.length === 0 ? (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-xs">
                  No eligible assignees found matching your authorized organizational routing policy.
                </div>
              ) : (
                <select
                  value={selectedUserId}
                  onChange={e => setSelectedUserId(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-brand-blue focus:outline-none"
                >
                  <option value="">-- Choose New Assignee --</option>
                  {targetUsers.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.name} — {u.role} ({u.organizationName || 'Current Organization'})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  Forwarding Reason / Context Notes * (Issue #26)
                </label>
                <span className={`text-[10px] font-mono ${
                  reason.trim().length >= 10 ? 'text-emerald-500 font-bold' : 'text-slate-400'
                }`}>
                  {reason.trim().length}/500 chars (min 10)
                </span>
              </div>
              <textarea
                value={reason}
                onChange={handleReasonChange}
                required
                rows={3}
                placeholder="Explain why the lead is being forwarded (e.g. 'Lead qualified with confirmed budget >$50k; needs proposal and pricing negotiation')..."
                className={`w-full px-3 py-2 rounded-xl border bg-white dark:bg-surface-dark text-slate-900 dark:text-white text-xs focus:ring-2 focus:outline-none ${
                  reasonError
                    ? 'border-red-400 dark:border-red-500 focus:ring-red-400'
                    : 'border-slate-300 dark:border-border-dark focus:ring-brand-blue'
                }`}
              />
              {reasonError && (
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-red-500 font-medium animate-in fade-in">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{reasonError}</span>
                </div>
              )}
            </div>

            {/* Standardized Ownership History Timeline (Issue #27) */}
            <div className="pt-2 border-t border-slate-200 dark:border-border-dark">
              <OwnershipTimeline
                history={lead.forwardingHistory}
                entityName={`${lead.firstName} ${lead.lastName}`}
                entityType="Lead"
                maxHeight="max-h-48"
                compact
              />
            </div>

            {submitError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                <span>{submitError}</span>
              </div>
            )}
          </div>

          <div className="p-4 border-t border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark flex items-center justify-end gap-2.5">
            <Button variant="ghost" size="sm" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={isSubmitting || !selectedUserId || reason.trim().length < 10 || !!reasonError}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              {isSubmitting ? 'Transferring...' : 'Confirm Forward'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
