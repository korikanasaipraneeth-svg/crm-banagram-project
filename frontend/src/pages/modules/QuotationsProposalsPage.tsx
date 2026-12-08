import React, { useState, useEffect, useCallback } from 'react';
import { authApi } from '../../services/authApi';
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
  X,
  Trash2
} from 'lucide-react';

interface QuoteLineDraft {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  discountPct: number;
  taxPct: number;
}

const emptyLine = (): QuoteLineDraft => ({
  productId: '',
  productName: '',
  quantity: 1,
  unitPrice: 0,
  discountPct: 0,
  taxPct: 18,
});

export const QuotationsProposalsPage: React.FC = () => {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [proposals, setProposals] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New Quote Modal State
  const [newQuoteModal, setNewQuoteModal] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [quoteLines, setQuoteLines] = useState<QuoteLineDraft[]>([emptyLine()]);
  const [validityDays, setValidityDays] = useState(30);
  const [quoteTerms, setQuoteTerms] = useState(
    'Standard enterprise terms: payment net 30 days. Dedicated support engineer included.'
  );

  // Edit Discount Modal State
  const [editDiscountQuote, setEditDiscountQuote] = useState<Quotation | null>(null);
  const [newDiscountPct, setNewDiscountPct] = useState(10);
  const [chatterQuote, setChatterQuote] = useState<Quotation | null>(null);

  const [customersError, setCustomersError] = useState<string | null>(null);

  const fetchAllCustomerAccounts = useCallback(async () => {
    const headers = authApi.getAuthHeaders();
    const endpoints = [
      '/api/v1/customers/accounts',
      '/api/v1/customers',
      '/api/v1/customer-account/accounts',
    ];
    for (const baseEp of endpoints) {
      try {
        const res = await fetch(`${baseEp}?limit=100&page=1`, { headers });
        if (!res.ok) continue;
        const json = await res.json().catch(() => null);
        const firstPage = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json?.accounts)
          ? json.accounts
          : null;
        if (!firstPage) continue;

        let combined = [...firstPage];
        const totalPages = Math.min(5, Math.max(1, Number(json?.totalPages || 1)));
        if (totalPages > 1) {
          const extraPages = await Promise.all(
            Array.from({ length: totalPages - 1 }, (_, i) =>
              fetch(`${baseEp}?limit=100&page=${i + 2}`, { headers })
                .then((r) => (r.ok ? r.json() : null))
                .catch(() => null)
            )
          );
          for (const pg of extraPages) {
            const rows = Array.isArray(pg?.data)
              ? pg.data
              : Array.isArray(pg?.accounts)
              ? pg.accounts
              : [];
            combined.push(...rows);
          }
        }
        const deduped = Array.from(new Map(combined.map((c: any) => [c.id, c])).values());
        deduped.sort((a: any, b: any) =>
          String(a.company || a.name || '').localeCompare(String(b.company || b.name || ''))
        );
        return { rows: deduped, error: null as string | null };
      } catch {
        // try next fallback endpoint
      }
    }
    return { rows: [], error: 'Unable to load customer accounts from server.' };
  }, []);

  const refreshData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setCustomersError(null);
    try {
      const [qRes, pRes, custResult, prodRes] = await Promise.all([
        quotationsApi.list(),
        quotationsApi.listProposals(),
        fetchAllCustomerAccounts(),
        fetch('/api/v1/products', { headers: authApi.getAuthHeaders() })
          .then((r) => (r.ok ? r.json() : { data: [] }))
          .catch(() => ({ data: [] })),
      ]);
      setQuotations(qRes.data || []);
      setProposals(pRes.data || []);
      setCustomers(custResult.rows);
      if (custResult.error) setCustomersError(custResult.error);
      setProducts(Array.isArray(prodRes?.data) ? prodRes.data : []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load quotations from server.');
    } finally {
      setLoading(false);
    }
  }, [fetchAllCustomerAccounts]);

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
    const validLines = quoteLines.filter(l => l.productName.trim() && l.quantity > 0);
    if (!cust) {
      setError('Please select a Customer Account before creating a quotation.');
      return;
    }
    if (validLines.length === 0) {
      setError('Please add at least one valid product line item (quantity > 0).');
      return;
    }

    setError(null);
    try {
      const created = await quotationsApi.create({
        customerId: cust.id,
        customerName: cust.company || cust.name,
        discountPct: validLines[0].discountPct,
        taxPct: validLines[0].taxPct,
        validityDate: new Date(Date.now() + validityDays * 24 * 3600 * 1000).toISOString().split('T')[0],
        status: 'SENT',
        terms: quoteTerms,
        items: validLines.map(l => ({
          productId: l.productId || undefined,
          productName: l.productName,
          quantity: Number(l.quantity),
          unitPrice: Number(l.unitPrice),
          discountPct: Number(l.discountPct),
          taxPct: Number(l.taxPct),
        })),
      });

      await quotationsApi.createProposal({
        quotationId: created.data.id,
        customerId: cust.id,
        customerName: cust.company || cust.name,
        proposedSolution: `Enterprise deployment of ${validLines.map(l => l.productName).join(', ')} with isolated tenant partition.`,
        deliveryTimeline: '2-4 weeks phased rollout.',
        pricingTotal: created.data.finalAmount,
        status: 'SENT',
      });

      await refreshData();
      setQuoteLines([emptyLine()]);
      setSelectedCustomerId('');
      setNewQuoteModal(false);
    } catch (err: any) {
      setError(err?.message || 'Failed to create quotation.');
    }
  };

  const handleConfirmOrder = async (quote: Quotation) => {
    setError(null);
    try {
      await quotationsApi.update(quote.id, { status: 'ACCEPTED' });
      await refreshData();
    } catch (err: any) {
      setError(err?.message || 'Failed to confirm quotation.');
    }
  };

  const draftTotals = quoteLines.reduce(
    (acc, l) => {
      const raw = (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0);
      const afterDisc = raw * (1 - (Number(l.discountPct) || 0) / 100);
      const tax = afterDisc * ((Number(l.taxPct) || 0) / 100);
      acc.untaxed += afterDisc;
      acc.tax += tax;
      acc.total += afterDisc + tax;
      return acc;
    },
    { untaxed: 0, tax: 0, total: 0 }
  );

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
                  {quote.status !== 'ACCEPTED' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleConfirmOrder(quote)}
                      icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                    >
                      Confirm Order
                    </Button>
                  )}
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
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
              Create Enterprise Quotation &amp; Proposal
            </h3>
            <form onSubmit={handleCreateQuotation} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Select Customer Account *</label>
                  <select
                    required
                    value={selectedCustomerId}
                    onChange={e => setSelectedCustomerId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  >
                    <option value="">
                      {loading
                        ? '-- Loading customers... --'
                        : customers.length === 0
                        ? '-- No Customer Accounts Available --'
                        : '-- Choose Customer --'}
                    </option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.company || c.name}</option>
                    ))}
                  </select>
                  {customersError && (
                    <p className="mt-1 text-[10px] text-rose-500">
                      {customersError}{' '}
                      <button type="button" onClick={refreshData} className="underline font-semibold">
                        Retry
                      </button>
                    </p>
                  )}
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

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">Order Lines *</span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    icon={<Plus className="w-3 h-3" />}
                    onClick={() => setQuoteLines(prev => [...prev, emptyLine()])}
                  >
                    Add Line
                  </Button>
                </div>
                <div className="space-y-2">
                  {quoteLines.map((line, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-end p-2.5 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/70 dark:bg-surface-dark-subtle/40">
                      <div className="col-span-12 sm:col-span-4">
                        <label className="text-[10px] font-semibold text-slate-500 block mb-1">Product *</label>
                        <select
                          required
                          value={line.productId}
                          onChange={e => {
                            const prod = products.find(p => p.id === e.target.value);
                            setQuoteLines(prev =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      productId: e.target.value,
                                      productName: prod?.name || '',
                                      unitPrice: Number(prod?.price || 0),
                                    }
                                  : item
                              )
                            );
                          }}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-xs"
                        >
                          <option value="">-- Select Product --</option>
                          {products.map(p => (
                            <option key={p.id} value={p.id}>{p.name} (${Number(p.price || 0).toLocaleString()})</option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-3 sm:col-span-2">
                        <label className="text-[10px] font-semibold text-slate-500 block mb-1">Qty</label>
                        <input
                          type="number"
                          min="1"
                          value={line.quantity}
                          onChange={e => setQuoteLines(prev => prev.map((it, i) => i === idx ? { ...it, quantity: Number(e.target.value) || 1 } : it))}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-xs"
                        />
                      </div>
                      <div className="col-span-3 sm:col-span-2">
                        <label className="text-[10px] font-semibold text-slate-500 block mb-1">Price ($)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={line.unitPrice}
                          onChange={e => setQuoteLines(prev => prev.map((it, i) => i === idx ? { ...it, unitPrice: Number(e.target.value) || 0 } : it))}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-xs"
                        />
                      </div>
                      <div className="col-span-3 sm:col-span-2">
                        <label className="text-[10px] font-semibold text-slate-500 block mb-1">Disc %</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={line.discountPct}
                          onChange={e => setQuoteLines(prev => prev.map((it, i) => i === idx ? { ...it, discountPct: Number(e.target.value) || 0 } : it))}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-xs"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <label className="text-[10px] font-semibold text-slate-500 block mb-1">Tax %</label>
                        <input
                          type="number"
                          min="0"
                          max="50"
                          value={line.taxPct}
                          onChange={e => setQuoteLines(prev => prev.map((it, i) => i === idx ? { ...it, taxPct: Number(e.target.value) || 0 } : it))}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-xs"
                        />
                      </div>
                      <div className="col-span-1 flex justify-end">
                        {quoteLines.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setQuoteLines(prev => prev.filter((_, i) => i !== idx))}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg"
                            aria-label="Remove line"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-surface-dark-subtle p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span>Untaxed: <strong>${draftTotals.untaxed.toFixed(2)}</strong></span>
                <span>Taxes: <strong>${draftTotals.tax.toFixed(2)}</strong></span>
                <span className="text-sm font-extrabold text-brand-blue dark:text-cyan-400">
                  Total: ${draftTotals.total.toFixed(2)}
                </span>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Terms &amp; Conditions</label>
                <textarea
                  rows={2}
                  value={quoteTerms}
                  onChange={e => setQuoteTerms(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button variant="ghost" size="sm" type="button" onClick={() => setNewQuoteModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Generate Quote &amp; Proposal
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
