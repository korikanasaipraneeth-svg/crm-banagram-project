import React from 'react';
import { Cpu, ArrowRight, ShieldCheck } from 'lucide-react';

interface AIInsightCardProps {
  title: string;
  badge?: string;
  confidenceScore: number; // e.g. 87 or 0.87
  recommendation: string;
  actionLabel?: string;
  onAction?: () => void;
  supportingData?: string;
}

export const AIInsightCard: React.FC<AIInsightCardProps> = ({
  title,
  badge = 'AI INSIGHT',
  confidenceScore,
  recommendation,
  actionLabel = 'Review Recommendation',
  onAction,
  supportingData,
}) => {
  const normalizedConfidence = confidenceScore <= 1 ? Math.round(confidenceScore * 100) : Math.round(confidenceScore);

  return (
    <div className="relative overflow-hidden rounded-2xl p-5 border border-cyan-200 dark:border-cyan-500/25 bg-gradient-to-br from-cyan-50/90 via-white to-indigo-50/80 dark:from-[#0B1F3A] dark:via-[#0E1A2F] dark:to-[#121B35] text-slate-900 dark:text-white shadow-sm dark:shadow-ai-glow transition-colors">
      {/* Subtle Cyan/Purple Orb */}
      <div className="absolute -top-12 -right-12 w-28 h-28 rounded-full bg-cyan-400/10 dark:bg-cyan-500/15 blur-2xl pointer-events-none" />
      <div className="absolute -bottom-10 -left-10 w-24 h-24 rounded-full bg-purple-400/10 dark:bg-purple-600/15 blur-2xl pointer-events-none" />

      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-cyan-100 dark:bg-cyan-400/20 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-400/30">
            <Cpu className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-semibold tracking-wider text-cyan-700 dark:text-cyan-300 uppercase">
            {badge}
          </span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-100/80 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-500/30 text-xs font-semibold text-cyan-800 dark:text-cyan-300">
          <ShieldCheck className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
          <span>{normalizedConfidence}% Confidence</span>
        </div>
      </div>

      <h4 className="text-base font-semibold font-heading text-slate-900 dark:text-white mb-2 leading-snug">
        {title}
      </h4>

      <p className="text-xs text-slate-600 dark:text-slate-300 mb-3 leading-relaxed">
        {recommendation}
      </p>

      {supportingData && (
        <div className="p-2.5 mb-3.5 rounded-xl bg-slate-100/90 dark:bg-black/30 border border-slate-200/80 dark:border-white/5 text-[11px] text-slate-600 dark:text-slate-400 font-mono">
          <span className="text-cyan-700 dark:text-cyan-400 font-semibold">SIGNAL: </span> {supportingData}
        </div>
      )}

      {onAction && (
        <button
          onClick={onAction}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 hover:text-cyan-800 dark:text-cyan-300 dark:hover:text-cyan-200 transition-colors group"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
        </button>
      )}
    </div>
  );
};
