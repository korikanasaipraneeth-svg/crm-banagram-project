import React from 'react';
import { RefreshCw } from 'lucide-react';

interface LiveUpdateBadgeProps {
  lastUpdated?: Date;
  isLiveUpdated?: boolean;
  timeAgoText?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  className?: string;
}

export const LiveUpdateBadge: React.FC<LiveUpdateBadgeProps> = ({
  isLiveUpdated = false,
  timeAgoText = 'Just now',
  onRefresh,
  isRefreshing = false,
  className = '',
}) => {
  const Tag = onRefresh ? 'button' : 'div';
  return (
    <Tag
      type={onRefresh ? 'button' : undefined}
      onClick={onRefresh}
      disabled={onRefresh ? isRefreshing : undefined}
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-300 ${
        onRefresh ? 'cursor-pointer hover:opacity-90 active:scale-[0.98]' : ''
      } ${
        isLiveUpdated
          ? 'bg-emerald-500 text-white border border-emerald-600 shadow-xs'
          : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700/60 hover:border-emerald-300'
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
        <span
          aria-hidden="true"
          className="ml-1 p-0.5 text-white/90 dark:text-emerald-300 transition-colors rounded"
          title="Manual refresh"
        >
          <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
        </span>
      )}
    </Tag>
  );
};
