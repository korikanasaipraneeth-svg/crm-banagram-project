import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { regionalApi } from '../../services/regionalApi';
import {
  Sparkles,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Building2,
  ArrowRight
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

export const RegionalAIInsightsPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const regionName = currentUser?.regionName || (currentUser as any)?.region || 'North America';

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadInsights = async () => {
    setIsLoading(true);
    try {
      const res = await regionalApi.getAIInsights(regionName, tenantId);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadInsights();
  }, [regionName, tenantId]);

  const insights = data?.insights || [];
  const ragMetadata = data?.ragContextMetadata || { organizationScoped: true, regionScoped: true, authorizedCollections: [] };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="purple" size="sm">Regional Explainable AI Engine</Badge>
            <span className="text-xs text-slate-400 font-mono">&bull; Region: {regionName}</span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
            AI Insights & Strategic Recommendations
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Autonomous anomaly detection, target pacing projections, and prescriptive recommendations strictly grounded in regional CRM telemetry.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadInsights}
          disabled={isLoading}
          icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
        >
          Re-Analyze Region
        </Button>
      </div>

      {/* RAG Context Security Banner (Section 53 & 54) */}
      <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-cyan-400 shrink-0" />
          <span>
            <strong>AI Context Governance:</strong> Strict regional isolation enforced. Only authorized documents and entities from <strong>{tenantId} &bull; {regionName}</strong> are retrievable.
          </span>
        </div>
        <Badge variant="purple" size="sm">
          ACL Verified
        </Badge>
      </div>

      {/* AI Cards Stack */}
      <div className="space-y-4">
        {insights.map((ins: any) => (
          <div
            key={ins.id}
            className="p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm hover:border-purple-500/40 transition-all relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-brand-blue via-purple-500 to-cyan-400" />

            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold text-purple-600 dark:text-cyan-400 uppercase tracking-wider">
                    {ins.category.replace(/_/g, ' ')}
                  </span>
                  <span className="text-slate-300">&bull;</span>
                  <span className="text-xs text-slate-500">{ins.affectedArea}</span>
                </div>
                <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                  {ins.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500">Confidence:</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold">
                  {(ins.confidence * 100).toFixed(0)}%
                </span>
              </div>
            </div>

            {/* Explanation & Data Grounding */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2 mb-4">
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {ins.explanation}
              </p>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-1 border-t border-slate-200/60 dark:border-slate-800">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Supporting Ground Truth:</span>
                <span className="font-mono text-brand-blue dark:text-cyan-400">{ins.supportingMetrics}</span>
              </div>
            </div>

            {/* Actionable Prescriptive Recommendation */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-brand-gold shrink-0" />
                <span className="font-bold text-slate-900 dark:text-white">Recommendation:</span>
                <span className="text-slate-600 dark:text-slate-300">{ins.recommendation}</span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">
                Source: {ins.source}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
