import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { Quotation, Proposal, Customer, Product } from '../../types/crm';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import {
  FileText,
  Plus,
  CheckCircle2,
  DollarSign,
  Clock,
  Printer,
  Send,
  Building2,
  ArrowRight
} from 'lucide-react';

export const QuotationsProposalsPage: React.FC = () => {
  const { tenantId, isPlatformAdmin, currentUser } = useAuth();
  const [quotations, setQuotations] = useState<Quotation[]>(() => crmStorage.getQuotations(tenantId, isPlatformAdmin));
  const [proposals, setProposals] = useState<Proposal[]>(() => crmStorage.getProposals(tenantId, isPlatformAdmin));
  const customers = crmStorage.getCustomers(tenantId, isPlatformAdmin);
  const products = crmStorage.getProducts(tenantId, isPlatformAdmin);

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

  const refreshData = () => {
    setQuotations(crmStorage.getQuotations(tenantId, isPlatformAdmin));
    setProposals(crmStorage.getProposals(tenantId, isPlatformAdmin));
  };

  const handleUpdateDiscountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDiscountQuote) return;
    crmStorage.updateQuotationDiscount(editDiscountQuote.id, newDiscountPct);
    refreshData();
    setEditDiscountQuote(null);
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

  const handleCreateQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find(c => c.id === selectedCustomerId);
    const prod = products.find(p => p.id === selectedProductId);
    if (!cust || !prod) return;

    const unitPrice = prod.price;
    const subtotal = unitPrice * quantity;
    const discountAmount = Math.round(subtotal * (discountPct / 100));
    const taxableAmount = subtotal - discountAmount;
    const taxAmount = Math.round(taxableAmount * 0.18);
    const finalAmount = taxableAmount + taxAmount;

    const newQuote = crmStorage.createQuotation({
      tenantId,
      opportunityId: 'opp-201',
      customerId: cust.id,
      customerName: cust.company,
      items: [
        {
          productId: prod.id,
          productName: prod.name,
          quantity,
          unitPrice,
          discount: discountPct,
          tax: 18,
          total: finalAmount,
        }
      ],
      subtotal,
      discountAmount,
      taxAmount,
      finalAmount,
      validityDate: new Date(Date.now() + validityDays * 24 * 3600 * 1000).toISOString().split('T')[0],
      status: 'SENT',
      terms: 'Standard enterprise terms: payment net 30 days. Dedicated support engineer included.',
    });

    // Also auto-generate linked formal Proposal
    crmStorage.createProposal({
      tenantId,
      quoteId: newQuote.id,
      customerId: cust.id,
      customerName: cust.company,
      businessRequirement: `Enterprise deployment of ${prod.name} for ${cust.company}.`,
      proposedSolution: `Cloud deployment with isolated tenant partition and pgvector RAG configuration.`,
      productsSummary: `${quantity}x ${prod.name}`,
      pricingTotal: finalAmount,
      deliveryTimeline: '2-4 weeks phased rollout.',
      termsAndConditions: 'Standard TENANTHRX Enterprise MSA applying TLS 1.3 encryption and SOC2 Type II compliance.',
      status: 'SENT',
    });

    refreshData();
    setNewQuoteModal(false);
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

      {/* Quotations List */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm p-6 space-y-4">
        <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
          Active Commercial Quotations ({quotations.length})
        </h3>

        <div className="space-y-4">
          {quotations.map(quote => (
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

              <div className="pt-2 border-t border-slate-200 dark:border-border-dark flex items-center justify-between">
                <div className="text-[11px] text-slate-500 italic max-w-sm">
                  "{quote.terms}"
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-400 block">Total Final Investment (Incl. Tax):</span>
                  <span className="text-xl font-extrabold font-heading text-brand-blue dark:text-cyan-400">
                    ${quote.finalAmount.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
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
    </div>
  );
};
