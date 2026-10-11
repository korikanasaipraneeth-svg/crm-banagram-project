import React from 'react';
import { Inbox, Search, Plus, RotateCcw } from 'lucide-react';
import { Button } from './Button';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: React.ReactNode;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  compact?: boolean;
  className?: string;
}

/**
 * Standardized reusable empty state component across CRM tables, drawers, and card lists.
 * Provides clear context explaining why no data is displayed and presents relevant recovery actions.
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionIcon,
  secondaryActionLabel,
  onSecondaryAction,
  compact = false,
  className = '',
}) => {
  return (
    <div
      className={`rounded-3xl border-2 border-dashed border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle/40 flex flex-col items-center justify-center text-center animate-in fade-in zoom-in-95 duration-200 ${
        compact ? 'p-6' : 'p-12 sm:p-16'
      } ${className}`}
    >
      <div
        className={`rounded-2xl bg-brand-blue/10 dark:bg-brand-blue/15 text-brand-blue flex items-center justify-center mb-4 ${
          compact ? 'w-12 h-12' : 'w-16 h-16'
        }`}
      >
        {icon || <Inbox className={compact ? 'w-6 h-6' : 'w-8 h-8'} />}
      </div>

      <h3 className={`font-bold font-heading text-slate-900 dark:text-white ${compact ? 'text-sm' : 'text-base'}`}>
        {title}
      </h3>

      {description && (
        <p
          className={`text-slate-500 dark:text-slate-400 mt-1.5 max-w-md leading-relaxed ${
            compact ? 'text-xs' : 'text-xs sm:text-sm'
          }`}
        >
          {description}
        </p>
      )}

      {(actionLabel || secondaryActionLabel) && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
          {actionLabel && onAction && (
            <Button
              variant="primary"
              size={compact ? 'sm' : 'md'}
              onClick={onAction}
              icon={actionIcon || <Plus className="w-3.5 h-3.5" />}
            >
              {actionLabel}
            </Button>
          )}

          {secondaryActionLabel && onSecondaryAction && (
            <Button
              variant="outline"
              size={compact ? 'sm' : 'md'}
              onClick={onSecondaryAction}
              icon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              {secondaryActionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
