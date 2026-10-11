import React from 'react';
import { AIAgentInfo } from '../../types/ai';
import { Activity, Play, CheckCircle2, AlertTriangle, ArrowUpRight } from 'lucide-react';

interface AIAgentCardProps {
  agent: AIAgentInfo;
  onExecute?: () => void;
  onViewDetails?: () => void;
}

export const AIAgentCard: React.FC<AIAgentCardProps> = ({
  agent,
  onExecute,
  onViewDetails,
}) => {
  const statusConfig = {
    RUNNING: {
      color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      dot: 'bg-emerald-500 animate-pulse',
      label: 'Active & Listening',
    },
    PROCESSING: {
      color: 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20',
      dot: 'bg-cyan-400 animate-ping',
      label: 'Processing Ingestion',
    },
    IDLE: {
      color: 'bg-slate-500/10 text-slate-500 border-slate-500/20',
      dot: 'bg-slate-400',
      label: 'Standby / Scheduled',
    },
    ERROR: {
      color: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
      dot: 'bg-rose-500',
      label: 'Attention Required',
    },
  };

  const status = statusConfig[agent.status] || statusConfig.IDLE;

  return (
    <div className="rounded-2xl p-5 border border-slate-200/80 dark:border-border-dark bg-white dark:bg-surface-dark transition-all duration-200 hover:shadow-md hover:border-brand-blue/30 dark:hover:border-cyan-500/30 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-purple-500/10 text-brand-purple border border-purple-500/20">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold font-heading text-slate-900 dark:text-white">
                {agent.name}
              </h4>
              <span className="text-[11px] text-slate-400 font-mono">
                {agent.roleType}
              </span>
            </div>
          </div>
          <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${status.color}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
            {status.label}
          </span>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
          {agent.description}
        </p>

        <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-surface-dark-subtle border border-slate-200/50 dark:border-border-dark/60 text-xs mb-4">
          <div>
            <span className="text-[11px] text-slate-400 block">Tasks Processed</span>
            <span className="font-bold text-slate-800 dark:text-slate-100 font-heading text-sm">
              {agent.tasksProcessed.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block">Avg. Confidence</span>
            <span className="font-bold text-cyan-600 dark:text-cyan-400 font-heading text-sm">
              {agent.confidenceAverage}%
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-border-dark/50 text-xs">
        <span className="text-[11px] text-slate-400">
          Last run: <strong className="text-slate-600 dark:text-slate-300 font-medium">{agent.lastExecution}</strong>
        </span>
        <button
          onClick={onViewDetails}
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue dark:text-cyan-400 hover:underline"
        >
          <span>Agent Logs</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
