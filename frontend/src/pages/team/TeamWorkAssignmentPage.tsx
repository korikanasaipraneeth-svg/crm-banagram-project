import React, { useState, useEffect } from 'react';
import { teamApi } from '../../services/teamApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  Scale,
  RefreshCw,
  Users,
  CheckCircle2,
  Sliders,
  ArrowRightLeft,
  Briefcase
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useAuth } from '../../context/AuthContext';

export const TeamWorkAssignmentPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [rebalancing, setRebalancing] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({
    title: '',
    description: '',
    repId: '',
    priority: 'Medium' as 'Critical' | 'High' | 'Medium' | 'Low',
    dueDate: new Date().toISOString().split('T')[0],
  });
  const [assigning, setAssigning] = useState(false);

  const fetchDistribution = async () => {
    try {
      setLoading(true);
      const res = await teamApi.getWorkDistribution();
      setData(res);
    } catch (err) {
      console.error('Error fetching work distribution:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDistribution();
  }, []);

  const handleRebalance = async () => {
    try {
      setRebalancing(true);
      const res = await teamApi.rebalanceWorkload();
      setSuccessMsg(res.message);
      setTimeout(() => setSuccessMsg(null), 4000);
      fetchDistribution();
    } catch (err) {
      console.error('Error rebalancing workload:', err);
    } finally {
      setRebalancing(false);
    }
  };

  const handleToggleAutoAssign = async () => {
    if (!data) return;
    try {
      setToggling(true);
      await teamApi.toggleAutoAssignment(!data.autoAssignmentEnabled);
      fetchDistribution();
    } catch (err) {
      console.error('Error toggling auto assignment:', err);
    } finally {
      setToggling(false);
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignForm.title || !assignForm.repId) return;
    try {
      setAssigning(true);
      const targetRep = (data?.reps || []).find((r: any) => r.id === assignForm.repId || r.name === assignForm.repId);
      await teamApi.createTask({
        title: assignForm.title,
        description: assignForm.description,
        assignedTo: targetRep?.name || assignForm.repId,
        assignedToId: targetRep?.id || assignForm.repId,
        priority: assignForm.priority,
        category: 'Follow-up',
        dueDate: assignForm.dueDate,
        status: 'Pending',
      });
      setIsAssignModalOpen(false);
      setAssignForm({
        title: '',
        description: '',
        repId: '',
        priority: 'Medium',
        dueDate: new Date().toISOString().split('T')[0],
      });
      setSuccessMsg(`Work item successfully assigned to ${targetRep?.name || 'squad member'}!`);
      setTimeout(() => setSuccessMsg(null), 4000);
      fetchDistribution();
    } catch (err: any) {
      console.error('Failed to assign work:', err);
    } finally {
      setAssigning(false);
    }
  };

  const exportExcel = () => {
    const reps = data?.reps || [];
    const headers = ['Representative', 'Role', 'Capacity Score (%)', 'Active Leads', 'Active Deals', 'Pending Tasks'];
    const rows = reps.map((r: any) => [
      r.name,
      r.role,
      r.capacityScorePct,
      r.activeLeads,
      r.activeDeals,
      r.pendingTasks
    ]);
    exportToExcel('Squad_Work_Assignment_Distribution.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const reps = data?.reps || [];
    const headers = ['Representative', 'Role', 'Capacity (%)', 'Leads', 'Deals', 'Tasks'];
    const rows = reps.map((r: any) => [
      r.name,
      r.role,
      `${r.capacityScorePct}%`,
      r.activeLeads,
      r.activeDeals,
      r.pendingTasks
    ]);
    exportToPdf('Work Assignment & Capacity Distribution Report', 'Squad workload balance and capacity audit', headers, rows, 'Work_Assignment_Report.pdf');
  };

  if (loading && !data) {
    return (
      <div className="flex justify-center p-12">
        <div className="w-8 h-8 border-2 border-brand-blue border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const reps = data?.reps || [];

  return (
    <div className="space-y-6 text-left relative">
      {/* Feedback banner */}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)}>&times;</button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <Badge variant="gold" size="sm">Operational Balance</Badge>
            <span className="text-xs text-slate-500 dark:text-slate-400">{currentUser?.teamName || 'Commercial Sales Squad'}</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
            <Scale className="w-6 h-6 text-brand-blue" />
            <span>Work Assignment & Distribution</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Optimize squad workload distribution, prevent rep burnout, and manage round-robin routing rules.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={fetchDistribution} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsAssignModalOpen(true)}
            icon={<Briefcase className="w-3.5 h-3.5" />}
          >
            Assign Work
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleRebalance}
            loading={rebalancing}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Rebalance Squad Workload
          </Button>
        </div>
      </div>

      {/* Status Card & Round Robin Rule */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-gradient-to-r from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark/90 border border-slate-200 dark:border-border-dark shadow-md hover:shadow-lg transition-all flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Round-Robin Auto Distribution</span>
            <p className="text-xs text-slate-500 mt-0.5">
              Automatically distributes new inbound leads evenly between Liam and Nisha based on real-time capacity.
            </p>
          </div>
          <button
            onClick={handleToggleAutoAssign}
            disabled={toggling}
            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all ${
              data?.autoAssignmentEnabled
                ? 'bg-emerald-500 text-white shadow-sm'
                : 'bg-slate-200 text-slate-600 dark:bg-surface-dark-elevated dark:text-slate-300'
            }`}
          >
            {data?.autoAssignmentEnabled ? 'Active' : 'Disabled'}
          </button>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-r from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark/90 border border-slate-200 dark:border-border-dark shadow-md hover:shadow-lg transition-all flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Squad Overall Capacity</span>
            <p className="text-xs text-slate-500 mt-0.5">
              Current total load across active tasks and prospect accounts.
            </p>
          </div>
          <div className="text-right">
            <span className="text-2xl font-extrabold font-heading text-emerald-500">
              {data?.squadCapacity?.totalCapacityPct || 78}%
            </span>
            <span className="text-[10px] text-slate-400 block">Healthy Operating Zone</span>
          </div>
        </div>
      </div>

      {/* Rep Capacity Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {reps.map((rep: any) => (
          <div key={rep.id} className="p-6 rounded-2xl bg-gradient-to-br from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark/80 border border-slate-200 dark:border-border-dark shadow-lg space-y-4 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">{rep.name || 'Unknown Rep'}</h3>
                <span className="text-xs text-slate-500">{rep.role || 'No Role'}</span>
              </div>
              <Badge variant={rep.capacityScorePct > 80 ? 'warning' : 'success'} size="sm">
                {rep.capacityScorePct}% Capacity
              </Badge>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                <span>Workload Saturation</span>
                <span className="font-bold">{rep.capacityScorePct}%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-surface-dark-elevated rounded-full h-2.5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    rep.capacityScorePct > 80 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${rep.capacityScorePct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-border-dark/60 text-center">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated">
                <span className="text-[10px] text-slate-400 block uppercase font-semibold">Active Leads</span>
                <span className="text-base font-extrabold text-slate-900 dark:text-white">{rep.activeLeads}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated">
                <span className="text-[10px] text-slate-400 block uppercase font-semibold">Active Deals</span>
                <span className="text-base font-extrabold text-brand-blue">{rep.activeDeals}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated">
                <span className="text-[10px] text-slate-400 block uppercase font-semibold">Pending Tasks</span>
                <span className="text-base font-extrabold text-purple-500">{rep.pendingTasks}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ASSIGN WORK MODAL */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-brand-blue" /> Assign Work to Representative
              </h3>
              <button
                onClick={() => setIsAssignModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white text-lg font-bold"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="space-y-3">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Assignment Title / Subject</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Conduct In-depth Discovery with Stark Industries"
                  value={assignForm.title}
                  onChange={(e) => setAssignForm({ ...assignForm, title: e.target.value })}
                  className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Work Description / Objectives</label>
                <textarea
                  rows={2}
                  placeholder="Key instructions, target deliverables, or account background..."
                  value={assignForm.description}
                  onChange={(e) => setAssignForm({ ...assignForm, description: e.target.value })}
                  className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Select Squad Rep</label>
                  <select
                    required
                    value={assignForm.repId}
                    onChange={(e) => setAssignForm({ ...assignForm, repId: e.target.value })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
                  >
                    <option value="">Choose representative...</option>
                    {reps.map((rep: any) => (
                      <option key={rep.id} value={rep.id}>
                        {rep.name} ({rep.capacityScorePct}% Cap)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Priority</label>
                  <select
                    value={assignForm.priority}
                    onChange={(e) => setAssignForm({ ...assignForm, priority: e.target.value as any })}
                    className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Target Completion Date</label>
                <input
                  type="date"
                  required
                  value={assignForm.dueDate}
                  onChange={(e) => setAssignForm({ ...assignForm, dueDate: e.target.value })}
                  className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => setIsAssignModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  type="submit"
                  loading={assigning}
                >
                  Assign Work Order
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
