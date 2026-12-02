import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Calendar,
  TrendingUp,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Briefcase,
} from 'lucide-react';
import { customerSuccessApi } from '../../services/phase5Api';

interface CustomerSuccessPanelProps {
  customerId: string;
}

const HEALTH_BADGE: Record<string, string> = {
  HEALTHY: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  NEEDS_ATTENTION: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  AT_RISK: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  INSUFFICIENT_DATA: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20',
};

export const CustomerSuccessPanel: React.FC<CustomerSuccessPanelProps> = ({ customerId }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sectionError, setSectionError] = useState<string | null>(null);

  const loadOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await customerSuccessApi.getSuccessOverview(customerId);
      setData(res.data);
    } catch (e: any) {
      setError(e?.message || 'Failed to load Customer Success overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [customerId]);

  const runAction = async (key: string, fn: () => Promise<any>) => {
    setBusyAction(key);
    setSectionError(null);
    try {
      await fn();
      await loadOverview();
    } catch (e: any) {
      setSectionError(e?.message || 'Action failed.');
    } finally {
      setBusyAction(null);
    }
  };

  if (loading) {
    return (
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-card-dark text-xs text-slate-500">
        Loading Customer Success intelligence...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-5 rounded-2xl border border-rose-500/30 bg-rose-500/5 text-xs text-rose-600 dark:text-rose-400 flex items-center justify-between gap-3">
        <span>{error}</span>
        <button type="button" onClick={loadOverview} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold">
          Retry
        </button>
      </div>
    );
  }

  const ov = data?.overview || {};
  const health = ov.health || {};
  const risk = ov.retentionRisk || {};
  const eng = ov.engagement || {};
  const sat = data?.satisfaction;
  const themes = data?.complaintThemes?.themes || [];
  const trends = data?.trends || {};
  const renewals = data?.renewals || [];
  const retentionActions = data?.retentionActions || [];
  const growth = data?.growthOpportunities || [];
  const actions = data?.successActions || [];

  return (
    <div className="space-y-6" data-testid="customer-success-panel">
      {/* Section 1: Customer Overview */}
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-card-dark space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand-blue dark:text-cyan-400" />
              Customer Success Overview
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Deterministic account health, retention risk evidence, engagement recency, and renewals.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => runAction('health', () => customerSuccessApi.assessHealth(customerId))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-brand-blue text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'health' ? 'animate-spin' : ''}`} />
              Assess Health
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => runAction('ret', () => customerSuccessApi.assessRetentionActions(customerId))}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              Refresh Actions
            </button>
          </div>
        </div>

        {sectionError && (
          <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400">
            {sectionError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="text-slate-500">Account Health</div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-lg font-extrabold font-mono text-slate-900 dark:text-white">
                {health.score !== null && health.score !== undefined ? `${health.score}/100` : 'N/A'}
              </span>
              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${HEALTH_BADGE[health.category] || HEALTH_BADGE.INSUFFICIENT_DATA}`}>
                {health.category || 'INSUFFICIENT_DATA'}
              </span>
            </div>
            <div className="text-[11px] text-slate-400">Sufficiency: {health.dataSufficiency || 'INSUFFICIENT_DATA'}</div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="text-slate-500">Retention Risk</div>
            <div className="text-lg font-extrabold font-mono text-slate-900 dark:text-white">
              {risk.category || 'INSUFFICIENT_DATA'}
            </div>
            <div className="text-[11px] text-slate-400">
              {(risk.indicators || []).length} flagged indicator(s)
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="text-slate-500">Last Meaningful Interaction</div>
            <div className="text-sm font-bold font-mono text-slate-900 dark:text-white">
              {eng.lastMeaningfulInteractionAt ? String(eng.lastMeaningfulInteractionAt).slice(0, 10) : 'None recorded'}
            </div>
            <div className="text-[11px] text-slate-400">
              Overdue tasks: {eng.overdueActivitiesCount ?? 0}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="text-slate-500">Renewals</div>
            <div className="text-sm font-bold font-mono text-slate-900 dark:text-white">
              {ov.renewals?.nextRenewalDate || (renewals.length === 0 ? 'None tracked' : `${renewals.length} record(s)`)}
            </div>
            <div className="text-[11px] text-slate-400">
              Overdue: {ov.renewals?.overdueRenewalsCount ?? 0} • At Risk: {ov.renewals?.atRiskRenewalsCount ?? 0}
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300">{health.explanation}</p>
      </div>

      {/* Section 2: Recommended Retention Actions */}
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-card-dark space-y-3 text-xs">
        <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          Recommended Retention Actions
        </h4>
        {retentionActions.length === 0 ? (
          <div className="text-slate-500 dark:text-slate-400">No active retention recommendations. Click &quot;Refresh Actions&quot; to evaluate current signals.</div>
        ) : (
          <div className="space-y-2">
            {retentionActions.map((rec: any) => (
              <div key={rec.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-900 dark:text-white">
                    {rec.title} <span className="ml-1 text-[10px] font-mono text-slate-400">[{rec.priority} • {rec.status}]</span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-400">{rec.reason}</div>
                </div>
                {rec.status === 'OPEN' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        runAction(rec.id, () =>
                          customerSuccessApi.createSuccessAction(customerId, {
                            title: rec.title,
                            description: rec.reason,
                            priority: rec.priority === 'HIGH' ? 'high' : 'normal',
                            recommendationId: rec.id,
                          })
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Convert to Action
                    </button>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        runAction(rec.id, () =>
                          customerSuccessApi.updateRetentionAction(rec.id, { status: 'DISMISSED', dismissReason: 'Dismissed in Customer 360' })
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 3 & 4: Renewals & Satisfaction/Complaints */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-card-dark space-y-3">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-brand-blue dark:text-cyan-400" />
            Renewal Management
          </h4>
          {renewals.length === 0 ? (
            <div className="text-slate-500 dark:text-slate-400">No renewal records found.</div>
          ) : (
            <div className="space-y-2">
              {renewals.map((r: any) => (
                <div key={r.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{r.renewal_name}</div>
                    <div className="text-slate-500">Due: {String(r.renewal_date).slice(0, 10)} • {r.status}</div>
                  </div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white">
                    {r.currency || 'USD'} {Number(r.contract_value || 0).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-card-dark space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-brand-blue dark:text-cyan-400" />
              Satisfaction &amp; Complaint Themes
            </h4>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => runAction('sat', () => customerSuccessApi.assessSatisfaction(customerId))}
              className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-600 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              Assess Satisfaction
            </button>
          </div>
          {!sat ? (
            <div className="text-slate-500 dark:text-slate-400">No satisfaction assessment recorded yet.</div>
          ) : sat.assessment_status === 'UNAVAILABLE' ? (
            <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300">
              AI assessment unavailable because provider credentials are not configured.
            </div>
          ) : (
            <div className="space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">
                Sentiment: {sat.sentiment_category || sat.assessment_status}
              </div>
              <p className="text-slate-600 dark:text-slate-300">{sat.summary}</p>
            </div>
          )}
          <div className="text-slate-500">Trend: <span className="font-semibold text-slate-800 dark:text-slate-200">{trends.trendStatus || 'INSUFFICIENT_DATA'}</span></div>
          {themes.length === 0 ? (
            <div className="text-slate-400">No recurring complaint themes identified.</div>
          ) : (
            <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
              {themes.map((t: any) => (
                <li key={t.themeKey}>
                  <span className="font-semibold">{t.theme}</span> ({t.occurrenceCount} records, {t.openCount} open)
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Section 5 & 6: Growth Opportunities & Action History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-card-dark space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              Growth Opportunities
            </h4>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => runAction('growth', () => customerSuccessApi.assessGrowthOpportunities(customerId))}
              className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-600 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              Evaluate Growth
            </button>
          </div>
          {growth.length === 0 ? (
            <div className="text-slate-500 dark:text-slate-400">No verified growth opportunities available.</div>
          ) : (
            <div className="space-y-2">
              {growth.map((g: any) => (
                <div key={g.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">{g.opportunity_type} {g.product_name ? `— ${g.product_name}` : ''}</span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                      {g.potential_value !== null && g.potential_value !== undefined ? `$${Number(g.potential_value).toLocaleString()}` : g.status}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400">{g.explanation}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-card-dark space-y-3">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-brand-blue dark:text-cyan-400" />
            Customer Success Action History
          </h4>
          {actions.length === 0 ? (
            <div className="text-slate-500 dark:text-slate-400">No Customer Success actions logged yet.</div>
          ) : (
            <div className="space-y-2">
              {actions.map((a: any) => (
                <div key={a.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{a.summary}</div>
                    <div className="text-slate-500">
                      Owner: {a.assigned_to_name || a.assigned_to_id} • Status: {a.status}
                    </div>
                  </div>
                  {a.status !== 'completed' && a.status !== 'cancelled' && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        runAction(a.id, () =>
                          customerSuccessApi.updateSuccessAction(a.id, { status: 'completed', resolutionNotes: 'Completed in Customer 360' })
                        )
                      }
                      className="px-2.5 py-1 rounded-md bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50"
                    >
                      Complete
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
