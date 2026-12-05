import React, { useCallback, useEffect, useState } from 'react';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { CalendarRange, Clock, Plus, RefreshCw } from 'lucide-react';

interface PlanningSlot {
  id: string;
  title: string;
  assignee_name: string;
  plan_type: string;
  start_date: string;
  end_date: string;
  allocated_hours: number;
  status: string;
  notes?: string | null;
}

const STATUS_BADGE: Record<string, 'neutral' | 'info' | 'success' | 'warning' | 'danger'> = {
  planned: 'info',
  in_progress: 'warning',
  completed: 'success',
  blocked: 'danger',
};

export const PlanningPage: React.FC = () => {
  const [slots, setSlots] = useState<PlanningSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [typeFilter, setTypeFilter] = useState<'all' | 'task' | 'feature'>('all');

  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    title: '',
    assigneeName: '',
    planType: 'feature',
    startDate: today,
    endDate: today,
    allocatedHours: 8,
    notes: '',
  });

  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/operations/planning', {
        headers: authApi.getAuthHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load planning slots');
      setSlots(json.data || []);
    } catch (err: any) {
      appToast.error('Planning', err.message || 'Unable to load plans');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.assigneeName.trim()) {
      appToast.warning('Planning', 'Plan title and assignee name are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/v1/operations/planning', {
        method: 'POST',
        headers: {
          ...authApi.getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: form.title.trim(),
          assigneeName: form.assigneeName.trim(),
          planType: form.planType,
          startDate: form.startDate,
          endDate: form.endDate,
          allocatedHours: Number(form.allocatedHours) || 8,
          notes: form.notes.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create plan');
      appToast.success('Planning', 'Plan scheduled.');
      setForm({
        title: '',
        assigneeName: '',
        planType: 'feature',
        startDate: today,
        endDate: today,
        allocatedHours: 8,
        notes: '',
      });
      await loadPlans();
    } catch (err: any) {
      appToast.error('Planning', err.message || 'Failed to save plan');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/v1/operations/planning/${id}`, {
        method: 'PATCH',
        headers: {
          ...authApi.getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update status');
      setSlots((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
      appToast.success('Planning', 'Plan status updated.');
    } catch (err: any) {
      appToast.error('Planning', err.message || 'Failed to update plan');
    }
  };

  const filtered = slots.filter((s) => (typeFilter === 'all' ? true : s.plan_type === typeFilter));
  const totalHours = filtered.reduce((acc, s) => acc + Number(s.allocated_hours || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <CalendarRange className="w-6 h-6 text-indigo-600" />
            Task &amp; Feature Planning
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Schedule sprint tasks, feature rollouts, and capacity allocations across the team.
          </p>
        </div>
        <Button variant="secondary" onClick={loadPlans} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit"
        >
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-indigo-600" />
            Schedule Task / Feature Plan
          </h2>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Q2 Self-Serve Checkout Rollout"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Plan Type</label>
              <select
                value={form.planType}
                onChange={(e) => setForm({ ...form, planType: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="feature">Feature Plan</option>
                <option value="task">Task Plan</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Hours</label>
              <input
                type="number"
                min={1}
                value={form.allocatedHours}
                onChange={(e) => setForm({ ...form, allocatedHours: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Assignee</label>
            <input
              type="text"
              value={form.assigneeName}
              onChange={(e) => setForm({ ...form, assigneeName: e.target.value })}
              placeholder="e.g. Priya Sharma"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">End Date</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Milestones, dependencies, or release notes..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <Button type="submit" disabled={saving} className="w-full">
            {saving ? 'Scheduling...' : 'Add to Roadmap'}
          </Button>
        </form>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Scheduled Plans</h2>
              <p className="text-xs text-slate-500">
                {filtered.length} items · {totalHours} allocated hours
              </p>
            </div>
            <div className="flex items-center gap-2">
              {([
                {
                  key: 'all',
                  label: 'All Plans',
                  active: 'bg-indigo-600 text-white shadow-sm border-indigo-600',
                  inactive: 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100',
                },
                {
                  key: 'feature',
                  label: 'Features',
                  active: 'bg-cyan-600 text-white shadow-sm border-cyan-600',
                  inactive: 'bg-cyan-50 text-cyan-700 border-cyan-200 hover:bg-cyan-100',
                },
                {
                  key: 'task',
                  label: 'Tasks',
                  active: 'bg-emerald-600 text-white shadow-sm border-emerald-600',
                  inactive: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
                },
              ] as const).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTypeFilter(tab.key)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition ${
                    typeFilter === tab.key ? tab.active : tab.inactive
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading roadmap...</div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No plans scheduled yet. Add a task or feature plan on the left.
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((slot) => (
                <div
                  key={slot.id}
                  className="border border-slate-200 rounded-lg p-4 flex flex-wrap items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900 text-sm">{slot.title}</span>
                      <Badge variant={STATUS_BADGE[slot.status.toLowerCase()] || 'neutral'}>
                        {slot.status.replace('_', ' ')}
                      </Badge>
                      <span className="text-[11px] uppercase font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {slot.plan_type}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
                      <span>Owner: {slot.assignee_name}</span>
                      <span>
                        {String(slot.start_date).slice(0, 10)} → {String(slot.end_date).slice(0, 10)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {slot.allocated_hours}h
                      </span>
                    </div>
                    {slot.notes && <p className="text-xs text-slate-600 pt-1">{slot.notes}</p>}
                  </div>
                  <select
                    value={slot.status}
                    onChange={(e) => handleStatusChange(slot.id, e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="planned">Planned</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="blocked">Blocked</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
