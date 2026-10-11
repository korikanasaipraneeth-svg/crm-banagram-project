import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { departmentApi } from '../../services/departmentApi';
import {
  UserCheck,
  Users,
  Clock,
  RefreshCw,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const DeptAttendancePage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadAttendance = async () => {
    setIsLoading(true);
    try {
      const res = await departmentApi.getAttendance(deptName, tenantId);
      setData(res);
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, [deptName, tenantId]);

  const summary = data?.summary;
  const roster = data?.roster || [];

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Workforce Utilization &amp; Presence</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Department: {deptName}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-emerald-400" />
            Attendance &amp; Workforce Availability
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Real-time daily presence tracking, active staff availability, leave schedules, and team workload capacity.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={loadAttendance}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => alert('Mock: Open Log Attendance Modal')}
            className="bg-emerald-500 hover:bg-emerald-600 text-white border-0 shadow-md"
            icon={<UserCheck className="w-4 h-4" />}
          >
            Log Attendance
          </Button>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Present Today</span>
            <UserCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            {summary?.present ?? 4}
          </p>
          <span className="text-[11px] text-emerald-600 font-medium">Active at workstations</span>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>On Approved Leave</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            {summary?.onLeave ?? 1}
          </p>
          <span className="text-[11px] text-amber-600 font-medium">Scheduled time off</span>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Unexcused Absent</span>
            <AlertCircle className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            {summary?.absent ?? 0}
          </p>
          <span className="text-[11px] text-slate-400">Zero unaccounted absences</span>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Workforce Utilization</span>
            <Users className="w-4 h-4 text-brand-blue" />
          </div>
          <p className="text-2xl font-bold font-heading text-emerald-600 dark:text-emerald-400">
            {summary?.workforceUtilizationPct ?? 91.5}%
          </p>
          <span className="text-[11px] text-slate-400">Optimal department bandwidth</span>
        </div>
      </div>

      {/* Attendance Roster Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Calendar className="w-4 h-4 text-brand-blue" />
            Today's Attendance Status Ledger
          </h3>
          <span className="text-xs text-slate-400 font-mono">Date: {data?.date || new Date().toLocaleDateString()}</span>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
            <tr>
              <th className="py-3 px-4">Staff Member</th>
              <th className="py-3 px-4">Designation</th>
              <th className="py-3 px-4">Today's Status</th>
              <th className="py-3 px-4">Check-In Time</th>
              <th className="py-3 px-4 text-right">Workload Load</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {isLoading ? (
              <tr><td colSpan={5} className="py-8 text-center text-slate-400">Loading attendance data...</td></tr>
            ) : roster.length === 0 ? (
              <tr><td colSpan={5} className="py-8 text-center text-slate-400">No attendance records found for today.</td></tr>
            ) : roster.map((r: any) => (
              <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                  <div>{r.name}</div>
                  <div className="text-[11px] text-slate-400 font-normal">{r.role}</div>
                </td>
                <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-medium">
                  {r.designation}
                </td>
                <td className="py-3 px-4">
                  <Badge variant={r.status === 'Present' ? 'success' : r.status === 'On Leave' ? 'warning' : 'danger'} size="sm">
                    {r.status}
                  </Badge>
                </td>
                <td className="py-3 px-4 font-mono text-slate-500">
                  {r.checkInTime || '—'}
                </td>
                <td className="py-3 px-4 text-right font-mono font-bold text-slate-800 dark:text-slate-200">
                  {r.workloadPct}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
