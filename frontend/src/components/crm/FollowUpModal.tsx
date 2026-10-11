import React, { useState } from 'react';
import {
  X,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  User,
  Flag,
  FileText,
  PhoneCall,
  Video,
  Mail,
  CheckSquare,
} from 'lucide-react';
import { Button } from '../common/Button';
import { FormField, FormErrorBanner } from '../common/FormError';
import { MentionTextarea } from '../common/MentionInput';
import { validateRequired } from '../../utils/formValidation';
import { salesApi } from '../../services/salesApi';

export interface FollowUpItem {
  id?: string;
  customer?: string;
  contactPerson?: string;
  title?: string;
  activityType?: 'CALL' | 'MEETING' | 'EMAIL' | 'TASK' | 'DEMO';
  dueDate?: string;
  priority?: 'HIGH' | 'MEDIUM' | 'LOW' | 'CRITICAL';
  status?: string;
  notes?: string;
  owner?: string;
}

export interface FollowUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: 'CREATE' | 'RESCHEDULE';
  existingFollowup?: FollowUpItem | null;
  entityType?: 'LEAD' | 'DEAL' | 'CUSTOMER';
  entityId?: string;
  entityName?: string;
  onSaved?: (followup: any) => void;
}

export const FollowUpModal: React.FC<FollowUpModalProps> = ({
  isOpen,
  onClose,
  mode = 'CREATE',
  existingFollowup,
  entityType = 'DEAL',
  entityId = '',
  entityName = '',
  onSaved,
}) => {
  const isReschedule = mode === 'RESCHEDULE' || Boolean(existingFollowup?.id);

  const [title, setTitle] = useState(existingFollowup?.title || `Follow-up with ${entityName || 'Customer'}`);
  const [activityType, setActivityType] = useState<any>(existingFollowup?.activityType || 'CALL');
  const [dueDate, setDueDate] = useState(
    existingFollowup?.dueDate ||
    new Date(Date.now() + 24 * 3600000).toISOString().split('T')[0]
  );
  const [priority, setPriority] = useState<any>(existingFollowup?.priority || 'HIGH');
  const [notes, setNotes] = useState(existingFollowup?.notes || '');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  if (!isOpen) return null;

  // Preset quick snooze options
  const handleQuickSnooze = (daysToAdd: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysToAdd);
    setDueDate(d.toISOString().split('T')[0]);
  };

  const handleNextMonday = () => {
    const d = new Date();
    const day = d.getDay();
    const daysUntilNextMonday = ((7 - day) % 7) + 1;
    d.setDate(d.getDate() + daysUntilNextMonday);
    setDueDate(d.toISOString().split('T')[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const newErrors: Record<string, string> = {};

    const titleErr = validateRequired(title, 'Follow-up title');
    if (!titleErr.isValid && titleErr.error) newErrors.title = titleErr.error;

    if (!dueDate) {
      newErrors.dueDate = 'Due date is required.';
    }

    if (isReschedule && !rescheduleReason) {
      newErrors.rescheduleReason = 'Please provide a brief reason for rescheduling.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      if (isReschedule && existingFollowup?.id) {
        const res = await salesApi.rescheduleFollowup(
          existingFollowup.id,
          dueDate,
          rescheduleReason
        );
        if (onSaved) onSaved(res.data);
      } else {
        const res = await salesApi.createFollowup({
          customer: entityName || existingFollowup?.customer || 'Target Enterprise Client',
          contactPerson: entityName || 'Key Stakeholder',
          activityType,
          title,
          dueDate,
          priority,
          relatedRecordType: entityType,
          relatedRecordId: entityId,
          notes,
        });
        if (onSaved) onSaved(res.data);
      }
      onClose();
    } catch (err: any) {
      setServerError(err.message || 'Failed to save follow-up action.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const typeIcons: Record<string, any> = {
    CALL: PhoneCall,
    MEETING: Video,
    EMAIL: Mail,
    TASK: CheckSquare,
    DEMO: Clock,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4 animate-in zoom-in-95 duration-150 text-left">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {isReschedule ? 'Reschedule Follow-up Workflow' : 'Schedule Action & Reminder'}
            </span>
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
              <Calendar className="w-4 h-4 text-brand-blue dark:text-cyan-400" />
              <span>{isReschedule ? 'Reschedule Touchpoint' : 'Create Follow-up Action'}</span>
            </h3>
            {entityName && (
              <p className="text-[11px] text-slate-500 mt-0.5">
                Related to {entityType}: <span className="font-semibold">{entityName}</span>
              </p>
            )}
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
          {/* Action Type */}
          {!isReschedule && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Touchpoint Type
              </label>
              <div className="grid grid-cols-5 gap-2">
                {(['CALL', 'MEETING', 'EMAIL', 'TASK', 'DEMO'] as const).map((type) => {
                  const Icon = typeIcons[type];
                  const isSelected = activityType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setActivityType(type)}
                      className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-center transition-all ${
                        isSelected
                          ? 'border-brand-blue bg-brand-blue/10 text-brand-blue dark:text-cyan-400 font-bold'
                          : 'border-slate-200 dark:border-slate-800 text-slate-500 hover:border-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-[10px]">{type}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Title */}
          <FormField label="Action Title *" error={errors.title}>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Follow-up on pricing proposal redlines"
              disabled={isReschedule}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white disabled:opacity-60"
            />
          </FormField>

          {/* Quick Snooze Presets */}
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-600 dark:text-slate-400">
                Quick Presets:
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickSnooze(1)}
                  className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-dark text-[10px] font-semibold text-slate-700 dark:text-slate-300 hover:border-brand-blue"
                >
                  +1 Day
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickSnooze(3)}
                  className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-dark text-[10px] font-semibold text-slate-700 dark:text-slate-300 hover:border-brand-blue"
                >
                  +3 Days
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickSnooze(7)}
                  className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-dark text-[10px] font-semibold text-slate-700 dark:text-slate-300 hover:border-brand-blue"
                >
                  +1 Week
                </button>
                <button
                  type="button"
                  onClick={handleNextMonday}
                  className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-surface-dark text-[10px] font-semibold text-slate-700 dark:text-slate-300 hover:border-brand-blue"
                >
                  Next Mon
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <FormField label="Target Due Date *" error={errors.dueDate}>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark text-slate-900 dark:text-white"
                />
              </FormField>

              <FormField label="Priority">
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark text-slate-900 dark:text-white"
                >
                  <option value="CRITICAL">Critical (SLA Alert)</option>
                  <option value="HIGH">High Priority</option>
                  <option value="MEDIUM">Medium Priority</option>
                  <option value="LOW">Low Priority</option>
                </select>
              </FormField>
            </div>
          </div>

          {/* Reschedule Reason (if in reschedule mode) */}
          {isReschedule && (
            <FormField label="Reschedule Reason *" error={errors.rescheduleReason}>
              <input
                type="text"
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
                placeholder="e.g. Stakeholder postponed decision meeting to next sprint"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white"
              />
            </FormField>
          )}

          {/* Notes with @mention support */}
          <FormField label="Instructions & Context Notes">
            <MentionTextarea
              value={notes}
              onChange={(val) => setNotes(val)}
              rows={3}
              placeholder="Record touchpoint agenda, discussion points. Type @ to mention squad members..."
            />
          </FormField>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <Button variant="ghost" size="sm" type="button" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? 'Processing...'
                : isReschedule
                ? 'Confirm Reschedule'
                : 'Schedule Reminder'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
