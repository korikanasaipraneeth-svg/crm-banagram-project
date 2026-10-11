import React, { useState, useEffect } from 'react';
import { executiveApi, ExecCustomer, ExecCustomer360 } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { Users, Building, Phone, Mail, DollarSign, RefreshCw, ChevronRight } from 'lucide-react';

export const ExecutiveCustomersPage: React.FC = () => {
  const [customers, setCustomers] = useState<ExecCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected360, setSelected360] = useState<ExecCustomer360 | null>(null);
  const [c360Loading, setC360Loading] = useState(false);
  const [liveSynced, setLiveSynced] = useState(false);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getCustomers();
      setCustomers(data);
    } catch (err) {
      console.error('Failed to load customers', err);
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
    const headers = ['Company Name', 'Contact Person', 'Email', 'Phone', 'Industry', 'Tier', 'Status', 'ARR ($)', 'Open Deals Count', 'Last Touchpoint'];
    const rows = customers.map(c => [c.companyName || 'Unknown', c.contactPerson || 'Unknown', c.email || 'N/A', c.phone || 'N/A', c.industry || 'Unknown', c.tier || 'N/A', c.status || 'N/A', c.arr || 0, c.openDealsCount || 0, c.lastTouchpoint || 'N/A']);
    exportToExcel('Executive_Customer_Accounts.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Company', 'Contact', 'Tier', 'Status', 'ARR Value'];
    const rows = customers.map(c => [c.companyName || 'Unknown', c.contactPerson || 'Unknown', c.tier || 'N/A', c.status || 'N/A', `$${(c.arr || 0).toLocaleString()}`]);
    exportToPdf('Executive Customer Accounts Portfolio', 'Assigned Active & Expansion Client Accounts', headers, rows, 'Executive_Customers.pdf');
  };

  const handleOpen360 = async (id: string) => {
    try {
      setC360Loading(true);
      const data = await executiveApi.getCustomer360(id);
      setSelected360(data);
    } catch (err: any) {
      alert(`Could not load customer 360: ${err.message}`);
    } finally {
      setC360Loading(false);
    }
  };

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Customer Accounts</Badge>
            <span className="text-xs text-slate-300">&bull; Liam Cooper Portfolio</span>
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
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {customers.map(c => (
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
                <Button variant="neutral" size="sm" onClick={() => console.log('New Task for', c.companyName)} className="flex-1">Task</Button>
                <Button variant="neutral" size="sm" onClick={() => console.log('Log Call with', c.companyName)} className="flex-1">Call</Button>
                <Button variant="neutral" size="sm" onClick={() => console.log('Send Email to', c.email)} className="flex-1">Email</Button>
              </div>
              <Button
                variant="neutral"
                size="sm"
                className="w-full"
                onClick={() => handleOpen360(c.id)}
              >
                Inspect 360° Profile &rarr;
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* 360 Modal */}
      {selected360 && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark rounded-3xl max-w-2xl w-full p-6 space-y-5 border border-slate-200 dark:border-border-dark shadow-2xl max-h-[90vh] overflow-y-auto text-xs animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-border-dark">
              <div>
                <h3 className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                  {selected360.customer.companyName} &bull; 360° Deep Profile
                </h3>
                <p className="text-xs text-slate-500">{selected360.customer.contactPerson} &bull; {selected360.customer.email}</p>
              </div>
              <button onClick={() => setSelected360(null)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                <div className="text-[10px] uppercase text-slate-400 font-bold">ARR Value</div>
                <div className="text-base font-bold text-emerald-600">${selected360.customer.arr.toLocaleString()}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                <div className="text-[10px] uppercase text-slate-400 font-bold">Active Deals</div>
                <div className="text-base font-bold text-brand-blue">{selected360.deals.length} Deals</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                <div className="text-[10px] uppercase text-slate-400 font-bold">Open Tickets</div>
                <div className="text-base font-bold text-purple-600">{selected360.tickets.length}</div>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-2">Active Commercial Deals</h4>
              <div className="space-y-2">
                {selected360.deals.map(d => (
                  <div key={d.id} className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle flex justify-between">
                    <div>
                      <div className="font-semibold text-slate-800 dark:text-white">{d.title}</div>
                      <div className="text-[11px] text-slate-500">Stage: {d.stage} &bull; Close: {d.expectedClose}</div>
                    </div>
                    <div className="font-bold font-heading text-slate-900 dark:text-white">${d.value.toLocaleString()}</div>
                  </div>
                ))}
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
    </div>
  );
};
export default ExecutiveCustomersPage;
