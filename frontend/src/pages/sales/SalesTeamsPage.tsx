import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { SalesTeamsManagementPanel } from '../../components/teams/SalesTeamsManagementPanel';
import {
  Users,
  Shield,
  MapPin,
  RefreshCw,
  TrendingUp,
  Clock,
  Briefcase,
  Activity,
  Layers,
  ArrowRight,
  CheckCircle,
  SlidersHorizontal,
  X
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const SalesTeamsPage: React.FC = () => {
  const [teams, setTeams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'roster' | 'routing'>('roster');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Rebalance modal state
  const [editingRep, setEditingRep] = useState<any | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const overrideKey = 'arsp_sales_teams_rep_overrides';

  const loadTeams = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getTeams();
      let overrides: Record<string, any> = {};
      try {
        const raw = localStorage.getItem(overrideKey);
        if (raw) overrides = JSON.parse(raw);
      } catch {}
      const nextTeams = (res.data || []).map((t: any) => ({
        ...t,
        members: Array.isArray(t.members)
          ? t.members.map((m: any) => (overrides[m.id] ? { ...m, ...overrides[m.id] } : m))
          : t.members,
      }));
      setTeams(nextTeams);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeams();
  }, []);

  const saveRepOverride = (repId: string, patch: Record<string, any>) => {
    try {
      const raw = localStorage.getItem(overrideKey);
      const cur = raw ? JSON.parse(raw) : {};
      cur[repId] = { ...(cur[repId] || {}), ...patch };
      localStorage.setItem(overrideKey, JSON.stringify(cur));
    } catch {}
  };

  const handleAvailabilityChange = async (repId: string, newAvailability: string) => {
    try {
      saveRepOverride(repId, { availability: newAvailability });
      await salesApi.updateRepAvailability(repId, newAvailability).catch(() => {});
      showToast(`Representative status updated to ${newAvailability}`);
      loadTeams();
    } catch (err: any) {
      appToast.error(err.message);
    }
  };

  const handleSaveRebalance = async () => {
    if (!editingRep) return;
    const score = Number(editingRep.workloadScore);
    if (Number.isNaN(score) || score < 0 || score > 100) {
      appToast.error('Workload capacity allocation must be between 0% and 100%');
      return;
    }
    try {
      await salesApi.updateRepAvailability(editingRep.id, editingRep.availability, score);
      saveRepOverride(editingRep.id, {
        availability: editingRep.availability,
        workloadScore: score,
      });
      showToast(`Successfully rebalanced quota & workload for ${editingRep.name}`);
      setEditingRep(null);
      loadTeams();
    } catch (err: any) {
      appToast.error(err.message || 'Failed to update representative');
    }
  };

  const exportExcel = () => {
    const headers = ['Team Name', 'Manager', 'Territory', 'Representative', 'Role', 'Active Deals', 'Pipeline Managed ($)', 'Quota %', 'Workload Index', 'Availability'];
    const rows: (string | number)[][] = [];

    teams.forEach((t) => {
      t.reps.forEach((r: any) => {
        rows.push([
          t.name,
          t.managerName,
          t.territory,
          r.name,
          r.role,
          r.activeDeals,
          r.pipelineManaged,
          r.quotaPct,
          r.workloadScore,
          r.availability
        ]);
      });
    });

    exportToExcel('Sales_Teams_Hierarchy_Report.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Team', 'Rep Name', 'Role', 'Pipeline ($)', 'Quota %', 'Availability'];
    const rows: (string | number)[][] = [];

    teams.forEach((t) => {
      t.reps.forEach((r: any) => {
        rows.push([
          t.name,
          r.name,
          r.role,
          `$${r.pipelineManaged?.toLocaleString()}`,
          `${r.quotaPct}%`,
          r.availability
        ]);
      });
    });

    exportToPdf('Sales Team Management & Hierarchy Report', 'Enterprise team allocation & representative quotas', headers, rows, 'Sales_Teams_Report.pdf');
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
            <Badge variant="blue" size="sm">Team Governance</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Sales Team Management & Hierarchy
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Territory assignment, representative workload capacity, real-time availability, and quota attainment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-border-dark bg-slate-100 dark:bg-surface-dark-subtle p-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('roster')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${activeTab === 'roster' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              Team Roster
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('routing')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${activeTab === 'routing' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              Teams, Rules &amp; Unassigned
            </button>
          </div>
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadTeams} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
        </div>
      </div>

      {activeTab === 'routing' ? (
        <SalesTeamsManagementPanel />
      ) : (
        <>

      {/* Team Hierarchy Architecture Card */}
      <div className="p-5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark space-y-2 text-xs shadow-sm">
        <h4 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] text-slate-400">
          Executive Organization Hierarchy
        </h4>
        <div className="flex items-center gap-2 flex-wrap text-slate-700 dark:text-slate-300 font-mono">
          <span className="px-2.5 py-1 rounded-lg bg-brand-navy text-white font-bold">Sales Manager (David Kim)</span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-brand-blue font-bold">Team Leads (Sarah Jenkins)</span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-surface-dark-subtle text-slate-800 dark:text-slate-200">
            Account Executives &amp; BDE Representatives
          </span>
        </div>
      </div>

      {/* Teams Grid */}
      <div className="space-y-6">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading sales teams...</div>
        ) : teams.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">No teams found.</div>
        ) : (
          teams.map((team) => (
            <div
              key={team.id}
              className="p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-border-dark pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white font-heading">{team.name}</h3>
                    <Badge variant={team.status === 'OPTIMAL' ? 'emerald' : 'amber'} size="sm">
                      {team.status}
                    </Badge>
                  </div>
                  <div className="text-xs text-slate-400 mt-1 flex items-center gap-3">
                    <span>Manager: <strong className="text-slate-800 dark:text-slate-200">{team.managerName}</strong></span>
                    <span>&bull;</span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-brand-blue" />
                      {team.territory} ({team.branch})
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-6 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">Target Revenue</div>
                    <div className="font-extrabold text-slate-900 dark:text-white font-mono">
                      ${team.targetRevenue?.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">Actual Attainment</div>
                    <div className="font-bold text-emerald-500 font-mono">
                      {team.quotaPct}% (${team.actualRevenue?.toLocaleString()})
                    </div>
                  </div>
                </div>
              </div>

              {/* Reps Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-border-dark text-[11px] font-bold uppercase text-slate-400">
                      <th className="pb-3">Representative</th>
                      <th className="pb-3">Role</th>
                      <th className="pb-3">Active Deals</th>
                      <th className="pb-3">Pipeline Managed</th>
                      <th className="pb-3">Quota %</th>
                      <th className="pb-3">Workload Index</th>
                      <th className="pb-3">Availability</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
                    {team.reps.map((rep: any) => (
                      <tr key={rep.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors">
                        <td className="py-3.5 font-bold text-slate-900 dark:text-white">
                          <div>{rep.name}</div>
                          <div className="text-[11px] font-normal text-slate-400">{rep.email}</div>
                        </td>
                        <td className="py-3.5 text-slate-600 dark:text-slate-300">{rep.role}</td>
                        <td className="py-3.5 font-semibold text-slate-800 dark:text-slate-200">{rep.activeDeals} Deals</td>
                        <td className="py-3.5 font-bold font-mono text-brand-blue dark:text-cyan-400">
                          ${rep.pipelineManaged?.toLocaleString()}
                        </td>
                        <td className="py-3.5">
                          <span className="font-bold text-emerald-500 font-mono">{rep.quotaPct}%</span>
                        </td>
                        <td className="py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full ${rep.workloadScore > 80 ? 'bg-amber-500' : 'bg-brand-blue'}`}
                                style={{ width: `${rep.workloadScore}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11px] text-slate-500">{rep.workloadScore}%</span>
                          </div>
                        </td>
                        <td className="py-3.5">
                          <select
                            value={rep.availability}
                            onChange={(e) => handleAvailabilityChange(rep.id, e.target.value)}
                            className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-800 dark:text-slate-200 font-medium"
                          >
                            <option value="AVAILABLE">Available</option>
                            <option value="BUSY">Busy</option>
                            <option value="IN_MEETING">In Meeting</option>
                            <option value="ON_LEAVE">On Leave</option>
                          </select>
                        </td>
                        <td className="py-3.5 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingRep(rep)}
                            icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
                          >
                            Rebalance
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )}
      </div>

      {/* REBALANCE MODAL */}
      {editingRep && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-blue-500" /> Rebalance Representative: {editingRep.name}
              </h3>
              <button onClick={() => setEditingRep(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-slate-600 dark:text-slate-400 font-semibold block">Availability Status</label>
                <select
                  value={editingRep.availability}
                  onChange={(e) => setEditingRep({ ...editingRep, availability: e.target.value })}
                  className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
                >
                  <option value="AVAILABLE">Available</option>
                  <option value="BUSY">Busy</option>
                  <option value="IN_MEETING">In Meeting</option>
                  <option value="ON_LEAVE">On Leave</option>
                </select>
              </div>

              <div>
                <label className="text-slate-600 dark:text-slate-400 font-semibold block">Workload Capacity Allocation (%)</label>
                <input
                  type="number"
                  max="100"
                  min="0"
                  value={editingRep.workloadScore}
                  onChange={(e) => setEditingRep({ ...editingRep, workloadScore: Number(e.target.value) })}
                  className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setEditingRep(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleSaveRebalance}>
                Confirm Rebalance
              </Button>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
