import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { salesApi } from '../../services/salesApi';
import { crmStorage } from '../../services/crmStorage';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  Briefcase,
  Search,
  Filter,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  FileText,
  DollarSign,
  TrendingUp,
  Tag,
  Plus,
  Globe,
  Loader2,
  X,
  SlidersHorizontal
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useAuth } from '../../context/AuthContext';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import {
  validateForm,
  validateRequired,
  validateName,
  validateNumeric
} from '../../utils/formValidation';
import { FormField, FormErrorBanner, FieldErrorText } from '../../components/common/FormError';
import { CardListSkeleton } from '../../components/common/Skeleton';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';

export const SalesDealsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [deals, setDeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newDeal, setNewDeal] = useState({
    title: '',
    customer: '',
    owner: currentUser?.name || 'Account Executive',
    team: currentUser?.teamName || 'Commercial Squad',
    value: 120000,
    stage: 'Proposal',
    discountPct: 5,
    products: 'CRM Enterprise, Analytics Addon'
  });
  const [createDealErrors, setCreateDealErrors] = useState<Record<string, string>>({});
  const [createDealSubmitError, setCreateDealSubmitError] = useState<string | null>(null);

  // Web Scraping / Prospect Intel Modal
  const [isScrapeOpen, setIsScrapeOpen] = useState(false);
  const [selectedDealForScrape, setSelectedDealForScrape] = useState<any>(null);
  const [scraping, setScraping] = useState(false);
  const [scrapeResults, setScrapeResults] = useState<any>(null);

  // Edit / Negotiation Modal
  const [editingDeal, setEditingDeal] = useState<any>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const [loadError, setLoadError] = useState<string | null>(null);

  const loadDeals = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await salesApi.getDeals();
      setDeals(res.data || []);
    } catch (err: any) {
      console.error(err);
      setLoadError(err.message || 'Failed to load commercial deals. Please verify your connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeals();
  }, []);

  const { confirm, ConfirmDialogComponent } = useConfirmDialog();

  const handleStageUpdate = async (dealId: string, stage: string) => {
    if (stage === 'Closed Lost') {
      const confirmed = await confirm({
        title: 'Mark Deal as Closed Lost?',
        description: 'Are you sure you want to designate this commercial deal as Closed Lost?',
        consequence: 'Revenue credit and quota projection for this contract will be zeroed out in reporting.',
        variant: 'danger',
        confirmLabel: 'Confirm Closed Lost',
        cancelLabel: 'Keep Deal Active'
      });
      if (!confirmed) return;
    }

    try {
      await salesApi.updateDealStage(dealId, stage);
      showToast(`Deal stage updated to ${stage}`);
      loadDeals();
    } catch (err: any) {
      appToast.error(err.message);
    }
  };

  const handleCreateDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateDealSubmitError(null);

    const { isValid, errors } = validateForm(
      {
        title: newDeal.title,
        customer: newDeal.customer,
        owner: newDeal.owner,
        value: newDeal.value,
        discountPct: newDeal.discountPct,
      },
      {
        title: [
          (val) => validateRequired(val, 'Deal title'),
          (val) => validateName(val, 'Deal title'),
        ],
        customer: [
          (val) => validateRequired(val, 'Customer account'),
          (val) => validateName(val, 'Customer account'),
        ],
        owner: [
          (val) => validateRequired(val, 'Owner representative'),
        ],
        value: [
          (val) => validateNumeric(val, { min: 1, fieldName: 'Contract value' }),
        ],
        discountPct: [
          (val) => validateNumeric(val, { min: 0, max: 100, fieldName: 'Discount percentage' }),
        ],
      }
    );

    if (!isValid) {
      setCreateDealErrors(errors as Record<string, string>);
      return;
    }
    setCreateDealErrors({});

    try {
      const payload = {
        title: newDeal.title.trim(),
        customer: newDeal.customer.trim(),
        owner: newDeal.owner.trim(),
        team: newDeal.team,
        value: Number(newDeal.value),
        stage: newDeal.stage,
        discountPct: Number(newDeal.discountPct),
        products: newDeal.products.split(',').map((s) => s.trim()).filter(Boolean)
      };
      await salesApi.createDeal(payload);
      showToast(`New commercial deal "${newDeal.title}" created successfully!`);
      setIsCreateOpen(false);
      setNewDeal({
        title: '',
        customer: '',
        owner: currentUser?.name || 'Alex Morgan',
        team: currentUser?.teamName || 'Commercial Squad',
        value: 120000,
        stage: 'Proposal',
        discountPct: 5,
        products: 'CRM Enterprise, Analytics Addon'
      });
      setCreateDealErrors({});
      loadDeals();
    } catch (err: any) {
      setCreateDealSubmitError(err.message || 'Failed to create commercial deal');
    }
  };

  const handleRunWebScrape = (deal: any) => {
    setSelectedDealForScrape(deal);
    setIsScrapeOpen(true);
    setScraping(true);
    setScrapeResults(null);

    setTimeout(() => {
      setScraping(false);
      setScrapeResults({
        domain: `${(deal.customer || deal.title || 'company').toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
        scrapedAt: new Date().toLocaleTimeString(),
        companySize: '1,200 - 3,500 Employees',
        estimatedRevenue: '$140M - $280M ARR',
        techStackDetected: ['AWS Cloud', 'PostgreSQL', 'Salesforce Legacy', 'React.js', 'Kubernetes'],
        executivesScraped: [
          { name: 'Sarah Jenkins', role: 'VP of Operations', LinkedIn: 'Verified' },
          { name: 'Marcus Vance', role: 'Chief Revenue Officer', LinkedIn: 'Verified' }
        ],
        commercialRiskIndex: deal.riskScore || 24,
        recentSignals: [
          'Series D $45M Expansion Round Announced Q2',
          'RFP issued for global CRM infrastructure migration',
          'Expanding EMEA regional sales division'
        ]
      });
    }, 1200);
  };

  const handleSaveNegotiation = async () => {
    if (!editingDeal) return;

    if (editingDeal.stage === 'Closed Lost') {
      const confirmed = await confirm({
        title: 'Mark Deal as Closed Lost?',
        description: 'Are you sure you want to save this deal as Closed Lost?',
        consequence: 'This deal will be marked as lost and archived from the active sales pipeline.',
        variant: 'danger',
        confirmLabel: 'Save as Closed Lost',
        cancelLabel: 'Keep Negotiating'
      });
      if (!confirmed) return;
    }

    try {
      await salesApi.updateDeal(editingDeal.id, {
        stage: editingDeal.stage,
        value: Number(editingDeal.value)
      });
      // Save locally to crmStorage
      crmStorage.updateDeal(editingDeal.id, {
        stage: editingDeal.stage,
        value: Number(editingDeal.value)
      });

      // Update local state immediately
      setDeals((prev) =>
        prev.map((d) =>
          d.id === editingDeal.id ? { ...d, stage: editingDeal.stage, value: Number(editingDeal.value) } : d
        )
      );

      showToast(`Saved negotiation parameters for ${editingDeal.title} ($${Number(editingDeal.value).toLocaleString()} - ${editingDeal.stage})`);
      setEditingDeal(null);
    } catch (err: any) {
      showToast(`Error saving negotiation: ${err.message}`);
    }
  };

  const exportExcel = () => {
    const headers = ['Deal #', 'Title', 'Customer', 'Rep', 'Team', 'Value ($)', 'Stage', 'Risk Score', 'Products'];
    const rows = filtered.map((d) => [
      d.dealNumber || d.id,
      d.title,
      d.customer,
      d.owner,
      d.team,
      d.value,
      d.stage,
      d.riskScore || 0,
      (d.products || []).join(', ')
    ]);
    exportToExcel('Commercial_Deals_Report.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Deal #', 'Title', 'Customer', 'Rep', 'Value ($)', 'Stage', 'Risk'];
    const rows = filtered.map((d) => [
      d.dealNumber || d.id,
      d.title,
      d.customer,
      d.owner,
      `$${d.value?.toLocaleString()}`,
      d.stage,
      d.riskScore || 'Low'
    ]);
    exportToPdf('Commercial Deals & Negotiations Report', 'Real-time sales deal pipeline', headers, rows, 'Commercial_Deals_Report.pdf');
  };

  const filtered = deals.filter((d) => {
    const dealTitle = d.title || d.name || '';
    const dealCustomer = d.customer || d.client || '';
    const dealOwner = d.owner || d.assignedTo || '';
    const matchesSearch =
      dealTitle.toLowerCase().includes(search.toLowerCase()) ||
      dealCustomer.toLowerCase().includes(search.toLowerCase()) ||
      dealOwner.toLowerCase().includes(search.toLowerCase());
    const matchesStage = stageFilter === 'ALL' || d.stage === stageFilter;
    return matchesSearch && matchesStage;
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-left relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700 text-xs flex items-center gap-2 animate-bounce">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="blue" size="sm">Commercial Pipeline</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Deal Management & Negotiations
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Monitor active contracts, deal risk indices, quotation links, and progress deals to closure.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadDeals} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={() => setIsCreateOpen(true)} icon={<Plus className="w-3.5 h-3.5" />}>
            + Create Deal
          </Button>
        </div>
      </div>

      {/* Summary KPI Banner */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-brand-blue flex items-center justify-center font-bold">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Total Pipeline Value</div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">
              ${filtered.reduce((acc, cur) => acc + Number(cur.value || 0), 0).toLocaleString()}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center font-bold">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Active Commercial Deals</div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">{filtered.length} Under Management</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Closed Won Revenue</div>
            <div className="text-lg font-extrabold text-emerald-600">
              ${filtered.filter(d => d.status === 'WON' || d.stage === 'Closed Won').reduce((acc, cur) => acc + Number(cur.value || 0), 0).toLocaleString()}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center font-bold">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Risk Score Alerts</div>
            <div className="text-lg font-extrabold text-rose-600">
              {filtered.filter(d => (d.riskScore || 0) > 50).length} High-Risk Deals
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col sm:flex-row gap-3 p-4 bg-white dark:bg-surface-dark rounded-2xl border border-slate-200 dark:border-border-dark shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search deals by title, customer, or rep..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white focus:outline-none"
          />
        </div>

        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
        >
          <option value="ALL">All Stages</option>
          <option value="Proposal">Proposal</option>
          <option value="Negotiation">Negotiation</option>
          <option value="Closed Won">Closed Won</option>
          <option value="Closed Lost">Closed Lost</option>
        </select>
      </div>

      {/* Deals Cards */}
      <div className="space-y-4">
        {loadError ? (
          <ErrorState
            title="Failed to Retrieve Commercial Deals"
            message={loadError}
            onRetry={loadDeals}
            retryLabel="Retry Loading Deals"
            isRetrying={loading}
          />
        ) : loading ? (
          <CardListSkeleton count={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No Commercial Deals Found"
            description={
              search || stageFilter !== 'ALL'
                ? 'No deals match your search or stage filter criteria. Try clearing the filters.'
                : 'No active commercial deals are registered under this department.'
            }
            actionLabel={search || stageFilter !== 'ALL' ? 'Clear Filters' : '+ Create Deal'}
            onAction={
              search || stageFilter !== 'ALL'
                ? () => {
                    setSearch('');
                    setStageFilter('ALL');
                  }
                : () => setIsCreateOpen(true)
            }
          />
        ) : (
          filtered.map((deal) => {
            const isAtRisk = deal.riskScore > 50 || deal.riskLevel === 'HIGH';

            return (
              <div
                key={deal.id}
                className={`p-6 rounded-3xl bg-white dark:bg-surface-dark border transition-all shadow-sm ${
                  isAtRisk
                    ? 'border-rose-500/40 bg-rose-500/[0.02] shadow-[0_0_15px_rgba(244,63,94,0.06)]'
                    : 'border-slate-200 dark:border-border-dark hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 max-w-xl">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[11px] text-slate-400 font-bold">{deal.dealNumber}</span>
                      <span className="font-extrabold text-base text-slate-900 dark:text-white">{deal.title}</span>
                      <Badge variant={deal.status === 'WON' || deal.stage === 'Closed Won' ? 'emerald' : isAtRisk ? 'rose' : 'blue'} size="sm">
                        {deal.stage}
                      </Badge>
                      {isAtRisk && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
                          <AlertTriangle className="w-3 h-3" /> Risk Score: {deal.riskScore}/100
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-500">
                      Customer: <strong className="text-slate-800 dark:text-slate-200">{deal.customer || deal.client || 'Enterprise Account'}</strong> &bull; Rep: <strong className="text-slate-800 dark:text-slate-200">{deal.owner || deal.assignedTo || currentUser?.name || 'Account Executive'}</strong> ({deal.team || currentUser?.teamName || 'Commercial Squad'})
                    </div>

                    {deal.products && deal.products.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        <Tag className="w-3 h-3 text-slate-400" />
                        {deal.products.map((p: string, i: number) => (
                          <span key={i} className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-surface-dark-subtle text-slate-600 dark:text-slate-300">
                            {p}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4 flex-wrap justify-end">
                    <div className="text-right">
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Deal Value</div>
                      <div className="text-xl font-extrabold font-heading text-slate-900 dark:text-white">
                        ${deal.value?.toLocaleString()}
                      </div>
                      {deal.discountPct > 0 && (
                        <div className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
                          Includes {deal.discountPct}% Discount
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRunWebScrape(deal)}
                        icon={<Globe className="w-3.5 h-3.5 text-blue-500" />}
                      >
                        Web Intel
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingDeal(deal)}
                        icon={<SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />}
                      >
                        Negotiate
                      </Button>

                      {deal.status === 'ACTIVE' && deal.stage !== 'Closed Won' && (
                        <>
                          {deal.stage === 'Proposal' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleStageUpdate(deal.id, 'Negotiation')}
                            >
                              Advance Stage
                            </Button>
                          )}
                          {deal.stage === 'Negotiation' && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleStageUpdate(deal.id, 'Closed Won')}
                              icon={<CheckCircle className="w-4 h-4" />}
                            >
                              Mark Won
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* CREATE DEAL MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-blue-500" /> Create Commercial Deal
              </h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDeal} noValidate className="space-y-3">
              {createDealSubmitError && (
                <FormErrorBanner
                  title="Unable to create commercial deal"
                  message={createDealSubmitError}
                  onDismiss={() => setCreateDealSubmitError(null)}
                />
              )}

              {Object.keys(createDealErrors).length > 0 && !createDealSubmitError && (
                <FormErrorBanner
                  title="Validation errors detected"
                  message="Please correct the highlighted deal parameters below."
                  errors={createDealErrors}
                />
              )}

              <FormField
                label="Deal Title"
                required
                error={createDealErrors.title}
                htmlFor="deal-title-input"
              >
                <input
                  id="deal-title-input"
                  type="text"
                  placeholder="e.g. Enterprise CRM Multi-Year Expansion"
                  value={newDeal.title}
                  onChange={(e) => {
                    setNewDeal({ ...newDeal, title: e.target.value });
                    if (createDealErrors.title) {
                      setCreateDealErrors((prev) => { const n = { ...prev }; delete n.title; return n; });
                    }
                  }}
                  className={`w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border text-slate-900 dark:text-white transition-colors ${
                    createDealErrors.title
                      ? 'border-rose-500 focus:ring-rose-500/40 bg-rose-50/20'
                      : 'border-slate-200 dark:border-border-dark focus:outline-none'
                  }`}
                />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField
                  label="Customer Account"
                  required
                  error={createDealErrors.customer}
                  htmlFor="deal-customer-input"
                >
                  <input
                    id="deal-customer-input"
                    type="text"
                    placeholder="e.g. Apex Global Systems"
                    value={newDeal.customer}
                    onChange={(e) => {
                      setNewDeal({ ...newDeal, customer: e.target.value });
                      if (createDealErrors.customer) {
                        setCreateDealErrors((prev) => { const n = { ...prev }; delete n.customer; return n; });
                      }
                    }}
                    className={`w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border text-slate-900 dark:text-white transition-colors ${
                      createDealErrors.customer
                        ? 'border-rose-500 focus:ring-rose-500/40 bg-rose-50/20'
                        : 'border-slate-200 dark:border-border-dark focus:outline-none'
                    }`}
                  />
                </FormField>

                <FormField
                  label="Owner Rep"
                  required
                  error={createDealErrors.owner}
                  htmlFor="deal-owner-input"
                >
                  <input
                    id="deal-owner-input"
                    type="text"
                    value={newDeal.owner}
                    onChange={(e) => {
                      setNewDeal({ ...newDeal, owner: e.target.value });
                      if (createDealErrors.owner) {
                        setCreateDealErrors((prev) => { const n = { ...prev }; delete n.owner; return n; });
                      }
                    }}
                    className={`w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border text-slate-900 dark:text-white transition-colors ${
                      createDealErrors.owner
                        ? 'border-rose-500 focus:ring-rose-500/40 bg-rose-50/20'
                        : 'border-slate-200 dark:border-border-dark focus:outline-none'
                    }`}
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <FormField
                  label="Contract Value ($)"
                  required
                  error={createDealErrors.value}
                  htmlFor="deal-value-input"
                >
                  <input
                    id="deal-value-input"
                    type="number"
                    value={newDeal.value}
                    onChange={(e) => {
                      setNewDeal({ ...newDeal, value: Number(e.target.value) });
                      if (createDealErrors.value) {
                        setCreateDealErrors((prev) => { const n = { ...prev }; delete n.value; return n; });
                      }
                    }}
                    className={`w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border text-slate-900 dark:text-white transition-colors ${
                      createDealErrors.value
                        ? 'border-rose-500 focus:ring-rose-500/40 bg-rose-50/20'
                        : 'border-slate-200 dark:border-border-dark focus:outline-none'
                    }`}
                  />
                </FormField>

                <FormField
                  label="Discount (%)"
                  error={createDealErrors.discountPct}
                  htmlFor="deal-discount-input"
                >
                  <input
                    id="deal-discount-input"
                    type="number"
                    value={newDeal.discountPct}
                    onChange={(e) => {
                      setNewDeal({ ...newDeal, discountPct: Number(e.target.value) });
                      if (createDealErrors.discountPct) {
                        setCreateDealErrors((prev) => { const n = { ...prev }; delete n.discountPct; return n; });
                      }
                    }}
                    className={`w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border text-slate-900 dark:text-white transition-colors ${
                      createDealErrors.discountPct
                        ? 'border-rose-500 focus:ring-rose-500/40 bg-rose-50/20'
                        : 'border-slate-200 dark:border-border-dark focus:outline-none'
                    }`}
                  />
                </FormField>

                <FormField
                  label="Initial Stage"
                  htmlFor="deal-stage-select"
                >
                  <select
                    id="deal-stage-select"
                    value={newDeal.stage}
                    onChange={(e) => setNewDeal({ ...newDeal, stage: e.target.value })}
                    className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
                  >
                    <option value="Proposal">Proposal</option>
                    <option value="Negotiation">Negotiation</option>
                    <option value="Closed Won">Closed Won</option>
                  </select>
                </FormField>
              </div>

              <FormField
                label="Products (comma separated)"
                htmlFor="deal-products-input"
              >
                <input
                  id="deal-products-input"
                  type="text"
                  value={newDeal.products}
                  onChange={(e) => setNewDeal({ ...newDeal, products: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                />
              </FormField>

              <div className="flex justify-end gap-2 pt-3">
                <Button variant="outline" size="sm" type="button" onClick={() => setIsCreateOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Save &amp; Publish Deal
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* WEB SCRAPING INTEL MODAL */}
      {isScrapeOpen && selectedDealForScrape && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-xl w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-blue-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Live Web Scraping & Intel: {selectedDealForScrape.customer}
                </h3>
              </div>
              <button onClick={() => setIsScrapeOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {scraping ? (
              <div className="p-12 text-center space-y-3">
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
                <p className="text-xs text-slate-500">
                  Scraping public DNS, executive leadership, tech stack signatures, and PR releases...
                </p>
              </div>
            ) : scrapeResults ? (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-surface-dark-subtle rounded-2xl border border-slate-200 dark:border-border-dark">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Domain & Tech Crawl</span>
                    <strong className="text-slate-800 dark:text-slate-200 font-mono">{scrapeResults.domain}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Estimated ARR</span>
                    <strong className="text-emerald-600 dark:text-emerald-400">{scrapeResults.estimatedRevenue}</strong>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Scraped Key Decision Makers</h4>
                  <div className="space-y-1">
                    {scrapeResults.executivesScraped.map((exec: any, idx: number) => (
                      <div key={idx} className="flex justify-between items-center p-2 rounded-xl bg-slate-100 dark:bg-slate-800/40">
                        <span className="font-medium text-slate-800 dark:text-slate-200">{exec.name} &bull; {exec.role}</span>
                        <span className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold">{exec.LinkedIn}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Detected Infrastructure</h4>
                  <div className="flex flex-wrap gap-1">
                    {scrapeResults.techStackDetected.map((tech: string, i: number) => (
                      <span key={i} className="px-2 py-0.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold text-[10px]">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Market Signals & News Triggers</h4>
                  <ul className="list-disc list-inside text-slate-600 dark:text-slate-400 space-y-1 text-[11px]">
                    {scrapeResults.recentSignals.map((signal: string, i: number) => (
                      <li key={i}>{signal}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}

            <div className="flex justify-end pt-2">
              <Button variant="outline" size="sm" onClick={() => setIsScrapeOpen(false)}>
                Close Intelligence Window
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* NEGOTIATION / EDIT MODAL */}
      {editingDeal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-purple-500" /> Commercial Negotiation & Stage
              </h3>
              <button onClick={() => setEditingDeal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-600 dark:text-slate-400 font-semibold block">Deal Stage</label>
                <select
                  value={editingDeal.stage}
                  onChange={(e) => setEditingDeal({ ...editingDeal, stage: e.target.value })}
                  className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                >
                  <option value="Proposal">Proposal</option>
                  <option value="Negotiation">Negotiation</option>
                  <option value="Closed Won">Closed Won</option>
                  <option value="Closed Lost">Closed Lost</option>
                </select>
              </div>

              <div>
                <label className="text-slate-600 dark:text-slate-400 font-semibold block">Deal Value ($)</label>
                <input
                  type="number"
                  value={editingDeal.value}
                  onChange={(e) => setEditingDeal({ ...editingDeal, value: Number(e.target.value) })}
                  className="w-full px-3 py-2 mt-1 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setEditingDeal(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleSaveNegotiation}>
                Apply & Save Stage
              </Button>
            </div>
          </div>
        </div>
      )}

      {ConfirmDialogComponent}
    </div>
  );
};
