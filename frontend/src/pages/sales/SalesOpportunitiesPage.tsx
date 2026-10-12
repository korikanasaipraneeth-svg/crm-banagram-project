import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  TrendingUp,
  Search,
  Plus,
  RefreshCw,
  Calendar,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  DollarSign,
  Edit2
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useAuth } from '../../context/AuthContext';

export const SalesOpportunitiesPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('ALL');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingOpp, setEditingOpp] = useState<any | null>(null);
  const [toastMessage, setToastMessage] = useState<string>('');

  const [form, setForm] = useState({
    name: '',
    customer: '',
    value: 50000,
    stage: 'Discovery',
    expectedClosingDate: '2026-11-15',
    nextAction: 'Schedule technical discovery',
  });

  const loadOpps = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getOpportunities();
      setOpportunities(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOpps();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const handleStageChange = async (oppId: string, newStage: string) => {
    try {
      await salesApi.updateOpportunityStage(oppId, newStage);
      showToast(`Opportunity stage updated to ${newStage}`);
      loadOpps();
    } catch (err: any) {
      appToast.error(err.message);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await salesApi.createOpportunity(form);
      setIsCreateOpen(false);
      showToast(`Opportunity ${form.name} created successfully!`);
      setForm({ name: '', customer: '', value: 50000, stage: 'Discovery', expectedClosingDate: '2026-11-15', nextAction: 'Schedule technical discovery' });
      loadOpps();
    } catch (err: any) {
      appToast.error(err.message);
    }
  };

  const handleUpdateOpp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOpp) return;
    setOpportunities(prev => prev.map(o => o.id === editingOpp.id ? editingOpp : o));
    showToast(`Updated opportunity ${editingOpp.name}`);
    setEditingOpp(null);
  };

  const handleExportExcel = () => {
    const headers = ['Opportunity Name', 'Customer Account', 'Rep', 'Team', 'Stage', 'Value ($)', 'Win Prob (%)', 'Expected Close', 'Next Action'];
    const rows = filtered.map(o => [
      o.name,
      o.customer,
      o.owner,
      o.team,
      o.stage,
      o.value,
      o.probability,
      o.expectedClosingDate,
      o.nextAction
    ]);
    exportToExcel('Sales_Opportunities_Pipeline', headers, rows);
    showToast('Exported opportunities to Excel');
  };

  const handleExportPdf = () => {
    const headers = ['Opportunity Name', 'Customer', 'Owner', 'Stage', 'Value', 'Win Prob', 'Expected Close'];
    const rows = filtered.map(o => [
      o.name,
      o.customer,
      o.owner,
      o.stage,
      `$${Number(o.value || 0).toLocaleString()}`,
      `${o.probability}%`,
      o.expectedClosingDate
    ]);
    exportToPdf('Sales Commercial Opportunities', 'Department: Enterprise Sales', headers, rows, 'Sales_Opportunities_Pipeline');
    showToast('Exported opportunities to PDF');
  };

  const filtered = opportunities.filter((o) => {
    const oppName = o.name || '';
    const oppCustomer = o.customer || o.client || '';
    const oppOwner = o.owner || o.assignedTo || '';
    const matchesSearch =
      oppName.toLowerCase().includes(search.toLowerCase()) ||
      oppCustomer.toLowerCase().includes(search.toLowerCase()) ||
      oppOwner.toLowerCase().includes(search.toLowerCase());
    const matchesStage = stageFilter === 'ALL' || o.stage === stageFilter;
    return matchesSearch && matchesStage;
  });

  const totalValue = filtered.reduce((acc, cur) => acc + Number(cur.value || cur.amount || 0), 0);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-left">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 p-4 rounded-2xl bg-emerald-900 text-white border border-emerald-500 shadow-2xl flex items-center gap-2.5 text-xs font-bold animate-in fade-in slide-in-from-top-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="blue" size="sm">Sales Lifecycle</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Opportunity Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track qualified opportunities, deal progression probabilities, closing milestones, and next manager actions.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button variant="outline" size="sm" onClick={loadOpps} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={() => setIsCreateOpen(true)} icon={<Plus className="w-4 h-4" />}>
            New Opportunity
          </Button>
        </div>
      </div>

      {/* Summary KPI Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-brand-blue flex items-center justify-center font-bold">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Tracked Opp Value</div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">${totalValue.toLocaleString()}</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center font-bold">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Active Opportunities</div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">{filtered.length} In Flight</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Stalled / At-Risk</div>
            <div className="text-lg font-extrabold text-amber-600">1 Stagnant (&gt;14d)</div>
          </div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col sm:flex-row gap-3 p-4 bg-white dark:bg-surface-dark rounded-2xl border border-slate-200 dark:border-border-dark shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search opportunities by title, customer, or rep..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white focus:outline-none"
          />
        </div>

        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white font-medium"
        >
          <option value="ALL">All Stages</option>
          <option value="Discovery">Discovery</option>
          <option value="Proposal">Proposal</option>
          <option value="Negotiation">Negotiation</option>
          <option value="Closed Won">Closed Won</option>
          <option value="Closed Lost">Closed Lost</option>
        </select>
      </div>

      {/* Opportunities List */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading opportunities...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">
            No active opportunities found for the selected filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-border-dark/60">
            {filtered.map((opp) => (
              <div key={opp.id} className="p-5 hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
                <div className="space-y-1 max-w-md">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white text-sm">{opp.name}</span>
                    <Badge variant={opp.stage === 'Closed Won' ? 'emerald' : opp.stage === 'Negotiation' ? 'blue' : 'amber'} size="sm">
                      {opp.stage}
                    </Badge>
                  </div>
                  <div className="text-slate-500">
                    Customer: <strong className="text-slate-800 dark:text-slate-200">{opp.customer || opp.client || 'Enterprise Account'}</strong> &bull; Rep: <strong className="text-slate-800 dark:text-slate-200">{opp.owner || opp.assignedTo || currentUser?.name || 'Account Executive'}</strong> ({opp.team || currentUser?.teamName || 'Commercial Squad'})
                  </div>
                  <div className="text-[11px] text-brand-blue dark:text-cyan-400 font-medium">
                    Next Action: {opp.nextAction || 'Schedule executive alignment meeting'}
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">Value</div>
                    <div className="font-extrabold text-slate-900 dark:text-white font-heading text-sm">
                      ${(opp.value || opp.amount || 0).toLocaleString()}
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">Win Prob</div>
                    <div className="font-bold text-emerald-500 font-mono">{opp.probability || 60}%</div>
                  </div>

                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">Expected Close</div>
                    <div className="text-slate-600 dark:text-slate-300 font-mono text-[11px]">{opp.expectedClosingDate || opp.closeDate || '2026-10-30'}</div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setEditingOpp(opp)}
                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-[11px] inline-flex items-center gap-1 transition-colors"
                    >
                      <Edit2 className="w-3 h-3 text-brand-blue" /> Edit
                    </button>
                    {opp.stage !== 'Closed Won' && opp.stage !== 'Closed Lost' && (
                      <>
                        {opp.stage === 'Proposal' && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleStageChange(opp.id, 'Negotiation')}
                          >
                            To Negotiation
                          </Button>
                        )}
                        {opp.stage === 'Negotiation' && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleStageChange(opp.id, 'Closed Won')}
                          >
                            Close Won
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Create New Opportunity</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Opportunity Name</label>
                <input
                  required
                  placeholder="e.g. Omnichannel Cloud Enterprise License"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Customer Account</label>
                <input
                  required
                  placeholder="e.g. Apex Cloud Systems"
                  value={form.customer}
                  onChange={(e) => setForm({ ...form, customer: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Estimated Value ($)</label>
                  <input
                    type="number"
                    required
                    value={form.value}
                    onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Expected Closing</label>
                  <input
                    type="date"
                    required
                    value={form.expectedClosingDate}
                    onChange={(e) => setForm({ ...form, expectedClosingDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <Button variant="secondary" size="sm" type="button" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit">
                Create Opportunity
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Opportunity Modal */}
      {editingOpp && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleUpdateOpp}
            className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl text-xs"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Edit Opportunity: {editingOpp.name}</h3>
            <div className="space-y-3">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Opportunity Name</label>
                <input
                  required
                  value={editingOpp.name}
                  onChange={(e) => setEditingOpp({ ...editingOpp, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Value ($)</label>
                  <input
                    type="number"
                    required
                    value={editingOpp.value}
                    onChange={(e) => setEditingOpp({ ...editingOpp, value: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Win Probability (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={editingOpp.probability}
                    onChange={(e) => setEditingOpp({ ...editingOpp, probability: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Next Manager Action</label>
                <input
                  required
                  value={editingOpp.nextAction}
                  onChange={(e) => setEditingOpp({ ...editingOpp, nextAction: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white mt-1"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <Button variant="secondary" size="sm" type="button" onClick={() => setEditingOpp(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit">
                Save Changes
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
