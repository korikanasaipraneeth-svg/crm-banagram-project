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
import { ActivityTimeline } from '../../components/crm/ActivityTimeline';
import { RecordChatter } from '../../components/chatter/RecordChatter';
import { ActivityPanel } from '../../components/activities/ActivityPanel';
import { DealDetailsDrawer } from '../../components/crm/DealDetailsDrawer';
import { CallLoggerModal } from '../../components/crm/CallLoggerModal';
import { DocumentUploadModal } from '../../components/documents/DocumentUploadModal';
import {
  DocumentPreviewModal,
  downloadDocumentFile,
} from '../../components/documents/DocumentActionsModal';
import { EmptyState } from '../../components/common/EmptyState';
import { CRMDocument } from '../../types/crm';
import { TeamDeal } from '../../services/teamApi';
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
  Clock,
  Download,
  Eye,
  Plus,
} from 'lucide-react';

export const Customer360Page: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { tenantId, isPlatformAdmin } = useAuth();
  const customerId = id || 'cust-101';

  const [data, setData] = useState(() => crmStorage.getCustomer360(customerId, tenantId, isPlatformAdmin));
  const [activeTab, setActiveTab] = useState<'timeline' | 'deals' | 'billing' | 'support' | 'docs'>('timeline');

  // Modals & Drawers state
  const [selectedDeal, setSelectedDeal] = useState<TeamDeal | null>(null);
  const [isCallModalOpen, setIsCallModalOpen] = useState(false);
  const [isUploadDocOpen, setIsUploadDocOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<CRMDocument | null>(null);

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

  // Map interactions to ActivityItem format for ActivityTimeline
  const activityList = interactions.map((int) => ({
    id: int.id,
    activityType: int.channel === 'Phone Call' ? 'CALL' : int.channel === 'Meeting' ? 'MEETING' : int.channel === 'Email' ? 'EMAIL' : 'NOTE',
    title: `${int.channel} • ${int.direction}`,
    action: int.direction,
    actor: int.loggedByName || customer.assignedSalesName || 'Account Manager',
    timestamp: int.timestamp,
    metadata: {
      sentiment: int.sentiment as any,
      notes: `${int.summary}\nIntent: ${int.intent}`,
      outcome: 'CONNECTED',
    },
  }));

  const handleOpenDealDrawer = (deal: any) => {
    setSelectedDeal({
      id: deal.id,
      organizationId: tenantId || 'tenant-acme',
      teamName: 'Commercial Sales Squad',
      title: deal.name,
      customer: customer.company,
      value: deal.value,
      stage: deal.stage === 'WON' ? 'Closed Won' : deal.stage === 'PROPOSAL' ? 'Proposal' : 'Negotiation',
      probability: deal.probability || 80,
      assignedRep: deal.assignedSalesName || customer.assignedSalesName || 'Sales Executive',
      assignedRepId: customer.assignedSalesId || 'u-7',
      health: 'HEALTHY',
      riskScore: 12,
      daysInStage: 5,
      expectedClose: deal.expectedCloseDate || '2026-10-31',
    });
  };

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
            Account ID: {customer.id} &bull; Primary Contact: {customer.name} &bull; Rep: {customer.assignedSalesName || 'Unassigned'}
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
          change={`$${(deals.reduce((s, d) => s + Number(d.value || 0), 0) / 1000).toFixed(1)}k Pipeline`}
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
            recommendation="Procurement approval confirmed. Proposal QT-2026-0089 has been viewed 3 times. Schedule signing call to complete purchase before month-end."
            supportingData="Intent: Purchase Intent / Formal Quote Request"
            actionLabel="Schedule Signature Call"
            onAction={() => setIsCallModalOpen(true)}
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
            <div>
              <span className="text-slate-400 block text-[11px]">Primary Contact:</span>
              <span className="text-slate-800 dark:text-slate-200 font-semibold">{customer.name} ({customer.email})</span>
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
            Opportunities &amp; Deals ({deals.length})
          </button>
          <button
            onClick={() => setActiveTab('billing')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              activeTab === 'billing'
                ? 'bg-brand-blue text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Orders &amp; Invoices ({orders.length})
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
            Documents &amp; Contracts ({documents.length})
          </button>
        </div>

        {/* Tab 1: Omnichannel Timeline, Record Chatter & Activities */}
        {activeTab === 'timeline' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 space-y-4">
              <RecordChatter entityType="customer" entityId={customer.id} title="Customer Chatter" />
              <ActivityTimeline
                activities={activityList}
                entityType="CUSTOMER"
                entityId={customer.id}
                entityName={customer.company}
                contactPerson={customer.name}
                contactPhone={customer.phone}
                onActivityAdded={refreshData}
              />
            </div>
            <div className="lg:col-span-5">
              <ActivityPanel entityType="customer" entityId={customer.id} title="Customer Activities" />
            </div>
          </div>
        )}

        {/* Tab 2: Deals */}
        {activeTab === 'deals' && (
          <div className="space-y-3 text-xs">
            {deals.length === 0 ? (
              <EmptyState
                icon={<Briefcase className="w-6 h-6" />}
                title="No active deals"
                description="This customer does not have any active deals in the pipeline."
                compact
              />
            ) : (
              (deals || []).map((deal) => (
                <div
                  key={deal.id}
                  onClick={() => handleOpenDealDrawer(deal)}
                  className="p-4 rounded-xl border border-slate-200 dark:border-border-dark flex items-center justify-between hover:border-brand-blue/60 cursor-pointer transition-colors"
                >
                  <div>
                    <div className="font-bold text-sm text-slate-900 dark:text-white hover:text-brand-blue">
                      {deal.name}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      Value:{' '}
                      <strong className="text-slate-800 dark:text-slate-200">
                        ${Number(deal.value || 0).toLocaleString()}
                      </strong>{' '}
                      &bull; Stage: {deal.stage}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={deal.stage === 'WON' ? 'success' : 'info'} size="sm">
                      {deal.stage}
                    </Badge>
                    <span className="text-[11px] text-brand-blue font-semibold">Inspect &rarr;</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 3: Billing */}
        {activeTab === 'billing' && (
          <div className="space-y-3 text-xs">
            {invoices.length === 0 ? (
              <EmptyState
                icon={<CreditCard className="w-6 h-6" />}
                title="No invoices found"
                description="No invoices or payment orders have been generated for this account."
                compact
              />
            ) : (
              invoices.map((inv) => (
                <div
                  key={inv.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-border-dark flex items-center justify-between"
                >
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      Invoice #{inv.invoiceNumber}
                    </div>
                    <div className="text-slate-500">
                      Due: {inv.dueDate} &bull; Paid: ${inv.paidAmount.toLocaleString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-brand-blue dark:text-cyan-400">
                      ${inv.totalAmount.toLocaleString()}
                    </div>
                    <Badge variant="success" size="sm">
                      {inv.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 4: Support */}
        {activeTab === 'support' && (
          <div className="space-y-3 text-xs">
            {tickets.length === 0 ? (
              <EmptyState
                icon={<LifeBuoy className="w-6 h-6" />}
                title="No support tickets"
                description="There are no historical or open tickets associated with this customer."
                compact
              />
            ) : (
              (tickets || []).map((tkt) => (
                <div
                  key={tkt.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-border-dark space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {tkt.ticketNumber} — {tkt.issue}
                    </span>
                    <Badge variant={tkt.status === 'RESOLVED' ? 'success' : 'warning'} size="sm">
                      {tkt.status}
                    </Badge>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{tkt.description}</p>
                  {tkt.aiSuggestedSolution && (
                    <div className="p-2.5 rounded-lg bg-cyan-950/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/20 text-[11px]">
                      <span className="font-bold">RAG Solution:</span> {tkt.aiSuggestedSolution}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 5: Documents */}
        {activeTab === 'docs' && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700 dark:text-slate-300">
                Customer Repository Contracts &amp; Files
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsUploadDocOpen(true)}
                icon={<Plus className="w-3.5 h-3.5" />}
              >
                Upload Document
              </Button>
            </div>

            {documents.length === 0 ? (
              <EmptyState
                icon={<FileText className="w-6 h-6" />}
                title="No documents uploaded"
                description="Upload agreements, proposals, and invoices for this customer."
                actionLabel="Upload First Document"
                onAction={() => setIsUploadDocOpen(true)}
                compact
              />
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-border-dark flex items-center justify-between hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-brand-blue" />
                      <div>
                        <span
                          onClick={() => setPreviewDoc(doc)}
                          className="font-bold text-slate-900 dark:text-white hover:underline cursor-pointer"
                        >
                          {doc.title}
                        </span>
                        <span className="text-[11px] text-slate-400 ml-2">
                          ({doc.fileSize} &bull; {doc.category})
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        title="Preview Document"
                        onClick={() => setPreviewDoc(doc)}
                        className="p-1 rounded-lg border border-slate-200 dark:border-border-dark hover:bg-slate-100 text-slate-600 dark:text-slate-300"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        title="Download Document"
                        onClick={() => downloadDocumentFile(doc)}
                        className="p-1 rounded-lg border border-slate-200 dark:border-border-dark hover:bg-slate-100 text-slate-600 dark:text-slate-300"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Deal Details Inspection Drawer */}
      <DealDetailsDrawer
        isOpen={Boolean(selectedDeal)}
        onClose={() => setSelectedDeal(null)}
        deal={selectedDeal}
      />

      {/* Call Logger for Signature Call Action */}
      <CallLoggerModal
        isOpen={isCallModalOpen}
        onClose={() => setIsCallModalOpen(false)}
        entityType="CUSTOMER"
        entityId={customer.id}
        entityName={customer.company}
        contactPerson={customer.name}
        contactPhone={customer.phone}
        onCallLogged={refreshData}
      />

      {/* Document Upload Modal */}
      <DocumentUploadModal
        isOpen={isUploadDocOpen}
        onClose={() => setIsUploadDocOpen(false)}
        onUploadSuccess={refreshData}
        defaultCustomerId={customer.id}
        defaultCustomerName={customer.company}
      />

      {/* Document Preview Modal */}
      <DocumentPreviewModal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        document={previewDoc}
        onDownload={downloadDocumentFile}
        onRename={() => {}}
        onDelete={(doc) => {
          crmStorage.deleteDocument(doc.id, tenantId);
          refreshData();
          setPreviewDoc(null);
        }}
      />
    </div>
  );
};
