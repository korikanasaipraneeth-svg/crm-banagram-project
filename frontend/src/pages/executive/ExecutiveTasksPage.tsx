import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { executiveApi, ExecTask } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { CheckSquare, Plus, Clock, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const ExecutiveTasksPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [tasks, setTasks] = useState<ExecTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [liveSynced, setLiveSynced] = useState(false);
  const [formData, setFormData] = useState<{
    title: string;
    description: string;
    relatedEntity: string;
    type: ExecTask['type'];
    priority: ExecTask['priority'];
    dueDate: string;
  }>({
    title: '',
    description: '',
    relatedEntity: 'FinTech Velocity Inc.',
    type: 'Follow-up',
    priority: 'High',
    dueDate: new Date().toISOString().split('T')[0],
  });

  const loadTasks = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getTasks();
      setTasks(data.tasks);
    } catch (err) {
      console.error('Failed to load tasks', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      if (['task:created', 'task:updated'].includes(event)) {
        loadTasks();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const headers = ['Task Title', 'Description', 'Type', 'Priority', 'Status', 'Due Date', 'Related Entity'];
    const rows = tasks.map(t => [t.title || 'Untitled', t.description || '', t.type || 'N/A', t.priority || 'N/A', t.status || 'N/A', t.dueDate || 'N/A', t.relatedEntity || 'N/A']);
    exportToExcel('Executive_Tasks_Followups.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Task Title', 'Type', 'Priority', 'Status', 'Due Date'];
    const rows = tasks.map(t => [t.title || 'Untitled', t.type || 'N/A', t.priority || 'N/A', t.status || 'N/A', t.dueDate || 'N/A']);
    exportToPdf('Executive Tasks & Operational Follow-ups', 'Daily Action & SLA Priority List', headers, rows, 'Executive_Tasks.pdf');
  };

  const handleToggle = async (taskId: string, currentStatus: ExecTask['status']) => {
    try {
      const nextStatus = currentStatus === 'Completed' ? 'Today' : 'Completed';
      await executiveApi.updateTaskStatus(taskId, nextStatus);
      await loadTasks();
    } catch (err: any) {
      appToast.error(`Error updating task: ${err.message}`);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await executiveApi.createTask(formData);
      setShowAddModal(false);
      await loadTasks();
    } catch (err: any) {
      appToast.error(`Error creating task: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Task Cadence</Badge>
            <span className="text-xs text-slate-300">&bull; {currentUser?.name || 'Executive'} Priorities</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Daily Follow-ups & Operational Tasks
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Execute scheduled outreach, contract follow-ups, and demo preparations without missing SLAs.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="premium"
            size="sm"
            onClick={() => setShowAddModal(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            Create Task
          </Button>
          <Button
            variant="neutral"
            size="sm"
            onClick={loadTasks}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Task Groups */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4">
        <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-border-dark">
          All Assigned Tasks ({tasks.length})
        </h3>

        <div className="space-y-3">
          {tasks.length === 0 && (
            <div className="py-12 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <p className="font-semibold text-slate-700 dark:text-slate-200">
                {loading ? 'Loading follow-up tasks...' : 'No follow-up tasks assigned yet.'}
              </p>
              {!loading && (
                <p>Click &ldquo;Create Task&rdquo; above to schedule a follow-up or SLA reminder.</p>
              )}
            </div>
          )}
          {tasks.map(task => (
            <div
              key={task.id}
              className={`p-4 rounded-xl border flex items-start justify-between gap-4 text-xs transition-all ${
                task.status === 'Completed'
                  ? 'border-slate-100 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/30 opacity-70'
                  : 'border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark hover:border-brand-blue/40 shadow-sm'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <input
                  type="checkbox"
                  checked={task.status === 'Completed'}
                  onChange={() => handleToggle(task.id, task.status)}
                  className="mt-1 rounded text-brand-blue cursor-pointer"
                />
                <div>
                  <h4 className={`font-bold text-sm ${task.status === 'Completed' ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                    {task.title || 'Untitled Task'}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">{task.description || 'No description provided'}</p>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                    <span>Account: {task.relatedEntity || 'Unknown'}</span>
                    <span>&bull;</span>
                    <span>Due: {task.dueDate || 'N/A'} {task.dueTime || ''}</span>
                    <span>&bull;</span>
                    <span>Type: {task.type || 'N/A'}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2">
                <Badge
                  variant={task.priority === 'Critical' ? 'danger' : task.priority === 'High' ? 'warning' : 'neutral'}
                  size="sm"
                >
                  {task.priority || 'Normal'}
                </Badge>
                {task.status !== 'Completed' && (
                  <Button variant="neutral" size="sm" onClick={() => handleToggle(task.id, task.status)}>Complete</Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark rounded-3xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-border-dark shadow-2xl text-xs animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-border-dark">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Create Follow-up Task</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Schedule SOC2 Compliance Demo"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Type</label>
                  <select
                    value={formData.type}
                    onChange={e => setFormData({ ...formData, type: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                  >
                    <option value="Call">Call</option>
                    <option value="Meeting">Meeting</option>
                    <option value="Demo">Demo</option>
                    <option value="Follow-up">Follow-up</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={e => setFormData({ ...formData, priority: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <Button type="button" variant="neutral" size="sm" onClick={() => setShowAddModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Task
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default ExecutiveTasksPage;
