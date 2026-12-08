import React, { useCallback, useEffect, useState } from 'react';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  CheckCircle2,
  PackageCheck,
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from 'lucide-react';

interface VendorItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  paymentTerms: string;
  status: string;
}

interface PurchaseOrder {
  id: string;
  poNumber: string;
  vendorId: string;
  vendorName: string;
  status: 'DRAFT' | 'CONFIRMED' | 'RECEIVED' | 'CANCELLED';
  totalAmount: number;
  expectedDate: string;
  notes: string;
  items: Array<{
    id?: string;
    productId?: string;
    productName: string;
    quantity: number;
    unitCost: number;
    lineTotal: number;
  }>;
}

interface POLineDraft {
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number;
}

const emptyPOLine = (): POLineDraft => ({
  productId: '',
  productName: '',
  quantity: 10,
  unitCost: 0,
});

export const PurchasePage: React.FC = () => {
  const [tab, setTab] = useState<'orders' | 'vendors'>('orders');
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [vendors, setVendors] = useState<VendorItem[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [showPOModal, setShowPOModal] = useState(false);
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [expectedDate, setExpectedDate] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [poNotes, setPoNotes] = useState('');
  const [poLines, setPoLines] = useState<POLineDraft[]>([emptyPOLine()]);

  const [showVendorModal, setShowVendorModal] = useState(false);
  const [vendorForm, setVendorForm] = useState({
    name: '',
    email: '',
    phone: '',
    paymentTerms: 'Net 30',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [poRes, vRes, pRes] = await Promise.all([
        fetch('/api/v1/purchase/orders', { headers: authApi.getAuthHeaders() }),
        fetch('/api/v1/purchase/vendors?activeOnly=true', { headers: authApi.getAuthHeaders() }),
        fetch('/api/v1/products', { headers: authApi.getAuthHeaders() }),
      ]);
      const [poJson, vJson, pJson] = await Promise.all([
        poRes.json().catch(() => ({})),
        vRes.json().catch(() => ({})),
        pRes.json().catch(() => ({})),
      ]);
      if (!poRes.ok) throw new Error(poJson.message || poJson.error || 'Failed to load purchase orders.');
      if (!vRes.ok) throw new Error(vJson.message || vJson.error || 'Failed to load vendors.');
      if (!pRes.ok) throw new Error(pJson.message || pJson.error || 'Failed to load products.');

      setOrders(Array.isArray(poJson.data) ? poJson.data : []);
      setVendors(Array.isArray(vJson.data) ? vJson.data : []);
      setProducts(Array.isArray(pJson.data) ? pJson.data : []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load purchase module.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = vendorForm.name.trim();
    if (!trimmedName) {
      appToast.error('Vendor name is required.');
      return;
    }
    try {
      const res = await fetch('/api/v1/purchase/vendors', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({ ...vendorForm, name: trimmedName }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || json.error || 'Failed to create vendor.');
      appToast.success('Vendor created.');
      setShowVendorModal(false);
      setVendorForm({ name: '', email: '', phone: '', paymentTerms: 'Net 30' });
      await loadAll();
      if (json.data?.id) {
        setSelectedVendorId(json.data.id);
      }
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to create vendor.');
    }
  };

  const handleCreatePO = async (e: React.FormEvent) => {
    e.preventDefault();
    const validLines = poLines.filter((l) => l.productName.trim() && l.quantity > 0);
    if (!selectedVendorId) {
      appToast.error('Please select a vendor for this Purchase Order.');
      return;
    }
    if (validLines.length === 0) {
      appToast.error('Please select at least one product SKU with quantity > 0.');
      return;
    }
    try {
      const res = await fetch('/api/v1/purchase/orders', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({
          vendorId: selectedVendorId,
          expectedDate,
          notes: poNotes,
          items: validLines,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || json.error || 'Failed to create PO.');
      appToast.success('Purchase Order created.');
      setShowPOModal(false);
      setSelectedVendorId('');
      setPoNotes('');
      setPoLines([emptyPOLine()]);
      await loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to create purchase order.');
    }
  };

  const handleStatusChange = async (poId: string, status: 'CONFIRMED' | 'RECEIVED') => {
    setBusyId(poId);
    try {
      const res = await fetch(`/api/v1/purchase/orders/${encodeURIComponent(poId)}/status`, {
        method: 'PATCH',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || json.error || 'Status update failed.');
      appToast.success(
        status === 'RECEIVED'
          ? `Stock received into Inventory (${json.data?.stockedItems || 0} SKU(s) updated).`
          : 'Purchase order confirmed.'
      );
      await loadAll();
    } catch (err: any) {
      appToast.error(err?.message || 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const receivedValue = orders
    .filter((o) => o.status === 'RECEIVED')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingCount = orders.filter((o) => o.status === 'DRAFT' || o.status === 'CONFIRMED').length;

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Purchase Orders &amp; Vendors
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage supplier RFQs, purchase orders, and 1-click stock replenishment into Inventory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-border-dark bg-slate-100 dark:bg-surface-dark-subtle p-1 text-xs">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`px-3 py-1.5 rounded-lg font-semibold ${
                tab === 'orders'
                  ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Purchase Orders ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('vendors')}
              className={`px-3 py-1.5 rounded-lg font-semibold ${
                tab === 'vendors'
                  ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Vendors ({vendors.length})
            </button>
          </div>
          <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadAll}>
            Refresh
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Truck className="w-3.5 h-3.5" />}
            onClick={() => setShowVendorModal(true)}
          >
            New Vendor
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setShowPOModal(true)}
          >
            New PO
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Total POs</div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{orders.length}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Open / Pending</div>
          <div className="text-xl font-extrabold text-brand-blue mt-0.5">{pendingCount}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Received Spend</div>
          <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
            ${receivedValue.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Active Vendors</div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{vendors.length}</div>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-500">Loading purchase data...</div>
      ) : tab === 'orders' ? (
        <div className="space-y-3 text-xs">
          {orders.length === 0 ? (
            <div className="py-12 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-slate-500">
              No purchase orders yet. Add a vendor and create your first PO.
            </div>
          ) : (
            orders.map((po) => (
              <div
                key={po.id}
                className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="w-4 h-4 text-brand-blue" />
                    <span className="font-extrabold text-sm font-mono text-slate-900 dark:text-white">
                      {po.poNumber}
                    </span>
                    <span className="text-slate-500">&bull; {po.vendorName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        po.status === 'RECEIVED'
                          ? 'success'
                          : po.status === 'CONFIRMED'
                          ? 'info'
                          : 'warning'
                      }
                      size="sm"
                    >
                      {po.status}
                    </Badge>
                    <span className="font-extrabold text-sm text-brand-blue dark:text-cyan-400">
                      ${po.totalAmount.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-border-dark">
                  {po.items.map((it, idx) => (
                    <div key={idx} className="py-1.5 flex items-center justify-between text-[11px]">
                      <span>
                        <strong>{it.productName}</strong> &times; {it.quantity} @ ${it.unitCost.toLocaleString()}
                      </span>
                      <span className="font-bold">${it.lineTotal.toLocaleString()}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-border-dark">
                  <span className="text-[11px] text-slate-400">
                    {po.expectedDate ? `Expected: ${po.expectedDate}` : 'No expected date'}
                  </span>
                  <div className="flex items-center gap-2">
                    {po.status === 'DRAFT' && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === po.id}
                        icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                        onClick={() => handleStatusChange(po.id, 'CONFIRMED')}
                      >
                        Confirm PO
                      </Button>
                    )}
                    {(po.status === 'DRAFT' || po.status === 'CONFIRMED') && (
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={busyId === po.id}
                        icon={<PackageCheck className="w-3.5 h-3.5" />}
                        onClick={() => handleStatusChange(po.id, 'RECEIVED')}
                      >
                        Receive into Inventory
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {vendors.length === 0 ? (
            <div className="col-span-full py-12 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-slate-500">
              No vendors registered yet.
            </div>
          ) : (
            vendors.map((v) => (
              <div
                key={v.id}
                className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-4 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900 dark:text-white">{v.name}</span>
                  <Badge variant="success" size="sm">{v.paymentTerms}</Badge>
                </div>
                <div className="text-[11px] text-slate-500">
                  {v.email || 'No email'} &bull; {v.phone || 'No phone'}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Create Vendor Modal */}
      {showVendorModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Add Vendor</h3>
              <button type="button" onClick={() => setShowVendorModal(false)} aria-label="Close modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateVendor} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Vendor Name *</label>
                <input
                  required
                  value={vendorForm.name}
                  onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Email</label>
                  <input
                    type="email"
                    value={vendorForm.email}
                    onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phone</label>
                  <input
                    value={vendorForm.phone}
                    onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Payment Terms</label>
                <input
                  value={vendorForm.paymentTerms}
                  onChange={(e) => setVendorForm({ ...vendorForm, paymentTerms: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowVendorModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Save Vendor</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create PO Modal */}
      {showPOModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">New Purchase Order</h3>
              <button type="button" onClick={() => setShowPOModal(false)} aria-label="Close modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreatePO} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold">Vendor *</label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPOModal(false);
                        setShowVendorModal(true);
                      }}
                      className="text-[11px] font-semibold text-brand-blue hover:underline"
                    >
                      + New Vendor
                    </button>
                  </div>
                  <select
                    required
                    value={selectedVendorId}
                    onChange={(e) => setSelectedVendorId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                  >
                    <option value="">
                      {vendors.length === 0 ? '-- No Vendors Yet (Click + New Vendor) --' : '-- Choose Vendor --'}
                    </option>
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>{v.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Expected Receipt Date</label>
                  <input
                    type="date"
                    value={expectedDate}
                    onChange={(e) => setExpectedDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold">PO Lines *</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={<Plus className="w-3 h-3" />}
                    onClick={() => setPoLines((prev) => [...prev, emptyPOLine()])}
                  >
                    Add Line
                  </Button>
                </div>
                {poLines.map((line, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-end p-2.5 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50/70 dark:bg-surface-dark-subtle/40">
                    <div className="col-span-12 sm:col-span-5">
                      <label className="text-[10px] font-semibold text-slate-500 block mb-1">Product SKU *</label>
                      <select
                        required
                        value={line.productId}
                        onChange={(e) => {
                          const prod = products.find((p) => p.id === e.target.value);
                          setPoLines((prev) =>
                            prev.map((it, i) =>
                              i === idx
                                ? {
                                    ...it,
                                    productId: e.target.value,
                                    productName: prod?.name || '',
                                    unitCost: Number(prod?.price || 0),
                                  }
                                : it
                            )
                          );
                        }}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                      >
                        <option value="">-- Select Product --</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-5 sm:col-span-3">
                      <label className="text-[10px] font-semibold text-slate-500 block mb-1">Qty</label>
                      <input
                        type="number"
                        min="1"
                        value={line.quantity}
                        onChange={(e) =>
                          setPoLines((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, quantity: Number(e.target.value) || 1 } : it))
                          )
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                      />
                    </div>
                    <div className="col-span-5 sm:col-span-3">
                      <label className="text-[10px] font-semibold text-slate-500 block mb-1">Unit Cost ($)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.unitCost}
                        onChange={(e) =>
                          setPoLines((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, unitCost: Number(e.target.value) || 0 } : it))
                          )
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1 flex justify-end">
                      {poLines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setPoLines((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-rose-500"
                          aria-label="Remove line"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block font-semibold mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={poNotes}
                  onChange={(e) => setPoNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowPOModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Create Purchase Order</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
