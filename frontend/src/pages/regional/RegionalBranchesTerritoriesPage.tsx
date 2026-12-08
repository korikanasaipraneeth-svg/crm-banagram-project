import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { regionalApi, RegionalBranchItem } from '../../services/regionalApi';
import {
  Building2,
  MapPin,
  Users,
  DollarSign,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Edit2,
  Sliders,
  Check,
  X,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToCsv, exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';

export const RegionalBranchesTerritoriesPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const regionName = currentUser?.regionName || (currentUser as any)?.region || 'North America';

  const [branches, setBranches] = useState<RegionalBranchItem[]>([]);
  const [territories, setTerritories] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  const [newBranch, setNewBranch] = useState({
    name: '',
    code: '',
    location: '',
    managerName: '',
    managerEmail: '',
    targetRevenue: '250000',
    employeeCount: '6'
  });
  const [editingBranch, setEditingBranch] = useState<RegionalBranchItem | null>(null);

  // Two-Step Verification Confirmation Hook
  const { confirm, ConfirmDialogComponent } = useConfirmDialog();

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [bRes, tRes] = await Promise.all([
        regionalApi.getBranches(regionName, tenantId),
        regionalApi.getTerritories(regionName, tenantId),
      ]);
      setBranches(bRes.data || []);
      setTerritories(tRes.data || []);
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

  // Two-Step Verification for Adding Regional Branch
  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranch.name.trim() || !newBranch.code.trim()) return;

    const confirmed = await confirm({
      title: 'Confirm Regional Branch Provisioning',
      description: `Are you sure you want to proceed with establishing the new regional branch "${newBranch.name}" (${newBranch.code}) in ${regionName}?`,
      confirmLabel: 'Proceed & Provision Branch',
      cancelLabel: 'Cancel',
      variant: 'info',
      consequence: 'System will allocate regional infrastructure, register territory coordinates, and assign commercial targets.'
    });

    if (!confirmed) return;

    try {
      await regionalApi.createBranch(
        {
          name: newBranch.name,
          code: newBranch.code,
          location: newBranch.location,
          managerName: newBranch.managerName,
          managerEmail: newBranch.managerEmail,
          targetRevenue: Number(newBranch.targetRevenue),
          employeeCount: Number(newBranch.employeeCount),
        },
        regionName,
        tenantId
      );
      setShowAddModal(false);
      setNewBranch({ name: '', code: '', location: '', managerName: '', managerEmail: '', targetRevenue: '250000', employeeCount: '6' });
      showToast(`Branch ${newBranch.name} successfully provisioned!`);
      await loadData();
    } catch (err: any) {
      appToast.error(err.message || 'Failed to create branch');
    }
  };

  // Edit Regional Branch
  const handleUpdateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBranch) return;

    try {
      await regionalApi.updateBranch(editingBranch.id, editingBranch, regionName, tenantId);
      setBranches(prev => prev.map(b => b.id === editingBranch.id ? editingBranch : b));
      showToast(`Branch ${editingBranch.name} updated successfully!`);
      setEditingBranch(null);
    } catch (err: any) {
      appToast.error(err.message || 'Failed to update branch');
    }
  };

  // Two-Step Verification for Status Toggles
  const handleToggleBranchStatusWithConfirmation = async (branch: RegionalBranchItem) => {
    const nextStatus = branch.status === 'OPERATIONAL' ? 'MAINTENANCE' : 'OPERATIONAL';
    const isActivating = nextStatus === 'OPERATIONAL';

    const confirmed = await confirm({
      title: isActivating ? 'Confirm Operational Re-Activation' : 'Confirm Branch Maintenance Mode',
      description: `Are you sure you want to proceed with changing the operational status of "${branch.name}" (${branch.code}) from ${branch.status} to ${nextStatus}?`,
      confirmLabel: isActivating ? 'Proceed & Set Operational' : 'Proceed & Set Maintenance',
      cancelLabel: 'Cancel',
      variant: isActivating ? 'success' : 'warning',
      consequence: isActivating
        ? 'The branch will resume active commercial intake, regional lead distribution, and ticket resolution immediately.'
        : 'New inbound leads and critical support tickets will be temporarily rerouted away from this regional branch while under maintenance.'
    });

    if (!confirmed) return;

    try {
      await regionalApi.updateBranch(branch.id, { status: nextStatus }, regionName, tenantId);
      setBranches(prev => prev.map(b => b.id === branch.id ? { ...b, status: nextStatus } : b));
      showToast(`Branch ${branch.name} set to ${nextStatus}`);
    } catch (err: any) {
      appToast.error(err.message || 'Failed to update branch status');
    }
  };

  // ==========================================
  // EXPORTS (CSV, Excel, PDF)
  // ==========================================
  const handleExportCsv = () => {
    const headers = [
      'Branch Name',
      'Branch Code',
      'Physical Location',
      'Branch Manager',
      'Manager Email',
      'Headcount (Reps)',
      'Target Revenue ($)',
      'Actual Revenue ($)',
      'Open Tickets',
      'Operational Status'
    ];
    const rows = filteredBranches.map(b => [
      b.name,
      b.code,
      b.location,
      b.managerName,
      b.managerEmail,
      b.employeeCount,
      b.targetRevenue,
      b.actualRevenue,
      b.openTicketsCount,
      b.status
    ]);
    exportToCsv(`Regional_Branches_${regionName.replace(/\s+/g, '_')}.csv`, headers, rows);
    showToast('Exported branch inventory to CSV successfully');
  };

  const handleExportExcel = () => {
    const headers = ['Branch Name', 'Branch Code', 'Location', 'Manager Name', 'Manager Email', 'Headcount', 'Target Revenue ($)', 'Actual Revenue ($)', 'Open Tickets', 'Status'];
    const rows = filteredBranches.map(b => [
      b.name,
      b.code,
      b.location,
      b.managerName,
      b.managerEmail,
      b.employeeCount,
      b.targetRevenue,
      b.actualRevenue,
      b.openTicketsCount,
      b.status
    ]);
    exportToExcel(`Regional_Branches_${regionName.replace(/\s+/g, '_')}.xlsx`, headers, rows);
    showToast('Exported branch inventory to Excel');
  };

  const handleExportPdf = () => {
    const headers = ['Branch Name', 'Code', 'Location', 'Manager', 'Headcount', 'Actual / Target Revenue', 'Status'];
    const rows = filteredBranches.map(b => [
      b.name,
      b.code,
      b.location,
      b.managerName,
      `${b.employeeCount} reps`,
      `$${b.actualRevenue.toLocaleString()} / $${b.targetRevenue.toLocaleString()}`,
      b.status
    ]);
    exportToPdf(`Regional Branch Inventory`, `Region: ${regionName}`, headers, rows, `Regional_Branches_${regionName.replace(/\s+/g, '_')}.pdf`);
    showToast('Exported branch inventory to PDF');
  };

  const filteredBranches = branches.filter(b =>
    (b.name || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
    (b.code || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
    (b.location || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
    (b.managerName || '').toLowerCase().includes((searchTerm || '').toLowerCase())
  );

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Toast Alert matching user screenshot */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 p-4 rounded-2xl bg-emerald-900 text-white border border-emerald-500 shadow-2xl flex items-center gap-2.5 text-xs font-bold animate-in fade-in slide-in-from-top-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header matching user screenshot */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="blue" size="sm">Regional Infrastructure</Badge>
            <span className="text-xs text-slate-400 font-mono">&bull; Region: {regionName}</span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            Branch &amp; Territory Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure regional physical operating branches, territory boundaries, and supervisory managers.
          </p>
        </div>

        {/* Action Buttons with functional CSV, Excel, PDF, Refresh, and Add Branch */}
        <div className="flex flex-wrap items-center gap-2.5">
          <ExportButtons
            onExportCsv={handleExportCsv}
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
          />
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
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setShowAddModal(true)}
          >
            + Add Regional Branch
          </Button>
        </div>
      </div>

      {/* Territories Overview Card */}
      <div className="p-6 rounded-3xl bg-white dark:bg-gradient-to-r dark:from-slate-900 dark:to-[#0F223D] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-lg">
        <h2 className="text-base font-bold font-heading mb-1 text-slate-900 dark:text-white flex items-center gap-2">
          <Globe className="w-4 h-4 text-brand-blue dark:text-cyan-400" /> Active Regional Territory Jurisdictions
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-300 mb-4">
          Territory coverage zones mapped to regional operational hubs
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {territories.map((terr: any) => (
            <div key={terr.id} className="p-4 rounded-2xl bg-slate-50/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">{terr.name}</h4>
                <Badge variant="gold" size="sm">Score: {terr.performanceScore}/100</Badge>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">Managed by: <strong>{terr.leadManager}</strong></p>
              <div className="flex flex-wrap gap-1 mt-1">
                {terr.coverageStates.map((st: string) => (
                  <span key={st} className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10 text-[10px] font-mono font-bold text-brand-blue dark:text-cyan-300">
                    {st}
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/10 text-[11px] text-slate-600 dark:text-slate-300">
                <span>{terr.accountsCount} Accounts</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">${(terr.pipelineValue / 1000).toFixed(0)}k Pipeline</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Branches Table / List matching screenshot */}
      <div className="p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white">
              Regional Operating Branches ({filteredBranches.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Physical locations, staffing levels, target revenues, and branch managers
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search branches..."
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
                <th className="pb-3 font-semibold">Branch Name &amp; Code</th>
                <th className="pb-3 font-semibold">Physical Location</th>
                <th className="pb-3 font-semibold">Branch Manager</th>
                <th className="pb-3 font-semibold">Headcount</th>
                <th className="pb-3 font-semibold">Target / Revenue</th>
                <th className="pb-3 font-semibold">Open Tickets</th>
                <th className="pb-3 font-semibold">Operational Status &amp; Toggle</th>
                <th className="pb-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredBranches.map((b) => {
                const isOperational = b.status === 'OPERATIONAL';
                return (
                  <tr key={b.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 font-bold text-slate-900 dark:text-white">
                      {b.name}
                      <span className="block text-[10px] text-brand-blue font-mono font-normal">{b.code}</span>
                    </td>
                    <td className="py-3.5 text-slate-600 dark:text-slate-300">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" /> {b.location}
                      </span>
                    </td>
                    <td className="py-3.5 text-slate-600 dark:text-slate-300">
                      {b.managerName}
                      <span className="block text-[10px] text-slate-400">{b.managerEmail}</span>
                    </td>
                    <td className="py-3.5 font-semibold text-slate-700 dark:text-slate-200">
                      {b.employeeCount} reps
                    </td>
                    <td className="py-3.5">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">${b.actualRevenue.toLocaleString()}</span>
                      <span className="text-slate-400 block text-[10px]">Target: ${b.targetRevenue.toLocaleString()}</span>
                    </td>
                    <td className="py-3.5">
                      {b.openTicketsCount > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold text-[10px]">
                          {b.openTicketsCount} tickets
                        </span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold text-[10px]">None</span>
                      )}
                    </td>
                    <td className="py-3.5">
                      <div className="flex items-center gap-2.5">
                        <Badge variant={isOperational ? 'emerald' : b.status === 'MAINTENANCE' ? 'amber' : 'rose'} size="sm">
                          {b.status}
                        </Badge>

                        {/* Interactive Toggle Switch with Two-Step Verification */}
                        <button
                          type="button"
                          onClick={() => handleToggleBranchStatusWithConfirmation(b)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 ${
                            isOperational ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                          title={`Toggle operational status (currently ${b.status})`}
                          aria-label={`Toggle status for ${b.name}`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                              isOperational ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => setEditingBranch(b)}
                        className="px-2.5 py-1.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-cyan-400 hover:bg-blue-500/20 active:scale-95 font-bold text-[11px] inline-flex items-center gap-1.5 transition-all shadow-xs border border-blue-500/20"
                        title="Edit branch details &amp; operational target"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      {/* Two-Step Verification Toggle Status Button */}
                      <button
                        onClick={() => handleToggleBranchStatusWithConfirmation(b)}
                        className={`px-2.5 py-1.5 rounded-xl font-bold text-[11px] inline-flex items-center gap-1.5 transition-all shadow-xs active:scale-95 border ${
                          isOperational
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border-emerald-500/30'
                            : b.status === 'MAINTENANCE'
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 border-amber-500/30'
                            : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 border-rose-500/30'
                        }`}
                        title="Toggle Operational Status with two-step verification"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        <span>Toggle Status</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Branch Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 shadow-2xl text-left space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-brand-blue" />
                Provision New Regional Branch
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Establish a new operational branch hub within {regionName}.
            </p>

            <form onSubmit={handleCreateBranch} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Branch Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dallas South Operations Branch"
                  value={newBranch.name}
                  onChange={(e) => setNewBranch({ ...newBranch, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Branch Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. DAL-OPS"
                    value={newBranch.code}
                    onChange={(e) => setNewBranch({ ...newBranch, code: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Target Revenue ($)</label>
                  <input
                    type="number"
                    required
                    value={newBranch.targetRevenue}
                    onChange={(e) => setNewBranch({ ...newBranch, targetRevenue: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Physical Address / City *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 1500 Main St, Dallas, TX"
                  value={newBranch.location}
                  onChange={(e) => setNewBranch({ ...newBranch, location: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Branch Manager Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ronald Ross"
                    value={newBranch.managerName}
                    onChange={(e) => setNewBranch({ ...newBranch, managerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Branch Manager Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. ronald.r@acme.com"
                    value={newBranch.managerEmail}
                    onChange={(e) => setNewBranch({ ...newBranch, managerEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="premium" size="sm">
                  Create Branch
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Branch Modal */}
      {editingBranch && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 shadow-2xl text-left space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-brand-blue" />
                Edit Branch: {editingBranch.name}
              </h3>
              <button
                onClick={() => setEditingBranch(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Update manager contact details, headcounts, or target operational revenues.
            </p>

            <form onSubmit={handleUpdateBranch} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Branch Name</label>
                <input
                  type="text"
                  required
                  value={editingBranch.name}
                  onChange={(e) => setEditingBranch({ ...editingBranch, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Manager Name</label>
                  <input
                    type="text"
                    required
                    value={editingBranch.managerName}
                    onChange={(e) => setEditingBranch({ ...editingBranch, managerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Manager Email</label>
                  <input
                    type="email"
                    required
                    value={editingBranch.managerEmail}
                    onChange={(e) => setEditingBranch({ ...editingBranch, managerEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Headcount (Reps)</label>
                  <input
                    type="number"
                    required
                    value={editingBranch.employeeCount}
                    onChange={(e) => setEditingBranch({ ...editingBranch, employeeCount: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Target Revenue ($)</label>
                  <input
                    type="number"
                    required
                    value={editingBranch.targetRevenue}
                    onChange={(e) => setEditingBranch({ ...editingBranch, targetRevenue: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Operational Status</label>
                <select
                  value={editingBranch.status}
                  onChange={(e) => setEditingBranch({ ...editingBranch, status: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="OPERATIONAL">OPERATIONAL (Active)</option>
                  <option value="MAINTENANCE">MAINTENANCE (Rerouting)</option>
                  <option value="WARNING">WARNING (Restricted)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditingBranch(null)}>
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

      {/* Two-step verification confirmation dialog */}
      {ConfirmDialogComponent}
    </div>
  );
};
export default RegionalBranchesTerritoriesPage;
