import React from 'react';
import {
  ArrowRight,
  UserCheck,
  Clock,
  Shield,
  MessageSquare,
  Building,
  User,
  History,
  CheckCircle2
} from 'lucide-react';
import { Badge } from '../common/Badge';

export interface OwnershipEvent {
  id?: string;
  previousOwnerName: string;
  previousOwnerRole?: string;
  newOwnerName: string;
  newOwnerRole?: string;
  forwardedByName?: string;
  actorName?: string;
  actorRole?: string;
  reason?: string;
  notes?: string;
  timestamp: string;
  statusAtForward?: string;
  tenantId?: string;
  entityType?: string;
}

export interface OwnershipTimelineProps {
  history: OwnershipEvent[];
  entityName?: string;
  entityType?: 'Lead' | 'Deal' | 'Customer' | 'Task' | 'Opportunity';
  maxHeight?: string;
  compact?: boolean;
}

export const OwnershipTimeline: React.FC<OwnershipTimelineProps> = ({
  history = [],
  entityName,
  entityType = 'Lead',
  maxHeight = 'max-h-72',
  compact = false,
}) => {
  if (!history || history.length === 0) {
    return (
      <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center bg-slate-50/50 dark:bg-surface-dark-elevated/30">
        <History className="w-5 h-5 text-slate-400 mx-auto mb-1.5" />
        <p className="text-xs text-slate-500 font-medium">No previous ownership transfers recorded.</p>
        <span className="text-[10px] text-slate-400">Current owner is original creator.</span>
      </div>
    );
  }

  // Sort descending by timestamp (newest first)
  const sorted = [...history].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return (
    <div className="space-y-3 text-left">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <History className="w-3.5 h-3.5 text-brand-blue" />
          Ownership Audit Trail ({history.length} {history.length === 1 ? 'handoff' : 'handoffs'})
        </span>
        {entityName && (
          <span className="text-[10px] text-slate-400 font-medium truncate max-w-[200px]">
            {entityType}: {entityName}
          </span>
        )}
      </div>

      <div className={`space-y-3 overflow-y-auto pr-1 ${maxHeight}`}>
        {sorted.map((item, idx) => {
          const actor = item.actorName || item.forwardedByName || 'System Orchestrator';
          const actorRole = item.actorRole || 'Sales User';
          const reasonText = item.reason || item.notes || 'Routine organizational pipeline reassignment';
          const prevOwner = item.previousOwnerName || 'Unassigned';
          const newOwner = item.newOwnerName || 'New Owner';
          const formattedDate = new Date(item.timestamp).toLocaleDateString([], {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });
          const formattedTime = new Date(item.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          });

          return (
            <div
              key={item.id || idx}
              className={`relative p-3.5 rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition-all ${
                compact ? 'text-xs' : ''
              }`}
            >
              {/* Transition flow */}
              <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                <div className="flex items-center gap-2 font-black text-xs text-slate-900 dark:text-white">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {prevOwner}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-brand-blue shrink-0" />
                  <span className="px-2 py-0.5 rounded-md bg-brand-blue/10 dark:bg-cyan-500/10 text-brand-blue dark:text-cyan-400 border border-brand-blue/20">
                    {newOwner}
                  </span>
                  {item.newOwnerRole && (
                    <Badge variant="blue" size="sm">{item.newOwnerRole}</Badge>
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold">
                  <Clock className="w-3 h-3 text-slate-400" />
                  <span>{formattedDate} &bull; {formattedTime}</span>
                </div>
              </div>

              {/* Rationale / Reason Quote Box */}
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-surface-dark-subtle border border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-600 dark:text-slate-300 italic mb-2">
                <div className="flex items-start gap-1.5 not-italic">
                  <MessageSquare className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" />
                  <span className="font-semibold text-slate-700 dark:text-slate-200 not-italic">Reason:</span>
                  <span className="italic leading-relaxed">{reasonText}</span>
                </div>
              </div>

              {/* Actor & Governance info */}
              <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5 font-medium">
                <div className="flex items-center gap-1.5">
                  <UserCheck className="w-3 h-3 text-emerald-500" />
                  <span>Transferred by: <strong className="text-slate-700 dark:text-slate-300">{actor}</strong> ({actorRole})</span>
                </div>
                {item.tenantId && (
                  <span className="text-slate-400 font-mono text-[9px] uppercase">
                    Tenant: {item.tenantId}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
