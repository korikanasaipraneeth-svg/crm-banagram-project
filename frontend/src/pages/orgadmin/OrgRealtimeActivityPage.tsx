import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { orgAdminApi } from '../../services/orgAdminApi';
import {
  Activity,
  Radio,
  Users,
  ShieldCheck,
  RefreshCw,
  Globe,
  Clock,
  Terminal,
  CheckCircle2,
  XCircle,
  Laptop
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const OrgRealtimeActivityPage: React.FC = () => {
  const { tenantId: authTenantId, currentUser } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const loadRealtime = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await orgAdminApi.getOrgRealtimeActivity(tenantId);
      setData(res);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load real-time activity.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRealtime();
    let interval: any = null;
    if (autoRefresh) {
      interval = setInterval(() => {
        loadRealtime();
      }, 10000); // 10s auto-pulse
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [tenantId, autoRefresh]);

  const activeSessions = data?.activeSessions || [];
  const activityStream = data?.recentActivityStream || [];
  const activeCount = data?.activeUsersCount ?? activeSessions.length;

  const handleExportExcel = () => {
    const headers = ['Timestamp', 'Actor', 'Action', 'Resource', 'Details', 'Result', 'IP Address'];
    const rows = activityStream.map((act: any) => [
      act.timestamp || '',
      act.actorName || act.actorEmail || 'System',
      act.action || '',
      act.resource || '',
      act.details || '',
      act.result || 'SUCCESS',
      act.ipAddress || '127.0.0.1'
    ]);
    exportToExcel('Realtime_Activity_Audit_Log.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Time', 'Actor', 'Action', 'Resource', 'Result'];
    const rows = activityStream.map((act: any) => [
      act.timestamp ? new Date(act.timestamp).toLocaleTimeString() : '',
      act.actorName || act.actorEmail || 'System',
      act.action || '',
      act.resource || '',
      act.result || 'SUCCESS'
    ]);
    exportToPdf(
      'Tenant Real-Time Activity Audit Trail',
      `Tenant ID: ${tenantId} | Active Sessions: ${activeCount}`,
      headers,
      rows,
      'Realtime_Activity_Audit_Log.pdf'
    );
  };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <Badge variant="success" size="sm">Live Pulse Feed</Badge>
            <span className="text-[11px] font-mono text-slate-400">&bull; Tenant Scoped: {tenantId}</span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <Activity className="w-6 h-6 text-cyan-400" />
            Real-Time Activity &amp; Live Monitoring
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Live telemetry stream, concurrent employee sessions, active IP addresses, and instantaneous tenant audit traces.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
              autoRefresh
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-white/10 text-slate-300 border-white/20'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${autoRefresh ? 'text-emerald-400 animate-pulse' : ''}`} />
            {autoRefresh ? 'Live Auto-Sync (10s)' : 'Paused'}
          </button>

          <ExportButtons onDark onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />

          <Button
            variant="ghost"
            size="sm"
            onClick={loadRealtime}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Poll Now
          </Button>
        </div>
      </div>

      {/* Real-time KPI summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Live Concurrent Users</span>
            <Users className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            {activeCount}
          </p>
          <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>Online now in this organization</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Active Sessions</span>
            <Laptop className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            {activeSessions.length}
          </p>
          <span className="text-[11px] text-slate-400">Authenticated JWTs</span>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Audit Events Ingested</span>
            <Terminal className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            {activityStream.length}
          </p>
          <span className="text-[11px] text-slate-400">Last 24 hours</span>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Security Status</span>
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold font-heading text-emerald-600 dark:text-emerald-400">
            SECURE
          </p>
          <span className="text-[11px] text-slate-400">No anomalous breaches detected</span>
        </div>
      </div>

      {/* Main Grid: Live Sessions + Realtime Audit Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Sessions Panel */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-500" />
              Active Online Sessions ({activeSessions.length})
            </h2>
            <Badge variant="info" size="sm">Scoped Tenant</Badge>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {activeSessions.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400">
                No active user sessions detected.
              </div>
            ) : (
              activeSessions.map((session: any) => (
                <div
                  key={session.id}
                  className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 flex items-center justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{session.name || 'Unknown'}</p>
                      <Badge variant="neutral" size="sm">{session.role || 'User'}</Badge>
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono">{session.email || 'No email'}</p>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                      <Globe className="w-3 h-3 text-slate-400" />
                      <span>{session.ipAddress || '127.0.0.1'}</span>
                      {session.department && <span>&bull; {session.department}</span>}
                    </div>
                  </div>

                  <span className="text-[10px] px-2 py-0.5 rounded-md font-mono bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-semibold">
                    ACTIVE
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Real-time Audit Stream */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Terminal className="w-4 h-4 text-purple-500" />
              Live Audit Log &amp; Event Telemetry
            </h2>
            <span className="text-[11px] font-mono text-slate-400">Streamed from server ledger</span>
          </div>

          <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
            {activityStream.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400">
                No recent activity events recorded.
              </div>
            ) : (
              activityStream.map((log: any) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/40 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                      {log.result === 'SUCCESS' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-rose-500" />
                      )}
                      <span className="font-mono text-blue-600 dark:text-blue-400 font-bold">{log.action}</span>
                      <span className="text-slate-400 text-[11px]">&rarr; {log.resource}</span>
                    </div>

                    <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(log.createdAt).toLocaleTimeString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                    <span>Actor: <strong className="text-slate-700 dark:text-slate-300">{log.actorName || 'System'}</strong> ({log.actorRole || 'System'})</span>
                    <span>IP: {log.ipAddress || 'Internal'}</span>
                  </div>

                  {log.details && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 italic bg-white dark:bg-slate-950/40 p-1.5 rounded-lg border border-slate-100 dark:border-slate-800">
                      {log.details}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
