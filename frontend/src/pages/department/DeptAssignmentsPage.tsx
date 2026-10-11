import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { departmentApi } from '../../services/departmentApi';
import {
  CheckSquare,
  Users,
  Send,
  RefreshCw,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Filter,
  UserCheck,
  X
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const DeptAssignmentsPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Reassignment form
  const [selectedItem, setSelectedItem] = useState<{ id: string; title: string; type: 'TASK' | 'TICKET' } | null>(null);
  const [selectedAssignee, setSelectedAssignee] = useState<string>('');
  const [selectedPriority, setSelectedPriority] = useState<string>('HIGH');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Create Assignment Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newAssignment, setNewAssignment] = useState({
    title: '',
    description: '',
    assigneeId: '',
    priority: 'MEDIUM',
    dueDate: new Date().toISOString().split('T')[0]
  });

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAssignment.title || !newAssignment.assigneeId) return;

    setIsSubmitting(true);
    try {
      const res = await departmentApi.createTask(newAssignment, deptName, tenantId);
      showToast(res.message || 'Work assignment created and dispatched successfully.');
      setIsModalOpen(false);
      setNewAssignment({
        title: '',
        description: '',
        assigneeId: assignees[0]?.id || '',
        priority: 'MEDIUM',
        dueDate: new Date().toISOString().split('T')[0]
      });
      loadAssignments();
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const loadAssignments = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await departmentApi.getAssignments(deptName, tenantId);
      setData(res);
      if (res.availableAssignees?.length > 0 && !selectedAssignee) {
        setSelectedAssignee(res.availableAssignees[0].id);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load work assignments.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, [deptName, tenantId]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !selectedAssignee) return;

    setIsSubmitting(true);
    try {
      const res = await departmentApi.assignWork({
        type: selectedItem.type,
        itemId: selectedItem.id,
        assigneeId: selectedAssignee,
        priority: selectedPriority,
      }, deptName, tenantId);

      showToast(res.message || 'Assignment completed successfully.');
      setSelectedItem(null);
      loadAssignments();
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const pendingTasks = data?.unassignedOrPendingTasks || [];
  const pendingTickets = data?.ticketsRequiringAssignment || [];
  const assignees = data?.availableAssignees || [];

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
            <Badge variant="gold" size="sm">Task &amp; Workload Dispatcher</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Department: {deptName}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-emerald-400" />
            Work Assignment &amp; Reallocation Desk
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Assign incoming RFPs, deal opportunities, customer escalations, and priority tasks directly to qualified reps.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={loadAssignments}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              if (assignees.length > 0 && !newAssignment.assigneeId) {
                setNewAssignment(prev => ({ ...prev, assigneeId: assignees[0].id }));
              }
              setIsModalOpen(true);
            }}
            className="bg-brand-blue hover:bg-blue-600 text-white border-0 shadow-md"
            icon={<Send className="w-4 h-4" />}
          >
            Assign Work
          </Button>
        </div>
      </div>

      {/* Main Grid: Pending Work Items + Assignment Action Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Pending Work Items (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Active Tasks Queue */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand-blue" />
                Active Workload &amp; Task Pipeline ({pendingTasks.length})
              </h2>
              <span className="text-xs text-slate-400">Click item to reassign</span>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {isLoading ? (
                <div className="py-8 text-center text-slate-400 text-xs">Loading pending tasks...</div>
              ) : pendingTasks.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">No pending tasks found.</div>
              ) : pendingTasks.map((t: any) => (
                <div
                  key={t.id}
                  onClick={() => setSelectedItem({ id: t.id, title: t.title, type: 'TASK' })}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between text-xs ${
                    selectedItem?.id === t.id
                      ? 'border-brand-blue bg-blue-50/50 dark:bg-blue-950/40 shadow-xs'
                      : 'border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 hover:border-slate-300'
                  }`}
                >
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 dark:text-white">{t.title}</p>
                    <div className="text-[11px] text-slate-500 flex items-center gap-2">
                      <span>Assignee: <strong className="text-slate-700 dark:text-slate-300">{t.assigneeName}</strong></span>
                      <span>&bull;</span>
                      <span className="text-rose-500 font-mono">Due: {new Date(t.dueDate).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <Badge variant={t.priority === 'URGENT' ? 'danger' : t.priority === 'HIGH' ? 'warning' : 'info'} size="sm">
                    {t.priority}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          {/* Tickets Requiring Assignment */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Support Tickets Requiring Action ({pendingTickets.length})
              </h2>
            </div>

            <div className="space-y-2.5">
              {isLoading ? (
                <div className="py-8 text-center text-slate-400 text-xs">Loading pending tickets...</div>
              ) : pendingTickets.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">No pending tickets found.</div>
              ) : pendingTickets.map((tkt: any) => (
                <div
                  key={tkt.id}
                  onClick={() => setSelectedItem({ id: tkt.id, title: tkt.subject, type: 'TICKET' })}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between text-xs ${
                    selectedItem?.id === tkt.id
                      ? 'border-brand-blue bg-blue-50/50 dark:bg-blue-950/40 shadow-xs'
                      : 'border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 hover:border-slate-300'
                  }`}
                >
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 dark:text-white">{tkt.subject}</p>
                    <div className="text-[11px] text-slate-500 flex items-center gap-2">
                      <span>Category: {tkt.category}</span>
                      <span>&bull;</span>
                      <span className="text-rose-500 font-semibold">{tkt.slaRemainingHours}h SLA remaining</span>
                    </div>
                  </div>
                  <Badge variant={tkt.slaBreachRisk ? 'danger' : 'warning'} size="sm">
                    {tkt.priority}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Assignment Action Panel (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-5">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Send className="w-4 h-4 text-emerald-500" />
              Direct Assignment Console
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Reassign work to department rep with audit trail</p>
          </div>

          {selectedItem ? (
            <form onSubmit={handleAssign} className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] uppercase font-bold text-brand-blue">
                  Target Work Item ({selectedItem.type})
                </span>
                <p className="font-bold text-slate-900 dark:text-white text-sm">{selectedItem.title}</p>
                <span className="text-[10px] text-slate-400 font-mono">ID: {selectedItem.id}</span>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Assign To Team Member:</label>
                <select
                  value={selectedAssignee}
                  onChange={(e) => setSelectedAssignee(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue text-xs font-semibold"
                >
                  {assignees.map((a: any) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.role}) &bull; Workload: {a.workload}%
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Operational Priority:</label>
                <select
                  value={selectedPriority}
                  onChange={(e) => setSelectedPriority(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue text-xs font-semibold"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High Priority</option>
                  <option value="URGENT">Urgent SLA Critical</option>
                </select>
              </div>

              <Button
                variant="primary"
                size="md"
                disabled={isSubmitting}
                className="w-full bg-brand-blue hover:bg-blue-600 shadow-md font-semibold justify-center text-white"
                icon={<Send className="w-4 h-4" />}
              >
                {isSubmitting ? 'Dispatching...' : `Confirm & Reassign ${selectedItem.type}`}
              </Button>
            </form>
          ) : (
            <div className="py-20 text-center text-xs text-slate-400 space-y-2">
              <Users className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
              <p>Select any task or ticket from the left queue to open the assignment console.</p>
            </div>
          )}
        </div>
      </div>

      {/* Create New Assignment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#0B1628] rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Send className="w-5 h-5 text-brand-blue" />
                Assign New Work
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleCreateAssignment} className="p-6 space-y-4 text-sm">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Task / Assignment Title <span className="text-rose-500">*</span></label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Q4 Regional Analysis"
                  value={newAssignment.title}
                  onChange={(e) => setNewAssignment({ ...newAssignment, title: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Assign To <span className="text-rose-500">*</span></label>
                <select
                  required
                  value={newAssignment.assigneeId}
                  onChange={(e) => setNewAssignment({ ...newAssignment, assigneeId: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/50"
                >
                  <option value="" disabled>Select team member...</option>
                  {assignees.map((a: any) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Priority</label>
                  <select
                    value={newAssignment.priority}
                    onChange={(e) => setNewAssignment({ ...newAssignment, priority: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/50"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High Priority</option>
                    <option value="URGENT">Urgent SLA Critical</option>
                  </select>
                </div>
                
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Due Date</label>
                  <input
                    type="date"
                    required
                    value={newAssignment.dueDate}
                    onChange={(e) => setNewAssignment({ ...newAssignment, dueDate: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/50"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Notes &amp; Description</label>
                <textarea
                  rows={3}
                  placeholder="Provide any additional context or requirements..."
                  value={newAssignment.description}
                  onChange={(e) => setNewAssignment({ ...newAssignment, description: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/50 resize-none"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800 mt-2">
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-brand-blue hover:bg-blue-600 text-white min-w-[120px] justify-center"
                >
                  {isSubmitting ? 'Saving...' : 'Dispatch Work'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
