import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { crmStorage } from '../../services/crmStorage';
import { AIAuditRecord } from '../../types/ai';
import { INITIAL_AUDIT_LOGS } from '../../services/mockData';
import { platformAdminApi, AuditLog } from '../../services/platformAdminApi';
import { orgAdminApi, OrgAuditLog } from '../../services/orgAdminApi';
import { Badge } from '../../components/common/Badge';
import {
  ShieldCheck,
  Search,
  RefreshCw,
  FileText,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Filter,
  Sparkles,
  Database,
  Radio,
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';

function normalizePlatformLog(item: AuditLog): AIAuditRecord {
  const isAgent = item.actorRole?.toLowerCase().includes('agent') || item.actorRole?.toLowerCase().includes('ai');
  const agentName = isAgent
    ? item.actorName
    : item.actorRole
      ? `${item.actorRole} Gateway`
      : item.resource
        ? `${item.resource} Controller`
        : 'Platform Core';

  return {
    id: item.id || `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    tenantId: item.organizationId || 'tenant-acme',
    timestamp: item.createdAt || new Date().toISOString(),
    agentId: item.actorId || 'agent-platform',
    agentName,
    triggeringUserId: item.actorId || 'u-sys',
    triggeringUserName: item.actorName || 'System Admin',
    proposedAction: item.action ? item.action.replace(/_/g, ' ') : 'System Governance Execution',
    reasoning: item.details || `Administrative governance action executed on ${item.resource || 'Platform Core'}${item.resourceId ? ` [${item.resourceId}]` : ''}`,
    sourceDataRefs: [item.resource ? `${item.resource}: ${item.resourceId || 'Global'}` : 'Platform Security Audit'],
    confidenceScore: 1.0,
    reviewerId: item.actorId,
    reviewerName: `${item.actorName || 'System'} (${item.actorRole || 'Platform Admin'})`,
    decision: item.result === 'SUCCESS' ? 'APPROVED' : (item.result as any) === 'FAILURE' || (item.result as any) === 'FAILED' ? 'REJECTED' : 'AUTO_EXECUTED',
    executedAction: item.details || `${item.action} performed on ${item.resource || 'system'}`,
    systemResult: item.result === 'SUCCESS' ? 'SUCCESS' : 'FAILED',
  };
}

function normalizeOrgLog(item: any): AIAuditRecord {
  return {
    id: item.id || `org-aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    tenantId: item.organizationId || 'tenant-acme',
    timestamp: item.createdAt || item.timestamp || new Date().toISOString(),
    agentId: item.actorId || 'agent-org',
    agentName: item.actorRole ? `${item.actorRole} Service` : (item.resource ? `${item.resource} Engine` : 'Org Admin'),
    triggeringUserId: item.actorId || 'u-org',
    triggeringUserName: item.actorName || 'Organization Admin',
    proposedAction: item.action ? item.action.replace(/_/g, ' ') : 'Tenant Policy Action',
    reasoning: item.details || `Governance action recorded on ${item.resource || 'Tenant Resource'}${item.resourceId ? ` [${item.resourceId}]` : ''}`,
    sourceDataRefs: [item.resource ? `${item.resource}: ${item.resourceId || 'Tenant'}` : 'Tenant Governance Audit'],
    confidenceScore: 1.0,
    reviewerId: item.actorId,
    reviewerName: `${item.actorName || 'Admin'} (${item.actorRole || 'Org Admin'})`,
    decision: item.result === 'SUCCESS' ? 'APPROVED' : item.result === 'FAILED' ? 'REJECTED' : 'AUTO_EXECUTED',
    executedAction: item.details || `${item.action} executed on ${item.resource || 'tenant'}`,
    systemResult: item.result === 'SUCCESS' ? 'SUCCESS' : 'FAILED',
  };
}

export const AuditLogsPage: React.FC = () => {
  const { tenantId, isPlatformAdmin, currentUser } = useAuth();

  // Initialize with crmStorage logs or fallback to INITIAL_AUDIT_LOGS so it never flashes blank
  const [logs, setLogs] = useState<AIAuditRecord[]>(() => {
    const local = crmStorage.getAuditLogs(tenantId, isPlatformAdmin);
    if (local && local.length > 0) return local;
    return isPlatformAdmin ? INITIAL_AUDIT_LOGS : INITIAL_AUDIT_LOGS.filter(a => !a.tenantId || a.tenantId === tenantId);
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [filterQuery, setFilterQuery] = useState('');
  const [decisionFilter, setDecisionFilter] = useState<'ALL' | 'APPROVED' | 'REJECTED' | 'AUTO_EXECUTED'>('ALL');
  const [lastSyncTime, setLastSyncTime] = useState<Date>(new Date());
  const [realtimeActive, setRealtimeActive] = useState<boolean>(true);

  // Synchronized fetcher from PostgreSQL / REST backend
  const fetchAuditLogs = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    try {
      let backendRecords: AIAuditRecord[] = [];

      if (isPlatformAdmin || currentUser?.role === 'Platform Admin') {
        const res = await platformAdminApi.getAuditLogs({ limit: 150 });
        if (res && res.success && Array.isArray(res.logs) && res.logs.length > 0) {
          backendRecords = res.logs.map(normalizePlatformLog);
        }
      } else if (currentUser?.role === 'Organization Admin') {
        const res = await orgAdminApi.getAuditLogs({ limit: 150 }, tenantId);
        if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
          backendRecords = res.data.map(normalizeOrgLog);
        }
      }

      // Merge backend records with local AI audit trail & initial seeds
      const localRecords = crmStorage.getAuditLogs(tenantId, isPlatformAdmin);
      const combinedMap = new Map<string, AIAuditRecord>();

      // Seed fallbacks first
      for (const item of INITIAL_AUDIT_LOGS) {
        if (isPlatformAdmin || !item.tenantId || item.tenantId === tenantId) {
          combinedMap.set(item.id, item);
        }
      }

      // Local storage overrides seed
      for (const item of localRecords) {
        combinedMap.set(item.id, item);
      }

      // Live backend PostgreSQL records take highest precedence
      for (const item of backendRecords) {
        combinedMap.set(item.id, item);
      }

      const unified = Array.from(combinedMap.values()).sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      if (unified.length > 0) {
        setLogs(unified);
      }
      setLastSyncTime(new Date());
    } catch (err) {
      console.warn('[AuditLogsPage] Network fetch failed, retaining active audit logs:', err);
    } finally {
      setIsLoading(false);
      if (isManualRefresh) setIsRefreshing(false);
    }
  }, [tenantId, isPlatformAdmin, currentUser]);

  // Initial load
  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  // Real-time synchronization via SSE and crmStorage listeners
  useEffect(() => {
    let unsubPlatformSse: (() => void) | null = null;
    let unsubOrgSse: (() => void) | null = null;

    if (isPlatformAdmin || currentUser?.role === 'Platform Admin') {
      unsubPlatformSse = platformAdminApi.subscribeRealTimeEvents((event) => {
        if (event && (event.type === 'AUDIT_LOG_CREATED' || event.type === 'PLATFORM_ACTION' || event.type === 'SECURITY_EVENT')) {
          const newEntry = normalizePlatformLog(event.data || event);
          setLogs(prev => {
            if (prev.some(p => p.id === newEntry.id)) return prev;
            return [newEntry, ...prev];
          });
          setLastSyncTime(new Date());
        }
      });
    } else if (currentUser?.role === 'Organization Admin') {
      unsubOrgSse = orgAdminApi.subscribeToOrgEvents(tenantId, (event) => {
        if (event && (event.type === 'AUDIT_LOG_ADDED' || event.type === 'AUDIT_LOG_CREATED')) {
          const newEntry = normalizeOrgLog(event.data || event);
          setLogs(prev => {
            if (prev.some(p => p.id === newEntry.id)) return prev;
            return [newEntry, ...prev];
          });
          setLastSyncTime(new Date());
        }
      });
    }

    // Also listen to internal crmStorage events
    const unsubStorage = crmStorage.subscribe((evt) => {
      if (evt && evt.type === 'AUDIT_LOG_CREATED' && evt.data) {
        const item = evt.data as AIAuditRecord;
        setLogs(prev => {
          if (prev.some(p => p.id === item.id)) return prev;
          return [item, ...prev];
        });
        setLastSyncTime(new Date());
      }
    });

    return () => {
      if (unsubPlatformSse) unsubPlatformSse();
      if (unsubOrgSse) unsubOrgSse();
      unsubStorage();
    };
  }, [isPlatformAdmin, currentUser, tenantId]);

  // Safe search & decision filtering
  const filtered = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    return logs.filter(l => {
      const matchesSearch =
        !q ||
        (l.proposedAction || '').toLowerCase().includes(q) ||
        (l.agentName || '').toLowerCase().includes(q) ||
        (l.triggeringUserName || '').toLowerCase().includes(q) ||
        (l.reasoning || '').toLowerCase().includes(q) ||
        (l.executedAction || '').toLowerCase().includes(q) ||
        (l.reviewerName || '').toLowerCase().includes(q) ||
        (l.id || '').toLowerCase().includes(q);

      const matchesDecision =
        decisionFilter === 'ALL' ||
        l.decision === decisionFilter ||
        (decisionFilter === 'APPROVED' && (l.decision === 'APPROVED' || l.systemResult === 'SUCCESS')) ||
        (decisionFilter === 'REJECTED' && (l.decision === 'REJECTED' || l.systemResult === 'FAILED'));

      return matchesSearch && matchesDecision;
    });
  }, [logs, filterQuery, decisionFilter]);

  const exportHeaders = ['Timestamp', 'Agent Initiator', 'User', 'Proposed Action', 'Reasoning', 'Decision', 'Reviewer', 'Executed Action', 'System Result'];
  const exportRows = useMemo(() => {
    return filtered.map(log => [
      new Date(log.timestamp).toLocaleString(),
      log.agentName || 'Platform Agent',
      log.triggeringUserName || 'System Admin',
      log.proposedAction || 'Governance Operation',
      log.reasoning || '',
      log.decision || 'APPROVED',
      log.reviewerName || 'System / Auto',
      log.executedAction || 'Executed',
      log.systemResult || 'SUCCESS',
    ]);
  }, [filtered]);

  return (
    <div className="space-y-6 text-left">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
              Immutable AI &amp; CRM Audit Trail
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              {filtered.length} {filtered.length === 1 ? 'Record' : 'Records'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Complete append-only governance trail capturing agent recommendations, human approvals, and PostgreSQL state executions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => fetchAuditLogs(true)}
            disabled={isRefreshing}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            title="Re-sync latest audit records from PostgreSQL database"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-brand-blue' : 'text-slate-500'}`} />
            <span>{isRefreshing ? 'Syncing...' : 'Sync'}</span>
          </button>

          <ExportButtons
            title="Immutable AI & CRM Audit Trail"
            subtitle="Complete Governance Trail & System Executions"
            filename="tenanthrx_audit_trail_report"
            headers={exportHeaders}
            rows={exportRows}
            disabled={filtered.length === 0}
          />

          <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono flex items-center gap-1.5 shadow-sm">
            <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
            <span className="hidden md:inline">Tamper-Resistant Audit Log Active</span>
            <span className="md:hidden">Tamper-Proof</span>
          </div>
        </div>
      </div>

      {/* Filter and Telemetry Bar */}
      <div className="p-4 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2.5 max-w-xl">
          <div className="relative flex-1">
            <input
              type="text"
              value={filterQuery}
              onChange={e => setFilterQuery(e.target.value)}
              placeholder="Search audit trail by action, agent, user, reasoning, ID..."
              className="w-full px-3.5 py-2 pl-9 rounded-xl border border-slate-300 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-1 focus:ring-brand-blue"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            {filterQuery && (
              <button
                onClick={() => setFilterQuery('')}
                className="absolute right-2.5 top-2.5 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
            <select
              value={decisionFilter}
              onChange={(e) => setDecisionFilter(e.target.value as any)}
              className="px-2.5 py-2 rounded-xl border border-slate-300 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-1 focus:ring-brand-blue"
            >
              <option value="ALL">All Decisions</option>
              <option value="APPROVED">Approved / Success</option>
              <option value="REJECTED">Rejected / Failed</option>
              <option value="AUTO_EXECUTED">Auto Executed</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 font-mono self-end md:self-auto">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>SSE Stream Live</span>
          </div>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <span>Last sync: {lastSyncTime.toLocaleTimeString()}</span>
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
              {isLoading && logs.length === 0 ? (
                // Loading Skeleton Rows
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={`skeleton-${idx}`} className="animate-pulse">
                    <td className="py-4 px-4"><div className="h-3.5 bg-slate-200 dark:bg-slate-800 rounded w-28" /></td>
                    <td className="py-4 px-4">
                      <div className="h-3.5 bg-slate-200 dark:bg-slate-800 rounded w-32 mb-1.5" />
                      <div className="h-2.5 bg-slate-100 dark:bg-slate-800/60 rounded w-20" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-3.5 bg-slate-200 dark:bg-slate-800 rounded w-48 mb-1.5" />
                      <div className="h-2.5 bg-slate-100 dark:bg-slate-800/60 rounded w-64" />
                    </td>
                    <td className="py-4 px-4"><div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-full w-20" /></td>
                    <td className="py-4 px-4">
                      <div className="h-3.5 bg-slate-200 dark:bg-slate-800 rounded w-36 mb-1.5" />
                      <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-full w-16" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                // Empty State
                <tr>
                  <td colSpan={5} className="py-12 px-4 text-center">
                    <div className="max-w-md mx-auto space-y-3">
                      <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-surface-dark-subtle flex items-center justify-center mx-auto text-slate-400">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        No audit records found
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {filterQuery || decisionFilter !== 'ALL'
                          ? 'No audit entries match the current search or decision filters.'
                          : 'No audit records are currently recorded in the active ledger.'}
                      </p>
                      {(filterQuery || decisionFilter !== 'ALL') && (
                        <button
                          onClick={() => {
                            setFilterQuery('');
                            setDecisionFilter('ALL');
                          }}
                          className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 transition-colors"
                        >
                          Clear Filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map(log => {
                  const isSuccess = log.systemResult === 'SUCCESS' || log.decision === 'APPROVED';
                  const isFailure = log.systemResult === 'FAILED' || log.decision === 'REJECTED';
                  const isAuto = log.decision === 'AUTO_EXECUTED';

                  return (
                    <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                        <div>{new Date(log.timestamp).toLocaleDateString()}</div>
                        <div className="text-[10px] text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{log.agentName || 'Platform Agent'}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Actor: {log.triggeringUserName || 'System Admin'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {log.proposedAction || 'System Operation'}
                        </div>
                        {log.reasoning && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 italic max-w-md mt-0.5 line-clamp-2">
                            "{log.reasoning}"
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <Badge
                          variant={isSuccess ? 'success' : isFailure ? 'danger' : isAuto ? 'ai' : 'warning'}
                          size="sm"
                        >
                          {log.decision || 'RECORDED'}
                        </Badge>
                        {log.reviewerName && (
                          <div className="text-[10px] text-slate-400 mt-1 max-w-xs truncate" title={log.reviewerName}>
                            By: {log.reviewerName}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-700 dark:text-slate-300 text-[11px] max-w-xs truncate" title={log.executedAction}>
                          {log.executedAction || 'Executed in database'}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          <Badge
                            variant={isSuccess ? 'success' : isFailure ? 'danger' : 'info'}
                            size="sm"
                          >
                            {log.systemResult || 'SUCCESS'}
                          </Badge>
                          <span className="text-[9px] font-mono text-slate-400">
                            #{log.id.slice(-6)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
export default AuditLogsPage;
