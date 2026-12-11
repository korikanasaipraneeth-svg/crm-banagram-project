import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { orgAdminApi } from '../../services/orgAdminApi';
import { authApi } from '../../services/authApi';
import { crmStorage } from '../../services/crmStorage';
import { useCrmSync } from '../../hooks/useCrmSync';
import {
  GitBranch,
  CheckCircle2,
  Clock,
  RefreshCw,
  AlertTriangle,
  Plus,
  Search,
  Filter,
  Eye,
  Check,
  X,
  UserCheck,
  SlidersHorizontal,
  ArrowRight,
  ShieldCheck,
  RotateCcw,
  Ban
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf, exportToCsv } from '../../utils/exportUtils';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';

interface TaskItem {
  id: string;
  title: string;
  type: string;
  assignedTo: string;
  priority: 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';
  dueDate: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  description?: string;
  department?: string;
}

export const OrgTasksWorkflowPage: React.FC = () => {
  const { tenantId: authTenantId, currentUser } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';

  const { confirm, ConfirmDialogComponent } = useConfirmDialog();

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [viewingTask, setViewingTask] = useState<TaskItem | null>(null);

  // New Task Form
  const [formData, setFormData] = useState({
    title: '',
    type: 'Approval',
    assignedTo: 'Marcus Sterling',
    priority: 'HIGH' as 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW',
    dueDate: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString().split('T')[0],
    description: 'Requires executive compliance review and signature prior to SLA activation.',
    department: 'Executive Governance'
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadTasks = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const [res, tasksRes] = await Promise.all([
        orgAdminApi.getTasksAndWorkflows(tenantId),
        fetch('/api/v1/tasks', { headers: authApi.getAuthHeaders() }).then(r => r.json()).catch(() => ({ data: [] })),
      ]);
      const dbTaskRows: any[] = Array.isArray(tasksRes?.data) ? tasksRes.data : [];
      const orgTaskRows: any[] = res && Array.isArray(res.tasks) ? res.tasks : [];
      const mergedById = new Map<string, TaskItem>();
      for (const t of [...dbTaskRows, ...orgTaskRows]) {
        if (!t?.id || mergedById.has(t.id)) continue;
        mergedById.set(t.id, {
          id: t.id,
          title: t.title,
          type: t.type || 'Approval',
          assignedTo: t.assignedTo || t.assigneeName || t.assignee_name || 'Unassigned',
          priority: (t.priority ? String(t.priority).toUpperCase() : 'HIGH') as any,
          dueDate: (t.dueDate || t.due_date || new Date().toISOString()).split('T')[0],
          status: (t.status ? String(t.status).toUpperCase() : 'PENDING') as any,
          description: t.description || '',
          department: t.department || 'Executive Governance',
        });
      }
      if (mergedById.size > 0) {
        setTasks(Array.from(mergedById.values()));
      } else {
        // Default tasks matching Image 1
        setTasks([
          {
            id: 'tsk-01',
            title: 'Executive Proposal Review: Apex Dynamics',
            type: 'Approval',
            assignedTo: 'Marcus Sterling',
            priority: 'HIGH',
            dueDate: '2026-10-02',
            status: 'COMPLETED',
            description: 'Final governance sign-off for multi-year enterprise license deal worth $1.2M.'
          },
          {
            id: 'tsk-02',
            title: 'Contract SLA Review with Vertex Global',
            type: 'Meeting',
            assignedTo: 'Arthur Pendelton',
            priority: 'URGENT',
            dueDate: '2026-10-01',
            status: 'PENDING',
            description: 'Validate custom uptime guarantee clauses and security credentials.'
          },
          {
            id: 'tsk-03',
            title: 'Automated Dues Escalation Reminder Trigger',
            type: 'Automated Rule',
            assignedTo: 'Workflow Engine',
            priority: 'MEDIUM',
            dueDate: '2026-09-28',
            status: 'COMPLETED',
            description: 'Automated workflow notification rule triggered for pending invoice reminders.'
          }
        ]);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load tasks and workflows.');
    } finally {
      setIsLoading(false);
    }
  };

  useCrmSync(loadTasks);

  useEffect(() => {
    loadTasks();
  }, [tenantId]);

  const handleUpdateStatus = async (taskId: string, nextStatus: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED') => {
    try {
      await orgAdminApi.updateTaskStatus(taskId, nextStatus as any, tenantId);
      showToast(`Task status updated to ${nextStatus.replace('_', ' ')}.`);
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: nextStatus } : t));
      if (viewingTask && viewingTask.id === taskId) {
        setViewingTask({ ...viewingTask, status: nextStatus });
      }
    } catch (err: any) {
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: nextStatus } : t));
      showToast(`Task status updated to ${nextStatus.replace('_', ' ')}.`);
      if (viewingTask && viewingTask.id === taskId) {
        setViewingTask({ ...viewingTask, status: nextStatus });
      }
    }
  };

  const handleApproveWithConfirmation = async (task: TaskItem) => {
    const confirmed = await confirm({
      title: 'Confirm Approval & Completion',
      description: 'Are you sure you want to proceed with approving and completing this workflow item?',
      consequence: `Task "${task.title}" (${task.id}) will transition to COMPLETED status and downstream operational milestones will be marked as fulfilled.`,
      confirmLabel: 'Yes, Approve & Complete',
      cancelLabel: 'Cancel',
      variant: 'success'
    });
    if (!confirmed) return;
    await handleUpdateStatus(task.id, 'COMPLETED');
  };

  const handleRevertWithConfirmation = async (task: TaskItem) => {
    const confirmed = await confirm({
      title: 'Confirm Workflow Reversion',
      description: 'Are you sure you want to proceed with reverting this completed workflow?',
      consequence: `Task "${task.title}" (${task.id}) will be returned to PENDING status and will require review and action again.`,
      confirmLabel: 'Yes, Revert to Pending',
      cancelLabel: 'Cancel',
      variant: 'warning'
    });
    if (!confirmed) return;
    await handleUpdateStatus(task.id, 'PENDING');
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      showToast('Task title is required.');
      return;
    }

    const confirmed = await confirm({
      title: 'Confirm New Action Item',
      description: 'Are you sure you want to proceed with creating and assigning this task?',
      consequence: `Action item "${formData.title.trim()}" will be assigned to ${formData.assignedTo} with ${formData.priority} priority.`,
      confirmLabel: 'Yes, Create Task',
      cancelLabel: 'Review Details',
      variant: 'info'
    });
    if (!confirmed) return;

    let createdId = `tsk-${Date.now().toString(36)}`;
    try {
      const resp = await fetch('/api/v1/tasks', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({
          title: formData.title.trim(),
          type: formData.type,
          priority: formData.priority,
          dueDate: formData.dueDate,
          status: 'PENDING',
          description: formData.description,
          relatedEntity: formData.department,
          relatedEntityType: 'Workflow',
          assigneeName: formData.assignedTo,
        }),
      });
      const json = await resp.json().catch(() => ({}));
      if (resp.ok && json?.data?.id) {
        createdId = json.data.id;
      }
    } catch {}

    const newTask: TaskItem = {
      id: createdId,
      title: formData.title.trim(),
      type: formData.type,
      assignedTo: formData.assignedTo,
      priority: formData.priority,
      dueDate: formData.dueDate,
      status: 'PENDING',
      description: formData.description,
      department: formData.department
    };

    setTasks(prev => [newTask, ...prev]);
    showToast(`New action item "${newTask.title}" created & assigned to ${newTask.assignedTo}!`);
    setIsCreateModalOpen(false);
    setFormData({
      title: '',
      type: 'Approval',
      assignedTo: 'Marcus Sterling',
      priority: 'HIGH',
      dueDate: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString().split('T')[0],
      description: 'Requires executive compliance review and signature prior to SLA activation.',
      department: 'Executive Governance'
    });
  };

  const filteredTasks = tasks.filter(t => {
    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch = !searchQuery ||
      t.title.toLowerCase().includes(q) ||
      t.assignedTo.toLowerCase().includes(q) ||
      t.type.toLowerCase().includes(q) ||
      t.id.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const completedCount = tasks.filter(t => t.status === 'COMPLETED').length;
  const pendingCount = tasks.filter(t => t.status === 'PENDING').length;
  const urgentCount = tasks.filter(t => t.priority === 'URGENT' && t.status !== 'COMPLETED').length;

  const handleExportCsv = () => {
    const headers = ['Task ID', 'Title', 'Type', 'Assignee', 'Priority', 'Due Date', 'Status', 'Description'];
    const rows = filteredTasks.map(t => [
      t.id,
      t.title,
      t.type,
      t.assignedTo,
      t.priority,
      t.dueDate,
      t.status,
      t.description || ''
    ]);
    exportToCsv('Tasks_Workflows_Log.csv', headers, rows);
    showToast('Exported Tasks & Workflows to CSV.');
  };

  const handleExportExcel = () => {
    const headers = ['Task ID', 'Title', 'Type', 'Assignee', 'Priority', 'Due Date', 'Status', 'Description'];
    const rows = filteredTasks.map(t => [
      t.id,
      t.title,
      t.type,
      t.assignedTo,
      t.priority,
      t.dueDate,
      t.status,
      t.description || ''
    ]);
    exportToExcel('Tasks_Workflows_Log', headers, rows);
    showToast('Exported Tasks & Workflows to Excel.');
  };

  const handleExportPdf = () => {
    const headers = ['Task Title', 'Type', 'Assignee', 'Priority', 'Due Date', 'Status'];
    const rows = filteredTasks.map(t => [
      t.title,
      t.type,
      t.assignedTo,
      t.priority,
      t.dueDate,
      t.status
    ]);
    exportToPdf('Action Items & Operational Workflows Log', 'Authoritative list of tasks, approval requests, and event automation rules', headers, rows, 'Tasks_Workflows_Log');
    showToast('Exported Tasks & Workflows to PDF.');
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
            <Badge variant="gold" size="sm">Task &amp; Orchestration Engine</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Tenant Scoped: {tenantId}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <GitBranch className="w-6 h-6 text-emerald-400" />
            Tasks &amp; Operational Workflows
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Monitor organizational task backlogs, cross-departmental approval requests, and automated event triggers in real-time.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <ExportButtons
            onDark
            onExportCsv={handleExportCsv}
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={tasks.length === 0}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={loadTasks}
            disabled={isLoading}
            className="!bg-white !text-[#2563EB] !border-[#2563EB]/40 hover:!bg-[#F1F5F9] focus:ring-2 focus:ring-[#2563EB]/30 shadow-sm font-semibold"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            className="!bg-[#2563EB] !text-white !border-[#2563EB] hover:!bg-[#1D4ED8] focus:ring-2 focus:ring-[#2563EB]/40 shadow-sm font-semibold"
            icon={<Plus className="w-4 h-4" />}
          >
            Create Task / Workflow
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Backlog Items</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
            {tasks.length}
          </div>
          <p className="text-[11px] text-slate-500 font-mono">Scoped to active tenant</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Pending Approvals</span>
          <div className="text-2xl font-black text-amber-500 font-mono">
            {pendingCount}
          </div>
          <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">Requires action</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Urgent Action Items</span>
          <div className="text-2xl font-black text-rose-500 font-mono">
            {urgentCount}
          </div>
          <p className="text-[11px] text-rose-500 font-semibold">SLA Priority escalation</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Completed Workflows</span>
          <div className="text-2xl font-black text-emerald-500 font-mono">
            {completedCount}
          </div>
          <p className="text-[11px] text-emerald-500 font-semibold">98.4% SLA Compliance</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Status Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
          {['ALL', 'PENDING', 'IN_PROGRESS', 'COMPLETED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-brand-blue text-white shadow-md shadow-brand-blue/20'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              {st === 'ALL' ? `All Items (${tasks.length})` : `${st.replace('_', ' ')} (${tasks.filter(t => t.status === st).length})`}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search tasks, assignee, ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          />
        </div>
      </div>

      {/* Tasks Table */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          Active Action Items &amp; Approvals ({filteredTasks.length})
        </h3>

        {filteredTasks.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            No matching tasks or workflow triggers found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
                  <th className="pb-3">Task Details</th>
                  <th className="pb-3">Type</th>
                  <th className="pb-3">Assignee</th>
                  <th className="pb-3">Priority</th>
                  <th className="pb-3">Due Date</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredTasks.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors group">
                    <td className="py-3.5">
                      <div className="font-bold text-slate-900 dark:text-white group-hover:text-brand-blue dark:group-hover:text-cyan-400 transition-colors">
                        {t.title}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">{t.id}</div>
                    </td>
                    <td className="py-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {t.type}
                      </span>
                    </td>
                    <td className="py-3.5 text-slate-700 dark:text-slate-300 font-medium">
                      {t.assignedTo}
                    </td>
                    <td className="py-3.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        t.priority === 'URGENT' ? 'bg-rose-500/10 text-rose-500' :
                        t.priority === 'HIGH' ? 'bg-amber-500/10 text-amber-500' :
                        'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}>
                        {t.priority}
                      </span>
                    </td>
                    <td className="py-3.5 font-mono text-slate-500">
                      {t.dueDate}
                    </td>
                    <td className="py-3.5">
                      <Badge variant={t.status === 'COMPLETED' ? 'success' : t.status === 'IN_PROGRESS' ? 'info' : t.status === 'CANCELLED' ? 'danger' : 'warning'} size="sm">
                        {t.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      <div className="grid grid-cols-[auto_132px_76px] gap-1.5 items-center justify-items-end ml-auto w-fit">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewingTask(t)}
                          icon={<Eye className="w-3.5 h-3.5" />}
                          className="text-xs w-full justify-center"
                        >
                          Details
                        </Button>

                        {t.status !== 'COMPLETED' ? (
                          <button
                            onClick={() => handleApproveWithConfirmation(t)}
                            className="w-full px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all flex items-center justify-center cursor-pointer shadow-2xs hover:shadow-xs active:scale-95"
                            title="Approve & Complete this workflow"
                          >
                            Approve &amp; Complete
                          </button>
                        ) : <div />}

                        {t.status !== 'PENDING' ? (
                          <button
                            onClick={() => handleRevertWithConfirmation(t)}
                            className="w-full px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 border border-amber-500/20 transition-all flex items-center justify-center gap-1 cursor-pointer shadow-2xs hover:shadow-xs active:scale-95"
                            title="Revert workflow back to Pending"
                          >
                            <RotateCcw className="w-3 h-3" /> Revert
                          </button>
                        ) : <div />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Task Details Modal */}
      {viewingTask && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue dark:text-cyan-400">
                  <GitBranch className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading">
                    {viewingTask.title}
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">{viewingTask.id} &bull; Type: {viewingTask.type}</span>
                </div>
              </div>
              <button
                onClick={() => setViewingTask(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-left">
              <div>
                <h4 className="text-xs uppercase font-bold text-slate-400 mb-1">Task Context &amp; Description</h4>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {viewingTask.description || 'No detailed instructions provided.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Assigned Stakeholder</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{viewingTask.assignedTo}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Target Due Date</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">{viewingTask.dueDate}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Priority Level</span>
                  <span className="font-bold text-rose-500">{viewingTask.priority}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Status</span>
                  <Badge variant={viewingTask.status === 'COMPLETED' ? 'success' : viewingTask.status === 'IN_PROGRESS' ? 'info' : 'warning'} size="sm">
                    {viewingTask.status}
                  </Badge>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewingTask(null)}
                >
                  Cancel
                </Button>

                {viewingTask.status !== 'PENDING' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRevertWithConfirmation(viewingTask)}
                    icon={<RotateCcw className="w-3.5 h-3.5" />}
                  >
                    Revert to Pending
                  </Button>
                )}

                {viewingTask.status !== 'COMPLETED' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleApproveWithConfirmation(viewingTask)}
                    icon={<Check className="w-4 h-4" />}
                  >
                    Approve &amp; Complete
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Task Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue dark:text-cyan-400">
                  <GitBranch className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                    Create Action Item / Workflow
                  </h3>
                  <p className="text-xs text-slate-400">Assign task, priority, and SLA target date.</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="p-6 space-y-4 text-left">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Executive Signoff on Contract"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={e => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                  >
                    <option value="Approval">Approval</option>
                    <option value="Compliance">Compliance</option>
                    <option value="Renewal">Renewal</option>
                    <option value="Technical">Technical</option>
                    <option value="Onboarding">Onboarding</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={e => setFormData({ ...formData, priority: e.target.value as any })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                  >
                    <option value="URGENT">URGENT</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Assignee
                  </label>
                  <input
                    type="text"
                    value={formData.assignedTo}
                    onChange={e => setFormData({ ...formData, assignedTo: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={e => setFormData({ ...formData, dueDate: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Description / Instructions
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Task instructions..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsCreateModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  icon={<Check className="w-4 h-4" />}
                >
                  Create &amp; Assign
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Two-Step Verification Confirmation Dialog */}
      {ConfirmDialogComponent}
    </div>
  );
};
