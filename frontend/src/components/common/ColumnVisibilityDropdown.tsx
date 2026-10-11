import React, { useState, useRef, useEffect } from 'react';
import { Columns, Check, RotateCcw, Eye } from 'lucide-react';
import { ColumnDefinition } from '../../hooks/useColumnVisibility';

export interface ColumnVisibilityDropdownProps {
  columns: ColumnDefinition[];
  isVisible: (id: string) => boolean;
  onToggleColumn: (id: string) => void;
  onResetToDefaults: () => void;
  onShowAll: () => void;
  visibleCount: number;
  totalConfigurableCount: number;
  className?: string;
}

/**
 * Standardized column visibility control dropdown.
 * Enables users to toggle table columns on/off, preserving readability on dense screens,
 * and saving preferences across sessions.
 */
export const ColumnVisibilityDropdown: React.FC<ColumnVisibilityDropdownProps> = ({
  columns,
  isVisible,
  onToggleColumn,
  onResetToDefaults,
  onShowAll,
  visibleCount,
  totalConfigurableCount,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const configurableColumns = columns.filter(col => !col.alwaysVisible);

  return (
    <div ref={containerRef} className={`relative inline-block text-left ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label="Manage visible table columns"
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
          isOpen
            ? 'border-brand-blue bg-brand-blue/10 text-brand-blue dark:border-cyan-500/50 dark:bg-cyan-500/10 dark:text-cyan-400'
            : 'border-slate-300 dark:border-border-dark bg-slate-50 hover:bg-slate-100 dark:bg-surface-dark-subtle dark:hover:bg-surface-dark-elevated text-slate-700 dark:text-slate-300'
        }`}
      >
        <Columns className="w-3.5 h-3.5" />
        <span>Columns</span>
        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200">
          {visibleCount}/{totalConfigurableCount}
        </span>
      </button>

      {/* Popover Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-xl z-30 p-2 text-xs space-y-2 animate-in fade-in-50 zoom-in-95 duration-100">
          <div className="px-2 py-1 border-b border-slate-100 dark:border-border-dark/60 flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            <span>Toggle Columns</span>
            <span>{visibleCount} active</span>
          </div>

          {/* Column Items */}
          <div className="max-h-56 overflow-y-auto space-y-0.5 px-0.5">
            {configurableColumns.map(column => {
              const checked = isVisible(column.id);
              return (
                <label
                  key={column.id}
                  className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-surface-dark-subtle cursor-pointer select-none transition-colors"
                >
                  <span className={`text-xs ${checked ? 'font-medium text-slate-900 dark:text-white' : 'text-slate-400'}`}>
                    {column.label}
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleColumn(column.id)}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-brand-blue focus:ring-brand-blue cursor-pointer"
                  />
                </label>
              );
            })}
          </div>

          {/* Quick Action Footer */}
          <div className="pt-2 border-t border-slate-100 dark:border-border-dark/60 flex items-center justify-between gap-1 text-[11px]">
            <button
              type="button"
              onClick={onResetToDefaults}
              className="inline-flex items-center gap-1 px-2 py-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
              title="Reset to default columns"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={onShowAll}
              className="inline-flex items-center gap-1 px-2 py-1 rounded text-brand-blue dark:text-cyan-400 font-semibold hover:underline transition-colors"
              title="Show all available columns"
            >
              <Eye className="w-3 h-3" />
              <span>Show All</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
