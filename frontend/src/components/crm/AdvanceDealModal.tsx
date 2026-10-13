import React, { useState, useEffect } from 'react';
import {
  X,
  ArrowRight,
  DollarSign,
  TrendingUp,
  CheckCircle2,
  ShieldCheck,
  Briefcase,
  Layers,
  Sparkles,
  Award
} from 'lucide-react';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { orgAdminApi } from '../../services/orgAdminApi';

export interface AdvanceDealModalProps {
  isOpen: boolean;
  onClose: () => void;
  deal: {
    id: string;
    title: string;
    customer: string;
    value: number;
    stage: string;
    owner?: string;
    closeDate?: string;
  } | null;
  tenantId?: string;
  onSave?: (dealId: string, stage: string, value: number, notes?: string) => Promise<void>;
  onDealAdvanced: (updatedDeal: { id: string; stage: string; value: number }) => void;
}

const STAGE_ORDER = [
  {
    id: 'PROSPECTING',
    label: 'Prospecting',
    desc: 'Discovery and initial outbound alignment',
    color: 'from-blue-500 to-indigo-600',
  },
  {
    id: 'QUALIFICATION',
    label: 'Qualification',
    desc: 'BANT criteria and decision-maker validation',
    color: 'from-indigo-500 to-purple-600',
  },
  {
    id: 'PROPOSAL',
    label: 'Proposal',
    desc: 'Commercial quotation and technical specification',
    color: 'from-purple-500 to-pink-600',
  },
  {
    id: 'NEGOTIATION',
    label: 'Negotiation',
    desc: 'Legal terms, SLA agreements, and cross-dashboard review',
    color: 'from-amber-500 to-orange-600',
  },
  {
    id: 'CLOSED_WON',
    label: 'Closed Won',
    desc: 'Executed contract, revenue booked, onboarding initiated',
    color: 'from-emerald-500 to-teal-600',
  },
];

const normalizeStageId = (stg?: string) => {
  if (!stg) return 'PROSPECTING';
  const upper = stg.toUpperCase().replace(/\s+/g, '_');
  if (upper === 'DISCOVERY' || upper === 'PROSPECTING') return 'PROSPECTING';
  if (upper === 'QUALIFICATION') return 'QUALIFICATION';
  if (upper === 'PROPOSAL') return 'PROPOSAL';
  if (upper === 'NEGOTIATION') return 'NEGOTIATION';
  if (upper === 'CLOSED_WON' || upper === 'CONTRACT' || upper === 'WON') return 'CLOSED_WON';
  return 'PROSPECTING';
};

export const AdvanceDealModal: React.FC<AdvanceDealModalProps> = ({
  isOpen,
  onClose,
  deal,
  tenantId = 'tenant-acme',
  onSave,
  onDealAdvanced,
}) => {
  if (!isOpen || !deal) return null;

  const currentStageIndex = STAGE_ORDER.findIndex(s => s.id === normalizeStageId(deal.stage));
  const defaultNextStage =
    currentStageIndex >= 0 && currentStageIndex < STAGE_ORDER.length - 1
      ? STAGE_ORDER[currentStageIndex + 1].id
      : STAGE_ORDER[STAGE_ORDER.length - 1].id;

  const [selectedStage, setSelectedStage] = useState<string>(defaultNextStage);
  const [dealAmount, setDealAmount] = useState<number>(Number(deal.value) || 0);
  const [dealNotes, setDealNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (deal) {
      setDealAmount(Number(deal.value) || 0);
      const nextIdx = STAGE_ORDER.findIndex(s => s.id === normalizeStageId(deal.stage));
      const nxt = nextIdx >= 0 && nextIdx < STAGE_ORDER.length - 1
        ? STAGE_ORDER[nextIdx + 1].id
        : STAGE_ORDER[STAGE_ORDER.length - 1].id;
      setSelectedStage(nxt);
      setDealNotes('');
      setErrorMsg('');
    }
  }, [deal]);

  const handleAdjustAmount = (delta: number) => {
    setDealAmount(prev => Math.max(0, prev + delta));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deal) return;

    if (dealAmount < 0 || isNaN(dealAmount)) {
      setErrorMsg('Please specify a valid deal amount.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      if (onSave) {
        await onSave(deal.id, selectedStage, Number(dealAmount), dealNotes || undefined);
      } else {
        // 1. Update via OrgAdmin API
        await orgAdminApi.updateDeal(
          deal.id,
          {
            stage: selectedStage,
            value: Number(dealAmount),
            notes: dealNotes || undefined,
          },
          tenantId
        );
      }

      // Synchronize Executive API
      try {
        await fetch(`/api/v1/executive/deals/${deal.id}/stage`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('arsp_auth_jwt_token') || ''}`,
          },
          body: JSON.stringify({
            stage: selectedStage,
            value: Number(dealAmount),
          }),
        });
      } catch (_) {}

      // Synchronize root deals endpoint
      try {
        await fetch(`/api/deals/${deal.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('arsp_auth_jwt_token') || ''}`,
          },
          body: JSON.stringify({
            stage: selectedStage,
            value: Number(dealAmount),
            notes: dealNotes,
          }),
        });
      } catch (_) {}

      onDealAdvanced({
        id: deal.id,
        stage: selectedStage,
        value: Number(dealAmount),
      });

      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to advance opportunity stage. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0B1628] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl text-left space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="gold" size="xs">Pipeline Progression Protocol</Badge>
              <span className="text-[11px] font-mono text-slate-400">ID: {deal.id}</span>
            </div>
            <h2 className="text-xl font-black font-heading text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-brand-blue" />
              Advance Opportunity Stage &amp; Revenue Review
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Verify opportunity terms, inspect and fix the commercial amount, and transition across lifecycle milestones.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Opportunity Summary Card */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Opportunity</span>
            <Badge variant="blue" size="xs">Current: {deal.stage.replace('_', ' ')}</Badge>
          </div>
          <div className="font-bold text-sm text-slate-900 dark:text-white">
            {deal.title}
          </div>
          <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-600 dark:text-slate-300 font-medium">
            <span>Client: <strong className="text-slate-900 dark:text-white">{deal.customer}</strong></span>
            {deal.owner && <span>Rep: <strong className="text-slate-900 dark:text-white">{deal.owner}</strong></span>}
            {deal.closeDate && <span className="font-mono text-slate-500">Target Close: {deal.closeDate}</span>}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          {/* Section: Verify and Fix Amount */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                Inspect &amp; Fix Commercial Value ($)
              </label>
              <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                Formatted: ${Number(dealAmount || 0).toLocaleString()}
              </span>
            </div>

            <div className="relative">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-bold text-slate-400 text-sm">
                $
              </div>
              <input
                type="number"
                min="0"
                step="1000"
                required
                value={dealAmount}
                onChange={e => setDealAmount(Number(e.target.value) || 0)}
                className="w-full pl-8 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono font-bold text-base focus:ring-2 focus:ring-brand-blue"
                placeholder="Enter verified amount"
              />
            </div>

            {/* Quick Adjustment Chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] text-slate-400 font-semibold mr-1">Quick Fix:</span>
              <button
                type="button"
                onClick={() => handleAdjustAmount(5000)}
                className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono text-[10px] font-bold transition-colors"
              >
                +$5k
              </button>
              <button
                type="button"
                onClick={() => handleAdjustAmount(10000)}
                className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono text-[10px] font-bold transition-colors"
              >
                +$10k
              </button>
              <button
                type="button"
                onClick={() => handleAdjustAmount(25000)}
                className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono text-[10px] font-bold transition-colors"
              >
                +$25k
              </button>
              <button
                type="button"
                onClick={() => setDealAmount(Math.round(dealAmount / 10000) * 10000)}
                className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono text-[10px] font-bold transition-colors"
              >
                Round 10k
              </button>
              <button
                type="button"
                onClick={() => setDealAmount(Number(deal.value) || 0)}
                className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono text-[10px] font-bold transition-colors"
              >
                Reset Original
              </button>
            </div>
          </div>

          {/* Section: Select Target Stage / Process Stepper */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-brand-blue" />
                Select Target Lifecycle Stage
              </label>
              <span className="text-[11px] text-slate-400">Process Guided</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {STAGE_ORDER.map((stageItem) => {
                const isSelected = selectedStage === stageItem.id;
                const isCurrent = deal.stage === stageItem.id;
                const isWon = stageItem.id === 'CLOSED_WON';

                return (
                  <div
                    key={stageItem.id}
                    onClick={() => setSelectedStage(stageItem.id)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? isWon
                          ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30 ring-2 ring-emerald-500/30'
                          : 'border-brand-blue bg-blue-50/60 dark:bg-blue-950/30 ring-2 ring-brand-blue/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`font-extrabold text-xs uppercase ${
                        isSelected
                          ? isWon ? 'text-emerald-700 dark:text-emerald-400' : 'text-brand-blue dark:text-cyan-400'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}>
                        {stageItem.label}
                      </span>
                      {isCurrent && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          Current
                        </span>
                      )}
                      {isSelected && (
                        <CheckCircle2 className={`w-3.5 h-3.5 ${isWon ? 'text-emerald-500' : 'text-brand-blue'}`} />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {stageItem.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Context Explainer Banner based on Target Stage */}
          <div className="p-3.5 rounded-2xl bg-blue-50/60 dark:bg-slate-900/80 border border-blue-200/80 dark:border-slate-800 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-brand-blue shrink-0 mt-0.5" />
            <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              {selectedStage === 'NEGOTIATION' ? (
                <span>
                  <strong>Negotiation Milestone:</strong> This opportunity will enter final commercial terms negotiation. The updated fixed amount of <strong>${Number(dealAmount || 0).toLocaleString()}</strong> will sync across the Sales Executive and Regional Dashboards for joint review.
                </span>
              ) : selectedStage === 'CLOSED_WON' ? (
                <span className="text-emerald-700 dark:text-emerald-300">
                  <strong>Closed Won Execution:</strong> This opportunity will be finalized as won. The full revenue amount of <strong>${Number(dealAmount || 0).toLocaleString()}</strong> will be credited to Won Revenue and automatically update organizational KPI benchmarks.
                </span>
              ) : (
                <span>
                  <strong>Stage Transition:</strong> Opportunity will advance to <strong>{selectedStage.replace('_', ' ')}</strong> with verified contract value <strong>${Number(dealAmount || 0).toLocaleString()}</strong>.
                </span>
              )}
            </div>
          </div>

          {/* Optional Notes */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 dark:text-slate-300 block text-[11px]">
              Negotiation Terms &amp; Commercial Notes (Optional)
            </label>
            <input
              type="text"
              value={dealNotes}
              onChange={e => setDealNotes(e.target.value)}
              placeholder="e.g. Verified contract scope, client approved SLA appendix"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting}
              icon={<ArrowRight className="w-3.5 h-3.5" />}
              className={selectedStage === 'CLOSED_WON' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}
            >
              {isSubmitting ? 'Updating...' : `Confirm & Advance to ${selectedStage.replace('_', ' ')}`}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
