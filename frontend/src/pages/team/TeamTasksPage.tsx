import React, { useState, useEffect } from 'react';
import { teamApi, TeamTask } from '../../services/teamApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  CheckSquare,
  Plus,
  Filter,
  Clock,
  AlertCircle,
  CheckCircle2,
  Calendar,
  User,
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useAuth } from '../../context/AuthContext';
import { CardListSkeleton } from '../../components/common/Skeleton';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';

export const TeamTasksPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [tasks, setTasks] = useState<TeamTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    assignedTo: currentUser?.name || 'Account Executive',
    assignedToId: currentUser?.id || 'u-rep',
    priority: 'Medium' as TeamTask['priority'],
    dueDate: new Date().toISOString().split('T')[0],
    category: 'Follow-up' as TeamTask['category'],
    dealRelated: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(true);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setFetchError(null);
      const data = await teamApi.getTasks({
        assigneeId: assigneeFilter === 'all' ? undefined : assigneeFilter,
        status: statusFilter === 'all' ? undefined : statusFilter,
      });
      setTasks(data);
    } catch (err: any) {
      console.error('Error fetching tasks:', err);
      setFetchError(err.message || 'Failed to retrieve squad operational tasks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [assigneeFilter, statusFilter]);

  const handleToggleChecklist = async (taskId: string, checkId: string) => {
    try {
      const updated = await teamApi.toggleChecklistItem(taskId, checkId);
      setTasks(tasks.map(t => (t.id === taskId ? updated : t)));
    } catch (err) {
      console.error('Error toggling checklist:', err);
    }
  };

  const handleToggleStatus = async (task: TeamTask) => {
    try {
      const nextStatus = task.status === 'Completed' ? 'In Progress' : 'Completed';
      const updated = await teamApi.updateTaskStatus(task.id, nextStatus);
      setTasks(tasks.map(t => (t.id === task.id ? updated : t)));
    } catch (err) {
      console.error('Error updating task status:', err);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title) return;

    try {
      setSubmitting(true);
      const created = await teamApi.createTask({
        ...newTask,
        assignedToId: newTask.assignedTo === currentUser?.name ? (currentUser?.id || 'u-rep') : 'u-team',
        checklist: [
          { id: `chk-${Date.now()}-1`, text: 'Initial scoping and kickoff', completed: false },
          { id: `chk-${Date.now()}-2`, text: 'Deliverable completion and review', completed: false },
        ]
      });
      setTasks([created, ...tasks]);
      setIsCreateModalOpen(false);
      setNewTask({
        title: '',
        description: '',
        assignedTo: currentUser?.name || 'Account Executive',
        assignedToId: currentUser?.id || 'u-rep',
        priority: 'Medium',
        dueDate: new Date().toISOString().split('T')[0],
        category: 'Follow-up',
        dealRelated: '',
      });
    } catch (err) {
      console.error('Error creating task:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const exportExcel = () => {
    const headers = ['Task Title', 'Category', 'Priority', 'Assigned Rep', 'Status', 'Due Date', 'Deal Related', 'Description'];
    const rows = (tasks || []).map((t) => [
      t.title,
      t.category,
      t.priority,
      t.assignedTo,
      t.status,
      t.dueDate,
      t.dealRelated || 'N/A',
      t.description || ''
    ]);
    exportToExcel('Squad_Work_Tasks_Tracker.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Title', 'Category', 'Priority', 'Assigned Rep', 'Status', 'Due Date'];
    const rows = (tasks || []).map((t) => [
      t.title,
      t.category,
      t.priority,
      t.assignedTo,
      t.status,
      t.dueDate
    ]);
    exportToPdf('Work & Tasks Tracker Report', 'Squad operational tasks and deliverables audit', headers, rows, 'Squad_Work_Tasks_Report.pdf');
  };

  return (
    <div className="space-y-6 text-left relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <Badge variant="gold" size="sm">Squad Execution</Badge>
            <span className="text-xs text-slate-500 dark:text-slate-400">{currentUser?.teamName || 'Commercial Sales Squad'}</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            Work & Tasks Tracker
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Assign, monitor, and verify squad operational tasks and deal preparation items.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowFilters((prev) => !prev)}
            icon={<Filter className="w-3.5 h-3.5" />}
          >
            {showFilters ? 'Hide Filters' : 'Filter Options'}
          </Button>
          <Button variant="outline" size="sm" onClick={fetchTasks} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            Create Squad Task
          </Button>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark text-xs shadow-sm">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Filter className="w-3.5 h-3.5" />
            <span className="font-semibold">Filter Rep:</span>
          </div>
          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark-elevated text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Squad Members</option>
            {currentUser?.id && (
              <option value={currentUser.id}>{currentUser.name || 'Current User'} (You)</option>
            )}
            <option value="u-sarah">Sarah Jenkins (Team Lead)</option>
            <option value="u-alex">Alex Vance (Senior AE)</option>
          </select>

          <div className="flex items-center gap-1.5 text-slate-500 ml-2">
            <span className="font-semibold">Status:</span>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark-elevated text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Overdue">Overdue</option>
          </select>
        </div>
      )}

      {/* Task List */}
      {fetchError ? (
        <ErrorState
          title="Failed to Load Squad Tasks"
          message={fetchError}
          onRetry={fetchTasks}
          retryLabel="Retry Loading Tasks"
          isRetrying={loading}
        />
      ) : loading ? (
        <CardListSkeleton count={4} />
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No Squad Tasks Found"
          description={
            assigneeFilter !== 'all' || statusFilter !== 'all'
              ? 'No squad operational tasks match your active filter criteria. Try adjusting the filter parameters.'
              : 'All operational tasks are completed or none have been assigned yet. Start a new sprint!'
          }
          actionLabel="Create Squad Task"
          onAction={() => setIsCreateModalOpen(true)}
          secondaryActionLabel={assigneeFilter !== 'all' || statusFilter !== 'all' ? 'Reset Filters' : undefined}
          onSecondaryAction={() => {
            setAssigneeFilter('all');
            setStatusFilter('all');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(tasks || []).map((task) => (
            <div
              key={task.id}
              className={`p-5 rounded-2xl border bg-gradient-to-br from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark/80 shadow-md hover:shadow-lg transition-all flex flex-col justify-between relative overflow-hidden ${
                task.status === 'Completed'
                  ? 'border-slate-200/60 dark:border-border-dark/40 opacity-75'
                  : task.status === 'Overdue'
                  ? 'border-rose-300 dark:border-rose-900/60'
                  : 'border-slate-200 dark:border-border-dark hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      task.priority === 'Critical' ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' :
                      task.priority === 'High' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' :
                      'bg-blue-500/10 text-blue-500 border border-blue-500/20'
                    }`}>
                      {task.priority}
                    </span>
                    <span className="text-[10px] text-slate-400 px-2 py-0.5 rounded bg-slate-100 dark:bg-surface-dark-elevated">
                      {task.category}
                    </span>
                  </div>
                  <Badge variant={task.status === 'Completed' ? 'emerald' : task.status === 'Overdue' ? 'rose' : 'blue'} size="sm">
                    {task.status}
                  </Badge>
                </div>

                <h3 className="font-bold text-sm text-slate-900 dark:text-white">{task.title || 'Untitled Task'}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{task.description || 'No description provided.'}</p>

                {task.dealRelated && (
                  <div className="text-[11px] text-brand-blue font-semibold mt-2">
                    Related Deal: {task.dealRelated}
                  </div>
                )}

                {/* Timeline/Progress Bar */}
                <div className="mt-4 mb-2">
                  <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                    <span>Progress</span>
                    <span>{task.status === 'Completed' ? '100%' : task.status === 'In Progress' ? '50%' : '0%'}</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-surface-dark-elevated rounded-full h-1.5">
                    <div className={`h-full rounded-full transition-all ${task.status === 'Completed' ? 'bg-emerald-500 w-full' : task.status === 'In Progress' ? 'bg-brand-blue w-1/2' : 'bg-slate-300 w-0'}`} />
                  </div>
                </div>
                {/* Subtask Checklist */}
                {task.checklist && task.checklist.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-slate-100 dark:border-border-dark/60 pt-2 text-xs">
                    <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Subtask Checklist:</span>
                    {task.checklist.map((chk) => (
                      <div key={chk.id} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={chk.completed}
                          onChange={() => handleToggleChecklist(task.id, chk.id)}
                          className="rounded border-slate-300 text-brand-blue focus:ring-brand-blue"
                        />
                        <span className={`text-[11px] ${chk.completed ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}`}>
                          {chk.text}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 dark:border-border-dark/60 pt-3 mt-4 text-xs">
                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{task.assignedTo}</span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-mono text-slate-400">Due: {task.dueDate}</span>
                  <button
                    onClick={() => handleToggleStatus(task)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      task.status === 'Completed'
                        ? 'bg-slate-100 dark:bg-surface-dark-elevated text-slate-600'
                        : 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                    }`}
                  >
                    {task.status === 'Completed' ? 'Reopen' : 'Mark Done'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE TASK MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-brand-blue" /> Create Squad Task
              </h3>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Prepare Enterprise RAG Demo Deck"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Task Description</label>
                <textarea
                  rows={2}
                  placeholder="Details for the assigned squad rep..."
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Assign To Rep</label>
                  <select
                    value={newTask.assignedTo}
                    onChange={(e) => setNewTask({ ...newTask, assignedTo: e.target.value })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
                  >
                    {currentUser?.name && (
                      <option value={currentUser.name}>{currentUser.name} (You)</option>
                    )}
                    <option value="Sarah Jenkins">Sarah Jenkins (Team Lead)</option>
                    <option value="Alex Vance">Alex Vance (Senior AE)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Priority</label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value as any })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Category</label>
                  <select
                    value={newTask.category}
                    onChange={(e) => setNewTask({ ...newTask, category: e.target.value as any })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
                  >
                    <option value="Follow-up">Follow-up</option>
                    <option value="Demo Preparation">Demo Preparation</option>
                    <option value="Quotation Review">Quotation Review</option>
                    <option value="Outreach Sprint">Outreach Sprint</option>
                    <option value="Contract Followup">Contract Followup</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Due Date</label>
                  <input
                    type="date"
                    required
                    value={newTask.dueDate}
                    onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" type="button" onClick={() => setIsCreateModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" loading={submitting}>
                  Save & Assign Task
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
