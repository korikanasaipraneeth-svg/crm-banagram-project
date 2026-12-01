import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { useCrmSync } from '../../hooks/useCrmSync';
import { Deal, DealStage } from '../../types/crm';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  Briefcase,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Plus,
  DollarSign,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Clock,
  Shield
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { ExportButtons } from '../../components/common/ExportButtons';
import { LiveUpdateBadge } from '../../components/common/LiveUpdateBadge';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import { PipelineStageProgressBar } from '../../components/crm/PipelineStageProgressBar';
import { StageTransitionModal, StageTransitionPayload } from '../../components/crm/StageTransitionModal';

export const PipelinePage: React.FC = () => {
  const { tenantId, isPlatformAdmin, currentUser } = useAuth();
  const [deals, setDeals] = useState<Deal[]>(() => crmStorage.getDeals(tenantId, isPlatformAdmin));
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');

  // Stage Transition Validation Modal State
  const [transitionDeal, setTransitionDeal] = useState<Deal | null>(null);
  const [transitionTargetStage, setTransitionTargetStage] = useState<DealStage | null>(null);

  const refreshDeals = () => {
    setDeals(crmStorage.getDeals(tenantId, isPlatformAdmin));
  };

  const { isLiveUpdated, timeAgoText, triggerManualRefresh } = useCrmSync(refreshDeals);

  useEffect(() => {
    refreshDeals();
  }, [tenantId, isPlatformAdmin]);

  const { confirm, ConfirmDialogComponent } = useConfirmDialog();

  const promptStageTransition = (deal: Deal, targetStage: DealStage) => {
    setTransitionDeal(deal);
    setTransitionTargetStage(targetStage);
  };

  const handleConfirmTransition = async (payload: StageTransitionPayload) => {
    crmStorage.updateDealStage(payload.dealId, payload.toStage);
    if (payload.finalContractValue) {
      crmStorage.updateDeal(payload.dealId, { value: payload.finalContractValue });
    }
    refreshDeals();
  };

  const stages: { stage: DealStage; label: string }[] = [
    { stage: 'OPEN', label: '1. Discovery & Open' },
    { stage: 'PROPOSAL_SUBMITTED', label: '2. Proposal Submitted' },
    { stage: 'IN_NEGOTIATION', label: '3. In Negotiation' },
    { stage: 'WON', label: '4. Closed / Won (Order Created)' },
    { stage: 'LOST', label: '5. Closed / Lost' },
  ];

  const totalValue = (deals || []).reduce((sum, d) => sum + (Number(d.value) || 0), 0);

  const dealExportHeaders = ['Deal Name', 'Customer / Account', 'Value ($)', 'Stage', 'Win Probability (%)', 'Risk Level', 'Risk Score', 'Owner'];
  const dealExportRows = (deals || []).map(d => [
    d.name,
    d.customerName,
    Number(d.value || 0),
    d.stage,
    `${d.probability || 0}%`,
    d.riskLevel,
    d.riskScore,
    d.assignedSalesName,
  ]);

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Sales Pipeline &amp; Deal-Risk Modeling
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track deal progression from proposal through negotiation to order fulfillment with automated deal-risk analysis.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <LiveUpdateBadge
            isLiveUpdated={isLiveUpdated}
            timeAgoText={timeAgoText}
            onRefresh={triggerManualRefresh}
          />
          <ExportButtons
            title="TENANTHRX CRM — Revenue Pipeline Extract"
            subtitle="Deal Progression, Stage Velocity & Risk Analysis Report"
            filename="tenanthrx_pipeline_deals_report"
            headers={dealExportHeaders}
            rows={dealExportRows}
          />
          <div className="flex items-center bg-slate-100 dark:bg-surface-dark-subtle p-1 rounded-xl border border-slate-200 dark:border-border-dark text-xs font-semibold">
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                viewMode === 'kanban' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm font-bold' : 'text-slate-500'
              }`}
            >
              Kanban Board
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                viewMode === 'list' ? 'bg-white dark:bg-surface-dark text-brand-blue shadow-sm font-bold' : 'text-slate-500'
              }`}
            >
              List Table
            </button>
          </div>
        </div>
      </div>

      {/* Stage Progression Stepper */}
      <PipelineStageProgressBar currentStage="IN_NEGOTIATION" />

      {/* Metrics Strip */}
      <div className="p-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-emerald-500" />
          <span className="text-slate-500">Total Active Pipeline:</span>
          <strong className="text-sm font-heading font-bold text-slate-900 dark:text-white">
            ${totalValue.toLocaleString()}
          </strong>
        </div>

        <div className="flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-brand-blue" />
          <span className="text-slate-500">Deals in Negotiation:</span>
          <strong className="text-sm font-heading font-bold text-brand-blue dark:text-cyan-400">
            {deals.filter(d => d.stage === 'IN_NEGOTIATION').length} Deals
          </strong>
        </div>

        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-500" />
          <span className="text-slate-500">At-Risk Deals:</span>
          <strong className="text-sm font-heading font-bold text-rose-500">
            {deals.filter(d => d.riskScore > 50).length} Deals
          </strong>
        </div>
      </div>

      {/* Kanban Board View */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {stages.map(({ stage, label }) => {
            const stageDeals = deals.filter(d => d.stage === stage);
            const stageTotal = stageDeals.reduce((sum, d) => sum + Number(d.value || 0), 0);

            return (
              <div
                key={stage}
                className="rounded-2xl border border-slate-200/80 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/50 p-3.5 flex flex-col justify-between min-h-[500px]"
              >
                <div>
                  <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-200 dark:border-border-dark text-xs">
                    <span className="font-bold text-slate-900 dark:text-white font-heading">
                      {label}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-surface-dark text-slate-700 dark:text-slate-300 font-bold text-[10px]">
                      {stageDeals.length}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mb-3 font-mono font-medium">
                    ${stageTotal.toLocaleString()}
                  </div>

                  <div className="space-y-3">
                    {stageDeals.map(deal => (
                      <div
                        key={deal.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm space-y-2 text-xs hover:border-brand-blue/40 transition-all"
                      >
                        <div className="font-bold text-slate-900 dark:text-white text-xs">
                          {deal.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {deal.customerName}
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="font-bold font-heading text-sm text-brand-blue dark:text-cyan-400">
                            ${deal.value.toLocaleString()}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {deal.probability}% Prob
                          </span>
                        </div>

                        {/* Lifecycle Progress Bar */}
                        <PipelineStageProgressBar compact currentStage={deal.stage} />

                        {/* Deal Risk Indicator */}
                        <div className="pt-2 border-t border-slate-100 dark:border-border-dark/60 flex items-center justify-between text-[11px]">
                          <Badge
                            variant={
                              deal.riskLevel === 'LOW'
                                ? 'success'
                                : deal.riskLevel === 'HIGH' || deal.riskLevel === 'CRITICAL'
                                ? 'danger'
                                : 'warning'
                            }
                            size="sm"
                            dot
                          >
                            {deal.riskLevel} ({deal.riskScore}/100)
                          </Badge>
                          <span className="text-[10px] text-slate-400">Rep: {deal.assignedSalesName.split(' ')[0]}</span>
                        </div>

                        {/* Stage Controls */}
                        <div className="pt-2 flex items-center justify-between gap-1">
                          {stage !== 'WON' && stage !== 'LOST' && (
                            <>
                              <button
                                onClick={() => {
                                  const nextIdx = stages.findIndex(s => s.stage === stage) + 1;
                                  if (nextIdx < stages.length) promptStageTransition(deal, stages[nextIdx].stage);
                                }}
                                className="w-full py-1 rounded bg-brand-blue/10 hover:bg-brand-blue hover:text-white text-brand-blue text-[11px] font-semibold transition-colors flex items-center justify-center gap-1"
                                title="Advance to next pipeline stage with validation"
                              >
                                <span>Advance</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </>
                          )}
                          {stage !== 'WON' && stage !== 'LOST' && (
                            <button
                              onClick={() => promptStageTransition(deal, 'LOST')}
                              className="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 text-[10px] font-bold transition-colors"
                              title="Mark deal as Closed Lost with reason logging"
                            >
                              Drop
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List Table View */
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                  <th className="py-3 px-4">Deal Name</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Value</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Win Probability</th>
                  <th className="py-3 px-4">Deal Risk</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
                {(deals || []).map(deal => (
                  <tr key={deal.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/70 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">{deal.name}</td>
                    <td className="py-3.5 px-4">{deal.customerName}</td>
                    <td className="py-3.5 px-4 font-bold font-heading">${Number(deal.value || 0).toLocaleString()}</td>
                    <td className="py-3.5 px-4">
                      <div className="space-y-1">
                        <Badge variant="info" size="sm">{deal.stage}</Badge>
                        <PipelineStageProgressBar compact currentStage={deal.stage} />
                      </div>
                    </td>
                    <td className="py-3.5 px-4">{deal.probability}%</td>
                    <td className="py-3.5 px-4">
                      <Badge variant={deal.riskScore > 50 ? 'danger' : 'success'} size="sm" dot>
                        {deal.riskLevel} ({deal.riskScore}/100)
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {deal.stage !== 'WON' && deal.stage !== 'LOST' ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => promptStageTransition(deal, 'WON')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px]"
                          >
                            Mark Won
                          </button>
                          <button
                            onClick={() => promptStageTransition(deal, 'LOST')}
                            className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 font-semibold text-[11px]"
                          >
                            Mark Lost
                          </button>
                        </div>
                      ) : deal.stage === 'WON' ? (
                        <span className="text-emerald-500 font-bold">Order Fulfilled</span>
                      ) : (
                        <span className="text-rose-500 font-bold">Closed Lost</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stage Transition Validation Modal */}
      <StageTransitionModal
        isOpen={!!transitionDeal}
        onClose={() => setTransitionDeal(null)}
        deal={transitionDeal}
        targetStage={transitionTargetStage}
        onConfirmTransition={handleConfirmTransition}
      />

      {ConfirmDialogComponent}
    </div>
  );
};
