import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { orgAdminApi } from '../../services/orgAdminApi';
import { crmStorage } from '../../services/crmStorage';
import {
  UserCheck,
  Search,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Building2,
  DollarSign,
  ShoppingCart,
  LifeBuoy,
  Clock,
  ShieldAlert,
  Sliders,
  Edit2,
  X,
  FileSpreadsheet,
  Plus
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const OrgCustomerDashboardPage: React.FC = () => {
  const { tenantId: authTenantId, currentUser } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';

  const [customers, setCustomers] = useState<any[]>([]);
  const [totalLtv, setTotalLtv] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Modal State for Editing Customer
  const [editingCustomer, setEditingCustomer] = useState<any | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadCustomers = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await orgAdminApi.getCustomers({ search, status: statusFilter }, tenantId);
      const custs = res.customers || [];
      setCustomers(custs);
      const sumLtv = custs.reduce((s: number, c: any) => s + (c.lifetimeValue || 0), 0);
      setTotalLtv(sumLtv);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load customers.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [tenantId, statusFilter]);

  const recalculateKpis = (updatedCustomers: any[]) => {
    const sumLtv = updatedCustomers.reduce((s: number, c: any) => s + (c.lifetimeValue || 0), 0);
    setTotalLtv(sumLtv);
  };

  const handleUpdateStatus = async (customerId: string, nextStatus: string) => {
    try {
      await orgAdminApi.updateCustomerStatus(customerId, nextStatus as any, tenantId);
      crmStorage.updateCustomerStatus(customerId, nextStatus);
      showToast(`Customer status updated to ${nextStatus}.`);
      setCustomers(prev => {
        const next = prev.map(c => c.id === customerId ? { ...c, status: nextStatus } : c);
        recalculateKpis(next);
        return next;
      });
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleSaveEditCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;

    setCustomers(prev => {
      const updated = prev.map(c => c.id === editingCustomer.id ? { ...editingCustomer } : c);
      recalculateKpis(updated);
      return updated;
    });
    showToast(`Saved changes for ${editingCustomer.companyName}.`);
    setEditingCustomer(null);
  };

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
            <Badge variant="gold" size="sm">Customer 360° &amp; Lifecycle</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Tenant Scoped: {tenantId}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-cyan-400" />
            Customer Portfolio &amp; Account Governance
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Manage enterprise customer accounts, lifetime revenues, lifecycle governance (Activate, Hold, Block, Negotiation), and account edits.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={loadCustomers}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => showToast('Mock: Add Customer modal opened.')}
            icon={<Plus className="w-4 h-4" />}
          >
            Add Customer
          </Button>
        </div>
      </div>

      {/* Top KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Total Accounts</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white">{customers.length}</div>
          <p className="text-[11px] text-slate-400 font-mono">B2B Enterprise accounts</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Portfolio LTV</span>
          <div className="text-2xl font-black text-brand-blue dark:text-cyan-400 font-mono">
            ${totalLtv.toLocaleString()}
          </div>
          <p className="text-[11px] text-emerald-500 font-semibold">Cumulative account revenue</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Active Accounts</span>
          <div className="text-2xl font-black text-emerald-500 font-mono">
            {customers.filter(c => c.status === 'Active').length}
          </div>
          <p className="text-[11px] text-slate-400">Operational without restrictions</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Hold / Block / Review</span>
          <div className="text-2xl font-black text-amber-500 font-mono">
            {customers.filter(c => c.status !== 'Active').length}
          </div>
          <p className="text-[11px] text-slate-400">Credit or contract review</p>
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
            onKeyDown={(e) => e.key === 'Enter' && loadCustomers()}
            placeholder="Search company, contact person, or email..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Hold">Hold</option>
            <option value="Blocked">Blocked</option>
            <option value="Negotiation">Negotiation</option>
          </select>
        </div>
      </div>

      {/* Customers Table */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
              <th className="pb-3">Customer Account</th>
              <th className="pb-3">Contact &amp; Industry</th>
              <th className="pb-3">Tier</th>
              <th className="pb-3">Orders &amp; LTV</th>
              <th className="pb-3">Status</th>
              <th className="pb-3 text-right">Lifecycle Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {customers.length > 0 ? (
              customers.map(c => (
                <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                  <td className="py-3.5">
                    <div className="font-bold text-slate-900 dark:text-white">{c.companyName}</div>
                    <div className="text-[11px] text-slate-400 font-mono">{c.id}</div>
                  </td>
                  <td className="py-3.5">
                    <div className="text-slate-800 dark:text-slate-200 font-medium">{c.contactPerson}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{c.email} &bull; {c.industry}</div>
                  </td>
                  <td className="py-3.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-brand-blue">
                      {c.tier}
                    </span>
                  </td>
                  <td className="py-3.5 font-mono">
                    <span className="font-bold text-slate-900 dark:text-white">${(c.lifetimeValue || 0).toLocaleString()}</span>
                    <div className="text-[10px] text-slate-400">{c.totalOrders || 1} total orders</div>
                  </td>
                  <td className="py-3.5">
                    <Badge
                      variant={
                        c.status === 'Active' ? 'success' :
                        c.status === 'Hold' ? 'warning' :
                        c.status === 'Negotiation' ? 'purple' : 'danger'
                      }
                      size="sm"
                    >
                      {c.status}
                    </Badge>
                  </td>
                  <td className="py-3.5 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      onClick={() => setEditingCustomer({ ...c })}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-500/10 text-slate-700 dark:text-slate-300 hover:bg-slate-500/20"
                    >
                      Edit
                    </button>
                    {c.status !== 'Active' && (
                      <button
                        onClick={() => handleUpdateStatus(c.id, 'Active')}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20"
                      >
                        Activate
                      </button>
                    )}
                    {c.status !== 'Hold' && (
                      <button
                        onClick={() => handleUpdateStatus(c.id, 'Hold')}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500/10 text-amber-600 hover:bg-amber-500/20"
                      >
                        Hold
                      </button>
                    )}
                    {c.status !== 'Blocked' && (
                      <button
                        onClick={() => handleUpdateStatus(c.id, 'Blocked')}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-500/10 text-rose-600 hover:bg-rose-500/20"
                      >
                        Block
                      </button>
                    )}
                    {c.status !== 'Negotiation' && (
                      <button
                        onClick={() => handleUpdateStatus(c.id, 'Negotiation')}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-purple-500/10 text-purple-600 hover:bg-purple-500/20"
                      >
                        Negotiation
                      </button>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                  No customer accounts match the filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Customer Modal */}
      {editingCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 w-full max-w-lg shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-brand-blue" />
                Edit Account Details: {editingCustomer.companyName}
              </h3>
              <button
                onClick={() => setEditingCustomer(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditCustomer} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  value={editingCustomer.companyName || ''}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, companyName: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    value={editingCustomer.contactPerson || ''}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, contactPerson: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={editingCustomer.email || ''}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, email: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Industry
                  </label>
                  <input
                    type="text"
                    value={editingCustomer.industry || ''}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, industry: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Account Tier
                  </label>
                  <select
                    value={editingCustomer.tier || 'Enterprise'}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, tier: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="Enterprise">Enterprise</option>
                    <option value="Mid-Market">Mid-Market</option>
                    <option value="Growth">Growth</option>
                    <option value="SMB">SMB</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Lifetime Value ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editingCustomer.lifetimeValue || 0}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, lifetimeValue: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Lifecycle Status
                  </label>
                  <select
                    value={editingCustomer.status || 'Active'}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Hold">Hold</option>
                    <option value="Blocked">Blocked</option>
                    <option value="Negotiation">Negotiation</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button variant="ghost" size="sm" type="button" onClick={() => setEditingCustomer(null)}>
                  Cancel
                </Button>
                <Button variant="premium" size="sm" type="submit">
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
