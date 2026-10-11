import React from 'react';

export interface SkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | 'full' | 'none';
}

/**
 * Base animated skeleton loader with shimmer pulse effect.
 */
export const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  width,
  height,
  rounded = 'lg',
}) => {
  const roundedClasses = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    xl: 'rounded-xl',
    '2xl': 'rounded-2xl',
    '3xl': 'rounded-3xl',
    full: 'rounded-full',
  }[rounded];

  const style: React.CSSProperties = {};
  if (width) style.width = typeof width === 'number' ? `${width}px` : width;
  if (height) style.height = typeof height === 'number' ? `${height}px` : height;

  return (
    <div
      aria-hidden="true"
      style={style}
      className={`bg-slate-200/80 dark:bg-surface-dark-subtle/80 animate-pulse ${roundedClasses} ${className}`}
    />
  );
};

export interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  className?: string;
}

/**
 * Standardized skeleton loader for data tables.
 */
export const TableSkeleton: React.FC<TableSkeletonProps> = ({
  rows = 5,
  columns = 5,
  className = '',
}) => {
  return (
    <div className={`w-full rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark overflow-hidden shadow-sm ${className}`}>
      {/* Mock Header */}
      <div className="grid grid-flow-col auto-cols-fr gap-4 p-4 border-b border-slate-100 dark:border-border-dark/60 bg-slate-50/60 dark:bg-surface-dark-subtle">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} height={14} className="w-3/4" />
        ))}
      </div>

      {/* Mock Rows */}
      <div className="divide-y divide-slate-100 dark:divide-border-dark/40">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="grid grid-flow-col auto-cols-fr gap-4 p-4 items-center">
            {Array.from({ length: columns }).map((_, cIdx) => (
              <div key={cIdx} className="flex items-center gap-2">
                {cIdx === 0 && <Skeleton width={28} height={28} rounded="full" className="shrink-0" />}
                <Skeleton
                  height={14}
                  className={cIdx === 0 ? 'w-2/3' : cIdx === columns - 1 ? 'w-16 ml-auto' : 'w-4/5'}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export interface KpiCardSkeletonProps {
  count?: number;
  className?: string;
}

/**
 * Standardized skeleton for KPI summary stat banners.
 */
export const KpiCardSkeleton: React.FC<KpiCardSkeletonProps> = ({
  count = 4,
  className = '',
}) => {
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm flex items-center gap-4"
        >
          <Skeleton width={44} height={44} rounded="xl" className="shrink-0" />
          <div className="space-y-2 flex-1">
            <Skeleton height={12} className="w-1/2" />
            <Skeleton height={22} className="w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
};

export interface ChartSkeletonProps {
  height?: number | string;
  className?: string;
}

/**
 * Standardized skeleton loader for analytical charts and funnel diagrams.
 */
export const ChartSkeleton: React.FC<ChartSkeletonProps> = ({
  height = 280,
  className = '',
}) => {
  return (
    <div
      className={`p-6 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm space-y-4 ${className}`}
    >
      <div className="flex items-center justify-between">
        <Skeleton height={18} className="w-1/3" />
        <Skeleton height={14} className="w-20" />
      </div>

      <div
        style={{ height: typeof height === 'number' ? `${height}px` : height }}
        className="flex items-end justify-between gap-3 pt-6 pb-2 px-4"
      >
        {[45, 75, 30, 90, 60, 85, 40, 70].map((hPct, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
            <div
              style={{ height: `${hPct}%` }}
              className="w-full bg-slate-200/80 dark:bg-surface-dark-subtle/80 rounded-t-lg animate-pulse"
            />
            <Skeleton height={10} className="w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
};

export interface CardListSkeletonProps {
  count?: number;
  className?: string;
}

/**
 * Standardized skeleton loader for list cards (Deals, Leads, Tickets, Notifications).
 */
export const CardListSkeleton: React.FC<CardListSkeletonProps> = ({
  count = 3,
  className = '',
}) => {
  return (
    <div className={`space-y-3.5 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="p-5 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2">
              <Skeleton width={60} height={18} rounded="md" />
              <Skeleton width={180} height={18} />
            </div>
            <Skeleton height={14} className="w-4/5" />
            <Skeleton height={12} className="w-1/3" />
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Skeleton width={80} height={28} rounded="xl" />
            <Skeleton width={100} height={36} rounded="xl" />
          </div>
        </div>
      ))}
    </div>
  );
};
