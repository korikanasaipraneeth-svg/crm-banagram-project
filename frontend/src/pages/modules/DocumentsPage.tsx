import React, { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { CRMDocument } from '../../types/crm';
import { Badge, BadgeVariant } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { FilterBar, FilterConfig } from '../../components/common/FilterBar';
import { Pagination } from '../../components/common/Pagination';
import { EmptyState } from '../../components/common/EmptyState';
import { BulkActionBar, BulkActionItem } from '../../components/common/BulkActionBar';
import { useTableSelection } from '../../hooks/useTableSelection';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import { DocumentUploadModal } from '../../components/documents/DocumentUploadModal';
import {
  DocumentPreviewModal,
  RenameDocumentModal,
  downloadDocumentFile,
} from '../../components/documents/DocumentActionsModal';
import {
  FolderOpen,
  FileText,
  Download,
  Plus,
  Search,
  Eye,
  Edit2,
  Trash2,
  Lock,
  Building2,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';

export const DocumentsPage: React.FC = () => {
  const { tenantId, isPlatformAdmin } = useAuth();
  const [documents, setDocuments] = useState<CRMDocument[]>(() =>
    crmStorage.getDocuments(tenantId, isPlatformAdmin)
  );

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<CRMDocument | null>(null);
  const [renameDoc, setRenameDoc] = useState<CRMDocument | null>(null);
  const { confirm, ConfirmDialogComponent } = useConfirmDialog();

  // Filtered dataset
  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      if (selectedCategory !== 'ALL' && doc.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = (doc.title || '').toLowerCase().includes(q);
        const matchCust = (doc.customerName || '').toLowerCase().includes(q);
        const matchUploader = (doc.uploadedBy || '').toLowerCase().includes(q);
        if (!matchTitle && !matchCust && !matchUploader) return false;
      }
      return true;
    });
  }, [documents, selectedCategory, searchQuery]);

  // Pagination calculation
  const totalItems = filteredDocuments.length;
  const paginatedDocuments = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDocuments.slice(start, start + pageSize);
  }, [filteredDocuments, currentPage, pageSize]);

  // Selection for bulk actions
  const {
    selectedIds,
    toggleSelectAll,
    toggleSelect,
    clearSelection,
    isSelected,
    isAllSelected,
    selectedCount,
  } = useTableSelection(paginatedDocuments);

  const refreshDocuments = () => {
    setDocuments(crmStorage.getDocuments(tenantId, isPlatformAdmin));
  };

  // Actions
  const handleUploadSuccess = () => {
    refreshDocuments();
  };

  const handleDownload = (doc: CRMDocument) => {
    downloadDocumentFile(doc);
  };

  const handleDelete = async (doc: CRMDocument) => {
    const ok = await confirm({
      title: `Delete Document: ${doc.title}`,
      description: `Are you sure you want to permanently delete "${doc.title}"?`,
      consequence: 'This action cannot be undone and will be permanently recorded in the audit log.',
      confirmLabel: 'Delete Document',
      variant: 'danger',
    });

    if (ok) {
      crmStorage.deleteDocument(doc.id, tenantId);
      refreshDocuments();
      if (previewDoc?.id === doc.id) setPreviewDoc(null);
    }
  };

  const handleBulkDelete = async () => {
    const ok = await confirm({
      title: `Delete ${selectedCount} Documents`,
      description: `Are you sure you want to permanently delete ${selectedCount} selected documents?`,
      consequence: 'All selected files will be purged from the organization repository.',
      confirmLabel: `Delete ${selectedCount} Documents`,
      variant: 'danger',
    });

    if (ok) {
      Array.from(selectedIds).forEach((id) => {
        crmStorage.deleteDocument(id, tenantId);
      });
      clearSelection();
      refreshDocuments();
    }
  };

  // Exports
  const handleExportExcel = () => {
    const target = selectedCount > 0
      ? filteredDocuments.filter((d) => selectedIds.has(d.id))
      : filteredDocuments;

    const headers = ['Document ID', 'Title', 'Category', 'File Size', 'Customer Name', 'Uploaded By', 'Uploaded At'];
    const rows = target.map((d) => [
      d.id,
      d.title,
      d.category,
      d.fileSize,
      d.customerName || 'Platform General',
      d.uploadedBy,
      new Date(d.uploadedAt).toLocaleDateString(),
    ]);
    exportToExcel('Documents_Repository_Manifest', headers, rows);
  };

  const handleExportPdf = () => {
    const target = selectedCount > 0
      ? filteredDocuments.filter((d) => selectedIds.has(d.id))
      : filteredDocuments;

    const headers = ['Title', 'Category', 'File Size', 'Customer Name', 'Uploaded By', 'Uploaded At'];
    const rows = target.map((d) => [
      d.title,
      d.category,
      d.fileSize,
      d.customerName || 'Platform General',
      d.uploadedBy,
      new Date(d.uploadedAt).toLocaleDateString(),
    ]);
    exportToPdf(
      'Enterprise Documents & Contract Repository Manifest',
      `Multi-tenant document inventory (${target.length} items)`,
      headers,
      rows,
      'Documents_Repository_Manifest'
    );
  };

  const filterConfigs: FilterConfig[] = [
    {
      id: 'category',
      label: 'Category',
      value: selectedCategory,
      options: [
        { label: 'All Categories', value: 'ALL' },
        { label: 'Contract & Agreements', value: 'CONTRACT' },
        { label: 'Commercial Proposals', value: 'PROPOSAL' },
        { label: 'Invoices & Billing', value: 'INVOICE' },
        { label: 'Technical Specs', value: 'SPECIFICATION' },
      ],
    },
  ];

  const bulkActions: BulkActionItem[] = [
    {
      id: 'bulk-export',
      label: 'Export Selected',
      icon: <Download className="w-3.5 h-3.5" />,
      onClick: handleExportExcel,
      variant: 'outline',
    },
    {
      id: 'bulk-delete',
      label: 'Delete Selected',
      icon: <Trash2 className="w-3.5 h-3.5" />,
      onClick: handleBulkDelete,
      variant: 'danger',
    },
  ];

  const getCategoryBadgeVariant = (cat: string): BadgeVariant => {
    switch (cat) {
      case 'CONTRACT':
        return 'success';
      case 'PROPOSAL':
        return 'blue';
      case 'INVOICE':
        return 'warning';
      case 'SPECIFICATION':
        return 'purple';
      default:
        return 'neutral';
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Enterprise Document Management
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              SHA-256 Verified
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight mt-0.5">
            Documents &amp; Contract Repository
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Secure multi-tenant object storage with automated SHA-256 integrity validation and role access restrictions.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <ExportButtons
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            disabled={filteredDocuments.length === 0}
          />
          <Button
            variant="primary"
            onClick={() => setIsUploadOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            Upload Document
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <FilterBar
        searchValue={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search document title, customer, or author..."
        filters={filterConfigs}
        onFilterChange={(_id, val) => {
          setSelectedCategory(val);
          setCurrentPage(1);
        }}
        onResetFilters={() => {
          setSearchQuery('');
          setSelectedCategory('ALL');
          setCurrentPage(1);
        }}
        totalResults={filteredDocuments.length}
      />

      {/* Table Container */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-border-dark flex items-center justify-between">
          <h3 className="text-sm font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-brand-blue" />
            <span>Authorized Tenant Documents</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
              {filteredDocuments.length}
            </span>
          </h3>
        </div>

        {paginatedDocuments.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Search className="w-8 h-8" />}
              title="No documents found"
              description={
                searchQuery || selectedCategory !== 'ALL'
                  ? 'No documents matched your active search or filter criteria.'
                  : 'Your organization has not uploaded any documents yet.'
              }
              actionLabel={searchQuery || selectedCategory !== 'ALL' ? 'Reset Filters' : 'Upload Document'}
              onAction={
                searchQuery || selectedCategory !== 'ALL'
                  ? () => {
                      setSearchQuery('');
                      setSelectedCategory('ALL');
                    }
                  : () => setIsUploadOpen(true)
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                  <th className="py-3 px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300 text-brand-blue focus:ring-brand-blue cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-4">Document Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">File Size</th>
                  <th className="py-3 px-4">Customer Account</th>
                  <th className="py-3 px-4">Uploaded By</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
                {paginatedDocuments.map((doc) => {
                  const selected = isSelected(doc.id);
                  return (
                    <tr
                      key={doc.id}
                      className={`transition-colors ${
                        selected
                          ? 'bg-brand-blue/5 dark:bg-brand-blue/10'
                          : 'hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/70'
                      }`}
                    >
                      <td className="py-3.5 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleSelect(doc.id)}
                          className="rounded border-slate-300 text-brand-blue focus:ring-brand-blue cursor-pointer"
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-brand-blue shrink-0" />
                          <div>
                            <span
                              onClick={() => setPreviewDoc(doc)}
                              className="font-bold text-slate-900 dark:text-white hover:text-brand-blue cursor-pointer"
                            >
                              {doc.title}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono block">
                              .{doc.fileType.toLowerCase()} &bull; {new Date(doc.uploadedAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant={getCategoryBadgeVariant(doc.category)}
                          size="sm"
                        >
                          {doc.category}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-500">{doc.fileSize}</td>
                      <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                        {doc.customerName || 'Platform General'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">{doc.uploadedBy}</td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            title="Preview Document"
                            onClick={() => setPreviewDoc(doc)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-border-dark hover:bg-slate-100 text-slate-600 dark:text-slate-300 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            title="Download Document"
                            onClick={() => handleDownload(doc)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-border-dark hover:bg-slate-100 text-slate-600 dark:text-slate-300 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            title="Rename Document"
                            onClick={() => setRenameDoc(doc)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-border-dark hover:bg-slate-100 text-slate-600 dark:text-slate-300 transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            title="Delete Document"
                            onClick={() => handleDelete(doc)}
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/40 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {filteredDocuments.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(1);
            }}
          />
        )}
      </div>

      {/* Bulk Action Bar */}
      <BulkActionBar
        selectedCount={selectedCount}
        onClearSelection={clearSelection}
        actions={bulkActions}
      />

      {/* Modals */}
      <DocumentUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUploadSuccess={handleUploadSuccess}
      />

      <DocumentPreviewModal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        document={previewDoc}
        onDownload={handleDownload}
        onRename={(d) => {
          setRenameDoc(d);
          setPreviewDoc(null);
        }}
        onDelete={handleDelete}
      />

      <RenameDocumentModal
        isOpen={Boolean(renameDoc)}
        onClose={() => setRenameDoc(null)}
        document={renameDoc}
        onRenamed={() => {
          refreshDocuments();
        }}
      />

      {ConfirmDialogComponent}
    </div>
  );
};
