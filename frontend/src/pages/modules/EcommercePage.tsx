import React, { useCallback, useEffect, useState } from 'react';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ShoppingBag, Plus, Minus, RefreshCw, CheckCircle2 } from 'lucide-react';

export const EcommercePage: React.FC = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [cart, setCart] = useState<Array<{ product: any; qty: number }>>(() => {
    try {
      const saved = localStorage.getItem('arsp_ecommerce_cart');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [customerId, setCustomerId] = useState(() => {
    try {
      return localStorage.getItem('arsp_ecommerce_customer_id') || '';
    } catch {
      return '';
    }
  });
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);

  const loadStore = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        fetch('/api/v1/products', { headers: authApi.getAuthHeaders() }),
        fetch('/api/v1/customers/accounts?limit=200', { headers: authApi.getAuthHeaders() }),
      ]);
      const [pJson, cJson] = await Promise.all([
        pRes.json().catch(() => ({})),
        cRes.json().catch(() => ({})),
      ]);
      setProducts(Array.isArray(pJson?.data) ? pJson.data.filter((p: any) => p.status !== 'DISCONTINUED') : []);
      const customerRows = Array.isArray(cJson?.data)
        ? cJson.data
        : Array.isArray(cJson?.accounts)
        ? cJson.accounts
        : [];
      setCustomers(customerRows);
    } catch {
      appToast.error('Failed to load storefront catalog.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStore();
  }, [loadStore]);

  useEffect(() => {
    try {
      localStorage.setItem('arsp_ecommerce_cart', JSON.stringify(cart));
    } catch {}
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('arsp_ecommerce_customer_id', customerId);
    } catch {}
  }, [customerId]);

  const addToCart = (product: any) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        return prev.map((c) => (c.product.id === product.id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { product, qty: 1 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.product.id === productId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const cartTotal = cart.reduce((sum, c) => sum + Number(c.product.price || 0) * c.qty, 0);

  const handleCheckout = async () => {
    if (cart.length === 0 || !customerId || checkingOut) return;
    const cust = customers.find((c) => c.id === customerId);
    setCheckingOut(true);
    try {
      const orderRes = await fetch('/api/v1/orders', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({
          customerId,
          customerName: cust?.company || cust?.name || 'Storefront Customer',
          productName: cart.map((c) => `${c.product.name} x${c.qty}`).join(', '),
          amount: cartTotal,
          finalAmount: cartTotal,
          status: 'Confirmed',
        }),
      });
      const orderJson = await orderRes.json().catch(() => ({}));
      if (!orderRes.ok || !orderJson.success) throw new Error(orderJson.error || 'Checkout failed.');
      appToast.success(`Storefront order created ($${cartTotal.toLocaleString()}).`);
      setCart([]);
    } catch (err: any) {
      appToast.error(err?.message || 'Checkout failed.');
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            In-App E-Commerce Storefront
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Browse live catalog products, build a shopping cart, and convert orders directly into Orders &amp; Billing.
          </p>
        </div>
        <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadStore}>
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {loading ? (
            <div className="col-span-2 py-12 text-center text-slate-500">Loading storefront products...</div>
          ) : products.length === 0 ? (
            <div className="col-span-2 py-12 text-center text-slate-400">No products available in catalog.</div>
          ) : (
            products.map((p) => (
              <div key={p.id} className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-4 shadow-sm flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">{p.name}</h3>
                    <Badge variant="info" size="sm">{p.category || 'Product'}</Badge>
                  </div>
                  <p className="text-slate-500 mt-1 line-clamp-2">{p.description || 'Enterprise software & service offering'}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-border-dark">
                  <span className="text-base font-extrabold text-brand-blue dark:text-cyan-400">${Number(p.price || 0).toLocaleString()}</span>
                  <Button size="sm" variant="primary" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => addToCart(p)}>
                    Add to Cart
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Shopping Cart */}
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 shadow-sm space-y-4 h-fit">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-brand-blue" />
            <span>Cart ({cart.reduce((s, c) => s + c.qty, 0)})</span>
          </h3>
          <div>
            <label className="block font-semibold mb-1">Customer Account *</label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle"
            >
              <option value="">-- Select Customer --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.company || c.name}</option>
              ))}
            </select>
          </div>
          {cart.length === 0 ? (
            <div className="py-6 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              Cart is empty.
            </div>
          ) : (
            <div className="space-y-2">
              {cart.map((c) => (
                <div key={c.product.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle">
                  <div className="min-w-0">
                    <div className="font-bold truncate">{c.product.name}</div>
                    <div className="text-[11px] text-slate-500">${Number(c.product.price || 0).toLocaleString()} each</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => updateQty(c.product.id, -1)} className="p-1 rounded bg-slate-200 dark:bg-slate-700"><Minus className="w-3 h-3" /></button>
                    <span className="font-bold w-5 text-center">{c.qty}</span>
                    <button type="button" onClick={() => updateQty(c.product.id, 1)} className="p-1 rounded bg-slate-200 dark:bg-slate-700"><Plus className="w-3 h-3" /></button>
                  </div>
                </div>
              ))}
              <div className="pt-2 border-t border-slate-200 dark:border-border-dark flex items-center justify-between font-extrabold text-sm">
                <span>Total</span>
                <span className="text-brand-blue dark:text-cyan-400">${cartTotal.toLocaleString()}</span>
              </div>
              <Button
                variant="primary"
                size="sm"
                className="w-full"
                disabled={!customerId || checkingOut}
                icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                onClick={handleCheckout}
              >
                {checkingOut ? 'Placing Order...' : 'Checkout & Create Order'}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
