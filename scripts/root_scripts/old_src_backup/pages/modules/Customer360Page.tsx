import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { useCrmSync } from '../../hooks/useCrmSync';
import { KPICard } from '../../components/cards/KPICard';
import { PremiumKPICard } from '../../components/cards/PremiumKPICard';
import { AIInsightCard } from '../../components/cards/AIInsightCard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  Building2,
  Users,
  DollarSign,
  HeartPulse,
  PhoneCall,
  Mail,
  Calendar,
  MessageSquare,
  LifeBuoy,
  FileText,
  CreditCard,
  Briefcase,
  ArrowLeft,
  Sparkles,
  Shield,
  Clock
} from 'lucide-react';

export const Customer360Page: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { tenantId, isPlatformAdmin } = useAuth();
  const customerId = id || 'cust-101';

  const [data, setData] = useState(() => crmStorage.getCustomer360(customerId, tenantId, isPlatformAdmin));
  const [activeTab, setActiveTab] = useState<'timeline' | 'deals' | 'billing' | 'support' | 'docs'>('timeline');

  const refreshData = () => {
    setData(crmStorage.getCustomer360(customerId, tenantId, isPlatformAdmin));
  };

  useCrmSync(refreshData);

  useEffect(() => {
    refreshData();
  }, [customerId, tenantId, isPlatformAdmin]);

  if (!data || !data.customer) {
    return (
      <div className="py-16 text-center space-y-3">
        <h2 className="text-lg font-bold">Customer record not found.</h2>
        <Link to="/app/customers" className="text-brand-blue font-semibold underline">
          Return to Customer Directory
        </Link>
      </div>
    );
  }

  const { customer, opportunities, deals, quotes, orders, invoices, tickets, interactions, documents } = data;

  return (
    <div className="space-y-6 text-left">
      {/* Back button & Title */}
      <div className="flex items-center gap-3">
        <Link
          to="/app/customers"
          className="p-2 rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark hover:bg-slate-100 text-slate-600 dark:text-slate-300"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
              {customer.company} — Customer 360° Intelligence
            </h1>
            <Badge variant="gold" size="sm">Enterprise 360° View</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Account ID: {customer.id} &bull; Primary Contact: {customer.name} &bull; Rep: {customer.assignedSalesName || 'Liam Cooper'}
          </p>
        </div>
      </div>

      {/* KPI Highlights */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Customer Health Score"
          value={`${customer.healthScore} / 100`}
          change="Strong Retention"
          changeType="positive"
          icon={<HeartPulse className="w-5 h-5 text-emerald-500" />}
          subtitle="Interaction velocity trending positive"
        />

        <KPICard
          title="Active Commercial Deals"
          value={deals.length}
          change={`$${(deals.reduce((s, d) => s + d.value, 0) / 1000).toFixed(1)}k Pipeline`}
          changeType="positive"
          icon={<Briefcase className="w-5 h-5 text-brand-blue" />}
          subtitle="Deals in active progression"
        />

        <KPICard
          title="Support Case Health"
          value={`${tickets.filter(t => t.status === 'RESOLVED').length} Resolved`}
          change="0 Urgent"
          changeType="positive"
          icon={<LifeBuoy className="w-5 h-5 text-purple-500" />}
          subtitle="Avg resolution time: 4.2h"
        />

        <PremiumKPICard
          title="Lifetime Account Revenue"
          value={`$${customer.lifetimeRevenue.toLocaleString()}`}
          subtitle={`Renewal Date: ${customer.renewalDate || '2027-04-15'}`}
          icon={<DollarSign className="w-5 h-5 text-brand-gold" />}
          badgeText="Verified Account"
        />
      </div>

      {/* AI Insight Card: Next Best Action */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <AIInsightCard
            title="Next Best Action: Finalize Formal Quotation Review"
            confidenceScore={94}
            recommendation="Rachel Green indicated procurement approval in yesterday's email. Proposal QT-2026-0089 has been viewed 3 times. Schedule signing call to complete purchase before month-end."
            supportingData="Email #int-01 | Intent: Purchase Intent / Formal Quote Request"
            actionLabel="Schedule Signature Call"
            onAction={() => {}}
          />
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 space-y-3 text-xs">
          <h4 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] pb-2 border-b border-slate-100 dark:border-border-dark">
            Enterprise Profile Details
          </h4>
          <div className="space-y-2">
            <div>
              <span className="text-slate-400 block text-[11px]">GST / Tax ID:</span>
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{customer.gstTaxId}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Corporate Address:</span>
              <span className="text-slate-800 dark:text-slate-200">{customer.billingAddress}, {customer.city}, {customer.state}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Phone / Mobile:</span>
              <span className="text-slate-800 dark:text-slate-200">{customer.phone}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Omnichannel Timeline & Detail Tabs */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-border-dark pb-3 mb-6 overflow-x-auto text-xs font-bold">
          <button
            onClick={() => setActiveTab('timeline')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              activeTab === 'timeline'
                ? 'bg-brand-blue text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Omnichannel Timeline ({interactions.length})
          </button>
          <button
            onClick={() => setActiveTab('deals')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              activeTab === 'deals'
                ? 'bg-brand-blue text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Opportunities & Deals ({deals.length})
          </button>
          <button
            onClick={() => setActiveTab('billing')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              activeTab === 'billing'
                ? 'bg-brand-blue text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Orders & Invoices ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab('support')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              activeTab === 'support'
                ? 'bg-brand-blue text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Support History ({tickets.length})
          </button>
          <button
            onClick={() => setActiveTab('docs')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              activeTab === 'docs'
                ? 'bg-brand-blue text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Documents ({documents.length})
          </button>
        </div>

        {/* Tab 1: Omnichannel Timeline */}
        {activeTab === 'timeline' && (
          <div className="space-y-4">
            {interactions.map(int => (
              <div
                key={int.id}
                className="p-4 rounded-xl border border-slate-100 dark:border-border-dark/80 bg-slate-50 dark:bg-surface-dark-subtle flex items-start gap-3.5 text-xs"
              >
                <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue dark:text-cyan-400 shrink-0 mt-0.5">
                  {int.channel === 'WhatsApp' ? (
                    <MessageSquare className="w-4 h-4 text-emerald-500" />
                  ) : int.channel === 'Phone Call' ? (
                    <PhoneCall className="w-4 h-4 text-brand-blue" />
                  ) : (
                    <Mail className="w-4 h-4 text-purple-500" />
                  )}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {int.channel} &bull; {int.direction}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(int.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {int.summary}
                  </p>
                  <div className="flex items-center gap-2 pt-1 text-[11px]">
                    <Badge variant={int.sentiment === 'POSITIVE' ? 'success' : int.sentiment === 'NEGATIVE' ? 'danger' : 'neutral'} size="sm">
                      {int.sentiment} Sentiment
                    </Badge>
                    <span className="text-slate-500 font-mono">Intent: {int.intent}</span>
                    <span className="text-slate-400 ml-auto">Logged by: {int.loggedByName}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 2: Deals */}
        {activeTab === 'deals' && (
          <div className="space-y-3 text-xs">
            {deals.map(deal => (
              <div key={deal.id} className="p-4 rounded-xl border border-slate-200 dark:border-border-dark flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white">{deal.name}</div>
                  <div className="text-slate-500">Value: <strong className="text-slate-800 dark:text-slate-200">${deal.value.toLocaleString()}</strong> &bull; Stage: {deal.stage}</div>
                </div>
                <Badge variant={deal.stage === 'WON' ? 'success' : 'info'} size="sm">{deal.stage}</Badge>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Billing */}
        {activeTab === 'billing' && (
          <div className="space-y-3 text-xs">
            {invoices.map(inv => (
              <div key={inv.id} className="p-4 rounded-xl border border-slate-200 dark:border-border-dark flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">Invoice #{inv.invoiceNumber}</div>
                  <div className="text-slate-500">Due: {inv.dueDate} &bull; Paid: ${inv.paidAmount.toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-brand-blue dark:text-cyan-400">${inv.totalAmount.toLocaleString()}</div>
                  <Badge variant="success" size="sm">{inv.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 4: Support */}
        {activeTab === 'support' && (
          <div className="space-y-3 text-xs">
            {tickets.map(tkt => (
              <div key={tkt.id} className="p-4 rounded-xl border border-slate-200 dark:border-border-dark space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white">{tkt.ticketNumber} — {tkt.issue}</span>
                  <Badge variant={tkt.status === 'RESOLVED' ? 'success' : 'warning'} size="sm">{tkt.status}</Badge>
                </div>
                <p className="text-slate-600 dark:text-slate-300">{tkt.description}</p>
                {tkt.aiSuggestedSolution && (
                  <div className="p-2.5 rounded-lg bg-cyan-950/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/20 text-[11px]">
                    <span className="font-bold">RAG Solution:</span> {tkt.aiSuggestedSolution}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Tab 5: Documents */}
        {activeTab === 'docs' && (
          <div className="space-y-3 text-xs">
            {documents.map(doc => (
              <div key={doc.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-border-dark flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-brand-blue" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">{doc.title}</span>
                    <span className="text-[11px] text-slate-400 ml-2">({doc.fileSize} &bull; {doc.category})</span>
                  </div>
                </div>
                <button className="text-xs font-semibold text-brand-blue dark:text-cyan-400 hover:underline">
                  Download
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
