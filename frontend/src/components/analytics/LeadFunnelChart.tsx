import React, { useState } from 'react';
import { Filter, ArrowDown, Users, ChevronRight, CheckCircle2 } from 'lucide-react';
import { LeadFunnelStage } from '../../services/analyticsService';

interface LeadFunnelChartProps {
  funnel: LeadFunnelStage[];
  title?: string;
  subtitle?: string;
}

const STAGE_COLORS = [
  { bg: 'from-blue-600 to-indigo-600', text: 'text-blue-500', bar: '#2563EB' },
  { bg: 'from-indigo-600 to-purple-600', text: 'text-indigo-500', bar: '#4F46E5' },
  { bg: 'from-purple-600 to-pink-600', text: 'text-purple-500', bar: '#9333EA' },
  { bg: 'from-amber-500 to-orange-500', text: 'text-amber-500', bar: '#F59E0B' },
  { bg: 'from-emerald-500 to-teal-500', text: 'text-emerald-500', bar: '#10B981' },
];

export const LeadFunnelChart: React.FC<LeadFunnelChartProps> = ({
  funnel,
  title = 'Lead Conversion Funnel & Drop-Off Velocity',
  subtitle = 'Progression through MQL, SQL, Opportunity pipeline, and Deals Won',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const safeFunnel = Array.isArray(funnel) ? funnel : [];
  const topCount = safeFunnel.length > 0 ? (safeFunnel[0]?.count || 0) : 0;

  if (safeFunnel.length === 0 || topCount === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] text-center min-h-[260px]">
        <Filter className="w-10 h-10 text-slate-300 dark:text-slate-700 mb-2" />
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No leads recorded yet</p>
        <p className="text-xs text-slate-400 mt-1">Lead funnel stages will calculate in real time as leads arrive.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4 text-left">
      <div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <Filter className="w-4 h-4 text-indigo-500" />
          {title}
        </h3>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>

      <div className="space-y-3 pt-2">
        {safeFunnel.map((item, idx) => {
          const isHovered = hoveredIdx === idx;
          const count = item?.count || 0;
          const pctOfTop = topCount > 0 ? Math.round((count / topCount) * 100) : 0;
          const colors = STAGE_COLORS[idx % STAGE_COLORS.length];

          // Compute width proportionally (minimum 28% for legibility)
          const barWidthPct = Math.max(28, pctOfTop);

          return (
            <div
              key={idx}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer relative overflow-hidden ${
                isHovered
                  ? 'bg-slate-100 dark:bg-slate-800/90 border-slate-300 dark:border-slate-700 shadow-sm'
                  : 'bg-slate-50/50 dark:bg-slate-900/40 border-slate-100 dark:border-slate-800/80 hover:border-slate-200 dark:hover:border-slate-700'
              }`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {/* Stage Header */}
              <div className="flex items-center justify-between text-xs mb-2">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-800 text-[10px] font-bold font-mono flex items-center justify-center text-slate-700 dark:text-slate-300">
                    {idx + 1}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white text-xs">{item?.stage || `Stage ${idx + 1}`}</span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono font-extrabold text-slate-900 dark:text-white text-sm">
                    {count.toLocaleString()}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 font-semibold">
                    ({pctOfTop}% of Inbound)
                  </span>
                </div>
              </div>

              {/* 3D Stepped Funnel Bar */}
              <div className="w-full bg-slate-200 dark:bg-slate-800 h-3 rounded-full overflow-hidden relative shadow-inner">
                <div
                  className={`bg-gradient-to-r ${colors.bg} h-full rounded-full transition-all duration-700 relative`}
                  style={{ width: `${barWidthPct}%` }}
                >
                  {/* Subtle 3D shine effect */}
                  <div className="absolute inset-0 bg-white/20 h-[1.5px] rounded-full" />
                </div>
              </div>

              {/* Drop-off stat beneath stage */}
              {idx > 0 && (
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono mt-1.5 pt-1 border-t border-slate-100 dark:border-slate-800/40">
                  <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                    <ArrowDown className="w-3 h-3" />
                    <span>Drop-off from previous stage:</span>
                  </div>
                  <span className="font-bold text-amber-600 dark:text-amber-400">{item?.dropRatePct ?? 0}% loss</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Conversion Takeaway */}
      <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/20 text-xs flex items-center justify-between">
        <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Overall End-to-End Funnel Conversion Rate</span>
        </div>
        <span className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">
          {topCount > 0 ? Math.round(((safeFunnel[safeFunnel.length - 1]?.count || 0) / topCount) * 1000) / 10 : 0}%
        </span>
      </div>
    </div>
  );
};
