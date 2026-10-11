import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { executiveApi } from '../../services/executiveApi';
import { Lead } from '../../types/crm';
import { KPICard } from '../../components/cards/KPICard';
import { PremiumKPICard } from '../../components/cards/PremiumKPICard';
import { AIInsightCard } from '../../components/cards/AIInsightCard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { ForwardLeadModal } from '../../components/crm/ForwardLeadModal';
import { LeadScoreModal } from '../../components/ai/LeadScoreModal';
import { useDashboardAnalytics } from '../../services/analyticsService';
import { LiveTrajectoryChart } from '../../components/analytics/LiveTrajectoryChart';
import { ThreeDPieChart } from '../../components/analytics/ThreeDPieChart';
import { LeadFunnelChart } from '../../components/analytics/LeadFunnelChart';
import {
  Target,
  Sparkles,
  Send,
  Plus,
  PhoneCall,
  Mail,
  Calendar,
  CheckCircle2,
  TrendingUp,
  UserCheck,
  Eye,
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const BDEDashboard: React.FC = () => {
  const { tenantId, isPlatformAdmin, currentUser } = useAuth();
  const [leads, setLeads] = useState<Lead[]>(() => crmStorage.getLeads(tenantId, isPlatformAdmin));
  const [selectedLeadForForward, setSelectedLeadForForward] = useState<Lead | null>(null);
  const [selectedLeadForScore, setSelectedLeadForScore] = useState<Lead | null>(null);
  const [liveSynced, setLiveSynced] = useState(false);

  // Live Analytics Layer (Single Source of Truth)
  const { data: analyticsData, isLoading: isAnalyticsLoading } = useDashboardAnalytics({ period: '30D' });

  const refreshLeads = async () => {
    try {
      const apiLeads = await executiveApi.getLeads();
      if (apiLeads && apiLeads.length > 0) {
        setLeads(apiLeads as any);
        return;
      }
    } catch (_) {}
    setLeads(crmStorage.getLeads(tenantId, isPlatformAdmin));
  };

  useEffect(() => {
    refreshLeads();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      if (['lead:created', 'lead:updated', 'lead:converted', 'lead:forwarded'].includes(event)) {
        refreshLeads();
      }
    });
    return () => unsubscribe();
  }, [tenantId, isPlatformAdmin]);

  const handleExportExcel = () => {
    const headers = ['Lead / Contact', 'Company', 'Title', 'Source', 'AI Score', 'Status'];
    const rows = leads.map(l => [
      `${l.firstName} ${l.lastName}`,
      l.company || 'N/A',
      l.title || 'N/A',
      l.source || 'Business Development',
      l.aiScore || 85,
      l.status
    ]);
    exportToExcel('BDE_Prospecting_Pipeline.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Lead Name', 'Company', 'AI Score', 'Status'];
    const rows = leads.map(l => [
      `${l.firstName} ${l.lastName}`,
      l.company || 'N/A',
      `${l.aiScore || 85} / 100`,
      l.status
    ]);
    exportToPdf(
      'BDE Prospecting Desk — Active Pipeline Report',
      `Assigned Squad: ${currentUser?.teamName || 'Assigned Squad'} | Business Development Representative: ${currentUser?.name || 'Authenticated User'}`,
      headers,
      rows,
      'BDE_Prospecting_Summary.pdf'
    );
  };

  const newLeads = leads.filter(l => l.status === 'NEW');
  const scoredLeads = leads.filter(l => l.status === 'SCORED');
  const shortlistedLeads = leads.filter(l => l.status === 'SHORTLISTED');
  const qualifiedLeads = leads.filter(l => l.status === 'QUALIFIED');

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0F2342] to-brand-blue text-white shadow-lg">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">BDE Prospecting Desk</Badge>
            <span className="text-xs text-slate-300">&bull; {currentUser?.teamName || 'Assigned Squad'}</span>
            {liveSynced && (
              <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE SYNC
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Welcome back, {currentUser?.name || 'Representative'}
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Identify prospects, validate data hygiene, score leads with explainable AI, and forward qualified accounts to Sales Managers.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Link to="/app/leads">
            <Button variant="premium" size="sm" icon={<Plus className="w-4 h-4" />}>
              Add New Lead
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Row (Minimalism + Soft Claymorphism) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="New Inbound Prospects"
          value={newLeads.length}
          change="+4 Today"
          changeType="positive"
          icon={<Target className="w-5 h-5 text-brand-blue" />}
          subtitle="Ready for validation & outreach"
        />

        <KPICard
          title="AI Scored Leads"
          value={scoredLeads.length + shortlistedLeads.length}
          change="84 Avg Score"
          changeType="positive"
          icon={<Sparkles className="w-5 h-5 text-purple-500" />}
          subtitle="Engagement velocity analyzed"
        />

        <KPICard
          title="Qualified For Forwarding"
          value={qualifiedLeads.length}
          change="Ready for handoff"
          changeType="neutral"
          icon={<UserCheck className="w-5 h-5 text-brand-gold" />}
          subtitle="Budget & decision-maker verified"
        />

        <PremiumKPICard
          title="BDE Target Achievement"
          value="92.4%"
          subtitle="22/25 Calls &bull; 4 Leads Qualified"
          icon={<TrendingUp className="w-5 h-5 text-brand-gold" />}
          badgeText="Performance Index"
        />
      </div>

      {/* Live Inbound & Prospecting Trajectory */}
      <LiveTrajectoryChart
        data={analyticsData?.salesGrowth || []}
        period="30D"
        title="Prospecting & Lead Velocity Trajectory"
        subtitle="Tracking multi-period inbound leads, conversion pace, and pipeline contribution"
        isLoading={isAnalyticsLoading}
      />

      {/* Lead Qualification Funnel & Source Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LeadFunnelChart
          funnel={analyticsData?.leadFunnel || []}
          title="Lead Qualification Funnel"
          subtitle="Conversion progression from inbound inquiry to sales-qualified stage"
        />
        <ThreeDPieChart
          data={(analyticsData?.leadConversionSources || []).map((src) => ({
            label: src.source,
            value: src.convertedLeads,
            sublabel: `${src.totalLeads} total`,
          }))}
          title="3D Lead Sources Breakdown"
          subtitle="Prospect acquisition by marketing & outbound channels"
          centerLabel="Total Leads"
        />
      </div>

      {/* Main Grid: Pipeline Leads & AI Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Active BDE Leads Table */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-border-dark">
            <div>
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Active Prospect Pipeline & Forwarding Queue
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Execute outreach, inspect explainable AI scores, and initiate role-based CRM handoffs
              </p>
            </div>
            <Link to="/app/leads" className="text-xs font-semibold text-brand-blue dark:text-cyan-400 hover:underline">
              View All ({leads.length})
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-border-dark text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="pb-3">Lead / Company</th>
                  <th className="pb-3">Source</th>
                  <th className="pb-3">AI Score</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
                {leads.slice(0, 5).map(lead => (
                  <tr key={lead.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors">
                    <td className="py-3.5 pr-2">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {lead.firstName} {lead.lastName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {lead.title} &bull; <strong className="text-slate-700 dark:text-slate-300">{lead.company}</strong>
                      </div>
                    </td>

                    <td className="py-3.5">
                      <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        {lead.source}
                      </span>
                    </td>

                    <td className="py-3.5">
                      <button
                        onClick={() => setSelectedLeadForScore(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20 font-bold font-mono transition-all"
                        title="Click to view explainable multi-factor scoring rationale"
                      >
                        <Sparkles className="w-3 h-3 text-cyan-500" />
                        <span>{lead.aiScore} / 100</span>
                      </button>
                    </td>

                    <td className="py-3.5">
                      <Badge
                        variant={
                          lead.status === 'QUALIFIED'
                            ? 'success'
                            : lead.status === 'SHORTLISTED'
                            ? 'info'
                            : lead.status === 'SCORED'
                            ? 'ai'
                            : 'neutral'
                        }
                        size="sm"
                      >
                        {lead.status}
                      </Badge>
                    </td>

                    <td className="py-3.5 text-right space-x-1.5">
                      <button
                        onClick={() => setSelectedLeadForScore(lead)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-border-dark hover:bg-slate-100 dark:hover:bg-surface-dark-elevated text-slate-500 hover:text-brand-blue"
                        title="View Lead Details & AI Rationale"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => setSelectedLeadForForward(lead)}
                        className="px-2.5 py-1.5 rounded-lg bg-brand-blue hover:bg-brand-blue-hover text-white text-[11px] font-semibold inline-flex items-center gap-1 shadow-sm transition-all"
                        title="Forward to Sales Manager / Sales Executive"
                      >
                        <Send className="w-3 h-3" />
                        <span>Forward</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: AI Prospecting Assistant */}
        <div className="lg:col-span-4 space-y-4">
          <AIInsightCard
            title="Accelerate FinTech Scale Outreach"
            confidenceScore={94}
            recommendation="Jordan Hayes requested technical architecture details. Lead score increased +14pts following whitepaper engagement."
            supportingData="Source: Business Development | Target Budget: >$80k"
            actionLabel="Forward to Sales Manager"
            onAction={() => {
              if (leads[0]) setSelectedLeadForForward(leads[0]);
            }}
          />

          <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-5 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Today's Outreach Targets
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300">Outbound Calls</span>
                <span className="font-bold text-slate-900 dark:text-white">22 / 25</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-surface-dark-subtle rounded-full overflow-hidden">
                <div className="h-full bg-brand-blue rounded-full" style={{ width: '88%' }} />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-slate-600 dark:text-slate-300">Follow-up Cadence</span>
                <span className="font-bold text-emerald-500">14 / 15 (93%)</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-surface-dark-subtle rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: '93%' }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Forward Modal */}
      <ForwardLeadModal
        lead={selectedLeadForForward}
        isOpen={!!selectedLeadForForward}
        onClose={() => setSelectedLeadForForward(null)}
        onForwarded={refreshLeads}
      />

      {/* Explainable Lead Score Modal */}
      <LeadScoreModal
        lead={selectedLeadForScore}
        isOpen={!!selectedLeadForScore}
        onClose={() => setSelectedLeadForScore(null)}
      />
    </div>
  );
};
