import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { useCrmSync } from '../../hooks/useCrmSync';
import { Order, Invoice } from '../../types/crm';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToPdf } from '../../utils/exportUtils';
import {
  CreditCard,
  ShoppingBag,
  CheckCircle2,
  DollarSign,
  Download,
  Clock,
  Printer
} from 'lucide-react';

export const OrdersBillingPage: React.FC = () => {
  const { tenantId, isPlatformAdmin } = useAuth();
  const [orders, setOrders] = useState<Order[]>(() => crmStorage.getOrders(tenantId, isPlatformAdmin));
  const [invoices, setInvoices] = useState<Invoice[]>(() => crmStorage.getInvoices(tenantId, isPlatformAdmin));

  const refreshData = () => {
    setOrders(crmStorage.getOrders(tenantId, isPlatformAdmin));
    setInvoices(crmStorage.getInvoices(tenantId, isPlatformAdmin));
  };

  useCrmSync(refreshData);

  useEffect(() => {
    refreshData();
  }, [tenantId, isPlatformAdmin]);

  const handlePayInvoice = (invoiceId: string, amount: number) => {
    crmStorage.payInvoice(invoiceId, amount, 'Wire Transfer', tenantId);
    refreshData();
  };

  const handleDownloadInvoicePdf = (inv: Invoice) => {
    exportToPdf(
      `Commercial Tax Invoice #${inv.invoiceNumber}`,
      `Billed To: ${inv.customerName || 'Customer'} | Due Date: ${new Date(inv.dueDate).toLocaleDateString()}`,
      ['Item / Description', 'Status', 'Paid Amount', 'Pending Amount', 'Total Amount'],
      [[
        `Invoice #${inv.invoiceNumber}`,
        inv.status,
        `$${Number(inv.paidAmount || 0).toLocaleString()}`,
        `$${Number(inv.pendingAmount || 0).toLocaleString()}`,
        `$${Number(inv.totalAmount || 0).toLocaleString()}`
      ]],
      `invoice_${inv.invoiceNumber}.pdf`
    );
  };

  const totalRevenue = invoices.reduce((sum, i) => sum + Number(i.paidAmount || 0), 0);

  const invoiceExportHeaders = ['Invoice Number', 'Customer Name', 'Invoice Date', 'Due Date', 'Total Amount ($)', 'Paid Amount ($)', 'Pending Amount ($)', 'Status'];
  const invoiceExportRows = invoices.map(inv => [
    inv.invoiceNumber,
    inv.customerName || inv.customerId,
    inv.invoiceDate,
    inv.dueDate,
    inv.totalAmount,
    inv.paidAmount,
    inv.pendingAmount,
    inv.status,
  ]);

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Orders, Purchases &amp; Billing Invoices
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track purchase orders generated from won deals, fulfillment tracking, and accounts receivable billing records.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons
            title="TENANTHRX CRM — Orders & Invoices Report"
            subtitle="Commercial Purchase Ledger & Accounts Receivable"
            filename="tenanthrx_orders_invoices_report"
            headers={invoiceExportHeaders}
            rows={invoiceExportRows}
          />
          <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2.5">
            <DollarSign className="w-5 h-5 text-emerald-500" />
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400">Total Settled Revenue</div>
              <div className="text-lg font-extrabold font-heading text-emerald-600 dark:text-emerald-400">
                ${totalRevenue.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-border-dark flex items-center justify-between">
          <h3 className="text-sm font-bold font-heading text-slate-900 dark:text-white">
            Customer Purchase Orders ({orders.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                <th className="py-3 px-4">Order Number</th>
                <th className="py-3 px-4">Customer Account</th>
                <th className="py-3 px-4">Product / SKU</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Order Status</th>
                <th className="py-3 px-4">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {orders.map(order => (
                <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/70 transition-colors">
                  <td className="py-3.5 px-4 font-bold font-mono text-slate-900 dark:text-white">
                    {order.orderNumber}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                    {order.customerName}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                    {order.productName}
                  </td>
                  <td className="py-3.5 px-4 font-bold font-heading text-slate-900 dark:text-white">
                    ${Number(order.finalAmount || 0).toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge variant="success" size="sm">
                      {order.orderStatus}
                    </Badge>
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge variant="info" size="sm">
                      {order.paymentStatus}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-border-dark flex items-center justify-between">
          <h3 className="text-sm font-bold font-heading text-slate-900 dark:text-white">
            Accounts Receivable & Invoices ({invoices.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Issue Date</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4">Paid Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {invoices.map(inv => (
                <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/70 transition-colors">
                  <td className="py-3.5 px-4 font-bold font-mono text-slate-900 dark:text-white">
                    {inv.invoiceNumber}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                    {inv.customerName}
                  </td>
                  <td className="py-3.5 px-4 text-slate-500">{inv.invoiceDate}</td>
                  <td className="py-3.5 px-4 text-slate-500">{inv.dueDate}</td>
                  <td className="py-3.5 px-4 font-bold font-heading text-slate-900 dark:text-white">
                    ${inv.totalAmount.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge variant={inv.status === 'PAID' ? 'success' : 'warning'} size="sm">
                      {inv.status}
                    </Badge>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {inv.status !== 'PAID' && (
                        <button
                          onClick={() => handlePayInvoice(inv.id, inv.pendingAmount || inv.totalAmount)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors shadow-2xs"
                          title="Record authoritative customer payment"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Record Payment</span>
                        </button>
                      )}
                      <button
                        onClick={() => handleDownloadInvoicePdf(inv)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-border-dark hover:bg-slate-100 text-slate-600 dark:text-slate-300 text-[11px] font-medium transition-colors"
                        title="Download official PDF invoice"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
