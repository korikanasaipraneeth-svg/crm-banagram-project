import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { AIAuditRecord } from '../../types/ai';
import { Badge } from '../../components/common/Badge';
import { ShieldCheck, Search, FileText, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';

export const AuditLogsPage: React.FC = () => {
  const { tenantId, isPlatformAdmin } = useAuth();
  const [logs, setLogs] = useState<AIAuditRecord[]>(() => crmStorage.getAuditLogs(tenantId, isPlatformAdmin));
  const [filterQuery, setFilterQuery] = useState('');

  const filtered = logs.filter(l =>
    l.proposedAction.toLowerCase().includes(filterQuery.toLowerCase()) ||
    l.agentName.toLowerCase().includes(filterQuery.toLowerCase()) ||
    l.triggeringUserName.toLowerCase().includes(filterQuery.toLowerCase())
  );

  const exportHeaders = ['Timestamp', 'Agent Initiator', 'User', 'Proposed Action', 'Reasoning', 'Decision', 'Reviewer', 'Executed Action', 'System Result'];
  const exportRows = filtered.map(log => [
    new Date(log.timestamp).toLocaleString(),
    log.agentName,
    log.triggeringUserName,
    log.proposedAction,
    log.reasoning,
    log.decision,
    log.reviewerName || 'System / Auto',
    log.executedAction,
    log.systemResult,
  ]);

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Immutable AI &amp; CRM Audit Trail
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Complete append-only governance trail capturing agent recommendations, human approvals, and system state executions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => alert('Export triggered')}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
          >
            Export Audit
          </button>
          <ExportButtons
            title="Immutable AI & CRM Audit Trail"
            subtitle="Complete Governance Trail & System Executions"
            filename="arsp_audit_trail_report"
            headers={exportHeaders}
            rows={exportRows}
          />
          <div className="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Tamper-Resistant Audit Log Active</span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm">
        <div className="relative max-w-md">
          <input
            type="text"
            value={filterQuery}
            onChange={e => setFilterQuery(e.target.value)}
            placeholder="Search audit trail by action, agent, or user..."
            className="w-full px-3.5 py-2 pl-9 rounded-xl border border-slate-300 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-1 focus:ring-brand-blue"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/60 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Agent / Initiator</th>
                <th className="py-3 px-4">Proposed Action</th>
                <th className="py-3 px-4">Decision / Reviewer</th>
                <th className="py-3 px-4">Executed System Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60 font-sans">
              {filtered.map(log => (
                <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/70 transition-colors">
                  <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900 dark:text-white">{log.agentName || 'Unknown Agent'}</div>
                    <div className="text-[10px] text-slate-400">User: {log.triggeringUserName || 'Unknown User'}</div>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{log.proposedAction || 'Unknown Action'}</div>
                    <div className="text-[11px] text-slate-500 italic max-w-sm mt-0.5">"{log.reasoning || 'No reasoning provided'}"</div>
                  </td>

                  <td className="py-3.5 px-4">
                    <Badge variant={log.decision === 'APPROVED' ? 'success' : log.decision === 'REJECTED' ? 'danger' : 'ai'} size="sm">
                      {log.decision}
                    </Badge>
                    {log.reviewerName && (
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        By: {log.reviewerName}
                      </div>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-700 dark:text-slate-300 text-[11px]">
                      {log.executedAction}
                    </div>
                    <Badge variant="success" size="sm" className="mt-1">
                      {log.systemResult}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
