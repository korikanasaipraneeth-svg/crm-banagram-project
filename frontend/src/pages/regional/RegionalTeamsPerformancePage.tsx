import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { regionalApi } from '../../services/regionalApi';
import {
  Users,
  Award,
  TrendingUp,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Target,
  Edit2,
  Sliders,
  Check
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const RegionalTeamsPerformancePage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const regionName = currentUser?.regionName || (currentUser as any)?.region || 'North America';

  const [data, setData] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [editingRep, setEditingRep] = useState<any | null>(null);
  const [toastMessage, setToastMessage] = useState<string>('');

  const overrideKey = `arsp_regional_perf_${tenantId}_${regionName}`;

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await regionalApi.getTeamsAndPerformance(regionName, tenantId);
      let overrides: Record<string, any> = {};
      try {
        const raw = localStorage.getItem(overrideKey);
        if (raw) overrides = JSON.parse(raw);
      } catch {}
      const payload = res.data;
      if (payload?.employees && Object.keys(overrides).length > 0) {
        payload.employees = payload.employees.map((emp: any) => overrides[emp.id] ? { ...emp, ...overrides[emp.id] } : emp);
      }
      setData(payload);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [regionName, tenantId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const handleUpdateRep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRep || !data) return;
    const updatedEmployees = data.employees.map((emp: any) => emp.id === editingRep.id ? editingRep : emp);
    setData({ ...data, employees: updatedEmployees });
    try {
      const raw = localStorage.getItem(overrideKey);
      const overrides = raw ? JSON.parse(raw) : {};
      overrides[editingRep.id] = {
        quotaAttainment: editingRep.quotaAttainment,
        workload: editingRep.workload,
      };
      localStorage.setItem(overrideKey, JSON.stringify(overrides));
    } catch {}
    showToast(`Updated performance profile for ${editingRep.name}`);
    setEditingRep(null);
  };

  const handleExportExcel = () => {
    const headers = ['Representative', 'Email', 'Team', 'Branch', 'Deals Closed', 'Quota Attainment (%)', 'Workload Load (%)', 'Status'];
    const rows = employees.map((e: any) => [
      e.name,
      e.email,
      e.team,
      e.branch,
      e.dealsClosed,
      e.quotaAttainment,
      e.workload,
      e.status
    ]);
    exportToExcel(`Regional_Teams_Performance_${regionName.replace(/\s+/g, '_')}`, headers, rows);
    showToast('Exported team performance roster to Excel');
  };

  const handleExportPdf = () => {
    const headers = ['Representative', 'Team', 'Branch', 'Deals Closed', 'Attainment', 'Workload', 'Status'];
    const rows = employees.map((e: any) => [
      e.name,
      e.team,
      e.branch,
      `${e.dealsClosed} deals`,
      `${e.quotaAttainment}%`,
      `${e.workload}% Load`,
      e.status
    ]);
    exportToPdf(`Regional Teams & Workforce Performance`, `Region: ${regionName}`, headers, rows, `Regional_Teams_Performance_${regionName.replace(/\s+/g, '_')}`);
    showToast('Exported team performance roster to PDF');
  };

  const teams = data?.teams || [];
  const employees = (data?.employees || []).filter((e: any) =>
    (e.name || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
    (e.team || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
    (e.branch || '').toLowerCase().includes((searchTerm || '').toLowerCase())
  );

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 p-4 rounded-2xl bg-emerald-900 text-white border border-emerald-500 shadow-2xl flex items-center gap-2.5 text-xs font-bold animate-in fade-in slide-in-from-top-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="purple" size="sm">Regional Workforce Productivity</Badge>
            <span className="text-xs text-slate-400 font-mono">&bull; Region: {regionName}</span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            Teams & Performance Monitoring
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Compare regional team quotas, identify pacing deficits, and audit individual representative performance.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={isLoading}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Team Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {teams.map((t: any) => (
          <div key={t.id} className="p-5 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">{t.name}</h3>
                <span className="text-[11px] text-slate-400">{t.branchName}</span>
              </div>
              <Badge variant={t.status === 'OPTIMAL' ? 'emerald' : 'amber'} size="sm">
                {t.status.replace(/_/g, ' ')}
              </Badge>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Quota Attainment</span>
                <span className={`font-bold ${t.quotaPct >= 90 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}`}>
                  {t.quotaPct}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${t.quotaPct >= 90 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                  style={{ width: `${Math.min(t.quotaPct, 100)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block">Team Lead</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{t.leadName}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Headcount</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{t.repsCount} Reps</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Revenue Closed</span>
                <span className="font-bold text-brand-blue">${t.actualRevenue.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Target</span>
                <span className="font-semibold text-slate-600 dark:text-slate-400">${t.targetRevenue.toLocaleString()}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Individual Representatives Roster */}
      <div className="p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white">
              Regional Representative Directory
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Individual quota attainment, deals closed, and active workload scores
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search reps or teams..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="pb-3 font-semibold">Representative</th>
                <th className="pb-3 font-semibold">Team & Branch</th>
                <th className="pb-3 font-semibold">Deals Closed</th>
                <th className="pb-3 font-semibold">Quota Attainment</th>
                <th className="pb-3 font-semibold">Workload Score</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {employees.map((e: any) => (
                <tr key={e.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-3.5 font-bold text-slate-900 dark:text-white">
                    {e.name}
                    <span className="block text-[10px] text-slate-400 font-normal">{e.email}</span>
                  </td>
                  <td className="py-3.5 text-slate-600 dark:text-slate-300">
                    {e.team}
                    <span className="block text-[10px] text-slate-400">{e.branch}</span>
                  </td>
                  <td className="py-3.5 font-semibold text-brand-blue">{e.dealsClosed} closed</td>
                  <td className="py-3.5">
                    <span className={`font-bold ${e.quotaAttainment >= 90 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}`}>
                      {e.quotaAttainment}%
                    </span>
                  </td>
                  <td className="py-3.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${e.workload > 85 ? 'bg-rose-500/10 text-rose-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                      {e.workload}% Load
                    </span>
                  </td>
                  <td className="py-3.5">
                    <Badge variant={e.status === 'Active' ? 'emerald' : 'slate'} size="sm">
                      {e.status}
                    </Badge>
                  </td>
                  <td className="py-3.5 text-right">
                    <button
                      onClick={() => setEditingRep(e)}
                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-[11px] inline-flex items-center gap-1 transition-colors"
                    >
                      <Edit2 className="w-3 h-3 text-purple-500" /> Edit Quota
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Rep Quota / Performance Modal */}
      {editingRep && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 shadow-2xl text-left space-y-4">
            <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
              Representative Performance: {editingRep.name}
            </h3>
            <p className="text-xs text-slate-500">
              Adjust quota attainment percentage or assigned deal throughput for {editingRep.team}.
            </p>

            <form onSubmit={handleUpdateRep} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Deals Closed Count</label>
                <input
                  type="number"
                  required
                  value={editingRep.dealsClosed}
                  onChange={(e) => setEditingRep({ ...editingRep, dealsClosed: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Quota Attainment (%)</label>
                <input
                  type="number"
                  min="0"
                  max="300"
                  required
                  value={editingRep.quotaAttainment}
                  onChange={(e) => setEditingRep({ ...editingRep, quotaAttainment: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Current Workload Load Score (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  required
                  value={editingRep.workload}
                  onChange={(e) => setEditingRep({ ...editingRep, workload: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditingRep(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="premium" size="sm">
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
