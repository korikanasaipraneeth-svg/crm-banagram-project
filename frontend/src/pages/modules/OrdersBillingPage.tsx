import React, { useState, useEffect, useCallback } from 'react';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToPdf } from '../../utils/exportUtils';
import {
  CheckCircle2,
  DollarSign,
  Download,
  FilePlus2,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../../components/common/Button';

interface BillingOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  productName: string;
  finalAmount: number;
  orderStatus: string;
  paymentStatus: string;
}

interface BillingInvoice {
  id: string;
  orderId?: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  invoiceDate: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  status: string;
}

export const OrdersBillingPage: React.FC = () => {
  const [orders, setOrders] = useState<BillingOrder[]>([]);
  const [invoices, setInvoices] = useState<BillingInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [oRes, iRes] = await Promise.all([
        fetch('/api/v1/orders', { headers: authApi.getAuthHeaders() }),
        fetch('/api/v1/invoices', { headers: authApi.getAuthHeaders() }),
      ]);
      const [oJson, iJson] = await Promise.all([
        oRes.json().catch(() => ({})),
        iRes.json().catch(() => ({})),
      ]);
      if (!oRes.ok) throw new Error(oJson.error || oJson.message || 'Failed to load orders.');
      if (!iRes.ok) throw new Error(iJson.error || iJson.message || 'Failed to load invoices.');

      const rawOrders = Array.isArray(oJson.data) ? oJson.data : [];
      const rawInvoices = Array.isArray(iJson.data) ? iJson.data : [];

      setOrders(
        rawOrders.map((o: any) => ({
          id: o.id,
          orderNumber: o.orderNumber || o.order_number || o.id,
          customerId: o.customerId || o.customer_id || '',
          customerName: o.customerName || o.customer_name || o.customerId || 'Customer',
          productName: o.productName || o.product_name || 'Enterprise Subscription',
          finalAmount: Number(o.finalAmount ?? o.total_amount ?? o.amount ?? 0),
          orderStatus: o.orderStatus || o.status || 'Confirmed',
          paymentStatus: o.paymentStatus || o.payment_status || 'Pending',
        }))
      );

      setInvoices(
        rawInvoices.map((inv: any) => {
          const total = Number(inv.totalAmount ?? inv.amount ?? 0);
          const normStatus = String(inv.status || 'UNPAID').toUpperCase();
          const paid = Number(inv.paidAmount ?? (normStatus === 'PAID' ? total : 0));
          return {
            id: inv.id,
            orderId: inv.orderId || inv.order_id,
            invoiceNumber: inv.invoiceNumber || inv.invoice_number || inv.id,
            customerId: inv.customerId || inv.customer_id || '',
            customerName: inv.customerName || inv.customer_name || inv.customerId || 'Customer',
            invoiceDate: inv.invoiceDate
              ? String(inv.invoiceDate).slice(0, 10)
              : inv.created_at
              ? new Date(inv.created_at).toISOString().slice(0, 10)
              : new Date().toISOString().slice(0, 10),
            dueDate: inv.dueDate
              ? String(inv.dueDate).slice(0, 10)
              : inv.due_date
              ? new Date(inv.due_date).toISOString().slice(0, 10)
              : new Date().toISOString().slice(0, 10),
            totalAmount: total,
            paidAmount: paid,
            pendingAmount: Math.max(0, total - paid),
            status: normStatus,
          };
        })
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to load orders and invoices.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const handleCreateInvoiceFromOrder = async (order: BillingOrder) => {
    setBusyId(order.id);
    try {
      const res = await fetch('/api/v1/invoices', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({
          orderId: order.id,
          customerId: order.customerId,
          amount: order.finalAmount,
          status: 'Unpaid',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.error || json.message || 'Failed to create invoice.');
      }
      appToast.success(`Invoice created for order ${order.orderNumber}.`);
      await refreshData();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to create invoice.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePayInvoice = async (invoiceId: string, amount: number) => {
    setBusyId(invoiceId);
    try {
      const res = await fetch(`/api/v1/invoices/${encodeURIComponent(invoiceId)}/pay`, {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({ amount, method: 'Wire Transfer' }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.error || json.message || 'Failed to record payment.');
      }
      appToast.success('Invoice payment recorded.');
      await refreshData();
    } catch (err: any) {
      appToast.error(err?.message || 'Payment failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadInvoicePdf = (inv: BillingInvoice) => {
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
          <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={refreshData}>
            Refresh
          </Button>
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

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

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
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {loading ? (
                <tr><td colSpan={7} className="py-6 px-4 text-center text-slate-500">Loading orders...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={7} className="py-6 px-4 text-center text-slate-500">No purchase orders yet.</td></tr>
              ) : orders.map(order => {
                const hasInvoice = invoices.some(inv => inv.orderId === order.id);
                return (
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
                  <td className="py-3.5 px-4 text-right">
                    {!hasInvoice ? (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handleCreateInvoiceFromOrder(order)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-blue hover:bg-blue-700 text-white text-[11px] font-semibold transition-colors disabled:opacity-50"
                      >
                        <FilePlus2 className="w-3.5 h-3.5" />
                        <span>{busyId === order.id ? 'Creating...' : 'Create Invoice'}</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">Invoiced</span>
                    )}
                  </td>
                </tr>
              );})}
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
