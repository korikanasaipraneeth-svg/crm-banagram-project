import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Search,
  Plus,
  ArrowRight,
  TrendingUp,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  DollarSign,
  Briefcase,
  Layers,
  MapPin,
  RefreshCw,
  X,
  AlertTriangle
} from 'lucide-react';
import { customerAccountApi, CustomerAccount } from '../../services/customerAccountApi';
import { useAuth } from '../../context/AuthContext';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const CustomerAccountListPage: React.FC = () => {
  const navigate = useNavigate();
  const { tenantId, currentUser } = useAuth();

  const [accounts, setAccounts] = useState<CustomerAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTier, setSelectedTier] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'arr' | 'health' | 'name'>('arr');

  // Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    legalName: '',
    accountType: 'Enterprise' as CustomerAccount['accountType'],
    tier: 'Tier 1' as CustomerAccount['tier'],
    industry: 'Financial Technology',
    region: 'North America',
    website: '',
    email: '',
    phone: '',
    city: '',
    state: '',
    country: 'United States',
    annualRevenue: 100000,
  });

  const loadAccounts = async (overrides?: { search?: string; tier?: string; status?: string }) => {
    setIsLoading(true);
    setError(null);
    const activeSearch = overrides?.search !== undefined ? overrides.search : searchTerm;
    const activeTier = overrides?.tier !== undefined ? overrides.tier : selectedTier;
    const activeStatus = overrides?.status !== undefined ? overrides.status : selectedStatus;
    try {
      const data = await customerAccountApi.getAccounts({
        search: activeSearch || undefined,
        tier: activeTier !== 'ALL' ? activeTier : undefined,
        status: activeStatus !== 'ALL' ? activeStatus : undefined,
      });
      setAccounts(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load customer accounts');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, [selectedTier, selectedStatus]);

  const [liveSynced, setLiveSynced] = useState(false);

  // Subscribe to real-time events
  useEffect(() => {
    const unsubscribe = customerAccountApi.subscribeToCustomerEvents((event, data) => {
      setLiveSynced(true);
      if (event === 'account-created' || event === 'account-updated') {
        loadAccounts();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadAccounts();
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setIsSubmitting(true);
    try {
      const created = await customerAccountApi.createAccount({
        name: formData.name,
        legalName: formData.legalName || formData.name,
        accountType: formData.accountType,
        tier: formData.tier,
        industry: formData.industry,
        region: formData.region,
        website: formData.website || 'https://example.com',
        email: formData.email || 'contact@example.com',
        phone: formData.phone || '+1 555-000-0000',
        annualRevenue: Number(formData.annualRevenue) || 0,
        address: {
          street: '100 Business Way',
          city: formData.city || 'New York',
          state: formData.state || 'NY',
          postalCode: '10001',
          country: formData.country,
        },
      });
      setIsCreateModalOpen(false);
      setFormData({
        name: '',
        legalName: '',
        accountType: 'Enterprise',
        tier: 'Tier 1',
        industry: 'Financial Technology',
        region: 'North America',
        website: '',
        email: '',
        phone: '',
        city: '',
        state: '',
        country: 'United States',
        annualRevenue: 100000,
      });
      navigate(`/app/customer-accounts/${created.id}`);
    } catch (err: any) {
      appToast.error(err.message || 'Failed to create customer account');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter & sort in memory for quick responsive UI
  const filteredAccounts = accounts
    .filter(a => {
      if (!searchTerm) return true;
      const q = searchTerm.toLowerCase();
      return (
        a.name.toLowerCase().includes(q) ||
        (a.legalName && a.legalName.toLowerCase().includes(q)) ||
        a.industry.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'arr') return b.annualRevenue - a.annualRevenue;
      if (sortBy === 'health') return b.healthScore - a.healthScore;
      return a.name.localeCompare(b.name);
    });

  // Calculate aggregates for Bento KPI cards
  const totalARR = accounts.reduce((acc, curr) => acc + Number(curr.annualRevenue || 0), 0);
  const tier1Count = accounts.filter(a => a.tier === 'Tier 1').length;
  const atRiskCount = accounts.filter(a => a.healthStatus === 'CRITICAL' || a.healthStatus === 'NEEDS_ATTENTION' || a.status === 'At Risk').length;
  const avgHealth = accounts.length > 0 ? Math.round(accounts.reduce((sum, a) => sum + Number(a.healthScore || 0), 0) / accounts.length) : 0;

  const handleExportExcel = () => {
    const headers = ['Account ID', 'Account Name', 'Legal Name', 'Type', 'Tier', 'Status', 'Health Score', 'ARR ($)', 'Industry', 'Region', 'City', 'Country'];
    const rows = filteredAccounts.map(a => [
      a.id,
      a.name,
      a.legalName || a.name,
      a.accountType,
      a.tier,
      a.status,
      `${a.healthScore}/100`,
      a.annualRevenue,
      a.industry,
      a.region,
      a.address?.city || '',
      a.address?.country || ''
    ]);
    exportToExcel('Customer_Accounts_Directory', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Account Name', 'Type', 'Tier', 'Status', 'Health Score', 'ARR ($)', 'Industry', 'Region'];
    const rows = filteredAccounts.map(a => [
      a.name,
      a.accountType,
      a.tier,
      a.status,
      `${a.healthScore}/100`,
      `$${(a.annualRevenue || 0).toLocaleString()}`,
      a.industry,
      a.region
    ]);
    exportToPdf('Customer Accounts Directory Report', 'Authoritative view of client organizations and health signals', headers, rows, 'Customer_Accounts_Directory');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-blue dark:text-cyan-400">
            <Building2 className="w-4 h-4" />
            <span>Customer Accounts Directory</span>
            {liveSynced && (
              <span className="flex items-center gap-1 text-[10px] text-emerald-500 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE SYNC
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
            Customer Organizations & 360°
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Authoritative enterprise view of client organizations, health signals, contracts, and commercial operations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ExportButtons
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={filteredAccounts.length === 0}
          />
          <Button
            variant="neutral"
            size="sm"
            onClick={async () => {
              setSearchTerm('');
              setSelectedTier('ALL');
              setSelectedStatus('ALL');
              await loadAccounts({ search: '', tier: 'ALL', status: 'ALL' });
            }}
            disabled={isLoading}
            className="flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>

          {currentUser?.role !== 'Customer / Client' && currentUser?.role !== 'Customer Account' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-1.5 shadow-sm shadow-brand-blue/30"
            >
              <Plus className="w-4 h-4" />
              <span>New Customer Account</span>
            </Button>
          )}
        </div>
      </div>

      {/* Bento Metric Cards (110 - 140px) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Accounts */}
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-4 rounded-2xl shadow-sm flex flex-col justify-between h-[125px]">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Total Customer Accounts</span>
            <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-brand-blue dark:text-cyan-400">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">{accounts.length}</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
              <span className="text-emerald-500 font-semibold">{tier1Count} Tier 1</span>
              <span>• Strategic & Enterprise</span>
            </div>
          </div>
        </div>

        {/* Total ARR */}
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-4 rounded-2xl shadow-sm flex flex-col justify-between h-[125px]">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Customer Total ARR</span>
            <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              ${(totalARR / 1000).toFixed(1)}k
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              <span>Recurring contracted annual base</span>
            </div>
          </div>
        </div>

        {/* Average Health Score */}
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-4 rounded-2xl shadow-sm flex flex-col justify-between h-[125px]">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Average Health Index</span>
            <div className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span>{avgHealth}/100</span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                avgHealth >= 80 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
              }`}>
                {avgHealth >= 80 ? 'OPTIMAL' : 'MONITOR'}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Multi-signal telemetry calculation
            </div>
          </div>
        </div>

        {/* Accounts Needing Attention */}
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 p-4 rounded-2xl shadow-sm flex flex-col justify-between h-[125px]">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Attention / At Risk</span>
            <div className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {atRiskCount}
            </div>
            <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5 flex items-center gap-1 font-medium">
              <AlertTriangle className="w-3 h-3" />
              <span>Requires proactive CSM review</span>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search bar */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by customer name, legal entity, industry, or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/30 dark:focus:ring-cyan-500/30 text-slate-800 dark:text-slate-200"
            />
          </form>

          {/* Controls */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Tier Filter */}
            <select
              value={selectedTier}
              onChange={(e) => setSelectedTier(e.target.value)}
              className="text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-700 dark:text-slate-300 font-medium focus:outline-none"
            >
              <option value="ALL">All Tiers</option>
              <option value="Tier 1">Tier 1 (Strategic)</option>
              <option value="Tier 2">Tier 2 (Enterprise)</option>
              <option value="Tier 3">Tier 3 (Mid-Market)</option>
            </select>

            {/* Status Filter */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-700 dark:text-slate-300 font-medium focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Onboarding">Onboarding</option>
              <option value="At Risk">At Risk</option>
              <option value="Delinquent">Delinquent</option>
            </select>

            {/* Sort Selector */}
            <select
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-700 dark:text-slate-300 font-medium focus:outline-none"
            >
              <option value="arr">Sort: Highest ARR</option>
              <option value="health">Sort: Health Score</option>
              <option value="name">Sort: Organization Name</option>
            </select>
          </div>
        </div>
      </div>

      {/* Accounts Directory Grid / Table */}
      {isLoading ? (
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-12 text-center">
          <div className="w-8 h-8 border-3 border-brand-blue border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-3 font-medium">Loading customer accounts...</p>
        </div>
      ) : error ? (
        <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-6 text-center text-rose-700 dark:text-rose-400 text-sm">
          <p className="font-semibold">Unable to fetch customer organizations</p>
          <p className="mt-1">{error}</p>
          <Button variant="neutral" size="sm" onClick={() => loadAccounts()} className="mt-3">
            Retry Connection
          </Button>
        </div>
      ) : filteredAccounts.length === 0 ? (
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-12 text-center">
          <Building2 className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">No customer accounts found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1">
            {searchTerm || selectedTier !== 'ALL' || selectedStatus !== 'ALL'
              ? 'No customer accounts match the active filter criteria. Try adjusting or clearing your filters.'
              : 'No customer accounts currently registered in this organization tenant.'}
          </p>
          {(searchTerm || selectedTier !== 'ALL' || selectedStatus !== 'ALL') && (
            <Button
              variant="neutral"
              size="sm"
              onClick={() => {
                setSearchTerm('');
                setSelectedTier('ALL');
                setSelectedStatus('ALL');
                loadAccounts({ search: '', tier: 'ALL', status: 'ALL' });
              }}
              className="mt-4"
            >
              Clear Filters
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredAccounts.map((account) => {
            const healthColor =
              account.healthStatus === 'HEALTHY'
                ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/40'
                : account.healthStatus === 'NEEDS_ATTENTION'
                ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/40'
                : 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/40';

            return (
              <div
                key={account.id}
                onClick={() => navigate(`/app/customer-accounts/${account.id}`)}
                className="group cursor-pointer bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 hover:border-brand-blue/50 dark:hover:border-cyan-500/50 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Top row: Avatar + Name + Health Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-brand-blue/10 to-indigo-500/10 dark:from-brand-blue/20 dark:to-cyan-500/20 border border-slate-200 dark:border-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                        {account.logoUrl ? (
                          <img src={account.logoUrl} alt={account.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="font-extrabold text-brand-blue dark:text-cyan-400 text-lg">
                            {account.name.charAt(0)}
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-900 dark:text-white text-base group-hover:text-brand-blue dark:group-hover:text-cyan-400 transition-colors">
                            {account.name}
                          </h3>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono text-[11px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 rounded">
                            {account.id}
                          </span>
                          <span>•</span>
                          <span>{account.industry}</span>
                        </div>
                      </div>
                    </div>

                    {/* Health score pill */}
                    <div className={`px-2.5 py-1 rounded-full text-xs font-bold border flex items-center gap-1 shrink-0 ${healthColor}`}>
                      <span>Health {account.healthScore}%</span>
                    </div>
                  </div>

                  {/* Badges / Tags */}
                  <div className="flex items-center gap-1.5 flex-wrap mt-4">
                    <Badge variant={account.tier === 'Tier 1' ? 'purple' : 'neutral'} size="xs">
                      {account.tier}
                    </Badge>
                    <Badge variant={account.accountType === 'Enterprise' ? 'info' : 'neutral'} size="xs">
                      {account.accountType}
                    </Badge>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 ml-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {account.region}
                    </span>
                  </div>

                  {/* Commercial Snapshot Grid */}
                  <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-center">
                    <div className="bg-slate-50/70 dark:bg-slate-900/40 p-2 rounded-xl">
                      <div className="text-[10px] text-slate-400 font-medium uppercase">Contract ARR</div>
                      <div className="text-sm font-black text-slate-800 dark:text-slate-100 mt-0.5">
                        ${(account.annualRevenue || 0).toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-slate-50/70 dark:bg-slate-900/40 p-2 rounded-xl">
                      <div className="text-[10px] text-slate-400 font-medium uppercase">Subscriptions</div>
                      <div className="text-sm font-black text-slate-800 dark:text-slate-100 mt-0.5">
                        {account.activeSubscriptionsCount || 0} Active
                      </div>
                    </div>
                    <div className="bg-slate-50/70 dark:bg-slate-900/40 p-2 rounded-xl">
                      <div className="text-[10px] text-slate-400 font-medium uppercase">Open Issues</div>
                      <div className="text-sm font-black text-slate-800 dark:text-slate-100 mt-0.5">
                        {account.openTicketsCount || 0} Tickets
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer: Owner + CTA */}
                <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                  <div className="text-slate-500 dark:text-slate-400">
                    <span className="text-slate-400">Owner:</span>{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{account.ownerName || 'Unassigned'}</span>
                  </div>

                  <div className="text-brand-blue dark:text-cyan-400 font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    <span>Open Customer 360°</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Customer Account Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full p-6 shadow-2xl relative my-8">
            <button
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-blue dark:text-cyan-400">
              <Building2 className="w-4 h-4" />
              <span>Create Customer Account</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
              Onboard Enterprise Organization
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Registers client account in the authoritative CRM backend with multi-tenant isolation.
            </p>

            <form onSubmit={handleCreateAccount} className="space-y-4 mt-5">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Organization Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Global Tech"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 text-slate-800 dark:text-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Legal Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Apex Global Technologies LLC"
                    value={formData.legalName}
                    onChange={(e) => setFormData({ ...formData, legalName: e.target.value })}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Account Type
                  </label>
                  <select
                    value={formData.accountType}
                    onChange={(e: any) => setFormData({ ...formData, accountType: e.target.value })}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2 py-2.5 focus:outline-none text-slate-800 dark:text-slate-200"
                  >
                    <option value="Enterprise">Enterprise</option>
                    <option value="Strategic">Strategic</option>
                    <option value="Mid-Market">Mid-Market</option>
                    <option value="SMB">SMB</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Account Tier
                  </label>
                  <select
                    value={formData.tier}
                    onChange={(e: any) => setFormData({ ...formData, tier: e.target.value })}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2 py-2.5 focus:outline-none text-slate-800 dark:text-slate-200"
                  >
                    <option value="Tier 1">Tier 1 (Strategic)</option>
                    <option value="Tier 2">Tier 2 (Enterprise)</option>
                    <option value="Tier 3">Tier 3 (Mid-Market)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Contracted ARR ($)
                  </label>
                  <input
                    type="number"
                    value={formData.annualRevenue}
                    onChange={(e) => setFormData({ ...formData, annualRevenue: Number(e.target.value) })}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 focus:outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Industry
                  </label>
                  <input
                    type="text"
                    value={formData.industry}
                    onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 focus:outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Region
                  </label>
                  <input
                    type="text"
                    value={formData.region}
                    onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 focus:outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Corporate Email
                  </label>
                  <input
                    type="email"
                    placeholder="accounts@apex.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 focus:outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Direct Phone
                  </label>
                  <input
                    type="text"
                    placeholder="+1 (555) 000-0000"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 focus:outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="neutral"
                  size="sm"
                  onClick={() => setIsCreateModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={isSubmitting}
                >
                  Confirm & Initialize Account
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerAccountListPage;
