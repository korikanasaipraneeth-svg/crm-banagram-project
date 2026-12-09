import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { executiveApi, ExecCustomer, ExecCustomer360 } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { Users, Building, Phone, Mail, DollarSign, RefreshCw, ChevronRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const ExecutiveCustomersPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [customers, setCustomers] = useState<ExecCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected360, setSelected360] = useState<ExecCustomer360 | null>(null);
  const [c360Loading, setC360Loading] = useState(false);
  const [liveSynced, setLiveSynced] = useState(false);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const resData = await executiveApi.getCustomers();
      const rawList = Array.isArray(resData) ? resData : (Array.isArray((resData as any)?.data) ? (resData as any).data : []);
      const mappedList: ExecCustomer[] = rawList.map((c: any) => ({
        id: c.id || `cust-${Date.now()}`,
        organizationId: c.organizationId || c.tenant_id || 'tenant-acme',
        companyName: c.companyName || c.company || c.name || 'Enterprise Account',
        contactPerson: c.contactPerson || c.name || 'Primary Contact',
        email: c.email || 'client@enterprise.com',
        phone: c.phone || '+1 (555) 000-0000',
        industry: c.industry || 'Technology',
        tier: c.tier || 'Enterprise',
        ownerId: c.ownerId || c.owner_id || '',
        status: c.status || 'Active',
        arr: Number(c.arr || 0),
        openDealsCount: c.openDealsCount || c.open_deals_count || 0,
        lastTouchpoint: c.lastTouchpoint || c.last_touchpoint || 'Recent interaction',
        nextFollowup: c.nextFollowup || c.next_followup || 'Next week',
        createdAt: c.createdAt || c.created_at || new Date().toISOString(),
      }));
      setCustomers(mappedList);
    } catch (err: any) {
      console.error('Failed to load customers', err);
      appToast.error(err.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      if (['lead:converted'].includes(event)) {
        loadCustomers();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const list = Array.isArray(customers) ? customers : [];
    const headers = ['Company Name', 'Contact Person', 'Email', 'Phone', 'Industry', 'Tier', 'Status', 'ARR ($)', 'Open Deals Count', 'Last Touchpoint'];
    const rows = list.map(c => [c.companyName || 'Unknown', c.contactPerson || 'Unknown', c.email || 'N/A', c.phone || 'N/A', c.industry || 'Unknown', c.tier || 'N/A', c.status || 'N/A', c.arr || 0, c.openDealsCount || 0, c.lastTouchpoint || 'N/A']);
    exportToExcel('Executive_Customer_Accounts.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const list = Array.isArray(customers) ? customers : [];
    const headers = ['Company', 'Contact', 'Tier', 'Status', 'ARR Value'];
    const rows = list.map(c => [c.companyName || 'Unknown', c.contactPerson || 'Unknown', c.tier || 'N/A', c.status || 'N/A', `$${Number(c.arr || 0).toLocaleString()}`]);
    exportToPdf('Executive Customer Accounts Portfolio', 'Assigned Active & Expansion Client Accounts', headers, rows, 'Executive_Customers.pdf');
  };

  const handleOpen360 = async (id: string) => {
    try {
      setC360Loading(true);
      const data = await executiveApi.getCustomer360(id);
      setSelected360(data);
    } catch (err: any) {
      appToast.error(`Could not load customer 360: ${err.message}`);
    } finally {
      setC360Loading(false);
    }
  };

  const [actionModal, setActionModal] = useState<{
    type: 'task' | 'call' | 'email';
    customer: ExecCustomer;
  } | null>(null);
  const [actionSubmitting, setActionSubmitting] = useState(false);
  const [actionFormData, setActionFormData] = useState({
    title: '',
    subject: '',
    outcome: '',
    priority: 'Medium',
    durationMinutes: 15,
    dueDate: new Date().toISOString().split('T')[0],
  });

  const handleOpenActionModal = (type: 'task' | 'call' | 'email', customer: ExecCustomer) => {
    setActionFormData({
      title: type === 'task' ? `Follow-up with ${customer.companyName}` : '',
      subject: type === 'call' ? `Outreach call with ${customer.contactPerson}` : `Follow-up with ${customer.companyName}`,
      outcome: 'Connected and confirmed requirements',
      priority: 'Medium',
      durationMinutes: 15,
      dueDate: new Date().toISOString().split('T')[0],
    });
    setActionModal({ type, customer });
  };

  const handleActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionModal) return;
    try {
      setActionSubmitting(true);
      const { type, customer } = actionModal;
      if (type === 'task') {
        await executiveApi.logCustomerTask(customer.id, {
          title: actionFormData.title || `Follow up with ${customer.companyName}`,
          dueDate: actionFormData.dueDate,
          priority: actionFormData.priority,
          customerName: customer.companyName,
        });
      } else if (type === 'call') {
        await executiveApi.logCustomerCall(customer.id, {
          subject: actionFormData.subject || `Call with ${customer.companyName}`,
          durationMinutes: Number(actionFormData.durationMinutes) || 15,
          outcome: actionFormData.outcome,
          customerName: customer.companyName,
        });
      } else {
        await executiveApi.logCustomerEmail(customer.id, {
          subject: actionFormData.subject || `Email to ${customer.companyName}`,
          outcome: actionFormData.outcome,
          customerName: customer.companyName,
        });
      }
      setActionModal(null);
      await loadCustomers();
    } catch (err: any) {
      appToast.error(`Action failed: ${err.message}`);
    } finally {
      setActionSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Customer Accounts</Badge>
            <span className="text-xs text-slate-300">&bull; {currentUser?.name || 'Executive'} Portfolio</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Assigned Accounts & Customer 360°
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Contracted accounts under your ownership, ARR contribution, open support tickets, and ongoing expansions.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="neutral"
            size="sm"
            onClick={loadCustomers}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Customer Accounts Cards */}
      {(Array.isArray(customers) ? customers : []).length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark space-y-2">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No active assigned accounts found</p>
          <p className="text-xs text-slate-400">Newly assigned accounts or converted leads will appear in your executive desk.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {(Array.isArray(customers) ? customers : []).map(c => (
            <div
              key={c.id}
              className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm space-y-4 text-xs hover:border-brand-blue/40 transition-all flex flex-col justify-between hover:shadow-lg"
            >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant={c.status === 'Active' ? 'success' : 'warning'} size="xs">
                  {c.status || 'Unknown'}
                </Badge>
                <span className="text-[10px] text-slate-400 font-bold uppercase">{c.tier || 'N/A'}</span>
              </div>

              <div>
                <h4 className="text-base font-bold font-heading text-slate-900 dark:text-white">{c.companyName || 'Unknown Company'}</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">{c.contactPerson || 'Unknown Contact'}</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">ARR Value</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 font-heading text-sm">
                    ${(c.arr || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Industry</span>
                  <span className="text-slate-700 dark:text-slate-300">{c.industry || 'Unknown'}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleOpenActionModal('task', c)}
                  className="flex-1 !bg-indigo-50 !text-indigo-700 !border-indigo-200 hover:!bg-indigo-100 dark:!bg-indigo-950/40 dark:!text-indigo-300 dark:!border-indigo-800/60 font-semibold"
                >
                  Task
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleOpenActionModal('call', c)}
                  className="flex-1 !bg-emerald-50 !text-emerald-700 !border-emerald-200 hover:!bg-emerald-100 dark:!bg-emerald-950/40 dark:!text-emerald-300 dark:!border-emerald-800/60 font-semibold"
                >
                  Call
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleOpenActionModal('email', c)}
                  className="flex-1 !bg-sky-50 !text-sky-700 !border-sky-200 hover:!bg-sky-100 dark:!bg-sky-950/40 dark:!text-sky-300 dark:!border-sky-800/60 font-semibold"
                >
                  Email
                </Button>
              </div>
              <Button
                variant="primary"
                size="sm"
                className="w-full font-semibold"
                onClick={() => handleOpen360(c.id)}
              >
                Inspect 360° Profile &rarr;
              </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 360 Modal */}
      {selected360 && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark rounded-3xl max-w-2xl w-full p-6 space-y-5 border border-slate-200 dark:border-border-dark shadow-2xl max-h-[90vh] overflow-y-auto text-xs animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-border-dark">
              <div>
                <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                  {selected360.customer?.companyName || 'Customer Account'} &bull; 360° Deep Profile
                </h3>
                <p className="text-xs text-slate-500">
                  {selected360.customer?.contactPerson || 'Primary Contact'} &bull; {selected360.customer?.email || 'No email on file'}
                </p>
              </div>
              <button onClick={() => setSelected360(null)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                <div className="text-[10px] uppercase text-slate-400 font-bold">ARR Value</div>
                <div className="text-base font-bold text-emerald-600">${Number(selected360.customer?.arr || 0).toLocaleString()}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                <div className="text-[10px] uppercase text-slate-400 font-bold">Active Deals</div>
                <div className="text-base font-bold text-brand-blue">{selected360.deals?.length || 0} Deals</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                <div className="text-[10px] uppercase text-slate-400 font-bold">Open Tickets</div>
                <div className="text-base font-bold text-purple-600">{selected360.tickets?.length || 0}</div>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-2">Active Commercial Deals</h4>
              <div className="space-y-2">
                {(selected360.deals || []).length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">No active commercial deals for this account.</p>
                ) : (
                  (selected360.deals || []).map(d => (
                    <div key={d.id} className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle flex justify-between">
                      <div>
                        <div className="font-semibold text-slate-800 dark:text-white">{d.title}</div>
                        <div className="text-[11px] text-slate-500">Stage: {d.stage} &bull; Close: {d.expectedClose}</div>
                      </div>
                      <div className="font-bold font-heading text-slate-900 dark:text-white">${Number(d.value || 0).toLocaleString()}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button size="sm" variant="neutral" onClick={() => setSelected360(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Action Modal */}
      {actionModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark rounded-3xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-border-dark shadow-2xl text-xs animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-border-dark">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                {actionModal.type === 'task' ? 'Create Customer Task' :
                 actionModal.type === 'call' ? 'Log Customer Call' : 'Log Email Outreach'}
              </h3>
              <button onClick={() => setActionModal(null)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <form onSubmit={handleActionSubmit} className="space-y-3">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle text-slate-600 dark:text-slate-300">
                Account: <strong>{actionModal.customer.companyName}</strong> ({actionModal.customer.contactPerson})
              </div>

              {actionModal.type === 'task' ? (
                <>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Task Title</label>
                    <input
                      type="text"
                      required
                      value={actionFormData.title}
                      onChange={e => setActionFormData({ ...actionFormData, title: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Priority</label>
                      <select
                        value={actionFormData.priority}
                        onChange={e => setActionFormData({ ...actionFormData, priority: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                      >
                        <option value="Critical">Critical</option>
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Due Date</label>
                      <input
                        type="date"
                        value={actionFormData.dueDate}
                        onChange={e => setActionFormData({ ...actionFormData, dueDate: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Subject</label>
                    <input
                      type="text"
                      required
                      value={actionFormData.subject}
                      onChange={e => setActionFormData({ ...actionFormData, subject: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                    />
                  </div>
                  {actionModal.type === 'call' && (
                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Duration (Minutes)</label>
                      <input
                        type="number"
                        min="1"
                        value={actionFormData.durationMinutes}
                        onChange={e => setActionFormData({ ...actionFormData, durationMinutes: parseInt(e.target.value, 10) || 15 })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Outcome / Notes</label>
                    <input
                      type="text"
                      required
                      value={actionFormData.outcome}
                      onChange={e => setActionFormData({ ...actionFormData, outcome: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                    />
                  </div>
                </>
              )}

              <div className="pt-3 flex justify-end gap-2">
                <Button type="button" variant="neutral" size="sm" onClick={() => setActionModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={actionSubmitting}>
                  {actionSubmitting ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default ExecutiveCustomersPage;
