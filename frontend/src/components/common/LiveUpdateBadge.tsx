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
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all duration-300 ${
        isLiveUpdated
          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-sm shadow-emerald-500/20'
          : 'bg-slate-800/80 text-slate-400 border border-slate-700/60 hover:border-slate-600'
      } ${className}`}
      title="Real-time Live Sync active via Server-Sent Events (SSE)"
    >
      <span className="relative flex h-2 w-2">
        {isLiveUpdated && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        )}
        <span
          className={`relative inline-flex rounded-full h-2 w-2 ${
            isLiveUpdated ? 'bg-emerald-400' : 'bg-emerald-500'
          }`}
        />
      </span>
      <span className="tracking-wide">
        {isLiveUpdated ? 'Updated just now' : `Live · ${timeAgoText}`}
      </span>
      {onRefresh && (
        <button
          onClick={onRefresh}
          className="ml-1 p-0.5 hover:text-slate-200 transition-colors rounded hover:bg-slate-700/50"
          title="Manual refresh"
        >
          <RefreshCw className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};
