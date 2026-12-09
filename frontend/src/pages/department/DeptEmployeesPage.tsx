import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { departmentApi, DeptEmployeeItem } from '../../services/departmentApi';
import {
  Users,
  Search,
  Filter,
  RefreshCw,
  Mail,
  UserCheck,
  TrendingUp,
  Briefcase,
  CheckCircle2,
  Clock,
  Layers,
  UserPlus
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmployeeCreateModal } from '../../components/common/EmployeeCreateModal';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const DeptEmployeesPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [employees, setEmployees] = useState<DeptEmployeeItem[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [selectedEmployee, setSelectedEmployee] = useState<DeptEmployeeItem | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);

  const loadEmployees = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await departmentApi.getEmployees({ search: searchTerm, status: statusFilter }, deptName, tenantId);
      setEmployees(res.data || []);
      if (!selectedEmployee && res.data?.length > 0) {
        setSelectedEmployee(res.data[0]);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load department employees.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, [deptName, tenantId, statusFilter]);

  const filtered = employees.filter((e) => {
    return e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.role.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleExportExcel = () => {
    const headers = ['Name', 'Email', 'Role', 'Designation', 'Team', 'Reporting Manager', 'Status', 'Attendance', 'Target ($)', 'Achievement ($)'];
    const rows = filtered.map(e => [
      e.name,
      e.email,
      e.role,
      e.designation,
      e.team,
      e.reportingManager,
      e.status,
      e.attendanceToday,
      e.monthlyTarget,
      e.actualAchievement
    ]);
    exportToExcel(`Department_Employees_${deptName.replace(/\s+/g, '_')}.xlsx`, headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Name', 'Role', 'Team', 'Manager', 'Status'];
    const rows = filtered.map(e => [
      e.name,
      e.role,
      e.team,
      e.reportingManager,
      e.status
    ]);
    exportToPdf(
      'Department Staff Roster',
      `Department: ${deptName} | Total Members: ${filtered.length}`,
      headers,
      rows,
      'Department_Staff_Roster.pdf'
    );
  };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Staff Roster &amp; 360&deg; Profiles</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Department: {deptName}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-cyan-400" />
            Employee Management
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Monitor team member allocations, active customer accounts, monthly quota pacing, and daily availability.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold shadow-lg"
            icon={<UserPlus className="w-3.5 h-3.5" />}
          >
            + Provision Employee Account
          </Button>

          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />

          <Button
            variant="ghost"
            size="sm"
            onClick={loadEmployees}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh Roster
          </Button>
        </div>
      </div>

      <EmployeeCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={loadEmployees}
        tenantId={tenantId}
        defaultDepartment={deptName}
        createdFrom="department"
      />

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-[#0B1628] p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search employee name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-brand-blue text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Status:
          </span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="py-1.5 px-3 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="On Leave">On Leave</option>
            <option value="Locked">Locked</option>
          </select>
        </div>
      </div>

      {/* Main Grid: Roster Table + 360 Detail Drawer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Table Column (8 cols) */}
        <div className="xl:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-3.5 whitespace-nowrap">Employee</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Designation &amp; Team</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Attendance</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Workload</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Pacing</th>
                  <th className="py-3 px-3.5 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No department staff records found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((emp) => (
                    <tr
                      key={emp.id}
                      onClick={() => setSelectedEmployee(emp)}
                      className={`cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors ${
                        selectedEmployee?.id === emp.id ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                      }`}
                    >
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <div className="font-bold text-slate-900 dark:text-white">{emp?.name || 'Unknown'}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{emp?.email || 'N/A'}</div>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <div className="font-medium text-slate-800 dark:text-slate-200">{emp?.designation || 'Staff'}</div>
                        <div className="text-[11px] text-slate-400">{emp?.team || 'Unassigned'}</div>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <Badge
                          variant={emp.attendanceToday === 'Present' ? 'success' : emp.attendanceToday === 'On Leave' ? 'warning' : 'danger'}
                          size="sm"
                        >
                          {emp.attendanceToday}
                        </Badge>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-bold font-mono text-slate-700 dark:text-slate-300">
                            {emp.workloadScore}%
                          </span>
                          <div className="w-14 bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                emp.workloadScore > 80 ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${emp.workloadScore}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3.5 font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        ${emp.actualAchievement.toLocaleString()}
                      </td>
                      <td className="py-3 px-3.5 text-right whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs font-semibold text-brand-blue"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEmployee(emp);
                          }}
                        >
                          View 360&deg;
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* 360 Employee Detail Card (4 cols) */}
        <div className="xl:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4">
          {selectedEmployee ? (
            <>
              <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-brand-blue">
                    Employee 360&deg; Dossier
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{selectedEmployee.name}</h3>
                  <p className="text-xs text-slate-500">{selectedEmployee.designation}</p>
                </div>
                <Badge variant={selectedEmployee.status === 'Active' ? 'success' : 'neutral'} size="sm">
                  {selectedEmployee.status}
                </Badge>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 space-y-1">
                  <span className="text-slate-400 text-[10px] uppercase font-semibold">Reporting Hierarchy</span>
                  <div className="font-bold text-slate-800 dark:text-slate-200">{selectedEmployee.reportingManager}</div>
                  <div className="text-slate-500 text-[11px]">{selectedEmployee.team}</div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold">Active Tasks</span>
                    <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                      {selectedEmployee.activeTasksCount}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 text-[10px] uppercase font-semibold">Deals Closed</span>
                    <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                      {selectedEmployee.dealsClosedCount}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Monthly Target Attainment</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {Math.round((selectedEmployee.actualAchievement / selectedEmployee.monthlyTarget) * 100)}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full"
                      style={{ width: `${Math.min(100, Math.round((selectedEmployee.actualAchievement / selectedEmployee.monthlyTarget) * 100))}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>Target: ${selectedEmployee.monthlyTarget.toLocaleString()}</span>
                    <span>Actual: ${selectedEmployee.actualAchievement.toLocaleString()}</span>
                  </div>
                </div>

                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Email:</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">{selectedEmployee.email}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Department:</span>
                    <span className="text-slate-700 dark:text-slate-300">{selectedEmployee.department}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Joined:</span>
                    <span className="text-slate-700 dark:text-slate-300">{new Date(selectedEmployee.joiningDate).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="py-20 text-center text-xs text-slate-400">
              Select an employee from the roster to view their 360&deg; profile.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
