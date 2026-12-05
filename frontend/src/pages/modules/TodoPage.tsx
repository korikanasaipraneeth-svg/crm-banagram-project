import React, { useCallback, useEffect, useState } from 'react';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { CheckSquare, Plus, RefreshCw, Square, Trash2, Calendar } from 'lucide-react';

interface TodoItem {
  id: string;
  title: string;
  description?: string;
  priority: string;
  status: string;
  dueDate: string;
}

export const TodoPage: React.FC = () => {
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'DONE'>('ALL');
  const [submitting, setSubmitting] = useState(false);

  const loadTodos = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/tasks', { headers: authApi.getAuthHeaders() });
      const json = await res.json().catch(() => ({}));
      const rows = Array.isArray(json?.data) ? json.data : [];
      setTodos(
        rows.map((t: any) => ({
          id: t.id,
          title: t.title || 'To-Do Item',
          description: t.description || '',
          priority: t.priority || 'Medium',
          status: t.status || 'Pending',
          dueDate: (t.dueDate || t.due_date || new Date().toISOString()).slice(0, 10),
        }))
      );
    } catch {
      appToast.error('Failed to load to-do items.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTodos();
  }, [loadTodos]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/tasks', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({
          title: title.trim(),
          priority,
          dueDate,
          status: 'Pending',
          department: 'Personal To-Do',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || 'Failed to add to-do.');
      setTitle('');
      appToast.success('To-Do added.');
      await loadTodos();
    } catch (err: any) {
      appToast.error(err?.message || 'Could not add to-do.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (item: TodoItem) => {
    const nextStatus = item.status === 'Completed' ? 'Pending' : 'Completed';
    try {
      const res = await fetch(`/api/v1/tasks/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('Update failed.');
      await loadTodos();
    } catch {
      appToast.error('Failed to update status.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/tasks/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authApi.getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Delete failed.');
      appToast.success('To-Do removed.');
      await loadTodos();
    } catch {
      appToast.error('Failed to delete item.');
    }
  };

  const visible = todos.filter((t) => {
    if (filter === 'OPEN') return t.status !== 'Completed';
    if (filter === 'DONE') return t.status === 'Completed';
    return true;
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            To-Do List
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Quick personal &amp; team checklist synced with workspace tasks.
          </p>
        </div>
        <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadTodos}>
          Refresh
        </Button>
      </div>

      {/* Quick Add Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-4 shadow-sm flex flex-wrap items-center gap-2.5 text-xs"
      >
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a new to-do item..."
          className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          aria-label="Priority"
          className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
        >
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
          <option value="Urgent">Urgent</option>
          <option value="Critical">Critical</option>
        </select>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          aria-label="Due date"
          className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
        />
        <Button type="submit" variant="primary" size="sm" disabled={submitting} icon={<Plus className="w-3.5 h-3.5" />}>
          {submitting ? 'Adding...' : 'Add To-Do'}
        </Button>
      </form>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 text-xs">
        {(['ALL', 'OPEN', 'DONE'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
              filter === f
                ? 'bg-brand-blue text-white'
                : 'bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark text-slate-600 dark:text-slate-300'
            }`}
          >
            {f === 'ALL' ? `All (${todos.length})` : f === 'OPEN' ? `Open (${todos.filter((t) => t.status !== 'Completed').length})` : `Completed (${todos.filter((t) => t.status === 'Completed').length})`}
          </button>
        ))}
      </div>

      {/* Checklist */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark divide-y divide-slate-100 dark:divide-border-dark shadow-sm">
        {loading ? (
          <div className="py-10 text-center text-xs text-slate-500">Loading to-do list...</div>
        ) : visible.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">No to-do items in this view.</div>
        ) : (
          visible.map((item) => {
            const done = item.status === 'Completed';
            return (
              <div key={item.id} className="p-4 flex items-center justify-between gap-3 text-xs hover:bg-slate-50/70 dark:hover:bg-surface-dark-subtle/40">
                <button
                  type="button"
                  onClick={() => handleToggle(item)}
                  className="flex items-center gap-3 text-left flex-1 min-w-0"
                >
                  {done ? (
                    <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <span className={`font-semibold truncate ${done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                    {item.title}
                  </span>
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge
                    variant={
                      item.priority === 'Critical' || item.priority === 'Urgent'
                        ? 'danger'
                        : item.priority === 'High'
                        ? 'warning'
                        : item.priority === 'Medium'
                        ? 'info'
                        : 'neutral'
                    }
                    size="sm"
                  >
                    {item.priority}
                  </Badge>
                  <span className="text-[11px] text-slate-400 inline-flex items-center gap-1 font-mono">
                    <Calendar className="w-3 h-3" />
                    {item.dueDate}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label="Delete to-do"
                    className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
