import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  FileText,
  Plus,
  RefreshCw,
  Search,
  Calendar,
  DollarSign,
  Download,
  Send,
  CheckCircle2,
  CheckCircle,
  X
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const SalesQuotationsPage: React.FC = () => {
  const [quotations, setQuotations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [editDiscountQuote, setEditDiscountQuote] = useState<any | null>(null);
  const [editDiscountPct, setEditDiscountPct] = useState<number>(5);
  const [updatingDiscount, setUpdatingDiscount] = useState<boolean>(false);

  const [form, setForm] = useState({
    customer: '',
    product: 'Enterprise CRM Core',
    quantity: 50,
    unitPrice: 720,
    discountPct: 5,
    validityDate: '2026-11-30',
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const handleUpdateDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDiscountQuote) return;
    try {
      setUpdatingDiscount(true);
      await salesApi.updateQuotationDiscount(editDiscountQuote.id, editDiscountPct);
      showToast(`Discount updated to ${editDiscountPct}% for ${editDiscountQuote.customer}`);
      setEditDiscountQuote(null);
      loadQuotations();
    } catch (err: any) {
      appToast.error(err.message || 'Failed to update discount');
    } finally {
      setUpdatingDiscount(false);
    }
  };

  const loadQuotations = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getQuotations();
      setQuotations(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuotations();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const subtotal = form.quantity * form.unitPrice;
      const discountTotal = (subtotal * form.discountPct) / 100;
      const totalAmount = subtotal - discountTotal;

      await salesApi.createQuotation({
        customer: form.customer,
        items: [{ id: '1', product: form.product, quantity: form.quantity, unitPrice: form.unitPrice, discountPct: form.discountPct, total: totalAmount }],
        subtotal,
        discountTotal,
        taxTotal: 0,
        totalAmount,
        validityDate: form.validityDate,
      });

      showToast(`Commercial proposal created for ${form.customer}`);
      setIsCreateOpen(false);
      setForm({
        customer: '',
        product: 'Enterprise CRM Core',
        quantity: 50,
        unitPrice: 720,
        discountPct: 5,
        validityDate: '2026-11-30',
      });
      loadQuotations();
    } catch (err: any) {
      appToast.error(err.message || 'Failed to generate quotation');
    }
  };

  const exportExcel = () => {
    const headers = ['Quote #', 'Customer', 'Prepared By', 'Total Amount ($)', 'Discount Total ($)', 'Status', 'Validity Date'];
    const rows = filtered.map((q) => [
      q.quotationNumber,
      q.customer,
      q.owner,
      q.totalAmount,
      q.discountTotal,
      q.status,
      q.validityDate
    ]);
    exportToExcel('Commercial_Quotations_Report.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Quote #', 'Customer', 'Prepared By', 'Total ($)', 'Discount ($)', 'Status'];
    const rows = filtered.map((q) => [
      q.quotationNumber,
      q.customer,
      q.owner,
      `$${q.totalAmount?.toLocaleString()}`,
      `$${q.discountTotal?.toLocaleString()}`,
      q.status
    ]);
    exportToPdf('Quotation Management & Pricing Report', 'Commercial proposals and line-item pricing audit', headers, rows, 'Commercial_Quotations_Report.pdf');
  };

  const filtered = quotations.filter((q) =>
    q.quotationNumber?.toLowerCase().includes(search.toLowerCase()) ||
    q.customer?.toLowerCase().includes(search.toLowerCase()) ||
    q.owner?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-left relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700 text-xs flex items-center gap-2 animate-bounce">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="blue" size="sm">Commercial Proposals</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Quotation Management & Pricing
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Generate formal proposals, line-item pricing breakdowns, customer discount authorizations, and contract validity terms.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadQuotations} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={() => setIsCreateOpen(true)} icon={<Plus className="w-4 h-4" />}>
            Generate Quotation
          </Button>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="p-4 bg-white dark:bg-surface-dark rounded-2xl border border-slate-200 dark:border-border-dark flex items-center gap-3 shadow-sm">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search by quote number, customer, or rep..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full text-xs bg-transparent border-none text-slate-900 dark:text-white focus:outline-none"
        />
      </div>

      {/* Quotations List */}
      <div className="space-y-4">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading quotations...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">No quotations found.</div>
        ) : (
          filtered.map((quote) => (
            <div
              key={quote.id}
              className="p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm space-y-4 text-xs"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-border-dark pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-sm text-brand-blue dark:text-cyan-400">{quote.quotationNumber}</span>
                    <span className="font-extrabold text-base text-slate-900 dark:text-white">{quote.customer}</span>
                    <Badge variant={quote.status === 'APPROVED' ? 'emerald' : quote.status === 'SENT' ? 'blue' : 'amber'} size="sm">
                      {quote.status}
                    </Badge>
                  </div>
                  <div className="text-slate-500">
                    Prepared by: <strong className="text-slate-800 dark:text-slate-200">{quote.owner}</strong> &bull; Valid Until: <span className="font-mono">{quote.validityDate}</span>
                  </div>
                </div>

                <div className="text-right flex flex-col items-end gap-1">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Quotation Value</div>
                  <div className="text-xl font-extrabold font-heading text-slate-900 dark:text-white font-mono">
                    ${quote.totalAmount?.toLocaleString()}
                  </div>
                  <button
                    onClick={() => {
                      setEditDiscountQuote(quote);
                      const currentPct = quote.subtotal > 0 ? Math.round((quote.discountTotal / quote.subtotal) * 100) : (quote.items?.[0]?.discountPct || 5);
                      setEditDiscountPct(currentPct);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 px-2 py-0.5 rounded-lg border border-emerald-500/30 transition-all"
                  >
                    <span>Saved ${quote.discountTotal?.toLocaleString()} ({Math.round((quote.discountTotal / (quote.subtotal || 1)) * 100)}% Disc)</span>
                    <span className="text-[9px] underline ml-1">Edit Discount</span>
                  </button>
                </div>
              </div>

              {/* Line items */}
              <div className="p-3 rounded-xl bg-slate-50/50 dark:bg-surface-dark-subtle/50 space-y-2">
                <div className="font-semibold text-slate-700 dark:text-slate-300 text-[11px] uppercase tracking-wider">
                  Line Items
                </div>
                <div className="divide-y divide-slate-200 dark:divide-border-dark">
                  {quote.items?.map((item: any) => (
                    <div key={item.id} className="py-2 flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">{item.product}</span>
                        <span className="text-slate-400 ml-2">({item.quantity} units @ ${item.unitPrice})</span>
                      </div>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">${item.total?.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Generate Commercial Quotation</h3>
              <button type="button" onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Customer Account</label>
                <input
                  required
                  placeholder="e.g. Apex Cloud Systems"
                  value={form.customer}
                  onChange={(e) => setForm({ ...form, customer: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Product / Package</label>
                <input
                  required
                  value={form.product}
                  onChange={(e) => setForm({ ...form, product: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Quantity</label>
                  <input
                    type="number"
                    required
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1 font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Unit Price ($)</label>
                  <input
                    type="number"
                    required
                    value={form.unitPrice}
                    onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1 font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Discount (%)</label>
                  <input
                    type="number"
                    value={form.discountPct}
                    onChange={(e) => setForm({ ...form, discountPct: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Validity Date</label>
                <input
                  type="date"
                  required
                  value={form.validityDate}
                  onChange={(e) => setForm({ ...form, validityDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1 font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" type="button" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit">
                Create Quotation
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Discount Modal */}
      {editDiscountQuote && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleUpdateDiscount}
            className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Modify Quotation Discount</h3>
              <button type="button" onClick={() => setEditDiscountQuote(null)} className="text-slate-400 hover:text-slate-600 font-bold">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <span className="text-slate-500 font-semibold block">Customer Account:</span>
                <span className="font-bold text-sm text-slate-900 dark:text-white">{editDiscountQuote.customer}</span>
                <span className="text-[11px] text-slate-400 block font-mono">Quote #{editDiscountQuote.quotationNumber}</span>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Discount Percentage (%)</label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  required
                  value={editDiscountPct}
                  onChange={(e) => setEditDiscountPct(Math.max(0, Math.min(50, Number(e.target.value) || 0)))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-mono font-bold text-sm"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle space-y-1 text-[11px]">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal:</span>
                  <span className="font-mono font-semibold">${editDiscountQuote.subtotal?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Calculated Discount ({editDiscountPct}%):</span>
                  <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                    -${Math.round((editDiscountQuote.subtotal || 0) * (editDiscountPct / 100)).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Tax (18% GST):</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                    +${Math.round(((editDiscountQuote.subtotal || 0) - Math.round((editDiscountQuote.subtotal || 0) * (editDiscountPct / 100))) * 0.18).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-border-dark">
                  <span>New Total Amount:</span>
                  <span className="font-mono text-brand-blue dark:text-cyan-400">
                    ${(
                      ((editDiscountQuote.subtotal || 0) - Math.round((editDiscountQuote.subtotal || 0) * (editDiscountPct / 100))) +
                      Math.round(((editDiscountQuote.subtotal || 0) - Math.round((editDiscountQuote.subtotal || 0) * (editDiscountPct / 100))) * 0.18)
                    ).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" type="button" onClick={() => setEditDiscountQuote(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" loading={updatingDiscount}>
                Update & Recalculate
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
