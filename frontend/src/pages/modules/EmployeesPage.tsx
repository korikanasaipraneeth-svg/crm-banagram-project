import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { normalizeRole } from '../../utils/roleUtils';
import { orgAdminApi, OrgDepartment, OrgUser } from '../../services/orgAdminApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmployeeCreateModal } from '../../components/common/EmployeeCreateModal';
import { Mail, Plus, RefreshCw, Search, Users } from 'lucide-react';

export const EmployeesPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [users, setUsers] = useState<OrgUser[]>([]);
  const [departments, setDepartments] = useState<OrgDepartment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [showCreate, setShowCreate] = useState(false);

  const normalizedRole = normalizeRole(currentUser?.role);
  const isOrgOrPlatformAdmin = ['Platform Admin', 'Organization Admin'].includes(normalizedRole);
  const canManage = ['Platform Admin', 'Organization Admin', 'Department Head'].includes(normalizedRole);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [uRes, dRes] = await Promise.all([
        orgAdminApi.getUsers(undefined, currentUser?.organizationId),
        orgAdminApi.getDepartments(currentUser?.organizationId),
      ]);
      setUsers(Array.isArray(uRes?.data) ? uRes.data : []);
      setDepartments(Array.isArray(dRes?.data) ? dRes.data : []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load employee directory.');
    } finally {
      setLoading(false);
    }
  }, [currentUser?.organizationId]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (u.role === 'Customer') return false;
      const matchDept =
        deptFilter === 'ALL' || (u.department || '').toLowerCase() === deptFilter.toLowerCase();
      const matchSearch =
        !q ||
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q);
      return matchDept && matchSearch;
    });
  }, [users, search, deptFilter]);

  const activeCount = filteredUsers.filter((u) => !u.status || u.status === 'Active').length;

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Employees &amp; HR Directory
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Browse organization staff, departments, roles, and active team members.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={loadDirectory}
          >
            Refresh
          </Button>
          {canManage && (
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setShowCreate(true)}
            >
              Add Employee
            </Button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Total Staff</div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
            {filteredUsers.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Active Employees</div>
          <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {activeCount}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Departments</div>
          <div className="text-xl font-extrabold text-brand-blue mt-0.5">
            {departments.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5 flex items-center gap-2">
          <Users className="w-5 h-5 text-brand-blue shrink-0" />
          <div className="text-[11px] text-slate-500">Live PostgreSQL Directory</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or role..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          aria-label="Filter by department"
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark"
        >
          <option value="ALL">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.name}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-500">Loading employees...</div>
      ) : filteredUsers.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
          No employees match your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredUsers.map((emp) => {
            const initials = (emp.name || 'U')
              .split(' ')
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();
            return (
              <div
                key={emp.id}
                className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-4 shadow-sm space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-blue to-indigo-600 text-white font-bold flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-slate-900 dark:text-white">
                        {emp.name}
                      </div>
                      <div className="text-[11px] text-slate-500">{emp.department || 'General'}</div>
                    </div>
                  </div>
                  <Badge variant={emp.status && emp.status !== 'Active' ? 'neutral' : 'success'} size="sm">
                    {emp.status || 'Active'}
                  </Badge>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-border-dark">
                  <Badge variant="info" size="sm">
                    {emp.role}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 truncate max-w-[170px]">
                    <Mail className="w-3 h-3 shrink-0" />
                    {emp.email}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreate && (
        <EmployeeCreateModal
          isOpen={showCreate}
          onClose={() => setShowCreate(false)}
          onSuccess={loadDirectory}
          tenantId={currentUser?.organizationId}
          defaultDepartment={currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue'}
          createdFrom={isOrgOrPlatformAdmin ? 'orgadmin' : 'department'}
        />
      )}
    </div>
  );
};
