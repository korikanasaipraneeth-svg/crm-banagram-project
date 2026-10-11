import React, { useState } from 'react';
import {
  X,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  DollarSign,
  Calendar,
  FileText,
  UserCheck
} from 'lucide-react';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { FormField, FieldErrorText, FormErrorBanner } from '../common/FormError';
import {
  validateRequired,
  validateNumeric,
  validateDate
} from '../../utils/formValidation';
import { DealStage, Deal } from '../../types/crm';

export interface StageTransitionPayload {
  dealId: string;
  fromStage: DealStage;
  toStage: DealStage;
  // Specific fields
  finalContractValue?: number;
  expectedStartDate?: string;
  lossReason?: string;
  competitorName?: string;
  notes?: string;
  decisionMakerName?: string;
  targetSignDate?: string;
}

export interface StageTransitionModalProps {
  isOpen: boolean;
  onClose: () => void;
  deal: Deal | null;
  targetStage: DealStage | null;
  onConfirmTransition: (payload: StageTransitionPayload) => Promise<void> | void;
}

export const StageTransitionModal: React.FC<StageTransitionModalProps> = ({
  isOpen,
  onClose,
  deal,
  targetStage,
  onConfirmTransition,
}) => {
  if (!isOpen || !deal || !targetStage) return null;

  const isWinning = targetStage === 'WON';
  const isLosing = targetStage === 'LOST';
  const isNegotiating = targetStage === 'IN_NEGOTIATION';
  const isProposing = targetStage === 'PROPOSAL_SUBMITTED';

  // Form states
  const [contractValue, setContractValue] = useState<number>(deal.value || 0);
  const [expectedStartDate, setExpectedStartDate] = useState<string>('');
  const [lossReason, setLossReason] = useState<string>('COMPETITOR');
  const [competitorName, setCompetitorName] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [decisionMakerName, setDecisionMakerName] = useState<string>('');
  const [targetSignDate, setTargetSignDate] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const newErrors: Record<string, string> = {};

    // Validate based on stage transition rules
    if (isWinning) {
      const valErr = validateNumeric(contractValue, { min: 1, fieldName: 'Final contract value' });
      if (!valErr.isValid && valErr.error) newErrors.contractValue = valErr.error;

      const dateErr = validateDate(expectedStartDate, { required: true, fieldName: 'Expected commencement date' });
      if (!dateErr.isValid && dateErr.error) newErrors.expectedStartDate = dateErr.error;

      const notesErr = validateRequired(notes, 'Closing win summary');
      if (!notesErr.isValid && notesErr.error) newErrors.notes = notesErr.error;
    } else if (isLosing) {
      const notesErr = validateRequired(notes, 'Loss analysis reason');
      if (!notesErr.isValid && notesErr.error) newErrors.notes = notesErr.error;

      if (lossReason === 'COMPETITOR') {
        const compErr = validateRequired(competitorName, 'Selected competitor');
        if (!compErr.isValid && compErr.error) newErrors.competitorName = compErr.error;
      }
    } else if (isNegotiating) {
      const dmErr = validateRequired(decisionMakerName, 'Decision maker contact');
      if (!dmErr.isValid && dmErr.error) newErrors.decisionMakerName = dmErr.error;

      const signErr = validateDate(targetSignDate, { required: true, fieldName: 'Target execution date' });
      if (!signErr.isValid && signErr.error) newErrors.targetSignDate = signErr.error;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      await onConfirmTransition({
        dealId: deal.id,
        fromStage: deal.stage,
        toStage: targetStage,
        finalContractValue: contractValue,
        expectedStartDate,
        lossReason,
        competitorName,
        notes,
        decisionMakerName,
        targetSignDate,
      });
      onClose();
    } catch (err: any) {
      setSubmitError(err.message || 'Failed to execute stage transition.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4 animate-in zoom-in-95 duration-150 text-left">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Stage Transition Control
            </span>
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
              <span>Advance {deal.name}</span>
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Transition Preview Banner */}
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Current Stage</span>
            <div className="font-bold text-slate-700 dark:text-slate-300">{deal.stage}</div>
          </div>
          <ArrowRight className="w-4 h-4 text-brand-blue dark:text-cyan-400" />
          <div className="space-y-0.5 text-right">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Target Stage</span>
            <div>
              <Badge
                variant={isWinning ? 'success' : isLosing ? 'danger' : 'info'}
                size="sm"
              >
                {targetStage}
              </Badge>
            </div>
          </div>
        </div>

        {submitError && <FormErrorBanner message={submitError} />}

        {/* Form Body with Required Fields */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* WINNING FIELDS */}
          {isWinning && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>Marking this deal as Won will trigger contract fulfillment and order booking.</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Final Contract Value ($) *" error={errors.contractValue}>
                  <div className="relative">
                    <DollarSign className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="number"
                      value={contractValue}
                      onChange={e => setContractValue(Number(e.target.value))}
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                      placeholder="120000"
                    />
                  </div>
                </FormField>

                <FormField label="Start / Commencement Date *" error={errors.expectedStartDate}>
                  <input
                    type="date"
                    value={expectedStartDate}
                    onChange={e => setExpectedStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  />
                </FormField>
              </div>

              <FormField label="Closing Win Summary & Notes *" error={errors.notes}>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Summarize key decision factors, pricing terms, and implementation timeline..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                />
              </FormField>
            </div>
          )}

          {/* LOSING FIELDS */}
          {isLosing && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-rose-50/80 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/40 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
                <span>Closing this deal as Lost removes it from active revenue pipeline forecasts.</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Primary Loss Reason *">
                  <select
                    value={lossReason}
                    onChange={e => setLossReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  >
                    <option value="COMPETITOR">Lost to Competitor</option>
                    <option value="BUDGET">Budget / Pricing Constraint</option>
                    <option value="TIMING">Project Postponed / Timing</option>
                    <option value="FEATURE_GAP">Product / Feature Gap</option>
                    <option value="NO_DECISION">Internal Priority / No Decision</option>
                  </select>
                </FormField>

                {lossReason === 'COMPETITOR' && (
                  <FormField label="Winning Competitor *" error={errors.competitorName}>
                    <input
                      type="text"
                      value={competitorName}
                      onChange={e => setCompetitorName(e.target.value)}
                      placeholder="e.g. Competitor X"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                    />
                  </FormField>
                )}
              </div>

              <FormField label="Debrief Analysis / Customer Feedback *" error={errors.notes}>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Explain why the customer decided not to proceed and future re-engagement window..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                />
              </FormField>
            </div>
          )}

          {/* NEGOTIATION FIELDS */}
          {isNegotiating && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Decision Maker Contact *" error={errors.decisionMakerName}>
                  <input
                    type="text"
                    value={decisionMakerName}
                    onChange={e => setDecisionMakerName(e.target.value)}
                    placeholder="Name & role of executive sponsor"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  />
                </FormField>

                <FormField label="Target Contract Execution Date *" error={errors.targetSignDate}>
                  <input
                    type="date"
                    value={targetSignDate}
                    onChange={e => setTargetSignDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                  />
                </FormField>
              </div>

              <FormField label="Negotiation Priorities & Terms">
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Record commercial parameters, discount authorizations, or legal redlines..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                />
              </FormField>
            </div>
          )}

          {/* PROPOSAL FIELDS */}
          {isProposing && (
            <div className="space-y-3">
              <FormField label="Proposal Notes & Scope Definition">
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Proposal document sent, deliverables scope, and expected customer review window..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
                />
              </FormField>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <Button variant="ghost" size="sm" type="button" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              variant={isWinning ? 'primary' : isLosing ? 'danger' : 'primary'}
              size="sm"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Confirming...' : `Confirm Stage Change`}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
