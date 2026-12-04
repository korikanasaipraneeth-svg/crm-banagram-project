import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { authApi } from '../../services/authApi';
import { useAuth } from '../../context/AuthContext';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Clock, LogIn, LogOut, Plus, RefreshCw, Trash2, X } from 'lucide-react';

interface TimesheetEntry {
  id: string;
  employee_id: string;
  employee_name: string;
  task_id?: string | null;
  task_title?: string | null;
  work_date: string;
  hours: number;
  billable: boolean;
  description?: string | null;
}

interface AttendanceLog {
  id: string;
  employee_id: string;
  employee_name: string;
  check_in: string;
  check_out?: string | null;
  worked_hours: number;
}

export const TimesheetsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>([]);
  const [attendance, setAttendance] = useState<AttendanceLog[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyShift, setBusyShift] = useState(false);
  const [form, setForm] = useState({
    taskId: '',
    taskTitle: '',
    workDate: new Date().toISOString().slice(0, 10),
    hours: '2',
    billable: true,
    description: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tsRes, attRes, taskRes] = await Promise.all([
        fetch('/api/v1/hr/timesheets', { headers: authApi.getAuthHeaders() }),
        fetch('/api/v1/hr/attendance', { headers: authApi.getAuthHeaders() }),
        fetch('/api/v1/tasks', { headers: authApi.getAuthHeaders() }),
      ]);
      const [tsJson, attJson, taskJson] = await Promise.all([
        tsRes.json().catch(() => ({})),
        attRes.json().catch(() => ({})),
        taskRes.json().catch(() => ({})),
      ]);
      if (!tsRes.ok) throw new Error(tsJson.message || 'Failed to load timesheets.');
      if (!attRes.ok) throw new Error(attJson.message || 'Failed to load attendance.');
      setTimesheets(Array.isArray(tsJson.data) ? tsJson.data : []);
      setAttendance(Array.isArray(attJson.data) ? attJson.data : []);
      setTasks(Array.isArray(taskJson?.data) ? taskJson.data : []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load HR timesheets.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const activeShift = useMemo(
    () => attendance.find((a) => a.employee_id === currentUser?.id && !a.check_out) || null,
    [attendance, currentUser?.id]
  );

  const handleCheckInOut = async () => {
    setBusyShift(true);
    try {
      const url = activeShift ? '/api/v1/hr/attendance/check-out' : '/api/v1/hr/attendance/check-in';
      const res = await fetch(url, {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || 'Attendance action failed.');
      appToast.success(activeShift ? 'Checked out successfully.' : 'Checked in for shift.');
      await loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Attendance update failed.');
    } finally {
      setBusyShift(false);
    }
  };

  const handleLogTimesheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/hr/timesheets', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({
          taskId: form.taskId || undefined,
          taskTitle: form.taskTitle || 'General Work',
          workDate: form.workDate,
          hours: Number(form.hours),
          billable: form.billable,
          description: form.description,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to log hours.');
      appToast.success('Timesheet entry logged.');
      setShowModal(false);
      setForm({
        taskId: '',
        taskTitle: '',
        workDate: new Date().toISOString().slice(0, 10),
        hours: '2',
        billable: true,
        description: '',
      });
      await loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to log hours.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/hr/timesheets/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authApi.getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Delete failed.');
      appToast.success('Timesheet entry removed.');
      await loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Delete failed.');
    }
  };

  const totalHours = timesheets.reduce((sum, t) => sum + Number(t.hours || 0), 0);
  const billableHours = timesheets
    .filter((t) => t.billable)
    .reduce((sum, t) => sum + Number(t.hours || 0), 0);

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Timesheets &amp; Attendance
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track employee check-ins, billable project hours, and task time logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadAll}>
            Refresh
          </Button>
          <Button
            variant={activeShift ? 'outline' : 'primary'}
            size="sm"
            disabled={busyShift}
            icon={activeShift ? <LogOut className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
            onClick={handleCheckInOut}
          >
            {activeShift ? 'Check Out' : 'Check In'}
          </Button>
          <Button variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setShowModal(true)}>
            Log Hours
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Shift Status</div>
          <div className="mt-1">
            <Badge variant={activeShift ? 'success' : 'neutral'} size="sm">
              {activeShift ? `Checked In (${new Date(activeShift.check_in).toLocaleTimeString()})` : 'Checked Out'}
            </Badge>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Total Logged</div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{totalHours.toFixed(1)}h</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Billable Hours</div>
          <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">{billableHours.toFixed(1)}h</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Attendance Logs</div>
          <div className="text-xl font-extrabold text-brand-blue mt-0.5">{attendance.length}</div>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-border-dark flex items-center justify-between">
          <h3 className="text-sm font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-brand-blue" />
            <span>Timesheet Entries ({timesheets.length})</span>
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Task / Project</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Hours</th>
                <th className="py-3 px-4">Billing</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {loading ? (
                <tr><td colSpan={7} className="py-8 text-center text-slate-500">Loading timesheets...</td></tr>
              ) : timesheets.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-slate-500">No timesheet entries logged yet.</td></tr>
              ) : (
                timesheets.map((ts) => (
                  <tr key={ts.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/60">
                    <td className="py-3 px-4 font-mono">{String(ts.work_date).slice(0, 10)}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">{ts.employee_name}</td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-200">{ts.task_title || 'General Work'}</td>
                    <td className="py-3 px-4 text-slate-500 max-w-xs truncate">{ts.description || '-'}</td>
                    <td className="py-3 px-4 font-bold font-heading">{Number(ts.hours).toFixed(2)}h</td>
                    <td className="py-3 px-4">
                      <Badge variant={ts.billable ? 'success' : 'neutral'} size="sm">
                        {ts.billable ? 'Billable' : 'Internal'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(ts.id)}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg"
                        aria-label="Delete timesheet entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Log Timesheet Hours</h3>
              <button type="button" onClick={() => setShowModal(false)} aria-label="Close modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleLogTimesheet} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Project Task (Optional)</label>
                <select
                  value={form.taskId}
                  onChange={(e) => {
                    const t = tasks.find((tk) => tk.id === e.target.value);
                    setForm({ ...form, taskId: e.target.value, taskTitle: t?.title || '' });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                >
                  <option value="">-- General / Non-Task Work --</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={form.workDate}
                    onChange={(e) => setForm({ ...form, workDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Hours (0.1–24) *</label>
                  <input
                    type="number"
                    min="0.1"
                    max="24"
                    step="0.25"
                    required
                    value={form.hours}
                    onChange={(e) => setForm({ ...form, hours: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Work Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Summary of work completed..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                />
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.billable}
                  onChange={(e) => setForm({ ...form, billable: e.target.checked })}
                />
                <span>Billable to Customer</span>
              </label>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Log Hours'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
