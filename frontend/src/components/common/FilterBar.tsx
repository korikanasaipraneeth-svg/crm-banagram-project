import React from 'react';
import { Search, X, Filter, RotateCcw } from 'lucide-react';

export interface FilterOption {
  label: string;
  value: string;
}

export interface FilterConfig {
  id: string;
  label: string;
  options: FilterOption[];
  value: string;
  allLabel?: string;
  placeholder?: string;
}

export interface FilterBarProps {
  searchPlaceholder?: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  filters: FilterConfig[];
  onFilterChange: (id: string, value: string) => void;
  onResetFilters: () => void;
  totalResults?: number;
  extraControls?: React.ReactNode;
  className?: string;
}

/**
 * Standardized CRM FilterBar component providing:
 * - Search with quick clear
 * - Dynamic categorical dropdown filters (Status, Owner, Source, Region, etc.)
 * - Active filter badges with individual removal
 * - Clear all filters action
 * - Integration slot for extra table tools (e.g. Column visibility dropdown)
 */
export const FilterBar: React.FC<FilterBarProps> = ({
  searchPlaceholder = 'Search records...',
  searchValue,
  onSearchChange,
  filters,
  onFilterChange,
  onResetFilters,
  totalResults,
  extraControls,
  className = '',
}) => {
  // Determine if any filters are active
  const hasActiveFilters =
    Boolean(searchValue.trim()) ||
    filters.some(f => f.value !== '' && f.value !== 'ALL');

  const activeDropdownFilters = filters.filter(
    f => f.value !== '' && f.value !== 'ALL'
  );

  return (
    <div
      className={`p-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-xs space-y-3 ${className}`}
    >
      {/* Primary Row: Search + Filter Dropdowns + Extra Controls */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 text-xs">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            value={searchValue}
            onChange={e => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full px-3.5 py-2 pl-9 pr-8 rounded-xl border border-slate-300 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white text-xs placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-blue"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          {searchValue && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
              aria-label="Clear search text"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Dropdowns and Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {filters.map(filter => (
            <div key={filter.id} className="flex items-center gap-1.5">
              <select
                id={`filter-${filter.id}`}
                value={filter.value}
                onChange={e => onFilterChange(filter.id, e.target.value)}
                aria-label={filter.label}
                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-800 dark:text-slate-200 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand-blue"
              >
                <option value="ALL">
                  {filter.allLabel || `All ${filter.label}`}
                </option>
                {filter.options.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}

          {/* Reset Filters CTA */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-border-dark bg-slate-100 hover:bg-slate-200 dark:bg-surface-dark-elevated dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors"
              title="Reset all active filters"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}

          {/* Extra Controls Slot (e.g. Column visibility dropdown) */}
          {extraControls && (
            <div className="flex items-center gap-2 pl-1 border-l border-slate-200 dark:border-border-dark">
              {extraControls}
            </div>
          )}
        </div>
      </div>

      {/* Secondary Row: Active Filter Pills & Results Count */}
      {(hasActiveFilters || typeof totalResults === 'number') && (
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-border-dark/60 text-[11px]">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-slate-400 font-medium flex items-center gap-1">
              <Filter className="w-3 h-3" />
              Active Filters:
            </span>

            {searchValue.trim() && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand-blue/10 dark:bg-brand-blue/20 text-brand-blue dark:text-cyan-400 border border-brand-blue/20 font-medium">
                Query: "{searchValue.trim()}"
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="hover:text-rose-500"
                  aria-label="Remove search query"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {activeDropdownFilters.map(filter => {
              const selectedOpt = filter.options.find(o => o.value === filter.value);
              const label = selectedOpt ? selectedOpt.label : filter.value;
              return (
                <span
                  key={filter.id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-surface-dark-subtle text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-border-dark font-medium"
                >
                  {filter.label}: {label}
                  <button
                    type="button"
                    onClick={() => onFilterChange(filter.id, 'ALL')}
                    className="hover:text-rose-500"
                    aria-label={`Remove filter ${filter.label}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              );
            })}

            {!searchValue.trim() && activeDropdownFilters.length === 0 && (
              <span className="text-slate-400 italic">None (showing all data)</span>
            )}
          </div>

          {typeof totalResults === 'number' && (
            <div className="text-slate-400 font-mono shrink-0">
              {totalResults} record{totalResults === 1 ? '' : 's'} found
            </div>
          )}
        </div>
      )}
    </div>
  );
};
