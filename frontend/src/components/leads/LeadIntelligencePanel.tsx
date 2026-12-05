import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ThumbsUp,
  ThumbsDown,
  Clock,
  Activity,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import { leadIntelligenceApi } from '../../services/phase4aApi';
import { appToast } from '../../context/ToastContext';

interface LeadIntelligencePanelProps {
  leadId: string;
}

export const LeadIntelligencePanel: React.FC<LeadIntelligencePanelProps> = ({ leadId }) => {
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [summaryUnavailable, setSummaryUnavailable] = useState<any>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await leadIntelligenceApi.getDashboard(leadId);
      setDashboard(res.data);
    } catch {
      setDashboard(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [leadId]);

  const handleGenerateSummary = async () => {
    setBusyAction('summary');
    setSummaryUnavailable(null);
    try {
      const res = await leadIntelligenceApi.generateSummary(leadId);
      if (res.data?.aiAvailable === false) {
        setSummaryUnavailable(res.data);
        appToast.info(res.data?.message || 'AI provider unavailable');
      } else {
        appToast.success('AI Lead Summary generated');
      }
      await load();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to generate summary');
    } finally {
      setBusyAction(null);
    }
  };

  const handleGenerateQualification = async () => {
    setBusyAction('qualification');
    try {
      await leadIntelligenceApi.generateQualification(leadId);
      appToast.success('Advisory qualification updated');
      await load();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to generate qualification');
    } finally {
      setBusyAction(null);
    }
  };

  const handleGenerateNba = async () => {
    setBusyAction('nba');
    try {
      await leadIntelligenceApi.generateNextBestActions(leadId);
      appToast.success('Next-best actions refreshed');
      await load();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to generate recommendations');
    } finally {
      setBusyAction(null);
    }
  };

  const handleNbaDecision = async (actionId: string, decision: 'ACCEPT' | 'DISMISS' | 'COMPLETE') => {
    setBusyAction(actionId);
    try {
      await leadIntelligenceApi.actOnAction(leadId, actionId, decision);
      appToast.success(decision === 'ACCEPT' ? 'Action accepted & activity scheduled' : `Action marked ${decision.toLowerCase()}`);
      await load();
    } catch (err: any) {
      appToast.error(err?.message || 'Action failed');
    } finally {
      setBusyAction(null);
    }
  };

  const [selectedFeedback, setSelectedFeedback] = useState<'HELPFUL' | 'NOT_HELPFUL' | 'INCORRECT' | 'MISSING_CONTEXT' | null>(null);

  const handleFeedback = async (rating: 'HELPFUL' | 'NOT_HELPFUL' | 'INCORRECT' | 'MISSING_CONTEXT') => {
    try {
      setSelectedFeedback(rating);
      await leadIntelligenceApi.submitFeedback(leadId, {
        insightId: dashboard?.summary?.id || dashboard?.qualification?.id,
        rating,
      });
      appToast.success('Feedback recorded');
      await load();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to record feedback');
    }
  };

  if (loading) {
    return (
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-500 flex items-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Lead Intelligence...
      </div>
    );
  }

  if (!dashboard) return null;

  const { engagement, summary, qualification, nextBestActions = [], history = [], sourceRefs = [] } = dashboard;
  const summaryContent = summary?.content;
  const qualContent = qualification?.content;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-500" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Lead Intelligence (Advisory)</h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleGenerateSummary}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${busyAction === 'summary' ? 'animate-spin' : ''}`} />
            {summary ? 'Regenerate Summary' : 'Generate Summary'}
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleGenerateQualification}
            className="px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            Assess Qualification
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleGenerateNba}
            className="px-2.5 py-1 text-xs font-medium rounded-md bg-cyan-600 hover:bg-cyan-500 text-white disabled:opacity-50"
          >
            Refresh Actions
          </button>
        </div>
      </div>

      {/* Engagement Intelligence */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
          <div className="text-slate-400">Frequency</div>
          <div className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1 mt-0.5">
            <Activity className="w-3.5 h-3.5 text-cyan-500" />
            {engagement?.interactionFrequency || 'NONE'} ({engagement?.totalInteractions || 0})
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
          <div className="text-slate-400">Last Interaction</div>
          <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
            {engagement?.daysSinceLastInteraction !== null && engagement?.daysSinceLastInteraction !== undefined
              ? `${engagement.daysSinceLastInteraction}d ago`
              : 'None recorded'}
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
          <div className="text-slate-400">Overdue Tasks</div>
          <div className={`font-semibold mt-0.5 ${engagement?.followUpOverdue ? 'text-rose-500' : 'text-emerald-600'}`}>
            {engagement?.overdueTaskCount || 0} overdue
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
          <div className="text-slate-400">Unanswered Emails</div>
          <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
            {engagement?.unansweredCustomerMessages || 0}
          </div>
        </div>
      </div>

      {/* AI Unavailable Fallback Notice */}
      {summaryUnavailable && (
        <div
          className={`p-3 rounded-lg border text-xs space-y-1 ${
            summaryUnavailable.errorCategory === 'CREDENTIALS_NOT_CONFIGURED'
              ? 'border-cyan-200 dark:border-cyan-800 bg-cyan-50/70 dark:bg-cyan-950/30'
              : 'border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30'
          }`}
        >
          <div
            className={`font-semibold flex items-center gap-1.5 ${
              summaryUnavailable.errorCategory === 'CREDENTIALS_NOT_CONFIGURED'
                ? 'text-cyan-800 dark:text-cyan-200'
                : 'text-amber-800 dark:text-amber-200'
            }`}
          >
            {summaryUnavailable.errorCategory === 'CREDENTIALS_NOT_CONFIGURED' ? (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                CRM Lead Intelligence Summary
              </>
            ) : (
              <>
                <AlertTriangle className="w-3.5 h-3.5" />
                External AI Summary Unavailable ({summaryUnavailable.errorCategory})
              </>
            )}
          </div>
          {summaryUnavailable.errorCategory !== 'CREDENTIALS_NOT_CONFIGURED' && (
            <p className="text-amber-700 dark:text-amber-300">{summaryUnavailable.message}</p>
          )}
          {Array.isArray(summaryUnavailable.recordedFacts) && (
            <ul className="list-disc pl-4 text-slate-700 dark:text-slate-300 space-y-0.5">
              {summaryUnavailable.recordedFacts.map((f: string, i: number) => <li key={i}>{f}</li>)}
            </ul>
          )}
        </div>
      )}

      {/* AI Summary */}
      {summaryContent && (
        <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-900 dark:text-white">AI Lead Summary</span>
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3" /> {new Date(summary.generated_at).toLocaleString()}
            </span>
          </div>
          <p className="text-slate-700 dark:text-slate-300">{summaryContent.leadOverview}</p>
          {summaryContent.customerRequirements && (
            <div><span className="font-semibold">Requirements:</span> {summaryContent.customerRequirements}</div>
          )}
          {summaryContent.suggestedNextAction && (
            <div><span className="font-semibold">Suggested Next Action:</span> {summaryContent.suggestedNextAction}</div>
          )}
          {Array.isArray(summaryContent.recordedFacts) && summaryContent.recordedFacts.length > 0 && (
            <div className="pt-1">
              <span className="font-semibold text-slate-500">Recorded Facts:</span>
              <ul className="list-disc pl-4 text-slate-600 dark:text-slate-400">
                {summaryContent.recordedFacts.map((f: string, i: number) => <li key={i}>{f}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Advisory Qualification */}
      {qualContent && (
        <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-cyan-500" /> Qualification Assessment (Advisory)
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                Number(qualContent.confidence || 0) >= 0.7
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                  : Number(qualContent.confidence || 0) >= 0.4
                  ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                  : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
              }`}
            >
              Confidence: {Math.round(Number(qualContent.confidence || 0) * 100)}%
            </span>
          </div>
          <p className="text-slate-700 dark:text-slate-300">{qualContent.assessment}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <div className="font-semibold text-emerald-600">Positive Signals</div>
              <ul className="list-disc pl-4 text-slate-600 dark:text-slate-400">
                {(qualContent.positiveSignals || []).map((s: string, i: number) => <li key={i}>{s}</li>)}
              </ul>
            </div>
            <div>
              <div className="font-semibold text-amber-600">Missing Info / Risks</div>
              <ul className="list-disc pl-4 text-slate-600 dark:text-slate-400">
                {[...(qualContent.missingInformation || []), ...(qualContent.potentialRisks || [])].map((s: string, i: number) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Next-Best Actions */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Next-Best Actions</div>
        {nextBestActions.length === 0 ? (
          <p className="text-xs text-slate-400">No recommendations yet. Click "Refresh Actions" to evaluate lead signals.</p>
        ) : (
          <div className="space-y-2">
            {nextBestActions.map((act: any) => (
              <div
                key={act.id}
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>{act.title}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">{act.priority}</span>
                    <span className="text-[10px] text-slate-400">{act.status}</span>
                  </div>
                  <div className="text-slate-500">{act.reason}</div>
                </div>
                {act.status === 'PENDING' && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyAction === act.id}
                      onClick={() => handleNbaDecision(act.id, 'ACCEPT')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white"
                    >
                      <CheckCircle2 className="w-3 h-3" /> Accept
                    </button>
                    <button
                      type="button"
                      disabled={busyAction === act.id}
                      onClick={() => handleNbaDecision(act.id, 'DISMISS')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    >
                      <XCircle className="w-3 h-3" /> Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Feedback & Evidence Footer */}
      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <div>
          Sources: {sourceRefs.length} • Executions: {history.length}
        </div>
        <div className="flex items-center gap-1.5">
          <span>Feedback:</span>
          <button
            type="button"
            onClick={() => handleFeedback('HELPFUL')}
            aria-pressed={selectedFeedback === 'HELPFUL'}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border transition-colors ${
              selectedFeedback === 'HELPFUL'
                ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-semibold'
                : 'border-slate-200 dark:border-slate-700 hover:text-emerald-600'
            }`}
          >
            <ThumbsUp className="w-3 h-3" /> Helpful
          </button>
          <button
            type="button"
            onClick={() => handleFeedback('NOT_HELPFUL')}
            aria-pressed={selectedFeedback === 'NOT_HELPFUL'}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border transition-colors ${
              selectedFeedback === 'NOT_HELPFUL'
                ? 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300 font-semibold'
                : 'border-slate-200 dark:border-slate-700 hover:text-rose-600'
            }`}
          >
            <ThumbsDown className="w-3 h-3" /> Not Helpful
          </button>
          <button
            type="button"
            onClick={() => handleFeedback('INCORRECT')}
            aria-pressed={selectedFeedback === 'INCORRECT'}
            className={`px-2 py-0.5 rounded border transition-colors ${
              selectedFeedback === 'INCORRECT'
                ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300 font-semibold'
                : 'border-slate-200 dark:border-slate-700 hover:text-amber-600'
            }`}
          >
            Incorrect
          </button>
        </div>
      </div>
    </div>
  );
};
