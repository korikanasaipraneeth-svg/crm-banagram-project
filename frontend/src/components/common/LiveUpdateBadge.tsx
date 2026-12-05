import React from 'react';
import { RefreshCw } from 'lucide-react';

interface LiveUpdateBadgeProps {
  lastUpdated?: Date;
  isLiveUpdated?: boolean;
  timeAgoText?: string;
  onRefresh?: () => void;
  className?: string;
}

export const LiveUpdateBadge: React.FC<LiveUpdateBadgeProps> = ({
  isLiveUpdated = false,
  timeAgoText = 'Just now',
  onRefresh,
  className = '',
}) => {
  return (
    <div
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-300 ${
        isLiveUpdated
          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700/60 shadow-xs'
          : 'bg-emerald-50/90 dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-slate-700 hover:border-emerald-300'
      } ${className}`}
      title="Real-time Live Sync active via Server-Sent Events (SSE)"
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {isLiveUpdated && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        )}
        <span
          className={`relative inline-flex rounded-full h-2 w-2 ${
            isLiveUpdated ? 'bg-emerald-500' : 'bg-emerald-500'
          }`}
        />
      </span>
      <span className="tracking-wide whitespace-nowrap">
        {isLiveUpdated ? 'Updated just now' : `Live · ${timeAgoText}`}
      </span>
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          aria-label="Manual refresh"
          className="ml-1 p-0.5 text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-white transition-colors rounded hover:bg-emerald-100 dark:hover:bg-slate-700/60"
          title="Manual refresh"
        >
          <RefreshCw className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};
