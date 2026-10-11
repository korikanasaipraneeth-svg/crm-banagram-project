import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  Target,
  Search,
  Plus,
  RefreshCw,
  TrendingUp,
  DollarSign,
  AlertCircle,
  Calendar,
  Layers,
  CheckCircle,
  X
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useAuth } from '../../context/AuthContext';

export const SalesTargetsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [targets, setTargets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  const [form, setForm] = useState({
    tier: 'INDIVIDUAL',
    entityName: currentUser?.name || '',
    targetAmount: 100000,
    achievedAmount: 0,
    period: 'MONTHLY',
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const loadTargets = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getTargets();
      setTargets(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTargets();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await salesApi.createTarget(form);
      showToast(`Target quota allocated for ${form.entityName}`);
      setIsCreateOpen(false);
      setForm({ tier: 'INDIVIDUAL', entityName: currentUser?.name || '', targetAmount: 100000, achievedAmount: 0, period: 'MONTHLY' });
      loadTargets();
    } catch (err: any) {
      appToast.error(err.message || 'Failed to allocate target');
    }
  };

  const exportExcel = () => {
    const headers = ['Tier', 'Entity', 'Period', 'Target ($)', 'Achieved ($)', 'Remaining Gap ($)', 'Attainment %', 'Status'];
    const rows = targets.map((tgt) => [
      tgt.tier,
      tgt.entityName,
      tgt.period,
      tgt.targetAmount,
      tgt.achievedAmount,
      tgt.remainingAmount,
      tgt.achievementPct,
      tgt.status
    ]);
    exportToExcel('Sales_Quotas_Pacing_Report.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Tier', 'Entity', 'Period', 'Target ($)', 'Achieved ($)', 'Attainment %'];
    const rows = targets.map((tgt) => [
      tgt.tier,
      tgt.entityName,
      tgt.period,
      `$${tgt.targetAmount?.toLocaleString()}`,
      `$${tgt.achievedAmount?.toLocaleString()}`,
      `${tgt.achievementPct}%`
    ]);
    exportToPdf('Sales Target Management & Quota Pacing Report', 'Commercial team quota attainment audit', headers, rows, 'Sales_Quotas_Pacing_Report.pdf');
  };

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
            <Badge variant="blue" size="sm">Commercial Planning</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Target Management & Quota Pacing
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Allocate and evaluate monthly, quarterly, and annual sales goals across department, teams, and individuals.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadTargets} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={() => setIsCreateOpen(true)} icon={<Plus className="w-4 h-4" />}>
            Allocate Target
          </Button>
        </div>
      </div>

      {/* Target Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden text-xs">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading quotas...</div>
        ) : targets.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">No targets configured.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                  <th className="py-3 px-4">Tier</th>
                  <th className="py-3 px-4">Entity</th>
                  <th className="py-3 px-4">Period</th>
                  <th className="py-3 px-4">Target Amount</th>
                  <th className="py-3 px-4">Committed / Achieved</th>
                  <th className="py-3 px-4">Remaining Gap</th>
                  <th className="py-3 px-4">Attainment %</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
                {targets.map((tgt) => (
                  <tr key={tgt.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors">
                    <td className="py-3.5 px-4">
                      <Badge variant={tgt.tier === 'DEPARTMENT' ? 'gold' : tgt.tier === 'TEAM' ? 'purple' : 'blue'} size="sm">
                        {tgt.tier}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                      {tgt.entityName}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500">{tgt.period}</td>
                    <td className="py-3.5 px-4 font-bold font-mono text-slate-900 dark:text-white">
                      ${tgt.targetAmount?.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      ${tgt.achievedAmount?.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500">
                      ${tgt.remainingAmount?.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full ${tgt.achievementPct >= 90 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                            style={{ width: `${Math.min(100, tgt.achievementPct)}%` }}
                          />
                        </div>
                        <span className="font-bold font-mono text-slate-900 dark:text-white">{tgt.achievementPct}%</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant={tgt.status === 'ON_TRACK' ? 'emerald' : 'amber'} size="sm">
                        {tgt.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Allocate Sales Quota Target</h3>
              <button type="button" onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Allocation Tier</label>
                <select
                  value={form.tier}
                  onChange={(e) => setForm({ ...form, tier: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1 font-medium"
                >
                  <option value="INDIVIDUAL">Individual Representative</option>
                  <option value="TEAM">Sales Team</option>
                  <option value="DEPARTMENT">Department Level</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Entity Name</label>
                <input
                  required
                  placeholder="e.g. Sales Representative or Regional Team"
                  value={form.entityName}
                  onChange={(e) => setForm({ ...form, entityName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Target Amount ($)</label>
                  <input
                    type="number"
                    required
                    value={form.targetAmount}
                    onChange={(e) => setForm({ ...form, targetAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1 font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Period</label>
                  <select
                    value={form.period}
                    onChange={(e) => setForm({ ...form, period: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1 font-medium"
                  >
                    <option value="MONTHLY">Monthly</option>
                    <option value="QUARTERLY">Quarterly</option>
                    <option value="ANNUAL">Annual</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" type="button" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit">
                Confirm Target
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
