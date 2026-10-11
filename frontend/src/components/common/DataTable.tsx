import React from 'react';
import { TableSkeleton } from './Skeleton';
import { EmptyState } from './EmptyState';
import { Pagination } from './Pagination';
import { BulkActionBar, BulkActionItem } from './BulkActionBar';
import { Search } from 'lucide-react';

export interface ColumnDef<T> {
  id: string;
  header: React.ReactNode;
  cell: (item: T, index: number) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
  className?: string;
  width?: string;
  visible?: boolean;
}

export interface DataTableProps<T extends { id: string }> {
  columns: ColumnDef<T>[];
  data: T[];
  isLoading?: boolean;
  skeletonRows?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  selection?: {
    selectedIds: Set<string>;
    isSelected: (id: string) => boolean;
    toggleSelect: (id: string) => void;
    toggleSelectAll: () => void;
    isAllSelected: boolean;
    selectedCount: number;
    clearSelection: () => void;
  };
  pagination?: {
    currentPage: number;
    pageSize: number;
    totalItems: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (size: number) => void;
    pageSizeOptions?: number[];
  };
  bulkActions?: BulkActionItem[];
  className?: string;
  onRowClick?: (item: T) => void;
}

/**
 * Standardized reusable DataTable for ARSP CRM.
 * Integrates:
 * - Responsive horizontal scroll container
 * - High-contrast dark mode table borders and surface colors
 * - Selection check column with keyboard accessible controls
 * - Built-in TableSkeleton loading state
 * - Integrated EmptyState fallback
 * - Standardized Pagination controls
 * - Floating BulkActionBar
 */
export function DataTable<T extends { id: string }>({
  columns,
  data,
  isLoading = false,
  skeletonRows = 6,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no records matching your current filter criteria.',
  emptyActionLabel,
  onEmptyAction,
  selection,
  pagination,
  bulkActions,
  className = '',
  onRowClick,
}: DataTableProps<T>) {
  const visibleColumns = columns.filter((col) => col.visible !== false);

  if (isLoading) {
    return (
      <div className={`rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden p-4 ${className}`}>
        <TableSkeleton rows={skeletonRows} columns={visibleColumns.length + (selection ? 1 : 0)} />
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
        {data.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Search className="w-8 h-8" />}
              title={emptyTitle}
              description={emptyDescription}
              actionLabel={emptyActionLabel}
              onAction={onEmptyAction}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                  {selection && (
                    <th className="py-3 px-4 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={selection.isAllSelected}
                        onChange={selection.toggleSelectAll}
                        aria-label="Select all rows"
                        className="rounded border-slate-300 dark:border-slate-700 text-brand-blue focus:ring-brand-blue cursor-pointer"
                      />
                    </th>
                  )}
                  {visibleColumns.map((col) => (
                    <th
                      key={col.id}
                      style={{ width: col.width }}
                      className={`py-3 px-4 font-bold ${
                        col.align === 'right'
                          ? 'text-right'
                          : col.align === 'center'
                          ? 'text-center'
                          : 'text-left'
                      } ${col.className || ''}`}
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
                {data.map((item, idx) => {
                  const selected = selection?.isSelected(item.id) || false;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => onRowClick && onRowClick(item)}
                      className={`transition-colors ${
                        onRowClick ? 'cursor-pointer' : ''
                      } ${
                        selected
                          ? 'bg-brand-blue/5 dark:bg-brand-blue/10'
                          : 'hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/70'
                      }`}
                    >
                      {selection && (
                        <td
                          className="py-3.5 px-4 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => selection.toggleSelect(item.id)}
                            aria-label={`Select row ${item.id}`}
                            className="rounded border-slate-300 dark:border-slate-700 text-brand-blue focus:ring-brand-blue cursor-pointer"
                          />
                        </td>
                      )}
                      {visibleColumns.map((col) => (
                        <td
                          key={col.id}
                          className={`py-3.5 px-4 ${
                            col.align === 'right'
                              ? 'text-right'
                              : col.align === 'center'
                              ? 'text-center'
                              : 'text-left'
                          } ${col.className || ''}`}
                        >
                          {col.cell(item, idx)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Standardized Pagination Controls */}
        {pagination && data.length > 0 && (
          <Pagination
            currentPage={pagination.currentPage}
            pageSize={pagination.pageSize}
            totalItems={pagination.totalItems}
            onPageChange={pagination.onPageChange}
            onPageSizeChange={pagination.onPageSizeChange}
            pageSizeOptions={pagination.pageSizeOptions}
          />
        )}
      </div>

      {/* Floating Bulk Action Bar */}
      {selection && bulkActions && bulkActions.length > 0 && (
        <BulkActionBar
          selectedCount={selection.selectedCount}
          onClearSelection={selection.clearSelection}
          actions={bulkActions}
        />
      )}
    </div>
  );
}
