import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { executiveApi, ExecPipelineStage, ExecOpportunity } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { DollarSign, Briefcase, RefreshCw, AlertCircle, ArrowRight, Plus, Target, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const ExecutivePipelinePage: React.FC = () => {
  const { currentUser } = useAuth();
  const [pipeline, setPipeline] = useState<{ stages: ExecPipelineStage[]; totalActiveValue: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [liveSynced, setLiveSynced] = useState(false);

  const loadPipeline = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getPipeline();
      if (data) {
        const rawStages = Array.isArray(data.stages) ? data.stages : [];
        const sanitizedStages = rawStages.map((st: any) => {
          const opps = (st.opportunities || []).map((o: any) => ({
            ...o,
            value: Number(o.value || 0),
            probability: Number(o.probability || 50),
          }));
          return {
            ...st,
            opportunities: opps,
            totalValue: opps.reduce((sum: number, o: any) => sum + Number(o.value || 0), 0),
          };
        });
        const computedActive = sanitizedStages
          .filter((s: any) => s.name !== 'Closed Won' && s.name !== 'Closed Lost')
          .reduce((sum: number, s: any) => sum + (s.totalValue || 0), 0);
        const finalActive = typeof data.totalActiveValue === 'number' && !isNaN(data.totalActiveValue)
          ? data.totalActiveValue
          : computedActive;
        setPipeline({
          stages: sanitizedStages,
          totalActiveValue: Number(finalActive || computedActive || 0),
        });
      }
    } catch (err) {
      console.error('Failed to load pipeline', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPipeline();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      if (['deal:updated', 'lead:converted'].includes(event)) {
        loadPipeline();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    if (!pipeline) return;
    const headers = ['Stage Name', 'Stage Value ($)', 'Customer', 'Opportunity Name', 'Opportunity Value ($)', 'Probability (%)', 'Expected Close', 'Days In Stage'];
    const rows: (string | number)[][] = [];
    (pipeline.stages || []).forEach(st => {
      (st.opportunities || []).forEach(opp => {
        rows.push([st.name || 'Unknown', st.totalValue || 0, opp.customer || 'Unknown', opp.name || 'Untitled', opp.value || 0, opp.probability || 0, opp.expectedClose || 'TBD', opp.daysInStage || 0]);
      });
    });
    exportToExcel('Executive_Pipeline_Kanban.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    if (!pipeline) return;
    const headers = ['Stage', 'Customer', 'Opportunity', 'Value', 'Prob (%)'];
    const rows: (string | number)[][] = [];
    (pipeline.stages || []).forEach(st => {
      (st.opportunities || []).forEach(opp => {
        rows.push([st.name || 'Unknown', opp.customer || 'Unknown', opp.name || 'Untitled', `$${(opp.value || 0).toLocaleString()}`, `${opp.probability || 0}%`]);
      });
    });
    exportToPdf('Executive Sales Pipeline Kanban', `Total Pipeline Capital: $${(pipeline.totalActiveValue || 0).toLocaleString()}`, headers, rows, 'Executive_Pipeline.pdf');
  };

  const [showNewDealModal, setShowNewDealModal] = useState(false);
  const [dealSubmitting, setDealSubmitting] = useState(false);
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const [dealFormData, setDealFormData] = useState({
    title: '',
    customer: '',
    value: 50000,
    stage: 'Discovery' as 'Discovery' | 'Qualification' | 'Proposal' | 'Negotiation' | 'Closed Won' | 'Closed Lost',
    winProbability: 50,
    expectedClose: new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0],
  });

  const handleOpenNewDealModal = () => {
    setDealFormData({
      title: '',
      customer: '',
      value: 50000,
      stage: 'Discovery',
      winProbability: 50,
      expectedClose: new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0],
    });
    setShowNewDealModal(true);
  };

  const handleCreateDealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealFormData.title.trim() || !dealFormData.customer.trim()) return;
    try {
      setDealSubmitting(true);
      await executiveApi.createDeal({
        title: dealFormData.title,
        customer: dealFormData.customer,
        value: Number(dealFormData.value) || 0,
        stage: dealFormData.stage,
        winProbability: Number(dealFormData.winProbability) || 50,
        expectedClose: dealFormData.expectedClose,
      });
      setShowNewDealModal(false);
      await loadPipeline();
    } catch (err: any) {
      appToast.error(`Failed to create deal: ${err.message}`);
    } finally {
      setDealSubmitting(false);
    }
  };

  const handleDropStage = async (oppId: string, currentStage: string, targetStage: string) => {
    if (currentStage === targetStage) return;
    setTransitionError(null);
    try {
      await executiveApi.updateDealStage(oppId, targetStage as any);
      await loadPipeline();
    } catch (err: any) {
      setTransitionError(`Cannot move deal from "${currentStage}" to "${targetStage}": ${err.message}`);
      setTimeout(() => setTransitionError(null), 5000);
    }
  };

  return (
    <div className="space-y-6 text-left pb-16 h-full flex flex-col">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-8 rounded-3xl bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#334155] text-white shadow-2xl relative overflow-hidden shrink-0">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-500 opacity-10 rounded-full blur-3xl"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <Badge variant="gold" size="sm" className="shadow-lg">Sales Pipeline</Badge>
            <span className="text-sm text-slate-300 font-medium">&bull; {currentUser?.name || 'Executive'} Desk</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-3xl font-black font-heading text-white tracking-tight drop-shadow-md">
            My Sales Pipeline & Deal Progression
          </h1>
          <p className="text-sm text-slate-300 mt-2 max-w-2xl font-light">
            Visual stages from initial discovery through contract negotiation and closed won accounts.
          </p>
        </div>

        <div className="flex items-center gap-4 relative z-10">
          <div className="text-right mr-4 bg-slate-800/50 p-3 rounded-2xl border border-slate-700/50 backdrop-blur-md">
            <div className="text-xs uppercase text-slate-400 font-bold tracking-wider mb-0.5">Active Pipeline Value</div>
            <div className="text-3xl font-black font-heading text-emerald-400 drop-shadow-[0_0_10px_rgba(52,211,153,0.3)] truncate max-w-xs">
              ${pipeline ? Number(pipeline.totalActiveValue || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 }) : '---'}
            </div>
          </div>
          <div className="flex flex-col gap-2">
             <div className="flex gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleOpenNewDealModal}
                  icon={<Plus className="w-4 h-4" />}
                  className="bg-emerald-500 hover:bg-emerald-400 text-white shadow-lg w-full justify-center"
                >
                  New Deal
                </Button>
             </div>
             <div className="flex gap-2">
                <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={loadPipeline}
                  icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
                  className="!bg-white !text-[#2563EB] !border-[#2563EB]/40 hover:!bg-[#F1F5F9] focus:ring-2 focus:ring-[#2563EB]/30 shadow-sm font-semibold"
                >
                  Refresh
                </Button>
             </div>
          </div>
        </div>
      </div>

      {transitionError && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-sm font-semibold flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{transitionError}</span>
          </div>
          <button onClick={() => setTransitionError(null)} className="text-rose-400 hover:text-rose-600 font-bold ml-4">✕</button>
        </div>
      )}

      {/* Multi-Stage Kanban Board */}
      <div className="flex-1 overflow-x-auto pb-6 custom-scrollbar">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
             <RefreshCw className="w-10 h-10 text-emerald-500 animate-spin" />
             <span className="text-slate-500 font-medium">Loading pipeline stages...</span>
          </div>
        ) : (
          <div className="flex gap-6 min-w-max h-full">
            {(pipeline?.stages || []).map((stage, idx) => (
              <div
                key={idx}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  try {
                    const data = JSON.parse(e.dataTransfer.getData('application/json'));
                    if (data && data.id) {
                      handleDropStage(data.id, data.currentStage, stage.name);
                    }
                  } catch (err) {
                    console.error('Drag drop parse error', err);
                  }
                }}
                className="flex flex-col rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/40 backdrop-blur-md w-[320px] shrink-0 overflow-hidden shadow-lg transition-colors hover:border-emerald-500/40"
              >
                <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-800/50 flex items-center justify-between sticky top-0 z-10">
                  <div className="flex items-center gap-2.5">
                    <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
                    <span className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wide">{stage.name || 'Unknown'}</span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300">
                      {(stage.opportunities || []).length}
                    </span>
                  </div>
                  <span className="text-sm font-black text-slate-800 dark:text-slate-200 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2.5 py-1 rounded-lg">
                    ${((stage.totalValue || 0) / 1000).toFixed(0)}k
                  </span>
                </div>

                <div className="p-4 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
                  {(stage.opportunities || []).map(opp => (
                    <div
                      key={opp.id}
                      draggable={true}
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/json', JSON.stringify({ id: opp.id, currentStage: stage.name }));
                      }}
                      className="group p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-emerald-500/40 transition-all cursor-grab active:cursor-grabbing relative overflow-hidden"
                    >
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 to-teal-400 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      
                      <div className="flex items-start justify-between mb-3">
                        <div className="pr-2">
                           <span className="font-black text-slate-900 dark:text-white text-base line-clamp-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">{opp.customer || 'Unknown'}</span>
                           <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 line-clamp-1">{opp.name || 'Untitled Opportunity'}</p>
                        </div>
                        <Badge variant={(opp.health || '').toUpperCase() === 'HEALTHY' ? 'success' : 'warning'} size="xs" className="shrink-0 shadow-sm">
                          {opp.health || 'UNKNOWN'}
                        </Badge>
                      </div>
                      
                      <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-3 mb-3">
                        <div className="flex items-end justify-between">
                          <div>
                            <div className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">Value</div>
                            <span className="font-black text-slate-900 dark:text-white text-lg">${(opp.value || 0).toLocaleString()}</span>
                          </div>
                          <div className="text-right">
                             <div className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">Win Prob</div>
                             <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                               <Target className="w-3.5 h-3.5" />
                               {opp.probability || 0}%
                             </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-1.5">
                           <Clock className="w-3.5 h-3.5 text-slate-400" />
                           Close: <strong className="text-slate-700 dark:text-slate-300">{opp.expectedClose || 'TBD'}</strong>
                        </div>
                        <span className="bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded-md">{opp.daysInStage || 0}d in stage</span>
                      </div>
                    </div>
                  ))}
                  {(!stage.opportunities || stage.opportunities.length === 0) && (
                    <div className="h-32 flex flex-col items-center justify-center text-slate-400 text-sm font-medium border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl bg-slate-50/50 dark:bg-slate-800/30">
                      <Briefcase className="w-6 h-6 mb-2 opacity-50" />
                      No active deals
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Deal Modal */}
      {showNewDealModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl text-xs animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Create Commercial Deal</h3>
              <button onClick={() => setShowNewDealModal(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <form onSubmit={handleCreateDealSubmit} className="space-y-3">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Deal Title</label>
                <input
                  type="text"
                  required
                  value={dealFormData.title}
                  onChange={e => setDealFormData({ ...dealFormData, title: e.target.value })}
                  placeholder="e.g. Enterprise CRM AI License Expansion"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Customer / Organization</label>
                <input
                  type="text"
                  required
                  value={dealFormData.customer}
                  onChange={e => setDealFormData({ ...dealFormData, customer: e.target.value })}
                  placeholder="e.g. FinTech Velocity Inc."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Value ($ ARR)</label>
                  <input
                    type="number"
                    min="1000"
                    step="1000"
                    value={dealFormData.value}
                    onChange={e => setDealFormData({ ...dealFormData, value: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Initial Stage</label>
                  <select
                    value={dealFormData.stage}
                    onChange={e => setDealFormData({ ...dealFormData, stage: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="Discovery">Discovery</option>
                    <option value="Qualification">Qualification</option>
                    <option value="Proposal">Proposal</option>
                    <option value="Negotiation">Negotiation</option>
                    <option value="Closed Won">Closed Won</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Win Probability (%)</label>
                  <input
                    type="number"
                    min="10"
                    max="100"
                    value={dealFormData.winProbability}
                    onChange={e => setDealFormData({ ...dealFormData, winProbability: parseInt(e.target.value, 10) || 50 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Target Close Date</label>
                  <input
                    type="date"
                    value={dealFormData.expectedClose}
                    onChange={e => setDealFormData({ ...dealFormData, expectedClose: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <Button type="button" variant="neutral" size="sm" onClick={() => setShowNewDealModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={dealSubmitting} className="bg-emerald-500 hover:bg-emerald-400 text-white">
                  {dealSubmitting ? 'Creating...' : 'Create Deal'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default ExecutivePipelinePage;
