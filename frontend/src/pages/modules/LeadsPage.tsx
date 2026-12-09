import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/authApi';
import { useCrmSync } from '../../hooks/useCrmSync';
import { Lead, LeadSource, LeadStatus } from '../../types/crm';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ForwardLeadModal } from '../../components/crm/ForwardLeadModal';
import { LeadScoreModal } from '../../components/ai/LeadScoreModal';
import { LeadScoringModal as DeterministicLeadScoringModal } from '../../components/leads/LeadScoringModal';
import { salesTeamsApi } from '../../services/phase3bApi';
import { appToast } from '../../context/ToastContext';
import { ExportButtons } from '../../components/common/ExportButtons';
import { LiveUpdateBadge } from '../../components/common/LiveUpdateBadge';
import { Pagination } from '../../components/common/Pagination';
import { BulkActionBar, BulkActionItem } from '../../components/common/BulkActionBar';
import { FilterBar, FilterConfig } from '../../components/common/FilterBar';
import { ColumnVisibilityDropdown } from '../../components/common/ColumnVisibilityDropdown';
import { useTableSelection } from '../../hooks/useTableSelection';
import { useColumnVisibility, ColumnDefinition } from '../../hooks/useColumnVisibility';
import { exportToExcel } from '../../utils/exportUtils';
import { RecordChatter } from '../../components/chatter/RecordChatter';
import { ActivityPanel } from '../../components/activities/ActivityPanel';
import { leadLifecycleApi } from '../../services/phase2Api';
import { DynamicCustomFieldsSection } from '../../components/customFields/DynamicCustomFieldsSection';
import { SavedViewsToolbar } from '../../components/customFields/SavedViewsToolbar';
import { LeadIntelligencePanel } from '../../components/leads/LeadIntelligencePanel';
import { PredictiveScoreCard } from '../../components/leads/PredictiveScoreCard';
import { customFieldsApi } from '../../services/phase3eApi';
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
  Building,
  MessageSquare,
  GitMerge,
  X,
  AlertCircle,
  Upload
} from 'lucide-react';

export const LeadsPage: React.FC = () => {
  const { tenantId, isPlatformAdmin, currentUser } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [ownerFilter, setOwnerFilter] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);
  const [deterministicScoreLead, setDeterministicScoreLead] = useState<Lead | null>(null);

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
  const [createCustomFields, setCreateCustomFields] = useState<Record<string, any>>({});
  const [createDuplicateWarnings, setCreateDuplicateWarnings] = useState<any[]>([]);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importCsvText, setImportCsvText] = useState('');
  const [importPreview, setImportPreview] = useState<any | null>(null);
  const [importSkipDuplicates, setImportSkipDuplicates] = useState(true);
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [detailCustomFields, setDetailCustomFields] = useState<Record<string, any>>({});
  const [savedViewRows, setSavedViewRows] = useState<any[] | null>(null);

  // Phase 2B: Lead Detail Drawer (Chatter + Activities), Transactional Conversion, Duplicate Merge
  const [detailLead, setDetailLead] = useState<Lead | null>(null);
  const [convertModalLead, setConvertModalLead] = useState<Lead | null>(null);
  const [convertCreateOpp, setConvertCreateOpp] = useState(true);
  const [convertOppTitle, setConvertOppTitle] = useState('');
  const [convertOppValue, setConvertOppValue] = useState('25000');
  const [converting, setConverting] = useState(false);
  const [convertError, setConvertError] = useState<string | null>(null);
  const [convertResult, setConvertResult] = useState<{
    leadId: string;
    customerId: string;
    contactId: string;
    dealId: string | null;
    preservedCounts: { chatterMessages: number; attachments: number; followers: number; plannedActivitiesMoved: number };
  } | null>(null);

  const [mergeModalLead, setMergeModalLead] = useState<Lead | null>(null);
  const [duplicates, setDuplicates] = useState<any[]>([]);
  const [selectedDupIds, setSelectedDupIds] = useState<string[]>([]);
  const [loadingDups, setLoadingDups] = useState(false);
  const [merging, setMerging] = useState(false);
  const [mergeError, setMergeError] = useState<string | null>(null);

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
    utmSource: '',
    utmMedium: '',
    utmCampaign: '',
    recurringRevenue: '',
    recurringPlanMonths: '0',
  });

  const fetchLeads = async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const res = await fetch('/api/v1/leads', {
        headers: authApi.getAuthHeaders()
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && Array.isArray(data.data)) {
        setLeads(data.data);
      } else {
        setFetchError(data.error || `Failed to load leads (HTTP ${res.status})`);
      }
    } catch (err: any) {
      console.error('Failed to load leads', err);
      setFetchError(err?.message || 'Unable to reach backend leads service.');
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

  // Real-time fuzzy duplicate detection inside Create Lead modal
  useEffect(() => {
    if (!createLeadModalOpen) {
      setCreateDuplicateWarnings([]);
      return;
    }
    const email = formData.email.trim();
    const phone = formData.phone.trim();
    const company = formData.company.trim();
    if (!email && !phone && company.length < 3) {
      setCreateDuplicateWarnings([]);
      return;
    }
    const timer = setTimeout(() => {
      leadLifecycleApi
        .findDuplicates({
          email: email || undefined,
          phone: phone || undefined,
          company: company.length >= 3 ? company : undefined,
        })
        .then((res) => {
          setCreateDuplicateWarnings(Array.isArray(res?.data) ? res.data.slice(0, 3) : []);
        })
        .catch(() => {
          setCreateDuplicateWarnings([]);
        });
    }, 350);
    return () => clearTimeout(timer);
  }, [createLeadModalOpen, formData.email, formData.phone, formData.company]);

  const handlePreviewCsvImport = async () => {
    if (!importCsvText.trim() || importLoading) return;
    setImportLoading(true);
    setImportError(null);
    try {
      const res = await leadLifecycleApi.previewCsvImport(importCsvText);
      setImportPreview(res.data);
    } catch (err: any) {
      setImportError(err?.message || 'Failed to preview CSV.');
      setImportPreview(null);
    } finally {
      setImportLoading(false);
    }
  };

  const handleExecuteCsvImport = async () => {
    if (!importCsvText.trim() || importLoading) return;
    setImportLoading(true);
    setImportError(null);
    try {
      const res = await leadLifecycleApi.executeCsvImport(importCsvText, importSkipDuplicates);
      appToast.success(`Imported ${res.data.importedCount} lead(s) (${res.data.skippedDuplicatesCount} duplicate(s) skipped).`);
      setImportModalOpen(false);
      setImportCsvText('');
      setImportPreview(null);
      await fetchLeads();
    } catch (err: any) {
      setImportError(err?.message || 'Failed to import CSV.');
    } finally {
      setImportLoading(false);
    }
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName || !formData.email || !formData.company || isSubmittingLead) return;

    setIsSubmittingLead(true);
    try {
      const res = await fetch('/api/v1/leads', {
        method: 'POST',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          company: formData.company,
          title: formData.title,
          source: formData.source,
          status: 'NEW',
          notes: formData.notes,
          utmSource: formData.utmSource.trim() || null,
          utmMedium: formData.utmMedium.trim() || null,
          utmCampaign: formData.utmCampaign.trim() || null,
          recurringRevenue: Number(formData.recurringRevenue || 0),
          recurringPlanMonths: Number(formData.recurringPlanMonths || 0),
          ...(Object.keys(createCustomFields).length > 0 ? { customFields: createCustomFields } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        appToast.error(data.error || 'Failed to create lead.');
        return;
      }

      appToast.success('Lead created successfully.');
      await fetchLeads();
      setCreateLeadModalOpen(false);
      setCreateCustomFields({});
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        company: '',
        title: '',
        source: 'Website',
        notes: '',
        utmSource: '',
        utmMedium: '',
        utmCampaign: '',
        recurringRevenue: '',
        recurringPlanMonths: '0',
      });
    } catch (err: any) {
      appToast.error(err?.message || 'Network error while creating lead.');
    } finally {
      setIsSubmittingLead(false);
    }
  };

  const openConvertModal = (lead: Lead) => {
    setConvertModalLead(lead);
    setConvertCreateOpp(true);
    setConvertOppTitle(`${lead.company || `${lead.firstName} ${lead.lastName}`.trim()} — Opportunity`);
    setConvertOppValue('25000');
    setConvertError(null);
    setConvertResult(null);
  };

  const handleConfirmTransactionalConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertModalLead || converting) return;
    setConverting(true);
    setConvertError(null);
    try {
      const res = await leadLifecycleApi.convertTransactional(convertModalLead.id, {
        createOpportunity: convertCreateOpp,
        opportunityTitle: convertOppTitle.trim() || undefined,
        opportunityValue: Number(convertOppValue || 0),
      });
      setConvertResult(res.data);
      refreshLeads();
    } catch (err: any) {
      setConvertError(err?.message || 'Failed to convert lead.');
    } finally {
      setConverting(false);
    }
  };

  const openMergeModal = async (lead: Lead) => {
    setMergeModalLead(lead);
    setDuplicates([]);
    setSelectedDupIds([]);
    setMergeError(null);
    setLoadingDups(true);
    try {
      const res = await leadLifecycleApi.findDuplicates({
        email: lead.email,
        phone: lead.phone,
        company: lead.company,
        excludeLeadId: lead.id,
      });
      setDuplicates(res.data || []);
    } catch (err: any) {
      setMergeError(err?.message || 'Failed to search duplicates.');
    } finally {
      setLoadingDups(false);
    }
  };

  const handleConfirmMerge = async () => {
    if (!mergeModalLead || selectedDupIds.length === 0 || merging) return;
    setMerging(true);
    setMergeError(null);
    try {
      await leadLifecycleApi.mergeLeads(mergeModalLead.id, selectedDupIds);
      setMergeModalLead(null);
      refreshLeads();
    } catch (err: any) {
      setMergeError(err?.message || 'Failed to merge duplicate leads.');
    } finally {
      setMerging(false);
    }
  };

  const handleConvertLead = (leadId: string) => {
    const found = leads.find((l) => l.id === leadId);
    if (found) openConvertModal(found);
  };

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filteredLeads = leads.filter(l => {
    const matchesSearch =
      l.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (l?.company || '').toLowerCase().includes((searchTerm || '').toLowerCase()) ||
      (l?.email || '').toLowerCase().includes((searchTerm || '').toLowerCase());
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

  const handleBulkQualify = async () => {
    try {
      const results = await Promise.all(
        selectedItems.map(async (item) => {
          const res = await fetch(`/api/v1/leads/${encodeURIComponent(item.id)}`, {
            method: 'PATCH',
            headers: authApi.getAuthHeaders(),
            body: JSON.stringify({ status: 'Qualified' }),
          });
          return res.ok;
        })
      );
      const okCount = results.filter(Boolean).length;
      if (okCount > 0) {
        appToast.success(`Marked ${okCount} lead(s) as Qualified.`);
      }
      if (okCount < selectedItems.length) {
        appToast.error(`Failed to update ${selectedItems.length - okCount} lead(s).`);
      }
      await fetchLeads();
      clearSelection();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to qualify selected leads.');
    }
  };

  const handleBulkConvert = async () => {
    if (!currentUser) return;
    const unconverted = selectedItems.filter((item) => (item.status || '').toLowerCase() !== 'converted');
    if (unconverted.length === 0) {
      appToast.info('Selected lead(s) are already converted.');
      return;
    }
    try {
      const results = await Promise.allSettled(
        unconverted.map((item) =>
          leadLifecycleApi.convertTransactional(item.id, {
            createOpportunity: true,
            opportunityTitle: `${item.company || item.firstName || 'Lead'} — Opportunity`,
          })
        )
      );
      const okCount = results.filter((r) => r.status === 'fulfilled').length;
      if (okCount > 0) {
        appToast.success(`Converted ${okCount} lead(s) to customers.`);
      }
      const failed = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
      if (failed.length > 0) {
        const firstMsg = failed[0].reason?.message || `${failed.length} lead conversion(s) failed.`;
        appToast.error(firstMsg);
      }
      await fetchLeads();
      clearSelection();
    } catch (err: any) {
      appToast.error(err?.message || 'Failed to convert selected leads.');
    }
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
      variant: 'secondary',
      icon: <Download className="w-3.5 h-3.5 text-emerald-400" />,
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
            variant="secondary"
            size="sm"
            className="!bg-indigo-50 !text-indigo-700 !border-indigo-200 hover:!bg-indigo-100 dark:!bg-indigo-950/50 dark:!text-indigo-300 dark:!border-indigo-800/60"
            onClick={() => {
              setImportModalOpen(true);
              setImportError(null);
              setImportPreview(null);
            }}
            icon={<Upload className="w-4 h-4" />}
          >
            Import CSV
          </Button>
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

      {fetchError && (
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{fetchError}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={fetchLeads}>
            Retry
          </Button>
        </div>
      )}

      {/* Standardized FilterBar with Column Management Slot */}
      <SavedViewsToolbar
        entityType="lead"
        standardFields={[
          { key: 'name', label: 'Lead Name' },
          { key: 'company', label: 'Company' },
          { key: 'email', label: 'Email' },
          { key: 'source', label: 'Source' },
          { key: 'status', label: 'Status' },
          { key: 'score', label: 'Score' },
        ]}
        onApplyResults={(rows) => {
          setSavedViewRows(rows);
          if (rows) {
            const matchedIds = new Set(rows.map((r: any) => r.id));
            setLeads((prev) => prev.filter((l) => matchedIds.has(l.id)));
          } else {
            fetchLeads();
          }
        }}
      />
      {savedViewRows !== null && (
        <div className="text-xs text-cyan-600 dark:text-cyan-400 font-medium">
          Showing {savedViewRows.length} record(s) from active Saved View
        </div>
      )}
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
              {isLoading && leads.length === 0 ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={`skeleton-${idx}`} className="animate-pulse">
                    <td colSpan={leadColumns.filter(c => isColVisible(c.id)).length} className="py-4 px-4">
                      <div className="h-5 bg-slate-100 dark:bg-slate-800/70 rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : paginatedLeads.length === 0 ? (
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
                          onClick={() => setDetailLead(lead)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-border-dark text-slate-500 hover:text-brand-blue hover:bg-slate-100 dark:hover:bg-surface-dark-elevated transition-colors"
                          title="Open Chatter & Activities"
                          aria-label="Open Chatter & Activities"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => openMergeModal(lead)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-border-dark text-slate-500 hover:text-brand-purple hover:bg-slate-100 dark:hover:bg-surface-dark-elevated transition-colors"
                          title="Find Duplicates & Merge"
                          aria-label="Find Duplicates & Merge"
                        >
                          <GitMerge className="w-3.5 h-3.5" />
                        </button>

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

                        {lead.status?.toUpperCase() !== 'CONVERTED' && (
                          <button
                            onClick={() => openConvertModal(lead)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-all inline-flex items-center gap-1 shadow-sm"
                            title="Transactional Convert to Customer, Contact & Deal"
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

      {/* Bulk CSV Lead Import Modal */}
      {importModalOpen && (
        <div role="dialog" aria-modal="true" aria-labelledby="csv-import-title" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 id="csv-import-title" className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Bulk CSV Lead Import
              </h3>
              <button type="button" onClick={() => setImportModalOpen(false)} aria-label="Close CSV import modal">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block font-semibold text-slate-700 dark:text-slate-300">
                  Upload .csv file (max 500 rows, 2 MB) or paste CSV below
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const template =
                      'firstName,lastName,company,email,phone,source,notes\n' +
                      'Jane,Doe,Acme Corp,jane.doe@acme.com,+1 (555) 123-4567,Website,Interested in enterprise plan\n';
                    const blob = new Blob([template], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'leads_import_template.csv';
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-brand-blue/30 bg-brand-blue/10 text-brand-blue hover:bg-brand-blue/20 text-[11px] font-semibold transition-colors"
                >
                  <Download className="w-3 h-3" />
                  Download CSV Template
                </button>
              </div>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    setImportCsvText(String(reader.result || ''));
                    setImportPreview(null);
                  };
                  reader.readAsText(file);
                }}
                className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-brand-blue/10 file:text-brand-blue file:font-semibold"
              />
              <textarea
                rows={6}
                value={importCsvText}
                onChange={(e) => {
                  setImportCsvText(e.target.value);
                  setImportPreview(null);
                }}
                placeholder="firstName,lastName,company,email,phone,source&#10;Jane,Doe,Acme Corp,jane@acme.com,+15551234567,Website"
                className="w-full p-3 rounded-xl border border-slate-300 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle font-mono text-[11px] text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-blue"
              />
            </div>

            {importError && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 p-3 text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{importError}</span>
              </div>
            )}

            {importPreview && (
              <div className="space-y-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle p-3.5">
                <div className="flex flex-wrap gap-3 font-semibold">
                  <span className="text-slate-700 dark:text-slate-200">Total: {importPreview.totalRows}</span>
                  <span className="text-emerald-600 dark:text-emerald-400">Valid: {importPreview.validRows.length}</span>
                  <span className="text-amber-600 dark:text-amber-400">Duplicates: {importPreview.duplicateRows.length}</span>
                  <span className="text-rose-600 dark:text-rose-400">Invalid: {importPreview.invalidRows.length}</span>
                </div>
                {importPreview.invalidRows.length > 0 && (
                  <div className="text-[11px] text-rose-600 dark:text-rose-400 max-h-24 overflow-y-auto space-y-0.5">
                    {importPreview.invalidRows.slice(0, 5).map((r: any) => (
                      <div key={r.rowNumber}>Row {r.rowNumber}: {r.errors.join(', ')}</div>
                    ))}
                  </div>
                )}
                <label className="flex items-center gap-2 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={importSkipDuplicates}
                    onChange={(e) => setImportSkipDuplicates(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Skip duplicate emails automatically</span>
                </label>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" type="button" onClick={() => setImportModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="secondary" size="sm" type="button" onClick={handlePreviewCsvImport} disabled={!importCsvText.trim() || importLoading}>
                {importLoading ? 'Checking...' : 'Dry-Run Preview'}
              </Button>
              {importPreview && importPreview.validRows.length > 0 && (
                <Button variant="primary" size="sm" type="button" onClick={handleExecuteCsvImport} disabled={importLoading}>
                  {importLoading ? 'Importing...' : `Import ${importPreview.validRows.length} Lead(s)`}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Lead Modal */}
      {createLeadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
              Capture & Validate New Lead
            </h3>

            {createDuplicateWarnings.length > 0 && (
              <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3 text-amber-900 dark:text-amber-200 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[11px]">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Potential Duplicate Lead(s) Detected</span>
                </div>
                <ul className="space-y-0.5 text-[11px] pl-5 list-disc">
                  {createDuplicateWarnings.map((dup) => (
                    <li key={dup.id}>
                      <strong>{dup.name || dup.company}</strong> ({dup.email}) — <span className="uppercase">{dup.status}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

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

              <div className="rounded-xl border border-slate-200 dark:border-border-dark p-3 space-y-2.5 bg-slate-50/70 dark:bg-surface-dark-subtle/40">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Marketing Attribution (UTM)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-1">UTM Source</label>
                    <input
                      type="text"
                      placeholder="google"
                      value={formData.utmSource}
                      onChange={e => setFormData({ ...formData, utmSource: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-1">UTM Medium</label>
                    <input
                      type="text"
                      placeholder="cpc"
                      value={formData.utmMedium}
                      onChange={e => setFormData({ ...formData, utmMedium: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-1">UTM Campaign</label>
                    <input
                      type="text"
                      placeholder="q4_launch"
                      value={formData.utmCampaign}
                      onChange={e => setFormData({ ...formData, utmCampaign: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-border-dark p-3 space-y-2.5 bg-slate-50/70 dark:bg-surface-dark-subtle/40">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">Recurring Revenue</span>
                  {Number(formData.recurringRevenue) > 0 && Number(formData.recurringPlanMonths) > 0 && (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      MRR: ${(Number(formData.recurringRevenue) / Number(formData.recurringPlanMonths)).toFixed(2)}/mo
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-1">Recurring Amount ($)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0"
                      value={formData.recurringRevenue}
                      onChange={e => setFormData({ ...formData, recurringRevenue: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-1">Billing Plan</label>
                    <select
                      value={formData.recurringPlanMonths}
                      onChange={e => setFormData({ ...formData, recurringPlanMonths: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white text-xs"
                    >
                      <option value="0">One-time (No Plan)</option>
                      <option value="1">Monthly (1 mo)</option>
                      <option value="3">Quarterly (3 mo)</option>
                      <option value="6">Semi-Annual (6 mo)</option>
                      <option value="12">Yearly (12 mo)</option>
                    </select>
                  </div>
                </div>
              </div>

              <DynamicCustomFieldsSection
                entityType="lead"
                values={createCustomFields}
                onChange={setCreateCustomFields}
                compact
              />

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
        onTakeAction={() => {
          if (scoreModalLead) {
            setDetailLead(scoreModalLead);
          }
        }}
      />

      {/* Transactional Lead Conversion Modal */}
      {convertModalLead && (
        <div role="dialog" aria-modal="true" aria-labelledby="convert-modal-title" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="convert-modal-title" className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Convert Lead Transactionally
              </h3>
              <button type="button" onClick={() => setConvertModalLead(null)} aria-label="Close conversion modal">
                <X className="w-4 h-4" />
              </button>
            </div>

            {convertResult ? (
              <div className="space-y-3">
                <div className="rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 p-3 text-emerald-800 dark:text-emerald-200">
                  <div className="font-bold mb-1">Lead Converted Successfully</div>
                  <ul className="space-y-1 text-[11px]">
                    <li>Customer ID: <code className="font-mono">{convertResult.customerId}</code></li>
                    <li>Contact ID: <code className="font-mono">{convertResult.contactId}</code></li>
                    {convertResult.dealId && <li>Deal ID: <code className="font-mono">{convertResult.dealId}</code></li>}
                  </ul>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 p-3 text-[11px] space-y-1">
                  <div className="font-bold text-slate-700 dark:text-slate-300">Preserved Relationships</div>
                  <div>Chatter Messages: {convertResult.preservedCounts.chatterMessages}</div>
                  <div>Attachments: {convertResult.preservedCounts.attachments}</div>
                  <div>Followers: {convertResult.preservedCounts.followers}</div>
                  <div>Planned Activities Moved: {convertResult.preservedCounts.plannedActivitiesMoved}</div>
                </div>
                <div className="flex justify-end">
                  <Button variant="primary" size="sm" type="button" onClick={() => setConvertModalLead(null)}>
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmTransactionalConvert} className="space-y-3">
                <p className="text-slate-500">
                  Converts <strong>{convertModalLead.company || convertModalLead.email}</strong> into a Customer &amp; Contact while preserving all Chatter, attachments, followers, and planned activities.
                </p>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={convertCreateOpp}
                    onChange={(e) => setConvertCreateOpp(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span className="font-semibold">Create Pipeline Deal / Opportunity</span>
                </label>

                {convertCreateOpp && (
                  <>
                    <div>
                      <label htmlFor="conv-opp-title" className="block font-semibold mb-1">Opportunity Title</label>
                      <input
                        id="conv-opp-title"
                        type="text"
                        required
                        value={convertOppTitle}
                        onChange={(e) => setConvertOppTitle(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#07111F] px-3 py-2"
                      />
                    </div>
                    <div>
                      <label htmlFor="conv-opp-val" className="block font-semibold mb-1">Estimated Value ($)</label>
                      <input
                        id="conv-opp-val"
                        type="number"
                        min="0"
                        value={convertOppValue}
                        onChange={(e) => setConvertOppValue(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#07111F] px-3 py-2"
                      />
                    </div>
                  </>
                )}

                {convertError && (
                  <div role="alert" className="flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-2.5 text-red-700 dark:text-red-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{convertError}</span>
                  </div>
                )}

                <div className="pt-2 flex justify-end gap-2">
                  <Button variant="ghost" size="sm" type="button" onClick={() => setConvertModalLead(null)}>
                    Cancel
                  </Button>
                  <Button variant="primary" size="sm" type="submit" disabled={converting}>
                    {converting ? 'Converting...' : 'Confirm Conversion'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Duplicate Detection & Lead Merge Modal */}
      {mergeModalLead && (
        <div role="dialog" aria-modal="true" aria-labelledby="merge-modal-title" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark p-6 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="merge-modal-title" className="text-base font-bold font-heading text-slate-900 dark:text-white">
                Duplicate Detection &amp; Lead Merge
              </h3>
              <button type="button" onClick={() => setMergeModalLead(null)} aria-label="Close merge modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-500">
              Primary Record: <strong>{mergeModalLead.company || mergeModalLead.email}</strong> ({mergeModalLead.id})
            </p>

            {loadingDups ? (
              <div className="py-6 text-center text-slate-500">Searching for duplicate leads...</div>
            ) : duplicates.length === 0 ? (
              <div className="py-6 text-center text-slate-500 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                No matching duplicate leads found by email, phone, or company.
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {duplicates.map((d) => {
                  const checked = selectedDupIds.includes(d.id);
                  return (
                    <label
                      key={d.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/40"
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedDupIds((prev) =>
                              checked ? prev.filter((id) => id !== d.id) : [...prev, d.id]
                            )
                          }
                        />
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{d.name} ({d.company || 'No company'})</div>
                          <div className="text-[11px] text-slate-500">{d.email} • {d.phone || 'No phone'} • Status: {d.status}</div>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            {mergeError && (
              <div role="alert" className="flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-2.5 text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{mergeError}</span>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" type="button" onClick={() => setMergeModalLead(null)}>
                Close
              </Button>
              {duplicates.length > 0 && (
                <Button
                  variant="primary"
                  size="sm"
                  type="button"
                  disabled={selectedDupIds.length === 0 || merging}
                  onClick={handleConfirmMerge}
                >
                  {merging ? 'Merging...' : `Merge Selected (${selectedDupIds.length})`}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lead Detail Drawer with Chatter & Activities */}
      {detailLead && (
        <div role="dialog" aria-modal="true" aria-labelledby="lead-drawer-title" className="fixed inset-0 z-50 flex justify-end bg-slate-950/50">
          <div className="w-full max-w-2xl h-full overflow-y-auto bg-[#F8FAFC] dark:bg-[#07111F] border-l border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h2 id="lead-drawer-title" className="text-lg font-bold text-slate-900 dark:text-white">
                  {detailLead.company || `${detailLead.firstName} ${detailLead.lastName}`.trim()}
                </h2>
                <p className="text-xs text-slate-500">
                  {detailLead.email} • Status: {detailLead.status}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setDeterministicScoreLead(detailLead)}
                >
                  Score Breakdown
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={async () => {
                    try {
                      const res = await salesTeamsApi.assignLead(detailLead.id, { mode: 'rule_auto' });
                      appToast.success(`Assigned to ${res.data.newOwnerName}`);
                      setDetailLead({ ...detailLead, assignedToName: res.data.newOwnerName });
                      fetchLeads();
                    } catch (err: any) {
                      appToast.error(err?.message || 'Auto-assign failed (ensure an assignment rule matches)');
                    }
                  }}
                >
                  Auto-Assign
                </Button>
                <button
                  type="button"
                  onClick={() => setDetailLead(null)}
                  aria-label="Close lead drawer"
                  className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <DynamicCustomFieldsSection
              entityType="lead"
              entityId={detailLead.id}
              values={detailCustomFields}
              onChange={setDetailCustomFields}
              showSaveButton
            />
            <PredictiveScoreCard leadId={detailLead.id} />
            <LeadIntelligencePanel leadId={detailLead.id} />
            <ActivityPanel entityType="lead" entityId={detailLead.id} title="Lead Activities" />
            <RecordChatter entityType="lead" entityId={detailLead.id} title="Lead Chatter" />
          </div>
        </div>
      )}

      {deterministicScoreLead && (
        <DeterministicLeadScoringModal
          leadId={deterministicScoreLead.id}
          leadName={deterministicScoreLead.company || `${deterministicScoreLead.firstName} ${deterministicScoreLead.lastName}`.trim() || deterministicScoreLead.email}
          onClose={() => setDeterministicScoreLead(null)}
        />
      )}
    </div>
  );
};
