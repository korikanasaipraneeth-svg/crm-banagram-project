import React, { useState } from 'react';
import {
  X,
  PhoneCall,
  Clock,
  Smile,
  Meh,
  Frown,
  Calendar,
  AlertCircle,
  CheckCircle2,
  PhoneForwarded,
  PhoneMissed,
  PhoneOff,
  UserCheck,
} from 'lucide-react';
import { Button } from '../common/Button';
import { FormField, FormErrorBanner } from '../common/FormError';
import { MentionTextarea } from '../common/MentionInput';
import { validateRequired, validateSubject } from '../../utils/formValidation';
import { salesApi } from '../../services/salesApi';

export type CallOutcome =
  | 'CONNECTED'
  | 'LEFT_VOICEMAIL'
  | 'BUSY'
  | 'WRONG_NUMBER'
  | 'NO_ANSWER';

export type CallSentiment = 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';

export interface CallLoggerModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: 'LEAD' | 'DEAL' | 'CUSTOMER';
  entityId: string;
  entityName: string;
  contactPerson?: string;
  contactPhone?: string;
  onCallLogged?: (activity: any) => void;
}

export const CallLoggerModal: React.FC<CallLoggerModalProps> = ({
  isOpen,
  onClose,
  entityType,
  entityId,
  entityName,
  contactPerson,
  contactPhone,
  onCallLogged,
}) => {
  const [outcome, setOutcome] = useState<CallOutcome>('CONNECTED');
  const [durationMinutes, setDurationMinutes] = useState<number>(5);
  const [durationSeconds, setDurationSeconds] = useState<number>(0);
  const [sentiment, setSentiment] = useState<CallSentiment>('POSITIVE');
  const [subject, setSubject] = useState<string>(`Call with ${contactPerson || entityName}`);
  const [notes, setNotes] = useState<string>('');
  
  // Follow-up scheduling toggle
  const [createFollowup, setCreateFollowup] = useState<boolean>(true);
  const [followupTitle, setFollowupTitle] = useState<string>(`Follow-up call with ${contactPerson || entityName}`);
  const [followupDate, setFollowupDate] = useState<string>(
    new Date(Date.now() + 2 * 24 * 3600000).toISOString().split('T')[0]
  );
  const [followupPriority, setFollowupPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('HIGH');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const newErrors: Record<string, string> = {};

    const subErr = validateSubject(subject, 'Call subject');
    if (!subErr.isValid && subErr.error) newErrors.subject = subErr.error;

    const notesErr = validateRequired(notes, 'Call notes');
    if (!notesErr.isValid && notesErr.error) newErrors.notes = notesErr.error;

    if (createFollowup) {
      const folErr = validateRequired(followupTitle, 'Follow-up title');
      if (!folErr.isValid && folErr.error) newErrors.followupTitle = folErr.error;

      if (!followupDate) {
        newErrors.followupDate = 'Follow-up due date is required.';
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const totalDurationSec = (Number(durationMinutes) || 0) * 60 + (Number(durationSeconds) || 0);

      // 1. Log the call activity
      const activityPayload = {
        action: `Logged Phone Call (${outcome.replace('_', ' ')})`,
        activityType: 'CALL',
        recordType: entityType,
        recordId: entityId,
        recordTitle: entityName,
        title: subject,
        status: outcome === 'CONNECTED' ? 'SUCCESS' : 'WARNING',
        metadata: {
          outcome,
          durationSeconds: totalDurationSec,
          sentiment,
          notes,
          contactPerson: contactPerson || 'Primary Contact',
          contactPhone: contactPhone || 'Direct Dial',
        },
      };

      const res = await salesApi.logActivity(activityPayload);

      // 2. Schedule follow-up if requested
      if (createFollowup) {
        await salesApi.createFollowup({
          customer: entityName,
          contactPerson: contactPerson || entityName,
          activityType: 'CALL',
          title: followupTitle,
          dueDate: followupDate,
          priority: followupPriority,
          relatedRecordType: entityType === 'LEAD' ? 'LEAD' : 'DEAL',
          relatedRecordId: entityId,
          notes: `Created from call: ${subject}\nNotes: ${notes.slice(0, 150)}`,
        });
      }

      if (onCallLogged) {
        onCallLogged(res.data || activityPayload);
      }
      onClose();
    } catch (err: any) {
      setServerError(err.message || 'Failed to log call activity.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const outcomeIcons: Record<CallOutcome, { label: string; icon: any; color: string }> = {
    CONNECTED: { label: 'Connected', icon: UserCheck, color: 'text-emerald-500 border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/20' },
    LEFT_VOICEMAIL: { label: 'Left Voicemail', icon: PhoneForwarded, color: 'text-amber-500 border-amber-500/40 bg-amber-50 dark:bg-amber-950/20' },
    BUSY: { label: 'Busy Line', icon: PhoneOff, color: 'text-rose-500 border-rose-500/40 bg-rose-50 dark:bg-rose-950/20' },
    WRONG_NUMBER: { label: 'Wrong Number', icon: AlertCircle, color: 'text-rose-500 border-rose-500/40 bg-rose-50 dark:bg-rose-950/20' },
    NO_ANSWER: { label: 'No Answer', icon: PhoneMissed, color: 'text-slate-500 border-slate-500/40 bg-slate-50 dark:bg-slate-800/40' },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4 animate-in zoom-in-95 duration-150 text-left">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Call Outcome &amp; Activity Logger
            </span>
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
              <PhoneCall className="w-4 h-4 text-emerald-500" />
              <span>Log Call with {contactPerson || entityName}</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {entityName} {contactPhone && `• ${contactPhone}`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {serverError && <FormErrorBanner message={serverError} />}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Outcome Selector */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Call Outcome *
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(outcomeIcons) as CallOutcome[]).map((key) => {
                const item = outcomeIcons[key];
                const Icon = item.icon;
                const isSelected = outcome === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setOutcome(key)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                      isSelected
                        ? item.color + ' ring-2 ring-brand-blue/30'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-surface-dark-subtle text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Duration & Sentiment */}
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Call Duration">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type="number"
                    min="0"
                    max="180"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white pr-7 text-xs"
                  />
                  <span className="absolute right-2.5 top-2.5 text-[10px] text-slate-400">min</span>
                </div>
                <div className="relative flex-1">
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={durationSeconds}
                    onChange={(e) => setDurationSeconds(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white pr-7 text-xs"
                  />
                  <span className="absolute right-2.5 top-2.5 text-[10px] text-slate-400">sec</span>
                </div>
              </div>
            </FormField>

            <FormField label="Call Sentiment">
              <div className="flex items-center gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => setSentiment('POSITIVE')}
                  className={`flex-1 py-1.5 px-2 rounded-xl border flex items-center justify-center gap-1 transition-all ${
                    sentiment === 'POSITIVE'
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 text-emerald-600 font-bold'
                      : 'border-slate-200 dark:border-slate-800 text-slate-500'
                  }`}
                >
                  <Smile className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-[10px]">Positive</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSentiment('NEUTRAL')}
                  className={`flex-1 py-1.5 px-2 rounded-xl border flex items-center justify-center gap-1 transition-all ${
                    sentiment === 'NEUTRAL'
                      ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 text-amber-600 font-bold'
                      : 'border-slate-200 dark:border-slate-800 text-slate-500'
                  }`}
                >
                  <Meh className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-[10px]">Neutral</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSentiment('NEGATIVE')}
                  className={`flex-1 py-1.5 px-2 rounded-xl border flex items-center justify-center gap-1 transition-all ${
                    sentiment === 'NEGATIVE'
                      ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-500 text-rose-600 font-bold'
                      : 'border-slate-200 dark:border-slate-800 text-slate-500'
                  }`}
                >
                  <Frown className="w-3.5 h-3.5 text-rose-500" />
                  <span className="text-[10px]">Negative</span>
                </button>
              </div>
            </FormField>
          </div>

          {/* Subject */}
          <FormField label="Subject / Purpose *" error={errors.subject}>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Discovery call on procurement timeline"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
            />
          </FormField>

          {/* Detailed Notes with @mentioning */}
          <FormField label="Discussion Summary & Notes *" error={errors.notes}>
            <MentionTextarea
              value={notes}
              onChange={(val) => setNotes(val)}
              rows={3}
              placeholder="Record key topics, objections, action points. Type @ to mention squad members..."
            />
          </FormField>

          {/* Follow-up Workflow Section */}
          <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-surface-dark-subtle space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={createFollowup}
                  onChange={(e) => setCreateFollowup(e.target.checked)}
                  className="rounded border-slate-300 text-brand-blue focus:ring-brand-blue"
                />
                <span className="font-bold text-slate-900 dark:text-white">
                  Schedule Follow-up Action
                </span>
              </label>
              <span className="text-[10px] text-slate-400">Automated reminder</span>
            </div>

            {createFollowup && (
              <div className="space-y-3 pt-1">
                <FormField label="Next Step Action *" error={errors.followupTitle}>
                  <input
                    type="text"
                    value={followupTitle}
                    onChange={(e) => setFollowupTitle(e.target.value)}
                    placeholder="e.g. Send technical proposal and architecture spec"
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark text-slate-900 dark:text-white text-xs"
                  />
                </FormField>

                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Due Date *" error={errors.followupDate}>
                    <input
                      type="date"
                      value={followupDate}
                      onChange={(e) => setFollowupDate(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark text-slate-900 dark:text-white text-xs"
                    />
                  </FormField>

                  <FormField label="Priority">
                    <select
                      value={followupPriority}
                      onChange={(e) => setFollowupPriority(e.target.value as any)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark text-slate-900 dark:text-white text-xs"
                    >
                      <option value="HIGH">High Priority</option>
                      <option value="MEDIUM">Medium Priority</option>
                      <option value="LOW">Low Priority</option>
                    </select>
                  </FormField>
                </div>
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <Button variant="ghost" size="sm" type="button" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving Touchpoint...' : 'Log Call & Next Steps'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
