import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { executiveApi, ExecDeal } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { DollarSign, Briefcase, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { AdvanceDealModal } from '../../components/crm/AdvanceDealModal';

export const ExecutiveDealsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [deals, setDeals] = useState<ExecDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [liveSynced, setLiveSynced] = useState(false);
  const [selectedDealForAdvance, setSelectedDealForAdvance] = useState<{
    id: string;
    title: string;
    customer: string;
    value: number;
    stage: string;
    owner?: string;
    closeDate?: string;
  } | null>(null);
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);

  const loadDeals = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getDeals();
      setDeals(data);
    } catch (err) {
      console.error('Failed to load deals', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeals();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      if (['deal:updated'].includes(event)) {
        loadDeals();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const headers = ['Deal Title', 'Customer Account', 'Value ($)', 'Stage', 'Status', 'Win Probability (%)', 'Expected Close', 'Last Activity'];
    const rows = deals.map(d => [d.title, d.customer, d.value, d.stage, d.status, d.winProbability, d.expectedClose, d.lastActivity]);
    exportToExcel('Executive_Deals_Portfolio.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Deal Title', 'Customer', 'Value', 'Stage', 'Win Prob'];
    const rows = (deals || []).map(d => [d.title, d.customer, `$${Number(d.value || 0).toLocaleString()}`, d.stage, `${d.winProbability || 0}%`]);
    exportToPdf('Executive Commercial Deals & Negotiation', 'Active Account Opportunities Pipeline', headers, rows, 'Executive_Deals.pdf');
  };

  const [showCreateDealModal, setShowCreateDealModal] = useState(false);
  const [dealSubmitting, setDealSubmitting] = useState(false);
  const [dealFormData, setDealFormData] = useState({
    title: '',
    customer: '',
    value: 75000,
    stage: 'Discovery' as ExecDeal['stage'],
    winProbability: 60,
    expectedClose: new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0],
  });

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
      setShowCreateDealModal(false);
      setDealFormData({
        title: '',
        customer: '',
        value: 75000,
        stage: 'Discovery',
        winProbability: 60,
        expectedClose: new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0],
      });
      await loadDeals();
    } catch (err: any) {
      appToast.error(`Failed to create deal: ${err.message}`);
    } finally {
      setDealSubmitting(false);
    }
  };

  const handleStageChange = async (dealId: string, newStage: ExecDeal['stage']) => {
    try {
      await executiveApi.updateDealStage(dealId, newStage);
      await loadDeals();
    } catch (err: any) {
      appToast.error(`Failed to update stage: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Deals Management</Badge>
            <span className="text-xs text-slate-300">&bull; {currentUser?.name || 'Executive'} Desk</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Active Deals & Commercial Opportunities
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Track deal stages, update negotiation milestones, and close high-value annual contracts.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button variant="premium" size="sm" onClick={() => setShowCreateDealModal(true)}>Create Deal</Button>
          <Link to="/app/executive/quotations">
            <Button variant="premium" size="sm">
              Create Quotation
            </Button>
          </Link>
          <Button
            variant="neutral"
            size="sm"
            onClick={loadDeals}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Deals List */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm space-y-4">
        <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-border-dark">
          Active Portfolio Deals ({deals.length})
        </h3>

        <div className="space-y-4">
          {(deals || []).map(deal => (
            <div
              key={deal.id}
              className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/40 space-y-3.5 text-xs hover:border-brand-blue/40 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-slate-900 dark:text-white">{(deal.title || 'Untitled Deal')}</span>
                    <Badge variant={(deal.stage || 'Unknown Stage') === 'Closed Won' ? 'success' : (deal.stage || 'Unknown Stage') === 'Negotiation' ? 'gold' : 'info'} size="xs">
                      {(deal.stage || 'Unknown Stage')}
                    </Badge>
                  </div>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Account: <strong className="text-slate-700 dark:text-slate-300">{(deal.customer || 'Unknown Customer')}</strong> &bull; Target Close: {(deal.expectedClose || 'Unknown')}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-[10px] uppercase text-slate-400 font-bold">Deal Value</div>
                    <div className="text-lg font-bold font-heading text-slate-900 dark:text-white">
                      ${(deal.value || 0).toLocaleString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase text-slate-400 font-bold">Win Probability</div>
                    <div className="text-lg font-bold font-heading text-emerald-600 dark:text-emerald-400">
                      {(deal.winProbability || 0)}%
                    </div>
                  </div>
                </div>
              </div>

              {deal.products && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {deal.products.map((p, idx) => (
                    <span key={idx} className="text-[10px] px-2 py-0.5 rounded bg-slate-200 dark:bg-border-dark text-slate-700 dark:text-slate-300 font-medium">
                      {p}
                    </span>
                  ))}
                </div>
              )}

              {/* Stage Progression Buttons */}
              <div className="pt-3 border-t border-slate-200 dark:border-border-dark flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] uppercase text-slate-400 font-bold mr-1">Move Stage:</span>
                  {(['Proposal', 'Negotiation', 'Contract', 'Closed Won'] as ExecDeal['stage'][]).map(stg => (
                    <button
                      key={stg}
                      onClick={() => handleStageChange(deal.id, stg)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                        (deal.stage || 'Unknown Stage') === stg
                          ? 'bg-brand-blue text-white shadow-sm'
                          : 'bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark text-slate-600 dark:text-slate-300 hover:border-brand-blue'
                      }`}
                    >
                      {stg}
                    </button>
                  ))}
                </div>

                <Link
                  to="/app/executive/quotations"
                  className="text-xs text-brand-blue dark:text-cyan-400 font-semibold hover:underline"
                >
                  View Quote &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Deal Modal */}
      {showCreateDealModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark rounded-3xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-border-dark shadow-2xl text-xs animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-border-dark">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Create Portfolio Deal</h3>
              <button onClick={() => setShowCreateDealModal(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <form onSubmit={handleCreateDealSubmit} className="space-y-3">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Deal Title</label>
                <input
                  type="text"
                  required
                  value={dealFormData.title}
                  onChange={e => setDealFormData({ ...dealFormData, title: e.target.value })}
                  placeholder="e.g. Enterprise SLA Expansion"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Customer Account</label>
                <input
                  type="text"
                  required
                  value={dealFormData.customer}
                  onChange={e => setDealFormData({ ...dealFormData, customer: e.target.value })}
                  placeholder="e.g. Apex Cloud Systems"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Deal Value ($)</label>
                  <input
                    type="number"
                    min="1000"
                    step="1000"
                    value={dealFormData.value}
                    onChange={e => setDealFormData({ ...dealFormData, value: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Initial Stage</label>
                  <select
                    value={dealFormData.stage}
                    onChange={e => setDealFormData({ ...dealFormData, stage: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                  >
                    <option value="Proposal">Proposal</option>
                    <option value="Negotiation">Negotiation</option>
                    <option value="Contract">Contract</option>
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Expected Close Date</label>
                  <input
                    type="date"
                    value={dealFormData.expectedClose}
                    onChange={e => setDealFormData({ ...dealFormData, expectedClose: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <Button type="button" variant="neutral" size="sm" onClick={() => setShowCreateDealModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={dealSubmitting}>
                  {dealSubmitting ? 'Saving...' : 'Create Deal'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default ExecutiveDealsPage;

