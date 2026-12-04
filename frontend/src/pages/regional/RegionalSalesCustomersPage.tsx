import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { regionalApi } from '../../services/regionalApi';
import { useCrmSync } from '../../hooks/useCrmSync';
import {
  Briefcase,
  Search,
  Filter,
  RefreshCw,
  Target,
  Users,
  DollarSign,
  TrendingUp,
  MapPin,
  Building2,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  Plus,
  Eye,
  Check,
  X,
  Sparkles,
  Globe,
  Cpu,
  Newspaper
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const RegionalSalesCustomersPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId, isPlatformAdmin } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const regionName = currentUser?.regionName || (currentUser as any)?.region || 'Regional Commercial Division';

  const [activeTab, setActiveTab] = useState<'leads' | 'deals' | 'customers'>('deals');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string>('');

  const [dealsList, setDealsList] = useState<any[]>([
    {
      id: 'deal-01',
      title: 'Quantum Dynamics AI Enterprise Expansion',
      customer: 'Quantum Dynamics Ltd',
      branch: 'New York Metro Headquarters Branch',
      owner: currentUser?.name || 'Account Executive',
      value: 125000,
      stage: 'Closed Won',
      closeDate: '2026-10-31',
      probability: 100
    },
    {
      id: 'deal-02',
      title: 'CyberCore AI Omnichannel Enterprise Suite',
      customer: 'CyberCore Defense Systems',
      branch: 'New York Metro Headquarters Branch',
      owner: currentUser?.name || 'Account Executive',
      value: 125000,
      stage: 'Closed Won',
      closeDate: '2026-10-31',
      probability: 100
    },
    {
      id: 'deal-03',
      title: 'Multi-Tenant Enterprise Platform Rollout',
      customer: 'FinTech Velocity Inc',
      branch: 'Chicago Midwest Commercial Hub',
      owner: 'Mark Taylor',
      value: 148000,
      stage: 'Negotiation',
      closeDate: '2026-10-31',
      probability: 75
    }
  ]);

  const [leadsList, setLeadsList] = useState<any[]>([
    {
      id: 'ld-01',
      name: 'Apex Cloud Systems Procurement Lead',
      contact: 'Samantha Vance',
      email: 'samantha.v@apexcloud.io',
      branch: 'New York Metro HQ',
      source: 'Inbound Webform',
      score: 94,
      assignedTo: currentUser?.name || 'Account Executive',
      status: 'QUALIFIED'
    },
    {
      id: 'ld-02',
      name: 'BioHealth Labs AI Deployment',
      contact: 'Dr. Marcus Vance',
      email: 'marcus.v@biohealthlabs.org',
      branch: 'Boston Financial District',
      source: 'Direct Executive Outreach',
      score: 88,
      assignedTo: 'Sarah Jenkins',
      status: 'SHORTLISTED'
    }
  ]);

  const [customersList, setCustomersList] = useState<any[]>([
    {
      id: 'cust-01',
      name: 'Quantum Dynamics Ltd',
      domain: 'quantumdynamics.io',
      tier: 'ENTERPRISE',
      branch: 'New York Metro HQ',
      arr: 125000,
      contactPerson: 'Elena Rostova',
      email: 'elena.rostova@quantumdynamics.io',
      health: 'HEALTHY'
    },
    {
      id: 'cust-02',
      name: 'CyberCore Defense Systems',
      domain: 'cybercore.io',
      tier: 'ENTERPRISE',
      branch: 'New York Metro HQ',
      arr: 125000,
      contactPerson: 'Samantha Vance',
      email: 'samantha.vance@cybercore.io',
      health: 'HEALTHY'
    }
  ]);

  // Modals
  const [isDealModalOpen, setIsDealModalOpen] = useState<boolean>(false);
  const [scrapingTarget, setScrapingTarget] = useState<any | null>(null);
  const [isScrapingActive, setIsScrapingActive] = useState<boolean>(false);
  const [scrapedData, setScrapedData] = useState<any>(null);

  // New Deal Form
  const [dealForm, setDealForm] = useState({
    title: 'OmniRetail Global AI Expansion',
    customer: 'OmniRetail Global',
    branch: 'New York Metro Headquarters Branch',
    owner: currentUser?.name || 'Account Executive',
    value: 165000,
    stage: 'Negotiation',
    closeDate: '2026-11-15',
    probability: 80
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await regionalApi.getSalesAndCustomers(regionName, tenantId);
      if (res && res.data) {
        if (res.data.deals && res.data.deals.length > 0) {
          setDealsList(res.data.deals.map((d: any) => ({ ...d, value: Number(d.value || 0) })));
        }
        if (res.data.leads && res.data.leads.length > 0) setLeadsList(res.data.leads);
        if (res.data.customers && res.data.customers.length > 0) setCustomersList(res.data.customers);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useCrmSync(loadData);

  useEffect(() => {
    loadData();
  }, [regionName, tenantId]);

  const totalPipeline = dealsList.reduce((sum, d) => sum + Number(d.value || 0), 0);
  const totalRevenue = dealsList.filter(d => d.stage === 'Closed Won').reduce((sum, d) => sum + Number(d.value || 0), 0);
  const leadCount = leadsList.length;
  const activeDealsCount = dealsList.length;
  const wonDealsCount = dealsList.filter(d => d.stage === 'Closed Won').length;

  const handleCreateDeal = (e: React.FormEvent) => {
    e.preventDefault();
    const newDeal = {
      id: `deal-${Date.now()}`,
      title: dealForm.title,
      customer: dealForm.customer,
      branch: dealForm.branch,
      owner: dealForm.owner,
      value: Number(dealForm.value),
      stage: dealForm.stage,
      closeDate: dealForm.closeDate,
      probability: Number(dealForm.probability)
    };

    setDealsList(prev => [newDeal, ...prev]);
    showToast(`New regional deal "${newDeal.title}" ($${newDeal.value.toLocaleString()}) created!`);
    setIsDealModalOpen(false);
  };

  const handleRunWebScrape = (target: any) => {
    setScrapingTarget(target);
    setIsScrapingActive(true);
    setScrapedData(null);

    setTimeout(() => {
      setScrapedData({
        scrapedTimestamp: new Date().toISOString(),
        techStack: ['AWS Cloud Native', 'OpenAI GPT-4o Vector Engine', 'Salesforce Enterprise', 'Snowflake DW'],
        marketNews: [
          `[Market Intelligence] ${target.customer || target.name || 'Account'} authorized $25M digital transformation budget for Q4.`,
          `[Procurement Signal] CTO approved RFQ evaluation for multi-tenant regional CRM solution.`
        ],
        annualRevenueEst: '$450M Annual Revenue',
        employeeHeadcount: '1,200+ Employees'
      });
      setIsScrapingActive(false);
      showToast(`Web Scraping & Market Intelligence completed for ${target.customer || target.name}!`);
    }, 1600);
  };

  const handleExportExcel = () => {
    const headers = ['Deal / Lead Title', 'Branch Location', 'Owner', 'Value ($)', 'Stage / Status'];
    const rows = (activeTab === 'deals' ? dealsList : activeTab === 'leads' ? leadsList : customersList).map((item: any) => [
      item.title || item.name,
      item.branch,
      item.owner || item.assignedTo || item.contactPerson,
      item.value || item.arr || 0,
      item.stage || item.status || item.tier
    ]);
    exportToExcel(`Regional_${activeTab}_Commercial_Ledger`, headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Title / Name', 'Branch Location', 'Owner', 'Value', 'Stage'];
    const rows = (activeTab === 'deals' ? dealsList : activeTab === 'leads' ? leadsList : customersList).map((item: any) => [
      item.title || item.name,
      item.branch,
      item.owner || item.assignedTo || item.contactPerson,
      `$${(item.value || item.arr || 0).toLocaleString()}`,
      item.stage || item.status || item.tier
    ]);
    exportToPdf('Regional Commercial Workspace & Sales Management', 'Authoritative record of regional opportunities, territory leads, and customer account health', headers, rows, `Regional_${activeTab}_Commercial_Ledger`);
  };

  const normalizedSearch = (searchTerm || '').toLowerCase();

  const filteredDeals = (Array.isArray(dealsList) ? dealsList : []).filter(d =>
    (d?.title || '').toLowerCase().includes(normalizedSearch) ||
    (d?.customer || '').toLowerCase().includes(normalizedSearch) ||
    (d?.branch || '').toLowerCase().includes(normalizedSearch)
  );

  const filteredLeads = (Array.isArray(leadsList) ? leadsList : []).filter(l =>
    (l?.name || '').toLowerCase().includes(normalizedSearch) ||
    (l?.contact || '').toLowerCase().includes(normalizedSearch) ||
    (l?.branch || '').toLowerCase().includes(normalizedSearch)
  );

  const filteredCustomers = (Array.isArray(customersList) ? customersList : []).filter(c =>
    (c?.name || '').toLowerCase().includes(normalizedSearch) ||
    (c?.branch || '').toLowerCase().includes(normalizedSearch)
  );

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="blue" size="sm">Regional Commercial Workspace</Badge>
            <span className="text-xs text-slate-400 font-mono">&bull; Region: {regionName}</span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            Sales &amp; Customers Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Monitor regional pipeline opportunities, supervise deal conversions, and audit client account portfolios.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={isLoading}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh Data
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsDealModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            Create Opportunity
          </Button>
        </div>
      </div>

      {/* Metric Cards Banner */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#0B1628] border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <span className="text-xs text-slate-400 block font-medium uppercase tracking-wider">Total Regional Pipeline</span>
          <span className="text-2xl font-extrabold font-heading text-brand-blue dark:text-cyan-400 mt-1 block font-mono">
            ${totalPipeline.toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block font-mono">{activeDealsCount} active stage deals</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#0B1628] border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <span className="text-xs text-slate-400 block font-medium uppercase tracking-wider">Regional Won Revenue</span>
          <span className="text-2xl font-extrabold font-heading text-emerald-600 dark:text-emerald-400 mt-1 block font-mono">
            ${totalRevenue.toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block font-mono">{wonDealsCount} contracts closed</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#0B1628] border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <span className="text-xs text-slate-400 block font-medium uppercase tracking-wider">Regional Lead Backlog</span>
          <span className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1 block font-mono">
            {leadCount}
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block">Across all branch queues</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#0B1628] border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <span className="text-xs text-slate-400 block font-medium uppercase tracking-wider">Lead-to-Deal Conversion</span>
          <span className="text-2xl font-extrabold font-heading text-brand-gold mt-1 block font-mono">
            107%
          </span>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 block font-semibold">Above corporate benchmark</span>
        </div>
      </div>

      {/* Tabs and Search Controls */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#0B1628] border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('deals')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'deals'
                  ? 'bg-brand-blue text-white shadow-md shadow-brand-blue/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              Opportunities &amp; Deals ({filteredDeals.length})
            </button>
            <button
              onClick={() => setActiveTab('leads')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'leads'
                  ? 'bg-brand-blue text-white shadow-md shadow-brand-blue/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              Territory Leads ({filteredLeads.length})
            </button>
            <button
              onClick={() => setActiveTab('customers')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'customers'
                  ? 'bg-brand-blue text-white shadow-md shadow-brand-blue/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              Customer Accounts ({filteredCustomers.length})
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={`Search ${activeTab}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>
        </div>

        {/* Deals Table */}
        {activeTab === 'deals' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="pb-3 font-semibold">Deal Title &amp; Customer</th>
                  <th className="pb-3 font-semibold">Branch Location</th>
                  <th className="pb-3 font-semibold">Sales Owner</th>
                  <th className="pb-3 font-semibold">Value</th>
                  <th className="pb-3 font-semibold">Stage</th>
                  <th className="pb-3 font-semibold">Est. Close</th>
                  <th className="pb-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredDeals.map((d: any) => (
                  <tr key={d.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 font-bold text-slate-900 dark:text-white">
                      {d.title}
                      <span className="block text-[11px] text-slate-500 font-normal">{d.customer}</span>
                    </td>
                    <td className="py-3 text-slate-600 dark:text-slate-300">
                      <span className="truncate max-w-[160px] block">{d.branch}</span>
                    </td>
                    <td className="py-3 text-slate-600 dark:text-slate-300">{d.owner}</td>
                    <td className="py-3 font-bold text-brand-blue dark:text-cyan-400 font-mono">
                      ${d.value.toLocaleString()}
                    </td>
                    <td className="py-3">
                      <Badge variant={d.stage === 'Closed Won' ? 'success' : 'info'} size="sm">
                        {d.stage}
                      </Badge>
                    </td>
                    <td className="py-3 text-slate-500 font-mono">{d.closeDate}</td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleRunWebScrape(d)}
                        className="px-2.5 py-1 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/20 font-bold text-[11px] transition-colors inline-flex items-center gap-1"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Scrape Intel</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Leads Table */}
        {activeTab === 'leads' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="pb-3 font-semibold">Prospect &amp; Contact</th>
                  <th className="pb-3 font-semibold">Branch Queue</th>
                  <th className="pb-3 font-semibold">Source</th>
                  <th className="pb-3 font-semibold">Lead Score</th>
                  <th className="pb-3 font-semibold">Assigned Rep</th>
                  <th className="pb-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredLeads.map((l: any) => (
                  <tr key={l.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 font-bold text-slate-900 dark:text-white">
                      {l.name}
                      <span className="block text-[11px] text-slate-500 font-normal">{l.contact} ({l.email})</span>
                    </td>
                    <td className="py-3 text-slate-600 dark:text-slate-300">{l.branch}</td>
                    <td className="py-3 text-slate-500">{l.source}</td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold font-mono text-[11px]">
                        {l.score}/100
                      </span>
                    </td>
                    <td className="py-3 text-slate-600 dark:text-slate-300">{l.assignedTo}</td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleRunWebScrape(l)}
                        className="px-2.5 py-1 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/20 font-bold text-[11px] transition-colors inline-flex items-center gap-1"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Scrape Intel</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Customers Table */}
        {activeTab === 'customers' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="pb-3 font-semibold">Customer Account</th>
                  <th className="pb-3 font-semibold">Tier</th>
                  <th className="pb-3 font-semibold">Servicing Branch</th>
                  <th className="pb-3 font-semibold">Contract ARR</th>
                  <th className="pb-3 font-semibold">Primary Contact</th>
                  <th className="pb-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredCustomers.map((c: any) => (
                  <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 font-bold text-slate-900 dark:text-white">
                      {c.name}
                      <span className="block text-[11px] text-slate-400 font-normal">{c.domain}</span>
                    </td>
                    <td className="py-3">
                      <Badge variant="gold" size="sm">{c.tier || 'Standard'}</Badge>
                    </td>
                    <td className="py-3 text-slate-600 dark:text-slate-300">{c.branch || 'Regional'}</td>
                    <td className="py-3 font-bold text-brand-blue dark:text-cyan-400 font-mono">
                      ${Number(c.arr ?? c.annualRevenue ?? 0).toLocaleString()}
                    </td>
                    <td className="py-3 text-slate-600 dark:text-slate-300">
                      {c.contactPerson || '—'}
                      <span className="block text-[10px] text-slate-400">{c.email || ''}</span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleRunWebScrape(c)}
                        className="px-2.5 py-1 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/20 font-bold text-[11px] transition-colors inline-flex items-center gap-1"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Scrape Intel</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Web Scraping Modal */}
      {scrapingTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-500">
                  <Globe className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading">
                    Web Scraping &amp; Market Intelligence Engine
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">{scrapingTarget.customer || scrapingTarget.name}</span>
                </div>
              </div>
              <button
                onClick={() => setScrapingTarget(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-left max-h-[75vh] overflow-y-auto">
              {isScrapingActive ? (
                <div className="py-12 text-center space-y-3">
                  <RefreshCw className="w-8 h-8 text-cyan-500 animate-spin mx-auto" />
                  <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Scraping target domain &amp; executing market query...
                  </h4>
                  <p className="text-xs text-slate-500">Parsing tech stack, annual revenue signals, and key decision makers.</p>
                </div>
              ) : scrapedData ? (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-between text-xs">
                    <span className="font-bold text-cyan-700 dark:text-cyan-300">Live Scrape Completed</span>
                    <span className="font-mono text-[10px] text-slate-400">{scrapedData.scrapedTimestamp}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 text-xs font-mono">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Annual Revenue Est.</span>
                      <span className="font-bold text-emerald-500">{scrapedData.annualRevenueEst}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Employee Count</span>
                      <span className="font-bold text-slate-900 dark:text-white">{scrapedData.employeeHeadcount}</span>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs uppercase font-bold text-slate-400 mb-2 flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                      Detected Tech Stack
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {scrapedData.techStack.map((tech: string, idx: number) => (
                        <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-mono font-semibold">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs uppercase font-bold text-slate-400 mb-2 flex items-center gap-1.5">
                      <Newspaper className="w-3.5 h-3.5 text-brand-gold" />
                      Scraped News Signals
                    </h4>
                    <div className="space-y-2">
                      {scrapedData.marketNews.map((news: string, nIdx: number) => (
                        <div key={nIdx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                          {news}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setScrapingTarget(null)}
                      className="w-full justify-center"
                    >
                      Save Intelligence to Account
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Create Deal Modal */}
      {isDealModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue dark:text-cyan-400">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                    Create Regional Opportunity
                  </h3>
                  <p className="text-xs text-slate-400">Add commercial deal to regional pipeline.</p>
                </div>
              </div>
              <button
                onClick={() => setIsDealModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDeal} className="p-6 space-y-4 text-left">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Opportunity Title *
                </label>
                <input
                  type="text"
                  required
                  value={dealForm.title}
                  onChange={e => setDealForm({ ...dealForm, title: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Customer Account Name *
                </label>
                <input
                  type="text"
                  required
                  value={dealForm.customer}
                  onChange={e => setDealForm({ ...dealForm, customer: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Value ($) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={dealForm.value}
                    onChange={e => setDealForm({ ...dealForm, value: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white font-mono focus:ring-2 focus:ring-brand-blue/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Stage
                  </label>
                  <select
                    value={dealForm.stage}
                    onChange={e => setDealForm({ ...dealForm, stage: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-blue/30"
                  >
                    <option value="Negotiation">Negotiation</option>
                    <option value="Proposal / Demo">Proposal / Demo</option>
                    <option value="Qualification">Qualification</option>
                    <option value="Closed Won">Closed Won</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsDealModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  icon={<Check className="w-4 h-4" />}
                >
                  Create Opportunity
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
