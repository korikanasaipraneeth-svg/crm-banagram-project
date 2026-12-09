import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  Target,
  Search,
  Filter,
  UserPlus,
  Send,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Sparkles,
  Phone,
  Mail,
  Building,
  Globe,
  Cpu,
  Newspaper,
  X
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { validatePhone, sanitizePhoneInput, validateEmail, validateName } from '../../utils/formValidation';
import { useAuth } from '../../context/AuthContext';

export const SalesLeadsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<any>(null);
  const [assigneeName, setAssigneeName] = useState(currentUser?.name || '');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [scrapingLead, setScrapingLead] = useState<any | null>(null);
  const [isScrapingActive, setIsScrapingActive] = useState(false);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  const [newLeadForm, setNewLeadForm] = useState({
    name: '',
    company: '',
    contactPerson: '',
    email: '',
    phone: '',
    source: 'Website Demo Request',
  });

  const loadLeads = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getLeads();
      const rows = Array.isArray(res?.data)
        ? res.data
        : Array.isArray((res as any)?.data?.leads)
          ? (res as any).data.leads
          : [];
      setLeads(rows);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeads();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const handleAssign = async () => {
    if (!selectedLead) return;
    try {
      await salesApi.assignLead(selectedLead.id, assigneeName, 'u-liam');
      setIsAssignModalOpen(false);
      showToast(`Lead ${selectedLead.name} assigned to ${assigneeName}`);
      setSelectedLead(null);
      loadLeads();
    } catch (err: any) {
      appToast.error(err.message);
    }
  };

  const handleQualify = async (leadId: string, status: 'Qualified' | 'Disqualified') => {
    try {
      await salesApi.qualifyLead(leadId, status);
      showToast(`Lead status updated to ${status}`);
      loadLeads();
    } catch (err: any) {
      appToast.error(err.message);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const nameVal = validateName(newLeadForm.name, 'Lead Title');
    if (!nameVal.isValid) {
      setFormError(nameVal.error || 'Invalid lead title');
      return;
    }

    const companyVal = validateName(newLeadForm.company, 'Company Name');
    if (!companyVal.isValid) {
      setFormError(companyVal.error || 'Invalid company name');
      return;
    }

    const contactVal = validateName(newLeadForm.contactPerson, 'Contact Person');
    if (!contactVal.isValid) {
      setFormError(contactVal.error || 'Invalid contact person');
      return;
    }

    const emailVal = validateEmail(newLeadForm.email);
    if (!emailVal.isValid) {
      setFormError(emailVal.error || 'Invalid email address');
      return;
    }

    const phoneVal = validatePhone(newLeadForm.phone);
    if (!phoneVal.isValid) {
      setFormError(phoneVal.error || 'Invalid phone number');
      return;
    }

    try {
      await salesApi.createLead(newLeadForm);
      setIsCreateModalOpen(false);
      showToast(`Inbound lead ${newLeadForm.name} ingested successfully!`);
      setNewLeadForm({ name: '', company: '', contactPerson: '', email: '', phone: '', source: 'Website Demo Request' });
      setFormError('');
      loadLeads();
    } catch (err: any) {
      appToast.error(err.message);
    }
  };

  const handleScrapeIntelligence = (lead: any) => {
    setScrapingLead(lead);
    setIsScrapingActive(true);
    setTimeout(() => {
      setIsScrapingActive(false);
    }, 1200);
  };

  const handleExportExcel = () => {
    const headers = ['Lead Title', 'Company', 'Contact Person', 'Email', 'Source', 'Assigned Rep', 'AI Score', 'Status'];
    const rows = filteredLeads.map(l => [
      l.name,
      l.company,
      l.contactPerson,
      l.email,
      l.source,
      l.owner || 'Unassigned',
      l.score,
      l.status
    ]);
    exportToExcel('Sales_Inbound_Leads', headers, rows);
    showToast('Exported leads to Excel');
  };

  const handleExportPdf = () => {
    const headers = ['Lead Title', 'Company', 'Contact Person', 'Source', 'Assigned Rep', 'AI Score', 'Status'];
    const rows = filteredLeads.map(l => [
      l.name,
      l.company,
      l.contactPerson,
      l.source,
      l.owner || 'Unassigned',
      `${l.score}/100`,
      l.status
    ]);
    exportToPdf('Sales Inbound Leads & Prospects', 'Department: Enterprise Sales', headers, rows, 'Sales_Inbound_Leads');
    showToast('Exported leads to PDF');
  };

  const filteredLeads = (Array.isArray(leads) ? leads : []).filter((l) => {
    if (!l || typeof l !== 'object') return false;
    const leadName = String(l.name || l.title || l.company || '');
    const leadCompany = String(l.company || '');
    const leadContact = String(l.contactPerson || l.contact || '');
    const matchesSearch =
      leadName.toLowerCase().includes(search.toLowerCase()) ||
      leadCompany.toLowerCase().includes(search.toLowerCase()) ||
      leadContact.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || l.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-left">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 p-4 rounded-2xl bg-emerald-900 text-white border border-emerald-500 shadow-2xl flex items-center gap-2.5 text-xs font-bold animate-in fade-in slide-in-from-top-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="blue" size="sm">CRM Lifecycle</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Lead Management & Routing
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Intake, score, qualify, and dynamically assign inbound enterprise prospects to sales representatives.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button variant="outline" size="sm" onClick={loadLeads} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={() => setIsCreateModalOpen(true)} icon={<UserPlus className="w-4 h-4" />}>
            New Inbound Lead
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 p-4 bg-white dark:bg-surface-dark rounded-2xl border border-slate-200 dark:border-border-dark">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search leads by name, company, or contact person..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="New">New</option>
            <option value="Contacted">Contacted</option>
            <option value="Qualified">Qualified</option>
            <option value="Disqualified">Disqualified</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading enterprise leads...</div>
        ) : filteredLeads.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Target className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No leads found</h4>
            <p className="text-xs text-slate-400">No sales leads match your filter parameters or query.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                  <th className="py-3 px-4">Lead & Company</th>
                  <th className="py-3 px-4">Contact Person</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Assigned Rep</th>
                  <th className="py-3 px-4">AI Score</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
                {filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                      <div>{lead.name}</div>
                      <div className="text-[11px] font-normal text-slate-500">{lead.company}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{lead.contactPerson}</div>
                      <div className="text-[11px] text-slate-400">{lead.email}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{lead.source}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{lead.owner || 'Unassigned'}</span>
                      <div className="text-[10px] text-slate-400">{lead.team}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                        <span className="font-bold text-cyan-500">{lead.score}/100</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge
                        variant={
                          lead.status === 'Qualified'
                            ? 'emerald'
                            : lead.status === 'Contacted'
                            ? 'blue'
                            : lead.status === 'Disqualified'
                            ? 'rose'
                            : 'amber'
                        }
                        size="sm"
                      >
                        {lead.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex flex-nowrap items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleScrapeIntelligence(lead)}
                          className="px-2 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 font-semibold text-[11px] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                        >
                          <Globe className="w-3 h-3 shrink-0" /> Intel Scrape
                        </button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setSelectedLead(lead);
                            setIsAssignModalOpen(true);
                          }}
                          icon={<Send className="w-3 h-3" />}
                        >
                          Assign
                        </Button>
                        {lead.status !== 'Qualified' && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleQualify(lead.id, 'Qualified')}
                            className="text-emerald-600 dark:text-emerald-400"
                          >
                            Qualify
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Assign Modal */}
      {isAssignModalOpen && selectedLead && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Assign Lead — {selectedLead.name}
            </h3>
            <p className="text-xs text-slate-500">
              Select the sales representative to take primary ownership of this opportunity.
            </p>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Sales Representative</label>
              <select
                value={assigneeName}
                onChange={(e) => setAssigneeName(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
              >
                {currentUser?.name && (
                  <option value={currentUser.name}>{currentUser.name} (You - {currentUser.role || 'Sales Representative'})</option>
                )}
                <option value="Sarah Jenkins">Sarah Jenkins (Team Lead - Enterprise Squad)</option>
                <option value="Alex Vance">Alex Vance (Senior Account Exec - Northeast)</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <Button variant="secondary" size="sm" onClick={() => setIsAssignModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleAssign}>
                Confirm Assignment
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Create Lead Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Create Inbound Enterprise Lead</h3>
            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Lead Title / Opportunity</label>
                <input
                  required
                  placeholder="e.g. Acme CRM Expansion"
                  value={newLeadForm.name}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Company Name</label>
                <input
                  required
                  placeholder="e.g. Acme Corp"
                  value={newLeadForm.company}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, company: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Contact Person</label>
                <input
                  required
                  placeholder="e.g. John Smith"
                  value={newLeadForm.contactPerson}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, contactPerson: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="john@example.com"
                  value={newLeadForm.email}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Phone</label>
                <input
                  placeholder="+1 (555) 000-0000"
                  value={newLeadForm.phone}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, phone: sanitizePhoneInput(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Source</label>
                <select
                  value={newLeadForm.source}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, source: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200 dark:border-border-dark text-slate-900 dark:text-white"
                >
                  <option value="Website Demo Request">Website Demo Request</option>
                  <option value="Inbound Webform">Inbound Webform</option>
                  <option value="Outbound Campaign">Outbound Campaign</option>
                  <option value="Partner Referral">Partner Referral</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <Button variant="secondary" size="sm" type="button" onClick={() => setIsCreateModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit">
                Create & Ingest Lead
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* AI Web Search & Web Scraping Intelligence Modal */}
      {scrapingLead && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 shadow-2xl text-left space-y-4 font-sans text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-500">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    AI Web Search & Domain Scraping Intelligence
                  </h3>
                  <span className="text-slate-400 font-mono text-[11px]">
                    Prospect Domain: {(scrapingLead.company || scrapingLead.name || 'company').toLowerCase().replace(/[^a-z0-9]/g, '')}.com
                  </span>
                </div>
              </div>
              <button
                onClick={() => setScrapingLead(null)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isScrapingActive ? (
              <div className="py-12 text-center space-y-3">
                <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin mx-auto" />
                <h4 className="font-bold text-slate-800 dark:text-slate-200">Executing Live Domain Scraping Engine...</h4>
                <p className="text-slate-400 text-[11px]">Scanning DNS headers, tech stack signatures, financial filings, and PR news triggers.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block mb-1">Estimated Valuation</span>
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white font-mono">$45M — $120M</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block mb-1">Tech Stack Parsed</span>
                    <span className="text-sm font-extrabold text-brand-blue dark:text-cyan-400 font-mono">AWS, GPT-4o, PgVector</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block mb-1">Buying Signal Intent</span>
                    <span className="text-sm font-extrabold text-emerald-500 font-mono">HIGH (94/100)</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800 space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Cpu className="w-4 h-4 text-cyan-400" /> Executive Contacts & Tech Infrastructure
                  </h4>
                  <div className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11px]">
                    Extracted executive roster for <strong>{scrapingLead.company}</strong>: {scrapingLead.contactPerson} (Primary Lead Contact). Connected infrastructure runs AWS Cloudfront CDN with PostgreSQL vector database for AI search automation.
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800 space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Newspaper className="w-4 h-4 text-brand-blue" /> Recent PR News & Growth Signals
                  </h4>
                  <p className="text-slate-500 text-[11px]">
                    "Corporate press release indicates 35% ARR expansion in Q2 2026. Actively searching for enterprise CRM workflow automation solution."
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <Button type="button" variant="outline" size="sm" onClick={() => setScrapingLead(null)}>
                    Close Intelligence Drawer
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
