import React, { useState, useEffect, useCallback } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
  Layers,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { realtimeClient } from '../../services/realtimeClient';
import {
  activitiesApi,
  ActivityCategory,
  ActivityPlan,
  ActivityPriority,
  CrmActivity,
} from '../../services/phase2Api';

export interface ActivityPanelProps {
  entityType?: string;
  entityId?: string;
  title?: string;
}

const ACTIVITY_TYPES: { value: ActivityCategory; label: string }[] = [
  { value: 'call', label: 'Call' },
  { value: 'email', label: 'Email' },
  { value: 'meeting', label: 'Meeting' },
  { value: 'demo', label: 'Demo' },
  { value: 'follow_up', label: 'Follow-up' },
  { value: 'task', label: 'Task' },
  { value: 'reminder', label: 'Reminder' },
];

export const ActivityPanel: React.FC<ActivityPanelProps> = ({ entityType, entityId, title }) => {
  const { isCustomer } = useAuth();
  const isRecordScoped = Boolean(entityType && entityId);

  const [activities, setActivities] = useState<CrmActivity[]>([]);
  const [plans, setPlans] = useState<ActivityPlan[]>([]);
  const [bucket, setBucket] = useState<'all' | 'overdue' | 'today' | 'planned' | 'completed'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [actType, setActType] = useState<ActivityCategory>('call');
  const [summary, setSummary] = useState('');
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 16));
  const [priority, setPriority] = useState<ActivityPriority>('normal');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [applyingPlan, setApplyingPlan] = useState(false);

  const [completingId, setCompletingId] = useState<string | null>(null);
  const [completionNotes, setCompletionNotes] = useState('');
  const [reschedulingId, setReschedulingId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');

  const loadData = useCallback(async () => {
    if (isCustomer) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (isRecordScoped && entityType && entityId) {
        const [actRes, planRes] = await Promise.all([
          activitiesApi.list({ entityType, entityId }),
          activitiesApi.listPlans(),
        ]);
        setActivities(actRes.data || []);
        setPlans(planRes.data || []);
      } else {
        const dash = await activitiesApi.getDashboard();
        const combined = [
          ...(dash.data.overdue || []),
          ...(dash.data.today || []),
          ...(dash.data.planned || []),
          ...(dash.data.completed || []),
        ];
        setActivities(combined);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load activities.');
    } finally {
      setLoading(false);
    }
  }, [isCustomer, isRecordScoped, entityType, entityId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (isCustomer) return;
    const unsub1 = realtimeClient.on('ACTIVITY_CREATED', () => loadData());
    const unsub2 = realtimeClient.on('ACTIVITY_COMPLETED', () => loadData());
    const unsub3 = realtimeClient.on('ACTIVITY_RESCHEDULED', () => loadData());
    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }, [isCustomer, loadData]);

  if (isCustomer) return null;

  const counts = {
    overdue: activities.filter((a) => a.dueBucket === 'overdue').length,
    today: activities.filter((a) => a.dueBucket === 'today').length,
    planned: activities.filter((a) => a.dueBucket === 'planned').length,
    completed: activities.filter((a) => a.dueBucket === 'completed').length,
  };

  const filtered = bucket === 'all' ? activities : activities.filter((a) => a.dueBucket === bucket);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entityType || !entityId || !summary.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await activitiesApi.create({
        entityType,
        entityId,
        activityType: actType,
        summary: summary.trim(),
        dueDate: new Date(dueDate).toISOString(),
        priority,
        notes: notes.trim() || undefined,
      });
      setSummary('');
      setNotes('');
      setShowForm(false);
      await loadData();
    } catch (err: any) {
      setError(err?.message || 'Failed to schedule activity.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyPlan = async () => {
    if (!selectedPlanId || !entityType || !entityId || applyingPlan) return;
    setApplyingPlan(true);
    setError(null);
    try {
      await activitiesApi.applyPlan(selectedPlanId, entityType, entityId);
      setSelectedPlanId('');
      await loadData();
    } catch (err: any) {
      setError(err?.message || 'Failed to apply activity plan.');
    } finally {
      setApplyingPlan(false);
    }
  };

  const handleComplete = async (id: string) => {
    setError(null);
    try {
      await activitiesApi.complete(id, completionNotes.trim() || undefined, true);
      setCompletingId(null);
      setCompletionNotes('');
      await loadData();
    } catch (err: any) {
      setError(err?.message || 'Failed to complete activity.');
    }
  };

  const handleReschedule = async (id: string) => {
    if (!rescheduleDate) return;
    setError(null);
    try {
      await activitiesApi.reschedule(id, new Date(rescheduleDate).toISOString());
      setReschedulingId(null);
      setRescheduleDate('');
      await loadData();
    } catch (err: any) {
      setError(err?.message || 'Failed to reschedule activity.');
    }
  };

  return (
    <section
      aria-label="Activities and Plans"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-sm overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0F1C2E]">
        <div className="flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-brand-teal" aria-hidden="true" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {title || (isRecordScoped ? 'Scheduled Activities' : 'Daily Activity Dashboard')}
          </h3>
        </div>
        {isRecordScoped && (
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-blue hover:bg-brand-blue-hover text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            Schedule
          </button>
        )}
      </div>

      {/* Status Buckets */}
      <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-[#0B1628]">
        {(
          [
            { key: 'all', label: `All (${activities.length})` },
            { key: 'overdue', label: `Overdue (${counts.overdue})`, tone: 'text-red-600 dark:text-red-400' },
            { key: 'today', label: `Today (${counts.today})`, tone: 'text-amber-600 dark:text-amber-400' },
            { key: 'planned', label: `Planned (${counts.planned})`, tone: 'text-emerald-600 dark:text-emerald-400' },
            { key: 'completed', label: `Completed (${counts.completed})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setBucket(tab.key);
              setError(null);
            }}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
              bucket === tab.key
                ? 'bg-brand-navy text-white dark:bg-brand-blue'
                : `text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 ${'tone' in tab ? tab.tone : ''}`
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Activity Plan Quick-Apply */}
      {isRecordScoped && plans.length > 0 && (
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 bg-slate-50/30 dark:bg-[#0F1C2E]/40">
          <Layers className="w-3.5 h-3.5 text-brand-purple shrink-0" aria-hidden="true" />
          <label htmlFor={`plan-select-${entityId}`} className="sr-only">
            Select activity plan
          </label>
          <select
            id={`plan-select-${entityId}`}
            value={selectedPlanId}
            onChange={(e) => setSelectedPlanId(e.target.value)}
            className="flex-1 min-w-[160px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#07111F] px-2.5 py-1 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="">Apply an Activity Plan...</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.steps.length} steps)
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!selectedPlanId || applyingPlan}
            onClick={handleApplyPlan}
            className="px-3 py-1 rounded-lg bg-brand-purple text-white text-xs font-semibold disabled:opacity-50"
          >
            {applyingPlan ? 'Applying...' : 'Launch Plan'}
          </button>
        </div>
      )}

      {/* Scheduler Form */}
      {showForm && isRecordScoped && (
        <form onSubmit={handleSchedule} className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/50 dark:bg-[#0F1C2E]/60">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label htmlFor={`act-type-${entityId}`} className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Type
              </label>
              <select
                id={`act-type-${entityId}`}
                value={actType}
                onChange={(e) => setActType(e.target.value as ActivityCategory)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#07111F] px-2.5 py-1.5 text-xs"
              >
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`act-due-${entityId}`} className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Due Date
              </label>
              <input
                id={`act-due-${entityId}`}
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#07111F] px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor={`act-prio-${entityId}`} className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Priority
              </label>
              <select
                id={`act-prio-${entityId}`}
                value={priority}
                onChange={(e) => setPriority(e.target.value as ActivityPriority)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#07111F] px-2.5 py-1.5 text-xs"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor={`act-summary-${entityId}`} className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Summary
            </label>
            <input
              id={`act-summary-${entityId}`}
              type="text"
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="e.g., Follow up on enterprise quote"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#07111F] px-3 py-1.5 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 rounded-lg text-xs text-slate-600 dark:text-slate-300">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !summary.trim()}
              className="px-3.5 py-1.5 rounded-lg bg-brand-blue text-white text-xs font-semibold disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Schedule Activity'}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div role="alert" className="mx-4 mt-3 flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-3 py-2 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="p-4 space-y-2.5 max-h-[360px] overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-6 text-xs text-slate-500 gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading activities...</span>
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-center py-6 text-xs text-slate-500">No activities in this view.</p>
        ) : (
          filtered.map((act) => (
            <div
              key={act.id}
              className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 text-xs bg-slate-50/50 dark:bg-[#0F1C2E]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 dark:text-white">{act.summary}</span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-[10px] uppercase font-semibold">
                      {act.activityType}
                    </span>
                    {act.dueBucket === 'overdue' && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 text-[10px] font-semibold">
                        <AlertTriangle className="w-3 h-3" /> Overdue
                      </span>
                    )}
                    {act.dueBucket === 'today' && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 text-[10px] font-semibold">
                        <Clock className="w-3 h-3" /> Today
                      </span>
                    )}
                    {act.status === 'completed' && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 text-[10px] font-semibold">
                        <CheckCircle2 className="w-3 h-3" /> Done
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Due: {new Date(act.dueDate).toLocaleString()} • Assigned: {act.assignedToName}
                  </div>
                </div>

                {act.status === 'planned' && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setCompletingId(completingId === act.id ? null : act.id);
                        setReschedulingId(null);
                      }}
                      className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold"
                    >
                      Mark Done
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReschedulingId(reschedulingId === act.id ? null : act.id);
                        setRescheduleDate(act.dueDate.slice(0, 16));
                        setCompletingId(null);
                      }}
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Reschedule
                    </button>
                  </div>
                )}
              </div>

              {completingId === act.id && (
                <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={completionNotes}
                    onChange={(e) => setCompletionNotes(e.target.value)}
                    placeholder="Completion notes (optional)..."
                    className="flex-1 min-w-[160px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07111F] px-2.5 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleComplete(act.id)}
                    className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-semibold"
                  >
                    Confirm Complete
                  </button>
                </div>
              )}

              {reschedulingId === act.id && (
                <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2">
                  <input
                    type="datetime-local"
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                    className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#07111F] px-2.5 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleReschedule(act.id)}
                    className="px-2.5 py-1 rounded bg-brand-blue text-white text-xs font-semibold"
                  >
                    Save Date
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
};
