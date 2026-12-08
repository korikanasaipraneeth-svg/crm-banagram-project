import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Boxes, Minus, Plus, RefreshCw, Search } from 'lucide-react';

interface StockItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  availableQuantity: number;
  stock: string;
}

export const InventoryPage: React.FC = () => {
  const [items, setItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/products', { headers: authApi.getAuthHeaders() });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || json.error || 'Failed to load inventory.');
      const rows = Array.isArray(json.data) ? json.data : [];
      setItems(
        rows.map((p: any) => ({
          id: p.id,
          name: p.name || 'SKU',
          sku: p.sku || p.id,
          category: p.category || 'General',
          price: Number(p.price || 0),
          availableQuantity: Number(p.availableQuantity ?? p.available_quantity ?? 100),
          stock: p.stock || 'Available',
        }))
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const handleAdjustStock = async (item: StockItem, delta: number) => {
    if (busyId === item.id) return;
    const currentQty = Number.isFinite(item.availableQuantity) ? item.availableQuantity : 0;
    const nextQty = Math.max(0, Math.round(currentQty + delta));
    if (nextQty === currentQty) {
      appToast.info(`${item.name}: stock is already at minimum (${currentQty}).`);
      return;
    }
    const nextStock = nextQty === 0 ? 'Out of Stock' : nextQty < 15 ? 'Low Stock' : 'Available';
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/v1/products/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({ availableQuantity: nextQty, stock: nextStock }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || json.error || 'Stock update failed.');
      }
      const savedQty = Number(json.data?.availableQuantity ?? json.data?.available_quantity ?? nextQty);
      const savedStock = json.data?.stock || nextStock;
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id
            ? { ...row, availableQuantity: savedQty, stock: savedStock }
            : row
        )
      );
      appToast.success(`${item.name}: stock updated to ${savedQty}`);
      await loadInventory();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to adjust stock.');
    } finally {
      setBusyId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(
      (i) =>
        !q ||
        i.name.toLowerCase().includes(q) ||
        i.sku.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q)
    );
  }, [items, search]);

  const lowStockCount = items.filter((i) => i.availableQuantity > 0 && i.availableQuantity < 15).length;
  const outOfStockCount = items.filter((i) => i.availableQuantity === 0).length;
  const totalValue = items.reduce((sum, i) => sum + i.price * i.availableQuantity, 0);

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Inventory &amp; Stock Control
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Monitor SKU quantities, low-stock alerts, and live warehouse stock adjustments.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          icon={<RefreshCw className="w-3.5 h-3.5" />}
          onClick={loadInventory}
        >
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Tracked SKUs</div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{items.length}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Low Stock (&lt; 15)</div>
          <div className="text-xl font-extrabold text-amber-500 mt-0.5">{lowStockCount}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Out of Stock</div>
          <div className="text-xl font-extrabold text-rose-500 mt-0.5">{outOfStockCount}</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-3.5">
          <div className="text-[10px] font-bold uppercase text-slate-400">Inventory Valuation</div>
          <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
            ${totalValue.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="relative max-w-sm text-xs">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search SKU, product, or category..."
          className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark"
        />
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                <th className="py-3 px-4">Product / SKU</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Unit Price</th>
                <th className="py-3 px-4">On Hand</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Adjust Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {loading ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-500">Loading inventory...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-500">No inventory items found.</td></tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/60">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Boxes className="w-4 h-4 text-brand-blue shrink-0" />
                        <span>{item.name}</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">{item.sku}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{item.category}</td>
                    <td className="py-3.5 px-4 font-semibold">${item.price.toLocaleString()}</td>
                    <td className="py-3.5 px-4 font-extrabold font-mono text-slate-900 dark:text-white">
                      {item.availableQuantity}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge
                        variant={
                          item.availableQuantity === 0
                            ? 'danger'
                            : item.availableQuantity < 15
                            ? 'warning'
                            : 'success'
                        }
                        size="sm"
                      >
                        {item.stock}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === item.id || item.availableQuantity === 0}
                          onClick={() => handleAdjustStock(item, -1)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-border-dark text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                          aria-label="Decrease stock by 1"
                          title="Decrease stock by 1"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleAdjustStock(item, 10)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-blue hover:bg-blue-700 text-white text-[11px] font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                          aria-label="Increase stock by 10"
                          title="Increase stock by 10"
                        >
                          <Plus className="w-3 h-3" />
                          <span>+10</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
