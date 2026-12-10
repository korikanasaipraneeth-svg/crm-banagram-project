import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { executiveApi, ExecLead } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { Target, Search, Plus, CheckCircle2, Sparkles, RefreshCw, AlertCircle, Filter } from 'lucide-react';
import { LeadScoreModal } from '../../components/ai/LeadScoreModal';
import { validateEmail, validatePhone, validateName, sanitizePhoneInput } from '../../utils/formValidation';
import { useAuth } from '../../context/AuthContext';

export const ExecutiveLeadsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [leads, setLeads] = useState<ExecLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'New' | 'Qualified' | 'Converted'>('ALL');
  const [showFilterBar, setShowFilterBar] = useState(false);
  const [selectedScoreLead, setSelectedScoreLead] = useState<any | null>(null);
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [liveSynced, setLiveSynced] = useState(false);
  const [newLead, setNewLead] = useState({
    company: '',
    firstName: '',
    lastName: '',
    title: '',
    email: '',
    phone: '',
    source: 'Outreach',
  });

  const loadLeads = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getLeads();
      setLeads(data);
    } catch (err) {
      console.error('Failed to load leads', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeads();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      if (['lead:created', 'lead:updated', 'lead:converted'].includes(event)) {
        loadLeads();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const headers = ['Company', 'First Name', 'Last Name', 'Title', 'Email', 'Phone', 'Source', 'Status', 'AI Score', 'Last Contact'];
    const rows = leads.map(l => [l.company, l.firstName, l.lastName, l.title, l.email, l.phone, l.source, l.status, l.aiScore, l.lastContact]);
    exportToExcel('Executive_Assigned_Leads.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Company', 'Contact', 'Title', 'Source', 'Status', 'AI Score'];
    const rows = leads.map(l => [l.company, `${l.firstName} ${l.lastName}`, l.title, l.source, l.status, `${l.aiScore || 0}/100`]);
    exportToPdf('Executive Assigned Leads & Prospect Qualification', 'Scored Prospect Call List', headers, rows, 'Executive_Leads.pdf');
  };

  const handleConvert = async (id: string) => {
    try {
      setConvertingId(id);
      await executiveApi.convertLead(id);
      await loadLeads();
    } catch (err: any) {
      appToast.error(`Conversion failed: ${err.message}`);
    } finally {
      setConvertingId(null);
    }
  };

  const [formError, setFormError] = useState<string>('');

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const compRes = validateName(newLead.company, 'Company Name');
    if (!compRes.isValid) {
      setFormError(compRes.error!);
      return;
    }
    const fnRes = validateName(newLead.firstName, 'First Name');
    if (!fnRes.isValid) {
      setFormError(fnRes.error!);
      return;
    }
    const lnRes = validateName(newLead.lastName, 'Last Name');
    if (!lnRes.isValid) {
      setFormError(lnRes.error!);
      return;
    }
    const emailRes = validateEmail(newLead.email);
    if (!emailRes.isValid) {
      setFormError(emailRes.error!);
      return;
    }
    const phoneRes = validatePhone(newLead.phone);
    if (!phoneRes.isValid) {
      setFormError(phoneRes.error!);
      return;
    }

    try {
      await executiveApi.createLead(newLead);
      setShowAddModal(false);
      setNewLead({ company: '', firstName: '', lastName: '', title: '', email: '', phone: '', source: 'Website' });
      await loadLeads();
    } catch (err: any) {
      setFormError(err.message || 'Failed to create lead');
    }
  };

  const filtered = leads.filter(l => {
    const matchesSearch =
      (l.company || 'Unknown Company').toLowerCase().includes(search.toLowerCase()) ||
      (l.firstName || 'Unknown').toLowerCase().includes(search.toLowerCase()) ||
      (l.lastName || '').toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === 'ALL' || String(l.status || '').toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-navy via-[#0B1F3A] to-brand-blue text-white shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Lead Management</Badge>
            <span className="text-xs text-slate-300">&bull; {currentUser?.name || 'Executive'} Records</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-white">
            Assigned Leads & Account Conversion
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Qualify incoming prospects, review predictive AI score factors, and convert into active opportunities.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="premium"
            size="sm"
            onClick={() => setShowAddModal(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            Add Lead
          </Button>
          <Button
            variant="neutral"
            size="sm"
            onClick={loadLeads}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md min-w-[180px]">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search leads by company or contact name..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          />
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={<Filter className="w-3.5 h-3.5" />}
          onClick={() => setShowFilterBar(v => !v)}
          className={`!rounded-xl !px-4 !py-2.5 font-semibold ${
            statusFilter !== 'ALL' || showFilterBar
              ? '!bg-indigo-600 !text-white !border-indigo-600 hover:!bg-indigo-500'
              : '!bg-indigo-50 !text-indigo-700 !border-indigo-200 hover:!bg-indigo-100 dark:!bg-indigo-950/50 dark:!text-indigo-300 dark:!border-indigo-800/60'
          }`}
        >
          {statusFilter === 'ALL' ? 'Filter' : `Filter: ${statusFilter}`}
        </Button>
        {showFilterBar && (
          <div className="flex items-center gap-1.5 bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-xl p-1 text-xs">
            {(['ALL', 'New', 'Qualified', 'Converted'] as const).map(st => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                  statusFilter === st
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {st === 'ALL' ? 'All' : st}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Leads Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark text-[11px] font-bold uppercase text-slate-400">
                <th className="pb-3">Contact / Company</th>
                <th className="pb-3">Title</th>
                <th className="pb-3">AI Score</th>
                <th className="pb-3">Source</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Last Contact</th>
                <th className="pb-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {filtered.map(l => (
                <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors">
                  <td className="py-3.5">
                    <div className="font-bold text-slate-900 dark:text-white text-sm">{l.firstName || (l as any).first_name || (l as any).name || l.company || 'Lead'} {l.lastName || (l as any).last_name || ''}</div>
                    <div className="text-[11px] text-slate-500">{l.company || (l as any).organization || '—'} &bull; {l.email || 'No Email'}</div>
                  </td>
                  <td className="py-3.5 text-slate-700 dark:text-slate-300 font-medium">{l.title || (l as any).jobTitle || 'Prospect'}</td>
                  <td className="py-3.5">
                    <button
                      onClick={() => setSelectedScoreLead({
                        id: l.id,
                        name: `${l.firstName} ${l.lastName}`,
                        company: l.company,
                        score: l.aiScore,
                        factors: [
                          { factor: 'Job Title & Authority', weight: 'High', impact: '+28 pts', rationale: `${l.title || 'No Title'} holds budget authority` },
                          { factor: 'Company Velocity', weight: 'High', impact: '+25 pts', rationale: 'Enterprise high-growth sector' },
                          { factor: 'Source Intent', weight: 'Medium', impact: '+20 pts', rationale: l.source }
                        ]
                      })}
                      className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 font-bold text-[10px] inline-flex items-center gap-1 hover:underline"
                    >
                      <Sparkles className="w-3 h-3" />
                      AI Score: {l.aiScore || 0}
                    </button>
                  </td>
                  <td className="py-3.5 text-slate-500">{l.source || 'Unknown'}</td>
                  <td className="py-3.5">
                    <Badge variant={l.status === 'CONVERTED' ? 'success' : l.status === 'QUALIFIED' ? 'gold' : 'info'} size="sm">
                      {l.status || 'Unknown'}
                    </Badge>
                  </td>
                  <td className="py-3.5 text-slate-400">{l.lastContact || 'Never'}</td>
                  <td className="py-3.5 text-right">
                    {l.status !== 'CONVERTED' ? (
                      <Button
                        size="xs"
                        variant="primary"
                        loading={convertingId === l.id}
                        onClick={() => handleConvert(l.id)}
                        icon={<CheckCircle2 className="w-3 h-3" />}
                      >
                        Convert
                      </Button>
                    ) : (
                      <span className="text-[11px] text-emerald-600 font-semibold">Active Customer</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Lead Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark rounded-3xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-border-dark shadow-2xl text-xs animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-border-dark">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">Add Inbound Prospect</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateLead} className="space-y-3">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Company Name</label>
                <input
                  type="text"
                  required
                  value={newLead.company}
                  onChange={e => { setFormError(''); setNewLead({ ...newLead, company: e.target.value }); }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">First Name</label>
                  <input
                    type="text"
                    required
                    value={newLead.firstName}
                    onChange={e => { setFormError(''); setNewLead({ ...newLead, firstName: e.target.value }); }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Last Name</label>
                  <input
                    type="text"
                    required
                    value={newLead.lastName}
                    onChange={e => { setFormError(''); setNewLead({ ...newLead, lastName: e.target.value }); }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Job Title</label>
                <input
                  type="text"
                  required
                  value={newLead.title}
                  onChange={e => { setFormError(''); setNewLead({ ...newLead, title: e.target.value }); }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Email</label>
                  <input
                    type="email"
                    required
                    placeholder="name@company.com"
                    value={newLead.email}
                    onChange={e => { setFormError(''); setNewLead({ ...newLead, email: e.target.value }); }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Phone (Digits only)</label>
                  <input
                    type="text"
                    placeholder="+1 555-0192"
                    value={newLead.phone}
                    onChange={e => { setFormError(''); setNewLead({ ...newLead, phone: sanitizePhoneInput(e.target.value) }); }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <Button type="button" variant="neutral" size="sm" onClick={() => setShowAddModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Add Lead
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Score Breakdown Modal */}
      <LeadScoreModal
        lead={selectedScoreLead}
        isOpen={!!selectedScoreLead}
        onClose={() => setSelectedScoreLead(null)}
      />
    </div>
  );
};
export default ExecutiveLeadsPage;

