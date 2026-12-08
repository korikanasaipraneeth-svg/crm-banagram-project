import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { departmentApi } from '../../services/departmentApi';
import { crmStorage } from '../../services/crmStorage';
import { useCrmSync } from '../../hooks/useCrmSync';
import {
  TrendingUp,
  Target,
  Award,
  RefreshCw,
  ArrowUpRight,
  Users,
  CheckCircle2,
  SlidersHorizontal,
  Plus,
  Eye,
  X,
  Check,
  Edit,
  Sparkles
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

interface RepPerformance {
  id: string;
  name: string;
  role: string;
  target: number;
  actual: number;
  dealsWon: number;
  achievementPct: number;
}

export const DeptPerformancePage: React.FC = () => {
  const { currentUser, tenantId: authTenantId, isPlatformAdmin } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [departmentTarget, setDepartmentTarget] = useState<number>(500000);
  const [employees, setEmployees] = useState<RepPerformance[]>([
    {
      id: 'rep-01',
      name: 'Alex Vance',
      role: 'Sales Executive',
      target: 120000,
      actual: 89000,
      dealsWon: 4,
      achievementPct: 74
    },
    {
      id: 'rep-02',
      name: currentUser?.name || 'Inbound Sales Representative',
      role: 'Business Development Executive',
      target: 120000,
      actual: 89000,
      dealsWon: 2,
      achievementPct: 74
    },
    {
      id: 'rep-03',
      name: 'Marcus Sterling',
      role: 'Sales Manager',
      target: 120000,
      actual: 89000,
      dealsWon: 2,
      achievementPct: 74
    },
    {
      id: 'rep-04',
      name: 'Devin Thorne',
      role: 'Sales Executive',
      target: 120000,
      actual: 89000,
      dealsWon: 2,
      achievementPct: 74
    }
  ]);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [isTargetModalOpen, setIsTargetModalOpen] = useState<boolean>(false);
  const [editingRep, setEditingRep] = useState<RepPerformance | null>(null);

  // Target Form
  const [newTargetInput, setNewTargetInput] = useState<number>(500000);

  // Rep Edit Form
  const [repForm, setRepForm] = useState({
    name: '',
    target: 120000,
    actual: 89000,
    dealsWon: 3
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const overrideKey = `arsp_dept_perf_overrides_${tenantId}_${deptName}`;

  const loadPerformance = async () => {
    setIsLoading(true);
    try {
      let savedOverrides: { target?: number; reps?: Record<string, { target: number; actual: number; dealsWon: number; achievementPct: number }> } = {};
      try {
        const raw = localStorage.getItem(overrideKey);
        if (raw) savedOverrides = JSON.parse(raw);
      } catch {}

      const res = await departmentApi.getPerformance(deptName, tenantId);
      if (res && res.employeePerformance && res.employeePerformance.length > 0) {
        setEmployees(res.employeePerformance.map((e: any) => {
          const id = e.id || e.name;
          const ov = savedOverrides.reps?.[id];
          const target = ov ? ov.target : (e.target || 120000);
          const actual = ov ? ov.actual : (e.actual || 89000);
          const dealsWon = ov ? ov.dealsWon : (e.dealsWon || 2);
          const pct = ov ? ov.achievementPct : (target > 0 ? Math.round((actual / target) * 100) : 74);
          return {
            id,
            name: e.name,
            role: e.role || 'Sales Representative',
            target,
            actual,
            dealsWon,
            achievementPct: pct,
          };
        }));
        if (savedOverrides.target !== undefined) {
          setDepartmentTarget(savedOverrides.target);
        } else if (res.summary?.target) {
          setDepartmentTarget(res.summary.target);
        }
      } else if (savedOverrides.target !== undefined) {
        setDepartmentTarget(savedOverrides.target);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useCrmSync(loadPerformance);

  useEffect(() => {
    loadPerformance();
  }, [deptName, tenantId]);

  const totalClosedActual = employees.reduce((sum, e) => sum + Number(e.actual || 0), 0);
  const overallAttainmentPct = departmentTarget > 0 ? ((totalClosedActual / departmentTarget) * 100).toFixed(1) : '71.2';
  const pacingStatus = Number(overallAttainmentPct) >= 85 ? 'ON_TRACK' : 'AT_RISK';

  const handleSaveTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(newTargetInput);
    setDepartmentTarget(val);
    try {
      const raw = localStorage.getItem(overrideKey);
      const cur = raw ? JSON.parse(raw) : {};
      localStorage.setItem(overrideKey, JSON.stringify({ ...cur, target: val }));
    } catch {}
    showToast(`Quarterly Department Target updated to $${val.toLocaleString()}!`);
    setIsTargetModalOpen(false);
  };

  const handleOpenEditRep = (rep: RepPerformance) => {
    setEditingRep(rep);
    setRepForm({
      name: rep.name,
      target: rep.target,
      actual: rep.actual,
      dealsWon: rep.dealsWon
    });
  };

  const handleSaveRep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRep) return;

    const updatedTarget = Number(repForm.target);
    const updatedActual = Number(repForm.actual);
    const updatedDeals = Number(repForm.dealsWon);
    const pct = updatedTarget > 0 ? Math.round((updatedActual / updatedTarget) * 100) : 100;

    setEmployees(prev => prev.map(e => e.id === editingRep.id ? {
      ...e,
      target: updatedTarget,
      actual: updatedActual,
      dealsWon: updatedDeals,
      achievementPct: pct
    } : e));

    try {
      const raw = localStorage.getItem(overrideKey);
      const cur = raw ? JSON.parse(raw) : {};
      const reps = cur.reps || {};
      reps[editingRep.id] = { target: updatedTarget, actual: updatedActual, dealsWon: updatedDeals, achievementPct: pct };
      localStorage.setItem(overrideKey, JSON.stringify({ ...cur, reps }));
    } catch {}

    showToast(`Quota performance updated for ${editingRep.name}!`);
    setEditingRep(null);
  };

  const handleExportExcel = () => {
    const headers = ['Representative', 'Role', 'Target Quota ($)', 'Closed Actual ($)', 'Attainment (%)', 'Deals Won'];
    const rows = employees.map(e => [
      e.name,
      e.role,
      e.target,
      e.actual,
      `${e.achievementPct}%`,
      e.dealsWon
    ]);
    exportToExcel('Department_Performance_Quota_Attainment', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Representative', 'Role', 'Target Quota', 'Closed Actual', 'Attainment', 'Deals Won'];
    const rows = employees.map(e => [
      e.name,
      e.role,
      `$${e.target.toLocaleString()}`,
      `$${e.actual.toLocaleString()}`,
      `${e.achievementPct}%`,
      e.dealsWon
    ]);
    exportToPdf('Department Quota Attainment & Performance Ledger', 'Authoritative list of individual rep quotas, actual closed revenue, and quarterly targets', headers, rows, 'Department_Performance_Quota_Attainment');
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
            <Badge variant="gold" size="sm">Quota Attainment &amp; Objectives</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Department: {deptName}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-emerald-400" />
            Performance &amp; Targets Management
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Monitor quarterly revenue targets, team member quota pacing, deal conversion ratios, and delivery velocity.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <ExportButtons
            onDark
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={employees.length === 0}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={loadPerformance}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh Metrics
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setNewTargetInput(departmentTarget);
              setIsTargetModalOpen(true);
            }}
            icon={<SlidersHorizontal className="w-4 h-4" />}
          >
            Adjust Target
          </Button>
        </div>
      </div>

      {/* Top Summary Card */}
      <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Quarterly Department Target</span>
            <h2 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white font-mono">
              ${totalClosedActual.toLocaleString()}{' '}
              <span className="text-sm font-normal text-slate-400">/ ${departmentTarget.toLocaleString()}</span>
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={pacingStatus === 'ON_TRACK' ? 'success' : 'warning'} size="sm">
              {pacingStatus === 'ON_TRACK' ? 'On Track' : 'At Risk'}
            </Badge>
            <span className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
              {overallAttainmentPct}%
            </span>
          </div>
        </div>

        <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
          <div
            className="bg-gradient-to-r from-blue-600 to-emerald-500 h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, Number(overallAttainmentPct))}%` }}
          />
        </div>
      </div>

      {/* Individual Employee Performance Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Award className="w-4 h-4 text-brand-gold" />
            Individual Rep Quota Attainment ({employees.length})
          </h3>
          <span className="text-xs text-slate-400 font-mono">Department Roster</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[640px]">
          <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
            <tr>
              <th className="py-3 px-4">Representative</th>
              <th className="py-3 px-4">Target</th>
              <th className="py-3 px-4">Closed Actual</th>
              <th className="py-3 px-4">Attainment %</th>
              <th className="py-3 px-4 text-right">Deals Won</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {employees?.map((e) => (
              <tr key={e.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                  <div>{e.name}</div>
                  <div className="text-[11px] text-slate-400 font-normal">{e.role}</div>
                </td>
                <td className="py-3 px-4 font-mono text-slate-500">
                  ${e.target?.toLocaleString() || 0}
                </td>
                <td className="py-3 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  ${e.actual?.toLocaleString() || 0}
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <span className="font-bold font-mono text-slate-700 dark:text-slate-300">
                      {e.achievementPct || 0}%
                    </span>
                    <div className="w-16 bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full"
                        style={{ width: `${Math.min(100, e.achievementPct || 0)}%` }}
                      />
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white font-mono">
                  {e.dealsWon || 0}
                </td>
                <td className="py-3 px-4 text-right flex items-center justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      showToast(`Generating performance review for ${e.name}...`);
                    }}
                    icon={<Sparkles className="w-3.5 h-3.5" />}
                    className="text-xs"
                  >
                    Generate Review
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenEditRep(e)}
                    icon={<Edit className="w-3.5 h-3.5" />}
                    className="text-xs"
                  >
                    Edit
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      {/* Target Recalibration Modal */}
      {isTargetModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue dark:text-cyan-400">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                    Recalibrate Department Target
                  </h3>
                  <p className="text-xs text-slate-400">Set quarterly revenue target for {deptName}.</p>
                </div>
              </div>
              <button
                onClick={() => setIsTargetModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTarget} className="p-6 space-y-4 text-left">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Quarterly Target ($) *
                </label>
                <input
                  type="number"
                  required
                  min="1000"
                  value={newTargetInput}
                  onChange={e => setNewTargetInput(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white font-mono focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsTargetModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  icon={<Check className="w-4 h-4" />}
                >
                  Save Target
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Rep Quota Modal */}
      {editingRep && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue dark:text-cyan-400">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                    Update Rep Quota Performance
                  </h3>
                  <p className="text-xs text-slate-400">{editingRep.name}</p>
                </div>
              </div>
              <button
                onClick={() => setEditingRep(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRep} className="p-6 space-y-4 text-left">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Representative Target ($)
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={repForm.target}
                  onChange={e => setRepForm({ ...repForm, target: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white font-mono focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Closed Actual ($)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={repForm.actual}
                    onChange={e => setRepForm({ ...repForm, actual: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white font-mono focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Deals Won
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={repForm.dealsWon}
                    onChange={e => setRepForm({ ...repForm, dealsWon: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white font-mono focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingRep(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  icon={<Check className="w-4 h-4" />}
                >
                  Update Quota
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
