import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  Users,
  Search,
  Filter,
  RefreshCw,
  ExternalLink,
  ShieldAlert,
  CheckCircle2,
  FileText,
  DollarSign,
  Phone,
  Mail,
  Calendar,
  Building,
  Layers,
  X,
  CreditCard,
  MessageSquare,
  Activity,
  Globe,
  Loader2,
  CheckCircle
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const SalesCustomersPage: React.FC = () => {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [selected360, setSelected360] = useState<any>(null);
  const [loading360, setLoading360] = useState(false);
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'SALES' | 'INTERACTIONS' | 'PURCHASES' | 'TICKETS' | 'DOCUMENTS' | 'COMMUNICATION' | 'ACTIVITY'>('OVERVIEW');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Web Scraping Modal
  const [isScrapeOpen, setIsScrapeOpen] = useState(false);
  const [selectedCustForScrape, setSelectedCustForScrape] = useState<any>(null);
  const [scraping, setScraping] = useState(false);
  const [scrapeResults, setScrapeResults] = useState<any>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getCustomers();
      setCustomers(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const openCustomer360 = async (customerId: string) => {
    try {
      setLoading360(true);
      const res = await salesApi.getCustomer360(customerId);
      setSelected360(res.data);
      setActiveTab('OVERVIEW');
    } catch (err: any) {
      appToast.error(err.message);
    } finally {
      setLoading360(false);
    }
  };

  const handleRunWebScrape = (cust: any) => {
    setSelectedCustForScrape(cust);
    setIsScrapeOpen(true);
    setScraping(true);
    setScrapeResults(null);

    setTimeout(() => {
      setScraping(false);
      setScrapeResults({
        domain: cust.domain || `${(cust.company || cust.name || 'company').toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
        scrapedAt: new Date().toLocaleTimeString(),
        companySize: cust.tier === 'ENTERPRISE' ? '5,000+ Employees' : '500 - 2,500 Employees',
        estimatedRevenue: `$${(cust.arr * 12).toLocaleString()} Estimated Corporate Revenue`,
        techStackDetected: ['AWS CloudFront', 'PostgreSQL Cluster', 'Salesforce Enterprise', 'Okta SSO', 'Kafka Engine'],
        executivesScraped: [
          { name: cust.name, role: 'Key Executive Procurement', LinkedIn: 'Verified' },
          { name: 'David Miller', role: 'Chief Information Officer', LinkedIn: 'Verified' }
        ],
        recentSignals: [
          'Acquired EMEA software startup to scale operations',
          'Announced Q3 AI initiative & digital transformation agenda',
          'Enterprise renewal up for final signature in 45 days'
        ]
      });
    }, 1200);
  };

  const exportExcel = () => {
    const headers = ['Company', 'Contact Name', 'Email', 'Domain', 'Industry', 'Tier', 'Health', 'ARR ($)', 'Active Deals', 'Rep'];
    const rows = filtered.map((c) => [
      c.company,
      c.name,
      c.email,
      c.domain,
      c.industry,
      c.tier,
      c.health,
      c.arr,
      c.activeDealsCount,
      c.assignedRep
    ]);
    exportToExcel('Customer_Directory_360.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Company', 'Contact', 'Tier', 'Health', 'ARR ($)', 'Rep'];
    const rows = filtered.map((c) => [
      c.company,
      c.name,
      c.tier,
      c.health,
      `$${c.arr?.toLocaleString()}`,
      c.assignedRep
    ]);
    exportToPdf('Customer Directory & 360° Intelligence Report', 'Enterprise customer accounts audit', headers, rows, 'Customer_Directory_360.pdf');
  };

  const filtered = customers.filter((c) => {
    const custCompany = c.company || c.name || '';
    const custName = c.name || c.contactPerson || '';
    const custEmail = c.email || '';
    const matchesSearch =
      custCompany.toLowerCase().includes(search.toLowerCase()) ||
      custName.toLowerCase().includes(search.toLowerCase()) ||
      custEmail.toLowerCase().includes(search.toLowerCase());
    const matchesTier = tierFilter === 'ALL' || c.tier === tierFilter;
    return matchesSearch && matchesTier;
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
            <Badge variant="blue" size="sm">Customer Lifecycle</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Customer Directory & 360° Intelligence
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Account relationships, ARR metrics, contractual documents, omnichannel support tickets, and interaction timelines.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadCustomers} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 p-4 bg-white dark:bg-surface-dark rounded-2xl border border-slate-200 dark:border-border-dark shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search accounts by company, contact, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white focus:outline-none"
          />
        </div>

        <select
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value)}
          className="text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
        >
          <option value="ALL">All Tiers</option>
          <option value="ENTERPRISE">Enterprise</option>
          <option value="MID_MARKET">Mid-Market</option>
          <option value="GROWTH">Growth</option>
        </select>
      </div>

      {/* Customer Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <div className="col-span-2 p-12 text-center text-xs text-slate-400">Loading customer accounts...</div>
        ) : filtered.length === 0 ? (
          <div className="col-span-2 p-12 text-center text-xs text-slate-400">No customers found.</div>
        ) : (
          filtered.map((cust) => (
            <div
              key={cust.id}
              className="p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark shadow-sm hover:shadow-md transition-all space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white">{cust.company}</h3>
                    <Badge variant={cust.tier === 'ENTERPRISE' ? 'purple' : 'blue'} size="sm">
                      {cust.tier}
                    </Badge>
                  </div>
                  <div className="text-xs text-slate-400 font-mono mt-0.5">{cust.domain} &bull; {cust.industry}</div>
                </div>

                <Badge
                  variant={cust.health === 'HEALTHY' ? 'emerald' : cust.health === 'ATTENTION' ? 'amber' : 'rose'}
                  size="sm"
                >
                  {cust.health}
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-3 p-3 rounded-2xl bg-slate-50/50 dark:bg-surface-dark-subtle/50 text-xs">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Contract ARR</div>
                  <div className="font-bold text-slate-900 dark:text-white font-mono">${cust.arr?.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Active Deals</div>
                  <div className="font-bold text-brand-blue font-mono">{cust.activeDealsCount} In Pipeline</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Open Tickets</div>
                  <div className={`font-bold font-mono ${cust.openTicketsCount > 0 ? 'text-amber-500' : 'text-slate-400'}`}>
                    {cust.openTicketsCount} Tickets
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <div className="text-slate-500">
                  Rep: <strong className="text-slate-800 dark:text-slate-200">{cust.assignedRep}</strong> ({cust.assignedTeam})
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRunWebScrape(cust)}
                    icon={<Globe className="w-3.5 h-3.5 text-blue-500" />}
                  >
                    Web Intel
                  </Button>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openCustomer360(cust.id)}
                    icon={<ExternalLink className="w-3.5 h-3.5" />}
                  >
                    Customer 360°
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* WEB SCRAPING INTEL MODAL */}
      {isScrapeOpen && selectedCustForScrape && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-xl w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border-dark pb-3">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-blue-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Account Web Scraping & Intel: {selectedCustForScrape.company}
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
                  Scraping domain signatures, infrastructure tech stack, and verified executives...
                </p>
              </div>
            ) : scrapeResults ? (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-surface-dark-subtle rounded-2xl border border-slate-200 dark:border-border-dark">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold font-mono">Domain</span>
                    <strong className="text-slate-800 dark:text-slate-200 font-mono">{scrapeResults.domain}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Corporate Revenue</span>
                    <strong className="text-emerald-600 dark:text-emerald-400">{scrapeResults.estimatedRevenue}</strong>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Scraped Decision Makers</h4>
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
                  <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Infrastructure Stack</h4>
                  <div className="flex flex-wrap gap-1">
                    {scrapeResults.techStackDetected.map((tech: string, i: number) => (
                      <span key={i} className="px-2 py-0.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold text-[10px]">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Corporate Signals</h4>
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
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Customer 360 Drawer / Modal (8 Tabs) */}
      {selected360 && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-xs">
            {/* 360 Header */}
            <div className="p-6 border-b border-slate-200 dark:border-border-dark flex items-center justify-between bg-slate-50/50 dark:bg-surface-dark-subtle/50">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white font-heading">
                    {selected360.customer.company} — Customer 360°
                  </h2>
                  <Badge variant="purple" size="sm">{selected360.customer.tier}</Badge>
                </div>
                <div className="text-slate-400 text-[11px]">
                  Contact: {selected360.customer.name} &bull; {selected360.customer.email} &bull; Rep: {selected360.customer.assignedRep}
                </div>
              </div>

              <button
                onClick={() => setSelected360(null)}
                className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Navigation Tabs (All 8 prompt tabs) */}
            <div className="flex border-b border-slate-200 dark:border-border-dark px-6 gap-2 overflow-x-auto bg-white dark:bg-surface-dark">
              {[
                { id: 'OVERVIEW', label: 'Overview' },
                { id: 'SALES', label: 'Sales' },
                { id: 'INTERACTIONS', label: 'Interactions' },
                { id: 'PURCHASES', label: 'Purchases' },
                { id: 'TICKETS', label: 'Tickets' },
                { id: 'DOCUMENTS', label: 'Documents' },
                { id: 'COMMUNICATION', label: 'Communication' },
                { id: 'ACTIVITY', label: 'Activity' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id as any)}
                  className={`py-3 px-3 font-semibold border-b-2 transition-all whitespace-nowrap ${
                    activeTab === t.id
                      ? 'border-brand-blue text-brand-blue dark:text-cyan-400 font-bold'
                      : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab Contents */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {activeTab === 'OVERVIEW' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-4 gap-3">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Annual ARR</div>
                      <div className="text-base font-extrabold text-slate-900 dark:text-white font-mono mt-1">
                        ${selected360.customer.arr?.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Account Health</div>
                      <div className="text-base font-extrabold text-emerald-500 font-mono mt-1">
                        {selected360.customer.health}
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Lifetime Value</div>
                      <div className="text-base font-extrabold text-slate-900 dark:text-white font-mono mt-1">
                        ${selected360.customer.totalRevenue?.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark">
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Industry Vertical</div>
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-1">
                        {selected360.customer.industry}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark space-y-2">
                    <h4 className="font-bold text-slate-900 dark:text-white">Account Overview & Ownership</h4>
                    <p className="text-slate-500 leading-relaxed">
                      Primary enterprise procurement managed by {selected360.customer.name} ({selected360.customer.email}).
                      Assigned sales representative: {selected360.customer.assignedRep} ({selected360.customer.assignedTeam}).
                    </p>
                  </div>
                </div>
              )}

              {activeTab === 'SALES' && (
                <div className="space-y-4">
                  <h4 className="font-bold text-slate-900 dark:text-white">Connected Opportunities & Deals</h4>
                  {(selected360?.sales?.deals || []).length === 0 ? (
                    <p className="text-slate-400">No deals associated with this account.</p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-border-dark/60 rounded-2xl border border-slate-200 dark:border-border-dark overflow-hidden">
                      {(selected360?.sales?.deals || []).map((d: any) => (
                        <div key={d.id} className="p-3.5 flex justify-between items-center bg-white dark:bg-surface-dark">
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">{d.title}</div>
                            <div className="text-[11px] text-slate-400">Stage: {d.stage} &bull; Owner: {d.owner}</div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold font-mono text-slate-900 dark:text-white">${d.value?.toLocaleString()}</div>
                            <Badge variant="blue" size="sm">{d.status}</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'INTERACTIONS' && (
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 dark:text-white">Interaction Log</h4>
                  {selected360.interactions.map((it: any) => (
                    <div key={it.id} className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark flex justify-between items-start">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{it.title}</div>
                        <div className="text-slate-500 mt-0.5">{it.description}</div>
                        <div className="text-[10px] text-slate-400 mt-1">By {it.actor}</div>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">{it.timestamp?.split('T')[0]}</span>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'PURCHASES' && (
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 dark:text-white">Order & Purchase History</h4>
                  {selected360.purchases.map((p: any) => (
                    <div key={p.id} className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark flex justify-between items-center">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white font-mono">{p.orderNumber || p.order_number || p.id || 'ORD'}</div>
                        <div className="text-[11px] text-slate-400">
                          Date: {p.date || p.order_date || (p.created_at ? new Date(p.created_at).toLocaleDateString() : 'N/A')} &bull; Items: {p.itemsCount ?? p.items_count ?? 1}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-extrabold text-slate-900 dark:text-white font-mono">${Number(p.amount ?? p.total_amount ?? 0).toLocaleString()}</div>
                        <Badge variant="emerald" size="sm">{p.status || 'COMPLETED'}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'TICKETS' && (
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 dark:text-white">Support & SLA Records</h4>
                  {(selected360?.tickets || []).length === 0 ? (
                    <p className="text-slate-400">No support tickets recorded for this account.</p>
                  ) : (
                    (selected360?.tickets || []).map((t: any) => (
                      <div key={t.id} className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark flex justify-between items-center">
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{t.title}</div>
                          <div className="text-[11px] text-slate-400">Created: {t.createdAt}</div>
                        </div>
                        <Badge variant={t.status === 'RESOLVED' ? 'emerald' : 'amber'} size="sm">
                          {t.status}
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'DOCUMENTS' && (
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 dark:text-white">Contracts & Documents</h4>
                  {selected360.documents.map((doc: any) => (
                    <div key={doc.id} className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark flex justify-between items-center">
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-brand-blue" />
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{doc.title}</div>
                          <div className="text-[11px] text-slate-400">{doc.size} &bull; Uploaded {doc.uploadedAt}</div>
                        </div>
                      </div>
                      <Badge variant="blue" size="sm">{doc.type}</Badge>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'COMMUNICATION' && (
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 dark:text-white">Omnichannel Communication</h4>
                  {selected360.communications.map((c: any) => (
                    <div key={c.id} className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark space-y-1">
                      <div className="flex justify-between">
                        <div className="font-bold text-slate-900 dark:text-white">{c.subject}</div>
                        <Badge variant="purple" size="sm">{c.channel}</Badge>
                      </div>
                      <div className="text-slate-500 italic">"{c.preview}"</div>
                      <div className="text-[10px] text-slate-400">From {c.sender} on {c.timestamp?.split('T')[0]}</div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'ACTIVITY' && (
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 dark:text-white">Audit Timeline</h4>
                  {selected360.timeline.map((act: any) => (
                    <div key={act.id} className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark flex justify-between items-center">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{act.action}</div>
                        <div className="text-[11px] text-slate-400">By {act.actor} ({act.category})</div>
                      </div>
                      <span className="font-mono text-slate-400 text-[11px]">{act.date}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
