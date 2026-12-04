import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { departmentApi, DeptTaskItem } from '../../services/departmentApi';
import {
  CheckSquare,
  Clock,
  AlertTriangle,
  RefreshCw,
  Plus,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { CreateTaskModal } from '../../components/crm/CreateTaskModal';

export const DeptTasksPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [tasks, setTasks] = useState<DeptTaskItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'KANBAN' | 'LIST'>('KANBAN');
  const [toastMessage, setToastMessage] = useState<string>('');
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);

  const columns: Array<'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'COMPLETED'> = ['TODO', 'IN_PROGRESS', 'REVIEW', 'COMPLETED'];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadTasks = async () => {
    setIsLoading(true);
    try {
      const res = await departmentApi.getTasks(undefined, deptName, tenantId);
      setTasks(res.data || []);
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [deptName, tenantId]);

  const handleAdvanceStatus = async (task: DeptTaskItem) => {
    const nextStatusMap: Record<string, string> = {
      TODO: 'IN_PROGRESS',
      IN_PROGRESS: 'REVIEW',
      REVIEW: 'COMPLETED',
      COMPLETED: 'TODO',
    };
    const nextStatus = nextStatusMap[task.status] || 'TODO';

    try {
      await departmentApi.updateTaskStatus(task.id, nextStatus, deptName, tenantId);
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: nextStatus as any } : t));
      showToast(`Task advanced to ${nextStatus}.`);
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Operational Execution</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Department: {deptName}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-cyan-400" />
            Task &amp; Activity Management
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Enterprise work tracking across team Kanban boards: manage RFP deadlines, legal sign-offs, and customer deliverables.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="flex items-center bg-white/10 rounded-xl p-1 border border-white/20 text-xs">
            <button
              onClick={() => setViewMode('KANBAN')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                viewMode === 'KANBAN' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              Card View
            </button>
            <button
              onClick={() => setViewMode('LIST')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                viewMode === 'LIST' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              List
            </button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={loadTasks}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsTaskModalOpen(true)}
            className="bg-cyan-500 hover:bg-cyan-600 text-white border-0 shadow-md"
            icon={<Plus className="w-4 h-4" />}
          >
            New Task
          </Button>
        </div>
      </div>

      {/* Kanban Board View */}
      {viewMode === 'KANBAN' ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {columns.map((col) => {
            const colTasks = tasks.filter(t => t.status === col);
            return (
              <div
                key={col}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 space-y-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${
                      col === 'COMPLETED' ? 'bg-emerald-500' : col === 'IN_PROGRESS' ? 'bg-blue-500' : col === 'REVIEW' ? 'bg-amber-500' : 'bg-slate-400'
                    }`} />
                    {col.replace('_', ' ')}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 font-bold border border-slate-200 dark:border-slate-700">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-3 min-h-[300px]">
                  {isLoading ? (
                    <div className="py-12 text-center text-xs text-slate-400 animate-pulse">
                      Loading...
                    </div>
                  ) : colTasks.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400 italic">
                      No items in {col.toLowerCase().replace('_', ' ')}.
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <div
                        key={task.id}
                        className="p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2 hover:shadow-md transition"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-xs text-slate-900 dark:text-white leading-snug">{task.title}</h4>
                          <Badge
                            variant={task.priority === 'URGENT' ? 'danger' : task.priority === 'HIGH' ? 'warning' : 'info'}
                            size="sm"
                          >
                            {task.priority}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-2">{task.description}</p>
                        
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
                          <span>Rep: <strong className="text-slate-700 dark:text-slate-300">{task.assigneeName}</strong></span>
                          <span className="font-mono text-rose-500">{new Date(task.dueDate).toLocaleDateString()}</span>
                        </div>

                        <div className="pt-1 flex justify-end">
                          <button
                            onClick={() => handleAdvanceStatus(task)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-blue dark:text-cyan-400 hover:underline"
                          >
                            <span>Advance</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
            <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Task Details</th>
                <th className="py-3 px-4">Assignee</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {isLoading ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400">Loading tasks...</td></tr>
              ) : tasks.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400">No tasks found.</td></tr>
              ) : tasks.map((task) => (
                <tr key={task.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                    <div>{task.title}</div>
                    <div className="text-[11px] text-slate-400 font-normal">{task.description}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-medium">
                    {task.assigneeName}
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant={task.priority === 'URGENT' ? 'danger' : task.priority === 'HIGH' ? 'warning' : 'info'} size="sm">
                      {task.priority}
                    </Badge>
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant={task.status === 'COMPLETED' ? 'success' : task.status === 'IN_PROGRESS' ? 'info' : 'neutral'} size="sm">
                      {task.status}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-500">
                    {new Date(task.dueDate).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs text-brand-blue"
                      onClick={() => handleAdvanceStatus(task)}
                    >
                      Advance &rarr;
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {/* New Task Modal */}
      <CreateTaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        deptName={deptName}
        tenantId={tenantId}
        onTaskCreated={() => {
          showToast('New task created successfully.');
          loadTasks();
        }}
      />
    </div>
  );
};
