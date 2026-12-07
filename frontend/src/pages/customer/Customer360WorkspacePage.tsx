import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { DynamicCustomFieldsSection } from '../../components/customFields/DynamicCustomFieldsSection';
import { CustomerSuccessPanel } from '../../components/customer/CustomerSuccessPanel';
import {
  HeartPulse,
  Building2,
  Users,
  ShieldCheck,
  ShieldAlert,
  CreditCard,
  DollarSign,
  FileText,
  Layers,
  LifeBuoy,
  MessageSquare,
  CheckSquare,
  TrendingUp,
  Activity,
  Bot,
  PieChart,
  FolderOpen,
  Lock,
  Calendar,
  Sparkles,
  ArrowRight,
  Plus,
  RefreshCw,
  Phone,
  Mail,
  Video,
  Clock,
  Pin,
  Trash2,
  Edit3,
  ExternalLink,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Download,
  Upload,
  Search,
  Filter,
  X
} from 'lucide-react';
import {
  customerAccountApi,
  CustomerAccount,
  Customer360Data,
  CustomerContact,
  CustomerProduct,
  CatalogProduct,
  CustomerPricingRule,
  CustomerSubscription,
  CustomerOrder,
  CustomerInvoice,
  CustomerPayment,
  CustomerContract,
  CustomerQuote,
  CustomerSalesRecord,
  CustomerCommunication,
  CustomerActivityTask,
  CustomerSupportTicket,
  CustomerProductUsage,
  CustomerRenewal,
  CustomerFeedbackItem,
  CustomerDocument,
  CustomerInternalNote,
  CustomerAccountTeamMember,
  CustomerHealthSignal,
  CustomerAIInsight,
  CustomerAuditLog,
  CustomerAccountPermission,
  CustomerTimelineEvent,
} from '../../services/customerAccountApi';
import { useAuth } from '../../context/AuthContext';
import { appToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const Customer360WorkspacePage: React.FC = () => {
  const { accountId: routeAccountId, tab: routeTab } = useParams<{ accountId?: string; tab?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { tenantId, currentUser } = useAuth();
  const tabsScrollRef = React.useRef<HTMLDivElement>(null);

  const [accountsList, setAccountsList] = useState<CustomerAccount[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>(routeAccountId || (currentUser as any)?.customerId || 'cust-101');
  const [activeTab, setActiveTab] = useState<string>(routeTab || searchParams.get('tab') || 'overview');

  useEffect(() => {
    const currentTab = routeTab || searchParams.get('tab');
    if (currentTab) setActiveTab(currentTab);
  }, [routeTab, searchParams]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [data360, setData360] = useState<Customer360Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [liveSynced, setLiveSynced] = useState(false);

  // Modals
  const [isEditAccountOpen, setIsEditAccountOpen] = useState(false);
  const [isAddContactOpen, setIsAddContactOpen] = useState(false);
  const [isLogTouchpointOpen, setIsLogTouchpointOpen] = useState(false);
  const [isCreateActivityOpen, setIsCreateActivityOpen] = useState(false);
  const [isCreateTicketOpen, setIsCreateTicketOpen] = useState(false);
  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);
  const [isPayInvoiceOpen, setIsPayInvoiceOpen] = useState<CustomerInvoice | null>(null);
  const [isAddNoteOpen, setIsAddNoteOpen] = useState(false);
  const [isUploadDocOpen, setIsUploadDocOpen] = useState(false);
  const [accountCustomFields, setAccountCustomFields] = useState<Record<string, any>>({});
  const [selectedContactForFields, setSelectedContactForFields] = useState<any | null>(null);
  const [contactCustomFields, setContactCustomFields] = useState<Record<string, any>>({});

  useEffect(() => {
    const unsubscribe = customerAccountApi.subscribeToCustomerEvents(() => {
      setLiveSynced(true);
      if (selectedAccountId) {
        loadCustomer360();
      }
    });
    return () => unsubscribe();
  }, [selectedAccountId]);

  const handleExportExcel = () => {
    if (!data360) return;
    const { account, summary, contacts, subscriptions, recentOrders, openTickets } = data360;

    const headers = ['Category', 'Field / Item', 'Details / Value', 'Status'];
    const rows: (string | number)[][] = [
      ['Organization', 'Name', account.name, account.status],
      ['Organization', 'ARR', `$${account.annualRevenue.toLocaleString()}`, account.tier],
      ['Organization', 'Health Score', `${data360.health.score}/100`, data360.health.status],
      ...contacts.map(c => ['Contact', c.name, `${c.designation} (${c.email})`, c.isPrimary ? 'Primary' : 'Secondary']),
      ...subscriptions.map(s => ['Subscription', s.productName, `$${s.recurringAmount}/cycle`, s.status]),
      ...recentOrders.map(o => ['Order', o.productsSummary || o.orderNumber, `$${o.totalAmount.toLocaleString()}`, o.status]),
      ...openTickets.map(t => ['Support Ticket', t.subject, t.priority, t.status])
    ];

    exportToExcel(`Customer_360_${account.name.replace(/\s+/g, '_')}.xlsx`, headers, rows);
  };

  const handleExportPdf = () => {
    if (!data360) return;
    const { account, contacts, subscriptions, openTickets } = data360;

    const headers = ['Category', 'Details', 'Status'];
    const rows: (string | number)[][] = [
      ['Account Name', `${account.name} (${account.tier})`, account.status],
      ['Contracted ARR', `$${account.annualRevenue.toLocaleString()}`, `Health Score: ${data360.health.score}/100`],
      ['Primary Contact', contacts[0] ? `${contacts[0].name} — ${contacts[0].email}` : 'N/A', 'Verified'],
      ...subscriptions.map(s => ['Subscription', `${s.productName} ($${s.recurringAmount}/cycle)`, s.status]),
      ...openTickets.map(t => ['Ticket', `${t.ticketNumber}: ${t.subject}`, t.status])
    ];

    exportToPdf(
      `Customer 360° Profile Report — ${account.name}`,
      `Industry: ${account.industry} | Region: ${account.region} | Owner: ${account.ownerName || currentUser?.name || 'Account Executive'}`,
      headers,
      rows,
      `Customer_360_${account.name.replace(/\s+/g, '_')}.pdf`
    );
  };

  // Form states
  const [contactForm, setContactForm] = useState({ name: '', designation: '', department: 'Operations', email: '', phone: '', contactType: 'Decision Maker' as any, isDecisionMaker: true, isPrimary: false });
  const [touchpointForm, setTouchpointForm] = useState({ channel: 'Video Meeting' as any, subject: '', summary: '', participants: '' });
  const [activityForm, setActivityForm] = useState({ title: '', description: '', priority: 'Medium' as any, dueDate: '', activityType: 'Follow-up' as any });
  const [ticketForm, setTicketForm] = useState({ subject: '', description: '', priority: 'High' as any, severity: 'Severity 2 (Degraded)' as any });
  const [orderForm, setOrderForm] = useState({ productsSummary: '', subtotal: 25000, discountAmount: 2500 });
  const [payForm, setPayForm] = useState({ amount: 0, paymentMethod: 'Wire Transfer' });
  const [editAccountForm, setEditAccountForm] = useState({
    name: '',
    industry: '',
    tier: 'Enterprise',
    status: 'Active',
    ownerName: '',
    annualRevenue: 0,
  });
  const [noteForm, setNoteForm] = useState({ title: '', content: '', isPinned: false });
  const [docForm, setDocForm] = useState({ name: '', category: 'Contracts' as any, accessLevel: 'Internal Only' as any });

  // Sync tab with route if provided
  useEffect(() => {
    if (routeTab) {
      setActiveTab(routeTab);
    }
  }, [routeTab]);

  // Load account directory for the switcher
  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const list = await customerAccountApi.getAccounts();
        setAccountsList(list);
        if (!routeAccountId && list.length > 0) {
          setSelectedAccountId(list[0].id);
        } else if (routeAccountId) {
          setSelectedAccountId(routeAccountId);
        }
      } catch (err: any) {
        console.error('Failed to load accounts list:', err);
      }
    };
    fetchAccounts();
  }, [routeAccountId]);

  // Load full 360 data whenever selected account changes
  const loadCustomer360 = async () => {
    if (!selectedAccountId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await customerAccountApi.getAccount360(selectedAccountId);
      setData360(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch customer 360 workspace');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCustomer360();
  }, [selectedAccountId]);

  // Real-time event subscription
  useEffect(() => {
    const unsubscribe = customerAccountApi.subscribeToCustomerEvents((event, payload) => {
      if (payload?.accountId === selectedAccountId || !payload?.accountId) {
        loadCustomer360();
      }
    });
    return () => unsubscribe();
  }, [selectedAccountId]);

  const handleSelectAccount = (id: string) => {
    setSelectedAccountId(id);
    navigate(`/app/customer-accounts/${id}`);
  };

  const handleTabChange = (newTab: string) => {
    setActiveTab(newTab);
  };

  if (isLoading && !data360) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-10 h-10 border-3 border-brand-blue border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
          Loading Customer 360° Workspace...
        </p>
      </div>
    );
  }

  if (error || !data360) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 rounded-3xl text-center">
        <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-rose-800 dark:text-rose-300">Unable to load Customer 360° record</h2>
        <p className="text-sm text-rose-600 dark:text-rose-400 mt-2">{error || 'Record does not exist'}</p>
        <div className="mt-5 flex items-center justify-center gap-3">
          <Button variant="neutral" size="sm" onClick={() => navigate('/app/customer-accounts')}>
            Return to Accounts Directory
          </Button>
          <Button variant="primary" size="sm" onClick={loadCustomer360}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const { account, health, summary, contacts, products, subscriptions, recentOrders, recentInvoices, openTickets, pendingActivities, aiInsights, timeline } = data360;

  const healthColor =
    health.status === 'HEALTHY'
      ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800'
      : health.status === 'NEEDS_ATTENTION'
      ? 'text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800'
      : 'text-rose-700 dark:text-rose-400 bg-rose-100 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800';

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Bar: Account Switcher & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-500 dark:text-slate-400">Viewing Organization:</span>
          <div className="relative">
            <select
              value={selectedAccountId}
              onChange={(e) => handleSelectAccount(e.target.value)}
              className="appearance-none bg-white dark:bg-card-dark border border-slate-200 dark:border-slate-800 rounded-xl pl-3 pr-8 py-1.5 font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 shadow-sm cursor-pointer"
            >
              {accountsList.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.tier}) - ${(a.annualRevenue ?? 0).toLocaleString()} ARR
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {liveSynced && (
            <span className="flex items-center gap-1 text-[10px] text-emerald-500 font-semibold bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE SYNC
            </span>
          )}
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button variant="neutral" size="xs" onClick={loadCustomer360} disabled={isLoading} className="flex items-center gap-1">
            <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Sync Live</span>
          </Button>
          <Button variant="neutral" size="xs" onClick={() => navigate('/app/customer-accounts')} className="flex items-center gap-1">
            <Building2 className="w-3 h-3" />
            <span>All Accounts</span>
          </Button>
        </div>
      </div>

      {/* Premium Bento Customer Account Header (Section 9 & 43) */}
      <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-6 shadow-sm relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: Logo + Details */}
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-brand-blue/15 to-indigo-500/15 dark:from-brand-blue/30 dark:to-cyan-500/30 border border-slate-200 dark:border-slate-800 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
              {account.logoUrl ? (
                <img src={account.logoUrl} alt={account.name} className="w-full h-full object-cover" />
              ) : (
                <span className="font-extrabold text-2xl text-brand-blue dark:text-cyan-400">
                  {account.name.charAt(0)}
                </span>
              )}
            </div>

            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {account.name}
                </h1>
                <div className={`px-2.5 py-0.5 rounded-full text-xs font-bold border flex items-center gap-1.5 ${healthColor}`}>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Health {health.score}% ({health.status})</span>
                </div>
                <Badge variant={account.tier === 'Tier 1' ? 'purple' : 'neutral'} size="sm">
                  {account.tier}
                </Badge>
              </div>

              {account.legalName && account.legalName !== account.name && (
                <p className="text-xs text-slate-500 dark:text-slate-400 italic mt-0.5">
                  Legal Entity: {account.legalName}
                </p>
              )}

              <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mt-2 flex-wrap">
                <span className="font-mono text-[11px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-700 dark:text-slate-300">
                  ID: {account.id}
                </span>
                <span>•</span>
                <span>{account.industry}</span>
                <span>•</span>
                <span>{account.region}</span>
                <span>•</span>
                <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-medium">
                  <span className="text-slate-400">Owner:</span> {account.ownerName}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Quick Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap self-start lg:self-center">
            <Button
              variant="neutral"
              size="sm"
              onClick={() => setIsLogTouchpointOpen(true)}
              className="flex items-center gap-1.5 text-xs font-semibold"
            >
              <Phone className="w-3.5 h-3.5 text-emerald-500" />
              <span>Log Touchpoint</span>
            </Button>
            <Button
              variant="neutral"
              size="sm"
              onClick={() => setIsCreateActivityOpen(true)}
              className="flex items-center gap-1.5 text-xs font-semibold"
            >
              <CheckSquare className="w-3.5 h-3.5 text-brand-blue" />
              <span>New Task</span>
            </Button>
            <Button
              variant="neutral"
              size="sm"
              onClick={() => setIsCreateTicketOpen(true)}
              className="flex items-center gap-1.5 text-xs font-semibold"
            >
              <LifeBuoy className="w-3.5 h-3.5 text-rose-500" />
              <span>Raise Ticket</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsEditAccountOpen(true)}
              className="flex items-center gap-1.5 text-xs font-semibold shadow-sm shadow-brand-blue/30"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Details</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Bento KPI Cards Row (110 - 140px) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* KPI 1: Health Index */}
        <div
          onClick={() => setActiveTab('health')}
          className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark p-3.5 rounded-2xl shadow-sm hover:border-brand-blue/40 cursor-pointer flex flex-col justify-between h-[125px] transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-medium">
            <span>Customer Health</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <span>{health.score}/100</span>
            </div>
            <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
              {health.status}
            </div>
          </div>
          <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">View 5 telemetries &rarr;</div>
        </div>

        {/* KPI 2: Contract ARR */}
        <div
          onClick={() => setActiveTab('orders')}
          className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark p-3.5 rounded-2xl shadow-sm hover:border-brand-blue/40 cursor-pointer flex flex-col justify-between h-[125px] transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-medium">
            <span>Contract ARR</span>
            <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 dark:text-white">
              ${(account.annualRevenue ?? 0).toLocaleString()}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
              TCV: ${(account.totalContractValue ?? 0).toLocaleString()}
            </div>
          </div>
          <div className="text-[10px] text-brand-blue dark:text-cyan-400 font-semibold">Active ARR &rarr;</div>
        </div>

        {/* KPI 3: Subscriptions */}
        <div
          onClick={() => setActiveTab('subscriptions')}
          className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark p-3.5 rounded-2xl shadow-sm hover:border-brand-blue/40 cursor-pointer flex flex-col justify-between h-[125px] transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-medium">
            <span>Subscriptions</span>
            <Layers className="w-3.5 h-3.5 text-violet-500" />
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 dark:text-white">
              {subscriptions.length} Active
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
              {products.length} Products owned
            </div>
          </div>
          <div className="text-[10px] text-violet-600 dark:text-violet-400 font-semibold">Plans &amp; Seats &rarr;</div>
        </div>

        {/* KPI 4: Support Issues */}
        <div
          onClick={() => setActiveTab('tickets')}
          className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark p-3.5 rounded-2xl shadow-sm hover:border-brand-blue/40 cursor-pointer flex flex-col justify-between h-[125px] transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-medium">
            <span>Open Tickets</span>
            <LifeBuoy className="w-3.5 h-3.5 text-rose-500" />
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 dark:text-white">
              {openTickets.length}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
              100% within SLA
            </div>
          </div>
          <div className="text-[10px] text-rose-500 font-semibold">Ticket Desk &rarr;</div>
        </div>

        {/* KPI 5: Pending Invoices */}
        <div
          onClick={() => setActiveTab('invoices')}
          className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark p-3.5 rounded-2xl shadow-sm hover:border-brand-blue/40 cursor-pointer flex flex-col justify-between h-[125px] transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-medium">
            <span>Invoices</span>
            <CreditCard className="w-3.5 h-3.5 text-purple-500" />
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 dark:text-white">
              {summary.invoicesCount} Issued
            </div>
            <div className="text-[10px] text-emerald-600 font-bold mt-0.5">
              Settled in Full
            </div>
          </div>
          <div className="text-[10px] text-purple-500 font-semibold">Billing Ledger &rarr;</div>
        </div>

        {/* KPI 6: AI Signals */}
        <div
          onClick={() => setActiveTab('ai-insights')}
          className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark p-3.5 rounded-2xl shadow-sm hover:border-brand-blue/40 cursor-pointer flex flex-col justify-between h-[125px] transition-all"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[11px] font-medium">
            <span>AI Signals</span>
            <Bot className="w-3.5 h-3.5 text-cyan-500" />
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 dark:text-white">
              {aiInsights.length} Signals
            </div>
            <div className="text-[10px] text-cyan-600 dark:text-cyan-400 font-bold mt-0.5">
              Capacity Expansion
            </div>
          </div>
          <div className="text-[10px] text-cyan-500 font-semibold">RAG Analysis &rarr;</div>
        </div>
      </div>

            {/* Redesigned Professional Navigation Tabs */}
      <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-2xl p-2 shadow-sm mb-6 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => tabsScrollRef.current?.scrollBy({ left: -240, behavior: 'smooth' })}
          aria-label="Scroll tabs left"
          className="shrink-0 p-1.5 rounded-lg text-slate-500 hover:text-brand-blue hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div
          ref={tabsScrollRef}
          className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth"
        >
        {[
          { id: 'overview', label: 'Overview', icon: <Activity className="w-4 h-4" /> },
          { id: 'details', label: 'Profile', icon: <Building2 className="w-4 h-4" /> },
          { id: 'contacts', label: `Contacts (${contacts.length})`, icon: <Users className="w-4 h-4" /> },
          { id: 'products', label: `Products (${products.length})`, icon: <Layers className="w-4 h-4" /> },
          { id: 'catalog', label: 'Catalog', icon: <FolderOpen className="w-4 h-4" /> },
          { id: 'subscriptions', label: `Subscriptions (${subscriptions.length})`, icon: <TrendingUp className="w-4 h-4" /> },
          { id: 'orders', label: `Orders (${summary.ordersCount})`, icon: <CreditCard className="w-4 h-4" /> },
          { id: 'invoices', label: `Invoices (${summary.invoicesCount})`, icon: <DollarSign className="w-4 h-4" /> },
          { id: 'activities', label: 'Activities', icon: <CheckSquare className="w-4 h-4" /> },
          { id: 'tickets', label: `Support (${openTickets.length})`, icon: <LifeBuoy className="w-4 h-4" /> },
          { id: 'notes', label: 'Notes', icon: <FileText className="w-4 h-4" /> },
          { id: 'health', label: 'Health', icon: <HeartPulse className="w-4 h-4" /> },
          { id: 'ai-insights', label: 'AI Insights', icon: <Bot className="w-4 h-4" /> },
          { id: 'timeline', label: 'Timeline', icon: <Clock className="w-4 h-4" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTabChange(tab.id)}
            className={`shrink-0 flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl whitespace-nowrap transition-all ${
              activeTab === tab.id
                ? 'bg-brand-blue text-white shadow-md shadow-brand-blue/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-brand-blue dark:hover:text-cyan-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
        </div>
        <button
          type="button"
          onClick={() => tabsScrollRef.current?.scrollBy({ left: 240, behavior: 'smooth' })}
          aria-label="Scroll tabs right"
          className="shrink-0 p-1.5 rounded-lg text-slate-500 hover:text-brand-blue hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Row 1: AI Summary & Health Signals Banner */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* AI Account Summary Card */}
            <div className="lg:col-span-2 bg-gradient-to-br from-indigo-900/10 via-brand-blue/5 to-purple-900/10 dark:from-indigo-950/40 dark:via-blue-950/20 dark:to-purple-950/30 border border-brand-blue/20 dark:border-cyan-500/20 rounded-3xl p-6 relative">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-brand-blue/10 dark:bg-cyan-500/20 text-brand-blue dark:text-cyan-400">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
                    Autonomous Account Intelligence Summary
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-slate-400">SOC2 Isolated RAG</span>
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                {account.name} is operating in healthy Tier-1 standing with <strong>91.6% seat utilization</strong> across the Omnichannel Suite. High engagement recorded with CTO Elena Rostova. Imminent capacity saturation expected in 22 days based on hiring velocity. Outstanding renewal probability is 90% with expansion quote Q-2026-0902 pending.
              </p>

              {/* Next Best Action Suggestion */}
              <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-900 dark:text-white">Recommended Next Action:</span>
                  <span className="text-slate-600 dark:text-slate-400">Present Governance & 100-Seat Expansion Add-on before Q4 lock.</span>
                </div>
                <Button
                  variant="primary"
                  size="xs"
                  onClick={() => setIsCreateActivityOpen(true)}
                  className="shrink-0"
                >
                  Schedule Next Action
                </Button>
              </div>
            </div>

            {/* Health Signals Gauge */}
            <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-5 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                    Health Signals Telemetry
                  </h3>
                  <Badge variant="success" size="xs">Live Telemetry</Badge>
                </div>

                <div className="space-y-2.5">
                  {health.signals.slice(0, 4).map((sig, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">{sig.dimension}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                          {sig.metricValue}
                        </span>
                        <span className={`w-2 h-2 rounded-full ${
                          sig.status === 'HEALTHY' ? 'bg-emerald-500' : sig.status === 'NEEDS_ATTENTION' ? 'bg-amber-500' : 'bg-rose-500'
                        }`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => setActiveTab('health')}
                  className="w-full text-center text-xs font-bold text-brand-blue dark:text-cyan-400 hover:underline"
                >
                  View Full Health Telemetry Matrix &rarr;
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Active Products & Key Contacts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Products Owned */}
            <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-brand-blue" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Active Products & Licenses</h3>
                </div>
                <button onClick={() => setActiveTab('products')} className="text-xs text-brand-blue dark:text-cyan-400 font-semibold hover:underline">
                  View All ({products.length})
                </button>
              </div>

              <div className="space-y-3">
                {products.map((p) => (
                  <div key={p.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-xs text-slate-900 dark:text-white">{p.productName}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Plan: {p.plan} • {p.quantity} units • Valid to {p.endDate}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-black text-slate-900 dark:text-white">${p.totalPrice.toLocaleString()}</div>
                      <Badge variant="success" size="xs">Active</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Key Contacts */}
            <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-brand-blue" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Key Stakeholders & Contacts</h3>
                </div>
                <button onClick={() => setActiveTab('contacts')} className="text-xs text-brand-blue dark:text-cyan-400 font-semibold hover:underline">
                  View All ({contacts.length})
                </button>
              </div>

              <div className="space-y-3">
                {contacts.map((c) => (
                  <div key={c.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold">
                        {c.name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{c.name}</span>
                          {c.isDecisionMaker && (
                            <Badge variant="purple" size="xs">Decision Maker</Badge>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{c.designation} • {c.email}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <a href={`mailto:${c.email}`} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
                        <Mail className="w-3.5 h-3.5" />
                      </a>
                      <a href={`tel:${c.phone}`} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Row 3: Open Tickets & Pending Tasks */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Open Tickets */}
            <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <LifeBuoy className="w-4 h-4 text-rose-500" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Support & Service Desk</h3>
                </div>
                <Button variant="neutral" size="xs" onClick={() => setIsCreateTicketOpen(true)}>
                  New Ticket
                </Button>
              </div>

              {openTickets.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400">Zero active unresolved tickets</div>
              ) : (
                <div className="space-y-3">
                  {openTickets.map((t) => (
                    <div key={t.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-[10px] text-slate-400">{t.ticketNumber}</span>
                          <h4 className="font-bold text-xs text-slate-900 dark:text-white mt-0.5">{t.subject}</h4>
                        </div>
                        <Badge variant={t.priority === 'High' || t.priority === 'Urgent' ? 'error' : 'neutral'} size="xs">
                          {t.priority}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                        <span>Assigned: {t.assignedOwner}</span>
                        <span className="text-emerald-500 font-semibold">{t.slaStatus}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pending Tasks */}
            <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-emerald-500" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Account Tasks & Activities</h3>
                </div>
                <Button variant="neutral" size="xs" onClick={() => setIsCreateActivityOpen(true)}>
                  New Task
                </Button>
              </div>

              {pendingActivities.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400">No pending follow-ups or activities</div>
              ) : (
                <div className="space-y-3">
                  {pendingActivities.map((a) => (
                    <div key={a.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-xs text-slate-900 dark:text-white">{a.title}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          Due: {a.dueDate} • Assigned: {a.assignedToName}
                        </div>
                      </div>
                      <Badge variant={a.priority === 'High' || a.priority === 'Critical' ? 'error' : 'neutral'} size="xs">
                        {a.priority}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Customer Details Breakdown */}
      {activeTab === 'details' && (
        <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Organization Profile & Details</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Structured business, legal, tax, and regional identification records.
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={() => setIsEditAccountOpen(true)}>
              Edit Organization Details
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-xs">
            {/* General */}
            <div className="bg-slate-50 dark:bg-slate-900/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-3">
              <h3 className="font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">General</h3>
              <div><span className="text-slate-400">Name:</span> <span className="font-bold text-slate-800 dark:text-slate-200">{account.name}</span></div>
              <div><span className="text-slate-400">Legal Name:</span> <span className="text-slate-800 dark:text-slate-200">{account.legalName || 'N/A'}</span></div>
              <div><span className="text-slate-400">Industry:</span> <span className="text-slate-800 dark:text-slate-200">{account.industry}</span></div>
              <div><span className="text-slate-400">Tier:</span> <span className="text-slate-800 dark:text-slate-200">{account.tier}</span></div>
              <div><span className="text-slate-400">Company Size:</span> <span className="text-slate-800 dark:text-slate-200">{account.companySize}</span></div>
            </div>

            {/* Business */}
            <div className="bg-slate-50 dark:bg-slate-900/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-3">
              <h3 className="font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">Business & Commercial</h3>
              <div><span className="text-slate-400">Contract ARR:</span> <span className="font-bold text-slate-800 dark:text-slate-200">${(account.annualRevenue ?? 0).toLocaleString()}</span></div>
              <div><span className="text-slate-400">Total Contract Value:</span> <span className="text-slate-800 dark:text-slate-200">${(account.totalContractValue ?? 0).toLocaleString()}</span></div>
              <div><span className="text-slate-400">Customer Since:</span> <span className="text-slate-800 dark:text-slate-200">{account.customerSince}</span></div>
              <div><span className="text-slate-400">Account Owner:</span> <span className="font-bold text-slate-800 dark:text-slate-200">{account.ownerName}</span></div>
              <div><span className="text-slate-400">Currency:</span> <span className="text-slate-800 dark:text-slate-200">{account.currency}</span></div>
            </div>

            {/* Legal & Tax */}
            <div className="bg-slate-50 dark:bg-slate-900/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-3">
              <h3 className="font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">Legal & Tax</h3>
              <div><span className="text-slate-400">Tax / VAT ID:</span> <span className="font-mono text-slate-800 dark:text-slate-200">{account.taxId || 'N/A'}</span></div>
              <div><span className="text-slate-400">Registration Number:</span> <span className="font-mono text-slate-800 dark:text-slate-200">{account.registrationNumber || 'N/A'}</span></div>
              <div><span className="text-slate-400">Jurisdiction:</span> <span className="text-slate-800 dark:text-slate-200">{account.address?.country || 'N/A'}</span></div>
              <div><span className="text-slate-400">Billing Address:</span> <span className="text-slate-800 dark:text-slate-200">{[account.address?.street, account.address?.city, account.address?.state].filter(Boolean).join(', ') || 'N/A'}</span></div>
            </div>
          </div>

          <DynamicCustomFieldsSection
            entityType="customer"
            entityId={account.id}
            values={accountCustomFields}
            onChange={setAccountCustomFields}
            showSaveButton
          />
        </div>
      )}

      {/* Tab 3: Contacts */}
      {activeTab === 'contacts' && (
        <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Customer Contacts & Stakeholders</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Authorized contact directory including Decision Makers, Technical Owners, and Procurement leads.
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={() => setIsAddContactOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Stakeholder
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-3 rounded-l-xl">Name & Title</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Role Type</th>
                  <th className="p-3">Email & Phone</th>
                  <th className="p-3 text-right rounded-r-xl">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {contacts.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                    <td className="p-3 font-semibold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold">
                          {c.name.charAt(0)}
                        </div>
                        <div>
                          <div>{c.name}</div>
                          <div className="text-[11px] text-slate-500">{c.designation}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-slate-600 dark:text-slate-400">{c.department}</td>
                    <td className="p-3">
                      <Badge variant={c.isDecisionMaker ? 'purple' : 'neutral'} size="xs">
                        {c.contactType}
                      </Badge>
                    </td>
                    <td className="p-3 text-slate-600 dark:text-slate-400">
                      <div>{c.email}</div>
                      <div className="text-[11px] text-slate-400">{c.phone}</div>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <a href={`mailto:${c.email}`} className="p-1 rounded text-slate-400 hover:text-brand-blue">
                          <Mail className="w-3.5 h-3.5" />
                        </a>
                        <a href={`tel:${c.phone}`} className="p-1 rounded text-slate-400 hover:text-emerald-500">
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => setSelectedContactForFields(c)}
                          title="Contact Custom Fields"
                          className="p-1 rounded text-slate-400 hover:text-cyan-500"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selectedContactForFields && (
            <div className="mt-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Custom Fields — {selectedContactForFields.name}
                </h4>
                <button
                  type="button"
                  onClick={() => setSelectedContactForFields(null)}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white"
                >
                  Close
                </button>
              </div>
              <DynamicCustomFieldsSection
                entityType="contact"
                entityId={selectedContactForFields.id}
                values={contactCustomFields}
                onChange={setContactCustomFields}
                showSaveButton
              />
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Products */}
      {activeTab === 'products' && (
        <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Associated Products & Provisioned Services</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Active products deployed for this customer organization with utilization and contract linking.
              </p>
            </div>
            <Button variant="neutral" size="sm" onClick={() => setActiveTab('catalog')}>
              Explore Catalog
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {products.map((p) => (
              <div key={p.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-[10px] text-slate-400">{p.sku}</span>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">{p.productName}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{p.category} • Plan: {p.plan}</p>
                    </div>
                    <Badge variant="success" size="xs">Active</Badge>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-800/60 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-400 text-[11px]">Usage:</span>
                      <div className="font-bold text-slate-800 dark:text-slate-200">{p.currentUsage} / {p.allocatedQuota} ({p.usagePercent}%)</div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Annual Value:</span>
                      <div className="font-bold text-slate-800 dark:text-slate-200">${p.totalPrice.toLocaleString()}</div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 text-[11px] text-slate-400 flex items-center justify-between">
                  <span>Term: {p.startDate} to {p.endDate}</span>
                  <span className="font-semibold text-brand-blue dark:text-cyan-400">Subscription Linked</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 5: Catalog */}
      {activeTab === 'catalog' && (
        <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Offerable Product Catalog</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Standard TENANTHRX enterprise software, AI modules, and infrastructure packages available for quote generation.
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={() => setActiveTab('quotes')}>
              Prepare Quote
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="col-span-2 text-center py-6 text-xs text-slate-400">Available products loaded from central catalog.</div>
          </div>
        </div>
      )}

      {/* Tab 8: Subscriptions */}
      {activeTab === 'subscriptions' && (
        <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Recurring Subscriptions</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Active recurring billing cycles, licenses, and automatic renewals.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {subscriptions.map((sub) => (
              <div key={sub.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-400">{sub.subscriptionNumber}</span>
                    <Badge variant="success" size="xs">{sub.status}</Badge>
                    {sub.autoRenew && <Badge variant="info" size="xs">Auto-Renew</Badge>}
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-1">{sub.productName}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Billing Cycle: {sub.billingCycle} • Renewing: {sub.renewalDate}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-base font-black text-slate-900 dark:text-white">
                    ${sub.recurringAmount.toLocaleString()}/yr
                  </div>
                  <div className="text-xs text-slate-500">{sub.quantity} Seats Included</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 9: Orders */}
      {activeTab === 'orders' && (
        <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Commercial Orders</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Enterprise purchase orders, fulfillment statuses, and linked contract documents.
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={() => setIsCreateOrderOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              New Order
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-3 rounded-l-xl">Order Number</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Summary</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Fulfillment</th>
                  <th className="p-3 text-right rounded-r-xl">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                    <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">{o.orderNumber}</td>
                    <td className="p-3 text-slate-500">{o.orderDate}</td>
                    <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">{o.productsSummary}</td>
                    <td className="p-3 font-black text-slate-900 dark:text-white">${o.totalAmount.toLocaleString()}</td>
                    <td className="p-3">
                      <Badge variant={o.status === 'Fulfilled' ? 'success' : 'warning'} size="xs">
                        {o.status}
                      </Badge>
                    </td>
                    <td className="p-3 text-right">
                      <Badge variant={o.paymentStatus === 'Paid' ? 'success' : 'error'} size="xs">
                        {o.paymentStatus}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selectedContactForFields && (
            <div className="mt-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Custom Fields — {selectedContactForFields.name}
                </h4>
                <button
                  type="button"
                  onClick={() => setSelectedContactForFields(null)}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white"
                >
                  Close
                </button>
              </div>
              <DynamicCustomFieldsSection
                entityType="contact"
                entityId={selectedContactForFields.id}
                values={contactCustomFields}
                onChange={setContactCustomFields}
                showSaveButton
              />
            </div>
          )}
        </div>
      )}

      {/* Tab 10: Invoices */}
      {activeTab === 'invoices' && (
        <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Invoices & Billing Ledger</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Official billing records, tax calculations, and settlement verification.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-3 rounded-l-xl">Invoice #</th>
                  <th className="p-3">Issue Date</th>
                  <th className="p-3">Due Date</th>
                  <th className="p-3">Total Amount</th>
                  <th className="p-3">Balance Due</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right rounded-r-xl">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                    <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">{inv.invoiceNumber}</td>
                    <td className="p-3 text-slate-500">{inv.issueDate}</td>
                    <td className="p-3 text-slate-500">{inv.dueDate}</td>
                    <td className="p-3 font-bold text-slate-900 dark:text-white">${inv.totalAmount.toLocaleString()}</td>
                    <td className="p-3 font-mono font-semibold text-rose-500">${inv.balanceDue.toLocaleString()}</td>
                    <td className="p-3">
                      <Badge variant={inv.paymentStatus === 'Paid' ? 'success' : 'warning'} size="xs">
                        {inv.paymentStatus}
                      </Badge>
                    </td>
                    <td className="p-3 text-right">
                      {inv.balanceDue > 0 ? (
                        <Button
                          variant="primary"
                          size="xs"
                          onClick={() => {
                            setIsPayInvoiceOpen(inv);
                            setPayForm({ amount: inv.balanceDue, paymentMethod: 'Wire Transfer' });
                          }}
                        >
                          Record Settlement
                        </Button>
                      ) : (
                        <span className="text-[11px] text-emerald-500 font-bold flex items-center justify-end gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Settled
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selectedContactForFields && (
            <div className="mt-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Custom Fields — {selectedContactForFields.name}
                </h4>
                <button
                  type="button"
                  onClick={() => setSelectedContactForFields(null)}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white"
                >
                  Close
                </button>
              </div>
              <DynamicCustomFieldsSection
                entityType="contact"
                entityId={selectedContactForFields.id}
                values={contactCustomFields}
                onChange={setContactCustomFields}
                showSaveButton
              />
            </div>
          )}
        </div>
      )}

      {/* Tab 16: Activities & Tasks */}
      {activeTab === 'activities' && (
        <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Activities, Tasks & Follow-ups</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Assigned account actions, executive reviews, demos, and scheduled touchpoints.
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={() => setIsCreateActivityOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Task
            </Button>
          </div>

          <div className="space-y-3">
            {pendingActivities.map((act) => (
              <div key={act.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="neutral" size="xs">{act.activityType}</Badge>
                    <Badge variant={act.priority === 'High' || act.priority === 'Critical' ? 'error' : 'neutral'} size="xs">{act.priority}</Badge>
                    <span className="text-xs text-slate-400">Due {act.dueDate}</span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-1.5">{act.title}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{act.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 font-medium">{act.assignedToName}</span>
                  <Button
                    variant="neutral"
                    size="xs"
                    onClick={async () => {
                      await customerAccountApi.updateActivityStatus(selectedAccountId, act.id, 'Completed');
                      loadCustomer360();
                    }}
                  >
                    Mark Done
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 17: Support Tickets */}
      {activeTab === 'tickets' && (
        <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Customer Support Incidents & SLA Desk</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Technical support tickets, severity levels, and engineering escalation tracking.
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={() => setIsCreateTicketOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              Raise Incident Ticket
            </Button>
          </div>

          <div className="space-y-3">
            {openTickets.map((t) => (
              <div key={t.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-400">{t.ticketNumber}</span>
                      <Badge variant="error" size="xs">{t.severity}</Badge>
                      <span className="text-xs font-semibold text-emerald-500">{t.slaStatus}</span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-1.5">{t.subject}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.description}</p>
                  </div>
                  <div className="text-right text-xs">
                    <span className="text-slate-400">Assigned Team:</span>
                    <div className="font-bold text-slate-800 dark:text-slate-200">{t.assignedTeam}</div>
                    <div className="text-slate-500 text-[11px]">Owner: {t.assignedOwner}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 22: Customer Notes (Strictly Marked INTERNAL NOTE) */}
      {activeTab === 'notes' && (
        <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Confidential Internal Notes</h2>
                <Badge variant="error" size="xs">INTERNAL ONLY — CONFIDENTIAL</Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Account strategy observations strictly restricted to TENANTHRX personnel. Never exposed to customer portals.
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={() => setIsAddNoteOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Internal Note
            </Button>
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <Pin className="w-3.5 h-3.5 text-amber-600" />
                  PINNED STRATEGY NOTE
                </span>
                <span className="text-slate-400">Created by {account?.ownerName || currentUser?.name || 'Account Executive'}</span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-2 font-medium">
                Elena confirmed their board approved a 25% expansion in AI tooling for Q1 2027. We should schedule the expansion contract signing before Thanksgiving to lock in annual quota.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 24: Customer Health Matrix */}
      {activeTab === 'health' && (
        <div className="space-y-6">
          {!['Customer', 'Customer / Client', 'Customer Account'].includes(String(currentUser?.role || '')) && (
            <CustomerSuccessPanel customerId={account.id} />
          )}
        <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Customer Health Signal Decomposition</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Authoritative multi-dimensional index calculated from live product usage, ticket severity, payment terms, and relationship activity.
              </p>
            </div>
            <div className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 ${healthColor}`}>
              <ShieldCheck className="w-4 h-4" />
              <span>Aggregate Health: {health.score}/100</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {health.signals.map((sig, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900 dark:text-white">{sig.dimension}</span>
                    <Badge variant={sig.status === 'HEALTHY' ? 'success' : sig.status === 'NEEDS_ATTENTION' ? 'warning' : 'error'} size="xs">
                      {sig.status} ({sig.score}%)
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">{sig.finding}</p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Weight: {sig.weight * 100}%</span>
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{sig.metricLabel}: {sig.metricValue}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        </div>
      )}

      {/* Tab 26: AI Insights */}
      {activeTab === 'ai-insights' && (
        <div className="space-y-6">
          {!['Customer', 'Customer / Client', 'Customer Account'].includes(String(currentUser?.role || '')) && (
            <CustomerSuccessPanel customerId={account.id} />
          )}
        <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-cyan-400" />
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">AI-Powered Account Intelligence & Signals</h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Explainable recommendations based on license telemetry, buying trends, and contract cycles.
              </p>
            </div>
            <Badge variant="purple" size="xs">Multi-Tenant Vector Isolation</Badge>
          </div>

          <div className="space-y-4">
            {aiInsights.map((ins) => (
              <div key={ins.id} className="p-4 rounded-2xl bg-gradient-to-r from-blue-50/50 to-indigo-50/50 dark:from-slate-900/80 dark:to-indigo-950/20 border border-slate-200/80 dark:border-slate-800">
                <div className="flex items-start justify-between">
                  <div>
                    <Badge variant="purple" size="xs">{ins.category}</Badge>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-1.5">{ins.title}</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{ins.summary}</p>
                  </div>
                  <div className="text-right text-xs shrink-0">
                    <span className="font-bold text-cyan-600 dark:text-cyan-400">{ins.confidenceScore}% Confidence</span>
                    <div className="text-[10px] text-slate-400 mt-0.5 font-mono">{ins.source}</div>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700 dark:text-slate-300">Action:</span>
                    <span className="text-slate-600 dark:text-slate-400">{ins.recommendedAction}</span>
                  </div>
                  <Button variant="primary" size="xs" onClick={() => setIsCreateActivityOpen(true)}>
                    Take Action
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
        </div>
      )}

      {/* Tab 27: Timeline */}
      {activeTab === 'timeline' && (
        <div className="bg-white dark:bg-card-dark border border-slate-200/80 dark:border-border-dark rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Unified Chronological Customer Timeline</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Complete audit stream of client relationship events, contracts, tickets, payments, and communication milestones.
              </p>
            </div>
          </div>

          <div className="space-y-4 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800 pl-8">
            {timeline.map((evt) => (
              <div key={evt.id} className="relative">
                <div className="absolute -left-8 top-1 w-3.5 h-3.5 rounded-full bg-brand-blue dark:bg-cyan-400 border-2 border-white dark:border-card-dark" />
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 dark:text-white">{evt.title}</span>
                    <span className="text-slate-400 font-mono text-[11px]">{evt.timestamp}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{evt.description}</p>
                  <div className="text-[10px] text-slate-400 mt-1">Logged by: {evt.actor}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modals for Quick Actions */}

      {/* Log Touchpoint Modal */}
      {isLogTouchpointOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-card-dark border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative">
            <button onClick={() => setIsLogTouchpointOpen(false)} className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Log Communication Touchpoint</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await customerAccountApi.logCommunication(selectedAccountId, {
                  ...touchpointForm,
                  participants: touchpointForm.participants ? touchpointForm.participants.split(',').map(s => s.trim()) : ['Customer'],
                });
                setIsLogTouchpointOpen(false);
                setTouchpointForm({ channel: 'Video Meeting', subject: '', summary: '', participants: '' });
                loadCustomer360();
              }}
              className="space-y-3 mt-4 text-xs"
            >
              <div>
                <label className="block font-bold mb-1">Channel</label>
                <select
                  value={touchpointForm.channel}
                  onChange={(e: any) => setTouchpointForm({ ...touchpointForm, channel: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                >
                  <option value="Video Meeting">Video Meeting</option>
                  <option value="Phone Call">Phone Call</option>
                  <option value="Email">Email</option>
                  <option value="In-Person">In-Person Executive Review</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Q4 Executive Business Review"
                  value={touchpointForm.subject}
                  onChange={(e) => setTouchpointForm({ ...touchpointForm, subject: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Touchpoint Summary & Action Items</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Summary of customer feedback and discussed items..."
                  value={touchpointForm.summary}
                  onChange={(e) => setTouchpointForm({ ...touchpointForm, summary: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="neutral" size="sm" onClick={() => setIsLogTouchpointOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Record Touchpoint</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Activity Task Modal */}
      {isCreateActivityOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-card-dark border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative">
            <button onClick={() => setIsCreateActivityOpen(false)} className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Create Account Task / Activity</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await customerAccountApi.createActivity(selectedAccountId, activityForm);
                setIsCreateActivityOpen(false);
                setActivityForm({ title: '', description: '', priority: 'Medium', dueDate: '', activityType: 'Follow-up' });
                loadCustomer360();
              }}
              className="space-y-3 mt-4 text-xs"
            >
              <div>
                <label className="block font-bold mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Schedule SOC2 Compliance Briefing"
                  value={activityForm.title}
                  onChange={(e) => setActivityForm({ ...activityForm, title: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Priority</label>
                  <select
                    value={activityForm.priority}
                    onChange={(e: any) => setActivityForm({ ...activityForm, priority: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={activityForm.dueDate}
                    onChange={(e) => setActivityForm({ ...activityForm, dueDate: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="neutral" size="sm" onClick={() => setIsCreateActivityOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Create Task</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Raise Ticket Modal */}
      {isCreateTicketOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-card-dark border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative">
            <button onClick={() => setIsCreateTicketOpen(false)} className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Raise Support Incident Ticket</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await customerAccountApi.createTicket(selectedAccountId, ticketForm);
                setIsCreateTicketOpen(false);
                setTicketForm({ subject: '', description: '', priority: 'High', severity: 'Severity 2 (Degraded)' });
                loadCustomer360();
              }}
              className="space-y-3 mt-4 text-xs"
            >
              <div>
                <label className="block font-bold mb-1">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Telephony trunking packet loss"
                  value={ticketForm.subject}
                  onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Priority</label>
                  <select
                    value={ticketForm.priority}
                    onChange={(e: any) => setTicketForm({ ...ticketForm, priority: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Severity</label>
                  <select
                    value={ticketForm.severity}
                    onChange={(e: any) => setTicketForm({ ...ticketForm, severity: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  >
                    <option value="Severity 1 (Outage)">Severity 1 (Outage)</option>
                    <option value="Severity 2 (Degraded)">Severity 2 (Degraded)</option>
                    <option value="Severity 3 (Minor)">Severity 3 (Minor)</option>
                    <option value="Severity 4 (General)">Severity 4 (General)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Details regarding the incident..."
                  value={ticketForm.description}
                  onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="neutral" size="sm" onClick={() => setIsCreateTicketOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Submit Ticket</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pay Invoice Modal */}
      {isPayInvoiceOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-card-dark border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative">
            <button onClick={() => setIsPayInvoiceOpen(null)} className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Record Invoice Payment</h2>
            <p className="text-xs text-slate-500 mt-0.5">Invoice #{isPayInvoiceOpen.invoiceNumber}</p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await customerAccountApi.payInvoice(selectedAccountId, isPayInvoiceOpen.id, Number(payForm.amount), payForm.paymentMethod);
                setIsPayInvoiceOpen(null);
                loadCustomer360();
              }}
              className="space-y-3 mt-4 text-xs"
            >
              <div>
                <label className="block font-bold mb-1">Payment Amount ($)</label>
                <input
                  type="number"
                  required
                  value={payForm.amount}
                  onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Settlement Method</label>
                <select
                  value={payForm.paymentMethod}
                  onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                >
                  <option value="Wire Transfer">Wire Transfer</option>
                  <option value="ACH Direct Debit">ACH Direct Debit</option>
                  <option value="Corporate Card">Corporate Card</option>
                  <option value="Check">Check</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="neutral" size="sm" onClick={() => setIsPayInvoiceOpen(null)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Confirm Payment</Button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Add Stakeholder Modal */}
      {isAddContactOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-card-dark border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setIsAddContactOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Add Customer Stakeholder</h2>
            <p className="text-xs text-slate-500 mt-0.5">Register an authorized contact for {account.name}</p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await customerAccountApi.createContact(selectedAccountId, contactForm as any);
                  appToast.success('Stakeholder added');
                  setIsAddContactOpen(false);
                  setContactForm({
                    name: '',
                    designation: '',
                    department: 'Operations',
                    contactType: 'Decision Maker' as any,
                    isDecisionMaker: true,
                    email: '',
                    phone: '',
                    isPrimary: false,
                  });
                  loadCustomer360();
                } catch (err: any) {
                  appToast.error(err?.message || 'Failed to add stakeholder');
                }
              }}
              className="space-y-3 mt-4 text-xs"
            >
              <div>
                <label className="block font-bold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={contactForm.name}
                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                  placeholder="e.g. Elena Rostova"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Title / Designation</label>
                  <input
                    type="text"
                    value={contactForm.designation}
                    onChange={(e) => setContactForm({ ...contactForm, designation: e.target.value })}
                    placeholder="VP of Engineering"
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Department</label>
                  <input
                    type="text"
                    value={contactForm.department}
                    onChange={(e) => setContactForm({ ...contactForm, department: e.target.value })}
                    placeholder="Technology"
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Role Type</label>
                  <select
                    value={contactForm.contactType}
                    onChange={(e) => setContactForm({ ...contactForm, contactType: e.target.value as any })}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  >
                    <option value="Decision Maker">Decision Maker</option>
                    <option value="Technical Owner">Technical Owner</option>
                    <option value="Procurement">Procurement</option>
                    <option value="Executive Sponsor">Executive Sponsor</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Phone</label>
                  <input
                    type="text"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                    placeholder="+1 (555) 234-5678"
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                  placeholder="elena@company.com"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="neutral" size="sm" onClick={() => setIsAddContactOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Save Stakeholder</Button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Edit Organization Details Modal */}
      {isEditAccountOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-card-dark border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setIsEditAccountOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Edit Organization Details</h2>
            <p className="text-xs text-slate-500 mt-0.5">{account.name}</p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await customerAccountApi.updateAccount(selectedAccountId, {
                    name: editAccountForm.name || account.name,
                    industry: editAccountForm.industry || account.industry,
                    tier: (editAccountForm.tier || account.tier) as any,
                    status: (editAccountForm.status || account.status) as any,
                    ownerName: editAccountForm.ownerName || account.ownerName,
                    annualRevenue: Number(editAccountForm.annualRevenue ?? account.annualRevenue),
                  });
                  appToast.success('Organization details updated');
                  setIsEditAccountOpen(false);
                  loadCustomer360();
                } catch (err: any) {
                  appToast.error(err?.message || 'Failed to update organization details');
                }
              }}
              className="space-y-3 mt-4 text-xs"
            >
              <div>
                <label className="block font-bold mb-1">Organization Name *</label>
                <input
                  type="text"
                  required
                  value={editAccountForm.name || account.name}
                  onChange={(e) => setEditAccountForm({ ...editAccountForm, name: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Industry</label>
                  <input
                    type="text"
                    value={editAccountForm.industry || account.industry}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, industry: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Tier</label>
                  <select
                    value={editAccountForm.tier || account.tier}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, tier: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  >
                    <option value="Enterprise">Enterprise</option>
                    <option value="Mid-Market">Mid-Market</option>
                    <option value="Growth">Growth</option>
                    <option value="Standard">Standard</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Status</label>
                  <select
                    value={editAccountForm.status || account.status}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, status: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  >
                    <option value="Active">Active</option>
                    <option value="Onboarding">Onboarding</option>
                    <option value="At-Risk">At-Risk</option>
                    <option value="Hold">Hold</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Contract ARR ($)</label>
                  <input
                    type="number"
                    value={editAccountForm.annualRevenue || account.annualRevenue || 0}
                    onChange={(e) => setEditAccountForm({ ...editAccountForm, annualRevenue: Number(e.target.value) })}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Account Owner</label>
                <input
                  type="text"
                  value={editAccountForm.ownerName || account.ownerName || ''}
                  onChange={(e) => setEditAccountForm({ ...editAccountForm, ownerName: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="neutral" size="sm" onClick={() => setIsEditAccountOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Save Organization</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Commercial Order Modal */}
      {isCreateOrderOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-card-dark border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setIsCreateOrderOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Create Commercial Order</h2>
            <p className="text-xs text-slate-500 mt-0.5">Order for {account.name}</p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const totalAmount = Math.max(0, Number(orderForm.subtotal || 0) - Number(orderForm.discountAmount || 0));
                  await customerAccountApi.createOrder(selectedAccountId, {
                    productsSummary: orderForm.productsSummary,
                    subtotal: Number(orderForm.subtotal || 0),
                    discountAmount: Number(orderForm.discountAmount || 0),
                    totalAmount,
                    status: 'Confirmed',
                  } as any);
                  appToast.success('Commercial order created');
                  setIsCreateOrderOpen(false);
                  setOrderForm({ productsSummary: '', subtotal: 25000, discountAmount: 2500 });
                  loadCustomer360();
                } catch (err: any) {
                  appToast.error(err?.message || 'Failed to create order');
                }
              }}
              className="space-y-3 mt-4 text-xs"
            >
              <div>
                <label className="block font-bold mb-1">Products / Line Summary *</label>
                <input
                  type="text"
                  required
                  value={orderForm.productsSummary}
                  onChange={(e) => setOrderForm({ ...orderForm, productsSummary: e.target.value })}
                  placeholder="e.g. Enterprise CRM License (25 Seats)"
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Subtotal ($)</label>
                  <input
                    type="number"
                    required
                    value={orderForm.subtotal}
                    onChange={(e) => setOrderForm({ ...orderForm, subtotal: Number(e.target.value) })}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Discount ($)</label>
                  <input
                    type="number"
                    value={orderForm.discountAmount}
                    onChange={(e) => setOrderForm({ ...orderForm, discountAmount: Number(e.target.value) })}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="neutral" size="sm" onClick={() => setIsCreateOrderOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm">Create Order</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customer360WorkspacePage;
