import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { authApi } from '../../services/authApi';
import { useCrmSync } from '../../hooks/useCrmSync';
import { Lead, LeadSource, LeadStatus } from '../../types/crm';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ForwardLeadModal } from '../../components/crm/ForwardLeadModal';
import { LeadScoreModal } from '../../components/ai/LeadScoreModal';
import { ExportButtons } from '../../components/common/ExportButtons';
import { LiveUpdateBadge } from '../../components/common/LiveUpdateBadge';
import { Pagination } from '../../components/common/Pagination';
import { BulkActionBar, BulkActionItem } from '../../components/common/BulkActionBar';
import { FilterBar, FilterConfig } from '../../components/common/FilterBar';
import { ColumnVisibilityDropdown } from '../../components/common/ColumnVisibilityDropdown';
import { useTableSelection } from '../../hooks/useTableSelection';
import { useColumnVisibility, ColumnDefinition } from '../../hooks/useColumnVisibility';
import { exportToExcel } from '../../utils/exportUtils';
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
  const [leads, setLeads] = useState<Lead[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [ownerFilter, setOwnerFilter] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(true);

  // Table Column Definitions
  const leadColumns: ColumnDefinition[] = [
    { id: 'select', label: 'Select', alwaysVisible: true },
    { id: 'name', label: 'Lead Name / Title', alwaysVisible: true },
    { id: 'company', label: 'Company', defaultVisible: true },
    { id: 'source', label: 'Source', defaultVisible: true },
    { id: 'aiScore', label: 'AI Score', defaultVisible: true },
    { id: 'status', label: 'Status', defaultVisible: true },
    { id: 'owner', label: 'Current Owner', defaultVisible: true },
    { id: 'actions', label: 'Actions', alwaysVisible: true },
  ];

  const {
    isVisible: isColVisible,
    toggleColumn,
    resetToDefaults: resetColumns,
    showAllColumns,
    visibleCount: visibleColumnsCount,
    totalConfigurableCount,
  } = useColumnVisibility('leads', leadColumns);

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

  const fetchLeads = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/v1/leads', {
        headers: authApi.getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          setLeads(data.data);
        }
      } else {
        console.warn(`[LeadsPage] Backend returned status ${res.status}`);
      }
    } catch (err) {
      console.error('Failed to load leads', err);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshLeads = () => {
    fetchLeads();
  };

  const { isLiveUpdated, timeAgoText, triggerManualRefresh } = useCrmSync(refreshLeads);

  useEffect(() => {
    fetchLeads();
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

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filteredLeads = leads.filter(l => {
    const matchesSearch =
      l.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || l.status === statusFilter;
    const matchesSource = sourceFilter === 'ALL' || l.source === sourceFilter;
    const matchesOwner =
      ownerFilter === 'ALL' ||
      (ownerFilter === 'MINE' && currentUser && l.assignedToId === currentUser.id) ||
      (ownerFilter === 'ASSIGNED' && Boolean(l.assignedToId)) ||
      (ownerFilter === 'UNASSIGNED' && !l.assignedToId);

    return matchesSearch && matchesStatus && matchesSource && matchesOwner;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, sourceFilter, ownerFilter]);

  const {
    selectedIds,
    selectedItems,
    selectedCount,
    isSelected,
    toggleSelect,
    clearSelection,
    toggleSelectAll,
    isAllSelected,
    isSomeSelected,
  } = useTableSelection(filteredLeads);

  const paginatedLeads = filteredLeads.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleBulkQualify = () => {
    selectedItems.forEach(item => {
      crmStorage.updateLead(item.id, { status: 'QUALIFIED' });
    });
    refreshLeads();
    clearSelection();
  };

  const handleBulkConvert = () => {
    if (!currentUser) return;
    selectedItems.forEach(item => {
      crmStorage.convertLeadToCustomer(item.id, currentUser);
    });
    refreshLeads();
    clearSelection();
  };

  const handleBulkExport = () => {
    const headers = ['Lead Name', 'Company', 'Title', 'Email', 'Phone', 'Source', 'Status', 'AI Score'];
    const rows = selectedItems.map(l => [
      `${l.firstName} ${l.lastName}`,
      l.company,
      l.title,
      l.email,
      l.phone,
      l.source,
      l.status,
      l.aiScore,
    ]);
    exportToExcel('Bulk_Selected_Leads.xlsx', headers, rows);
  };

  const bulkActions: BulkActionItem[] = [
    {
      id: 'bulk-qualify',
      label: 'Mark Qualified',
      variant: 'primary',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
      onClick: handleBulkQualify,
    },
    {
      id: 'bulk-convert',
      label: 'Convert to Accounts',
      variant: 'secondary',
      icon: <Sparkles className="w-3.5 h-3.5 text-cyan-400" />,
      onClick: handleBulkConvert,
    },
    {
      id: 'bulk-export',
      label: 'Export Selected',
      variant: 'outline',
      icon: <Download className="w-3.5 h-3.5" />,
      onClick: handleBulkExport,
    },
  ];

  const leadExportHeaders = ['Lead Name', 'Company', 'Title', 'Email', 'Phone', 'Source', 'Status', 'AI Score', 'Assigned To'];
  const leadExportRows = filteredLeads.map(l => [
    `${l.firstName} ${l.lastName}`,
    l.company,
    l.title || '',
    l.email,
    l.phone || '',
    l.source,
    l.status,
    l.aiScore ?? 0,
    l.assignedToName || '',
  ]);

  const filterConfigs: FilterConfig[] = [
    {
      id: 'status',
      label: 'Status',
      value: statusFilter,
      options: [
        { label: 'NEW', value: 'NEW' },
        { label: 'VALIDATED', value: 'VALIDATED' },
        { label: 'SCORED', value: 'SCORED' },
        { label: 'SHORTLISTED', value: 'SHORTLISTED' },
        { label: 'QUALIFIED', value: 'QUALIFIED' },
        { label: 'CONVERTED', value: 'CONVERTED' },
      ],
    },
    {
      id: 'source',
      label: 'Source',
      value: sourceFilter,
      options: [
        { label: 'Website', value: 'Website' },
        { label: 'Business Development', value: 'Business Development' },
        { label: 'Campaign', value: 'Campaign' },
        { label: 'Referral', value: 'Referral' },
        { label: 'Direct Entry', value: 'Direct Entry' },
      ],
    },
    {
      id: 'owner',
      label: 'Owner',
      value: ownerFilter,
      options: [
        { label: 'Assigned to Me', value: 'MINE' },
        { label: 'Any Assigned Owner', value: 'ASSIGNED' },
        { label: 'Unassigned Leads', value: 'UNASSIGNED' },
      ],
    },
  ];

  const handleFilterChange = (id: string, val: string) => {
    if (id === 'status') setStatusFilter(val);
    if (id === 'source') setSourceFilter(val);
    if (id === 'owner') setOwnerFilter(val);
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setSourceFilter('ALL');
    setOwnerFilter('ALL');
  };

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
          <LiveUpdateBadge
            isLiveUpdated={isLiveUpdated}
            timeAgoText={timeAgoText}
            onRefresh={triggerManualRefresh}
          />
          <ExportButtons
            title="TENANTHRX CRM — Lead Management Extract"
            subtitle="Prospect Capture, AI Scoring & Ownership Report"
            filename="tenanthrx_leads_export"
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

      {/* Standardized FilterBar with Column Management Slot */}
      <FilterBar
        searchPlaceholder="Search leads by name, email, or company..."
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        filters={filterConfigs}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        totalResults={filteredLeads.length}
        extraControls={
          <ColumnVisibilityDropdown
            columns={leadColumns}
            isVisible={isColVisible}
            onToggleColumn={toggleColumn}
            onResetToDefaults={resetColumns}
            onShowAll={showAllColumns}
            visibleCount={visibleColumnsCount}
            totalConfigurableCount={totalConfigurableCount}
          />
        }
      />

      {/* Bulk Action Bar */}
      <BulkActionBar
        selectedCount={selectedCount}
        totalCount={filteredLeads.length}
        onClearSelection={clearSelection}
        actions={bulkActions}
      />

      {/* Leads Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {isColVisible('select') && (
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={el => {
                        if (el) el.indeterminate = isSomeSelected;
                      }}
                      onChange={toggleSelectAll}
                      aria-label="Select all leads"
                      className="w-4 h-4 rounded border-slate-300 dark:border-border-dark text-brand-blue focus:ring-brand-blue cursor-pointer"
                    />
                  </th>
                )}
                {isColVisible('name') && <th className="py-3 px-4">Lead Name / Title</th>}
                {isColVisible('company') && <th className="py-3 px-4">Company</th>}
                {isColVisible('source') && <th className="py-3 px-4">Source</th>}
                {isColVisible('aiScore') && <th className="py-3 px-4">AI Score</th>}
                {isColVisible('status') && <th className="py-3 px-4">Status</th>}
                {isColVisible('owner') && <th className="py-3 px-4">Current Owner</th>}
                {isColVisible('actions') && <th className="py-3 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
              {paginatedLeads.length === 0 ? (
                <tr>
                  <td
                    colSpan={leadColumns.filter(c => isColVisible(c.id)).length}
                    className="py-12 text-center text-slate-500 dark:text-slate-400"
                  >
                    <p className="font-semibold text-sm">No leads match your filter criteria.</p>
                    <p className="text-xs mt-1">Try adjusting search keywords or clearing active filters.</p>
                  </td>
                </tr>
              ) : (
                paginatedLeads.map(lead => (
                  <tr
                    key={lead.id}
                    className={`hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/70 transition-colors ${
                      isSelected(lead.id) ? 'bg-brand-blue/5 dark:bg-brand-blue/10' : ''
                    }`}
                  >
                    {isColVisible('select') && (
                      <td className="py-3.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected(lead.id)}
                          onChange={() => toggleSelect(lead.id)}
                          aria-label={`Select ${lead.firstName} ${lead.lastName}`}
                          className="w-4 h-4 rounded border-slate-300 dark:border-border-dark text-brand-blue focus:ring-brand-blue cursor-pointer"
                        />
                      </td>
                    )}
                    {isColVisible('name') && (
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {lead.firstName} {lead.lastName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {lead.email} &bull; {lead.phone}
                        </div>
                      </td>
                    )}

                    {isColVisible('company') && (
                      <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                        {lead.company}
                        <div className="text-[11px] text-slate-400 font-normal">{lead.title}</div>
                      </td>
                    )}

                    {isColVisible('source') && (
                      <td className="py-3.5 px-4">
                        <span className="font-medium text-slate-600 dark:text-slate-300">
                          {lead.source}
                        </span>
                      </td>
                    )}

                    {isColVisible('aiScore') && (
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
                    )}

                    {isColVisible('status') && (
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
                    )}

                    {isColVisible('owner') && (
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {lead.assignedToName || 'Unassigned'}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {lead.assignedRole || 'Inbound Pool'}
                        </div>
                      </td>
                    )}

                    {isColVisible('actions') && (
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
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <Pagination
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={filteredLeads.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[5, 10, 20, 50]}
        />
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
