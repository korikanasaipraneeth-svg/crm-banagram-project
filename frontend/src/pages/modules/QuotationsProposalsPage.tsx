import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { realtimeClient } from '../../services/realtimeClient';
import { quotationsApi } from '../../services/phase2Api';
import { Quotation } from '../../types/crm';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { RecordChatter } from '../../components/chatter/RecordChatter';
import { ActivityPanel } from '../../components/activities/ActivityPanel';
import {
  FileText,
  Plus,
  CheckCircle2,
  DollarSign,
  Clock,
  Printer,
  Send,
  Building2,
  ArrowRight,
  MessageSquare,
  X
} from 'lucide-react';

export const QuotationsProposalsPage: React.FC = () => {
  const { tenantId, isPlatformAdmin } = useAuth();
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [proposals, setProposals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const customers = crmStorage.getCustomers(tenantId, isPlatformAdmin);
  const products = crmStorage.getProducts(tenantId, isPlatformAdmin);
  const legacyQuotes = crmStorage.getQuotations(tenantId, isPlatformAdmin);

  // New Quote Modal State
  const [newQuoteModal, setNewQuoteModal] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [discountPct, setDiscountPct] = useState(10);
  const [validityDays, setValidityDays] = useState(30);

  // Edit Discount Modal State
  const [editDiscountQuote, setEditDiscountQuote] = useState<Quotation | null>(null);
  const [newDiscountPct, setNewDiscountPct] = useState(10);
  const [chatterQuote, setChatterQuote] = useState<Quotation | null>(null);

  const refreshData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [qRes, pRes] = await Promise.all([quotationsApi.list(), quotationsApi.listProposals()]);
      setQuotations(qRes.data || []);
      setProposals(pRes.data || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load quotations from server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  useEffect(() => {
    const u1 = realtimeClient.on('QUOTATION_CREATED', () => refreshData());
    const u2 = realtimeClient.on('QUOTATION_UPDATED', () => refreshData());
    return () => {
      u1();
      u2();
    };
  }, [refreshData]);

  const handleUpdateDiscountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDiscountQuote) return;
    setError(null);
    try {
      await quotationsApi.update(editDiscountQuote.id, { discountPct: newDiscountPct });
      await refreshData();
      setEditDiscountQuote(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to update discount.');
    }
  };

  const handleExportExcel = () => {
    const headers = ['Quote ID', 'Customer Name', 'Subtotal ($)', 'Discount ($)', 'Tax ($)', 'Final Amount ($)', 'Status', 'Validity Date', 'Created At'];
    const rows = quotations.map(q => [
      q.id,
      q.customerName,
      q.subtotal,
      q.discountAmount,
      q.taxAmount,
      q.finalAmount,
      q.status,
      q.validityDate,
      new Date(q.createdAt).toLocaleDateString()
    ]);
    exportToExcel('Quotations_Proposals_Report', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Quote ID', 'Customer Name', 'Subtotal ($)', 'Discount ($)', 'Final Amount ($)', 'Status', 'Validity Date'];
    const rows = quotations.map(q => [
      q.id,
      q.customerName,
      `$${q.subtotal.toLocaleString()}`,
      `$${q.discountAmount.toLocaleString()}`,
      `$${q.finalAmount.toLocaleString()}`,
      q.status,
      q.validityDate
    ]);
    exportToPdf('Commercial Quotations & Proposals Summary', 'Official Commercial Quotes, Line-item Discounts & Tax Breakdown', headers, rows, 'Quotations_Proposals_Report');
  };

  const handleCreateQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find(c => c.id === selectedCustomerId);
    const prod = products.find(p => p.id === selectedProductId);
    if (!cust || !prod) return;

    setError(null);
    try {
      const created = await quotationsApi.create({
        customerId: cust.id,
        customerName: cust.company,
        discountPct,
        taxPct: 18,
        validityDate: new Date(Date.now() + validityDays * 24 * 3600 * 1000).toISOString().split('T')[0],
        status: 'SENT',
        terms: 'Standard enterprise terms: payment net 30 days. Dedicated support engineer included.',
        items: [
          {
            productId: prod.id,
            productName: prod.name,
            quantity,
            unitPrice: prod.price,
            discountPct,
            taxPct: 18,
          },
        ],
      });

      await quotationsApi.createProposal({
        quotationId: created.data.id,
        customerId: cust.id,
        customerName: cust.company,
        proposedSolution: `Enterprise deployment of ${prod.name} with isolated tenant partition.`,
        deliveryTimeline: '2-4 weeks phased rollout.',
        pricingTotal: created.data.finalAmount,
        status: 'SENT',
      });

      await refreshData();
      setNewQuoteModal(false);
    } catch (err: any) {
      setError(err?.message || 'Failed to create quotation.');
    }
  };

  const handleImportLegacy = async () => {
    if (legacyQuotes.length === 0 || importing) return;
    setImporting(true);
    setError(null);
    try {
      const payload = legacyQuotes.map((q) => ({
        id: q.id,
        opportunityId: q.opportunityId,
        customerId: q.customerId,
        customerName: q.customerName,
        discountPct: q.subtotal > 0 ? Math.round((q.discountAmount / q.subtotal) * 100) : 0,
        taxPct: 18,
        validityDate: q.validityDate,
        status: q.status,
        terms: q.terms,
        items: (q.items || []).map((it) => ({
          productId: it.productId,
          productName: it.productName,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          discountPct: it.discount,
          taxPct: it.tax,
        })),
      }));
      await quotationsApi.importLegacy(payload);
      await refreshData();
    } catch (err: any) {
      setError(err?.message || 'Failed to import legacy quotations.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Commercial Quotations & Proposals
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Generate line-item quotes with discount thresholds, automatic 18% GST/Tax calculation, and delivery proposals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {legacyQuotes.length > 0 && quotations.length === 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleImportLegacy}
              disabled={importing}
            >
              {importing ? 'Importing...' : `Import Local Quotes (${legacyQuotes.length})`}
            </Button>
          )}
          <ExportButtons
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={quotations.length === 0}
          />
          <Button
            variant="primary"
            size="sm"
            onClick={() => setNewQuoteModal(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            Create New Quotation
          </Button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Quotations List */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm p-6 space-y-4">
        <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
          Active Commercial Quotations ({quotations.length})
        </h3>

        <div className="space-y-4">
          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading quotations...</div>
          ) : quotations.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              No quotations yet. Create a quotation or import existing local quotes.
            </div>
          ) : (
            quotations.map(quote => (
            <div
              key={quote.id}
              className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/50 space-y-3 text-xs"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                    Quotation #{quote.quoteNumber}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Account: <strong className="text-slate-700 dark:text-slate-300">{quote.customerName}</strong> &bull; Valid Until: {quote.validityDate}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditDiscountQuote(quote);
                      setNewDiscountPct(quote.items?.[0]?.discount || 10);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-500/30 text-[11px] transition-all flex items-center gap-1"
                  >
                    <span>{quote.items?.[0]?.discount || 10}% Discount</span>
                    <span className="text-[9px] underline">(Edit)</span>
                  </button>
                  <Badge variant={quote.status === 'ACCEPTED' ? 'success' : 'info'} size="md">
                    {quote.status}
                  </Badge>
                </div>
              </div>

              {/* Items */}
              <div className="divide-y divide-slate-200 dark:divide-border-dark">
                {(quote.items || []).map((item, i) => (
                  <div key={i} className="py-2 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{item.productName}</span>
                      <span className="text-slate-500 ml-2">Qty: {item.quantity} &bull; Unit: ${Number(item.unitPrice || 0).toLocaleString()} &bull; Disc: {item.discount}% &bull; Tax: {item.tax}%</span>
                    </div>
                    <span className="font-bold font-heading text-slate-900 dark:text-white">
                      ${Number(item.total || 0).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-border-dark flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] text-slate-500 italic max-w-sm">
                  "{quote.terms}"
                </div>
                <div className="flex items-center gap-4">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setChatterQuote(quote)}
                    icon={<MessageSquare className="w-3.5 h-3.5" />}
                  >
                    Chatter &amp; Tasks
                  </Button>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-400 block">Total Final Investment (Incl. Tax):</span>
                    <span className="text-xl font-extrabold font-heading text-brand-blue dark:text-cyan-400">
                      ${quote.finalAmount.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )))}
        </div>
      </div>

      {/* Proposals List */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm p-6 space-y-4">
        <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
          Formal Enterprise Proposals ({proposals.length})
        </h3>
        <div className="space-y-3 text-xs">
          {proposals.map(prop => (
            <div key={prop.id} className="p-4 rounded-xl border border-slate-100 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-900 dark:text-white">{prop.proposalNumber} — {prop.customerName}</div>
                <div className="text-slate-500 text-[11px] mt-0.5">{prop.proposedSolution}</div>
                <div className="text-slate-400 text-[10px] mt-1">Timeline: {prop.deliveryTimeline} &bull; Pricing: ${prop.pricingTotal.toLocaleString()}</div>
              </div>
              <Badge variant="info" size="sm">{prop.status}</Badge>
            </div>
          ))}
        </div>
      </div>

      {/* New Quotation Modal */}
      {newQuoteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
              Create Enterprise Quotation & Proposal
            </h3>
            <form onSubmit={handleCreateQuotation} className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Select Customer Account *</label>
                <select
                  required
                  value={selectedCustomerId}
                  onChange={e => setSelectedCustomerId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                >
                  <option value="">-- Choose Customer --</option>
                  {(customers || []).map(c => (
                    <option key={c.id} value={c.id}>{c.company} ({c.name})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Select Product SKU *</label>
                <select
                  required
                  value={selectedProductId}
                  onChange={e => setSelectedProductId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                >
                  <option value="">-- Choose Product SKU --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} — ${p.price.toLocaleString()}/yr</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={e => setQuantity(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Discount %</label>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    value={discountPct}
                    onChange={e => setDiscountPct(parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Validity (Days)</label>
                  <input
                    type="number"
                    min="7"
                    value={validityDays}
                    onChange={e => setValidityDays(parseInt(e.target.value) || 30)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button variant="ghost" size="sm" type="button" onClick={() => setNewQuoteModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Generate Quote & Proposal
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Discount Modal */}
      {editDiscountQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Update Quotation Discount
              </h3>
              <button onClick={() => setEditDiscountQuote(null)} className="text-slate-400 hover:text-slate-600 font-bold">&times;</button>
            </div>
            <form onSubmit={handleUpdateDiscountSubmit} className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  Customer Account: <strong className="text-slate-800 dark:text-white">{editDiscountQuote.customerName}</strong>
                </label>
                <div className="text-slate-500 text-[11px] mb-2">
                  Quote #{editDiscountQuote.quoteNumber} &bull; Current Subtotal: ${editDiscountQuote.subtotal.toLocaleString()}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">New Discount Percentage (%)</label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  required
                  value={newDiscountPct}
                  onChange={e => setNewDiscountPct(Math.max(0, Math.min(50, Number(e.target.value) || 0)))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white font-mono font-bold text-sm focus:outline-none focus:ring-1 focus:ring-brand-blue"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle space-y-1 text-[11px]">
                <div className="flex justify-between text-slate-500">
                  <span>Calculated Discount:</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    -${Math.round(editDiscountQuote.subtotal * (newDiscountPct / 100)).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Tax (18% GST):</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    +${Math.round((editDiscountQuote.subtotal - Math.round(editDiscountQuote.subtotal * (newDiscountPct / 100))) * 0.18).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-border-dark">
                  <span>New Total Amount:</span>
                  <span className="text-brand-blue dark:text-cyan-400">
                    ${(
                      (editDiscountQuote.subtotal - Math.round(editDiscountQuote.subtotal * (newDiscountPct / 100))) +
                      Math.round((editDiscountQuote.subtotal - Math.round(editDiscountQuote.subtotal * (newDiscountPct / 100))) * 0.18)
                    ).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button variant="ghost" size="sm" type="button" onClick={() => setEditDiscountQuote(null)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Save & Recalculate Quote
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {chatterQuote && (
        <div role="dialog" aria-modal="true" aria-labelledby="quote-drawer-title" className="fixed inset-0 z-50 flex justify-end bg-slate-950/50">
          <div className="w-full max-w-2xl h-full overflow-y-auto bg-[#F8FAFC] dark:bg-[#07111F] border-l border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h2 id="quote-drawer-title" className="text-lg font-bold text-slate-900 dark:text-white">
                  Quotation {chatterQuote.id} — {chatterQuote.customerName}
                </h2>
                <p className="text-xs text-slate-500">
                  Status: {chatterQuote.status} • Total: ${chatterQuote.finalAmount.toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setChatterQuote(null)}
                aria-label="Close quotation drawer"
                className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ActivityPanel entityType="quotation" entityId={chatterQuote.id} title="Quotation Activities" />
            <RecordChatter entityType="quotation" entityId={chatterQuote.id} title="Quotation Chatter" />
          </div>
        </div>
      )}
    </div>
  );
};
