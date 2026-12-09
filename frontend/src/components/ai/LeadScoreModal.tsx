import React from 'react';
import { Lead } from '../../types/crm';
import { Sparkles, X, Target, CheckCircle2, TrendingUp, ShieldAlert, ArrowRight } from 'lucide-react';
import { Badge } from '../common/Badge';

interface LeadScoreModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onTakeAction?: () => void;
}

export const LeadScoreModal: React.FC<LeadScoreModalProps> = ({
  lead,
  isOpen,
  onClose,
  onTakeAction,
}) => {
  if (!isOpen || !lead) return null;

  const aiFactors = Array.isArray(lead.aiFactors) ? lead.aiFactors : [];
  const aiScore = typeof lead.aiScore === 'number' && !Number.isNaN(lead.aiScore) ? lead.aiScore : 0;
  const aiConfidence =
    typeof lead.aiConfidence === 'number' && !Number.isNaN(lead.aiConfidence)
      ? Math.round(lead.aiConfidence * 100)
      : 0;
  const fullName = [lead.firstName, lead.lastName].filter(Boolean).join(' ') || 'Unnamed Lead';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl rounded-2xl border border-slate-200 dark:border-cyan-500/30 bg-white dark:bg-[#0B1628] text-slate-900 dark:text-white shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="p-6 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-500/20 text-brand-purple dark:text-cyan-300 border border-purple-200 dark:border-purple-500/30">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Explainable AI Lead Score Breakdown
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Transparent factor weighting and predictive conversion signals
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lead Profile Summary */}
        <div className="p-6 space-y-5 text-xs">
          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10">
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {fullName}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {lead.title || 'N/A'} &bull; <strong className="text-slate-700 dark:text-slate-300">{lead.company || 'N/A'}</strong>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Source: <span className="text-cyan-400 font-semibold">{lead.source || 'Direct'}</span>
              </div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-extrabold font-heading text-cyan-400">
                {aiScore}
              </div>
              <div className="text-[10px] text-slate-400 uppercase font-semibold">
                Predictive Score / 100
              </div>
              <Badge variant="ai" size="sm" className="mt-1">
                {aiConfidence}% Confidence
              </Badge>
            </div>
          </div>

          {/* Rationale Quote */}
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              AI Scoring Rationale
            </span>
            <div className="p-3 rounded-xl bg-black/40 border border-white/5 text-slate-200 italic leading-relaxed">
              "{lead.aiScoreRationale || 'No AI scoring rationale available for this lead yet.'}"
            </div>
          </div>

          {/* Contributing Factors & Weights */}
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
              Multi-Factor Signal Breakdown
            </span>
            <div className="space-y-2.5">
              {aiFactors.length === 0 ? (
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-slate-400 text-xs text-center">
                  No multi-factor signal breakdown available for this lead.
                </div>
              ) : (
                aiFactors.map((factor, idx) => {
                  const factorScore = typeof factor.score === 'number' && !Number.isNaN(factor.score) ? factor.score : 0;
                  const factorWeight = typeof factor.weight === 'number' && !Number.isNaN(factor.weight) ? Math.round(factor.weight * 100) : 0;
                  return (
                    <div key={idx} className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white">{factor.name || 'Signal'}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-400">Weight: {factorWeight}%</span>
                          <span className="font-bold text-cyan-400">{factorScore}/100</span>
                        </div>
                      </div>
                      {/* Progress bar */}
                      <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-brand-blue to-cyan-400 rounded-full"
                          style={{ width: `${Math.min(100, Math.max(0, factorScore))}%` }}
                        />
                      </div>
                      {factor.description && (
                        <p className="text-[11px] text-slate-400">
                          {factor.description}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-black/30 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Model: <strong className="text-slate-700 dark:text-slate-300">TENANTHRX Explainable XGBoost + Transformer Intent v3.2</strong>
          </span>
          <button
            onClick={() => {
              onClose();
              if (onTakeAction) {
                onTakeAction();
              } else if (lead?.email) {
                window.location.href = `mailto:${lead.email}?subject=${encodeURIComponent(`Follow-up: ${lead.company || fullName}`)}`;
              }
            }}
            className="px-4 py-2 rounded-xl bg-brand-blue hover:bg-brand-blue-hover text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
          >
            <span>Execute Recommended Outreach</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
