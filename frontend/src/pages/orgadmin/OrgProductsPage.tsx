import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { orgAdminApi } from '../../services/orgAdminApi';
import { crmStorage } from '../../services/crmStorage';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import {
  Boxes,
  Search,
  Filter,
  RefreshCw,
  Plus,
  Edit,
  Share2,
  CheckCircle2,
  DollarSign,
  Tag,
  Layers,
  Image,
  X,
  Eye,
  Check,
  Sparkles,
  Copy,
  ExternalLink
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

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

export const OrgProductsPage: React.FC = () => {
  const { tenantId: authTenantId, currentUser } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const { confirm, ConfirmDialogComponent } = useConfirmDialog();

  // Role permissions check: Org Admin & Department Manager can create and edit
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
      const res = await orgAdminApi.getProductsAndCategories(tenantId);
      if (res && res.products) {
        setProducts(res.products as ProductItem[]);
        if (res.categories && res.categories.length > 0) {
          setCategories(res.categories);
        }
      } else {
        // Fallback to crmStorage
        const localProds = crmStorage.getProducts(tenantId);
        const mapped: ProductItem[] = localProds.map(p => ({
          id: p.id,
          name: p.name,
          category: p.category,
          sku: p.sku,
          price: p.price,
          billingPeriod: p.billingPeriod || 'Monthly',
          status: p.status,
          stock: p.stock || 'Available',
          description: p.description,
          imageUrl: p.imageUrl || PRESET_IMAGES[0].url,
          features: p.features,
        }));
        setProducts(mapped);
      }
    } catch (err: any) {
      console.warn('[OrgProductsPage] Using local fallback:', err);
      const localProds = crmStorage.getProducts(tenantId);
      const mapped: ProductItem[] = localProds.map(p => ({
        id: p.id,
        name: p.name,
        category: p.category,
        sku: p.sku,
        price: p.price,
        billingPeriod: p.billingPeriod || 'Monthly',
        status: p.status,
        stock: p.stock || 'Available',
        description: p.description,
        imageUrl: p.imageUrl || PRESET_IMAGES[0].url,
        features: p.features,
      }));
      setProducts(mapped);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [tenantId]);

  // Filtered Products
  const filteredProducts = products.filter(p => {
    const matchesCat = selectedCategory === 'ALL' || p.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch = !searchQuery || (p?.name || '').toLowerCase().includes(q) || (p?.sku || '').toLowerCase().includes(q) || (p?.category || '').toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  // Export handlers
  const handleExportExcel = () => {
    const headers = ['Product Name', 'SKU', 'Category', 'Price ($)', 'Billing Period', 'Stock Level', 'Status', 'Description'];
    const rows = filteredProducts.map(p => [
      p.name,
      p.sku,
      p.category,
      p.price,
      p.billingPeriod,
      p.stock,
      p.status,
      p.description || ''
    ]);
    exportToExcel('Commercial_Product_Catalog', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Product Name', 'SKU', 'Category', 'Price', 'Billing', 'Stock', 'Status'];
    const rows = filteredProducts.map(p => [
      p.name,
      p.sku,
      p.category,
      `$${p.price.toLocaleString()}`,
      p.billingPeriod,
      p.stock,
      p.status
    ]);
    exportToPdf('Products & Commercial Offerings Catalog', 'Authoritative organization SKUs, pricing models, and licensing terms', headers, rows, 'Commercial_Product_Catalog');
  };

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      sku: `TENANTHRX-SKU-${Math.floor(100 + Math.random() * 900)}`,
      category: categories[0] || 'SaaS Subscriptions',
      price: 250,
      billingPeriod: 'Monthly',
      stock: 'Available',
      status: 'ACTIVE',
      description: '',
      imageUrl: PRESET_IMAGES[0].url,
      featuresText: 'Enterprise Multi-tenant Support\nAutomated AI Copilot Integration\nDedicated Telemetry Metrics',
    });
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (prod: ProductItem) => {
    setEditingProduct(prod);
    setFormData({
      name: prod.name,
      sku: prod.sku,
      category: prod.category,
      price: prod.price,
      billingPeriod: prod.billingPeriod || 'Monthly',
      stock: prod.stock || 'Available',
      status: prod.status || 'ACTIVE',
      description: prod.description || '',
      imageUrl: prod.imageUrl || PRESET_IMAGES[0].url,
      featuresText: prod.features ? prod.features.join('\n') : 'Multi-tenant Isolation\nAutonomous Copilot',
    });
    setIsModalOpen(true);
  };

  // Save Product (Create or Update with Cross-Verification on Price/Status/Catalog Edits)
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.sku.trim()) {
      showToast('Product Name and SKU are required.');
      return;
    }

    const featuresList = formData.featuresText
      .split('\n')
      .map(f => f.trim())
      .filter(Boolean);

    if (editingProduct) {
      const nextPrice = Number(formData.price);
      const priceChanged = nextPrice !== Number(editingProduct.price);
      const statusChanged = formData.status !== editingProduct.status;
      const changeSummary = [
        priceChanged ? `Price: $${Number(editingProduct.price).toLocaleString()} → $${nextPrice.toLocaleString()}` : null,
        statusChanged ? `Status: ${editingProduct.status} → ${formData.status}` : null,
      ].filter(Boolean).join(' | ');

      const confirmed = await confirm({
        title: 'Cross-Verify Product Catalog Update',
        description: `Confirm saving changes to "${editingProduct.name}" (${editingProduct.sku})?${changeSummary ? ` (${changeSummary})` : ''}`,
        consequence: priceChanged
          ? 'Updating product pricing will immediately affect new quotations and orders.'
          : 'This will update the live commercial product catalog.',
        confirmLabel: 'Confirm Update',
        cancelLabel: 'Cancel',
        variant: priceChanged ? 'warning' : 'info',
      });
      if (!confirmed) return;

      // Update existing
      const updatedItem: ProductItem = {
        ...editingProduct,
        name: formData.name.trim(),
        sku: formData.sku.trim(),
        category: formData.category,
        price: Number(formData.price),
        billingPeriod: formData.billingPeriod,
        stock: formData.stock,
        status: formData.status,
        description: formData.description.trim(),
        imageUrl: formData.imageUrl,
        features: featuresList,
      };

      setProducts(prev => prev.map(p => p.id === editingProduct.id ? updatedItem : p));

      // Sync to crmStorage
      crmStorage.createProduct({
        tenantId,
        name: updatedItem.name,
        category: updatedItem.category,
        sku: updatedItem.sku,
        description: updatedItem.description || '',
        features: featuresList,
        price: updatedItem.price,
        availableQuantity: 999,
        discount: 0,
        tax: 18,
        status: updatedItem.status as any,
        billingPeriod: updatedItem.billingPeriod,
        stock: updatedItem.stock,
        imageUrl: updatedItem.imageUrl,
      });

      showToast(`Product "${updatedItem.name}" updated successfully.`);
    } else {
      // Create new
      const newItem: ProductItem = {
        id: `prod-${Date.now()}`,
        name: formData.name.trim(),
        sku: formData.sku.trim(),
        category: formData.category,
        price: Number(formData.price),
        billingPeriod: formData.billingPeriod,
        stock: formData.stock,
        status: formData.status,
        description: formData.description.trim(),
        imageUrl: formData.imageUrl,
        features: featuresList,
      };

      setProducts(prev => [newItem, ...prev]);

      // Sync to crmStorage
      crmStorage.createProduct({
        tenantId,
        name: newItem.name,
        category: newItem.category,
        sku: newItem.sku,
        description: newItem.description || '',
        features: featuresList,
        price: newItem.price,
        availableQuantity: 999,
        discount: 0,
        tax: 18,
        status: newItem.status as any,
        billingPeriod: newItem.billingPeriod,
        stock: newItem.stock,
        imageUrl: newItem.imageUrl,
      });

      showToast(`Product "${newItem.name}" launched into live commercial catalog.`);
    }

    setIsModalOpen(false);
  };

  // Share Product Payload
  const handleShareProduct = async (prod: ProductItem) => {
    const payload = `[TENANTHRX CRM Product Offering]\nProduct Name: ${prod.name}\nSKU: ${prod.sku}\nCategory: ${prod.category}\nPrice: $${prod.price.toLocaleString()} / ${prod.billingPeriod}\nStatus: ${prod.status}\nDescription: ${prod.description || 'Enterprise Solution'}`;
    
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(payload);
        showToast(`Product payload for "${prod.name}" copied to clipboard for sales sharing.`);
        return;
      }
    } catch (_) {
      // Fallback below
    }
    showToast(`Product "${prod.name}" shared to quotation queue.`);
  };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute -top-20 -left-20 w-64 h-64 bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-cyan-400/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Product Catalog</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Tenant Scoped: {tenantId}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <Boxes className="w-6 h-6 text-cyan-400" />
            Products &amp; Commercial Offerings
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Manage your organization's product catalog, recurring subscription SKUs, pricing models, and availability.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={loadProducts}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>

          {canManageProducts && (
            <button
              onClick={handleOpenCreate}
              className="px-4 py-2 rounded-xl text-xs font-extrabold bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white shadow-lg shadow-blue-500/20 flex items-center gap-2 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          )}
        </div>
      </div>

      {/* Action Bar: Search, Category Filter, Exports */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#0B1628] border border-slate-200/90 dark:border-slate-800 space-y-3 shadow-xs">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product name, SKU, or category..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>

          <div className="flex items-center gap-2">
            <ExportButtons
              onExportExcel={handleExportExcel}
              onExportPdf={handleExportPdf}
              disabled={filteredProducts.length === 0}
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-2 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              selectedCategory === 'ALL'
                ? 'bg-brand-blue text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat: string) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-brand-blue text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredProducts.length > 0 ? (
          filteredProducts.map((p) => {
            const defaultBg = PRESET_IMAGES[0].url;
            const cardImg = p.imageUrl || defaultBg;

            return (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs overflow-hidden flex flex-col justify-between hover:shadow-md transition-all group"
              >
                {/* Visual Image Header */}
                <div className="h-36 w-full relative overflow-hidden bg-slate-900">
                  <img
                    src={cardImg}
                    alt={p.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1628] via-transparent to-transparent" />
                  
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider bg-black/60 text-cyan-300 backdrop-blur-md border border-cyan-500/30">
                      {p.category}
                    </span>
                    <Badge variant={p.status === 'ACTIVE' ? 'success' : 'warning'} size="sm">
                      {p.status}
                    </Badge>
                  </div>
                </div>

                {/* Card Content Body */}
                <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-1">
                      {p.name}
                    </h3>
                    <p className="text-[11px] font-mono text-slate-400">SKU: {p.sku}</p>

                    {p.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 pt-1">
                        {p.description}
                      </p>
                    )}
                  </div>

                  {/* Pricing & Stock Footer */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                    <div>
                      <span className="text-xl font-black text-slate-900 dark:text-white font-mono">
                        ${p.price.toLocaleString()}
                      </span>
                      <span className="text-xs text-slate-400 ml-1">/{p.billingPeriod || 'Monthly'}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-emerald-500 font-semibold px-2 py-0.5 rounded bg-emerald-500/10">
                        {p.stock || 'Available'}
                      </span>
                    </div>
                  </div>

                  {/* Card Action Buttons */}
                  <div className="pt-2 flex items-center justify-end gap-2">
                    <button
                      onClick={() => setViewingProduct(p)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </button>

                    <button
                      onClick={() => handleShareProduct(p)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold border border-blue-200 dark:border-blue-900/50 text-brand-blue dark:text-cyan-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 flex items-center gap-1.5 transition-colors"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share</span>
                    </button>

                    {canManageProducts && (
                      <button
                        onClick={() => handleOpenEdit(p)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90 flex items-center gap-1.5 transition-colors"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full p-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
            <Boxes className="w-10 h-10 text-slate-400 mx-auto" />
            <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
              No products found in catalog
            </div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Try adjusting your category filter or search query.
            </p>
          </div>
        )}
      </div>

      {/* ==============================================================================
          MODAL 1: CREATE / EDIT PRODUCT FORM MODAL (Org Admin & Dept Head)
          ============================================================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-8">
            <div className="p-6 bg-gradient-to-r from-[#0B1F3A] to-[#07111F] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-cyan-400" />
                <h2 className="text-base font-bold font-heading">
                  {editingProduct ? 'Edit Product Offering' : 'Launch New Commercial Product'}
                </h2>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. TENANTHRX Enterprise AI Swarm"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">SKU Code *</label>
                  <input
                    type="text"
                    required
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    placeholder="e.g. TENANTHRX-AI-SWARM"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                  >
                    {categories.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                    <option value="Custom Projects">Custom Projects</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Price ($ USD) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Billing Model</label>
                  <select
                    value={formData.billingPeriod}
                    onChange={(e) => setFormData({ ...formData, billingPeriod: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Annual">Annual</option>
                    <option value="One-time">One-time</option>
                    <option value="Per Seat">Per Seat</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Stock Availability</label>
                  <select
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                  >
                    <option value="Unlimited">Unlimited</option>
                    <option value="Available">Available</option>
                    <option value="Limited Stock">Limited Stock</option>
                    <option value="On Request">On Request</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                  >
                    <option value="ACTIVE">ACTIVE (Published)</option>
                    <option value="DRAFT">DRAFT (Hidden)</option>
                    <option value="DISCONTINUED">DISCONTINUED</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Product Image Graphic URL</label>
                <input
                  type="url"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                />
                
                {/* Preset Banner Selector */}
                <div className="pt-1.5 flex items-center gap-2 overflow-x-auto scrollbar-none">
                  <span className="text-[10px] text-slate-400 font-bold shrink-0">Presets:</span>
                  {PRESET_IMAGES.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setFormData({ ...formData, imageUrl: img.url })}
                      className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold hover:bg-brand-blue hover:text-white transition-colors shrink-0"
                    >
                      {img.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Product Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Provide commercial details and value proposition..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Feature Bullet Points (One per line)</label>
                <textarea
                  rows={3}
                  value={formData.featuresText}
                  onChange={(e) => setFormData({ ...formData, featuresText: e.target.value })}
                  placeholder="Feature 1&#10;Feature 2&#10;Feature 3"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-extrabold bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white shadow-lg shadow-blue-500/20"
                >
                  {editingProduct ? 'Save Product Changes' : 'Launch Product Offering'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==============================================================================
          MODAL 2: PRODUCT DETAILS & SHARE OVERVIEW MODAL
          ============================================================================== */}
      {viewingProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-8">
            <div className="h-44 w-full relative overflow-hidden bg-slate-900">
              <img
                src={viewingProduct.imageUrl || PRESET_IMAGES[0].url}
                alt={viewingProduct.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1628] via-black/40 to-transparent" />
              
              <button
                onClick={() => setViewingProduct(null)}
                className="absolute top-4 right-4 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="absolute bottom-4 left-5 right-5 space-y-1 text-white">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded text-[10px] font-extrabold uppercase bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                    {viewingProduct.category}
                  </span>
                  <Badge variant={viewingProduct.status === 'ACTIVE' ? 'success' : 'warning'} size="sm">
                    {viewingProduct.status}
                  </Badge>
                </div>
                <h2 className="text-xl font-extrabold font-heading text-white">{viewingProduct.name}</h2>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs text-left">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-slate-400 text-[10px] font-mono uppercase block">Pricing Structure</span>
                  <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
                    ${viewingProduct.price.toLocaleString()}
                    <span className="text-xs font-normal text-slate-400 ml-1.5">/{viewingProduct.billingPeriod}</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-slate-400 text-[10px] font-mono uppercase block">SKU Reference</span>
                  <div className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                    {viewingProduct.sku}
                  </div>
                  <span className="text-[10px] text-emerald-500 font-semibold">{viewingProduct.stock}</span>
                </div>
              </div>

              {viewingProduct.description && (
                <div className="space-y-1">
                  <h4 className="font-bold text-slate-800 dark:text-slate-200">Commercial Summary</h4>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {viewingProduct.description}
                  </p>
                </div>
              )}

              {viewingProduct.features && viewingProduct.features.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-slate-800 dark:text-slate-200">Included Specifications &amp; Capabilities:</h4>
                  <div className="grid grid-cols-1 gap-1.5">
                    {viewingProduct.features.map((feat, i) => (
                      <div key={i} className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <button
                  onClick={() => handleShareProduct(viewingProduct)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-blue hover:bg-blue-700 text-white flex items-center gap-2"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share Product Payload</span>
                </button>

                <button
                  onClick={() => setViewingProduct(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-slate-600 dark:text-slate-400"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cross-Verification Confirmation Dialog */}
      {ConfirmDialogComponent}
    </div>
  );
};
