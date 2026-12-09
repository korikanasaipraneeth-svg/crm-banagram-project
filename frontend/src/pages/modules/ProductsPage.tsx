import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/authApi';
import { useCrmSync } from '../../hooks/useCrmSync';
import {
  Boxes,
  Search,
  RefreshCw,
  Plus,
  Edit,
  Share2,
  CheckCircle2,
  X,
  Eye,
  Check,
  Sparkles,
  Copy
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { Product } from '../../types/crm';

interface ProductItem {
  id: string;
  name: string;
  category: string;
  sku: string;
  price: number;
  billingPeriod: string;
  status: string;
  stock: string;
  description?: string;
  imageUrl?: string;
  features?: string[];
}

const PRESET_IMAGES = [
  { label: 'SaaS Cloud', url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=600&q=80' },
  { label: 'AI Swarm', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80' },
  { label: 'Vector RAG', url: 'https://images.unsplash.com/photo-1677442136019-21780efad99a?auto=format&fit=crop&w=600&q=80' },
  { label: 'Consulting', url: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=600&q=80' },
  { label: 'Hardware Tech', url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=600&q=80' },
];

export const ProductsPage: React.FC = () => {
  const { tenantId: authTenantId, currentUser, isPlatformAdmin } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';

  // Role permissions check: Org Admin, Platform Admin, Department Head, & Department Manager can create and edit
  const roleStr = String(currentUser?.role || '');
  const canManageProducts = roleStr === 'Organization Admin' || roleStr === 'Platform Admin' || roleStr === 'Department Head' || roleStr === 'Department Manager';

  // State
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<string[]>([
    'SaaS Subscriptions',
    'Autonomous AI Engines',
    'Enterprise Consulting',
    'Hardware Devices',
  ]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Modals
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [viewingProduct, setViewingProduct] = useState<ProductItem | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: 'SaaS Subscriptions',
    price: 100,
    billingPeriod: 'Monthly',
    stock: 'Available',
    status: 'ACTIVE',
    description: '',
    imageUrl: PRESET_IMAGES[0].url,
    featuresText: 'Multi-tenant Isolation\nAutonomous Agent Copilot\nReal-Time Telemetry',
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadProducts = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/v1/products', { headers: authApi.getAuthHeaders() });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'Failed to load products.');
      }
      const rows = Array.isArray(data.data) ? data.data : [];
      const mapped: ProductItem[] = rows.map((p: any) => ({
        id: p.id,
        name: p.name,
        category: p.category || 'SaaS Subscriptions',
        sku: p.sku || '',
        price: Number(p.price || 0),
        billingPeriod: p.billingPeriod || p.billing_period || 'Monthly',
        status: p.status || 'ACTIVE',
        stock: p.stock || 'Available',
        description: p.description,
        imageUrl: p.imageUrl || p.image_url || PRESET_IMAGES[0].url,
        features: Array.isArray(p.features) ? p.features : [],
      }));
      setProducts(mapped);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load products.');
    } finally {
      setIsLoading(false);
    }
  };

  useCrmSync(loadProducts);

  useEffect(() => {
    loadProducts();
  }, [tenantId, isPlatformAdmin]);

  const handleOpenCreateModal = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      sku: `TENANTHRX-SKU-${Math.floor(1000 + Math.random() * 9000)}`,
      category: categories[0] || 'SaaS Subscriptions',
      price: 299,
      billingPeriod: 'Monthly',
      stock: 'Available',
      status: 'ACTIVE',
      description: 'Enterprise grade SaaS product module with 24/7 dedicated SLAs.',
      imageUrl: PRESET_IMAGES[0].url,
      featuresText: 'Enterprise SLA Guarantee\nAPI Webhook Triggers\nRole-Based Access Control',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (p: ProductItem) => {
    setEditingProduct(p);
    setFormData({
      name: p.name,
      sku: p.sku,
      category: p.category,
      price: p.price,
      billingPeriod: p.billingPeriod || 'Monthly',
      stock: p.stock || 'Available',
      status: p.status,
      description: p.description || '',
      imageUrl: p.imageUrl || PRESET_IMAGES[0].url,
      featuresText: (p.features || []).join('\n'),
    });
    setIsModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const features = formData.featuresText
        .split('\n')
        .map(f => f.trim())
        .filter(Boolean);

      const productPayload = {
        organizationId: tenantId,
        name: formData.name,
        sku: formData.sku,
        category: formData.category,
        price: Number(formData.price),
        billingPeriod: formData.billingPeriod,
        stock: formData.stock,
        status: formData.status as 'ACTIVE' | 'DRAFT' | 'DISCONTINUED',
        description: formData.description,
        imageUrl: formData.imageUrl,
        features,
        availableQuantity: 100,
        discount: 10,
        tax: 18,
      };

      const url = editingProduct ? `/api/v1/products/${encodeURIComponent(editingProduct.id)}` : '/api/v1/products';
      const method = editingProduct ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify(productPayload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'Failed to save product.');
      }

      if (editingProduct) {
        showToast(`Product "${formData.name}" successfully updated & launched!`);
      } else {
        showToast(`New Product "${formData.name}" launched & published to catalog!`);
      }

      setIsModalOpen(false);
      await loadProducts();
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleShareProduct = (p: ProductItem) => {
    const textToCopy = `📦 *${p.name}* (SKU: ${p.sku})
💰 Price: $${p.price.toLocaleString()} / ${p.billingPeriod}
🏷️ Category: ${p.category} | Status: ${p.status}
📝 Description: ${p.description || 'Enterprise offering'}
✨ Features: ${p.features ? p.features.join(', ') : 'Standard Suite'}`;

    navigator.clipboard.writeText(textToCopy);
    showToast(`Product payload for "${p.name}" copied to clipboard for sharing & deal quotation!`);
  };

  const filteredProducts = products.filter(p => {
    const matchesCategory = selectedCategory === 'ALL' || p.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleExportExcel = () => {
    const headers = ['Product ID', 'Name', 'SKU', 'Category', 'Price ($)', 'Billing Period', 'Stock', 'Status', 'Description'];
    const rows = filteredProducts.map(p => [
      p.id,
      p.name,
      p.sku,
      p.category,
      p.price,
      p.billingPeriod,
      p.stock,
      p.status,
      p.description || ''
    ]);
    exportToExcel('Products_Commercial_Catalog', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Name', 'SKU', 'Category', 'Price', 'Billing', 'Status', 'Stock'];
    const rows = filteredProducts.map(p => [
      p.name,
      p.sku,
      p.category,
      `$${p.price.toLocaleString()}`,
      p.billingPeriod,
      p.status,
      p.stock
    ]);
    exportToPdf('Commercial Products Catalog', 'Authorized commercial offerings, products, and subscription tiers', headers, rows, 'Products_Commercial_Catalog');
  };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Toast notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0B132B] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Catalog &amp; Commercial Offerings</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Tenant ID: {tenantId}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <Boxes className="w-6 h-6 text-cyan-400" />
            Products &amp; Commercial Catalog
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Manage product offerings, pricing Tiers, software licenses, and hardware SKUs across all organization sales teams.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <ExportButtons
            onDark
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={products.length === 0}
          />
          {canManageProducts && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenCreateModal}
              icon={<Plus className="w-4 h-4" />}
            >
              Launch Product
            </Button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Filters & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full no-scrollbar">
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              selectedCategory === 'ALL'
                ? 'bg-brand-blue text-white shadow-md shadow-brand-blue/20'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
            }`}
          >
            All Categories ({products.length})
          </button>
          {categories.map((cat, idx) => {
            const count = products.filter(p => p.category.toLowerCase() === cat.toLowerCase()).length;
            return (
              <button
                key={idx}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  selectedCategory.toLowerCase() === cat.toLowerCase()
                    ? 'bg-brand-blue text-white shadow-md shadow-brand-blue/20'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search product, SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          />
        </div>
      </div>

      {/* Product Cards Grid */}
      {isLoading ? (
        <div className="p-12 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-brand-blue" />
          <span>Loading organization commercial catalog...</span>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="p-12 text-center rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1628]">
          <Boxes className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">No products found</h3>
          <p className="text-xs text-slate-500 mt-1">Try adjusting your category filter or search terms.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((p) => (
            <div
              key={p.id}
              className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
            >
              <div>
                {/* Product Image Banner */}
                <div className="relative h-44 w-full bg-slate-900 overflow-hidden">
                  <img
                    src={p.imageUrl || PRESET_IMAGES[0].url}
                    alt={p.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                  
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <Badge variant={p.status === 'ACTIVE' ? 'success' : 'warning'} size="sm">
                      {p.status}
                    </Badge>
                    <span className="px-2 py-0.5 rounded-lg bg-black/60 text-white text-[10px] font-mono backdrop-blur-md">
                      {p.sku}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 block">
                      {p.category}
                    </span>
                    <h3 className="text-base font-extrabold font-heading drop-shadow-sm truncate">
                      {p.name}
                    </h3>
                  </div>
                </div>

                {/* Product Body */}
                <div className="p-5 space-y-3.5">
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {p.description || 'Enterprise platform license and SLA module.'}
                  </p>

                  {/* Price & Billing */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">License Rate</span>
                      <div className="text-lg font-extrabold font-heading text-slate-900 dark:text-white flex items-baseline gap-1">
                        ${p.price.toLocaleString()}
                        <span className="text-[11px] font-normal text-slate-400">/{p.billingPeriod}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Availability</span>
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        {p.stock}
                      </span>
                    </div>
                  </div>

                  {/* Features List */}
                  {p.features && p.features.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">Included Modules &amp; Specs:</span>
                      <div className="space-y-1">
                        {p.features.slice(0, 3).map((feat, fIdx) => (
                          <div key={fIdx} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                            <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span className="truncate">{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="p-5 pt-0 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 mt-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewingProduct(p)}
                  icon={<Eye className="w-3.5 h-3.5" />}
                  className="text-xs"
                >
                  Details
                </Button>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleShareProduct(p)}
                    icon={<Share2 className="w-3.5 h-3.5 text-cyan-500" />}
                    className="text-xs hover:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400"
                  >
                    Share Product
                  </Button>

                  {canManageProducts && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEditModal(p)}
                      icon={<Edit className="w-3.5 h-3.5" />}
                      className="text-xs"
                    >
                      Edit
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Product Details & Sharing Modal */}
      {viewingProduct && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="relative h-48 bg-slate-900">
              <img
                src={viewingProduct.imageUrl || PRESET_IMAGES[0].url}
                alt={viewingProduct.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
              
              <button
                onClick={() => setViewingProduct(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="absolute bottom-4 left-5 right-5 text-white">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="info" size="sm">{viewingProduct.category}</Badge>
                  <span className="font-mono text-xs text-slate-300">SKU: {viewingProduct.sku}</span>
                </div>
                <h2 className="text-xl font-extrabold font-heading">{viewingProduct.name}</h2>
              </div>
            </div>

            <div className="p-6 space-y-5 text-left">
              <div>
                <h4 className="text-xs uppercase font-bold text-slate-400 mb-1">Product Description</h4>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {viewingProduct.description || 'Standard commercial SKU with enterprise support tier.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Commercial Price</span>
                  <span className="text-lg font-extrabold text-brand-blue dark:text-cyan-400">
                    ${viewingProduct.price.toLocaleString()} <span className="text-xs font-normal text-slate-400">/{viewingProduct.billingPeriod}</span>
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Fulfillment Stock</span>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{viewingProduct.stock}</span>
                </div>
              </div>

              {viewingProduct.features && viewingProduct.features.length > 0 && (
                <div>
                  <h4 className="text-xs uppercase font-bold text-slate-400 mb-2">Key Product Capabilities</h4>
                  <div className="space-y-1.5">
                    {viewingProduct.features.map((f, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                        <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    handleShareProduct(viewingProduct);
                    setViewingProduct(null);
                  }}
                  icon={<Copy className="w-4 h-4" />}
                  className="w-full justify-center"
                >
                  Share Product Details Payload
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue dark:text-cyan-400">
                  <Boxes className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                    {editingProduct ? 'Edit Commercial Product' : 'Launch New Product'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Define catalog specs, pricing, images, and publish to sales dashboards.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 text-left max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Enterprise AI Agent Suite"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    SKU Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.sku}
                    onChange={e => setFormData({ ...formData, sku: e.target.value })}
                    placeholder="e.g. SKU-9041"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                  >
                    {categories.map((c, i) => (
                      <option key={i} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Price ($) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.price}
                    onChange={e => setFormData({ ...formData, price: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Billing Model
                  </label>
                  <select
                    value={formData.billingPeriod}
                    onChange={e => setFormData({ ...formData, billingPeriod: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Annually">Annually</option>
                    <option value="One-Time">One-Time Fee</option>
                    <option value="Per-Seat">Per-Seat / User</option>
                  </select>
                </div>
              </div>

              {/* Preset Image Picker */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Select Product Visual Image
                </label>
                <div className="grid grid-cols-5 gap-2 mb-2">
                  {PRESET_IMAGES.map((img, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => setFormData({ ...formData, imageUrl: img.url })}
                      className={`relative h-14 rounded-xl overflow-hidden border-2 transition-all ${
                        formData.imageUrl === img.url
                          ? 'border-brand-blue ring-2 ring-brand-blue/30 scale-95'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                      <span className="absolute bottom-0 inset-x-0 bg-black/60 text-[9px] text-white font-bold py-0.5 text-center truncate">
                        {img.label}
                      </span>
                    </button>
                  ))}
                </div>
                <input
                  type="url"
                  placeholder="Or enter custom image URL..."
                  value={formData.imageUrl}
                  onChange={e => setFormData({ ...formData, imageUrl: e.target.value })}
                  className="w-full px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Product Description
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Detailed commercial description..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Product Features &amp; Modules (1 per line)
                </label>
                <textarea
                  rows={3}
                  value={formData.featuresText}
                  onChange={e => setFormData({ ...formData, featuresText: e.target.value })}
                  placeholder="Enter features separated by line breaks..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  icon={<Sparkles className="w-4 h-4" />}
                >
                  {editingProduct ? 'Update & Launch' : 'Publish Product'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
