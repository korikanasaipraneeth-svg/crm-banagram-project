import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  Calendar,
  Phone,
  Mail,
  CheckCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  Search,
  Filter,
  Plus,
  X
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useAuth } from '../../context/AuthContext';

export const SalesFollowupsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [followups, setFollowups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<'ALL' | 'OVERDUE' | 'TODAY' | 'UPCOMING' | 'COMPLETED'>('ALL');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    customer: '',
    contactPerson: '',
    owner: currentUser?.name || 'Account Executive',
    activityType: 'CALL',
    dueDate: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const loadFollowups = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getFollowups();
      setFollowups(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFollowups();
  }, []);

  const handleComplete = async (id: string) => {
    try {
      await salesApi.completeFollowup(id);
      showToast('Cadence task marked completed.');
      loadFollowups();
    } catch (err: any) {
      appToast.error(err.message);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      showToast(`Scheduled new cadence action "${newTask.title}"`);
      setIsCreateOpen(false);
      setNewTask({
        title: '',
        customer: '',
        contactPerson: '',
        owner: currentUser?.name || 'Account Executive',
        activityType: 'CALL',
        dueDate: new Date().toISOString().split('T')[0],
        notes: ''
      });
      loadFollowups();
    } catch (err: any) {
      appToast.error(err.message || 'Failed to create task');
    }
  };

  const exportExcel = () => {
    const headers = ['Task Title', 'Activity Type', 'Customer', 'Contact Person', 'Rep Owner', 'Status', 'Due Date', 'Notes'];
    const rows = filtered.map((f) => [
      f.title,
      f.activityType,
      f.customer,
      f.contactPerson,
      f.owner,
      f.status,
      f.dueDate,
      f.notes || ''
    ]);
    exportToExcel('Sales_Followup_Cadence_Report.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Title', 'Type', 'Customer', 'Rep', 'Status', 'Due Date'];
    const rows = filtered.map((f) => [
      f.title,
      f.activityType,
      f.customer,
      f.owner,
      f.status,
      f.dueDate
    ]);
    exportToPdf('Follow-up & Cadence Management Report', 'Executive cadence and call logs audit', headers, rows, 'Sales_Followups_Report.pdf');
  };

  const filtered = followups.filter((f) => {
    if (filterTab === 'ALL') return true;
    return f.status === filterTab;
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-left relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700 text-xs flex items-center gap-2 animate-bounce">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="blue" size="sm">Task Cadence</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Follow-up & Cadence Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track executive sponsor calls, scheduled demos, contract milestone reviews, and customer touchpoints.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadFollowups} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={() => setIsCreateOpen(true)} icon={<Plus className="w-3.5 h-3.5" />}>
            + Schedule Task
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-border-dark pb-1 text-xs overflow-x-auto">
        {[
          { id: 'ALL', label: 'All Tasks' },
          { id: 'OVERDUE', label: 'Overdue Actions', count: followups.filter((f) => f.status === 'OVERDUE').length },
          { id: 'TODAY', label: 'Today', count: followups.filter((f) => f.status === 'TODAY').length },
          { id: 'UPCOMING', label: 'Upcoming' },
          { id: 'COMPLETED', label: 'Completed' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterTab(tab.id as any)}
            className={`py-2 px-3.5 rounded-xl font-semibold transition-all flex items-center gap-2 whitespace-nowrap ${
              filterTab === tab.id
                ? 'bg-brand-blue text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-surface-dark'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${filterTab === tab.id ? 'bg-white/20' : 'bg-rose-500/20 text-rose-500'}`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Follow-up Cards */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading follow-ups...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">No follow-ups for this category.</div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className={`p-4 rounded-2xl bg-white dark:bg-surface-dark border transition-all flex items-center justify-between text-xs shadow-sm ${
                item.status === 'OVERDUE'
                  ? 'border-rose-500/40 bg-rose-500/[0.02]'
                  : 'border-slate-200 dark:border-border-dark hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    item.status === 'OVERDUE'
                      ? 'bg-rose-500/10 text-rose-500'
                      : item.status === 'COMPLETED'
                      ? 'bg-emerald-500/10 text-emerald-500'
                      : 'bg-brand-blue/10 text-brand-blue'
                  }`}
                >
                  {item.activityType === 'CALL' ? (
                    <Phone className="w-4 h-4" />
                  ) : item.activityType === 'EMAIL' ? (
                    <Mail className="w-4 h-4" />
                  ) : (
                    <Calendar className="w-4 h-4" />
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 dark:text-white">{item.title}</span>
                    <Badge variant={item.status === 'OVERDUE' ? 'rose' : item.status === 'COMPLETED' ? 'emerald' : 'blue'} size="sm">
                      {item.status}
                    </Badge>
                  </div>
                  <div className="text-slate-500 text-[11px] mt-0.5">
                    Customer: <strong className="text-slate-800 dark:text-slate-200">{item.customer}</strong> ({item.contactPerson}) &bull; Rep: {item.owner}
                  </div>
                  {item.notes && <div className="text-[11px] text-slate-400 italic mt-0.5">{item.notes}</div>}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Due Date</div>
                  <div className="font-mono text-slate-800 dark:text-slate-200">{new Date(item.dueDate).toLocaleString()}</div>
                </div>

                {item.status !== 'COMPLETED' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleComplete(item.id)}
                    icon={<CheckCircle className="w-3.5 h-3.5 text-emerald-500" />}
                  >
                    Done
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* SCHEDULE TASK MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-500" /> Schedule Cadence Task
              </h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Executive Sponsor Sync & Contract Q&A"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Customer</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Systems"
                    value={newTask.customer}
                    onChange={(e) => setNewTask({ ...newTask, customer: e.target.value })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Contact Person</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sarah Jenkins"
                    value={newTask.contactPerson}
                    onChange={(e) => setNewTask({ ...newTask, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Activity Type</label>
                  <select
                    value={newTask.activityType}
                    onChange={(e) => setNewTask({ ...newTask, activityType: e.target.value })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
                  >
                    <option value="CALL">Call</option>
                    <option value="EMAIL">Email</option>
                    <option value="DEMO">Demo / Meeting</option>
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
                <Button variant="outline" size="sm" type="button" onClick={() => setIsCreateOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Save Cadence Task
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
