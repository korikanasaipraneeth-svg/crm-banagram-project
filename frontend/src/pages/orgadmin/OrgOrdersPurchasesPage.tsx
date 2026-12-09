import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { orgAdminApi } from '../../services/orgAdminApi';
import { crmStorage } from '../../services/crmStorage';
import { useCrmSync } from '../../hooks/useCrmSync';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import {
  ShoppingCart,
  CheckCircle2,
  Clock,
  RefreshCw,
  DollarSign,
  Package,
  Plus,
  Search,
  Filter,
  Eye,
  Check,
  X,
  CreditCard,
  Building,
  Truck
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { Order } from '../../types/crm';

interface OrderItem {
  id: string;
  customerName: string;
  productName: string;
  amount: number;
  status: string;
  paymentStatus: string;
  createdAt?: string;
  orderNumber?: string;
}

export const OrgOrdersPurchasesPage: React.FC = () => {
  const { tenantId: authTenantId, currentUser, isPlatformAdmin } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const { confirm, ConfirmDialogComponent } = useConfirmDialog();

  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [viewingOrder, setViewingOrder] = useState<OrderItem | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    customerName: 'Vertex Global Corp',
    productName: 'TENANTHRX Enterprise CRM Suite (250 Seats)',
    amount: 135000,
    status: 'FULFILLED',
    paymentStatus: 'PAID'
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadOrders = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await orgAdminApi.getOrdersAndPurchases(tenantId);
      if (res && res.orders && res.orders.length > 0) {
        setOrders(res.orders.map((o: any) => ({
          ...o,
          amount: Number(o.amount ?? o.finalAmount ?? 0),
        })));
      } else {
        const localOrders = crmStorage.getOrders(tenantId, isPlatformAdmin);
        const mapped: OrderItem[] = localOrders.map(o => ({
          id: o.id,
          customerName: o.customerName,
          productName: o.productName,
          amount: Number(o.finalAmount ?? (o as any).amount ?? 0),
          status: o.orderStatus,
          paymentStatus: o.paymentStatus,
          createdAt: o.createdAt,
          orderNumber: o.orderNumber
        }));
        setOrders(mapped);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load orders.');
      const localOrders = crmStorage.getOrders(tenantId, isPlatformAdmin);
      const mapped: OrderItem[] = localOrders.map(o => ({
        id: o.id,
        customerName: o.customerName,
        productName: o.productName,
        amount: Number(o.finalAmount ?? (o as any).amount ?? 0),
        status: o.orderStatus,
        paymentStatus: o.paymentStatus,
        createdAt: o.createdAt,
        orderNumber: o.orderNumber
      }));
      setOrders(mapped);
    } finally {
      setIsLoading(false);
    }
  };

  useCrmSync(loadOrders);

  useEffect(() => {
    loadOrders();
  }, [tenantId, isPlatformAdmin]);

  const totalOrderValue = orders.reduce((sum, o) => sum + Number(o.amount || 0), 0);
  const paidOrderValue = orders.filter(o => o.paymentStatus === 'PAID').reduce((sum, o) => sum + Number(o.amount || 0), 0);
  const pendingFulfillmentValue = Math.max(0, totalOrderValue - paidOrderValue);

  const handleRecordOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerName.trim() || !formData.productName.trim()) {
      showToast('Customer Name and Product Name are required.');
      return;
    }

    const newOrd: OrderItem = {
      id: `ord-${Date.now()}`,
      orderNumber: `ORD-2026-${Math.floor(100 + Math.random() * 900)}`,
      customerName: formData.customerName,
      productName: formData.productName,
      amount: Number(formData.amount),
      status: formData.status,
      paymentStatus: formData.paymentStatus,
      createdAt: new Date().toISOString()
    };

    setOrders(prev => [newOrd, ...prev]);
    showToast(`Order "${newOrd.orderNumber}" recorded for ${newOrd.customerName}!`);
    setIsCreateModalOpen(false);
  };

  const handleToggleFulfillment = async (orderId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'FULFILLED' || currentStatus === 'DELIVERED' ? 'PROCESSING' : 'FULFILLED';
    const targetOrder = orders.find(o => o.id === orderId);
    const confirmed = await confirm({
      title: 'Cross-Verify Fulfillment Status Change',
      description: `Confirm changing fulfillment status for order ${targetOrder?.orderNumber || orderId} (${targetOrder?.customerName || 'Customer'}) from "${currentStatus}" to "${nextStatus}"?`,
      consequence: 'This will update the live order fulfillment state across the ledger.',
      confirmLabel: `Confirm ${nextStatus}`,
      cancelLabel: 'Cancel',
      variant: 'warning',
    });
    if (!confirmed) return;

    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: nextStatus } : o));
    showToast(`Order fulfillment updated to ${nextStatus}.`);
    if (viewingOrder && viewingOrder.id === orderId) {
      setViewingOrder({ ...viewingOrder, status: nextStatus });
    }
  };

  const handleTogglePayment = async (orderId: string, currentPayment: string) => {
    const nextPayment = currentPayment === 'PAID' ? 'PENDING' : 'PAID';
    const targetOrder = orders.find(o => o.id === orderId);
    const confirmed = await confirm({
      title: 'Cross-Verify Payment Status Change',
      description: `Confirm changing payment status for order ${targetOrder?.orderNumber || orderId} ($${(targetOrder?.amount || 0).toLocaleString()}) from "${currentPayment}" to "${nextPayment}"?`,
      consequence: 'This updates the billing & revenue recognition status for this order.',
      confirmLabel: `Confirm ${nextPayment}`,
      cancelLabel: 'Cancel',
      variant: 'warning',
    });
    if (!confirmed) return;

    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, paymentStatus: nextPayment } : o));
    showToast(`Order payment status updated to ${nextPayment}.`);
    if (viewingOrder && viewingOrder.id === orderId) {
      setViewingOrder({ ...viewingOrder, paymentStatus: nextPayment });
    }
  };

  const filteredOrders = orders.filter(o => {
    const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter || o.paymentStatus === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch = !searchQuery ||
      o.id.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.productName.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const handleExportExcel = () => {
    const headers = ['Order ID', 'Customer Name', 'Product / SKU', 'Amount ($)', 'Fulfillment Status', 'Payment Status'];
    const rows = filteredOrders.map(o => [
      o.id,
      o.customerName,
      o.productName,
      o.amount,
      o.status,
      o.paymentStatus
    ]);
    exportToExcel('Customer_Orders_Purchases', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Order ID', 'Customer Account', 'Product / Service', 'Amount', 'Fulfillment', 'Payment'];
    const rows = filteredOrders.map(o => [
      o.id,
      o.customerName,
      o.productName,
      `$${o.amount.toLocaleString()}`,
      o.status,
      o.paymentStatus
    ]);
    exportToPdf('Orders & Customer Purchases Ledger', 'Authoritative list of confirmed client purchase orders, delivery pipelines, and payment status', headers, rows, 'Customer_Orders_Purchases');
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
            <Badge variant="gold" size="sm">Fulfillment &amp; Commerce</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Tenant Scoped: {tenantId}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-blue-400" />
            Orders &amp; Customer Purchases
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Manage client purchase orders, fulfillment statuses, delivery pipelines, and payment reconciliations.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <ExportButtons
            onDark
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={orders.length === 0}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={loadOrders}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh Orders
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            New Order
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2 overflow-hidden">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Total Order Value</span>
          <div className="text-2xl font-black text-brand-blue dark:text-cyan-400 font-mono truncate">
            ${Number(totalOrderValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-slate-400 font-mono">{orders.length} Total Orders</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2 overflow-hidden">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Settled Payments</span>
          <div className="text-2xl font-black text-emerald-500 font-mono truncate">
            ${Number(paidOrderValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-emerald-500 font-semibold">Immediate ledger clearance</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2 overflow-hidden">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Pending Fulfillment</span>
          <div className="text-2xl font-black text-amber-500 font-mono truncate">
            ${Number(pendingFulfillmentValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-slate-400">Processing &amp; delivery stage</p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
          {['ALL', 'FULFILLED', 'DELIVERED', 'PROCESSING', 'PAID', 'PENDING'].map((st) => (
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
            placeholder="Search order ID, customer, SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Customer Orders ({filteredOrders.length})</h3>

        {filteredOrders.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            No matching orders found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
                  <th className="pb-3">Order ID</th>
                  <th className="pb-3">Customer</th>
                  <th className="pb-3">Product / Service</th>
                  <th className="pb-3">Amount</th>
                  <th className="pb-3">Fulfillment</th>
                  <th className="pb-3">Payment</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                {filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                    <td className="py-3.5 font-bold text-brand-blue dark:text-cyan-400">{ord.id}</td>
                    <td className="py-3.5 font-sans font-bold text-slate-900 dark:text-white">{ord.customerName}</td>
                    <td className="py-3.5 font-sans text-slate-600 dark:text-slate-300">{ord.productName}</td>
                    <td className="py-3.5 font-bold text-slate-900 dark:text-white">${ord.amount.toLocaleString()}</td>
                    <td className="py-3.5">
                      <Badge variant={ord.status === 'DELIVERED' || ord.status === 'FULFILLED' ? 'success' : 'info'} size="sm">
                        {ord.status}
                      </Badge>
                    </td>
                    <td className="py-3.5">
                      <button
                        onClick={() => handleTogglePayment(ord.id, ord.paymentStatus)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                          ord.paymentStatus === 'PAID' ? 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20' : 'bg-amber-500/10 text-amber-500 hover:bg-amber-500/20'
                        }`}
                        title="Click to toggle payment status"
                      >
                        {ord.paymentStatus}
                      </button>
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5 font-sans">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewingOrder(ord)}
                          icon={<Eye className="w-3.5 h-3.5" />}
                          className="text-xs"
                        >
                          Details
                        </Button>
                        <button
                          onClick={() => handleToggleFulfillment(ord.id, ord.status)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-brand-blue/10 text-brand-blue dark:text-cyan-400 hover:bg-brand-blue/20"
                        >
                          Toggle Status
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue dark:text-cyan-400">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading">
                    Purchase Order Details
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">{viewingOrder.id}</span>
                </div>
              </div>
              <button
                onClick={() => setViewingOrder(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-left">
              <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Customer Account</span>
                  <span className="font-bold text-slate-900 dark:text-white">{viewingOrder.customerName}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Total Amount</span>
                  <span className="font-extrabold text-brand-blue dark:text-cyan-400 text-sm">${viewingOrder.amount.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Product SKU</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{viewingOrder.productName}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Payment Status</span>
                  <Badge variant={viewingOrder.paymentStatus === 'PAID' ? 'success' : 'warning'} size="sm">
                    {viewingOrder.paymentStatus}
                  </Badge>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleToggleFulfillment(viewingOrder.id, viewingOrder.status)}
                  icon={<Truck className="w-4 h-4" />}
                  className="w-full justify-center"
                >
                  Toggle Fulfillment Status
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleTogglePayment(viewingOrder.id, viewingOrder.paymentStatus)}
                  icon={<CreditCard className="w-4 h-4" />}
                  className="w-full justify-center"
                >
                  Toggle Payment Settlement
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Record Order Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue dark:text-cyan-400">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                    Record Purchase Order
                  </h3>
                  <p className="text-xs text-slate-400">Enter customer details &amp; order value.</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordOrder} className="p-6 space-y-4 text-left">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Customer Account Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.customerName}
                  onChange={e => setFormData({ ...formData, customerName: e.target.value })}
                  placeholder="e.g. Apex Dynamics Inc"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Product / Service SKU *
                </label>
                <input
                  type="text"
                  required
                  value={formData.productName}
                  onChange={e => setFormData({ ...formData, productName: e.target.value })}
                  placeholder="e.g. Enterprise Platform Suite"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Amount ($)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.amount}
                    onChange={e => setFormData({ ...formData, amount: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Fulfillment
                  </label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                  >
                    <option value="FULFILLED">FULFILLED</option>
                    <option value="DELIVERED">DELIVERED</option>
                    <option value="PROCESSING">PROCESSING</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Payment
                  </label>
                  <select
                    value={formData.paymentStatus}
                    onChange={e => setFormData({ ...formData, paymentStatus: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                  >
                    <option value="PAID">PAID</option>
                    <option value="PENDING">PENDING</option>
                  </select>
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
                  Record Order
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Cross-Verification Confirmation Dialog */}
      {ConfirmDialogComponent}
    </div>
  );
};
