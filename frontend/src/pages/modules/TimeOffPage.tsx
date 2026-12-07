import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { authApi } from '../../services/authApi';
import { useAuth } from '../../context/AuthContext';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Check, Plus, RefreshCw, Umbrella, X } from 'lucide-react';

interface TimeOffRequest {
  id: string;
  employee_id: string;
  employee_name: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  days_count: number;
  reason?: string | null;
  status: 'PENDING' | 'APPROVED' | 'REFUSED';
  reviewed_by?: string | null;
}

export const TimeOffPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [requests, setRequests] = useState<TimeOffRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    leaveType: 'Paid Time Off',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: '',
  });

  const canApprove = [
    'Platform Admin',
    'Organization Admin',
    'Department Head',
    'Regional Manager',
    'Sales Manager',
    'Team Lead',
  ].includes(currentUser?.role || '');

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/hr/time-off', { headers: authApi.getAuthHeaders() });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Failed to load time off requests.');
      setRequests(Array.isArray(json.data) ? json.data : []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load time off requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const draftDays = useMemo(() => {
    const s = new Date(`${form.startDate}T00:00:00Z`);
    const e = new Date(`${form.endDate}T00:00:00Z`);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
    return Math.floor((e.getTime() - s.getTime()) / 86400000) + 1;
  }, [form.startDate, form.endDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || draftDays <= 0) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/hr/time-off', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify(form),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to submit leave request.');
      appToast.success('Time off request submitted.');
      setShowModal(false);
      setForm({
        leaveType: 'Paid Time Off',
        startDate: new Date().toISOString().slice(0, 10),
        endDate: new Date().toISOString().slice(0, 10),
        reason: '',
      });
      await loadRequests();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (id: string, action: 'approve' | 'refuse') => {
    try {
      const res = await fetch(`/api/v1/hr/time-off/${encodeURIComponent(id)}/${action}`, {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || 'Review failed.');
      appToast.success(`Leave request ${action === 'approve' ? 'approved' : 'refused'}.`);
      await loadRequests();
    } catch (err: any) {
      appToast.error(err?.message || 'Action failed.');
    }
  };

  const filtered = requests.filter((r) => statusFilter === 'ALL' || r.status === statusFilter);
  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;
  const approvedDays = requests
    .filter((r) => r.status === 'APPROVED')
    .reduce((sum, r) => sum + Number(r.days_count || 0), 0);

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Time Off &amp; Leave Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Submit employee leave requests, track approved days off, and manage team approvals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadRequests}>
            Refresh
          </Button>
          <Button variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setShowModal(true)}>
            Request Time Off
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Total Requests</div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{requests.length}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Pending Approval</div>
          <div className="text-xl font-extrabold text-amber-500 mt-0.5">{pendingCount}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Approved Days</div>
          <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">{approvedDays}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5 flex items-center gap-2">
          <Umbrella className="w-5 h-5 text-brand-blue shrink-0" />
          <div className="text-[11px] text-slate-500">HR Leave &amp; Approval Flow</div>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-border-dark flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold font-heading text-slate-900 dark:text-white">
            Leave Requests ({filtered.length})
          </h3>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter leave requests"
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REFUSED">Refused</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Leave Type</th>
                <th className="py-3 px-4">Dates</th>
                <th className="py-3 px-4">Days</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {loading ? (
                <tr><td colSpan={7} className="py-8 text-center text-slate-500">Loading leave requests...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-slate-500">No time off requests found.</td></tr>
              ) : (
                filtered.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/60">
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">{req.employee_name}</td>
                    <td className="py-3 px-4"><Badge variant="info" size="sm">{req.leave_type}</Badge></td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      {String(req.start_date).slice(0, 10)} → {String(req.end_date).slice(0, 10)}
                    </td>
                    <td className="py-3 px-4 font-bold">{req.days_count}d</td>
                    <td className="py-3 px-4 text-slate-500 max-w-xs truncate">{req.reason || '-'}</td>
                    <td className="py-3 px-4">
                      <Badge
                        variant={req.status === 'APPROVED' ? 'success' : req.status === 'REFUSED' ? 'danger' : 'warning'}
                        size="sm"
                      >
                        {req.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {(() => {
                        const isSelfRequest =
                          (req.employee_id && currentUser?.id && req.employee_id === currentUser.id) ||
                          String(req.employee_name || '').trim().toLowerCase() === String(currentUser?.name || '').trim().toLowerCase();
                        if (req.status === 'PENDING' && canApprove && !isSelfRequest) {
                          return (
                            <div className="inline-flex items-center gap-1.5">
                              <Button size="sm" variant="primary" icon={<Check className="w-3 h-3" />} onClick={() => handleReview(req.id, 'approve')}>
                                Approve
                              </Button>
                              <Button size="sm" variant="outline" icon={<X className="w-3 h-3" />} onClick={() => handleReview(req.id, 'refuse')}>
                                Refuse
                              </Button>
                            </div>
                          );
                        }
                        if (req.status === 'PENDING' && isSelfRequest) {
                          return <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">Self-request (Awaiting peer/manager)</span>;
                        }
                        return (
                          <span className="text-[11px] text-slate-400">
                            {req.reviewed_by ? `By ${req.reviewed_by}` : '-'}
                          </span>
                        );
                      })()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Request Time Off</h3>
              <button type="button" onClick={() => setShowModal(false)} aria-label="Close modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Leave Type</label>
                <select
                  value={form.leaveType}
                  onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                >
                  <option value="Paid Time Off">Paid Time Off</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Compensatory">Compensatory</option>
                  <option value="Unpaid">Unpaid</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">End Date *</label>
                  <input
                    type="date"
                    required
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                  />
                </div>
              </div>
              <div className="text-[11px] font-semibold text-brand-blue">
                Duration: {draftDays} day(s)
              </div>
              <div>
                <label className="block font-semibold mb-1">Reason</label>
                <textarea
                  rows={2}
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Optional notes for your manager..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm" disabled={submitting || draftDays <= 0}>
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
