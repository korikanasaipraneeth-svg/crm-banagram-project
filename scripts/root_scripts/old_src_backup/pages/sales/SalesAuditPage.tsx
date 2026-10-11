import React, { useState, useEffect } from 'react';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  ShieldAlert,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Lock
} from 'lucide-react';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const SalesAuditPage: React.FC = () => {
  const [audits, setAudits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAudit = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getAudit();
      setAudits(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAudit();
  }, []);

  const exportExcel = () => {
    const headers = ['Timestamp', 'Actor', 'Action', 'Resource', 'Resource ID', 'Before State', 'After State', 'IP Address', 'Result'];
    const rows = audits.map((a) => [
      a.timestamp,
      a.actor,
      a.action,
      a.resource,
      a.resourceId,
      a.beforeState,
      a.afterState,
      a.ipAddress,
      a.result
    ]);
    exportToExcel('Sales_Audit_Compliance_Trail.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Timestamp', 'Actor', 'Action', 'Resource', 'IP Address', 'Result'];
    const rows = audits.map((a) => [
      new Date(a.timestamp).toLocaleString(),
      a.actor,
      a.action,
      a.resource,
      a.ipAddress,
      a.result
    ]);
    exportToPdf('Sales Audit History & Compliance Logs Report', 'Immutable compliance audit trail and decision logs', headers, rows, 'Sales_Audit_Trail_Report.pdf');
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-left relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="purple" size="sm">Compliance Trail</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Sales Audit History & Compliance Logs
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Immutable system audit logs tracking quota changes, lead reassignments, exception approvals, and contract decisions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadAudit} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh Audit Trail
          </Button>
        </div>
      </div>

      {/* Audit Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden text-xs">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading audit records...</div>
        ) : audits.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">No audit events recorded.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-subtle text-[11px] font-bold uppercase text-slate-400">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Resource</th>
                  <th className="py-3 px-4">Before State</th>
                  <th className="py-3 px-4">After State</th>
                  <th className="py-3 px-4">IP Address</th>
                  <th className="py-3 px-4">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60 font-mono text-[11px]">
                {audits.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-surface-dark-subtle transition-colors">
                    <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(a.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-bold font-sans text-slate-900 dark:text-white">
                      {a.actor}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-brand-blue dark:text-cyan-400">{a.action}</td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{a.resource} ({a.resourceId})</td>
                    <td className="py-3.5 px-4 text-slate-400 max-w-[150px] truncate">{a.beforeState}</td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-200 max-w-[200px] truncate">{a.afterState}</td>
                    <td className="py-3.5 px-4 text-slate-400">{a.ipAddress}</td>
                    <td className="py-3.5 px-4 font-sans">
                      <Badge variant={a.result === 'SUCCESS' ? 'emerald' : 'rose'} size="sm">
                        {a.result}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
