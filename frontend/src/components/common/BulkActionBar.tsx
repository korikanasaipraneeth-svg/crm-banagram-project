import React from 'react';
import { X, CheckSquare } from 'lucide-react';
import { Button } from './Button';

export interface BulkActionItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  onClick: () => void;
  disabled?: boolean;
}

export interface BulkActionBarProps {
  selectedCount: number;
  totalCount?: number;
  onClearSelection: () => void;
  actions: BulkActionItem[];
  className?: string;
}

/**
 * Standardized floating or docked bulk action toolbar for CRM data tables.
 * Displays when one or more rows are selected, showing selection counts and batch operations.
 */
export const BulkActionBar: React.FC<BulkActionBarProps> = ({
  selectedCount,
  totalCount,
  onClearSelection,
  actions,
  className = '',
}) => {
  if (selectedCount === 0) return null;

  return (
    <div
      role="region"
      aria-label="Bulk actions toolbar"
      className={`p-3 px-4 rounded-2xl bg-slate-900 text-white dark:bg-surface-dark-elevated dark:text-slate-100 border border-slate-700 dark:border-border-dark shadow-2xl flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200 ${className}`}
    >
      <div className="flex items-center gap-2.5">
        <div className="w-6 h-6 rounded-lg bg-brand-blue/20 text-brand-blue flex items-center justify-center">
          <CheckSquare className="w-4 h-4" />
        </div>
        <span className="text-xs font-semibold">
          <strong className="font-mono font-bold text-white dark:text-white mr-1">{selectedCount}</strong>
          {totalCount !== undefined ? `of ${totalCount} records selected` : 'selected'}
        </span>
        <button
          type="button"
          onClick={onClearSelection}
          className="text-[11px] text-slate-400 hover:text-white underline ml-2 flex items-center gap-1 transition-colors"
        >
          <X className="w-3 h-3" />
          Clear selection
        </button>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {actions.map((act) => (
          <Button
            key={act.id}
            variant={act.variant || 'secondary'}
            size="sm"
            onClick={act.onClick}
            disabled={act.disabled}
            icon={act.icon}
            className={`text-xs py-1.5 ${
              act.variant === 'secondary' || act.variant === 'outline' || !act.variant
                ? '!bg-white/15 !text-white !border-white/25 hover:!bg-white/25'
                : ''
            }`}
          >
            {act.label}
          </Button>
        ))}
      </div>
    </div>
  );
};
