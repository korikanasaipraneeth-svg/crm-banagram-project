import React, { useState } from 'react';
import { Lead } from '../../types/crm';
import { User } from '../../types/auth';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { Send, X, ArrowRight, UserCheck, Shield } from 'lucide-react';
import { Button } from '../common/Button';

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
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !lead) return null;

  // Filter possible assignees based on BDE -> Sales Manager -> Sales Executive flow
  const targetUsers = allDemoUsers.filter(u => {
    if (currentUser?.role === 'Business Development Executive') {
      return u.role === 'Sales Manager' || u.role === 'Sales Executive';
    }
    if (currentUser?.role === 'Sales Manager') {
      return u.role === 'Sales Executive' || u.role === 'Team Lead';
    }
    return u.id !== currentUser?.id;
  });

  const handleForward = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId || !reason.trim() || !currentUser) return;

    const newOwner = allDemoUsers.find(u => u.id === selectedUserId);
    if (!newOwner) return;

    setIsSubmitting(true);
    crmStorage.forwardLead({
      leadId: lead.id,
      forwardedByUser: currentUser,
      newOwner,
      reason,
    });

    setIsSubmitting(false);
    onForwarded();
    onClose();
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

        {/* Lead Info */}
        <form onSubmit={handleForward}>
          <div className="p-6 space-y-4 text-xs">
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
              <select
                value={selectedUserId}
                onChange={e => setSelectedUserId(e.target.value)}
                required
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-brand-blue focus:outline-none"
              >
                <option value="">-- Choose New Assignee --</option>
                {targetUsers.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.name} — {u.role} ({u.organizationName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5">
                Forwarding Reason / Context Notes *
              </label>
              <textarea
                value={reason}
                onChange={e => setReason(e.target.value)}
                required
                rows={3}
                placeholder="Explain why the lead is being forwarded (e.g. 'Lead qualified with confirmed budget >$50k; needs proposal and pricing negotiation')..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-brand-blue focus:outline-none"
              />
            </div>

            {/* Historical chain preview */}
            {lead.forwardingHistory.length > 0 && (
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Previous Ownership Trail ({lead.forwardingHistory.length})
                </span>
                <div className="space-y-1.5 max-h-24 overflow-y-auto">
                  {lead.forwardingHistory.map((fwd, idx) => (
                    <div key={idx} className="p-2 rounded-lg bg-slate-100 dark:bg-surface-dark text-[11px] text-slate-500">
                      <strong>{fwd.forwardedByName}</strong> transferred to <strong>{fwd.newOwnerName}</strong> on {new Date(fwd.timestamp).toLocaleDateString()}
                    </div>
                  ))}
                </div>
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
              disabled={isSubmitting || !selectedUserId || !reason.trim()}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Confirm Forward
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
