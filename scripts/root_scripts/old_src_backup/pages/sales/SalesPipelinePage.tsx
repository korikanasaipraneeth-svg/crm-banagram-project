import React, { useState, useEffect } from 'react';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  Layers,
  AlertTriangle,
  RefreshCw,
  DollarSign,
  TrendingUp,
  Clock,
  ArrowRight,
  ShieldAlert,
  CheckCircle
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const SalesPipelinePage: React.FC = () => {
  const [pipelineData, setPipelineData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const loadPipeline = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getPipeline();
      setPipelineData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPipeline();
  }, []);

  const handleMoveStage = async (dealId: string, targetStage: string) => {
    try {
      await salesApi.updateDealStage(dealId, targetStage);
      showToast(`Deal advanced to ${targetStage} stage`);
      loadPipeline();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const stages = pipelineData?.stages || [];
  const bottlenecks = pipelineData?.bottlenecks || [];

  const exportExcel = () => {
    const headers = ['Stage', 'Deal Title', 'Customer', 'Owner Rep', 'Value ($)', 'Risk Score', 'Aging (Days)'];
    const rows: (string | number)[][] = [];

    stages.forEach((stg: any) => {
      (stg.deals || []).forEach((d: any) => {
        rows.push([
          stg.stage,
          d.title,
          d.customer,
          d.owner,
          d.value,
          d.riskScore || 0,
          stg.agingDaysAverage || 0
        ]);
      });
    });

    exportToExcel('Sales_Pipeline_Kanban_Report.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Stage', 'Title', 'Customer', 'Rep', 'Value ($)', 'Risk'];
    const rows: (string | number)[][] = [];

    stages.forEach((stg: any) => {
      (stg.deals || []).forEach((d: any) => {
        rows.push([
          stg.stage,
          d.title,
          d.customer,
          d.owner,
          `$${d.value?.toLocaleString()}`,
          d.riskScore || 'Low'
        ]);
      });
    });

    exportToPdf('Visual Sales Pipeline & Telemetry Report', 'Stage velocity and deal pipeline audit', headers, rows, 'Sales_Pipeline_Report.pdf');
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
            <Badge variant="blue" size="sm">Pipeline Flow</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Visual Sales Pipeline & Bottleneck Telemetry
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Stage velocity, stagnation detection, proposal conversion funnels, and executive manager interventions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadPipeline} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh Pipeline
          </Button>
        </div>
      </div>

      {/* Bottlenecks Warning Banner if active */}
      {bottlenecks.length > 0 && (
        <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3.5 shadow-sm">
          <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-500 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="text-xs space-y-1">
            <h4 className="font-bold text-slate-900 dark:text-white">
              Pipeline Bottleneck Flagged in {bottlenecks[0].stage} Stage
            </h4>
            <p className="text-slate-600 dark:text-slate-300">{bottlenecks[0].description}</p>
            <p className="text-brand-blue dark:text-cyan-400 font-semibold">{bottlenecks[0].recommendation}</p>
          </div>
        </div>
      )}

      {/* Kanban Board Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {loading ? (
          <div className="col-span-5 p-12 text-center text-xs text-slate-400">Loading pipeline stages...</div>
        ) : (
          stages.map((stg: any) => {
            const isStagnant = stg.bottleneckRisk === 'HIGH';

            return (
              <div
                key={stg.stage}
                className="rounded-2xl border border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark/60 p-4 space-y-3 flex flex-col min-h-[500px] shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-border-dark pb-2.5">
                  <div>
                    <h3 className="font-extrabold text-xs text-slate-900 dark:text-white uppercase tracking-wider">
                      {stg.stage}
                    </h3>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      Avg Aging: {stg.agingDaysAverage}d
                    </div>
                  </div>
                  <Badge variant={isStagnant ? 'rose' : 'blue'} size="sm">
                    {stg.count}
                  </Badge>
                </div>

                <div className="text-[11px] font-bold font-mono text-slate-700 dark:text-slate-300">
                  ${stg.totalValue?.toLocaleString()} Total
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto">
                  {stg.deals?.map((deal: any) => (
                    <div
                      key={deal.id}
                      className={`p-3.5 rounded-2xl bg-white dark:bg-surface-dark border shadow-sm space-y-2 text-xs transition-all ${
                        deal.riskScore > 50
                          ? 'border-rose-500/50 bg-rose-500/[0.02]'
                          : 'border-slate-200 dark:border-border-dark hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="font-bold text-slate-900 dark:text-white">{deal.title}</div>
                      <div className="text-[11px] text-slate-500">{deal.customer}</div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="font-extrabold font-mono text-slate-900 dark:text-white text-xs">
                          ${deal.value?.toLocaleString()}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">{deal.owner}</span>
                      </div>

                      {deal.riskScore > 50 && (
                        <div className="text-[10px] text-rose-500 font-bold flex items-center gap-1 bg-rose-500/10 px-2 py-0.5 rounded-md">
                          <AlertTriangle className="w-3 h-3" /> Risk: {deal.riskScore}/100
                        </div>
                      )}

                      {stg.stage === 'Proposal' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="w-full text-[11px]"
                          onClick={() => handleMoveStage(deal.id, 'Negotiation')}
                        >
                          Advance to Negotiation
                        </Button>
                      )}

                      {stg.stage === 'Negotiation' && (
                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full text-[11px]"
                          onClick={() => handleMoveStage(deal.id, 'Closed Won')}
                        >
                          Mark Closed Won
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
