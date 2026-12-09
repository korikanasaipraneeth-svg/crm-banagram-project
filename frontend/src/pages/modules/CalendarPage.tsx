import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ChevronLeft, ChevronRight, Plus, RefreshCw, CheckCircle2, Calendar as CalendarIcon, X } from 'lucide-react';

interface CalendarItem {
  id: string;
  source: 'activity' | 'task';
  title: string;
  type: string;
  date: string;
  status: string;
  entityType?: string;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getLocalDateStr(input: Date | string = new Date()): string {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}/.test(input)) {
    return input.slice(0, 10);
  }
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return getLocalDateStr(new Date());
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const CalendarPage: React.FC = () => {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateStr());
  const [items, setItems] = useState<CalendarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    summary: '',
    activityType: 'Meeting',
    dueDate: getLocalDateStr(),
    note: '',
  });

  const jumpToToday = useCallback(() => {
    const now = new Date();
    setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(getLocalDateStr(now));
  }, []);

  const loadCalendar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [actRes, taskRes] = await Promise.all([
        fetch('/api/v1/activities', { headers: authApi.getAuthHeaders() }),
        fetch('/api/v1/tasks', { headers: authApi.getAuthHeaders() }),
      ]);
      const [actJson, taskJson] = await Promise.all([
        actRes.json().catch(() => ({})),
        taskRes.json().catch(() => ({})),
      ]);

      const merged: CalendarItem[] = [];
      const actRows = Array.isArray(actJson?.data) ? actJson.data : [];
      for (const a of actRows) {
        const d = a.dueDate || a.due_date || a.created_at;
        if (!d) continue;
        merged.push({
          id: a.id,
          source: 'activity',
          title: a.summary || a.activity_type || 'Activity',
          type: a.activityType || a.activity_type || 'Follow-up',
          date: getLocalDateStr(d),
          status: a.status || 'PLANNED',
          entityType: a.entityType || a.entity_type,
        });
      }

      const taskRows = Array.isArray(taskJson?.data) ? taskJson.data : [];
      for (const t of taskRows) {
        const d = t.dueDate || t.due_date || t.created_at;
        if (!d) continue;
        merged.push({
          id: t.id,
          source: 'task',
          title: t.title || 'Task',
          type: 'Task',
          date: getLocalDateStr(d),
          status: t.status || 'Pending',
          entityType: t.relatedEntityType || t.related_entity_type,
        });
      }

      setItems(merged);
    } catch (err: any) {
      setError(err?.message || 'Failed to load calendar events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const calendarDays = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ dateStr: string | null; day: number | null }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ dateStr: null, day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ dateStr: `${year}-${mm}-${dd}`, day: d });
    }
    return cells;
  }, [cursor]);

  const itemsByDate = useMemo(() => {
    const map = new Map<string, CalendarItem[]>();
    for (const item of items) {
      const arr = map.get(item.date) || [];
      arr.push(item);
      map.set(item.date, arr);
    }
    return map;
  }, [items]);

  const selectedItems = itemsByDate.get(selectedDate) || [];
  const todayStr = getLocalDateStr();

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.summary.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/activities', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({
          entityType: 'general',
          entityId: 'calendar-event',
          activityType: form.activityType,
          summary: form.summary.trim(),
          note: form.note.trim(),
          dueDate: form.dueDate,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || json.error || 'Failed to schedule activity.');
      }
      appToast.success('Activity scheduled.');
      setShowModal(false);
      const today = getLocalDateStr();
      setForm({ summary: '', activityType: 'Meeting', dueDate: today, note: '' });
      jumpToToday();
      await loadCalendar();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to schedule.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleComplete = async (item: CalendarItem) => {
    try {
      const url =
        item.source === 'activity'
          ? `/api/v1/activities/${encodeURIComponent(item.id)}/complete`
          : `/api/v1/tasks/${encodeURIComponent(item.id)}`;
      const method = item.source === 'activity' ? 'POST' : 'PATCH';
      const body = item.source === 'activity' ? {} : { status: 'Completed' };
      const res = await fetch(url, {
        method,
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Update failed.');
      appToast.success('Marked complete.');
      await loadCalendar();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to complete item.');
    }
  };

  const monthLabel = cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Calendar &amp; Meetings
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Unified monthly schedule for CRM meetings, follow-up activities, and project task deadlines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            icon={<ChevronLeft className="w-3.5 h-3.5" />}
          >
            Prev
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={jumpToToday}
          >
            Today
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            icon={<ChevronRight className="w-3.5 h-3.5" />}
          >
            Next
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            onClick={() => {
              jumpToToday();
              loadCalendar();
            }}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => {
              setForm((prev) => ({ ...prev, dueDate: selectedDate }));
              setShowModal(true);
            }}
          >
            Schedule
          </Button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Grid */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-brand-blue" />
              <span>{monthLabel}</span>
            </h2>
            <span className="text-xs text-slate-500">{items.length} scheduled items</span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">Loading calendar...</div>
          ) : (
            <div className="grid grid-cols-7 gap-1.5 text-xs">
              {WEEKDAYS.map((d) => (
                <div key={d} className="py-1.5 text-center text-[11px] font-bold text-slate-400 uppercase">
                  {d}
                </div>
              ))}
              {calendarDays.map((cell, idx) => {
                if (!cell.dateStr || !cell.day) {
                  return <div key={`empty-${idx}`} className="min-h-[82px] rounded-xl bg-slate-50/40 dark:bg-surface-dark-subtle/20" />;
                }
                const dayItems = itemsByDate.get(cell.dateStr) || [];
                const isSelected = cell.dateStr === selectedDate;
                const isToday = cell.dateStr === todayStr;
                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => setSelectedDate(cell.dateStr!)}
                    className={`min-h-[82px] p-1.5 rounded-xl border text-left flex flex-col gap-1 transition-all ${
                      isSelected
                        ? 'border-brand-blue bg-brand-blue/5 dark:bg-cyan-500/10'
                        : 'border-slate-200/80 dark:border-border-dark hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <span
                      className={`text-[11px] font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                        isToday ? 'bg-brand-blue text-white' : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {cell.day}
                    </span>
                    <div className="space-y-0.5 w-full overflow-hidden">
                      {dayItems.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className={`truncate px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            ev.source === 'task'
                              ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                              : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                          }`}
                        >
                          {ev.title}
                        </div>
                      ))}
                      {dayItems.length > 2 && (
                        <div className="text-[10px] text-slate-400 pl-1">+{dayItems.length - 2} more</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Day Agenda */}
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
            <h3 className="text-sm font-bold font-heading text-slate-900 dark:text-white">
              Agenda — {selectedDate}
            </h3>
            <Badge variant="info" size="sm">{selectedItems.length}</Badge>
          </div>

          {selectedItems.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              No activities or tasks scheduled for {selectedDate}.
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              {selectedItems.map((item) => {
                const done = ['done', 'completed'].includes((item.status || '').toLowerCase());
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/70 dark:bg-surface-dark-subtle/40 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={item.source === 'task' ? 'info' : 'neutral'} size="sm">{item.type}</Badge>
                      <Badge variant={done ? 'success' : 'warning'} size="sm">{item.status}</Badge>
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white">{item.title}</div>
                    {!done && (
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          icon={<CheckCircle2 className="w-3 h-3" />}
                          onClick={() => handleComplete(item)}
                        >
                          Complete
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Schedule Meeting / Activity
              </h3>
              <button type="button" onClick={() => setShowModal(false)} aria-label="Close modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSchedule} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Summary *</label>
                <input
                  required
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  placeholder="e.g., Executive product demo"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Type</label>
                  <select
                    value={form.activityType}
                    onChange={(e) => setForm({ ...form, activityType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                  >
                    <option value="Meeting">Meeting</option>
                    <option value="Call">Call</option>
                    <option value="Email">Email</option>
                    <option value="To-Do">To-Do</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Date</label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Schedule'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
