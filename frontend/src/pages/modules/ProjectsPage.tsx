import React, { useCallback, useEffect, useState } from 'react';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Plus, RefreshCw, Calendar, CheckCircle2, Play, RotateCcw, X } from 'lucide-react';

interface ProjectTask {
  id: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  dueDate: string;
  assigneeName: string;
  department: string;
}

const STAGES: Array<{ key: string; label: string; color: string }> = [
  { key: 'Pending', label: 'To Do', color: 'border-t-slate-400' },
  { key: 'In Progress', label: 'In Progress', color: 'border-t-brand-blue' },
  { key: 'Completed', label: 'Done', color: 'border-t-emerald-500' },
];

export const ProjectsPage: React.FC = () => {
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'Medium',
    department: 'Delivery',
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  });

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/tasks', { headers: authApi.getAuthHeaders() });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || json.message || 'Failed to load project tasks.');
      const rows = Array.isArray(json.data) ? json.data : [];
      setTasks(
        rows.map((t: any) => ({
          id: t.id,
          title: t.title || 'Project Task',
          description: t.description || '',
          priority: t.priority || 'Medium',
          status: t.status || 'Pending',
          dueDate: t.dueDate || t.due_date || new Date().toISOString(),
          assigneeName: t.assigneeName || t.assignee_name || 'Unassigned',
          department: t.department || 'Delivery',
        }))
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to load project tasks.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/tasks', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim(),
          priority: form.priority,
          department: form.department,
          dueDate: form.dueDate,
          status: 'Pending',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Failed to create task.');
      appToast.success('Project task created.');
      setShowModal(false);
      setForm({
        title: '',
        description: '',
        priority: 'Medium',
        department: 'Delivery',
        dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      });
      await loadTasks();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to create task.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMoveStage = async (taskId: string, nextStatus: string) => {
    try {
      const res = await fetch(`/api/v1/tasks/${encodeURIComponent(taskId)}`, {
        method: 'PATCH',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || json.message || 'Failed to move task.');
      appToast.success(`Task moved to ${nextStatus}.`);
      await loadTasks();
    } catch (err: any) {
      appToast.error(err?.message || 'Status update failed.');
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Project &amp; Delivery Tasks
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Organize customer onboarding, implementation milestones, and team deliverables across Kanban stages.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadTasks}>
            Refresh
          </Button>
          <Button variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setShowModal(true)}>
            New Task
          </Button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-500">Loading project board...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {STAGES.map((stage) => {
            const stageTasks = tasks.filter((t) => {
              if (stage.key === 'Pending') return t.status !== 'In Progress' && t.status !== 'Completed';
              return t.status === stage.key;
            });
            return (
              <div
                key={stage.key}
                className={`rounded-2xl border border-slate-200 dark:border-border-dark border-t-4 ${stage.color} bg-slate-50/70 dark:bg-surface-dark-subtle/40 p-4 space-y-3 min-h-[420px]`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold font-heading text-slate-900 dark:text-white">
                    {stage.label}
                  </h2>
                  <Badge variant="neutral" size="sm">{stageTasks.length}</Badge>
                </div>

                <div className="space-y-2.5">
                  {stageTasks.length === 0 ? (
                    <div className="py-8 text-center text-[11px] text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                      No tasks in {stage.label}
                    </div>
                  ) : (
                    stageTasks.map((task) => (
                      <div
                        key={task.id}
                        className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5 shadow-sm space-y-2 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">{task.title}</span>
                          <Badge
                            variant={task.priority === 'High' || task.priority === 'Urgent' ? 'danger' : 'warning'}
                            size="sm"
                          >
                            {task.priority}
                          </Badge>
                        </div>
                        {task.description && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                            {task.description}
                          </p>
                        )}
                        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                          <span>{task.assigneeName} &bull; {task.department}</span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(task.dueDate).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex justify-end gap-1.5 pt-1">
                          {stage.key === 'Pending' && (
                            <Button
                              size="sm"
                              variant="outline"
                              icon={<Play className="w-3 h-3" />}
                              onClick={() => handleMoveStage(task.id, 'In Progress')}
                            >
                              Start
                            </Button>
                          )}
                          {stage.key !== 'Completed' ? (
                            <Button
                              size="sm"
                              variant="primary"
                              icon={<CheckCircle2 className="w-3 h-3" />}
                              onClick={() => handleMoveStage(task.id, 'Completed')}
                            >
                              Done
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              icon={<RotateCcw className="w-3 h-3" />}
                              onClick={() => handleMoveStage(task.id, 'Pending')}
                            >
                              Reopen
                            </Button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Create Project Task
              </h3>
              <button type="button" onClick={() => setShowModal(false)} aria-label="Close modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Task Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Kickoff onboarding call with Acme"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Due Date</label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Department / Project</label>
                <input
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Task'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
