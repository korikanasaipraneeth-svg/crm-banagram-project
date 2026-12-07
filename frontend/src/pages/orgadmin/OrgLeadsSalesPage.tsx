import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { orgAdminApi } from '../../services/orgAdminApi';
import {
  Target,
  TrendingUp,
  RefreshCw,
  CheckCircle2,
  Briefcase,
  Layers,
  ArrowUpRight,
  Filter,
  ArrowRight,
  Sliders,
  DollarSign,
  Plus
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { CreateLeadModal } from '../../components/crm/CreateLeadModal';
import { AdvanceDealModal } from '../../components/crm/AdvanceDealModal';

export const OrgLeadsSalesPage: React.FC = () => {
  const { tenantId: authTenantId, currentUser } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';

  const [data, setData] = useState<any>(null);
  const [dealsList, setDealsList] = useState<any[]>([]);
  const [selectedStage, setSelectedStage] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');
  const [isCreateLeadModalOpen, setIsCreateLeadModalOpen] = useState(false);
  const [advancingDeal, setAdvancingDeal] = useState<any | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const defaultDeals = [
    { id: 'dl-01', title: 'Enterprise Cloud Migration', customer: 'Apex Cloud Systems', stage: 'NEGOTIATION', value: 148000, closeDate: '2026-10-15', owner: 'Alex Vance' },
    { id: 'dl-02', title: 'Omnichannel AI License & RAG Suite', customer: 'Cloud Dynamics Inc', stage: 'PROPOSAL', value: 86000, closeDate: '2026-10-22', owner: 'Sarah Jenkins' },
    { id: 'dl-03', title: 'Autonomous Multi-Agent Pilot', customer: 'FinTech Velocity Inc', stage: 'CLOSED_WON', value: 54000, closeDate: '2026-09-18', owner: 'Alex Vance' },
    { id: 'dl-04', title: 'Inbound Lead Routing Engine', customer: 'Midwest Logistics Hub', stage: 'QUALIFICATION', value: 42000, closeDate: '2026-11-05', owner: 'Mark Taylor' },
    { id: 'dl-05', title: 'West Coast Field Telemetry', customer: 'Pacific Horizons Inc', stage: 'PROSPECTING', value: 92000, closeDate: '2026-10-30', owner: 'Jessica Wong' },
  ];

  const loadLeadsAndSales = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await orgAdminApi.getLeadsAndSales(tenantId);
      setData(res);
      const rawDeals = res.deals || defaultDeals;
      setDealsList(rawDeals.map((d: any) => ({ ...d, value: Number(d.value || 0) })));
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load leads and sales.');
      setDealsList(defaultDeals.map((d: any) => ({ ...d, value: Number(d.value || 0) })));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLeadsAndSales();
  }, [tenantId]);

  const stagesList = [
    { id: 'PROSPECTING', label: 'Prospecting', color: 'from-blue-500 to-indigo-600' },
    { id: 'QUALIFICATION', label: 'Qualification', color: 'from-indigo-500 to-purple-600' },
    { id: 'PROPOSAL', label: 'Proposal', color: 'from-purple-500 to-pink-600' },
    { id: 'NEGOTIATION', label: 'Negotiation', color: 'from-amber-500 to-orange-600' },
    { id: 'CLOSED_WON', label: 'Closed Won', color: 'from-emerald-500 to-teal-600' },
  ];

  const normalizeStage = (s: any) => String(s || '').trim().toUpperCase().replace(/\s+/g, '_');

  const filteredDeals = selectedStage === 'ALL'
    ? dealsList
    : dealsList.filter(d => normalizeStage(d.stage) === selectedStage);

  const calculateStageMetrics = (stageId: string) => {
    const stageDeals = dealsList.filter(d => normalizeStage(d.stage) === stageId);
    const totalVal = stageDeals.reduce((sum, d) => sum + Number(d.value || 0), 0);
    return { count: stageDeals.length, totalVal };
  };

  const totalPipelineVal = dealsList.reduce((s, d) => s + Number(d.value || 0), 0);

  const handleOpenAdvanceModal = (deal: any) => {
    setAdvancingDeal(deal);
  };

  const handleDealAdvanced = (updated: { id: string; stage: string; value: number }) => {
    setDealsList(prev => prev.map(d => d.id === updated.id ? { ...d, stage: updated.stage, value: updated.value } : d));
    showToast(`Successfully advanced deal to ${updated.stage.replace('_', ' ')} with fixed amount $${updated.value.toLocaleString()}`);
    loadLeadsAndSales();
  };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Revenue &amp; Pipeline Engine</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Tenant Scoped: {tenantId}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <Target className="w-6 h-6 text-brand-gold" />
            Leads &amp; Sales Pipeline Command
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Track interactive stage conversions, 3D funnel visualizations, deal stage movements, and enterprise deal velocity.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={loadLeadsAndSales}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Sync Pipeline
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsCreateLeadModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            New Lead
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Pipeline Value</span>
          <div className="text-2xl font-black text-brand-blue dark:text-cyan-400 font-mono">
            ${totalPipelineVal.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-400 font-mono">{dealsList.length} Active Opportunities</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Win Conversion Rate</span>
          <div className="text-2xl font-black text-emerald-500 font-mono">
            {Math.round((dealsList.filter(d => d.stage === 'CLOSED_WON').length / (dealsList.length || 1)) * 100)}%
          </div>
          <p className="text-[11px] text-emerald-500 font-semibold">Stage to customer win rate</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Total Leads</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
            {data?.totalLeads ?? 18}
          </div>
          <p className="text-[11px] text-slate-400">{data?.qualifiedLeads ?? 14} AI Qualified</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Won Revenue</span>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
            ${dealsList.filter(d => d.stage === 'CLOSED_WON').reduce((s, d) => s + Number(d.value || 0), 0).toLocaleString()}
          </div>
          <p className="text-[11px] text-emerald-500 font-semibold">
            {dealsList.filter(d => d.stage === 'CLOSED_WON').length} Closed Deals
          </p>
        </div>
      </div>

      {/* Interactive 3D Funnel Stage Cards */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-brand-blue" />
              Active Sales Funnel Stages &amp; Pipeline Distribution
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any stage card to filter active opportunities and inspect stage value density.
            </p>
          </div>

          <button
            onClick={() => setSelectedStage('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              selectedStage === 'ALL'
                ? 'bg-brand-blue text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            Show All ({dealsList.length})
          </button>
        </div>

        {/* 3D Stage Cards Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-2">
          {stagesList.map((st) => {
            const { count, totalVal } = calculateStageMetrics(st.id);
            const pctOfTotal = totalPipelineVal > 0 ? Math.round((totalVal / totalPipelineVal) * 100) : 0;
            const isSelected = selectedStage === st.id;

            return (
              <div
                key={st.id}
                onClick={() => setSelectedStage(st.id)}
                className={`p-4 rounded-2xl transition-all cursor-pointer transform hover:-translate-y-0.5 border ${
                  isSelected
                    ? 'bg-slate-900 text-white dark:bg-slate-800 border-brand-blue shadow-lg ring-2 ring-brand-blue/30'
                    : 'bg-slate-50/80 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs font-extrabold uppercase ${isSelected ? 'text-cyan-400' : 'text-slate-900 dark:text-white'}`}>
                    {st.label}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-white/20 dark:bg-slate-700">
                    {count}
                  </span>
                </div>

                <div className="text-xl font-black font-mono mb-2">
                  {totalVal >= 1000
                    ? `$${(totalVal / 1000).toFixed(totalVal % 1000 === 0 ? 0 : 1)}k`
                    : `$${totalVal.toLocaleString()}`}
                </div>

                {/* 3D Gradient Bar Visualization */}
                <div className="w-full h-2 rounded-full bg-slate-200/80 dark:bg-slate-950 overflow-hidden relative">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${st.color} transition-all duration-500`}
                    style={{ width: `${Math.max(10, pctOfTotal)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono mt-1.5">
                  <span>{pctOfTotal}% of pipeline</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filtered Deals Table */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-brand-blue" />
            Opportunities Roster ({selectedStage.replace('_', ' ')})
          </h3>
          <span className="text-xs text-slate-400 font-mono">
            Showing {filteredDeals.length} deals
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
                <th className="pb-3">Opportunity Title</th>
                <th className="pb-3">Account &amp; Owner</th>
                <th className="pb-3">Value ($)</th>
                <th className="pb-3">Expected Close</th>
                <th className="pb-3">Stage</th>
                <th className="pb-3 text-right">Advance Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredDeals.length > 0 ? (
                filteredDeals.map(d => (
                  <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                    <td className="py-3.5">
                      <div className="font-bold text-slate-900 dark:text-white">{d.title}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{d.id}</div>
                    </td>
                    <td className="py-3.5">
                      <div className="text-slate-800 dark:text-slate-200 font-medium">{d.customer}</div>
                      <div className="text-[11px] text-slate-500 font-mono">Rep: {d.owner}</div>
                    </td>
                    <td className="py-3.5 font-mono">
                      <span className="font-bold text-brand-blue dark:text-cyan-400 text-sm">
                        ${d.value.toLocaleString()}
                      </span>
                    </td>
                    <td className="py-3.5 font-mono text-slate-600 dark:text-slate-300">
                      {d.closeDate}
                    </td>
                    <td className="py-3.5">
                      <Badge
                        variant={
                          d.stage === 'CLOSED_WON' ? 'success' :
                          d.stage === 'NEGOTIATION' ? 'purple' :
                          d.stage === 'PROPOSAL' ? 'gold' : 'blue'
                        }
                        size="sm"
                      >
                        {d.stage.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      {d.stage !== 'CLOSED_WON' && (
                        <button
                          onClick={() => handleOpenAdvanceModal(d)}
                          className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-brand-blue/10 text-brand-blue hover:bg-brand-blue/20 dark:bg-cyan-500/10 dark:text-cyan-400 flex items-center gap-1.5 ml-auto transition-all"
                        >
                          <span>Advance</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                    No active deals in this stage filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Lead Modal */}
      <CreateLeadModal
        isOpen={isCreateLeadModalOpen}
        onClose={() => setIsCreateLeadModalOpen(false)}
        tenantId={tenantId}
        onLeadCreated={() => {
          showToast('Lead successfully created.');
          loadLeadsAndSales();
        }}
      />

      {/* Advance Deal Stage & Value Review Modal */}
      <AdvanceDealModal
        isOpen={!!advancingDeal}
        onClose={() => setAdvancingDeal(null)}
        deal={advancingDeal}
        tenantId={tenantId}
        onDealAdvanced={handleDealAdvanced}
      />
    </div>
  );
};
