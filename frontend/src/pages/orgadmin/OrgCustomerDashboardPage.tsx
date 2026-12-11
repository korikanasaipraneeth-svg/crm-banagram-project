import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { orgAdminApi } from '../../services/orgAdminApi';
import {
  UserCheck,
  Search,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Building2,
  DollarSign,
  ShoppingCart,
  LifeBuoy,
  Clock,
  ShieldAlert,
  Sliders,
  Edit2,
  X,
  FileSpreadsheet,
  Plus,
  Download,
  Ban,
  PauseCircle
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { AddCustomerModal } from '../../components/crm/AddCustomerModal';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import { TableSkeleton } from '../../components/common/Skeleton';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Pagination } from '../../components/common/Pagination';
import { BulkActionBar, BulkActionItem } from '../../components/common/BulkActionBar';
import { FilterBar, FilterConfig } from '../../components/common/FilterBar';
import { ColumnVisibilityDropdown } from '../../components/common/ColumnVisibilityDropdown';
import { ExportButtons } from '../../components/common/ExportButtons';
import { useTableSelection } from '../../hooks/useTableSelection';
import { useColumnVisibility, ColumnDefinition } from '../../hooks/useColumnVisibility';
import { exportToExcel } from '../../utils/exportUtils';

export const OrgCustomerDashboardPage: React.FC = () => {
  const { tenantId: authTenantId, currentUser } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';

  const [customers, setCustomers] = useState<any[]>([]);
  const [isAddCustomerModalOpen, setIsAddCustomerModalOpen] = useState(false);
  const [totalLtv, setTotalLtv] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [tierFilter, setTierFilter] = useState<string>('ALL');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Column management
  const customerColumns: ColumnDefinition[] = [
    { id: 'select', label: 'Select', alwaysVisible: true },
    { id: 'company', label: 'Customer Account', alwaysVisible: true },
    { id: 'contact', label: 'Contact & Industry', defaultVisible: true },
    { id: 'tier', label: 'Tier', defaultVisible: true },
    { id: 'orders', label: 'Orders & LTV', defaultVisible: true },
    { id: 'status', label: 'Status', defaultVisible: true },
    { id: 'actions', label: 'Lifecycle Actions', alwaysVisible: true },
  ];

  const {
    isVisible: isColVisible,
    toggleColumn,
    resetToDefaults: resetColumns,
    showAllColumns,
    visibleCount: visibleColumnsCount,
    totalConfigurableCount,
  } = useColumnVisibility('org_customers', customerColumns);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modal State for Editing Customer
  const [editingCustomer, setEditingCustomer] = useState<any | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadCustomers = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await orgAdminApi.getCustomers({ search, status: statusFilter }, tenantId);
      const custs = res.customers || [];
      setCustomers(custs);
      const sumLtv = custs.reduce((s: number, c: any) => s + Number(c.lifetimeValue || 0), 0);
      setTotalLtv(sumLtv);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load customers.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [tenantId, statusFilter]);

  const recalculateKpis = (updatedCustomers: any[]) => {
    const sumLtv = updatedCustomers.reduce((s: number, c: any) => s + Number(c.lifetimeValue || 0), 0);
    setTotalLtv(sumLtv);
  };

  const { confirm, ConfirmDialogComponent } = useConfirmDialog();

  const handleUpdateStatus = async (customerId: string, nextStatus: string) => {
    if (nextStatus === 'Blocked' || nextStatus === 'Hold') {
      const customer = customers.find(c => c.id === customerId);
      const companyName = customer?.companyName || 'this customer';
      const isBlocked = nextStatus === 'Blocked';

      const confirmed = await confirm({
        title: `${isBlocked ? 'Block' : 'Place on Hold'} ${companyName}?`,
        description: `Are you sure you want to transition ${companyName} to "${nextStatus}" status?`,
        consequence: isBlocked
          ? 'Blocking halts all commercial transactions, deal progressions, and active ordering capabilities for this customer.'
          : 'Placing on hold pauses open pipeline velocity and alerts account executives to suspend pending deliverables.',
        variant: isBlocked ? 'danger' : 'warning',
        confirmLabel: `${isBlocked ? 'Block' : 'Hold'} Account`,
        cancelLabel: 'Keep Current Status',
      });
      if (!confirmed) return;
    }

    try {
      await orgAdminApi.updateCustomerStatus(customerId, nextStatus as any, tenantId);
      showToast(`Customer status updated to ${nextStatus}.`);
      setCustomers(prev => {
        const next = prev.map(c => c.id === customerId ? { ...c, status: nextStatus } : c);
        recalculateKpis(next);
        return next;
      });
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleSaveEditCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;

    setCustomers(prev => {
      const updated = prev.map(c => c.id === editingCustomer.id ? { ...editingCustomer } : c);
      recalculateKpis(updated);
      return updated;
    });
    showToast(`Saved changes for ${editingCustomer.companyName}.`);
    setEditingCustomer(null);
  };

  const filteredCustomers = customers.filter(c => {
    const matchesTier = tierFilter === 'ALL' || c.tier === tierFilter;
    return matchesTier;
  });

  // Table selection and pagination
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
  } = useTableSelection(filteredCustomers);

  const paginatedCustomers = filteredCustomers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  useEffect(() => {
    setCurrentPage(1);
    clearSelection();
  }, [search, statusFilter, tierFilter]);

  const handleBulkActivate = async () => {
    for (const item of selectedItems) {
      await orgAdminApi.updateCustomerStatus(item.id, 'Active', tenantId);
    }
    setCustomers(prev => {
      const next = prev.map(c => selectedIds.has(c.id) ? { ...c, status: 'Active' } : c);
      recalculateKpis(next);
      return next;
    });
    showToast(`Activated ${selectedCount} customer accounts.`);
    clearSelection();
  };

  const handleBulkHold = async () => {
    const confirmed = await confirm({
      title: `Place ${selectedCount} accounts on Hold?`,
      description: `This will suspend active deals and flag accounts for credit/contract review.`,
      variant: 'warning',
      confirmLabel: 'Hold Accounts',
      cancelLabel: 'Cancel',
    });
    if (!confirmed) return;

    for (const item of selectedItems) {
      await orgAdminApi.updateCustomerStatus(item.id, 'Hold', tenantId);
    }
    setCustomers(prev => {
      const next = prev.map(c => selectedIds.has(c.id) ? { ...c, status: 'Hold' } : c);
      recalculateKpis(next);
      return next;
    });
    showToast(`Placed ${selectedCount} accounts on hold.`);
    clearSelection();
  };

  const handleBulkExport = () => {
    const headers = ['Account ID', 'Company Name', 'Contact Person', 'Email', 'Tier', 'Status', 'Lifetime Value'];
    const rows = selectedItems.map(c => [
      c.id,
      c.companyName,
      c.contactPerson,
      c.email,
      c.tier,
      c.status,
      c.lifetimeValue || 0,
    ]);
    exportToExcel('Bulk_Selected_Customers.xlsx', headers, rows);
  };

  const bulkActions: BulkActionItem[] = [
    {
      id: 'bulk-activate',
      label: 'Activate Accounts',
      variant: 'primary',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
      onClick: handleBulkActivate,
    },
    {
      id: 'bulk-hold',
      label: 'Place on Hold',
      variant: 'secondary',
      icon: <PauseCircle className="w-3.5 h-3.5" />,
      onClick: handleBulkHold,
    },
    {
      id: 'bulk-export',
      label: 'Export Selected',
      variant: 'secondary',
      icon: <Download className="w-3.5 h-3.5" />,
      onClick: handleBulkExport,
    },
  ];

  const filterConfigs: FilterConfig[] = [
    {
      id: 'status',
      label: 'Status',
      value: statusFilter,
      options: [
        { label: 'Active', value: 'Active' },
        { label: 'Hold', value: 'Hold' },
        { label: 'Blocked', value: 'Blocked' },
        { label: 'Negotiation', value: 'Negotiation' },
      ],
    },
    {
      id: 'tier',
      label: 'Tier',
      value: tierFilter,
      options: [
        { label: 'Tier 1 (Strategic)', value: 'Tier 1' },
        { label: 'Tier 2 (Enterprise)', value: 'Tier 2' },
        { label: 'Tier 3 (Mid-Market)', value: 'Tier 3' },
      ],
    },
  ];

  const handleFilterChange = (id: string, val: string) => {
    if (id === 'status') setStatusFilter(val);
    if (id === 'tier') setTierFilter(val);
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setTierFilter('ALL');
  };

  const customerExportHeaders = ['Account ID', 'Company Name', 'Contact Person', 'Email', 'Industry', 'Tier', 'Status', 'Lifetime Value'];
  const customerExportRows = filteredCustomers.map(c => [
    c.id,
    c.companyName,
    c.contactPerson,
    c.email,
    c.industry,
    c.tier,
    c.status,
    `$${(c.lifetimeValue || 0).toLocaleString()}`,
  ]);

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Customer 360° &amp; Lifecycle</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Tenant Scoped: {tenantId}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-cyan-400" />
            Customer Portfolio &amp; Account Governance
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Manage enterprise customer accounts, lifetime revenues, lifecycle governance (Activate, Hold, Block, Negotiation), and account edits.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <ExportButtons
            title="Enterprise Customer Portfolio Report"
            subtitle={`Tenant Scoped (${tenantId}) — Filtered Account Roster`}
            filename={`tenanthrx_customers_export_${tenantId}`}
            headers={customerExportHeaders}
            rows={customerExportRows}
            compact
            onDark
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={loadCustomers}
            disabled={isLoading}
            className="!bg-white !text-[#2563EB] !border-[#2563EB]/40 hover:!bg-[#F1F5F9] focus:ring-2 focus:ring-[#2563EB]/30 shadow-sm font-semibold"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAddCustomerModalOpen(true)}
            className="!bg-[#2563EB] !text-white !border-[#2563EB] hover:!bg-[#1D4ED8] focus:ring-2 focus:ring-[#2563EB]/40 shadow-sm font-semibold"
            icon={<Plus className="w-4 h-4" />}
          >
            Add Customer
          </Button>
        </div>
      </div>

      {/* Top KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Total Accounts</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white">{customers.length}</div>
          <p className="text-[11px] text-slate-400 font-mono">B2B Enterprise accounts</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Portfolio LTV</span>
          <div className="text-2xl font-black text-brand-blue dark:text-cyan-400 font-mono">
            ${totalLtv.toLocaleString()}
          </div>
          <p className="text-[11px] text-emerald-500 font-semibold">Cumulative account revenue</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Active Accounts</span>
          <div className="text-2xl font-black text-emerald-500 font-mono">
            {customers.filter(c => c.status === 'Active').length}
          </div>
          <p className="text-[11px] text-slate-400">Operational without restrictions</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Hold / Block / Review</span>
          <div className="text-2xl font-black text-amber-500 font-mono">
            {customers.filter(c => c.status !== 'Active').length}
          </div>
          <p className="text-[11px] text-slate-400">Credit or contract review</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <FilterBar
        searchPlaceholder="Search company, contact person, or email..."
        searchValue={search}
        onSearchChange={setSearch}
        filters={filterConfigs}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        totalResults={filteredCustomers.length}
        extraControls={
          <ColumnVisibilityDropdown
            columns={customerColumns}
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
        totalCount={filteredCustomers.length}
        onClearSelection={clearSelection}
        actions={bulkActions}
      />

      {/* Customers Table / Skeleton / Empty State / Error State */}
      {errorMsg ? (
        <ErrorState
          title="Failed to Load Customer Accounts"
          message={errorMsg}
          onRetry={loadCustomers}
          retryLabel="Retry Loading Customers"
          isRetrying={isLoading}
        />
      ) : isLoading ? (
        <TableSkeleton rows={5} columns={customerColumns.filter(c => isColVisible(c.id)).length} />
      ) : filteredCustomers.length === 0 ? (
        <EmptyState
          title="No Enterprise Customer Accounts Found"
          description={
            search || statusFilter !== 'ALL' || tierFilter !== 'ALL'
              ? 'No customer accounts match your active search or filters. Try clearing filters.'
              : 'No customer accounts exist under this organization tenant yet. Click below to add your first customer.'
          }
          actionLabel={search || statusFilter !== 'ALL' || tierFilter !== 'ALL' ? 'Clear Filters' : '+ Add New Customer'}
          onAction={
            search || statusFilter !== 'ALL' || tierFilter !== 'ALL'
              ? () => { setSearch(''); setStatusFilter('ALL'); setTierFilter('ALL'); }
              : () => setIsAddCustomerModalOpen(true)
          }
        />
      ) : (
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs overflow-hidden">
          <div className="overflow-x-auto p-6 pb-2">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase text-slate-400">
                  {isColVisible('select') && (
                    <th className="pb-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={isAllSelected}
                        ref={el => {
                          if (el) el.indeterminate = isSomeSelected;
                        }}
                        onChange={toggleSelectAll}
                        aria-label="Select all customers"
                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-brand-blue focus:ring-brand-blue cursor-pointer"
                      />
                    </th>
                  )}
                  {isColVisible('company') && <th className="pb-3">Customer Account</th>}
                  {isColVisible('contact') && <th className="pb-3">Contact &amp; Industry</th>}
                  {isColVisible('tier') && <th className="pb-3">Tier</th>}
                  {isColVisible('orders') && <th className="pb-3">Orders &amp; LTV</th>}
                  {isColVisible('status') && <th className="pb-3">Status</th>}
                  {isColVisible('actions') && <th className="pb-3 text-right">Lifecycle Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {paginatedCustomers.map(c => (
                  <tr
                    key={c.id}
                    className={`hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors ${
                      isSelected(c.id) ? 'bg-brand-blue/5 dark:bg-brand-blue/10' : ''
                    }`}
                  >
                    {isColVisible('select') && (
                      <td className="py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected(c.id)}
                          onChange={() => toggleSelect(c.id)}
                          aria-label={`Select ${c.companyName}`}
                          className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-brand-blue focus:ring-brand-blue cursor-pointer"
                        />
                      </td>
                    )}
                    {isColVisible('company') && (
                      <td className="py-3.5">
                        <div className="font-bold text-slate-900 dark:text-white">{c.companyName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{c.id}</div>
                      </td>
                    )}
                    {isColVisible('contact') && (
                      <td className="py-3.5">
                        <div className="text-slate-800 dark:text-slate-200 font-medium">{c.contactPerson}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{c.email} &bull; {c.industry}</div>
                      </td>
                    )}
                    {isColVisible('tier') && (
                      <td className="py-3.5">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-brand-blue">
                          {c.tier}
                        </span>
                      </td>
                    )}
                    {isColVisible('orders') && (
                      <td className="py-3.5 font-mono">
                        <span className="font-bold text-slate-900 dark:text-white">${(c.lifetimeValue || 0).toLocaleString()}</span>
                        <div className="text-[10px] text-slate-400">{c.totalOrders || 1} total orders</div>
                      </td>
                    )}
                    {isColVisible('status') && (
                      <td className="py-3.5">
                        <Badge
                          variant={
                            c.status === 'Active' ? 'success' :
                            c.status === 'Hold' ? 'warning' :
                            c.status === 'Negotiation' ? 'purple' : 'danger'
                          }
                          size="sm"
                        >
                          {c.status}
                        </Badge>
                      </td>
                    )}
                    {isColVisible('actions') && (
                      <td className="py-3.5 whitespace-nowrap">
                        <div className="grid grid-cols-[52px_68px_52px_56px_84px] gap-1.5 items-center ml-auto w-fit">
                          <button
                            onClick={() => setEditingCustomer({ ...c })}
                            className="w-full px-0 py-1 rounded-lg text-[11px] font-bold bg-slate-500/10 text-slate-700 dark:text-slate-300 hover:bg-slate-500/20 text-center transition-colors"
                          >
                            Edit
                          </button>
                          {c.status !== 'Active' ? (
                            <button
                              onClick={() => handleUpdateStatus(c.id, 'Active')}
                              className="w-full px-0 py-1 rounded-lg text-[11px] font-bold bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 text-center transition-colors"
                            >
                              Activate
                            </button>
                          ) : <div />}
                          {c.status !== 'Hold' ? (
                            <button
                              onClick={() => handleUpdateStatus(c.id, 'Hold')}
                              className="w-full px-0 py-1 rounded-lg text-[11px] font-bold bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 text-center transition-colors"
                            >
                              Hold
                            </button>
                          ) : <div />}
                          {c.status !== 'Blocked' ? (
                            <button
                              onClick={() => handleUpdateStatus(c.id, 'Blocked')}
                              className="w-full px-0 py-1 rounded-lg text-[11px] font-bold bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 text-center transition-colors"
                            >
                              Block
                            </button>
                          ) : <div />}
                          {c.status !== 'Negotiation' ? (
                            <button
                              onClick={() => handleUpdateStatus(c.id, 'Negotiation')}
                              className="w-full px-0 py-1 rounded-lg text-[11px] font-bold bg-purple-500/10 text-purple-600 hover:bg-purple-500/20 text-center transition-colors"
                            >
                              Negotiation
                            </button>
                          ) : <div />}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredCustomers.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[5, 10, 20]}
          />
        </div>
      )}

      {/* Edit Customer Modal */}
      {editingCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 w-full max-w-lg shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-brand-blue" />
                Edit Account Details: {editingCustomer.companyName}
              </h3>
              <button
                onClick={() => setEditingCustomer(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditCustomer} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  value={editingCustomer.companyName || ''}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, companyName: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    value={editingCustomer.contactPerson || ''}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, contactPerson: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={editingCustomer.email || ''}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, email: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Industry
                  </label>
                  <input
                    type="text"
                    value={editingCustomer.industry || ''}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, industry: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Account Tier
                  </label>
                  <select
                    value={editingCustomer.tier || 'Enterprise'}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, tier: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="Enterprise">Enterprise</option>
                    <option value="Mid-Market">Mid-Market</option>
                    <option value="Growth">Growth</option>
                    <option value="SMB">SMB</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Lifetime Value ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editingCustomer.lifetimeValue || 0}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, lifetimeValue: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Lifecycle Status
                  </label>
                  <select
                    value={editingCustomer.status || 'Active'}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Hold">Hold</option>
                    <option value="Blocked">Blocked</option>
                    <option value="Negotiation">Negotiation</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <Button variant="ghost" size="sm" type="button" onClick={() => setEditingCustomer(null)}>
                  Cancel
                </Button>
                <Button variant="premium" size="sm" type="submit">
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Customer Modal */}
      <AddCustomerModal
        isOpen={isAddCustomerModalOpen}
        onClose={() => setIsAddCustomerModalOpen(false)}
        tenantId={tenantId}
        onCustomerAdded={() => {
          showToast('Customer successfully created.');
          loadCustomers();
        }}
      />

      {ConfirmDialogComponent}
    </div>
  );
};
