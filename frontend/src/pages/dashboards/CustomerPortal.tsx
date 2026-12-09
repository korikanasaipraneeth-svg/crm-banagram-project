import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { customerAccountApi } from '../../services/customerAccountApi';
import { Customer, Quotation, Proposal, Order, Invoice, SupportTicket, Product, Deal } from '../../types/crm';
import { KPICard } from '../../components/cards/KPICard';
import { PremiumKPICard } from '../../components/cards/PremiumKPICard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { ThreeDPieChart } from '../../components/analytics/ThreeDPieChart';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { authApi } from '../../services/authApi';
import {
  Activity, Download, CheckSquare,
  User, Mail, MapPin, Briefcase, ShieldCheck, Bell, Building2,
  FileText,
  CreditCard,
  LifeBuoy,
  Plus,
  Boxes,
  CheckCircle2,
  Clock,
  ArrowRight,
  Shield,
  Send,
  MessageSquare,
  RefreshCw,
  Package,
  Layers,
  Calendar,
  Settings,
  Zap,
  ShoppingCart,
  Handshake,
  FileSignature,
  X, 
  Smartphone, 
  QrCode, 
  Loader2, 
  CheckCircle, 
  ChevronRight, 
  Building,
  ArrowLeft,
  Landmark,
  Lock
} from 'lucide-react';

export const CustomerPortal: React.FC = () => {
  const { currentUser, tenantId, isPlatformAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  // Customer identity resolution: strict binding to verified user profile
  const isCustomerUser = currentUser?.role === 'Customer' || currentUser?.role === 'Customer / Client' || currentUser?.role === 'Customer Account';
  const customerId = currentUser?.customerId || (!isCustomerUser ? 'cust-101' : '');
  const [purchasingProduct, setPurchasingProduct] = useState<Product | null>(null);
  const [negotiationProduct, setNegotiationProduct] = useState<Product | null>(null);
  const [contactSalesDeal, setContactSalesDeal] = useState<Deal | null>(null);
  const [paymentStep, setPaymentStep] = useState<'METHOD' | 'UPI' | 'CARD' | 'NET_BANKING' | 'NET_BANKING_LOGIN' | 'OTP' | 'PROCESSING' | 'SUCCESS'>('METHOD');
  const [selectedBank, setSelectedBank] = useState<string>('');

  const [liveSynced, setLiveSynced] = useState(false);
  const [portalToast, setPortalToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setPortalToast(msg);
    setTimeout(() => setPortalToast(null), 3500);
  };

  // Customer isolated data scope
  const customer = crmStorage.getCustomerById(customerId, tenantId, isPlatformAdmin);
  const [quotations, setQuotations] = useState<Quotation[]>(() =>
    crmStorage.getQuotations(tenantId, isPlatformAdmin).filter(q => q.customerId === customerId)
  );
  const [proposals, setProposals] = useState<Proposal[]>(() =>
    crmStorage.getProposals(tenantId, isPlatformAdmin).filter(p => p.customerId === customerId)
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    crmStorage.getOrders(tenantId, isPlatformAdmin).filter(o => o.customerId === customerId)
  );
  const [deals, setDeals] = useState<Deal[]>(() =>
    crmStorage.getDeals(tenantId, isPlatformAdmin).filter(d => d.customerId === customerId)
  );
  const [invoices, setInvoices] = useState<Invoice[]>(() =>
    crmStorage.getInvoices(tenantId, isPlatformAdmin).filter(i => i.customerId === customerId)
  );
  const [tickets, setTickets] = useState<SupportTicket[]>(() =>
    crmStorage.getSupportTickets(tenantId, isPlatformAdmin).filter(t => t.customerId === customerId)
  );
  const [catalogProducts, setCatalogProducts] = useState<Product[]>(() =>
    crmStorage.getProducts(tenantId, isPlatformAdmin)
  );
  const products = catalogProducts;

  const refreshData = () => {
    setQuotations(crmStorage.getQuotations(tenantId, isPlatformAdmin).filter(q => q.customerId === customerId));
    setProposals(crmStorage.getProposals(tenantId, isPlatformAdmin).filter(p => p.customerId === customerId));
    setOrders(crmStorage.getOrders(tenantId, isPlatformAdmin).filter(o => o.customerId === customerId));
    setInvoices(crmStorage.getInvoices(tenantId, isPlatformAdmin).filter(i => i.customerId === customerId));
    setDeals(crmStorage.getDeals(tenantId, isPlatformAdmin).filter(d => d.customerId === customerId));
    setTickets(crmStorage.getSupportTickets(tenantId, isPlatformAdmin).filter(t => t.customerId === customerId));
  };

  useEffect(() => {
    refreshData();
    fetch('/api/v1/products', { headers: authApi.getAuthHeaders() })
      .then(res => res.ok ? res.json() : null)
      .then(json => {
        if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
          setCatalogProducts(json.data);
        }
      })
      .catch(() => {});
    const unsubscribe = customerAccountApi.subscribeToCustomerEvents(() => {
      setLiveSynced(true);
      refreshData();
    });
    return () => unsubscribe();
  }, [tenantId, customerId]);

  const handleExportExcel = () => {
    const headers = ['Type', 'Identifier / Subject', 'Status', 'Amount / Priority', 'Date'];
    const rows: (string | number)[][] = [];

    orders.forEach(o => rows.push(['Order', o.productName || o.orderNumber, o.orderStatus, `$${o.finalAmount.toLocaleString()}`, new Date(o.createdAt).toLocaleDateString()]));
    quotations.forEach(q => rows.push(['Quotation', `Quote #${q.quoteNumber}`, q.status, `$${q.finalAmount.toLocaleString()}`, q.validityDate]));
    tickets.forEach(t => rows.push(['Support Ticket', t.issue, t.status, t.priority, new Date(t.createdAt).toLocaleDateString()]));

    exportToExcel('Customer_Portal_Account_Summary.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Category', 'Details / Description', 'Status'];
    const rows: (string | number)[][] = [];

    orders.forEach(o => rows.push(['Active Order', `${o.productName} (Qty: ${o.quantity})`, o.orderStatus]));
    quotations.forEach(q => rows.push(['Quotation', `Quote #${q.quoteNumber} — $${q.finalAmount.toLocaleString()}`, q.status]));
    tickets.forEach(t => rows.push(['Support Request', `${t.ticketNumber}: ${t.issue}`, t.status]));

    exportToPdf(
      'Client Account Statement & Commercial Overview',
      `Account: ${customer?.company || customer?.name} | Account ID: ${customerId}`,
      headers,
      rows,
      'Customer_Portal_Statement.pdf'
    );
  };

  // New Ticket Form State
  const [newTicketModal, setNewTicketModal] = useState(false);
  const [ticketIssue, setTicketIssue] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketCategory, setTicketCategory] = useState<'TECHNICAL' | 'BILLING' | 'ONBOARDING' | 'PRODUCT_INQUIRY'>('TECHNICAL');
  const [ticketPriority, setTicketPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');

  const [toggles, setToggles] = useState({ sla: true, invoice: true, marketing: false });
  const [sessionsRevoked, setSessionsRevoked] = useState(false);
  const [tasksCompleted, setTasksCompleted] = useState({ msa: false, tax: false });
  const [processingTasks, setProcessingTasks] = useState({ msa: false, tax: false });
  const [isEditProfileModalOpen, setEditProfileModalOpen] = useState(false);
  const [isScheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [showOlderActivity, setShowOlderActivity] = useState(false);
  const [billingAddressInput, setBillingAddressInput] = useState(
    customer?.billingAddress || '100 Enterprise Way, Suite 400\nSan Francisco, CA 94105\nUnited States'
  );
  const [taxIdInput, setTaxIdInput] = useState(customer?.gstTaxId || 'US-8492001-ENT');
  const [savingProfile, setSavingProfile] = useState(false);


  // Quotation acceptance/rejection
  const handleQuoteDecision = (quoteId: string, status: 'ACCEPTED' | 'REJECTED') => {
    crmStorage.updateQuotationStatus(quoteId, status);
    refreshData();
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketIssue.trim() || !ticketDesc.trim()) return;

    const created = crmStorage.createSupportTicket({
      tenantId,
      customerId,
      customerName: customer?.company || 'Customer Account',
      issue: ticketIssue,
      description: ticketDesc,
      category: ticketCategory,
      priority: ticketPriority,
      status: 'OPEN',
      assignedTo: 'Support Agent (AI Copilot)',
      aiSuggestedSolution: 'Analyzing knowledge base against indexed enterprise manuals...',
    });

    setTickets(prev => [created, ...prev.filter(t => t.id !== created.id)]);
    setNewTicketModal(false);
    setTicketIssue('');
    setTicketDesc('');
    showToast('Support ticket submitted successfully.');
  };

  const totalSpent = orders.reduce((sum, o) => sum + Number(o.finalAmount || 0), 0);

  if (isCustomerUser && !customerId) {
    return (
      <div className="p-12 text-center max-w-lg mx-auto my-12 space-y-4 rounded-3xl border border-amber-500/30 bg-amber-500/5 dark:bg-amber-950/20">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/20 text-amber-500 flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Customer Account Not Linked</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Your user profile is not linked to an authorized enterprise customer account. Customer isolation rules strictly prohibit access to unassociated customer records.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left pb-16">
      {portalToast && (
        <div className="fixed bottom-6 right-6 z-[300] px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{portalToast}</span>
        </div>
      )}
      {activeTab === 'overview' && (
        <div className="space-y-6">
      {/* Customer Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#142A4E] to-purple-900 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs font-bold">
              Secure Customer Portal
            </span>
            <span className="text-xs text-slate-300">&bull; Customer ID: {customer?.id || customerId}</span>
            {liveSynced && (
              <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE SYNC
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Welcome, {customer?.name || 'Client Account'} ({customer?.company || 'Enterprise Organization'})
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Access your registered enterprise products, proposals, quotations, invoices, and dedicated technical support.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="ai"
            size="sm"
            onClick={() => setNewTicketModal(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            Create Support Ticket
          </Button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Active Orders & Subscriptions"
          value={orders.length}
          change="Operational"
          changeType="positive"
          icon={<Boxes className="w-5 h-5 text-brand-blue" />}
          subtitle="Enterprise Cloud Deployments"
        />

        <KPICard
          title="Quotations & Proposals"
          value={quotations.length + proposals.length}
          change="1 Pending Review"
          changeType="neutral"
          icon={<FileText className="w-5 h-5 text-purple-500" />}
          subtitle="Review updated proposals & pricing"
        />

        <KPICard
          title="Open Support Cases"
          value={tickets.filter(t => t.status !== 'CLOSED').length}
          change="SLA Protected"
          changeType="positive"
          icon={<LifeBuoy className="w-5 h-5 text-brand-gold" />}
          subtitle="24/7 AI-assisted resolution"
        />

        <PremiumKPICard
          title="Total Lifetime Investment"
          value={`$${(totalSpent).toLocaleString()}`}
          subtitle="Enterprise Tier Customer"
          icon={<CreditCard className="w-5 h-5 text-brand-gold" />}
          badgeText="Verified Account"
        />
      </div>

      {/* 3D Subscription & Services Allocation */}
      {orders.length > 0 && (
        <ThreeDPieChart
          data={orders.map(o => ({
            label: o.productName || o.orderNumber || `Order #${o.id.slice(-4)}`,
            value: o.finalAmount,
            sublabel: `Qty: ${o.quantity} • ${o.orderStatus}`,
          }))}
          title="3D Enterprise Services & Investment Allocation"
          subtitle="Distribution of contracted product deployments and cloud infrastructure"
          unit="$"
          centerLabel="Active Plan"
        />
      )}

      {/* Main Grid: Quotations & Support */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Pending Quotations & Proposals */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-border-dark">
              <div>
                <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                  Account Activity & Commercial Summary
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Live breakdown of your active orders, quotations, negotiations, and support cases
                </p>
              </div>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    { name: 'Orders', count: orders.length },
                    { name: 'Quotations', count: quotations.length },
                    { name: 'Negotiations', count: deals.length },
                    { name: 'Tickets', count: tickets.length },
                  ]}
                  margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Records" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-border-dark">
              <div>
                <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                  Quotations & Formal Commercial Proposals
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Review pricing line items, contract terms, and accept or request adjustments
                </p>
              </div>
            </div>

            {quotations.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No active quotations.</div>
            ) : (
              <div className="space-y-4">
                {quotations.map(quote => (
                  <div
                    key={quote.id}
                    className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/50 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                          Quote #{quote.quoteNumber}
                        </span>
                        <div className="text-[11px] text-slate-500">
                          Valid until: <strong>{quote.validityDate}</strong>
                        </div>
                      </div>
                      <Badge variant={quote.status === 'ACCEPTED' ? 'success' : 'info'} size="md">
                        {quote.status}
                      </Badge>
                    </div>

                    {/* Line Items */}
                    <div className="divide-y divide-slate-200 dark:divide-border-dark text-xs">
                      {(quote.items || []).map((item, idx) => (
                        <div key={idx} className="py-2 flex items-center justify-between">
                          <div>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{item.productName}</span>
                            <span className="text-slate-500 ml-2">Qty: {item.quantity} &bull; Disc: {item.discount}% &bull; Tax: {item.tax}%</span>
                          </div>
                          <span className="font-bold font-heading text-slate-900 dark:text-white">
                            ${(item.total || 0).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-200 dark:border-border-dark flex items-center justify-between text-xs">
                      <div className="text-[11px] text-slate-500 italic max-w-sm">
                        "{quote.terms}"
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] text-slate-400 block">Total Final Amount:</span>
                        <span className="text-lg font-extrabold font-heading text-brand-blue dark:text-cyan-400">
                          ${quote.finalAmount.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {quote.status === 'SENT' && (
                      <div className="pt-3 border-t border-slate-200 dark:border-border-dark flex items-center justify-end gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleQuoteDecision(quote.id, 'REJECTED')}
                        >
                          Request Revision
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleQuoteDecision(quote.id, 'ACCEPTED')}
                          icon={<CheckCircle2 className="w-4 h-4" />}
                        >
                          Accept Quotation & Proceed
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Customer Order & Billing History */}
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white mb-3">
              Order Fulfillment & Invoices
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-border-dark text-[11px] font-bold uppercase text-slate-400">
                    <th className="pb-2">Order / Service</th>
                    <th className="pb-2">Date</th>
                    <th className="pb-2">Amount</th>
                    <th className="pb-2">Fulfillment</th>
                    <th className="pb-2">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
                  {orders.map(order => (
                    <tr key={order.id} className="py-2">
                      <td className="py-2.5 font-bold text-slate-900 dark:text-white">{order.productName}</td>
                      <td className="py-2.5 text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</td>
                      <td className="py-2.5 font-bold font-heading text-slate-900 dark:text-white">${order.finalAmount.toLocaleString()}</td>
                      <td className="py-2.5"><Badge variant="success" size="sm">{order.orderStatus}</Badge></td>
                      <td className="py-2.5"><Badge variant="info" size="sm">{order.paymentStatus}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Customer Profile & Support Tickets */}
        <div className="lg:col-span-4 space-y-4">
          {/* Profile Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-border-dark">
              <Building2 className="w-4 h-4 text-brand-blue" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Registered Account Profile
              </h4>
            </div>
            <div className="space-y-1.5 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Tax / GST Identification:</span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{customer?.gstTaxId}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Billing Address:</span>
                <span className="text-slate-800 dark:text-slate-200">{customer?.billingAddress}, {customer?.city}, {customer?.state}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Primary Contact Email:</span>
                <span className="text-slate-800 dark:text-slate-200">{customer?.email}</span>
              </div>
            </div>
          </div>

          {/* Support Tickets */}
          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-border-dark">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Support Requests ({tickets.length})
              </h4>
              <button
                onClick={() => setNewTicketModal(true)}
                className="text-xs font-semibold text-brand-blue dark:text-cyan-400 hover:underline"
              >
                + New Ticket
              </button>
            </div>

            <div className="space-y-2.5">
              {(tickets || []).map(tkt => (
                <div key={tkt.id} className="p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-border-dark text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">{tkt.ticketNumber}</span>
                    <Badge variant={tkt.status === 'RESOLVED' ? 'success' : 'warning'} size="sm">
                      {tkt.status}
                    </Badge>
                  </div>
                  <div className="font-medium text-slate-800 dark:text-slate-200 text-[11px]">{tkt.issue}</div>
                  {tkt.aiSuggestedSolution && (
                    <div className="p-2 rounded-lg bg-cyan-950/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20 text-[10px]">
                      <span className="font-bold">AI Resolution: </span> {tkt.aiSuggestedSolution}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>


        </div>
      )}

      {activeTab === 'products' && (
        <div className="space-y-12 animate-in fade-in duration-700">
          
          {/* ACTIVE PRODUCTS SECTION */}
          <div className="flex flex-col gap-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
              <div>
                <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 tracking-tight flex items-center gap-3">
                  My Subscriptions
                </h2>
                <p className="text-slate-500 text-lg font-medium mt-3">Manage your deployed enterprise services and licenses.</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {orders.length === 0 ? (
                <div className="col-span-full p-12 bg-white/50 dark:bg-slate-900/50 rounded-[2rem] border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                    <Package className="w-8 h-8 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">No Active Subscriptions</h3>
                  <p className="text-slate-500 dark:text-slate-400 max-w-sm">You haven't provisioned any services yet. Browse the Enterprise Catalog below to deploy solutions.</p>
                </div>
              ) : (
                orders.map(o => (
                  <div key={o.id} className="group relative p-8 bg-white dark:bg-slate-900/80 backdrop-blur-sm rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none hover:shadow-[0_8px_40px_rgba(37,99,235,0.08)] dark:hover:border-brand-blue/30 transition-all duration-500 overflow-hidden flex flex-col sm:flex-row justify-between gap-6 items-start sm:items-center">
                    {/* Glassmorphism shine effect */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/40 to-transparent dark:from-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
                    
                    <div className="flex items-center gap-6 relative z-10">
                      <div className="w-16 h-16 rounded-[1.25rem] bg-brand-blue/5 dark:bg-brand-blue/10 border border-brand-blue/10 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-500">
                        <Package className="w-8 h-8 text-brand-blue" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-xl text-slate-900 dark:text-white group-hover:text-brand-blue transition-colors leading-tight mb-2">{o.productName}</h3>
                        <div className="flex items-center gap-3 text-xs text-slate-500 font-bold uppercase tracking-widest">
                          <span className="flex items-center gap-1.5"><Layers className="w-4 h-4 text-slate-400" /> Qty {o.quantity}</span>
                          <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700"></span>
                          <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4 text-slate-400" /> {new Date(o.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4 relative z-10 w-full sm:w-auto justify-between sm:justify-end border-t border-slate-100 sm:border-0 pt-4 sm:pt-0">
                      <div className="flex items-center gap-2 px-3.5 py-1.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 font-bold text-xs uppercase tracking-widest rounded-full border border-emerald-200 dark:border-emerald-800 shadow-sm">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                        Active
                      </div>
                      <button className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-md transition-all flex items-center justify-center group/btn">
                        <Settings className="w-4 h-4 group-hover/btn:rotate-90 transition-transform duration-300" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Premium Divider */}
          <div className="relative py-8 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-800"></div>
            </div>
            <div className="relative flex justify-center">
              <span className="bg-slate-50 dark:bg-[#0B1120] px-4 text-sm text-slate-400 uppercase tracking-widest font-bold flex items-center gap-2">
                <Boxes className="w-4 h-4" /> Expand Arsenal
              </span>
            </div>
          </div>

          {/* ENTERPRISE CATALOG */}
          <div className="flex flex-col gap-12 pb-12">
            <div className="text-center max-w-2xl mx-auto">
              <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 tracking-tight mb-4">
                Enterprise Catalog
              </h2>
              <p className="text-slate-500 text-lg font-medium leading-relaxed">
                Discover cutting-edge solutions tailored for hyper-growth. Seamlessly provision infrastructure and software into your environment instantly.
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
              {catalogProducts.map(p => (
                <div key={p.id} className="group relative bg-white dark:bg-slate-900/80 backdrop-blur-sm rounded-[2rem] border border-slate-200/80 dark:border-slate-800 hover:border-brand-blue/30 dark:hover:border-brand-blue/30 shadow-lg shadow-slate-200/30 dark:shadow-none hover:shadow-2xl hover:shadow-brand-blue/10 transition-all duration-500 flex flex-col justify-between overflow-hidden hover:-translate-y-2">
                  
                  {/* Premium Gradient Orb Background */}
                  <div className="absolute -top-24 -right-24 w-64 h-64 bg-gradient-to-br from-brand-blue/10 to-purple-500/10 blur-3xl rounded-full group-hover:scale-150 transition-transform duration-700 ease-out z-0 pointer-events-none"></div>
                  
                  <div className="relative z-10 p-8 pb-6">
                    <div className="flex justify-between items-start mb-8">
                      <div className="w-14 h-14 rounded-[1.25rem] bg-gradient-to-br from-slate-900 to-slate-700 dark:from-white dark:to-slate-200 text-white dark:text-slate-900 shadow-xl shadow-slate-900/20 dark:shadow-white/10 flex items-center justify-center transform -rotate-6 group-hover:rotate-0 group-hover:scale-110 transition-all duration-300">
                        <Zap className="w-6 h-6 fill-current opacity-90" />
                      </div>
                      <span className="px-3.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-[10px] font-black uppercase tracking-widest rounded-lg shadow-sm">
                        {p.category}
                      </span>
                    </div>
                    
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white leading-tight mb-2 group-hover:text-brand-blue transition-colors">{p.name}</h3>
                    <p className="text-sm text-slate-500 font-medium line-clamp-2 leading-relaxed mb-6">{p.description}</p>
                    
                    <div className="flex items-end gap-1.5 mb-2">
                      <span className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                        ${(p.price || 0).toLocaleString()}
                      </span>
                      <span className="text-xs font-bold text-slate-400 mb-1 uppercase tracking-widest">/ license</span>
                    </div>
                  </div>
                  
                  <div className="relative z-10 p-8 pt-0 mt-auto space-y-4">
                    <button 
                      onClick={() => { setPurchasingProduct(p); setPaymentStep('METHOD'); }}
                      className="w-full py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black text-sm uppercase tracking-widest rounded-xl hover:bg-brand-blue dark:hover:bg-brand-blue hover:text-white transition-all shadow-xl shadow-slate-900/10 dark:shadow-white/10 hover:shadow-brand-blue/30 flex items-center justify-center gap-2 group-hover:scale-[1.02]"
                    >
                      <ShoppingCart className="w-4 h-4" /> Direct Purchase
                    </button>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <button 
                        onClick={() => setNegotiationProduct(p)}
                        className="py-3 px-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-white dark:hover:bg-slate-800 hover:border-brand-blue hover:text-brand-blue transition-all flex items-center justify-center gap-1.5"
                      >
                        <Handshake className="w-3.5 h-3.5" /> Negotiate
                      </button>
                      
                      <button 
                        onClick={() => {
                          crmStorage.createDeal({
                            tenantId, customerId: customerId, customerName: customer?.company || customer?.name || 'Customer',
                            productId: p.id, productName: p.name, value: p.price, stage: 'PROPOSAL_SUBMITTED'
                          });
                          refreshData();
                          setSearchParams({ tab: 'contracts' });
                        }}
                        className="py-3 px-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-white dark:hover:bg-slate-800 hover:border-emerald-500 hover:text-emerald-500 transition-all flex items-center justify-center gap-1.5"
                      >
                        <FileSignature className="w-3.5 h-3.5" /> Contract
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      
      {/* CONTRACTS & NEGOTIATIONS TAB */}
      {activeTab === 'contracts' && (
        <div className="space-y-12 animate-in fade-in duration-700">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
              <div>
                <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 tracking-tight flex items-center gap-3">
                  <Handshake className="w-10 h-10 text-brand-blue" />
                  Negotiations & Contracts
                </h2>
                <p className="text-slate-500 text-lg font-medium mt-3">Track your active negotiations, draft contracts, and finalized agreements.</p>
              </div>
              <div className="flex items-center gap-2.5">
                <Button variant="outline" onClick={refreshData} icon={<RefreshCw className="w-4 h-4" />}>
                  Refresh
                </Button>
                <Button variant="primary" onClick={() => setSearchParams({ tab: 'products' })} icon={<ArrowLeft className="w-4 h-4" />}>
                  Back to Catalog
                </Button>
              </div>
            </div>
            
            <div className="grid grid-cols-1 gap-6">
              {deals.length === 0 ? (
                <div className="col-span-full p-12 bg-white/50 dark:bg-slate-900/50 rounded-[2rem] border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                    <FileSignature className="w-8 h-8 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">No Active Negotiations</h3>
                  <p className="text-slate-500 dark:text-slate-400 max-w-sm mb-4">When you request to negotiate or initiate a contract buy from the catalog, it will appear here.</p>
                  <Button variant="primary" size="sm" onClick={() => setSearchParams({ tab: 'products' })}>
                    Browse Enterprise Catalog
                  </Button>
                </div>
              ) : (
                (deals || []).map(deal => (
                  <div key={deal.id} className="group relative p-8 bg-white dark:bg-slate-900/80 backdrop-blur-sm rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none hover:shadow-xl transition-all duration-500 overflow-hidden flex flex-col md:flex-row justify-between gap-6 items-start md:items-center">
                    
                    <div className="flex items-center gap-6 relative z-10 w-full md:w-auto">
                      <div className="w-16 h-16 rounded-[1.25rem] bg-brand-gold/10 border border-brand-gold/20 flex items-center justify-center shrink-0">
                        {deal.stage === 'OPEN' ? <Handshake className="w-8 h-8 text-brand-gold" /> : <FileSignature className="w-8 h-8 text-brand-gold" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-extrabold text-xl text-slate-900 dark:text-white leading-tight">{deal.productName || 'Custom Enterprise Plan'}</h3>
                          <Badge variant={deal.stage === 'WON' ? 'success' : deal.stage === 'LOST' ? 'danger' : 'warning'} size="sm">
                            {deal.stage.replace('_', ' ')}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-bold uppercase tracking-widest">
                          <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4 text-slate-400" /> Initiated: {new Date(deal.createdAt).toLocaleDateString()}</span>
                          <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-slate-400" /> Last Updated: {new Date(deal.updatedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-end gap-3 relative z-10 w-full md:w-auto">
                      <div className="text-2xl font-black text-slate-900 dark:text-white">
                        ${(deal.value || 0).toLocaleString()}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" className="text-xs">View Draft</Button>
                        <Button size="sm" variant="primary" className="text-xs" onClick={() => setContactSalesDeal(deal)}>Contact Sales</Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}


      {/* NEGOTIATION INTAKE MODAL */}
      {negotiationProduct && (
        <div className="fixed inset-0 z-[250] bg-slate-900/60 backdrop-blur-md flex items-start justify-center p-4 md:p-8 overflow-y-auto animate-in fade-in duration-300">
          <div className="my-auto bg-white dark:bg-slate-900 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[2rem] shadow-2xl animate-in zoom-in-95 duration-300 relative border border-slate-200 dark:border-slate-800 flex flex-col">
            
            <button onClick={() => setNegotiationProduct(null)} className="absolute top-6 right-6 z-10 p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-all text-slate-500">
              <X className="w-5 h-5" />
            </button>

            <div className="p-8 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-brand-blue/10 flex items-center justify-center border border-brand-blue/20">
                  <Handshake className="w-6 h-6 text-brand-blue" />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Initiate Enterprise Negotiation</h3>
                  <p className="text-sm font-medium text-slate-500">Connect with our enterprise sales team to tailor a package.</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm mt-6">
                <div>
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Target Product</div>
                  <div className="font-bold text-slate-900 dark:text-white">{negotiationProduct.name}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Listed Price</div>
                  <div className="font-black text-slate-900 dark:text-white">${(negotiationProduct.price || 0).toLocaleString()} <span className="text-xs font-normal">/ license</span></div>
                </div>
              </div>
            </div>

            <div className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Contact Name</label>
                  <input type="text" defaultValue={customer?.name || ''} className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:ring-2 focus:ring-brand-blue focus:outline-none font-medium" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Company / Organization</label>
                  <input type="text" defaultValue={customer?.company || ''} className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:ring-2 focus:ring-brand-blue focus:outline-none font-medium" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Work Email</label>
                  <input type="email" defaultValue={customer?.email || ''} className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:ring-2 focus:ring-brand-blue focus:outline-none font-medium" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Phone Number</label>
                  <input type="tel" placeholder="+1 (555) 000-0000" className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:ring-2 focus:ring-brand-blue focus:outline-none font-medium" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Project Requirements & Use Case</label>
                <textarea rows={3} placeholder="Tell us about your deployment scale, compliance needs, or target pricing..." className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:ring-2 focus:ring-brand-blue focus:outline-none font-medium resize-none"></textarea>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wide">Supporting Documents (Optional)</label>
                <div className="w-full border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 flex flex-col items-center justify-center text-slate-500 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer">
                  <FileText className="w-8 h-8 mb-2 text-slate-400" />
                  <span className="font-bold text-sm text-slate-600 dark:text-slate-300">Click to upload RFPs or spec sheets</span>
                  <span className="text-xs mt-1">PDF, DOCX, or ZIP (Max 25MB)</span>
                </div>
              </div>
            </div>

            <div className="p-6 bg-slate-50 dark:bg-slate-800 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 mt-auto">
              <Button variant="outline" onClick={() => setNegotiationProduct(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                crmStorage.createDeal({
                  tenantId, customerId: customerId, customerName: customer?.company || customer?.name || 'Customer',
                  productId: negotiationProduct.id, productName: negotiationProduct.name, value: negotiationProduct.price, stage: 'OPEN'
                });
                refreshData();
                setNegotiationProduct(null);
                setSearchParams({ tab: 'contracts' });
              }}>Submit Request to Sales</Button>
            </div>
          </div>
        </div>
      )}

      {/* CONTACT SALES MODAL */}
      {contactSalesDeal && (
        <div className="fixed inset-0 z-[250] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 relative border border-slate-200 dark:border-slate-800 flex flex-col">
            
            <button onClick={() => setContactSalesDeal(null)} className="absolute top-6 right-6 z-10 p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-all text-slate-500">
              <X className="w-5 h-5" />
            </button>

            <div className="p-8 pb-4">
              <div className="w-12 h-12 rounded-full bg-brand-blue/10 flex items-center justify-center mb-4">
                <Send className="w-6 h-6 text-brand-blue" />
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-2">Message Sales Rep</h3>
              <p className="text-sm font-medium text-slate-500">Send a direct message regarding your <span className="font-bold text-slate-700 dark:text-slate-300">{contactSalesDeal.productName}</span> negotiation.</p>
            </div>

            <div className="p-8 pt-4 space-y-4">
              <textarea rows={4} placeholder="Type your message or follow-up question here..." className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:ring-2 focus:ring-brand-blue focus:outline-none font-medium resize-none"></textarea>
            </div>

            <div className="p-6 bg-slate-50 dark:bg-slate-800 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3 mt-auto">
              <Button variant="outline" onClick={() => setContactSalesDeal(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                showToast('Message securely routed to the assigned Enterprise Sales Representative.');
                setContactSalesDeal(null);
              }} icon={<Send className="w-4 h-4" />}>Send Message</Button>
            </div>
          </div>
        </div>
      )}

{/* Full-Screen Payment Checkout Gateway */}
      {purchasingProduct && (
        <div className="fixed inset-0 z-[200] bg-slate-900/70 backdrop-blur-md flex items-center justify-center p-4 md:p-8 overflow-y-auto animate-in fade-in duration-300">
          
          <div className="bg-white dark:bg-surface-dark w-full max-w-6xl rounded-[2.5rem] shadow-[0_0_60px_rgba(0,0,0,0.4)] flex flex-col lg:flex-row overflow-hidden animate-in zoom-in-95 duration-500 relative border border-white/20 dark:border-white/10">
            
            {/* Close Button (Floating) */}
            <button onClick={() => setPurchasingProduct(null)} className="absolute top-6 right-6 z-50 p-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-full transition-all text-slate-500 shadow-sm">
              <X className="w-5 h-5" />
            </button>

            {/* LEFT PANE - ORDER SUMMARY */}
            <div className="w-full lg:w-[40%] bg-slate-50 dark:bg-slate-900/60 p-10 lg:p-14 border-r border-slate-200 dark:border-border-dark flex flex-col relative overflow-hidden">
               {/* decorative blob */}
               <div className="absolute -top-32 -left-32 w-80 h-80 bg-brand-blue/10 blur-[80px] rounded-full pointer-events-none"></div>
               <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-emerald-500/10 blur-[80px] rounded-full pointer-events-none"></div>
               
               <div className="relative z-10">
                 <div className="flex items-center gap-3 text-slate-900 dark:text-white font-black text-2xl tracking-tight mb-14">
                   <Shield className="w-8 h-8 text-emerald-500" /> TENANTHRX SecurePay 
                   <span className="hidden sm:inline text-[10px] font-bold bg-emerald-500/10 text-emerald-600 px-2.5 py-1 rounded-full uppercase tracking-widest ml-2 border border-emerald-500/20">PCI-DSS Certified</span>
                 </div>

                 <h3 className="font-extrabold text-slate-400 tracking-widest uppercase text-xs mb-6">Order Summary</h3>
                 
                 <div className="flex gap-5 items-center mb-10 bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
                    <div className="w-16 h-16 rounded-xl bg-brand-blue/5 flex items-center justify-center shrink-0">
                      <ShoppingCart className="w-8 h-8 text-brand-blue" />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg text-slate-900 dark:text-white leading-tight">{purchasingProduct.name}</h4>
                      <span className="text-xs font-bold text-brand-blue bg-brand-blue/10 px-2.5 py-1 rounded-md mt-2 inline-block">1x Enterprise License</span>
                    </div>
                 </div>

                 <div className="space-y-4 text-sm font-medium text-slate-500 border-t border-slate-200 dark:border-slate-700/50 pt-8 mb-8">
                   <div className="flex justify-between">
                     <span>Subtotal</span>
                     <span className="text-slate-900 dark:text-white font-semibold">${(purchasingProduct.price || 0).toLocaleString()}</span>
                   </div>
                   <div className="flex justify-between">
                     <span>GST (18%)</span>
                     <span className="text-slate-900 dark:text-white font-semibold">${(purchasingProduct.price * 0.18 || 0).toLocaleString()}</span>
                   </div>
                 </div>

                 <div className="border-t border-dashed border-slate-300 dark:border-slate-700 pt-8 flex justify-between items-end">
                   <div>
                     <div className="text-sm font-bold text-slate-500 mb-1">Total Amount</div>
                     <div className="text-xs text-slate-400">Includes all taxes</div>
                   </div>
                   <div className="font-black text-4xl text-slate-900 dark:text-white tracking-tight">
                     ${(purchasingProduct.price * 1.18 || 0).toLocaleString()}
                   </div>
                 </div>
               </div>
               
               <div className="mt-auto pt-16 relative z-10 flex items-center gap-2 text-xs font-bold text-slate-400">
                 <Lock className="w-4 h-4 text-slate-400" /> End-to-end 256-bit encrypted connection
               </div>
            </div>

            {/* RIGHT PANE - PAYMENT GATEWAY */}
            <div className="w-full lg:w-[60%] p-10 lg:p-14 relative min-h-[600px] flex flex-col justify-center bg-white dark:bg-surface-dark">
              
              {/* METHOD SELECTION */}
              {paymentStep === 'METHOD' && (
                <div className="animate-in slide-in-from-right-8 fade-in duration-300 w-full max-w-xl mx-auto">
                  <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">Select Payment Method</h3>
                  <p className="text-slate-500 text-lg mb-10">Choose how you want to pay securely.</p>

                  <div className="flex flex-col gap-5">
                    <button onClick={() => setPaymentStep('UPI')} className="flex items-center p-6 bg-white dark:bg-slate-800/50 border-2 border-slate-100 dark:border-slate-700 rounded-[1.5rem] hover:border-emerald-500 hover:shadow-xl hover:shadow-emerald-500/10 transition-all text-left group">
                      <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mr-6 group-hover:scale-110 transition-transform duration-300 shrink-0">
                        <Smartphone className="w-8 h-8 text-emerald-500" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-extrabold text-xl text-slate-900 dark:text-white mb-1">Pay via UPI</h4>
                        <p className="text-sm font-medium text-slate-500">Google Pay, PhonePe, Paytm, BHIM</p>
                      </div>
                      <ChevronRight className="w-6 h-6 text-emerald-500 opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-1" />
                    </button>

                    <button onClick={() => setPaymentStep('CARD')} className="flex items-center p-6 bg-white dark:bg-slate-800/50 border-2 border-slate-100 dark:border-slate-700 rounded-[1.5rem] hover:border-brand-blue hover:shadow-xl hover:shadow-brand-blue/10 transition-all text-left group">
                      <div className="w-16 h-16 rounded-2xl bg-brand-blue/5 dark:bg-brand-blue/10 flex items-center justify-center mr-6 group-hover:scale-110 transition-transform duration-300 shrink-0">
                        <CreditCard className="w-8 h-8 text-brand-blue" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-extrabold text-xl text-slate-900 dark:text-white mb-1">Credit / Debit Card</h4>
                        <p className="text-sm font-medium text-slate-500">Visa, Mastercard, RuPay, Amex</p>
                      </div>
                      <ChevronRight className="w-6 h-6 text-brand-blue opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-1" />
                    </button>

                    <button onClick={() => setPaymentStep('NET_BANKING')} className="flex items-center p-6 bg-white dark:bg-slate-800/50 border-2 border-slate-100 dark:border-slate-700 rounded-[1.5rem] hover:border-purple-500 hover:shadow-xl hover:shadow-purple-500/10 transition-all text-left group">
                      <div className="w-16 h-16 rounded-2xl bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center mr-6 group-hover:scale-110 transition-transform duration-300 shrink-0">
                        <Landmark className="w-8 h-8 text-purple-600" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-extrabold text-xl text-slate-900 dark:text-white mb-1">Net Banking</h4>
                        <p className="text-sm font-medium text-slate-500">All major Indian banks supported</p>
                      </div>
                      <ChevronRight className="w-6 h-6 text-purple-500 opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-1" />
                    </button>
                  </div>
                </div>
              )}

              {/* UPI FLOW */}
              {paymentStep === 'UPI' && (
                <div className="w-full max-w-md mx-auto flex flex-col items-center text-center animate-in slide-in-from-right-8 fade-in duration-300">
                  <button onClick={() => setPaymentStep('METHOD')} className="absolute top-10 left-10 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-2 font-bold text-sm bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-xl transition-colors"><ArrowLeft className="w-4 h-4"/> Back</button>
                  
                  <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mb-6">
                    <Smartphone className="w-8 h-8 text-emerald-500" />
                  </div>
                  <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-2 tracking-tight">Scan to Pay</h3>
                  <p className="text-slate-500 mb-10 text-lg font-medium">Use any UPI app to complete the transaction.</p>

                  <div className="relative mb-10 p-5 bg-white rounded-[2rem] shadow-2xl shadow-emerald-500/10 border-4 border-slate-100">
                    {/* Animated Scanner Line */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,1)] z-20 animate-qr-scan"></div>
                    <QrCode className="w-56 h-56 text-slate-800 z-10 relative" />
                  </div>

                  <div className="w-full flex items-center gap-4 mb-8">
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700"></div>
                    <span className="text-xs text-slate-400 font-extrabold tracking-widest uppercase">Or Enter UPI ID</span>
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700"></div>
                  </div>

                  <div className="w-full flex gap-3">
                    <input type="text" placeholder="username@bank" className="flex-1 px-5 py-4 rounded-xl border-2 border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-slate-800 font-medium focus:outline-none focus:border-emerald-500 focus:ring-0 text-lg" defaultValue="demo@ybl" />
                    <button onClick={() => {
                      setPaymentStep('PROCESSING');
                      setTimeout(() => {
                        setPaymentStep('SUCCESS');
                        setTimeout(() => {
                          crmStorage.createOrder({
                            tenantId, customerId, customerName: customer?.company || customer?.name || 'Customer',
                            productName: purchasingProduct.name, quantity: 1, finalAmount: purchasingProduct.price
                          });
                          window.location.reload();
                        }, 2500);
                      }, 2500);
                    }} className="px-8 py-4 bg-emerald-500 text-white font-extrabold text-lg rounded-xl hover:bg-emerald-600 shadow-xl shadow-emerald-500/30 transition-all">
                      Verify
                    </button>
                  </div>
                </div>
              )}

              {/* CARD FLOW */}
              {paymentStep === 'CARD' && (
                <div className="w-full max-w-md mx-auto animate-in slide-in-from-right-8 fade-in duration-300">
                  <button onClick={() => setPaymentStep('METHOD')} className="absolute top-10 left-10 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-2 font-bold text-sm bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-xl transition-colors"><ArrowLeft className="w-4 h-4"/> Back</button>
                  
                  <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-2 tracking-tight">Card Details</h3>
                  <p className="text-slate-500 mb-10 text-lg font-medium">Enter your Credit or Debit card information securely.</p>
                  
                  <div className="space-y-6">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-2 tracking-wide uppercase">Card Number</label>
                      <div className="relative">
                        <CreditCard className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-400" />
                        <input type="text" placeholder="4242 4242 4242 4242" className="w-full pl-14 pr-5 py-4 rounded-xl border-2 border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-slate-800 focus:outline-none focus:border-brand-blue font-mono text-lg transition-all" />
                      </div>
                    </div>
                    <div className="flex gap-6">
                      <div className="w-1/2">
                        <label className="block text-xs font-bold text-slate-500 mb-2 tracking-wide uppercase">Expiry Date</label>
                        <input type="text" placeholder="MM/YY" className="w-full px-5 py-4 rounded-xl border-2 border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-slate-800 focus:outline-none focus:border-brand-blue text-lg transition-all" />
                      </div>
                      <div className="w-1/2">
                        <label className="block text-xs font-bold text-slate-500 mb-2 tracking-wide uppercase">CVV</label>
                        <input type="password" placeholder="•••" maxLength={3} className="w-full px-5 py-4 rounded-xl border-2 border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-slate-800 focus:outline-none focus:border-brand-blue text-lg transition-all" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-2 tracking-wide uppercase">Name on Card</label>
                      <input type="text" placeholder="John Doe" className="w-full px-5 py-4 rounded-xl border-2 border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-slate-800 focus:outline-none focus:border-brand-blue text-lg transition-all" />
                    </div>
                    <button onClick={() => setPaymentStep('OTP')} className="w-full mt-10 py-5 bg-brand-blue text-white font-black text-xl rounded-xl hover:bg-brand-blue/90 shadow-xl shadow-brand-blue/30 transition-all flex justify-center items-center gap-3">
                      <Lock className="w-5 h-5" /> Pay securely ${(purchasingProduct.price * 1.18 || 0).toLocaleString()}
                    </button>
                  </div>
                </div>
              )}

              {/* NET BANKING - BANK SELECTION FLOW */}
              {paymentStep === 'NET_BANKING' && (
                <div className="w-full max-w-2xl mx-auto animate-in slide-in-from-right-8 fade-in duration-300">
                  <button onClick={() => setPaymentStep('METHOD')} className="absolute top-10 left-10 text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-2 font-bold text-sm bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-xl transition-colors"><ArrowLeft className="w-4 h-4"/> Back</button>
                  
                  <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-2 text-center tracking-tight">Select your Bank</h3>
                  <p className="text-slate-500 text-lg mb-10 text-center">We support all major Indian banks for instant transfers.</p>
                  
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-5 mb-8">
                    {[
                      { name: 'HDFC Bank', color: 'text-blue-700', bg: 'bg-blue-50 dark:bg-blue-900/20' },
                      { name: 'ICICI Bank', color: 'text-orange-600', bg: 'bg-orange-50 dark:bg-orange-900/20' },
                      { name: 'State Bank of India', color: 'text-sky-500', bg: 'bg-sky-50 dark:bg-sky-900/20' },
                      { name: 'Axis Bank', color: 'text-rose-700', bg: 'bg-rose-50 dark:bg-rose-900/20' },
                      { name: 'Kotak Mahindra', color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-900/20' },
                      { name: 'Yes Bank', color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' }
                    ].map(bank => (
                      <button key={bank.name} onClick={() => {
                        setSelectedBank(bank.name);
                        setPaymentStep('NET_BANKING_LOGIN');
                      }} className="p-6 bg-white dark:bg-slate-800/50 rounded-2xl border-2 border-slate-100 dark:border-slate-700 hover:border-brand-blue hover:shadow-xl hover:shadow-brand-blue/10 hover:-translate-y-1 transition-all font-bold text-slate-700 dark:text-slate-300 flex flex-col items-center justify-center gap-4 text-center h-40 group">
                        <div className={`w-14 h-14 ${bank.bg} rounded-full flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform`}>
                          <Landmark className={`w-7 h-7 ${bank.color}`} />
                        </div>
                        <span className="text-sm font-extrabold">{bank.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* NET BANKING - ACCOUNT LOGIN SELECTION */}
              {paymentStep === 'NET_BANKING_LOGIN' && (
                <div className="w-full max-w-lg mx-auto animate-in slide-in-from-right-8 fade-in duration-300">
                  <button onClick={() => setPaymentStep('NET_BANKING')} className="absolute top-10 left-10 text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-2 font-bold text-sm bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-xl transition-colors"><ArrowLeft className="w-4 h-4"/> Back</button>
                  
                  <div className="flex items-center justify-center mb-6 gap-4">
                     <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center border-2 border-slate-200 dark:border-slate-700 shadow-inner">
                       <Landmark className="w-8 h-8 text-slate-600 dark:text-slate-400" />
                     </div>
                     <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{selectedBank}</h3>
                  </div>
                  
                  <p className="text-slate-500 text-center mb-10 text-lg font-medium">Please select an account to authorize the debit of <span className="font-extrabold text-slate-900 dark:text-white">${(purchasingProduct.price * 1.18 || 0).toLocaleString()}</span></p>

                  <div className="space-y-5 mb-10">
                    <label className="flex items-start gap-5 p-6 rounded-2xl border-2 border-brand-blue bg-brand-blue/5 cursor-pointer shadow-sm transition-all hover:shadow-md">
                      <div className="mt-1 w-6 h-6 rounded-full border-[5px] border-brand-blue bg-white shrink-0"></div>
                      <div className="flex-1">
                        <div className="flex justify-between items-center mb-2">
                          <h4 className="font-extrabold text-slate-900 dark:text-white text-lg">Corporate Current A/C</h4>
                          <span className="text-xs font-black text-emerald-600 bg-emerald-100 px-2.5 py-1 rounded-md uppercase tracking-widest">Active</span>
                        </div>
                        <p className="text-sm font-medium text-slate-500 font-mono mb-3">**** **** 4567</p>
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 inline-block px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">Available Balance: $450,230.50</p>
                      </div>
                    </label>

                    <label className="flex items-start gap-5 p-6 rounded-2xl border-2 border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-slate-300 cursor-pointer transition-all opacity-70 hover:opacity-100">
                      <div className="mt-1 w-6 h-6 rounded-full border-2 border-slate-300 bg-transparent shrink-0"></div>
                      <div className="flex-1">
                        <div className="flex justify-between items-center mb-2">
                          <h4 className="font-extrabold text-slate-900 dark:text-white text-lg">Savings A/C</h4>
                        </div>
                        <p className="text-sm font-medium text-slate-500 font-mono mb-3">**** **** 8901</p>
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 inline-block px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">Available Balance: $12,400.00</p>
                      </div>
                    </label>
                  </div>

                  <button onClick={() => setPaymentStep('OTP')} className="w-full py-5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black text-xl rounded-xl hover:bg-slate-800 dark:hover:bg-slate-100 shadow-xl shadow-slate-900/20 dark:shadow-white/10 transition-all flex justify-center items-center gap-3">
                    <Lock className="w-5 h-5" /> Authorize Payment
                  </button>
                </div>
              )}

              {/* OTP FLOW (Bank Verification) */}
              {paymentStep === 'OTP' && (
                <div className="w-full max-w-md mx-auto flex flex-col items-center justify-center text-center animate-in zoom-in-95 fade-in duration-300">
                  <div className="w-24 h-24 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-8 shadow-inner border border-slate-200 dark:border-slate-700">
                    <Building className="w-12 h-12 text-slate-600 dark:text-slate-400" />
                  </div>
                  <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-3 tracking-tight">Bank Authentication</h3>
                  <p className="text-slate-500 text-lg mb-10 max-w-sm">We've sent a 6-digit OTP to your registered mobile number ending in **45.</p>
                  
                  <input type="text" placeholder="• • • • • •" maxLength={6} className="w-full max-w-[300px] text-center text-4xl tracking-[0.5em] px-4 py-5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 mb-10 bg-slate-50 dark:bg-slate-900 font-mono focus:outline-none focus:border-brand-blue transition-all" />
                  
                  <button onClick={() => {
                    setPaymentStep('PROCESSING');
                    setTimeout(() => {
                      setPaymentStep('SUCCESS');
                      setTimeout(() => {
                        crmStorage.createOrder({
                          tenantId, customerId, customerName: customer?.company || customer?.name || 'Customer',
                          productName: purchasingProduct.name, quantity: 1, finalAmount: purchasingProduct.price
                        });
                        window.location.reload();
                      }, 2500);
                    }, 2500);
                  }} className="w-full max-w-[300px] py-5 bg-emerald-500 text-white font-black text-xl rounded-xl hover:bg-emerald-600 shadow-xl shadow-emerald-500/30 transition-all">
                    Submit & Pay
                  </button>
                  <p className="mt-8 text-sm text-brand-blue font-bold cursor-pointer hover:underline">Resend OTP</p>
                </div>
              )}

              {/* PROCESSING FLOW */}
              {paymentStep === 'PROCESSING' && (
                <div className="h-full flex flex-col items-center justify-center text-center animate-in fade-in duration-300 w-full">
                  <div className="relative mb-12">
                    <div className="absolute inset-0 bg-brand-blue/20 blur-3xl rounded-full"></div>
                    <Loader2 className="relative w-24 h-24 text-brand-blue animate-spin" />
                  </div>
                  <h3 className="font-black text-4xl text-slate-900 dark:text-white mb-4 tracking-tight">Processing Transaction</h3>
                  <p className="text-slate-500 text-xl max-w-md leading-relaxed">We are securely communicating with the bank. Please do not close or refresh this window.</p>
                </div>
              )}

              {/* SUCCESS FLOW */}
              {paymentStep === 'SUCCESS' && (
                <div className="h-full flex flex-col items-center justify-center text-center animate-in zoom-in-50 duration-500 w-full">
                  <div className="relative mb-12">
                    <div className="absolute inset-0 bg-emerald-500/40 blur-[50px] rounded-full animate-pulse"></div>
                    <div className="relative w-32 h-32 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-2xl shadow-emerald-500/50 scale-in">
                      <CheckCircle2 className="w-16 h-16" />
                    </div>
                  </div>
                  <h3 className="font-black text-4xl text-slate-900 dark:text-white mb-4 text-center tracking-tight">Payment Successful!</h3>
                  <p className="text-slate-500 text-center mb-12 max-w-md text-xl leading-relaxed">Your enterprise license has been provisioned and is now fully active.</p>
                  <div className="w-full max-w-md p-8 bg-slate-50 dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-col gap-5 shadow-inner">
                    <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-5">
                      <span className="text-sm font-bold text-slate-400 uppercase tracking-wider">Amount Paid</span>
                      <span className="text-xl font-black text-slate-900 dark:text-white">${(purchasingProduct.price * 1.18 || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-bold text-slate-400 uppercase tracking-wider">Transaction ID</span>
                      <span className="text-lg font-mono font-bold text-brand-blue">TENANTHRX-{Math.floor(1000000000 + Math.random() * 9000000000)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ORDERS & INVOICES TAB */}
      {activeTab === 'orders' && (
        <div className="space-y-12 animate-in fade-in duration-700 pb-20">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
              <div>
                <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 tracking-tight flex items-center gap-3">
                  <CreditCard className="w-10 h-10 text-brand-blue" />
                  Orders & Invoices
                </h2>
                <p className="text-slate-500 text-lg font-medium mt-3">Review your billing history, pending invoices, and processed orders.</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Invoices */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-sm rounded-[2rem] border border-slate-200/60 dark:border-slate-800 p-8 shadow-sm">
                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <FileText className="w-6 h-6 text-brand-gold" />
                  Billing & Invoices
                </h3>
                {invoices.length === 0 ? (
                  <p className="text-slate-500">No invoices available.</p>
                ) : (
                  <div className="space-y-4">
                    {invoices.map(inv => (
                      <div key={inv.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:border-brand-blue/30 transition-all cursor-pointer">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600">
                            <CheckCircle2 className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">{inv.invoiceNumber}</div>
                            <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">{new Date(inv.dueDate).toLocaleDateString()}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-black text-lg text-slate-900 dark:text-white">${(inv.totalAmount || 0).toLocaleString()}</div>
                          <Badge variant={inv.status === 'PAID' ? 'success' : 'warning'} size="sm">{inv.status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Orders */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-sm rounded-[2rem] border border-slate-200/60 dark:border-slate-800 p-8 shadow-sm">
                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <Package className="w-6 h-6 text-brand-blue" />
                  Processed Orders
                </h3>
                {orders.length === 0 ? (
                  <p className="text-slate-500">No orders available.</p>
                ) : (
                  <div className="space-y-4">
                    {orders.map(o => (
                      <div key={o.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:border-brand-blue/30 transition-all cursor-pointer">
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{o.productName}</div>
                          <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">Order #{o.orderNumber}</div>
                        </div>
                        <div className="font-black text-lg text-slate-900 dark:text-white">${(o.finalAmount || 0).toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUPPORT & SUCCESS TAB */}
      {activeTab === 'tickets' && (
        <div className="space-y-12 animate-in fade-in duration-700 pb-20">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
              <div>
                <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 tracking-tight flex items-center gap-3">
                  <LifeBuoy className="w-10 h-10 text-brand-gold" />
                  Support Tickets
                </h2>
                <p className="text-slate-500 text-lg font-medium mt-3">Track your active technical support cases and escalations.</p>
              </div>
              <Button variant="primary" onClick={() => setNewTicketModal(true)} icon={<Plus className="w-4 h-4" />}>
                New Ticket
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {tickets.length === 0 ? (
                <div className="col-span-full p-12 bg-white/50 dark:bg-slate-900/50 rounded-[2rem] border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center text-center">
                  <MessageSquare className="w-12 h-12 text-slate-400 mb-4" />
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">No Open Tickets</h3>
                  <p className="text-slate-500 dark:text-slate-400 max-w-sm">Need help? Open a new support ticket and our team will assist you.</p>
                </div>
              ) : (
                (tickets || []).map(t => (
                  <div key={t.id} className="p-6 bg-white dark:bg-slate-900/80 backdrop-blur-sm rounded-[2rem] border border-slate-200/60 dark:border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-md transition-all">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="font-extrabold text-lg text-slate-900 dark:text-white">{t.issue}</h4>
                        <Badge variant={t.priority === 'URGENT' || t.priority === 'HIGH' ? 'danger' : 'info'} size="sm">{t.priority}</Badge>
                      </div>
                      <p className="text-sm text-slate-500 line-clamp-1">{t.description}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <Badge variant={t.status === 'CLOSED' ? 'success' : 'warning'} size="sm">{t.status}</Badge>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{new Date(t.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      
      
      {/* ACCOUNT PROFILE TAB */}
      {activeTab === 'profile' && (
        <div className="space-y-8 animate-in fade-in duration-700 pb-20">
          <div>
            <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 tracking-tight flex items-center gap-3">
              <Building2 className="w-10 h-10 text-brand-blue" />
              Enterprise Profile
            </h2>
            <p className="text-slate-500 text-lg font-medium mt-3">Manage your organization's identity, billing parameters, and security settings.</p>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 mt-4">
            {/* LEFT COLUMN: Identity & Account Manager */}
            <div className="xl:col-span-1 space-y-8">
              {/* Profile Card */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-xl shadow-slate-200/20 dark:shadow-none overflow-hidden relative">
                <div className="h-32 bg-gradient-to-r from-brand-blue to-purple-600"></div>
                <div className="px-8 pb-8 relative">
                  <div className="w-24 h-24 rounded-2xl bg-white dark:bg-slate-900 flex items-center justify-center text-4xl font-black text-brand-blue border-4 border-white dark:border-slate-900 shadow-lg absolute -top-12">
                    {(customer?.company || customer?.name || 'C')[0]}
                  </div>
                  <div className="pt-16">
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white leading-tight">{customer?.company || customer?.name}</h3>
                    <p className="text-brand-blue font-bold text-xs uppercase tracking-widest mt-1">ID: {customerId}</p>
                    <div className="mt-8 space-y-6">
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Primary Contact</label>
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <User className="w-4 h-4 text-slate-400" /> {customer?.name}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Corporate Email</label>
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <Mail className="w-4 h-4 text-slate-400" /> {customer?.email}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">HQ Location</label>
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-slate-400" /> {customer?.city || 'Global HQ'}
                        </div>
                      </div>
                      <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                        <div className="inline-flex px-3 py-1.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-lg font-black border border-emerald-200 dark:border-emerald-800 items-center gap-2 text-xs uppercase tracking-widest w-full justify-center">
                          <CheckCircle2 className="w-4 h-4" /> Verified Enterprise
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dedicated Account Manager */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm p-6">
                <h4 className="font-black text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-brand-gold" /> Dedicated Success Rep
                </h4>
                <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                  <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden shrink-0 flex items-center justify-center font-bold text-brand-blue">DK</div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white text-sm">David Kim</div>
                    <div className="text-xs text-slate-500 font-medium">VP, Enterprise Sales</div>
                  </div>
                </div>
                <Button onClick={() => setScheduleModalOpen(true)} variant="outline" className="w-full mt-4 text-xs">Schedule Business Review</Button>
              </div>
            </div>

            {/* RIGHT COLUMN: Configuration */}
            <div className="xl:col-span-2 space-y-8">
              
              {/* Billing & Tax Configuration */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm p-8">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <CreditCard className="w-6 h-6 text-brand-blue" />
                    Billing & Tax Configuration
                  </h3>
                  <Button onClick={() => setEditProfileModalOpen(true)} variant="outline" size="sm" icon={<Settings className="w-4 h-4" />}>Edit</Button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Registered Address</label>
                    <div className="font-bold text-slate-900 dark:text-white text-sm leading-relaxed">
                      {customer?.billingAddress || '100 Enterprise Way, Suite 400'}<br/>
                      {customer?.city || 'San Francisco'}, CA 94105<br/>
                      United States
                    </div>
                  </div>
                  
                  <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Tax ID / VAT Registration</label>
                    <div className="font-mono font-black text-slate-900 dark:text-white text-lg tracking-wider">
                      US-8492001-ENT
                    </div>
                    <Badge variant="success" size="sm" className="mt-3">Verified</Badge>
                  </div>
                </div>
              </div>

              {/* Security & Access */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm p-8">
                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6 text-emerald-500" />
                  Security & Access Control
                </h3>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">Two-Factor Authentication (2FA)</div>
                      <div className="text-xs text-slate-500 font-medium">Protect your portal with TOTP authenticator</div>
                    </div>
                    <Badge variant="success" size="sm">Enabled</Badge>
                  </div>
                  
                  {!sessionsRevoked ? (
                    <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">Active Sessions</div>
                        <div className="text-xs text-slate-500 font-medium">Last login: Today at 09:42 AM (IP: 192.168.1.1)</div>
                      </div>
                      <Button onClick={() => setSessionsRevoked(true)} variant="outline" size="sm" className="text-xs text-red-500 hover:text-red-600 hover:border-red-500 hover:bg-red-50 dark:hover:bg-red-900/20">Revoke All</Button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl border border-emerald-200 dark:border-emerald-800">
                      <div>
                        <div className="font-bold text-emerald-700 dark:text-emerald-400">All external sessions revoked</div>
                        <div className="text-xs text-emerald-600 dark:text-emerald-500 font-medium">Only this current session remains active.</div>
                      </div>
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    </div>
                  )}
                </div>
              </div>

              {/* Notifications & Communications */}
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm p-8">
                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <Bell className="w-6 h-6 text-purple-500" />
                  Communication Preferences
                </h3>
                
                <div className="space-y-4">
                  <label onClick={() => setToggles(p => ({...p, sla: !p.sla}))} className="flex items-center justify-between cursor-pointer group p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-sm group-hover:text-brand-blue">SLA Breach Alerts</div>
                      <div className="text-xs text-slate-500">Instant notification if support tickets approach SLA limit</div>
                    </div>
                    <div className={`w-10 h-6 rounded-full relative shadow-inner flex items-center shrink-0 transition-colors ${toggles.sla ? 'bg-brand-blue' : 'bg-slate-200 dark:bg-slate-700'}`}>
                      <div className={`w-4 h-4 bg-white rounded-full absolute shadow-sm transition-all ${toggles.sla ? 'right-1' : 'left-1'}`}></div>
                    </div>
                  </label>
                  
                  <label onClick={() => setToggles(p => ({...p, invoice: !p.invoice}))} className="flex items-center justify-between cursor-pointer group p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-sm group-hover:text-brand-blue">Invoice & Billing Receipts</div>
                      <div className="text-xs text-slate-500">Receive automatic PDF invoices upon payment processing</div>
                    </div>
                    <div className={`w-10 h-6 rounded-full relative shadow-inner flex items-center shrink-0 transition-colors ${toggles.invoice ? 'bg-brand-blue' : 'bg-slate-200 dark:bg-slate-700'}`}>
                      <div className={`w-4 h-4 bg-white rounded-full absolute shadow-sm transition-all ${toggles.invoice ? 'right-1' : 'left-1'}`}></div>
                    </div>
                  </label>
                  
                  <label onClick={() => setToggles(p => ({...p, marketing: !p.marketing}))} className="flex items-center justify-between cursor-pointer group p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-sm group-hover:text-brand-blue">Product Updates & Marketing</div>
                      <div className="text-xs text-slate-500">Occasional emails about new features and enterprise modules</div>
                    </div>
                    <div className={`w-10 h-6 rounded-full relative shadow-inner flex items-center shrink-0 transition-colors ${toggles.marketing ? 'bg-brand-blue' : 'bg-slate-200 dark:bg-slate-700'}`}>
                      <div className={`w-4 h-4 bg-white rounded-full absolute shadow-sm transition-all ${toggles.marketing ? 'right-1' : 'left-1'}`}></div>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVITIES & TASKS TAB */}
      {activeTab === 'activities' && (
        <div className="space-y-8 animate-in fade-in duration-700 pb-20">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
              <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-slate-400 tracking-tight flex items-center gap-3">
                <Clock className="w-10 h-10 text-brand-blue" />
                Activities & Tasks
              </h2>
              <p className="text-slate-500 text-lg font-medium mt-3">Monitor your account audit trail and complete pending action items.</p>
            </div>
            
            <div className="flex items-center gap-4 bg-white dark:bg-slate-900/80 backdrop-blur-sm px-6 py-4 rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm">
               <div className="text-right">
                  <div className="text-2xl font-black text-slate-900 dark:text-white">{(tasksCompleted.msa ? 0 : 1) + (tasksCompleted.tax ? 0 : 1)}</div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Pending Tasks</div>
               </div>
               <div className="w-px h-10 bg-slate-200 dark:bg-slate-700 mx-2"></div>
               <div className="text-right">
                  <div className="text-2xl font-black text-emerald-500">{(tasksCompleted.msa && tasksCompleted.tax) ? '100%' : '85%'}</div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Profile Health</div>
               </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 mt-4">
            
            {/* LEFT COLUMN: Extended Activity Timeline */}
            <div className="xl:col-span-2 space-y-6">
              <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm p-8">
                <div className="flex items-center justify-between mb-8 pb-6 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Activity className="w-6 h-6 text-brand-blue" />
                    Security & Audit Trail
                  </h3>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<Download className="w-4 h-4" />}
                    onClick={() => {
                      const headers = ['Event', 'Timestamp', 'Details'];
                      const rows: (string | number)[][] = [
                        ['Logged into Enterprise Portal', 'Just now', 'San Francisco, CA (192.168.1.1)'],
                        ['Billing Profile Updated', '2 hours ago', 'Added new corporate credit card ending in **4567'],
                        ['Enterprise Negotiation Initiated', 'Yesterday, 14:30 PM', 'Deal ID: #DL-99482 created for Data Cloud Platform'],
                        ['System Security Sync Complete', 'Oct 1, 2026', 'Automated compliance check passed'],
                      ];
                      if (showOlderActivity) {
                        rows.push(
                          ['API Key Rotated', 'Sep 18, 2026', 'Primary webhook signing secret rotated'],
                          ['SSO SAML Certificate Verified', 'Sep 02, 2026', 'Identity provider metadata synced']
                        );
                      }
                      exportToExcel('Customer_Security_Audit_Log.xlsx', headers, rows);
                    }}
                  >
                    Export Log
                  </Button>
                </div>

                <div className="relative border-l-2 border-slate-100 dark:border-slate-800 ml-4 space-y-10 py-2">
                  
                  {/* Event 1 */}
                  <div className="relative pl-10 group">
                    <div className="absolute -left-[17px] top-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 border-4 border-white dark:border-slate-900 flex items-center justify-center text-blue-600 transition-transform group-hover:scale-110">
                      <Lock className="w-3.5 h-3.5" />
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 hover:shadow-md transition-all">
                      <div className="flex justify-between items-start mb-2">
                        <div className="font-bold text-slate-900 dark:text-white text-lg">Logged into Enterprise Portal</div>
                        <Badge variant="info" size="sm">Current Session</Badge>
                      </div>
                      <div className="text-sm font-medium text-slate-500 flex items-center gap-4">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> Just now</span>
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3"/> San Francisco, CA (192.168.1.1)</span>
                      </div>
                    </div>
                  </div>

                  {/* Event 2 */}
                  <div className="relative pl-10 group">
                    <div className="absolute -left-[17px] top-0 w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 border-4 border-white dark:border-slate-900 flex items-center justify-center text-purple-600 transition-transform group-hover:scale-110">
                      <CreditCard className="w-3.5 h-3.5" />
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 hover:shadow-md transition-all">
                      <div className="font-bold text-slate-900 dark:text-white text-lg mb-2">Billing Profile Updated</div>
                      <div className="text-sm font-medium text-slate-500 flex items-center gap-4">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> 2 hours ago</span>
                        <span>Added new corporate credit card ending in **4567</span>
                      </div>
                    </div>
                  </div>

                  {/* Event 3 */}
                  <div className="relative pl-10 group">
                    <div className="absolute -left-[17px] top-0 w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 border-4 border-white dark:border-slate-900 flex items-center justify-center text-emerald-600 transition-transform group-hover:scale-110">
                      <Handshake className="w-3.5 h-3.5" />
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 hover:shadow-md transition-all">
                      <div className="font-bold text-slate-900 dark:text-white text-lg mb-2">Enterprise Negotiation Initiated</div>
                      <div className="text-sm font-medium text-slate-500 flex items-center gap-4">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> Yesterday, 14:30 PM</span>
                        <span>Deal ID: #DL-99482 created for Data Cloud Platform</span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Event 4 */}
                  <div className="relative pl-10 group opacity-70">
                    <div className="absolute -left-[17px] top-0 w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 border-4 border-white dark:border-slate-900 flex items-center justify-center text-slate-500 transition-transform group-hover:scale-110">
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-700 dark:text-slate-300 text-lg mb-1">System Security Sync Complete</div>
                      <div className="text-sm font-medium text-slate-500 flex items-center gap-4">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> Oct 1, 2026</span>
                        <span>Automated compliance check passed</span>
                      </div>
                    </div>
                  </div>

                  {showOlderActivity && (
                    <>
                      <div className="relative pl-10 group opacity-70">
                        <div className="absolute -left-[17px] top-0 w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 border-4 border-white dark:border-slate-900 flex items-center justify-center text-slate-500">
                          <Lock className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-700 dark:text-slate-300 text-base mb-1">API Key Rotated</div>
                          <div className="text-sm font-medium text-slate-500 flex items-center gap-4">
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> Sep 18, 2026</span>
                            <span>Primary webhook signing secret rotated</span>
                          </div>
                        </div>
                      </div>
                      <div className="relative pl-10 group opacity-70">
                        <div className="absolute -left-[17px] top-0 w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 border-4 border-white dark:border-slate-900 flex items-center justify-center text-slate-500">
                          <Shield className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-700 dark:text-slate-300 text-base mb-1">SSO SAML Certificate Verified</div>
                          <div className="text-sm font-medium text-slate-500 flex items-center gap-4">
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> Sep 02, 2026</span>
                            <span>Identity provider metadata synced</span>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                </div>
                
                <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 text-center">
                   <button
                     type="button"
                     onClick={() => setShowOlderActivity((prev) => !prev)}
                     className="text-sm font-bold text-brand-blue hover:underline"
                   >
                     {showOlderActivity ? 'Hide Older Activity' : 'Load Older Activity'}
                   </button>
                </div>
              </div>
            </div>

            
            {/* RIGHT COLUMN: Actionable Tasks */}
            <div className="xl:col-span-1 space-y-6">
               <div className="bg-white dark:bg-slate-900/80 backdrop-blur-md rounded-[2rem] border border-slate-200/60 dark:border-slate-800 shadow-sm p-8 sticky top-8">
                <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
                  <CheckSquare className="w-6 h-6 text-brand-gold" />
                  Action Required
                </h3>
                
                <div className="space-y-4">
                   {/* Task 1 */}
                   <label onClick={() => {
                       if (tasksCompleted.msa || processingTasks.msa) return;
                       setProcessingTasks(p => ({ ...p, msa: true }));
                       customerAccountApi.completeTask(customerId, 'task-msa')
                         .then(() => {
                             setTimeout(() => {
                                 setProcessingTasks(p => ({ ...p, msa: false }));
                                 setTasksCompleted(p => ({ ...p, msa: true }));
                             }, 2500); // keep the UI animation time
                         }).catch(err => {
                             console.error(err);
                             setProcessingTasks(p => ({ ...p, msa: false }));
                         });
                   }} className={`flex items-start gap-4 p-5 rounded-2xl border cursor-pointer transition-all ${tasksCompleted.msa ? 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800/50 opacity-60' : processingTasks.msa ? 'bg-blue-50/50 dark:bg-brand-blue/10 border-brand-blue shadow-[0_0_15px_rgba(13,138,188,0.2)] scale-[1.02]' : 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800/50 hover:bg-amber-100 dark:hover:bg-amber-900/20'}`}>
                      <div className="mt-1 shrink-0">
                         <div className={`w-6 h-6 rounded flex items-center justify-center transition-all duration-500 ${tasksCompleted.msa ? 'bg-emerald-500 text-white' : processingTasks.msa ? 'bg-brand-blue text-white shadow-[0_0_10px_rgba(13,138,188,0.5)]' : 'border-2 border-amber-400 bg-white dark:bg-slate-900'}`}>
                            {tasksCompleted.msa ? <CheckCircle2 className="w-4 h-4 animate-in zoom-in" /> : processingTasks.msa ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                         </div>
                      </div>
                      <div className="w-full">
                         <div className={`font-bold text-base transition-colors duration-300 ${tasksCompleted.msa ? 'text-slate-500 line-through' : processingTasks.msa ? 'text-brand-blue' : 'text-slate-900 dark:text-white'}`}>
                            {processingTasks.msa ? 'Verifying Digital Signature...' : 'Sign MSA Agreement'}
                         </div>
                         <p className={`text-xs font-medium mt-1 transition-colors duration-300 ${tasksCompleted.msa ? 'text-slate-400' : processingTasks.msa ? 'text-brand-blue/70 dark:text-brand-blue/90' : 'text-amber-700 dark:text-amber-500'}`}>
                            {processingTasks.msa ? 'Establishing secure connection to DocuSign API and verifying cryptographic hashes.' : 'Master Services Agreement pending signature for active negotiations.'}
                         </p>
                         {!tasksCompleted.msa && !processingTasks.msa && <Button variant="outline" size="sm" className="mt-3 text-xs w-full">Review Document</Button>}
                         
                         {processingTasks.msa && (
                            <div className="w-full bg-blue-100 dark:bg-brand-blue/20 mt-4 h-1.5 rounded-full overflow-hidden relative">
                                <div className="absolute top-0 left-0 h-full bg-brand-blue transition-all ease-out" style={{ width: '100%', transitionDuration: '2500ms' }}></div>
                            </div>
                         )}
                      </div>
                   </label>

                   {/* Task 2 */}
                   <label onClick={() => {
                       if (tasksCompleted.tax || processingTasks.tax) return;
                       setProcessingTasks(p => ({ ...p, tax: true }));
                       customerAccountApi.completeTask(customerId, 'task-tax')
                         .then(() => {
                             setTimeout(() => {
                                 setProcessingTasks(p => ({ ...p, tax: false }));
                                 setTasksCompleted(p => ({ ...p, tax: true }));
                             }, 3000); // keep the UI animation time
                         }).catch(err => {
                             console.error(err);
                             setProcessingTasks(p => ({ ...p, tax: false }));
                         });
                   }} className={`flex items-start gap-4 p-5 rounded-2xl border cursor-pointer transition-all ${tasksCompleted.tax ? 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800/50 opacity-60' : processingTasks.tax ? 'bg-purple-50/50 dark:bg-purple-900/10 border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.2)] scale-[1.02]' : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-brand-blue'}`}>
                      <div className="mt-1 shrink-0">
                         <div className={`w-6 h-6 rounded flex items-center justify-center transition-all duration-500 ${tasksCompleted.tax ? 'bg-emerald-500 text-white' : processingTasks.tax ? 'bg-purple-500 text-white shadow-[0_0_10px_rgba(168,85,247,0.5)]' : 'border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'}`}>
                            {tasksCompleted.tax ? <CheckCircle2 className="w-4 h-4 animate-in zoom-in" /> : processingTasks.tax ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                         </div>
                      </div>
                      <div className="w-full">
                         <div className={`font-bold text-base transition-colors duration-300 ${tasksCompleted.tax ? 'text-slate-500 line-through' : processingTasks.tax ? 'text-purple-600 dark:text-purple-400' : 'text-slate-900 dark:text-white'}`}>
                            {processingTasks.tax ? 'Validating OCR & Federal DB...' : 'Upload Tax Exemption'}
                         </div>
                         <p className={`text-xs font-medium mt-1 transition-colors duration-300 ${tasksCompleted.tax ? 'text-slate-400' : processingTasks.tax ? 'text-purple-600/70 dark:text-purple-400/80' : 'text-slate-500'}`}>
                            {processingTasks.tax ? 'Scanning document with AI and verifying 501(c)(3) status with Federal Registry.' : 'Optional: Provide 501(c)(3) or state tax exemption certificate.'}
                         </p>
                         
                         {processingTasks.tax && (
                            <div className="w-full bg-purple-100 dark:bg-purple-900/30 mt-4 h-1.5 rounded-full overflow-hidden relative">
                                <div className="absolute top-0 left-0 h-full bg-purple-500 transition-all ease-out" style={{ width: '100%', transitionDuration: '3000ms' }}></div>
                            </div>
                         )}
                      </div>
                   </label>
                   
                   {/* Completed Task */}
                   <div className="flex items-start gap-4 p-5 opacity-60">
                      <div className="mt-1 shrink-0">
                         <div className="w-6 h-6 rounded bg-emerald-500 flex items-center justify-center text-white">
                            <CheckCircle2 className="w-4 h-4" />
                         </div>
                      </div>
                      <div>
                         <div className="font-bold text-slate-500 line-through text-base">Verify Email Address</div>
                         <p className="text-xs font-medium text-slate-400 mt-1">Completed on Oct 1, 2026</p>
                      </div>
                   </div>
                </div>
               </div>
            </div>

          </div>
        </div>
      )}

{/* EDIT PROFILE MODAL */}
      {isEditProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] w-full max-w-lg shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="font-black text-xl text-slate-900 dark:text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-brand-blue" />
                Edit Configuration
              </h3>
              <button onClick={() => setEditProfileModalOpen(false)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition-colors">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Registered Address</label>
                <textarea
                  className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl p-4 font-bold text-slate-900 dark:text-white focus:border-brand-blue focus:outline-none"
                  rows={3}
                  value={billingAddressInput}
                  onChange={(e) => setBillingAddressInput(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Tax ID / VAT Registration</label>
                <input
                  type="text"
                  className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl p-4 font-mono font-bold text-slate-900 dark:text-white focus:border-brand-blue focus:outline-none"
                  value={taxIdInput}
                  onChange={(e) => setTaxIdInput(e.target.value)}
                />
              </div>
            </div>
            <div className="p-6 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-100 dark:border-slate-800 flex gap-4 justify-end">
              <Button variant="outline" onClick={() => setEditProfileModalOpen(false)}>Cancel</Button>
              <Button
                variant="primary"
                disabled={savingProfile}
                onClick={async () => {
                  setSavingProfile(true);
                  try {
                    await customerAccountApi.updateAccount(customerId, {
                      billingAddress: billingAddressInput,
                      gstTaxId: taxIdInput,
                    } as any).catch(() => {});
                    if (customer) {
                      customer.billingAddress = billingAddressInput;
                      customer.gstTaxId = taxIdInput;
                    }
                    refreshData();
                    setEditProfileModalOpen(false);
                  } finally {
                    setSavingProfile(false);
                  }
                }}
              >
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* SCHEDULE BUSINESS REVIEW MODAL */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="font-black text-xl text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-brand-gold" />
                Schedule Review
              </h3>
              <button onClick={() => setScheduleModalOpen(false)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition-colors">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="p-6 space-y-6 text-center">
              <div className="w-20 h-20 bg-brand-gold/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Briefcase className="w-10 h-10 text-brand-gold" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">Meet with David Kim</h4>
                <p className="text-slate-500 text-sm mt-2">Pick a time to review your account performance, upgrade options, and SLA metrics.</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <button className="p-4 rounded-xl border-2 border-brand-blue bg-brand-blue/5 font-bold text-brand-blue hover:bg-brand-blue/10 transition-colors">
                  Next Tuesday<br/><span className="text-sm font-medium">10:00 AM PST</span>
                </button>
                <button className="p-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300 hover:border-slate-300 transition-colors">
                  Next Thursday<br/><span className="text-sm font-medium">1:30 PM PST</span>
                </button>
              </div>
            </div>
            <div className="p-6 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-100 dark:border-slate-800 flex gap-4">
              <Button className="w-full" variant="primary" onClick={() => setScheduleModalOpen(false)}>Confirm Appointment</Button>
            </div>
          </div>
        </div>
      )}
    
      {/* NEW SUPPORT TICKET MODAL */}
      {newTicketModal && (
        <div className="fixed inset-0 z-[250] bg-slate-900/60 backdrop-blur-md flex items-start justify-center p-4 md:p-8 overflow-y-auto animate-in fade-in duration-200">
          <form
            onSubmit={handleCreateTicket}
            className="my-auto bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/70">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <LifeBuoy className="w-5 h-5 text-brand-blue" />
                Submit Support Ticket
              </h3>
              <button
                type="button"
                onClick={() => setNewTicketModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Subject / Issue *</label>
                <input
                  type="text"
                  required
                  value={ticketIssue}
                  onChange={(e) => setTicketIssue(e.target.value)}
                  placeholder="Brief summary of the issue"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-brand-blue"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Category</label>
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value as any)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-brand-blue"
                  >
                    <option value="TECHNICAL">Technical</option>
                    <option value="BILLING">Billing</option>
                    <option value="ONBOARDING">Onboarding</option>
                    <option value="PRODUCT_INQUIRY">Product Inquiry</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Priority</label>
                  <select
                    value={ticketPriority}
                    onChange={(e) => setTicketPriority(e.target.value as any)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-brand-blue"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Description *</label>
                <textarea
                  required
                  rows={4}
                  value={ticketDesc}
                  onChange={(e) => setTicketDesc(e.target.value)}
                  placeholder="Describe steps to reproduce, impact, or questions..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-brand-blue resize-none"
                />
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setNewTicketModal(false)}>Cancel</Button>
              <Button type="submit" variant="primary">Submit Ticket</Button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
