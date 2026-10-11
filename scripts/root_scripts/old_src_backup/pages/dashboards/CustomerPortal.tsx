import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { customerAccountApi } from '../../services/customerAccountApi';
import { Customer, Quotation, Proposal, Order, Invoice, SupportTicket, Product } from '../../types/crm';
import { KPICard } from '../../components/cards/KPICard';
import { PremiumKPICard } from '../../components/cards/PremiumKPICard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { ThreeDPieChart } from '../../components/analytics/ThreeDPieChart';
import {
  Building2,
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
  RefreshCw
} from 'lucide-react';

export const CustomerPortal: React.FC = () => {
  const { currentUser, tenantId, isPlatformAdmin } = useAuth();
  const customerId = currentUser?.customerId || 'cust-101';
  const [liveSynced, setLiveSynced] = useState(false);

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
  const [invoices, setInvoices] = useState<Invoice[]>(() =>
    crmStorage.getInvoices(tenantId, isPlatformAdmin).filter(i => i.customerId === customerId)
  );
  const [tickets, setTickets] = useState<SupportTicket[]>(() =>
    crmStorage.getSupportTickets(tenantId, isPlatformAdmin).filter(t => t.customerId === customerId)
  );
  const products = crmStorage.getProducts(tenantId, isPlatformAdmin);

  const refreshData = () => {
    setQuotations(crmStorage.getQuotations(tenantId, isPlatformAdmin).filter(q => q.customerId === customerId));
    setProposals(crmStorage.getProposals(tenantId, isPlatformAdmin).filter(p => p.customerId === customerId));
    setOrders(crmStorage.getOrders(tenantId, isPlatformAdmin).filter(o => o.customerId === customerId));
    setInvoices(crmStorage.getInvoices(tenantId, isPlatformAdmin).filter(i => i.customerId === customerId));
    setTickets(crmStorage.getSupportTickets(tenantId, isPlatformAdmin).filter(t => t.customerId === customerId));
  };

  useEffect(() => {
    refreshData();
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

  // Quotation acceptance/rejection
  const handleQuoteDecision = (quoteId: string, status: 'ACCEPTED' | 'REJECTED') => {
    crmStorage.updateQuotationStatus(quoteId, status);
    refreshData();
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketIssue.trim() || !ticketDesc.trim()) return;

    crmStorage.createSupportTicket({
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

    refreshData();
    setNewTicketModal(false);
    setTicketIssue('');
    setTicketDesc('');
  };

  const totalSpent = orders.reduce((sum, o) => sum + o.finalAmount, 0);

  return (
    <div className="space-y-6 text-left pb-16">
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
                      {quote.items.map((item, idx) => (
                        <div key={idx} className="py-2 flex items-center justify-between">
                          <div>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{item.productName}</span>
                            <span className="text-slate-500 ml-2">Qty: {item.quantity} &bull; Disc: {item.discount}% &bull; Tax: {item.tax}%</span>
                          </div>
                          <span className="font-bold font-heading text-slate-900 dark:text-white">
                            ${item.total.toLocaleString()}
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
              {tickets.map(tkt => (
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

      {/* New Support Ticket Modal */}
      {newTicketModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
              Create Enterprise Support Request
            </h3>
            <form onSubmit={handleCreateTicket} className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Issue Summary *</label>
                <input
                  type="text"
                  required
                  value={ticketIssue}
                  onChange={e => setTicketIssue(e.target.value)}
                  placeholder="e.g. Webhook retry configuration query"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Category</label>
                <select
                  value={ticketCategory}
                  onChange={e => setTicketCategory(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                >
                  <option value="TECHNICAL">TECHNICAL</option>
                  <option value="BILLING">BILLING</option>
                  <option value="ONBOARDING">ONBOARDING</option>
                  <option value="PRODUCT_INQUIRY">PRODUCT_INQUIRY</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Detailed Description *</label>
                <textarea
                  required
                  rows={3}
                  value={ticketDesc}
                  onChange={e => setTicketDesc(e.target.value)}
                  placeholder="Describe the issue with timestamps or error payloads..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button variant="ghost" size="sm" type="button" onClick={() => setNewTicketModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Submit Ticket
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
