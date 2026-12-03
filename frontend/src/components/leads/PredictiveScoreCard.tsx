import React, { useEffect, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { leadScoringApi } from '../../services/phase3bApi';
import { Badge } from '../common/Badge';

interface PredictiveScoreCardProps {
  leadId: string;
}

export const PredictiveScoreCard: React.FC<PredictiveScoreCardProps> = ({ leadId }) => {
  const [data, setData] = useState<{
    probability: number;
    confidence: 'High' | 'Medium' | 'Low';
    sampleSize: number;
    factors: Array<{
      variable: string;
      value: string;
      wonCount: number;
      lostCount: number;
      winRatePct: number;
      impact: 'positive' | 'negative' | 'neutral';
    }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    leadScoringApi
      .getPredictive(leadId)
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch(() => {
        if (active) setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [leadId]);

  if (loading || !data) return null;

  const badgeVariant =
    data.confidence === 'High' ? 'success' : data.confidence === 'Medium' ? 'warning' : 'neutral';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-4 space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
          <TrendingUp className="w-4 h-4 text-brand-blue" />
          <span>Predictive Win Probability</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={badgeVariant} size="sm">
            {data.confidence} Confidence ({data.sampleSize} historical)
          </Badge>
          <span className="font-extrabold text-sm text-brand-blue dark:text-cyan-400">
            {data.probability}%
          </span>
        </div>
      </div>

      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full rounded-full bg-brand-blue transition-all"
          style={{ width: `${Math.min(100, Math.max(0, data.probability))}%` }}
        />
      </div>

      {data.factors.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {data.factors.map((f) => (
            <span
              key={`${f.variable}:${f.value}`}
              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                f.impact === 'positive'
                  ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
                  : f.impact === 'negative'
                  ? 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {f.variable}: {f.value} ({f.winRatePct}% win)
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
