import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { regionalApi } from '../../services/regionalApi';
import {
  Users,
  RefreshCw,
  ArrowRightLeft,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Activity,
  CheckSquare
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const RegionalWorkforcePage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const regionName = currentUser?.regionName || (currentUser as any)?.region || 'North America';

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [rebalanceModal, setRebalanceModal] = useState<boolean>(false);
  const [rebalanceForm, setRebalanceForm] = useState({ fromTeamId: 'team-alpha', toTeamId: 'team-midwest', itemCount: 2, itemType: 'ENTERPRISE_LEADS' });
  const [successMsg, setSuccessMsg] = useState<string>('');

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await regionalApi.getWorkforce(regionName, tenantId);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [regionName, tenantId]);

  const handleRebalance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await regionalApi.reassignWorkforce(
        {
          fromTeamId: rebalanceForm.fromTeamId,
          toTeamId: rebalanceForm.toTeamId,
          itemCount: Number(rebalanceForm.itemCount),
          itemType: rebalanceForm.itemType,
        },
        regionName,
        tenantId
      );
      setSuccessMsg(`Successfully rebalanced ${rebalanceForm.itemCount} items!`);
      setRebalanceModal(false);
      loadData();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      appToast.error(err.message || 'Failed to rebalance workload');
    }
  };

  const handleExportExcel = () => {
    const headers = ['Team Name', 'Reps Assigned', 'Active Leads', 'Active Deals', 'Capacity Load Score (%)', 'Overloaded'];
    const rows = capacity.map((c: any) => [
      c.teamName,
      c.repsCount,
      c.activeLeads,
      c.activeDeals,
      c.capacityLoadScore,
      c.isOverloaded ? 'YES' : 'NO'
    ]);
    exportToExcel(`Regional_Workforce_Capacity_${regionName.replace(/\s+/g, '_')}`, headers, rows);
    setSuccessMsg('Exported capacity load matrix to Excel');
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const handleExportPdf = () => {
    const headers = ['Team Name', 'Reps Assigned', 'Active Leads', 'Active Deals', 'Capacity Load Score', 'Status'];
    const rows = capacity.map((c: any) => [
      c.teamName,
      `${c.repsCount} reps`,
      c.activeLeads,
      c.activeDeals,
      `${c.capacityLoadScore}%`,
      c.isOverloaded ? 'Over Capacity' : 'Balanced'
    ]);
    exportToPdf(`Regional Workforce & Capacity Load`, `Region: ${regionName}`, headers, rows, `Regional_Workforce_Capacity_${regionName.replace(/\s+/g, '_')}`);
    setSuccessMsg('Exported capacity load matrix to PDF');
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const capacity = data?.teamsCapacity || [];
  const availability = data?.availabilitySummary || { presentToday: 0, onLeave: 0, remoteActive: 0 };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="blue" size="sm">Regional Capacity Governance</Badge>
            <span className="text-xs text-slate-400 font-mono">&bull; Region: {regionName}</span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            Resource & Workforce Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Audit team capacity, identify overloaded squads, and initiate inter-branch workload rebalancing.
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
          <Button
            variant="premium"
            size="sm"
            icon={<ArrowRightLeft className="w-4 h-4" />}
            onClick={() => setRebalanceModal(true)}
          >
            Rebalance Workload
          </Button>
        </div>
      </div>

      {/* Success alert */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center gap-2.5 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Workforce Roster Summary Banner */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-xs">
          <span className="text-xs text-slate-400 block font-medium">Total Regional Workforce</span>
          <span className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1 block">
            {data?.totalWorkforce || 16}
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block">Reps, Leads & Branch Managers</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-xs">
          <span className="text-xs text-slate-400 block font-medium">On-Duty Today</span>
          <span className="text-2xl font-extrabold font-heading text-emerald-600 dark:text-emerald-400 mt-1 block">
            {availability.presentToday}
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block">Active office & field roster</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-xs">
          <span className="text-xs text-slate-400 block font-medium">Remote & Territory Active</span>
          <span className="text-2xl font-extrabold font-heading text-brand-blue dark:text-cyan-400 mt-1 block">
            {availability.remoteActive}
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block">Connected through VPN</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-xs">
          <span className="text-xs text-slate-400 block font-medium">On Scheduled Leave</span>
          <span className="text-2xl font-extrabold font-heading text-amber-500 mt-1 block">
            {availability.onLeave}
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block">Approved regional PTO</span>
        </div>
      </div>

      {/* Team Capacity Load Analysis */}
      <div className="p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm space-y-4">
        <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white">
          Team Capacity & Workload Balance Matrix
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Supervised squads, active assignments, and automatic overload flags
        </p>

        <div className="space-y-4">
          {capacity.map((c: any) => (
            <div key={c.teamId} className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{c.teamName}</h3>
                  <span className="text-xs text-slate-400">{c.repsCount} Representatives Assigned</span>
                </div>
                <Badge variant={c.isOverloaded ? 'amber' : 'emerald'} size="sm">
                  {c.isOverloaded ? 'Over Capacity Load' : 'Balanced Capacity'}
                </Badge>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-y border-slate-200/60 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block">Active Leads</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{c.activeLeads}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Active Deals</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{c.activeDeals}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Capacity Load Index</span>
                  <span className="font-bold text-brand-blue">{c.capacityLoadScore}%</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Recommended Action</span>
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    {c.isOverloaded ? 'Offload 2-3 leads' : 'Ready for assignments'}
                  </span>
                </div>
              </div>

              <div className="w-full h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden mt-3">
                <div
                  className={`h-full rounded-full ${c.capacityLoadScore > 85 ? 'bg-amber-500' : 'bg-brand-blue'}`}
                  style={{ width: `${Math.min(c.capacityLoadScore, 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Rebalance Modal */}
      {rebalanceModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 shadow-2xl text-left space-y-4">
            <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
              Inter-Team Workload Rebalance
            </h3>
            <p className="text-xs text-slate-500">
              Reassign territory leads or tasks from a high-capacity squad to accelerate pacing.
            </p>

            <form onSubmit={handleRebalance} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Transfer From (Source Team)</label>
                <select
                  value={rebalanceForm.fromTeamId}
                  onChange={(e) => setRebalanceForm({ ...rebalanceForm, fromTeamId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="team-alpha">{currentUser?.teamName || 'Headquarters Commercial Squad'}</option>
                  <option value="team-west">West Coast Strategic (San Francisco)</option>
                  <option value="team-midwest">Midwest Enterprise Squad (Chicago)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Transfer To (Destination Team)</label>
                <select
                  value={rebalanceForm.toTeamId}
                  onChange={(e) => setRebalanceForm({ ...rebalanceForm, toTeamId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="team-midwest">Midwest Enterprise Squad (Chicago) - [Needs Pacing]</option>
                  <option value="team-alpha">{currentUser?.teamName || 'Headquarters Commercial Squad'}</option>
                  <option value="team-west">West Coast Strategic (San Francisco)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Number of Items</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  required
                  value={rebalanceForm.itemCount}
                  onChange={(e) => setRebalanceForm({ ...rebalanceForm, itemCount: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setRebalanceModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="premium" size="sm">
                  Confirm Rebalance
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
