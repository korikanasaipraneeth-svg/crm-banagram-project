import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { regionalApi, RegionalTargetItem } from '../../services/regionalApi';
import {
  Target,
  Plus,
  RefreshCw,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  Building2,
  Users,
  Edit2,
  Check
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const RegionalTargetsPlanningPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const regionName = currentUser?.regionName || (currentUser as any)?.region || 'North America';

  const [targets, setTargets] = useState<RegionalTargetItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [editingTarget, setEditingTarget] = useState<RegionalTargetItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string>('');

  const [newTarget, setNewTarget] = useState({ entityName: '', tier: 'BRANCH', period: 'Q3', targetAmount: '150000', achievedAmount: '0' });

  const loadTargets = async () => {
    setIsLoading(true);
    try {
      const res = await regionalApi.getTargets(regionName, tenantId);
      const raw = Array.isArray(res) ? res : (Array.isArray((res as any)?.data) ? (res as any).data : []);
      const mapped: RegionalTargetItem[] = raw.map((t: any) => ({
        id: t.id || `tgt-${Date.now()}`,
        organizationId: t.organizationId || tenantId,
        region: t.region || regionName,
        tier: t.tier || 'BRANCH',
        entityId: t.entityId || '',
        entityName: t.entityName || 'Regional Entity',
        period: t.period || 'Q3',
        targetAmount: Number(t.targetAmount || 0),
        achievedAmount: Number(t.achievedAmount || 0),
        currency: t.currency || 'USD',
        status: t.status || 'ON_TRACK',
        updatedAt: t.updatedAt || new Date().toISOString(),
      }));
      setTargets(mapped);
    } catch (err: any) {
      console.error('Failed to load targets', err);
      appToast.error(err.message || 'Failed to load targets');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTargets();
  }, [regionName, tenantId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const handleCreateTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await regionalApi.createTarget(
        {
          entityName: newTarget.entityName,
          tier: newTarget.tier as any,
          period: newTarget.period as any,
          targetAmount: Number(newTarget.targetAmount),
          achievedAmount: Number(newTarget.achievedAmount),
        },
        regionName,
        tenantId
      );
      setShowAddModal(false);
      setNewTarget({ entityName: '', tier: 'BRANCH', period: 'Q3', targetAmount: '150000', achievedAmount: '0' });
      showToast(`New target for ${newTarget.entityName} set successfully!`);
      loadTargets();
    } catch (err: any) {
      appToast.error(err.message || 'Failed to create target');
    }
  };

  const handleUpdateTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTarget) return;
    try {
      const targetVal = Number(editingTarget.targetAmount || 0);
      const achievedVal = Number(editingTarget.achievedAmount || 0);
      const pct = targetVal > 0 ? (achievedVal / targetVal) * 100 : 0;
      let newStatus = editingTarget.status || 'ON_TRACK';
      if (pct >= 100) newStatus = 'EXCEEDED';
      else if (pct >= 85) newStatus = 'ON_TRACK';
      else newStatus = 'BEHIND';

      const payload = {
        targetAmount: targetVal,
        achievedAmount: achievedVal,
        status: newStatus as any
      };

      await regionalApi.updateTarget(editingTarget.id, payload, regionName, tenantId);

      setTargets(prev => prev.map(t => t.id === editingTarget.id ? { ...editingTarget, status: newStatus as any } : t));
      showToast(`Updated progress for ${editingTarget.entityName} and saved successfully!`);
      setEditingTarget(null);
      loadTargets(); // ensure full sync
    } catch (err: any) {
      appToast.error(err.message || 'Failed to update target');
    }
  };

  const handleExportExcel = () => {
    const list = Array.isArray(targets) ? targets : [];
    const headers = ['Tier', 'Targeted Entity', 'Fiscal Period', 'Target Amount ($)', 'Achieved Amount ($)', 'Attainment (%)', 'Status'];
    const rows = list.map(t => [
      t.tier || 'BRANCH',
      t.entityName || 'Regional Entity',
      t.period || 'Q3',
      Number(t.targetAmount || 0),
      Number(t.achievedAmount || 0),
      Number(t.targetAmount || 0) > 0 ? Math.round((Number(t.achievedAmount || 0) / Number(t.targetAmount || 0)) * 100) : 0,
      t.status || 'ON_TRACK'
    ]);
    exportToExcel(`Regional_Targets_${regionName.replace(/\s+/g, '_')}`, headers, rows);
    showToast('Exported targets to Excel');
  };

  const handleExportPdf = () => {
    const list = Array.isArray(targets) ? targets : [];
    const headers = ['Tier', 'Entity Name', 'Period', 'Target ($)', 'Achieved ($)', 'Attainment', 'Status'];
    const rows = list.map(t => [
      t.tier || 'BRANCH',
      t.entityName || 'Regional Entity',
      t.period || 'Q3',
      `$${Number(t.targetAmount || 0).toLocaleString()}`,
      `$${Number(t.achievedAmount || 0).toLocaleString()}`,
      `${Number(t.targetAmount || 0) > 0 ? Math.round((Number(t.achievedAmount || 0) / Number(t.targetAmount || 0)) * 100) : 0}%`,
      t.status || 'ON_TRACK'
    ]);
    exportToPdf(`Regional Targets & Quota Planning`, `Region: ${regionName}`, headers, rows, `Regional_Targets_${regionName.replace(/\s+/g, '_')}`);
    showToast('Exported targets to PDF');
  };

  const safeTargetsList = Array.isArray(targets) ? targets : [];
  const totalTarget = safeTargetsList.reduce((sum, t) => sum + Number(t.targetAmount || 0), 0);
  const totalAchieved = safeTargetsList.reduce((sum, t) => sum + Number(t.achievedAmount || 0), 0);
  const overallPct = totalTarget > 0 ? Math.round((totalAchieved / totalTarget) * 100) : 0;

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
            <Badge variant="gold" size="sm">Regional Cascading Planning</Badge>
            <span className="text-xs text-slate-400 font-mono">&bull; Region: {regionName}</span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            Regional Targets & Planning
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Establish and track quota cascading from Region $\to$ Branch $\to$ Team $\to$ Representative.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="outline"
            size="sm"
            onClick={loadTargets}
            disabled={isLoading}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Button
            variant="premium"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setShowAddModal(true)}
          >
            Set New Target
          </Button>
        </div>
      </div>

      {/* Target Progress Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0C2442] to-[#124B88] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <span className="text-[11px] uppercase tracking-wider text-cyan-300 font-bold">Overall Milestone Benchmark</span>
          <h2 className="text-3xl font-extrabold font-heading text-white">
            ${totalAchieved.toLocaleString()} <span className="text-sm font-normal text-slate-300">/ ${totalTarget.toLocaleString()} Q3 Target</span>
          </h2>
          <div className="w-full h-3 rounded-full bg-white/20 overflow-hidden mt-2">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-gold to-emerald-400 transition-all duration-500"
              style={{ width: `${Math.min(overallPct, 100)}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-6 bg-white/10 p-4 rounded-2xl border border-white/15">
          <div className="text-center">
            <span className="text-[10px] uppercase text-slate-300 block">Attainment</span>
            <span className="text-2xl font-extrabold text-brand-gold">{overallPct}%</span>
          </div>
          <div className="w-px h-10 bg-white/20" />
          <div className="text-center">
            <span className="text-[10px] uppercase text-slate-300 block">Active Targets</span>
            <span className="text-2xl font-extrabold text-white">{targets.length}</span>
          </div>
        </div>
      </div>

      {/* Targets Table */}
      <div className="p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm">
        <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white mb-1">
          Active Cascading Target Quotas
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Hierarchical goals across regional operational entities
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="pb-3 font-semibold">Tier</th>
                <th className="pb-3 font-semibold">Targeted Entity</th>
                <th className="pb-3 font-semibold">Period</th>
                <th className="pb-3 font-semibold">Target Amount</th>
                <th className="pb-3 font-semibold">Achieved</th>
                <th className="pb-3 font-semibold">Progress</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {safeTargetsList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-slate-400">
                    No regional targets currently configured. Click "Set New Target" to create a benchmark.
                  </td>
                </tr>
              ) : (
                safeTargetsList.map((t) => {
                  const targetNum = Number(t.targetAmount || 0);
                  const achievedNum = Number(t.achievedAmount || 0);
                  const pct = targetNum > 0 ? Math.round((achievedNum / targetNum) * 100) : 0;
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5">
                        <Badge variant={t.tier === 'REGION' ? 'gold' : (t.tier === 'BRANCH' ? 'blue' : 'purple')} size="sm">
                          {t.tier || 'BRANCH'}
                        </Badge>
                      </td>
                      <td className="py-3.5 font-bold text-slate-900 dark:text-white">
                        {t.entityName || 'Regional Entity'}
                      </td>
                      <td className="py-3.5 text-slate-600 dark:text-slate-300 font-mono">{t.period || 'Q3'}</td>
                      <td className="py-3.5 font-bold text-slate-900 dark:text-white">
                        ${targetNum.toLocaleString()}
                      </td>
                      <td className="py-3.5 font-bold text-emerald-600 dark:text-emerald-400">
                        ${achievedNum.toLocaleString()}
                      </td>
                      <td className="py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs">{pct}%</span>
                          <div className="w-20 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${pct >= 90 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                              style={{ width: `${Math.min(pct, 100)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5">
                        <Badge variant={(t.status === 'EXCEEDED' || t.status === 'ON_TRACK') ? 'emerald' : 'amber'} size="sm">
                          {String(t.status || 'ON_TRACK').replace(/_/g, ' ')}
                        </Badge>
                      </td>
                    <td className="py-3.5 text-right">
                      <button
                        onClick={() => setEditingTarget(t)}
                        className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-[11px] inline-flex items-center gap-1 transition-colors"
                      >
                        <Edit2 className="w-3 h-3 text-brand-blue" /> Update Progress
                      </button>
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Set Target Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 shadow-2xl text-left space-y-4">
            <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
              Set Regional Target Benchmark
            </h3>

            <form onSubmit={handleCreateTarget} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Entity Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. San Francisco Tech Branch"
                  value={newTarget.entityName}
                  onChange={(e) => setNewTarget({ ...newTarget, entityName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Tier Level</label>
                  <select
                    value={newTarget.tier}
                    onChange={(e) => setNewTarget({ ...newTarget, tier: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="BRANCH">Branch</option>
                    <option value="TEAM">Team</option>
                    <option value="DEPARTMENT">Department</option>
                    <option value="REGION">Region</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Fiscal Period</label>
                  <select
                    value={newTarget.period}
                    onChange={(e) => setNewTarget({ ...newTarget, period: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Q1">Q1</option>
                    <option value="Q2">Q2</option>
                    <option value="Q3">Q3</option>
                    <option value="Q4">Q4</option>
                    <option value="ANNUAL">Annual</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Target Amount ($)</label>
                <input
                  type="number"
                  required
                  value={newTarget.targetAmount}
                  onChange={(e) => setNewTarget({ ...newTarget, targetAmount: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="premium" size="sm">
                  Save Target
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Target Progress Modal */}
      {editingTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 shadow-2xl text-left space-y-4">
            <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
              Update Quota Progress: {editingTarget.entityName}
            </h3>
            <p className="text-xs text-slate-500">
              Adjust total target quota or current revenue achieved for period {editingTarget.period}.
            </p>

            <form onSubmit={handleUpdateTarget} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Target Quota ($)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={editingTarget.targetAmount}
                  onChange={(e) => {
                    const newTarget = Math.max(1, Number(e.target.value));
                    setEditingTarget({ ...editingTarget, targetAmount: newTarget });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Achieved Revenue ($)</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={editingTarget.achievedAmount}
                  onChange={(e) => {
                    const newAchieved = Math.max(0, Number(e.target.value));
                    setEditingTarget({ ...editingTarget, achievedAmount: newAchieved });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-blue-50/50 dark:bg-cyan-950/20 border border-brand-blue/20 dark:border-cyan-500/20 space-y-2">
                <label className="font-bold text-brand-blue dark:text-cyan-400 block text-[11px] uppercase tracking-wider">
                  Attainment Percentage (%) — Real-Time Calculated &amp; Editable
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="1000"
                    value={editingTarget.targetAmount > 0 ? Math.round((editingTarget.achievedAmount / editingTarget.targetAmount) * 100) : 0}
                    onChange={(e) => {
                      const newPct = Math.max(0, Number(e.target.value));
                      const calcAchieved = Math.round((editingTarget.targetAmount * newPct) / 100);
                      setEditingTarget({ ...editingTarget, achievedAmount: calcAchieved });
                    }}
                    className="w-full px-3 py-2 pr-8 rounded-xl border border-brand-blue/30 dark:border-cyan-500/40 bg-white dark:bg-slate-900 text-brand-blue dark:text-cyan-300 font-bold font-mono text-sm focus:ring-2 focus:ring-brand-blue"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 font-bold text-brand-blue dark:text-cyan-400 text-xs">%</span>
                </div>
                <span className="text-[10px] text-slate-400 block font-normal leading-normal">
                  Dynamic calculation active: Typing revenue or target updates % instantly. Typing % automatically adjusts achieved revenue.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditingTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="premium" size="sm">
                  Save Progress
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
