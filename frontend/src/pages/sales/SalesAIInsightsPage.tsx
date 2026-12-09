import React, { useState, useEffect } from 'react';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  Sparkles,
  RefreshCw,
  AlertTriangle,
  TrendingDown,
  CheckCircle2,
  BrainCircuit,
  ArrowRight,
  CheckCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { SalesIntelligenceDashboard } from '../../components/sales/SalesIntelligenceDashboard';

export const SalesAIInsightsPage: React.FC = () => {
  const [insights, setInsights] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const loadInsights = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getAIInsights();
      setInsights(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInsights();
  }, []);

  const exportExcel = () => {
    if (!insights) return;
    const headers = ['Type', 'Action / Risk Item', 'Priority / Score', 'Target Record', 'Explanation'];
    const rows: (string | number)[][] = [];

    (insights.nextBestActions || []).forEach((nba: any) => {
      rows.push(['Next Best Action', nba.title, nba.priority, nba.relatedRecord, nba.reason]);
    });

    (insights.dealRisks || []).forEach((r: any) => {
      rows.push(['Deal Risk Telemetry', r.title, `${r.riskScore}/100`, r.dealId, r.signals]);
    });

    (insights.churnSignals || []).forEach((c: any) => {
      rows.push(['Account Churn Warning', c.name, `$${c.arr?.toLocaleString()} ARR`, c.customerId, c.reason]);
    });

    exportToExcel('AI_Sales_Intelligence_Report.xlsx', headers, rows);
  };

  const exportPdf = () => {
    if (!insights) return;
    const headers = ['Category', 'Item Title', 'Score / Priority', 'Recommendation / Explanation'];
    const rows: (string | number)[][] = [];

    (insights.nextBestActions || []).forEach((nba: any) => {
      rows.push(['Next Best Action', nba.title, nba.priority, nba.reason]);
    });

    (insights.dealRisks || []).forEach((r: any) => {
      rows.push(['Deal Risk', r.title, `${r.riskScore}/100 Risk`, r.recommendedAction]);
    });

    (insights.churnSignals || []).forEach((c: any) => {
      rows.push(['Account Churn', c.name, `$${c.arr?.toLocaleString()} ARR`, c.recommendedAction]);
    });

    exportToPdf('AI Sales Intelligence & Decision Engine Report', 'Explainable lead scoring, risk telemetry, and next-best-actions audit', headers, rows, 'AI_Sales_Intelligence_Report.pdf');
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-left relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700 text-xs flex items-center gap-2 animate-bounce">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="ai" size="sm">Autonomous Intelligence</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            AI Sales Intelligence & Decision Engine
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Explainable lead scoring algorithms, contract churn signals, stagnation risk detection, and next-best-action guidance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              showToast('Running AI Inference re-evaluation across active deals...');
              loadInsights();
            }}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Run AI Inference
          </Button>
        </div>
      </div>

      {/* Next-Best-Action Cards */}
      <div className="space-y-3">
        <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-400" />
          Recommended Next-Best-Actions (NBA)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights?.nextBestActions?.map((nba: any) => (
            <div
              key={nba.id}
              className="p-5 rounded-2xl bg-gradient-to-r from-blue-600/5 via-purple-600/5 to-cyan-500/5 border border-purple-500/30 space-y-3 text-xs shadow-sm"
            >
              <div className="flex items-center justify-between">
                <Badge variant="ai" size="sm">{nba.type}</Badge>
                <Badge variant={nba.priority === 'CRITICAL' ? 'rose' : 'amber'} size="sm">
                  {nba.priority}
                </Badge>
              </div>

              <div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">{nba.title}</h4>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{nba.reason}</p>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-400 font-mono text-[11px]">Target: {nba.relatedRecord}</span>
                <Link
                  to={(() => {
                    const type = (nba.type || '').toUpperCase();
                    const rec = (nba.relatedRecord || '').toUpperCase();
                    if (type === 'DISCOUNT_APPROVAL' || rec.startsWith('QT-')) return '/app/sales/quotations';
                    if (type === 'LEAD_ASSIGNMENT' || rec.startsWith('LEAD-')) return '/app/sales/leads';
                    if (type === 'FOLLOWUP' || rec.startsWith('FLW-')) return '/app/sales/followups';
                    if (type === 'PIPELINE_BOTTLENECK') return '/app/sales/pipeline';
                    return '/app/sales/deals';
                  })()}
                >
                  <Button variant="primary" size="sm" icon={<ArrowRight className="w-3 h-3" />}>
                    Execute Action
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Deal Risk Detection & Churn Signals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Deal Risk */}
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 space-y-4 text-xs shadow-sm">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500" />
            Deal-Risk Telemetry
          </h3>
          <div className="space-y-3">
            {insights?.dealRisks?.map((risk: any) => (
              <div key={risk.dealId} className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900 dark:text-white">{risk.title}</span>
                  <span className="font-extrabold text-rose-500 font-mono text-sm">{risk.riskScore}/100</span>
                </div>
                <div className="text-[11px] text-slate-500 font-mono">{risk.signals}</div>
                <div className="text-slate-700 dark:text-slate-300 font-medium">{risk.recommendedAction}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Churn Signals */}
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 space-y-4 text-xs shadow-sm">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-amber-500" />
            Account Churn Warning Signals
          </h3>
          <div className="space-y-3">
            {insights?.churnSignals?.map((churn: any) => (
              <div key={churn.customerId} className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900 dark:text-white">{churn.name}</span>
                  <span className="font-extrabold text-amber-500 font-mono">${churn.arr?.toLocaleString()} ARR</span>
                </div>
                <div className="text-slate-600 dark:text-slate-300">{churn.reason}</div>
                <div className="text-[11px] text-brand-blue dark:text-cyan-400 font-semibold">{churn.recommendedAction}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Lead Scoring Breakdown */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 space-y-4 text-xs shadow-sm">
        <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
          <BrainCircuit className="w-4 h-4 text-cyan-400" />
          Explainable AI Lead Scoring Factor Weights
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights?.leadScores?.map((ls: any) => (
            <div key={ls.leadId} className="p-4 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-900 dark:text-white text-sm">{ls.name}</span>
                <span className="font-extrabold text-cyan-500 text-sm">{ls.score}/100 Score</span>
              </div>
              <p className="text-slate-500">{ls.explanation}</p>
              <div className="grid grid-cols-5 gap-2 pt-1 font-mono text-[10px] text-center">
                <div className="p-1 rounded bg-slate-100 dark:bg-slate-800">Budget: {ls.factors?.budget}</div>
                <div className="p-1 rounded bg-slate-100 dark:bg-slate-800">Need: {ls.factors?.need}</div>
                <div className="p-1 rounded bg-slate-100 dark:bg-slate-800">Time: {ls.factors?.timeline}</div>
                <div className="p-1 rounded bg-slate-100 dark:bg-slate-800">Engage: {ls.factors?.engagement}</div>
                <div className="p-1 rounded bg-slate-100 dark:bg-slate-800">Auth: {ls.factors?.authority}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* Phase 4C Sales Intelligence */}
      <SalesIntelligenceDashboard />
    </div>
  );
};
