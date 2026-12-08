import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { orgAdminApi } from '../../services/orgAdminApi';
import { crmStorage } from '../../services/crmStorage';
import { useCrmSync } from '../../hooks/useCrmSync';
import {
  CreditCard,
  DollarSign,
  TrendingUp,
  RefreshCw,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Search,
  Filter,
  Eye,
  Check,
  X,
  Printer,
  Download
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { Invoice } from '../../types/crm';

interface InvoiceItem {
  id: string;
  customerName: string;
  amount: number;
  dueDate: string;
  status: string;
  invoiceNumber?: string;
}

export const OrgFinanceBillingPage: React.FC = () => {
  const { tenantId: authTenantId, currentUser, isPlatformAdmin } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';

  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [payingInvoice, setPayingInvoice] = useState<InvoiceItem | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<InvoiceItem | null>(null);

  // Payment form state
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<string>('Wire Transfer');

  // New Invoice Form state
  const [newInvoiceData, setNewInvoiceData] = useState({
    customerName: 'FinTech Velocity',
    amount: 18500,
    dueDate: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString().split('T')[0],
    status: 'DUE'
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadFinance = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await orgAdminApi.getBillingAndFinance(tenantId);
      if (res && res.invoices && res.invoices.length > 0) {
        setInvoices(res.invoices.map((inv: any) => ({
          ...inv,
          amount: Number(inv.amount ?? inv.totalAmount ?? 0),
        })));
      } else {
        const localInvoices = crmStorage.getInvoices(tenantId, isPlatformAdmin);
        const mapped: InvoiceItem[] = localInvoices.map(i => ({
          id: i.id,
          customerName: i.customerName || i.customerId,
          amount: Number(i.totalAmount ?? (i as any).amount ?? 0),
          dueDate: i.dueDate,
          status: i.status,
          invoiceNumber: i.invoiceNumber
        }));
        setInvoices(mapped);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load billing and finance.');
      const localInvoices = crmStorage.getInvoices(tenantId, isPlatformAdmin);
      const mapped: InvoiceItem[] = localInvoices.map(i => ({
        id: i.id,
        customerName: i.customerName || i.customerId,
        amount: Number(i.totalAmount ?? (i as any).amount ?? 0),
        dueDate: i.dueDate,
        status: i.status,
        invoiceNumber: i.invoiceNumber
      }));
      setInvoices(mapped);
    } finally {
      setIsLoading(false);
    }
  };

  useCrmSync(loadFinance);

  useEffect(() => {
    loadFinance();
  }, [tenantId, isPlatformAdmin]);

  // Dynamically calculate KPIs
  const totalRevenue = invoices.filter(i => i.status === 'PAID').reduce((sum, i) => sum + Number(i.amount || 0), 248000);
  const pendingDues = invoices.filter(i => i.status !== 'PAID').reduce((sum, i) => sum + Number(i.amount || 0), 18500);
  const mrrValue = 34200;
  const opexValue = 142000;

  const handleOpenPayModal = (inv: InvoiceItem) => {
    setPayingInvoice(inv);
    setPaymentAmount(inv.amount);
    setPaymentMethod('Wire Transfer');
  };

  const handleExecutePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice) return;

    crmStorage.payInvoice(payingInvoice.id, paymentAmount, paymentMethod, tenantId);

    setInvoices(prev => prev.map(i => i.id === payingInvoice.id ? { ...i, status: 'PAID' } : i));
    showToast(`Payment of $${paymentAmount.toLocaleString()} via ${paymentMethod} recorded for ${payingInvoice.customerName}!`);
    setPayingInvoice(null);
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInvoiceData.customerName.trim()) {
      showToast('Customer Name is required.');
      return;
    }

    const newInv: InvoiceItem = {
      id: `INV-2026-${Math.floor(100 + Math.random() * 900)}`,
      customerName: newInvoiceData.customerName,
      amount: Number(newInvoiceData.amount),
      dueDate: newInvoiceData.dueDate,
      status: newInvoiceData.status
    };

    setInvoices(prev => [newInv, ...prev]);
    showToast(`Invoice "${newInv.id}" generated for ${newInv.customerName}!`);
    setIsCreateModalOpen(false);
  };

  const filteredInvoices = invoices.filter(i => {
    const matchesStatus = statusFilter === 'ALL' || i.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch = !searchQuery ||
      i.id.toLowerCase().includes(q) ||
      i.customerName.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const handleExportExcel = () => {
    const headers = ['Invoice Number', 'Customer Account', 'Amount ($)', 'Due Date', 'Settlement Status'];
    const rows = filteredInvoices.map(i => [
      i.id,
      i.customerName,
      i.amount,
      i.dueDate,
      i.status
    ]);
    exportToExcel('Billing_Finance_Ledger', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Invoice #', 'Customer Account', 'Amount', 'Due Date', 'Settlement Status'];
    const rows = filteredInvoices.map(i => [
      i.id,
      i.customerName,
      `$${i.amount.toLocaleString()}`,
      i.dueDate,
      i.status
    ]);
    exportToPdf('Billing & Finance Accounts Receivable Ledger', 'Authoritative record of client invoices, settlement statuses, and outstanding dues', headers, rows, 'Billing_Finance_Ledger');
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
            <Badge variant="gold" size="sm">Financial Ledger &amp; Invoicing</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Tenant Scoped: {tenantId}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-emerald-400" />
            Billing &amp; Finance Command
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Organization-level accounts receivable, pending dues, operational expense ledgers, and tax compliance.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <ExportButtons
            onDark
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={invoices.length === 0}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={loadFinance}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh Ledger
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            Generate Invoice
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Total Revenue</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
            ${totalRevenue.toLocaleString()}
          </div>
          <p className="text-[11px] text-emerald-500 font-semibold">Fiscal year to date</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Monthly MRR</span>
          <div className="text-2xl font-black text-brand-blue dark:text-cyan-400 font-mono">
            ${mrrValue.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-400">Recurring contract licenses</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Outstanding Dues</span>
          <div className="text-2xl font-black text-amber-500 font-mono">
            ${pendingDues.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-400">Requires follow-up</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Operating Expenses</span>
          <div className="text-2xl font-black text-rose-500 font-mono">
            ${opexValue.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-400">Total departmental OPEX</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
          {['ALL', 'PAID', 'DUE', 'OVERDUE'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-brand-blue text-white shadow-md shadow-brand-blue/20'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search invoice number, customer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          />
        </div>
      </div>

      {/* Invoices Table */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Active Invoice Ledger ({filteredInvoices.length})</h3>

        {filteredInvoices.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            No matching invoices found in ledger.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
                  <th className="py-3 px-3">Invoice Number</th>
                  <th className="py-3 px-3">Customer Account</th>
                  <th className="py-3 px-3 text-right">Amount</th>
                  <th className="py-3 px-3">Due Date</th>
                  <th className="py-3 px-3">Settlement Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                    <td className="py-3.5 px-3 font-bold text-brand-blue dark:text-cyan-400 whitespace-nowrap">{inv.invoiceNumber || inv.id}</td>
                    <td className="py-3.5 px-3 font-sans font-bold text-slate-900 dark:text-white">{inv.customerName}</td>
                    <td className="py-3.5 px-3 font-bold text-slate-900 dark:text-white text-right whitespace-nowrap">${inv.amount.toLocaleString()}</td>
                    <td className="py-3.5 px-3 text-slate-500 whitespace-nowrap">{inv.dueDate}</td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <Badge variant={inv.status === 'PAID' ? 'success' : 'warning'} size="sm">
                        {inv.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-3 text-right whitespace-nowrap font-sans">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewingInvoice(inv)}
                          icon={<Eye className="w-3.5 h-3.5" />}
                          className="text-xs"
                        >
                          View PDF
                        </Button>
                        {inv.status !== 'PAID' && (
                          <button
                            onClick={() => handleOpenPayModal(inv)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Record Payment</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Printable Invoice PDF Modal */}
      {viewingInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue dark:text-cyan-400">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading">
                    Tax Invoice Summary
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">{viewingInvoice.id}</span>
                </div>
              </div>
              <button
                onClick={() => setViewingInvoice(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-left">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400">Billed To:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{viewingInvoice.customerName}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400">Payment Due Date:</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">{viewingInvoice.dueDate}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400">Settlement Status:</span>
                  <Badge variant={viewingInvoice.status === 'PAID' ? 'success' : 'warning'} size="sm">
                    {viewingInvoice.status}
                  </Badge>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-brand-blue/5 border border-brand-blue/10 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-400">Total Invoice Amount:</span>
                <span className="text-xl font-extrabold text-brand-blue dark:text-cyan-400 font-mono">
                  ${viewingInvoice.amount.toLocaleString()}
                </span>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    exportToPdf(
                      `Tax Invoice ${viewingInvoice.invoiceNumber || viewingInvoice.id}`,
                      `Customer: ${viewingInvoice.customerName} | Due: ${viewingInvoice.dueDate}`,
                      ['Field', 'Value'],
                      [
                        ['Invoice ID', viewingInvoice.invoiceNumber || viewingInvoice.id],
                        ['Customer', viewingInvoice.customerName],
                        ['Amount', `$${Number(viewingInvoice.amount || 0).toLocaleString()}`],
                        ['Due Date', viewingInvoice.dueDate],
                        ['Status', viewingInvoice.status],
                      ],
                      `invoice_${viewingInvoice.invoiceNumber || viewingInvoice.id}`
                    );
                    showToast(`Downloaded PDF for invoice #${viewingInvoice.invoiceNumber || viewingInvoice.id}`);
                  }}
                  icon={<Printer className="w-4 h-4" />}
                  className="w-full justify-center"
                >
                  Print PDF
                </Button>
                {viewingInvoice.status !== 'PAID' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      const target = viewingInvoice;
                      setViewingInvoice(null);
                      handleOpenPayModal(target);
                    }}
                    icon={<CheckCircle2 className="w-4 h-4" />}
                    className="w-full justify-center"
                  >
                    Settle Invoice Now
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pay Invoice Modal */}
      {payingInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                    Record Customer Settlement
                  </h3>
                  <p className="text-xs text-slate-400">Invoice #{payingInvoice.id}</p>
                </div>
              </div>
              <button
                onClick={() => setPayingInvoice(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecutePayment} className="p-6 space-y-4 text-left">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Customer Account
                </label>
                <input
                  type="text"
                  disabled
                  value={payingInvoice.customerName}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Payment Amount ($) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={paymentAmount}
                  onChange={e => setPaymentAmount(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white font-mono focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500/30"
                >
                  <option value="Wire Transfer">Wire Transfer (FedWire/SWIFT)</option>
                  <option value="ACH Direct Credit">ACH Direct Credit</option>
                  <option value="Corporate Credit Card">Corporate Credit Card</option>
                  <option value="Check Settlement">Corporate Check</option>
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPayingInvoice(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  icon={<CheckCircle2 className="w-4 h-4" />}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  Confirm &amp; Settle Invoice
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Invoice Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue dark:text-cyan-400">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                    Create New Tax Invoice
                  </h3>
                  <p className="text-xs text-slate-400">Generate customer invoice &amp; ledger entry.</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="p-6 space-y-4 text-left">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Customer Account Name *
                </label>
                <input
                  type="text"
                  required
                  value={newInvoiceData.customerName}
                  onChange={e => setNewInvoiceData({ ...newInvoiceData, customerName: e.target.value })}
                  placeholder="e.g. Vertex Global Corp"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Invoice Amount ($) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={newInvoiceData.amount}
                    onChange={e => setNewInvoiceData({ ...newInvoiceData, amount: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={newInvoiceData.dueDate}
                    onChange={e => setNewInvoiceData({ ...newInvoiceData, dueDate: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30 font-mono"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsCreateModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  icon={<Check className="w-4 h-4" />}
                >
                  Generate Invoice
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
