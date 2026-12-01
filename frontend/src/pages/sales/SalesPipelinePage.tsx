import React, { useState, useEffect } from 'react';
import { salesApi, subscribeToSalesEvents } from '../../services/salesApi';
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
  CheckCircle,
  GripVertical,
  XCircle
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const SalesPipelinePage: React.FC = () => {
  const [pipelineData, setPipelineData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const [draggedDeal, setDraggedDeal] = useState<{ id: string; currentStage: string } | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);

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
    const unsubscribe = subscribeToSalesEvents('Enterprise Sales', (event) => {
      loadPipeline();
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const handleMoveStage = async (dealId: string, currentStage: string, targetStage: string) => {
    if (currentStage === targetStage) return;
    setTransitionError(null);
    try {
      await salesApi.updateDealStage(dealId, targetStage);
      showToast(`Deal moved from ${currentStage} to ${targetStage}`);
      await loadPipeline();
    } catch (err: any) {
      setTransitionError(`Transition error: ${err.message}`);
      setTimeout(() => setTransitionError(null), 5000);
    }
  };

  const handleDragStart = (e: React.DragEvent, dealId: string, currentStage: string) => {
    setDraggedDeal({ id: dealId, currentStage });
    e.dataTransfer.setData('application/json', JSON.stringify({ id: dealId, currentStage }));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, stageName: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStage !== stageName) {
      setDragOverStage(stageName);
    }
  };

  const handleDragLeave = (e: React.DragEvent, stageName: string) => {
    if (dragOverStage === stageName) {
      setDragOverStage(null);
    }
  };

  const handleDrop = (e: React.DragEvent, targetStage: string) => {
    e.preventDefault();
    setDragOverStage(null);
    try {
      const dataStr = e.dataTransfer.getData('application/json');
      const data = dataStr ? JSON.parse(dataStr) : draggedDeal;
      if (data && data.id) {
        handleMoveStage(data.id, data.currentStage, targetStage);
      }
    } catch (err) {
      console.error('Drag drop parse error', err);
    } finally {
      setDraggedDeal(null);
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
            Visual Sales Pipeline & Delay and Jam Telemetry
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

      {/* Transition Validation Error Alert */}
      {transitionError && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between text-xs text-rose-600 dark:text-rose-400">
          <div className="flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span className="font-semibold">{transitionError}</span>
          </div>
          <button onClick={() => setTransitionError(null)} className="font-bold hover:underline">Dismiss</button>
        </div>
      )}

      {/* Bottlenecks Warning Banner if active */}
      {bottlenecks.length > 0 && (
        <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3.5 shadow-sm">
          <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-500 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="text-xs space-y-1">
            <h4 className="font-bold text-slate-900 dark:text-white">
              Pipeline Delay and Jam Flagged in {bottlenecks[0].stage} Stage
            </h4>
            <p className="text-slate-600 dark:text-slate-300">{bottlenecks[0].description}</p>
            <p className="text-brand-blue dark:text-cyan-400 font-semibold">{bottlenecks[0].recommendation}</p>
          </div>
        </div>
      )}

      {/* Kanban Board Columns */}
      <div className="flex gap-4 overflow-x-auto pb-6 custom-scrollbar">
        {loading ? (
          <div className="w-full p-12 text-center text-xs text-slate-400">Loading pipeline stages...</div>
        ) : (
          stages.map((stg: any) => {
            const isStagnant = stg.bottleneckRisk === 'HIGH';
            const isDragTarget = dragOverStage === stg.stage;

            return (
              <div
                key={stg.stage}
                onDragOver={(e) => handleDragOver(e, stg.stage)}
                onDragLeave={(e) => handleDragLeave(e, stg.stage)}
                onDrop={(e) => handleDrop(e, stg.stage)}
                className={`w-[300px] shrink-0 rounded-2xl border transition-all p-4 space-y-3 flex flex-col min-h-[540px] shadow-sm ${
                  isDragTarget
                    ? 'border-brand-blue bg-blue-50/50 dark:bg-blue-950/20 ring-2 ring-brand-blue/30'
                    : 'border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark/60'
                }`}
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

                <div className="space-y-3 flex-1 overflow-y-auto custom-scrollbar pr-1">
                  {stg.deals?.length === 0 && (
                    <div className="h-32 border-2 border-dashed border-slate-200 dark:border-border-dark rounded-xl flex items-center justify-center text-[11px] text-slate-400">
                      Drop deals here
                    </div>
                  )}
                  {stg.deals?.map((deal: any) => (
                    <div
                      key={deal.id}
                      draggable={true}
                      onDragStart={(e) => handleDragStart(e, deal.id, stg.stage)}
                      className={`p-3.5 rounded-2xl bg-white dark:bg-surface-dark border shadow-sm space-y-2 text-xs transition-all cursor-grab active:cursor-grabbing hover:shadow-md ${
                        deal.riskScore > 50
                          ? 'border-rose-500/50 bg-rose-500/[0.02]'
                          : 'border-slate-200 dark:border-border-dark hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <div className="font-bold text-slate-900 dark:text-white line-clamp-1">{deal.title}</div>
                        <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </div>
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
                          onClick={() => handleMoveStage(deal.id, stg.stage, 'Negotiation')}
                        >
                          Advance to Negotiation
                        </Button>
                      )}

                      {stg.stage === 'Negotiation' && (
                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full text-[11px]"
                          onClick={() => handleMoveStage(deal.id, stg.stage, 'Contract')}
                        >
                          Advance to Contract
                        </Button>
                      )}

                      {stg.stage === 'Contract' && (
                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full text-[11px]"
                          onClick={() => handleMoveStage(deal.id, stg.stage, 'Closed Won')}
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
