import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { departmentApi } from '../../services/departmentApi';
import {
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  Terminal,
  RefreshCw,
  Search,
  Filter,
  Download,
  X
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';

import { exportToCsv, exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const DeptAuditLogsPage: React.FC = () => {
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const deptName = currentUser?.departmentName || currentUser?.department || 'Enterprise Sales & Revenue';

  const [logs, setLogs] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const loadAudit = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await departmentApi.getAuditLogs(50, deptName, tenantId);
      setLogs(res.data || []);
    } catch (err: any) {
      console.error(err);
      setError('Failed to fetch audit logs.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAudit();
  }, [deptName, tenantId]);

  const filtered = logs.filter((l: any) =>
    l.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.actorName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.resource?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleExportCsv = () => {
    setIsExporting(true);
    try {
      const headers = ['Timestamp', 'Actor Name', 'Action', 'Resource', 'Status', 'IP Address'];
      const rows = filtered.map(l => [
        new Date(l.timestamp).toLocaleString(),
        l.actorName || 'System',
        l.action,
        l.resource || 'N/A',
        l.status || 'SUCCESS',
        l.ipAddress || ''
      ]);
      exportToCsv(`Audit_Logs_${deptName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
    } finally {
      setTimeout(() => setIsExporting(false), 500);
    }
  };

  const handleExportPdf = () => {
    setIsExporting(true);
    try {
      const headers = ['Timestamp', 'Actor Name', 'Action', 'Resource', 'Status'];
      const rows = filtered.map(l => [
        new Date(l.timestamp).toLocaleString(),
        l.actorName || 'System',
        l.action,
        l.resource || 'N/A',
        l.status || 'SUCCESS'
      ]);
      exportToPdf('Department Audit Ledger', `Immutable Activity Logs for ${deptName}`, headers, rows);
    } finally {
      setTimeout(() => setIsExporting(false), 500);
    }
  };

  return (
    <div className="space-y-8 text-left selection:bg-brand-blue selection:text-white pb-10">
      {/* Header Banner */}
      <div className="p-8 rounded-3xl bg-gradient-to-br from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden group">
        <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-3 mb-2">
            <Badge variant="gold" size="sm" className="shadow-lg shadow-amber-500/20">Immutable Ledger Audit Trail</Badge>
            <span className="text-[12px] font-mono text-slate-300 bg-white/10 px-2 py-1 rounded-md backdrop-blur-sm">&bull; Department: {deptName}</span>
          </div>
          <h1 className="text-3xl font-black font-heading tracking-tight flex items-center gap-3">
            <Activity className="w-8 h-8 text-purple-400 drop-shadow-md" />
            Audit &amp; Activity Telemetry
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            Cryptographically audited department actions: work reassignments, deal status changes, ticket escalations, and employee activities.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            size="sm"
            onClick={handleExportCsv}
            disabled={isExporting || logs.length === 0}
            className="shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transition-all hover:-translate-y-0.5 bg-purple-600 border-0 text-white"
            icon={<Download className="w-4 h-4" />}
          >
            Export CSV
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleExportPdf}
            disabled={isExporting || logs.length === 0}
            className="shadow-lg shadow-rose-500/30 hover:shadow-rose-500/50 transition-all hover:-translate-y-0.5 bg-rose-600 border-0 text-white"
            icon={<Download className="w-4 h-4" />}
          >
            Export PDF
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadAudit}
            disabled={isLoading}
            className="text-white hover:bg-white/20 border border-white/30 backdrop-blur-sm transition-all"
            icon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh Stream
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/30 flex items-center gap-2">
          <X className="w-5 h-5" />
          <span className="text-sm font-semibold">{error}</span>
        </div>
      )}

      {/* Search Input */}
      <div className="bg-white/80 dark:bg-[#0B1628]/80 backdrop-blur-xl p-4 rounded-3xl border border-slate-200 dark:border-slate-800/60 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:shadow-xl">
        <div className="relative w-full sm:w-[400px]">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search action, actor, or resource..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 text-sm rounded-2xl bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500/50 text-slate-900 dark:text-white transition-all placeholder:text-slate-400"
          />
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-900 rounded-xl">
           <Terminal className="w-4 h-4 text-slate-400" />
           <span className="text-xs text-slate-600 dark:text-slate-300 font-bold font-mono">
             {filtered.length} Audit Events
           </span>
        </div>
      </div>

      {/* Audit Log Timeline */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800/60 bg-white/80 dark:bg-[#0B1628]/80 backdrop-blur-xl shadow-xl p-6 sm:p-10">
        {filtered.length === 0 && !isLoading ? (
          <div className="text-center py-20 text-slate-500">No audit events found.</div>
        ) : (
          <div className="relative space-y-8 before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 dark:before:via-slate-800 before:to-transparent">
            {filtered.map((log: any, index: number) => (
              <div key={log.id} className={`relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active`}>
                
                {/* Timeline Icon */}
                <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white dark:border-[#0B1628] bg-slate-100 dark:bg-slate-800 shadow-sm shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10 transition-transform group-hover:scale-110">
                  {log.result === 'SUCCESS' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-500" />
                  )}
                </div>

                {/* Content Card */}
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-5 rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-white dark:bg-[#0d1c33] shadow-md hover:shadow-xl transition-all duration-300 group-hover:-translate-y-1 group-hover:border-purple-500/30">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                       <span className="font-mono text-sm text-purple-600 dark:text-purple-400 font-black tracking-tight bg-purple-50 dark:bg-purple-900/20 px-2 py-0.5 rounded">{log.action}</span>
                       <span className="text-slate-400 text-xs font-medium bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">&rarr; {log.resource}</span>
                    </div>
                    <span className="flex items-center gap-1 text-[11px] text-slate-400 font-mono whitespace-nowrap bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded-md border border-slate-100 dark:border-slate-800">
                      <Clock className="w-3 h-3" />
                      {new Date(log.createdAt).toLocaleTimeString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400 mb-3 bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/80">
                    <span className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1">
                      <div className="w-4 h-4 rounded-full bg-gradient-to-br from-brand-blue to-purple-500 flex items-center justify-center text-[8px] text-white font-bold">{log.actorName?.charAt(0) || 'U'}</div>
                      {log.actorName} <span className="text-slate-400 font-normal">({log.actorRole})</span>
                    </span>
                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700"></span>
                    <span className="font-mono text-[10px]">IP: {log.ipAddress || 'Internal'}</span>
                  </div>

                  {log.details && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 italic bg-white dark:bg-slate-950/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800 leading-relaxed">
                      {log.details}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
