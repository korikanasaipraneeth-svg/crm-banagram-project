import React from 'react';
import { Check, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { DealStage } from '../../types/crm';

export interface StageStep {
  stage: DealStage;
  label: string;
  shortLabel: string;
  defaultProbability: number;
  color: string;
}

export const PIPELINE_STAGES: StageStep[] = [
  {
    stage: 'OPEN',
    label: '1. Discovery & Lead',
    shortLabel: 'Lead',
    defaultProbability: 15,
    color: 'slate',
  },
  {
    stage: 'PROPOSAL_SUBMITTED',
    label: '2. Proposal Submitted',
    shortLabel: 'Proposal',
    defaultProbability: 50,
    color: 'indigo',
  },
  {
    stage: 'IN_NEGOTIATION',
    label: '3. In Negotiation',
    shortLabel: 'Negotiation',
    defaultProbability: 80,
    color: 'amber',
  },
  {
    stage: 'WON',
    label: '4. Closed Won',
    shortLabel: 'Won',
    defaultProbability: 100,
    color: 'emerald',
  },
  {
    stage: 'LOST',
    label: '5. Closed Lost',
    shortLabel: 'Lost',
    defaultProbability: 0,
    color: 'rose',
  },
];

export interface PipelineStageProgressBarProps {
  currentStage: DealStage;
  onSelectStage?: (stage: DealStage) => void;
  interactive?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Standardized Stage Visualization component for CRM pipeline progression.
 * Visualizes the full lifecycle progression from Discovery through Proposal, Negotiation, to Won/Lost.
 */
export const PipelineStageProgressBar: React.FC<PipelineStageProgressBarProps> = ({
  currentStage,
  onSelectStage,
  interactive = false,
  compact = false,
  className = '',
}) => {
  const isLost = currentStage === 'LOST';
  const isWon = currentStage === 'WON';

  // Standard progressive pipeline stages (excluding Lost as a terminal branch)
  const activePipelineSteps = PIPELINE_STAGES.filter(s => s.stage !== 'LOST');
  const currentIndex = activePipelineSteps.findIndex(s => s.stage === currentStage);

  if (compact) {
    return (
      <div className={`space-y-1.5 ${className}`}>
        {/* Progress Track */}
        <div className="flex items-center gap-1 w-full">
          {activePipelineSteps.map((step, idx) => {
            const isCompleted = !isLost && (isWon || idx < currentIndex);
            const isCurrent = !isLost && idx === currentIndex;

            let bgColor = 'bg-slate-200 dark:bg-slate-700';
            if (isLost) {
              bgColor = 'bg-rose-200 dark:bg-rose-900/40';
            } else if (isCurrent) {
              bgColor = 'bg-brand-blue dark:bg-cyan-400';
            } else if (isCompleted) {
              bgColor = 'bg-emerald-500';
            }

            return (
              <div
                key={step.stage}
                title={`${step.label} (${step.defaultProbability}%)`}
                className={`h-1.5 flex-1 rounded-full transition-all ${bgColor}`}
              />
            );
          })}
        </div>

        {/* Caption */}
        <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 font-medium">
          <span>
            {isLost ? (
              <span className="text-rose-500 font-bold">Closed Lost</span>
            ) : isWon ? (
              <span className="text-emerald-500 font-bold">Closed Won</span>
            ) : (
              <span>Stage: {activePipelineSteps[currentIndex]?.shortLabel || currentStage}</span>
            )}
          </span>
          <span>{isLost ? '0%' : isWon ? '100%' : `${activePipelineSteps[currentIndex]?.defaultProbability || 50}%`} Win Prob</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-4 shadow-xs ${className}`}>
      <div className="flex items-center justify-between mb-3 text-xs">
        <span className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-brand-blue dark:text-cyan-400" />
          <span>Pipeline Stage Progression</span>
        </span>
        <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
          Status: {isLost ? 'Closed Lost' : isWon ? 'Won & Order Created' : activePipelineSteps[currentIndex]?.label}
        </span>
      </div>

      {/* Stepper Chevrons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {activePipelineSteps.map((step, idx) => {
          const isCompleted = !isLost && (isWon || idx < currentIndex);
          const isCurrent = !isLost && idx === currentIndex;
          const isFuture = !isLost && idx > currentIndex && !isWon;

          let cardStyle = 'border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/50 text-slate-400';
          if (isCurrent) {
            cardStyle = 'border-brand-blue dark:border-cyan-500 bg-brand-blue/5 dark:bg-cyan-500/10 text-brand-blue dark:text-cyan-400 shadow-xs ring-1 ring-brand-blue/30';
          } else if (isCompleted) {
            cardStyle = 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300';
          }

          return (
            <div
              key={step.stage}
              onClick={() => {
                if (interactive && onSelectStage) {
                  onSelectStage(step.stage);
                }
              }}
              className={`p-3 rounded-xl border flex flex-col justify-between transition-all ${cardStyle} ${
                interactive ? 'cursor-pointer hover:border-brand-blue' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold">
                  {step.shortLabel}
                </span>
                {isCompleted ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : isCurrent ? (
                  <span className="w-2 h-2 rounded-full bg-brand-blue dark:bg-cyan-400 animate-pulse" />
                ) : (
                  <span className="text-[10px] font-mono text-slate-400">{step.defaultProbability}%</span>
                )}
              </div>
              <div className="text-[10px] font-medium mt-1 truncate">
                {step.label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Terminal Lost Indicator if applicable */}
      {isLost && (
        <div className="mt-3 p-3 rounded-xl border border-rose-200 dark:border-rose-900/40 bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>This deal has been transitioned to <strong>Closed Lost</strong> and archived from active pipeline velocity forecasts.</span>
        </div>
      )}
    </div>
  );
};
