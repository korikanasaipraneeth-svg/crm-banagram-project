import React, { useState } from 'react';
import { ShieldAlert, TrendingUp, Sparkles, CheckCircle2, XCircle, RefreshCw, ThumbsUp, ThumbsDown } from 'lucide-react';
import { salesIntelligenceApi } from '../../services/phase4cApi';

interface DealIntelligencePanelProps {
  dealId: string;
}

const RISK_BADGE: Record<string, string> = {
  LOW: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  MEDIUM: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  HIGH: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
  CRITICAL: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
};

export const DealIntelligencePanel: React.FC<DealIntelligencePanelProps> = ({ dealId }) => {
  const [riskInsight, setRiskInsight] = useState<any>(null);
  const [winInsight, setWinInsight] = useState<any>(null);
  const [actions, setActions] = useState<any[]>([]);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyzeRisk = async () => {
    setLoading('risk');
    setError(null);
    try {
      const res = await salesIntelligenceApi.assessDealRisk(dealId);
      setRiskInsight(res.data);
    } catch (e: any) {
      setError(e?.message || 'Failed to assess deal risk.');
    } finally {
      setLoading(null);
    }
  };

  const handleWinProb = async () => {
    setLoading('win');
    setError(null);
    try {
      const res = await salesIntelligenceApi.assessWinProbability(dealId);
      setWinInsight(res.data);
    } catch (e: any) {
      setError(e?.message || 'Failed to assess advisory win probability.');
    } finally {
      setLoading(null);
    }
  };

  const handleGenerateActions = async () => {
    setLoading('actions');
    setError(null);
    try {
      const res = await salesIntelligenceApi.generateDealActions(dealId);
      setActions(res.data?.actions || []);
    } catch (e: any) {
      setError(e?.message || 'Failed to generate deal actions.');
    } finally {
      setLoading(null);
    }
  };

  const handleDecision = async (actionId: string, decision: 'ACCEPT' | 'DISMISS') => {
    setLoading(actionId);
    setError(null);
    try {
      const res = await salesIntelligenceApi.actOnAction(actionId, decision);
      setActions((prev) => prev.map((a) => (a.id === actionId ? res.data : a)));
    } catch (e: any) {
      setError(e?.message || 'Failed to update action.');
    } finally {
      setLoading(null);
    }
  };

  const handleFeedback = async (insightId: string, rating: 'HELPFUL' | 'NOT_HELPFUL') => {
    try {
      const res = await salesIntelligenceApi.submitFeedback(insightId, rating);
      if (riskInsight?.id === insightId) setRiskInsight(res.data);
      if (winInsight?.id === insightId) setWinInsight(res.data);
    } catch {
      // ignore non-fatal feedback error
    }
  };

  const riskContent = riskInsight?.content || {};
  const winContent = winInsight?.content || {};

  return (
    <section
      aria-label="AI Deal Intelligence"
      className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-brand-blue dark:text-cyan-400" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">AI Deal Intelligence</h3>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
            Advisory Only
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleAnalyzeRisk}
            disabled={loading !== null}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-brand-blue text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading === 'risk' ? 'animate-spin' : ''}`} />
            Assess Risk
          </button>
          <button
            type="button"
            onClick={handleWinProb}
            disabled={loading !== null}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Win Probability
          </button>
          <button
            type="button"
            onClick={handleGenerateActions}
            disabled={loading !== null}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50"
          >
            Next Actions
          </button>
        </div>
      </div>

      {error && (
        <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400">
          {error}
        </div>
      )}

      {riskInsight && (
        <div className="p-3 rounded-lg bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              <span className="font-bold text-slate-900 dark:text-white">Deal Risk Assessment</span>
              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${RISK_BADGE[riskContent.riskCategory] || RISK_BADGE.LOW}`}>
                {riskContent.riskCategory || 'LOW'} ({riskContent.riskScore ?? 0}/100)
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Mark risk insight helpful"
                onClick={() => handleFeedback(riskInsight.id, 'HELPFUL')}
                className={`p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 ${riskInsight.feedback_rating === 'HELPFUL' ? 'text-emerald-500' : 'text-slate-400'}`}
              >
                <ThumbsUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Mark risk insight not helpful"
                onClick={() => handleFeedback(riskInsight.id, 'NOT_HELPFUL')}
                className={`p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 ${riskInsight.feedback_rating === 'NOT_HELPFUL' ? 'text-rose-500' : 'text-slate-400'}`}
              >
                <ThumbsDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <p className="text-slate-700 dark:text-slate-300">{riskContent.explanation}</p>
          {Array.isArray(riskContent.warningSignals) && riskContent.warningSignals.length > 0 && (
            <ul className="list-disc pl-4 text-slate-600 dark:text-slate-400 space-y-0.5">
              {riskContent.warningSignals.map((sig: string, idx: number) => (
                <li key={idx}>{sig}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {winInsight && (
        <div className="p-3 rounded-lg bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-900 dark:text-white">Advisory Win Probability</span>
            <span className="font-mono font-bold text-brand-blue dark:text-cyan-400">
              {winContent.assessmentStatus === 'INSUFFICIENT_DATA'
                ? 'Insufficient Data'
                : `${winContent.aiAdvisoryProbability}% (Deterministic: ${winContent.deterministicProbability}%)`}
            </span>
          </div>
          {Array.isArray(winContent.positiveIndicators) && winContent.positiveIndicators.length > 0 && (
            <div className="text-emerald-600 dark:text-emerald-400">
              Positive: {winContent.positiveIndicators.join(' • ')}
            </div>
          )}
          {Array.isArray(winContent.negativeIndicators) && winContent.negativeIndicators.length > 0 && (
            <div className="text-amber-600 dark:text-amber-400">
              Risks: {winContent.negativeIndicators.join(' • ')}
            </div>
          )}
          {Array.isArray(winContent.missingInformation) && winContent.missingInformation.length > 0 && (
            <div className="text-slate-500 dark:text-slate-400">
              Missing: {winContent.missingInformation.join(' • ')}
            </div>
          )}
        </div>
      )}

      {actions.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300">Recommended Sales Actions</div>
          {actions.map((act) => (
            <div
              key={act.id}
              className="p-3 rounded-lg bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="space-y-0.5">
                <div className="font-semibold text-slate-900 dark:text-white">{act.title}</div>
                <div className="text-slate-500 dark:text-slate-400">{act.reason}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {act.status === 'PENDING' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleDecision(act.id, 'ACCEPT')}
                      disabled={loading !== null}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(act.id, 'DISMISS')}
                      disabled={loading !== null}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/50 disabled:opacity-50 transition-colors"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Dismiss
                    </button>
                  </>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                    {act.status}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
