import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { useCrmSync } from '../../hooks/useCrmSync';
import { Lead, LeadSource, LeadStatus } from '../../types/crm';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ForwardLeadModal } from '../../components/crm/ForwardLeadModal';
import { LeadScoreModal } from '../../components/ai/LeadScoreModal';
import { ExportButtons } from '../../components/common/ExportButtons';
import {
  Target,
  Plus,
  Search,
  Filter,
  Sparkles,
  Send,
  Eye,
  CheckCircle2,
  FileSpreadsheet,
  Download,
  Building
} from 'lucide-react';

export const LeadsPage: React.FC = () => {
  const { tenantId, isPlatformAdmin, currentUser } = useAuth();
  const [leads, setLeads] = useState<Lead[]>(() => crmStorage.getLeads(tenantId, isPlatformAdmin));
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals
  const [forwardModalLead, setForwardModalLead] = useState<Lead | null>(null);
  const [scoreModalLead, setScoreModalLead] = useState<Lead | null>(null);
  const [createLeadModalOpen, setCreateLeadModalOpen] = useState(false);

  // New Lead Form State
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    company: '',
    title: '',
    source: 'Website' as LeadSource,
    notes: '',
  });

  const refreshLeads = () => {
    setLeads(crmStorage.getLeads(tenantId, isPlatformAdmin));
  };

  useCrmSync(refreshLeads);

  useEffect(() => {
    refreshLeads();
  }, [tenantId, isPlatformAdmin]);

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName || !formData.email || !formData.company) return;

    crmStorage.createLead({
      tenantId,
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      phone: formData.phone,
      company: formData.company,
      title: formData.title,
      source: formData.source,
      status: 'VALIDATED',
      assignedToId: currentUser?.id,
      assignedToName: currentUser?.name,
      assignedRole: currentUser?.role,
      notes: formData.notes,
    });

    refreshLeads();
    setCreateLeadModalOpen(false);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      company: '',
      title: '',
      source: 'Website',
      notes: '',
    });
  };

  const handleConvertLead = (leadId: string) => {
    if (!currentUser) return;
    crmStorage.convertLeadToCustomer(leadId, currentUser);
    refreshLeads();
  };

  const filteredLeads = leads.filter(l => {
    const matchesSearch =
      l.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || l.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const leadExportHeaders = ['Lead Name', 'Company', 'Title', 'Email', 'Phone', 'Source', 'Status', 'AI Score', 'Assigned To'];
  const leadExportRows = filteredLeads.map(l => [
    `${l.firstName} ${l.lastName}`,
    l.company,
    l.title,
    l.email,
    l.phone,
    l.source,
    l.status,
    l.aiScore,
    l.assignedToName,
  ]);

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Lead Management &amp; AI Scoring
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Capture prospects, trigger explainable multi-factor scoring, forward qualified accounts, and convert to Customers.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <ExportButtons
            title="ARSP CRM — Lead Management Extract"
            subtitle="Prospect Capture, AI Scoring & Ownership Report"
            filename="arsp_leads_export"
            headers={leadExportHeaders}
            rows={leadExportRows}
          />
          <Button
            variant="primary"
            size="sm"
            onClick={() => setCreateLeadModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            Create New Lead
          </Button>
        </div>
      </div>

      {/* Controls Bar: Search & Status Filter */}
      <div className="p-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search leads by name, email, or company..."
            className="w-full px-3.5 py-2 pl-9 rounded-xl border border-slate-300 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-1 focus:ring-brand-blue"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-[11px] font-bold text-slate-500 uppercase">Status:</span>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-800 dark:text-slate-200 text-xs font-semibold focus:outline-none"
          >
            <option value="ALL">All Statuses ({leads.length})</option>
            <option value="NEW">NEW</option>
            <option value="VALIDATED">VALIDATED</option>
            <option value="SCORED">SCORED</option>
            <option value="SHORTLISTED">SHORTLISTED</option>
            <option value="QUALIFIED">QUALIFIED</option>
            <option value="CONVERTED">CONVERTED</option>
          </select>
        </div>
      </div>

      {/* Leads Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">Lead Name / Title</th>
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">AI Score</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Current Owner</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {filteredLeads.map(lead => (
                <tr key={lead.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/70 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {lead.firstName} {lead.lastName}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {lead.email} &bull; {lead.phone}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                    {lead.company}
                    <div className="text-[11px] text-slate-400 font-normal">{lead.title}</div>
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="font-medium text-slate-600 dark:text-slate-300">
                      {lead.source}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <button
                      onClick={() => setScoreModalLead(lead)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20 font-bold font-mono transition-all"
                      title="Inspect Explainable AI Score Factor Weights"
                    >
                      <Sparkles className="w-3 h-3 text-cyan-500" />
                      <span>{lead.aiScore} / 100</span>
                    </button>
                  </td>

                  <td className="py-3.5 px-4">
                    <Badge
                      variant={
                        lead.status === 'CONVERTED' || lead.status === 'QUALIFIED'
                          ? 'success'
                          : lead.status === 'SHORTLISTED'
                          ? 'info'
                          : lead.status === 'SCORED'
                          ? 'ai'
                          : 'neutral'
                      }
                      size="sm"
                    >
                      {lead.status}
                    </Badge>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      {lead.assignedToName || 'Unassigned'}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {lead.assignedRole || 'Inbound Pool'}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-right space-x-1.5">
                    <button
                      onClick={() => setScoreModalLead(lead)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-border-dark text-slate-500 hover:text-brand-blue hover:bg-slate-100 dark:hover:bg-surface-dark-elevated transition-colors"
                      title="View AI Scoring Breakdown"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => setForwardModalLead(lead)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-border-dark text-slate-500 hover:text-brand-blue hover:bg-slate-100 dark:hover:bg-surface-dark-elevated transition-colors"
                      title="Forward Lead to Manager/Rep"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>

                    {lead.status !== 'CONVERTED' && (
                      <button
                        onClick={() => handleConvertLead(lead.id)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-all inline-flex items-center gap-1 shadow-sm"
                        title="Convert to Customer & Opportunity"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Convert</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Lead Modal */}
      {createLeadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
              Capture & Validate New Lead
            </h3>

            <form onSubmit={handleCreateLead} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={e => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.lastName}
                    onChange={e => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Work Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Company Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.company}
                    onChange={e => setFormData({ ...formData, company: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Job Title</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">Lead Source</label>
                <select
                  value={formData.source}
                  onChange={e => setFormData({ ...formData, source: e.target.value as LeadSource })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
                >
                  <option value="Website">Website</option>
                  <option value="Business Development">Business Development</option>
                  <option value="Campaign">Campaign</option>
                  <option value="Referral">Referral</option>
                  <option value="Direct Entry">Direct Entry</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button variant="ghost" size="sm" type="button" onClick={() => setCreateLeadModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Save & AI Score Lead
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modals */}
      <ForwardLeadModal
        lead={forwardModalLead}
        isOpen={!!forwardModalLead}
        onClose={() => setForwardModalLead(null)}
        onForwarded={refreshLeads}
      />

      <LeadScoreModal
        lead={scoreModalLead}
        isOpen={!!scoreModalLead}
        onClose={() => setScoreModalLead(null)}
      />
    </div>
  );
};
