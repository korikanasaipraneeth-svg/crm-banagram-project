import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { orgAdminApi } from '../../services/orgAdminApi';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import {
  Users,
  Search,
  Filter,
  CheckCircle2,
  RefreshCw,
  Award,
  TrendingUp,
  Clock,
  ShieldCheck,
  UserCheck,
  Building2,
  UserX,
  UserPlus,
  Edit3,
  X,
  Download
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmployeeCreateModal } from '../../components/common/EmployeeCreateModal';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { ExportButtons } from '../../components/common/ExportButtons';

export const OrgWorkforcePage: React.FC = () => {
  const { tenantId: authTenantId, currentUser } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const { confirm, ConfirmDialogComponent } = useConfirmDialog();

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [editingEmployee, setEditingEmployee] = useState<any>(null);
  const [updatedRole, setUpdatedRole] = useState<string>('');
  const [isUpdatingRole, setIsUpdatingRole] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadWorkforce = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await orgAdminApi.getWorkforce(tenantId);
      setData(res);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load workforce.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadWorkforce();

    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) return;
    let es: EventSource | null = null;
    try {
      es = new EventSource(`/api/v1/organization-admin/events?token=${encodeURIComponent(token)}`);
      es.onmessage = () => {
        loadWorkforce();
      };
    } catch (_) {
      // Ignore SSE connection failures; manual sync still works
    }
    return () => {
      if (es) es.close();
    };
  }, [tenantId]);

  const filteredEmployees = (data?.employees || []).filter((e: any) => {
    const matchesSearch = e.name.toLowerCase().includes(search.toLowerCase()) ||
                          e.email.toLowerCase().includes(search.toLowerCase()) ||
                          (e.department && e.department.toLowerCase().includes(search.toLowerCase()));
    const matchesRole = roleFilter === 'ALL' || e.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const handleExportExcel = () => {
    const headers = ['Employee Name', 'Email', 'Department', 'Role', 'Status', 'Attendance', 'Assigned Tasks', 'Assigned Leads'];
    const rows = filteredEmployees.map((e: any) => [
      e.name || '',
      e.email || '',
      e.department || '',
      e.role || '',
      e.status || '',
      e.attendanceRate || '100%',
      e.assignedTasksCount ?? 0,
      e.assignedLeadsCount ?? 0
    ]);
    exportToExcel('Organization_Workforce_Roster.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Employee', 'Email', 'Department', 'Role', 'Status'];
    const rows = filteredEmployees.map((e: any) => [
      e.name || '',
      e.email || '',
      e.department || '',
      e.role || '',
      e.status || ''
    ]);
    exportToPdf(
      'Organization Workforce Roster',
      `Tenant: ${tenantId} | Total Headcount: ${data?.totalHeadcount ?? 0}`,
      headers,
      rows,
      'Organization_Workforce_Roster.pdf'
    );
  };

  const handleOpenEditRole = (emp: any) => {
    setEditingEmployee(emp);
    setUpdatedRole(emp.role || 'Sales Executive');
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee || !updatedRole) return;
    const confirmed = await confirm({
      title: 'Cross-Verify Role Assignment',
      description: `Confirm changing operational role for ${editingEmployee.name} from "${editingEmployee.role}" to "${updatedRole}"?`,
      consequence: 'This immediately updates the employee’s PBAC permissions and dashboard access.',
      confirmLabel: 'Confirm Role Change',
      cancelLabel: 'Cancel',
      variant: 'warning',
    });
    if (!confirmed) return;

    try {
      setIsUpdatingRole(true);
      await orgAdminApi.updateUser(editingEmployee.id, { role: updatedRole }, tenantId);
      showToast(`Role for ${editingEmployee.name} updated to ${updatedRole}.`);
      setEditingEmployee(null);
      await loadWorkforce();
    } catch (err: any) {
      appToast.error(err.message || 'Failed to update user role');
    } finally {
      setIsUpdatingRole(false);
    }
  };

  const totalHeadcount = data?.totalHeadcount || (filteredEmployees.length || 1);
  const activeEmployees = data?.activeEmployees || filteredEmployees.filter((e: any) => e.status === 'Active').length;
  const workforceEfficiencyPct = Math.min(100, Math.round((activeEmployees / totalHeadcount) * 100));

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
            <Badge variant="gold" size="sm">Organization Workforce</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Tenant Scoped: {tenantId}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-cyan-400" />
            Employee &amp; Workforce 360°
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Monitor internal team performance, attendance compliance, assigned pipelines, and operational departmental roles.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold shadow-lg"
            icon={<UserPlus className="w-3.5 h-3.5" />}
          >
            + Provision Employee Account
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={loadWorkforce}
            disabled={isLoading}
            className="!bg-[#06B6D4] !text-[#0B1630] !border-[#06B6D4] hover:!bg-[#0891B2] focus:ring-2 focus:ring-[#06B6D4]/40 font-semibold shadow-sm"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Sync Workforce
          </Button>
        </div>
      </div>

      <EmployeeCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={loadWorkforce}
        tenantId={tenantId}
        createdFrom="orgadmin"
      />

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Total Headcount</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            {data?.totalHeadcount ?? 0}
          </div>
          <p className="text-[11px] text-slate-400 font-mono">{data?.activeEmployees ?? 0} Active Status</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Avg Attendance Rate</span>
          <div className="text-2xl font-black text-emerald-500 font-mono">
            {data?.avgAttendanceRate ?? '—'}
          </div>
          <p className="text-[11px] text-slate-400">Quarterly attendance metric</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Departments</span>
          <div className="text-2xl font-black text-brand-blue dark:text-cyan-400 font-mono">
            {data?.departmentsCount ?? 0}
          </div>
          <p className="text-[11px] text-slate-400">Functional business units</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Workforce Efficiency</span>
          <div className="text-2xl font-black text-purple-600 dark:text-purple-400 font-mono">
            {workforceEfficiencyPct}%
          </div>
          <p className="text-[11px] text-emerald-500 font-semibold">{activeEmployees} of {totalHeadcount} operational</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#0B1628] border border-slate-200/90 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employee name, email, or department..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">All Roles</option>
            <option value="Organization Admin">Organization Admin</option>
            <option value="Regional Manager">Regional Manager</option>
            <option value="Department Head">Department Head</option>
            <option value="Sales Manager">Sales Manager</option>
            <option value="Team Lead">Team Lead</option>
            <option value="Sales Executive">Sales Executive</option>
            <option value="Business Development Executive">Business Development Executive</option>
          </select>
        </div>
      </div>

      {/* Workforce Table */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
              <th className="pb-3">Employee Name</th>
              <th className="pb-3">Department &amp; Role</th>
              <th className="pb-3">Attendance</th>
              <th className="pb-3">Target Progress</th>
              <th className="pb-3">Assigned Work</th>
              <th className="pb-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {filteredEmployees.length > 0 ? (
              filteredEmployees.map((emp: any) => (
                <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                  <td className="py-3.5">
                    <div className="font-bold text-slate-900 dark:text-white">{emp.name || 'Unknown User'}</div>
                    <div className="text-[11px] text-slate-400 font-mono">{emp.email || 'No email provided'}</div>
                  </td>
                  <td className="py-3.5">
                    <div className="text-slate-800 dark:text-slate-200 font-medium">{emp.department || 'General'}</div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/10 text-brand-blue dark:text-cyan-400">
                      {emp.role || 'Unassigned'}
                    </span>
                  </td>
                  <td className="py-3.5 font-mono text-emerald-500 font-bold">
                    {emp.attendanceRate || 'N/A'}
                  </td>
                  <td className="py-3.5">
                    <div className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                      {emp.achievedTarget} / {emp.quarterlyTarget}
                    </div>
                    <div className="w-28 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 mt-1 overflow-hidden">
                      <div
                        className="h-full bg-brand-blue rounded-full transition-all duration-300"
                        style={{ width: `${Math.min(100, Math.max(0, Number(emp.targetProgressPct ?? 0)))}%` }}
                      />
                    </div>
                  </td>
                  <td className="py-3.5 text-slate-500 text-[11px] font-mono">
                    {emp.assignedTasksCount} tasks &bull; {emp.assignedLeadsCount} leads
                  </td>
                  <td className="py-3.5">
                    <Badge variant={emp.status === 'Active' ? 'success' : 'danger'} size="sm">
                      {emp.status || 'Unknown'}
                    </Badge>
                    <div className="mt-1 flex gap-2">
                      <button
                        onClick={() => handleOpenEditRole(emp)}
                        className="text-[10px] text-brand-blue dark:text-cyan-400 font-semibold hover:underline flex items-center gap-1"
                      >
                        <Edit3 className="w-3 h-3" />
                        Edit Role
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                  No employee records match the filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Role Modal */}
      {editingEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-brand-blue" />
                Assign Role: {editingEmployee.name}
              </h3>
              <button
                onClick={() => setEditingEmployee(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRole} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Employee
                </label>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium">
                  {editingEmployee.name} ({editingEmployee.email})
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                  Assigned Operational Role *
                </label>
                <select
                  value={updatedRole}
                  onChange={e => setUpdatedRole(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="Organization Admin">Organization Admin</option>
                  <option value="Regional Manager">Regional Manager</option>
                  <option value="Department Head">Department Head</option>
                  <option value="Sales Manager">Sales Manager</option>
                  <option value="Team Lead">Team Lead</option>
                  <option value="Sales Executive">Sales Executive</option>
                  <option value="Business Development Executive">Business Development Executive</option>
                  <option value="Support Representative">Support Representative</option>
                  <option value="Operations Manager">Operations Manager</option>
                  <option value="Auditor">Auditor</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="neutral"
                  size="sm"
                  onClick={() => setEditingEmployee(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isUpdatingRole}
                >
                  {isUpdatingRole ? 'Saving...' : 'Update Role'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Cross-Verification Confirmation Dialog */}
      {ConfirmDialogComponent}
    </div>
  );
};
