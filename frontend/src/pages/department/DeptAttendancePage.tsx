import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { departmentApi } from '../../services/departmentApi';
import {
  UserCheck,
  Users,
  Clock,
  RefreshCw,
  Calendar,
  AlertCircle,
  X,
  CheckCircle2
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const DeptAttendancePage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Log Attendance Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attendanceForm, setAttendanceForm] = useState({
    employeeId: '',
    date: new Date().toISOString().split('T')[0],
    checkIn: '09:00',
    checkOut: '17:00',
    breakMinutes: 60,
    status: 'Present'
  });

  const handleLogAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attendanceForm.employeeId) return;

    setIsSubmitting(true);
    try {
      const res = await departmentApi.logAttendance(attendanceForm, deptName, tenantId);
      showToast(res.message || 'Attendance logged successfully.');
      setIsModalOpen(false);
      setAttendanceForm({
        employeeId: data?.roster?.[0]?.id || '',
        date: new Date().toISOString().split('T')[0],
        checkIn: '09:00',
        checkOut: '17:00',
        breakMinutes: 60,
        status: 'Present'
      });
      loadAttendance();
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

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
            onClick={() => {
              if (roster.length > 0 && !attendanceForm.employeeId) {
                setAttendanceForm(prev => ({ ...prev, employeeId: roster[0].id }));
              }
              setIsModalOpen(true);
            }}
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

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[600px]">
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

      {/* Log Attendance Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#0B1628] rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-emerald-500" />
                Log Attendance
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleLogAttendance} className="p-6 space-y-4 text-sm">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Employee <span className="text-rose-500">*</span></label>
                <select
                  required
                  value={attendanceForm.employeeId}
                  onChange={(e) => setAttendanceForm({ ...attendanceForm, employeeId: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                >
                  <option value="" disabled>Select team member...</option>
                  {roster.map((r: any) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.designation})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Date</label>
                  <input
                    type="date"
                    required
                    value={attendanceForm.date}
                    onChange={(e) => setAttendanceForm({ ...attendanceForm, date: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Status</label>
                  <select
                    value={attendanceForm.status}
                    onChange={(e) => setAttendanceForm({ ...attendanceForm, status: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  >
                    <option value="Present">Present</option>
                    <option value="Absent">Absent</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Check-In</label>
                  <input
                    type="time"
                    required
                    value={attendanceForm.checkIn}
                    onChange={(e) => setAttendanceForm({ ...attendanceForm, checkIn: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>
                
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Check-Out</label>
                  <input
                    type="time"
                    required
                    value={attendanceForm.checkOut}
                    onChange={(e) => setAttendanceForm({ ...attendanceForm, checkOut: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Break Duration (mins)</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={attendanceForm.breakMinutes}
                  onChange={(e) => setAttendanceForm({ ...attendanceForm, breakMinutes: parseInt(e.target.value) || 0 })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800 mt-2">
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white min-w-[120px] justify-center"
                >
                  {isSubmitting ? 'Saving...' : 'Save Record'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
