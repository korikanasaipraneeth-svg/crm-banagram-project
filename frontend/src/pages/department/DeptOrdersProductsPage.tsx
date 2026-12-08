import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { departmentApi } from '../../services/departmentApi';
import {
  ShoppingCart,
  Boxes,
  RefreshCw,
  Search,
  DollarSign,
  PackageCheck,
  Clock,
  CheckCircle2
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { CreateOrderModal } from '../../components/crm/CreateOrderModal';

export const DeptOrdersProductsPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [data, setData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'ORDERS' | 'PRODUCTS'>('ORDERS');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await departmentApi.getOrdersAndProducts(deptName, tenantId);
      setData(res);
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [deptName, tenantId]);

  const orders = data?.orders || [];
  const products = data?.products || [];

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
            <Badge variant="gold" size="sm">Commercial Deliverables</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Department: {deptName}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-blue-400" />
            Orders &amp; Product Solutions
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Manage customer purchase fulfillment, product license books, and department commercial delivery status.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-white/10 backdrop-blur-sm rounded-xl p-1 border border-white/25 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('ORDERS')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                activeTab === 'ORDERS' ? 'bg-brand-blue text-white shadow-sm' : 'text-slate-200 hover:text-white hover:bg-white/10'
              }`}
            >
              Orders ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('PRODUCTS')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                activeTab === 'PRODUCTS' ? 'bg-brand-blue text-white shadow-sm' : 'text-slate-200 hover:text-white hover:bg-white/10'
              }`}
            >
              Products ({products.length})
            </button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={loadData}
            disabled={isLoading}
            className="text-white hover:bg-white/15 border border-white/25 backdrop-blur-sm"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsOrderModalOpen(true)}
            icon={<ShoppingCart className="w-3.5 h-3.5" />}
          >
            New Order
          </Button>
        </div>
      </div>

      {activeTab === 'ORDERS' ? (
        /* Orders Table */
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
            <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Order ID &amp; Customer</th>
                <th className="py-3 px-4">Offering / Product</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Fulfillment Status</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {(orders || []).map((o: any) => (
                <tr key={o.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                    <div>{o.orderNumber || o.id}</div>
                    <div className="text-[11px] text-slate-400 font-normal">{o.customerName}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-medium">
                    {o.productName}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    ${o.amount?.toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant={o.status === 'DELIVERED' ? 'success' : 'info'} size="sm">
                      {o.status}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-600 dark:text-slate-300">
                    {o.paymentStatus}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-400 text-[11px]">
                    {new Date(o.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      ) : (
        /* Products Grid */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(products || []).map((p: any) => (
            <div
              key={p.id}
              className="p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">{p.name}</h3>
                  <span className="text-xs text-slate-400 font-mono">SKU: {p.sku}</span>
                </div>
                <Badge variant="info" size="sm">{p.category}</Badge>
              </div>
              <p className="text-xs text-slate-500 line-clamp-2">{p.description}</p>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-400">Unit Price</span>
                <span className="text-base font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                  ${p.price?.toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Order Modal */}
      <CreateOrderModal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
        deptName={deptName}
        tenantId={tenantId}
        onOrderCreated={() => {
          showToast('New commercial order successfully processed.');
          loadData();
        }}
      />
    </div>
  );
};
