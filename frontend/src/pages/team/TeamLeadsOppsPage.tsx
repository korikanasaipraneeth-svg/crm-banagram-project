import React, { useState, useEffect } from 'react';
import { teamApi, TeamLead, TeamDeal } from '../../services/teamApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { LeadDetailsDrawer } from '../../components/crm/LeadDetailsDrawer';
import { DealDetailsDrawer } from '../../components/crm/DealDetailsDrawer';
import {
  Briefcase,
  Users,
  DollarSign,
  TrendingUp,
  ArrowRightLeft,
  ShieldAlert,
  Search,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Plus,
  Eye
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const TeamLeadsOppsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [data, setData] = useState<{
    leads: TeamLead[];
    deals: TeamDeal[];
    metrics: { totalLeads: number; qualifiedLeads: number; totalPipelineValue: number; weightedPipelineValue: number };
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'leads' | 'deals'>('leads');
  const [search, setSearch] = useState('');
  const [reassignModalLead, setReassignModalLead] = useState<TeamLead | null>(null);
  const [targetRepId, setTargetRepId] = useState(currentUser?.id || 'u-rep');
  const [reassigning, setReassigning] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [liveSynced, setLiveSynced] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedLead, setSelectedLead] = useState<TeamLead | null>(null);
  const [selectedDeal, setSelectedDeal] = useState<TeamDeal | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await teamApi.getLeadsAndOpportunities();
      setData(res);
    } catch (err) {
      console.error('Error fetching leads & opportunities:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const unsubscribe = teamApi.subscribeToTeamEvents((event) => {
      setLiveSynced(true);
      if (['lead:reassigned', 'task:created'].includes(event)) {
        fetchData();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchData();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleExportExcel = () => {
    if (!data) return;
    if (activeTab === 'leads') {
      const headers = ['Company', 'Contact Person', 'Email', 'Assigned Rep', 'Status', 'Score', 'Est Value', 'Next Action'];
      const rows = (data.leads || []).map(l => [l.company || 'Unknown', l.contactPerson || 'Unknown', l.email || 'N/A', l.assignedRep || 'Unassigned', l.status || 'New', l.score || 0, l.estimatedValue || 0, l.nextAction || 'None']);
      exportToExcel('Squad_Leads_Report.xlsx', headers, rows);
    } else {
      const headers = ['Title', 'Customer', 'Stage', 'Value', 'Probability (%)', 'Assigned Rep', 'Health', 'Expected Close'];
      const rows = (data.deals || []).map(d => [d.title || 'Untitled', d.customer || 'Unknown', d.stage || 'Prospecting', d.value || 0, d.probability || 0, d.assignedRep || 'Unassigned', d.health || 'Unknown', d.expectedClose || 'N/A']);
      exportToExcel('Squad_Deals_Pipeline_Report.xlsx', headers, rows);
    }
  };

  const handleExportPdf = () => {
    if (!data) return;
    if (activeTab === 'leads') {
      const headers = ['Company', 'Contact', 'Rep', 'Status', 'Score', 'Est Value'];
      const rows = (data.leads || []).map(l => [l.company || 'Unknown', l.contactPerson || 'Unknown', l.assignedRep || 'Unassigned', l.status || 'New', `${l.score || 0}/100`, `$${Number(l.estimatedValue || 0).toLocaleString()}`]);
      exportToPdf('Squad Leads & Opportunities', 'Lead Qualification & Squad Allocation Summary', headers, rows, 'Squad_Leads.pdf');
    } else {
      const headers = ['Deal Title', 'Customer', 'Stage', 'Value', 'Prob.', 'Rep'];
      const rows = (data.deals || []).map(d => [d.title || 'Untitled', d.customer || 'Unknown', d.stage || 'Prospecting', `$${Number(d.value || 0).toLocaleString()}`, `${d.probability || 0}%`, d.assignedRep || 'Unassigned']);
      exportToPdf('Squad Active Deals Pipeline', 'Deal Stage & Health Metrics', headers, rows, 'Squad_Deals.pdf');
    }
  };

  const handleReassign = async () => {
    if (!reassignModalLead) return;
    try {
      setReassigning(true);
      await teamApi.reassignLead(reassignModalLead.id, targetRepId);
      setSuccessMsg(`Lead "${reassignModalLead.company || 'Unknown'}" successfully reassigned!`);
      setTimeout(() => setSuccessMsg(null), 4000);
      setReassignModalLead(null);
      fetchData();
    } catch (err) {
      console.error('Error reassigning lead:', err);
    } finally {
      setReassigning(false);
    }
  };

  const handleViewLead = (lead: TeamLead) => {
    setSelectedLead(lead);
  };
  
  const handleViewDeal = (deal: TeamDeal) => {
    setSelectedDeal(deal);
  };

  const filteredLeads = data?.leads.filter(l =>
    (l.company || '').toLowerCase().includes(search.toLowerCase()) ||
    (l.contactPerson || '').toLowerCase().includes(search.toLowerCase()) ||
    (l.assignedRep || '').toLowerCase().includes(search.toLowerCase())
  ) || [];

  const filteredDeals = data?.deals.filter(d =>
    (d.title || '').toLowerCase().includes(search.toLowerCase()) ||
    (d.customer || '').toLowerCase().includes(search.toLowerCase()) ||
    (d.assignedRep || '').toLowerCase().includes(search.toLowerCase())
  ) || [];

  return (
    <div className="space-y-6 text-left">
      {/* Feedback banner */}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-sm font-semibold flex items-center justify-between shadow-sm backdrop-blur-sm animate-fade-in">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="hover:text-emerald-700 transition-colors">&times;</button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm" className="bg-gradient-to-r from-amber-200 to-yellow-400 text-amber-900 border-none shadow-sm">Pipeline Management</Badge>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{currentUser?.teamName || 'Primary Squad'}</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Leads & Opportunities
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Monitor squad deal velocity, lead qualification health, and execute rep reassignments in real-time.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} icon={<RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />}>
            Refresh
          </Button>
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
        </div>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="p-5 rounded-2xl bg-gradient-to-br from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark-elevated border border-slate-200 dark:border-border-dark shadow-md hover:shadow-lg transition-all relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-brand-blue/5 rounded-bl-full -z-0" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="w-4 h-4 text-emerald-500" />
              <span className="text-slate-500 font-medium">Total Squad Pipeline</span>
            </div>
            <div className="text-3xl font-black font-heading text-slate-900 dark:text-white mt-1 mb-2">
              ${(data?.metrics?.totalPipelineValue || 299000).toLocaleString()}
            </div>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              Active Deal Stage Volume
            </span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark-elevated border border-slate-200 dark:border-border-dark shadow-md hover:shadow-lg transition-all relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-brand-gold/5 rounded-bl-full -z-0" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-brand-gold" />
              <span className="text-slate-500 font-medium">Weighted Forecast</span>
            </div>
            <div className="text-3xl font-black font-heading text-brand-gold mt-1 mb-2">
              ${(data?.metrics?.weightedPipelineValue || 218500).toLocaleString()}
            </div>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              Probability-adjusted ARR
            </span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark-elevated border border-slate-200 dark:border-border-dark shadow-md hover:shadow-lg transition-all relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-brand-blue/5 rounded-bl-full -z-0" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-4 h-4 text-brand-blue" />
              <span className="text-slate-500 font-medium">Active Leads</span>
            </div>
            <div className="text-3xl font-black font-heading text-brand-blue mt-1 mb-2">
              {data?.metrics?.totalLeads || 5} <span className="text-lg font-bold text-slate-400">Prospects</span>
            </div>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              Allocated to Team
            </span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark-elevated border border-slate-200 dark:border-border-dark shadow-md hover:shadow-lg transition-all relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-bl-full -z-0" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span className="text-slate-500 font-medium">Qualified Conversion</span>
            </div>
            <div className="text-3xl font-black font-heading text-emerald-500 mt-1 mb-2">
              {data?.metrics?.qualifiedLeads || 4} <span className="text-lg font-bold text-slate-400">/ {data?.metrics?.totalLeads || 5}</span>
            </div>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              High Qualification Rate
            </span>
          </div>
        </div>
      </div>

      {/* Tabs and Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark text-sm shadow-sm">
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-surface-dark-elevated p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('leads')}
            className={`px-5 py-2.5 rounded-lg font-bold transition-all ${
              activeTab === 'leads'
                ? 'bg-white dark:bg-surface-dark text-brand-navy dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-border-dark'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-surface-dark/50'
            }`}
          >
            Squad Leads ({data?.leads?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('deals')}
            className={`px-5 py-2.5 rounded-lg font-bold transition-all ${
              activeTab === 'deals'
                ? 'bg-white dark:bg-surface-dark text-brand-navy dark:text-white shadow-sm ring-1 ring-slate-200 dark:ring-border-dark'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-surface-dark/50'
            }`}
          >
            Active Deals ({data?.deals?.length || 0})
          </button>
        </div>

        <div className="relative pr-2">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search company, rep, or contact..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2.5 rounded-xl border-none ring-1 ring-slate-200 dark:ring-border-dark bg-slate-50 dark:bg-surface-dark-elevated text-slate-800 dark:text-slate-200 w-full sm:w-72 focus:ring-2 focus:ring-brand-blue outline-none transition-all"
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center p-20">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-slate-200 border-t-brand-blue rounded-full animate-spin" />
            <span className="text-slate-500 font-medium">Loading pipelines...</span>
          </div>
        </div>
      ) : activeTab === 'leads' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark overflow-hidden shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 dark:bg-surface-dark-elevated text-slate-600 dark:text-slate-300 uppercase font-bold text-[11px] tracking-wider border-b border-slate-200 dark:border-border-dark">
                <tr>
                  <th className="px-6 py-4">Company / Contact</th>
                  <th className="px-6 py-4">Assigned Rep</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">AI Score</th>
                  <th className="px-6 py-4">Est. Value</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-border-dark">
                {filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/80 dark:hover:bg-surface-dark-elevated/60 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-brand-blue/10 flex items-center justify-center text-brand-blue font-bold">
                          {(lead.company || 'U')[0].toUpperCase()}
                        </div>
                        <div>
                          <div className="font-extrabold text-slate-900 dark:text-white text-base">{lead.company || 'Unknown Company'}</div>
                          <div className="text-xs text-slate-500 mt-0.5">{lead.contactPerson || 'Unknown Contact'} &bull; {lead.email || 'No email'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[10px] font-bold text-slate-600 dark:text-slate-300">
                          {(lead.assignedRep || 'U')[0].toUpperCase()}
                        </div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{lead.assignedRep || 'Unassigned'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-brand-blue/10 text-brand-blue border border-brand-blue/20">
                        {lead.status || 'New'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500" style={{ width: `${lead.score || 0}%` }} />
                        </div>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">{lead.score || 0}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-black text-slate-900 dark:text-white text-base">
                      ${(lead.estimatedValue || 0).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleViewLead(lead)}
                          className="p-2 rounded-lg text-slate-400 hover:text-brand-blue hover:bg-brand-blue/10 transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setReassignModalLead(lead);
                            setTargetRepId(lead.assignedRepId === 'u-liam' ? 'u-8' : 'u-liam');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark hover:border-brand-blue hover:text-brand-blue font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          <span>Reassign</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredLeads.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                      No leads found matching your criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDeals.map((deal) => (
            <div key={deal.id} className="p-6 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-md hover:shadow-lg transition-all space-y-4 group">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black px-2.5 py-1 rounded-md bg-brand-blue/10 text-brand-blue uppercase tracking-wide">
                  {deal.stage || 'Prospecting'}
                </span>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-md flex items-center gap-1 ${
                  deal.health === 'HEALTHY' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400'
                }`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${deal.health === 'HEALTHY' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  {deal.health || 'Unknown'}
                </span>
              </div>

              <div>
                <h3 className="font-extrabold text-lg text-slate-900 dark:text-white line-clamp-1">{deal.title || 'Untitled Deal'}</h3>
                <p className="text-sm text-slate-500 mt-1 font-medium">{deal.customer || 'Unknown Customer'}</p>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-border-dark flex items-end justify-between">
                <div>
                  <span className="text-xs text-slate-400 font-medium block mb-0.5">Deal Value</span>
                  <span className="font-black text-2xl text-slate-900 dark:text-white tracking-tight">
                    ${(deal.value || 0).toLocaleString()}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400 font-medium block mb-0.5">Win Prob.</span>
                  <span className="font-extrabold text-lg text-emerald-500">{deal.probability || 0}%</span>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-surface-dark-elevated p-3 rounded-xl flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Owner</span>
                  <strong className="text-slate-800 dark:text-slate-200">{deal.assignedRep || 'Unassigned'}</strong>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Close Date</span>
                  <strong className="text-slate-800 dark:text-slate-200">{deal.expectedClose || 'N/A'}</strong>
                </div>
              </div>
              
              <div className="pt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                 <Button variant="outline" size="sm" className="w-full" onClick={() => handleViewDeal(deal)}>
                   View Deal Details
                 </Button>
              </div>
            </div>
          ))}
          {filteredDeals.length === 0 && (
            <div className="col-span-full py-12 text-center text-slate-500 bg-white dark:bg-surface-dark rounded-2xl border border-slate-200 dark:border-border-dark">
              No deals found matching your criteria.
            </div>
          )}
        </div>
      )}

      {/* Reassign Lead Modal */}
      {reassignModalLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-xl text-slate-900 dark:text-white">Reassign Prospect</h3>
              <button onClick={() => setReassignModalLead(null)} className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <CheckCircle2 className="w-5 h-5 opacity-0" /> {/* dummy icon spacing */}
                <span className="absolute right-6 top-6 text-2xl leading-none">&times;</span>
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300">
              Transfer ownership of <strong className="text-slate-900 dark:text-white">{reassignModalLead.company || 'Unknown'}</strong> (Current: {reassignModalLead.assignedRep || 'Unassigned'}) to another squad member:
            </p>

            <div className="space-y-2">
              <label className="block text-slate-700 dark:text-slate-300 font-bold text-sm">Select New Owner</label>
              <select
                value={targetRepId}
                onChange={(e) => setTargetRepId(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-surface-dark-elevated text-slate-900 dark:text-white border border-slate-200 dark:border-border-dark text-sm font-medium focus:ring-2 focus:ring-brand-blue outline-none transition-all"
              >
                {currentUser?.id && (
                  <option value={currentUser.id}>{currentUser.name || 'Current User'} (You - Current Representative)</option>
                )}
                <option value="u-sarah">Sarah Jenkins (Team Lead - Enterprise)</option>
                <option value="u-alex">Alex Vance (Senior AE)</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-border-dark">
              <Button variant="outline" onClick={() => setReassignModalLead(null)}>Cancel</Button>
              <Button variant="primary" onClick={handleReassign} loading={reassigning}>Confirm Transfer</Button>
            </div>
          </div>
        </div>
      )}

      {/* Lead Details Drawer */}
      <LeadDetailsDrawer
        isOpen={Boolean(selectedLead)}
        onClose={() => setSelectedLead(null)}
        lead={selectedLead}
        onReassign={(lead) => {
          setReassignModalLead(lead);
          setTargetRepId(lead.assignedRepId === 'u-liam' ? 'u-8' : 'u-liam');
        }}
      />

      {/* Deal Details Drawer */}
      <DealDetailsDrawer
        isOpen={Boolean(selectedDeal)}
        onClose={() => setSelectedDeal(null)}
        deal={selectedDeal}
      />
    </div>
  );
};
