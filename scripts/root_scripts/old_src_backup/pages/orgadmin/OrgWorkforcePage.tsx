import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { orgAdminApi } from '../../services/orgAdminApi';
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
  UserPlus
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmployeeCreateModal } from '../../components/common/EmployeeCreateModal';

export const OrgWorkforcePage: React.FC = () => {
  const { tenantId: authTenantId, currentUser } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);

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
  }, [tenantId]);

  const filteredEmployees = (data?.employees || []).filter((e: any) => {
    const matchesSearch = e.name.toLowerCase().includes(search.toLowerCase()) ||
                          e.email.toLowerCase().includes(search.toLowerCase()) ||
                          (e.department && e.department.toLowerCase().includes(search.toLowerCase()));
    const matchesRole = roleFilter === 'ALL' || e.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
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
          <Button
            variant="ghost"
            size="sm"
            onClick={() => alert('Exporting Users List...')}
            className="text-white hover:bg-white/10 border border-white/20"
          >
            Export Users
          </Button>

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
            variant="ghost"
            size="sm"
            onClick={loadWorkforce}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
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
            {data?.avgAttendanceRate ?? '97.8%'}
          </div>
          <p className="text-[11px] text-slate-400">Quarterly attendance metric</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Departments</span>
          <div className="text-2xl font-black text-brand-blue dark:text-cyan-400 font-mono">
            {data?.departmentsCount ?? 4}
          </div>
          <p className="text-[11px] text-slate-400">Functional business units</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Workforce Efficiency</span>
          <div className="text-2xl font-black text-purple-600 dark:text-purple-400 font-mono">
            94.2%
          </div>
          <p className="text-[11px] text-emerald-500 font-semibold">Exceeding quarterly target</p>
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
            <option value="Department Head">Department Head</option>
            <option value="Sales Executive">Sales Executive</option>
            <option value="Business Development Executive">BDE</option>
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
                    {emp.attendanceRate || '98.0%'}
                  </td>
                  <td className="py-3.5">
                    <div className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                      {emp.achievedTarget} / {emp.quarterlyTarget}
                    </div>
                    <div className="w-28 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 mt-1 overflow-hidden">
                      <div className="h-full bg-brand-blue rounded-full" style={{ width: '87%' }} />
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
                      <button onClick={() => alert('Edit User Roles triggered')} className="text-[10px] text-brand-blue hover:underline">Edit Roles</button>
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
    </div>
  );
};
