import React, { useState, useEffect } from 'react';
import { teamApi, TeamAuditLog } from '../../services/teamApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { useAuth } from '../../context/AuthContext';
import {
  Activity,
  Download,
  ShieldCheck,
  Search,
  Clock,
  Filter,
  FileDown
} from 'lucide-react';

export const TeamActivityAuditPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [logs, setLogs] = useState<TeamAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [liveSynced, setLiveSynced] = useState(false);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await teamApi.getActivityAudit();
      setLogs(res || []);
    } catch (err) {
      console.error('Error fetching audit logs:', err);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    const unsubscribe = teamApi.subscribeToTeamEvents((event) => {
      setLiveSynced(true);
      if (['audit:logged'].includes(event)) {
        fetchLogs();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    if (!logs?.length) return;
    const headers = ['Timestamp', 'Actor Name', 'Role', 'Action', 'Target Entity', 'Details', 'IP Address'];
    const rows = logs.map(l => [new Date(l.timestamp).toLocaleString(), l.actorName, l.actorRole, l.action, l.targetEntity, l.details, l.ipAddress]);
    exportToExcel('Squad_Audit_Logs.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    if (!logs?.length) return;
    const headers = ['Timestamp', 'Actor', 'Action Event', 'Target Entity', 'IP Address'];
    const rows = logs.map(l => [new Date(l.timestamp).toLocaleTimeString(), `${l.actorName} (${l.actorRole})`, l.action, l.targetEntity, l.ipAddress]);
    exportToPdf('Squad Activity & Audit Trail', 'Tamper-Evident Operations & Compliance Log', headers, rows, 'Squad_Audit.pdf');
  };

  const handleExportCSV = () => {
    if (!logs?.length) return;
    const csvContent = "data:text/csv;charset=utf-8,"
      + "Timestamp,Actor,Action,TargetEntity,Details,IPAddress\n"
      + logs.map(l => `"${l.timestamp}","${l.actorName}","${l.action}","${l.targetEntity}","${l.details}","${l.ipAddress}"`).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `alpha_velocity_audit_log.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredLogs = logs.filter(l =>
    l.actorName.toLowerCase().includes(search.toLowerCase()) ||
    l.action.toLowerCase().includes(search.toLowerCase()) ||
    l.targetEntity.toLowerCase().includes(search.toLowerCase()) ||
    l.details.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 text-left animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="relative p-6 rounded-3xl bg-gradient-to-br from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark/80 border border-slate-200 dark:border-border-dark shadow-sm overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <ShieldCheck className="w-48 h-48 text-emerald-500" />
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="gold" size="sm">Audit & Compliance</Badge>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{currentUser?.teamName || 'Primary Squad'}</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.2)]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                LIVE SYNC
              </span>
            </div>
            <h1 className="text-3xl font-bold font-heading text-slate-900 dark:text-white flex items-center gap-3 mt-2">
              <div className="p-2 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-xl shadow-lg">
                <ShieldCheck className="w-6 h-6 text-white" />
              </div>
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-300">Squad Activity & Audit Trail</span>
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-xl">
              Tamper-evident operational log of all rep and lead assignments, approvals, and deal escalations.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
            <Button
              variant="primary"
              size="sm"
              onClick={handleExportCSV}
              icon={<FileDown className="w-4 h-4" />}
              className="bg-gradient-to-r from-emerald-500 to-emerald-700 hover:from-emerald-600 hover:to-emerald-800 shadow-lg hover:shadow-emerald-500/25 transition-all"
            >
              Export Full Audit
            </Button>
          </div>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200 dark:border-border-dark flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search action, actor, or deal entity..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-elevated text-slate-800 dark:text-slate-200 w-full focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-slate-500 dark:text-slate-400 text-sm font-medium">
            Showing {filteredLogs.length} events
          </span>
        </div>
      </div>

      {/* Audit Log Table / Timeline */}
      {loading ? (
        <div className="flex justify-center p-12">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin shadow-lg" />
        </div>
      ) : !logs || logs.length === 0 ? (
        <div className="p-16 text-center rounded-3xl border-2 border-dashed border-slate-300 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-elevated/50 flex flex-col items-center justify-center gap-3 animate-in fade-in zoom-in duration-500">
          <div className="p-4 bg-emerald-500/10 rounded-full">
            <Activity className="w-12 h-12 text-emerald-500" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">No audit logs found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">It's quiet... too quiet. Activity will appear here once squad members take action.</p>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-2">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-surface-dark-elevated text-slate-500 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 dark:border-border-dark">
                <tr>
                  <th className="px-6 py-4">Timeline</th>
                  <th className="px-6 py-4">Actor</th>
                  <th className="px-6 py-4">Action Event</th>
                  <th className="px-6 py-4">Target Entity</th>
                  <th className="px-6 py-4">Operational Details</th>
                  <th className="px-6 py-4 text-right">Origin IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-border-dark/60">
                {filteredLogs.map((log, idx) => (
                  <tr key={log.id} className="group hover:bg-slate-50/80 dark:hover:bg-surface-dark-elevated/60 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                        <Clock className="w-3.5 h-3.5 text-emerald-500/70" />
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">{new Date(log.timestamp).toLocaleTimeString()}</span>
                          <span className="text-[10px]">{new Date(log.timestamp).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-[10px]">
                          {log.actorName.charAt(0)}
                        </div>
                        {log.actorName}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 ml-8">{log.actorRole}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wide uppercase bg-slate-100 dark:bg-surface-dark-elevated text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 group-hover:border-emerald-500/30 transition-colors">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-800 dark:text-slate-200">
                      {log.targetEntity}
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400 text-xs">
                      {log.details}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="font-mono text-[11px] text-slate-400 bg-slate-50 dark:bg-surface-dark-elevated px-2 py-1 rounded border border-slate-100 dark:border-slate-700">
                        {log.ipAddress}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
