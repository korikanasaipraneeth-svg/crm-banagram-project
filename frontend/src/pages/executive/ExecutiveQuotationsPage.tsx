import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { executiveApi, ExecQuotation } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { FileText, Plus, DollarSign, Percent, RefreshCw, Send, CheckCircle } from 'lucide-react';

export const ExecutiveQuotationsPage: React.FC = () => {
  const [quotations, setQuotations] = useState<ExecQuotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [liveSynced, setLiveSynced] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    customer: 'FinTech Velocity Inc.',
    totalAmount: 120000,
    discountPct: 10,
    validUntil: '2026-11-30',
  });

  const loadQuotations = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getQuotations();
      setQuotations(data);
    } catch (err) {
      console.error('Failed to load quotations', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuotations();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      if (['quotation:created'].includes(event)) {
        loadQuotations();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const headers = ['Quote #', 'Title', 'Customer', 'Total Amount ($)', 'Discount (%)', 'Status', 'Valid Until', 'Created At'];
    const rows = quotations.map(q => [(q.quoteNumber || 'N/A'), (q.title || 'Untitled'), (q.customer || 'Unknown'), q.totalAmount, (q.discountPct || 0), (q.status || 'Unknown'), (q.validUntil || 'Unknown'), new Date(q.createdAt).toLocaleDateString()]);
    exportToExcel('Executive_Commercial_Quotations.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Quote #', 'Title', 'Customer', 'Amount', 'Discount', 'Status'];
    const rows = quotations.map(q => [(q.quoteNumber || 'N/A'), (q.title || 'Untitled'), (q.customer || 'Unknown'), `$${(q.totalAmount || 0).toLocaleString()}`, `${(q.discountPct || 0)}%`, (q.status || 'Unknown')]);
    exportToPdf('Executive Commercial Quotations & Proposals', 'Commercial Terms & Deal Concession Audit', headers, rows, 'Executive_Quotations.pdf');
  };

  const handleCreateQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await executiveApi.createQuotation(formData);
      setShowCreateModal(false);
      await loadQuotations();
    } catch (err: any) {
      appToast.error(`Failed to create quote: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Commercial Proposals</Badge>
            <span className="text-xs text-slate-300">&bull; Quotation Workflow</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Quotations & Formal Commercial Proposals
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Draft proposals, request discount approvals (discretionary limit &lt;=15%), and track client acceptance.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="premium"
            size="sm"
            onClick={() => setShowCreateModal(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            Create Quotation
          </Button>
          <Button
            variant="neutral"
            size="sm"
            onClick={loadQuotations}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Quotations Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-border-dark">
          <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
            Active Quotes & Proposals ({quotations.length})
          </h3>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/50">
            Max Rep Discretionary Discount: 15%
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark text-[11px] font-bold uppercase text-slate-400">
                <th className="pb-3">Quote #</th>
                <th className="pb-3">Title / Description</th>
                <th className="pb-3">Customer Account</th>
                <th className="pb-3">Amount</th>
                <th className="pb-3">Discount</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Valid Until</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {quotations.map(q => (
                <tr key={q.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors">
                  <td className="py-3.5 font-mono font-bold text-slate-900 dark:text-white">{(q.quoteNumber || 'N/A')}</td>
                  <td className="py-3.5">
                    <div className="font-semibold text-slate-900 dark:text-white">{(q.title || 'Untitled')}</div>
                    <div className="text-[11px] text-slate-400">Created: {new Date(q.createdAt).toLocaleDateString()}</div>
                  </td>
                  <td className="py-3.5 font-medium text-slate-700 dark:text-slate-300">{(q.customer || 'Unknown')}</td>
                  <td className="py-3.5 font-bold font-heading text-slate-900 dark:text-white text-sm">
                    ${(q.totalAmount || 0).toLocaleString()}
                  </td>
                  <td className="py-3.5">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold text-[10px]">
                      {(q.discountPct || 0)}% Off
                    </span>
                  </td>
                  <td className="py-3.5">
                    <Badge variant={(q.status || 'Unknown') === 'Approved' ? 'success' : (q.status || 'Unknown') === 'Under Review' ? 'warning' : 'info'} size="sm">
                      {(q.status || 'Unknown')}
                    </Badge>
                  </td>
                  <td className="py-3.5 text-slate-500">{(q.validUntil || 'Unknown')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Quote Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark rounded-3xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-border-dark shadow-2xl text-xs animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-border-dark">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Create New Quotation</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <form onSubmit={handleCreateQuote} className="space-y-3">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Proposal Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Enterprise CRM Cloud Suite - 2 Year"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Target Account</label>
                <input
                  type="text"
                  required
                  value={formData.customer}
                  onChange={e => setFormData({ ...formData, customer: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Total Amount ($)</label>
                  <input
                    type="number"
                    required
                    value={formData.totalAmount}
                    onChange={e => setFormData({ ...formData, totalAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Discount (%)</label>
                  <input
                    type="number"
                    max={15}
                    min={0}
                    value={formData.discountPct}
                    onChange={e => setFormData({ ...formData, discountPct: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Valid Until</label>
                <input
                  type="date"
                  value={formData.validUntil}
                  onChange={e => setFormData({ ...formData, validUntil: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <Button type="button" variant="neutral" size="sm" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Submit Proposal
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default ExecutiveQuotationsPage;

