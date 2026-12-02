import React, { useState, useEffect, useRef } from 'react';
import { platformAdminApi } from '../../services/platformAdminApi';
import {
  Activity,
  Users,
  Radio,
  Clock,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Globe,
  ShieldAlert,
  UserX,
  UserCheck,
  Lock,
  FileSpreadsheet,
  FileText,
  Pause,
  Play
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { TwoStepVerificationModal } from '../../components/common/TwoStepVerificationModal';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const RealTimeMonitoringPage: React.FC = () => {
  const [telemetry, setTelemetry] = useState<any>(null);
  const [liveStreamEvents, setLiveStreamEvents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null);

  // Two-Step Verification State
  const [userToBlockVerifyTarget, setUserToBlockVerifyTarget] = useState<any | null>(null);
  const [isExecutingBlockAction, setIsExecutingBlockAction] = useState<boolean>(false);
  
  const [isStreamPaused, setIsStreamPaused] = useState<boolean>(false);
  const streamPausedRef = useRef(isStreamPaused);

  useEffect(() => {
    streamPausedRef.current = isStreamPaused;
  }, [isStreamPaused]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const loadTelemetry = async () => {
    try {
      const res = await platformAdminApi.getRealtimeTelemetry();
      setTelemetry(res || {});
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load telemetry.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTelemetry();

    // Subscribe to SSE with live status tracking
    const unsubscribe = platformAdminApi.subscribeRealTimeEvents(
      (event) => {
        setIsConnected(true);
        if (!streamPausedRef.current) {
          setLiveStreamEvents(prev => [
            { id: event.id || Date.now(), ...event, receivedAt: new Date().toLocaleTimeString() },
            ...prev.slice(0, 49) // Keep last 50 events
          ]);
        }
      },
      (status) => {
        setIsConnected(status === 'CONNECTED');
      }
    );

    const interval = setInterval(loadTelemetry, 10000);
    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const handleBlockUser = async (user: any) => {
    setActionInProgressId(user.id);
    try {
      if (user.status === 'BLOCKED' || user.status === 'SUSPENDED') {
        await platformAdminApi.unblockUser(user.id);
        showToast(`Access restored for user ${user.name} (${user.org}). Real-time socket re-enabled.`);
        setTelemetry((prev: any) => {
          if (!prev || !prev.liveUsers) return prev;
          return {
            ...prev,
            liveUsers: prev.liveUsers.map((u: any) => u.id === user.id ? { ...u, status: 'ACTIVE' } : u)
          };
        });
      } else {
        await platformAdminApi.blockUser(user.id, `360° Security Enforcement triggered by Platform Admin for IP ${user.ip}`);
        showToast(`🚨 360° Protection Active: ${user.name} (${user.org}) BLOCKED!`);
        setTelemetry((prev: any) => {
          if (!prev || !prev.liveUsers) return prev;
          return {
            ...prev,
            liveUsers: prev.liveUsers.map((u: any) => u.id === user.id ? { ...u, status: 'BLOCKED' } : u)
          };
        });

        if (!streamPausedRef.current) {
          setLiveStreamEvents(prev => [
            {
              id: Date.now(),
              type: 'USER_BLOCKED_SECURITY_ENFORCEMENT',
              data: { userId: user.id, name: user.name, ip: user.ip, org: user.org, enforcement: '360° Protection Active' },
              receivedAt: new Date().toLocaleTimeString()
            },
            ...prev
          ]);
        }
      }
    } catch (err: any) {
      showToast(`Error performing protection action: ${err.message}`);
    } finally {
      setActionInProgressId(null);
    }
  };

  const handleConfirmBlockUser = async () => {
    if (!userToBlockVerifyTarget) return;
    setIsExecutingBlockAction(true);
    try {
      await handleBlockUser(userToBlockVerifyTarget);
      setUserToBlockVerifyTarget(null);
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    } finally {
      setIsExecutingBlockAction(false);
    }
  };

  const handleExportRealtimeExcel = () => {
    const liveUsers = telemetry?.liveUsers || [];
    const headers = ['User ID', 'Name', 'Role', 'Organization', 'IP Address', 'Location', 'API Calls Count', 'Active Since', 'Status'];
    const rows = liveUsers.map((u: any) => [
      u.id, u.name, u.role, u.org, u.ip, u.location || 'Unknown Location',
      u.apiCallsCount || 0, u.activeSince, u.status || 'ACTIVE'
    ]);
    exportToExcel('Realtime_Connected_Users_Monitor', headers, rows);
  };

  const handleExportRealtimePdf = () => {
    const liveUsers = telemetry?.liveUsers || [];
    const headers = ['Name', 'Role', 'Organization', 'IP Address & Location', 'API Calls', 'Active Since', 'Status'];
    const rows = liveUsers.map((u: any) => [
      u.name, u.role, u.org, `${u.ip} (${u.location || 'N/A'})`,
      `${(u.apiCallsCount || 0).toLocaleString()} calls`, u.activeSince, u.status || 'ACTIVE'
    ]);
    exportToPdf(
      'Real-Time Connected Sessions & API Call Telemetry Report',
      'Live tenant user sessions, IP address tracking, geographic origin, real-time API call frequency, and 360° protection statuses',
      headers, rows, 'Realtime_Connected_Users_Monitor'
    );
  };

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0B1F3A] via-[#0E284F] to-[#07111F] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden transition-all duration-300">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay"></div>
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="gold" size="sm">Real-Time Pulse</Badge>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${isStreamPaused ? 'bg-amber-500/20 text-amber-300 border-amber-400/30' : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isStreamPaused ? 'bg-amber-400' : 'bg-emerald-400 animate-ping'}`} />
              {isStreamPaused ? 'Stream Paused' : 'SSE Stream Active'}
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading tracking-tight flex items-center gap-2">
            <Activity className="w-6 h-6 text-emerald-400" />
            Real-Time Monitoring &amp; Event Stream
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Live tenant sessions, instantaneous SSE telemetry feed, and HTTP throughput metrics.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsStreamPaused(!isStreamPaused)}
            className={`text-white border ${isStreamPaused ? 'hover:bg-amber-500/20 border-amber-500/50' : 'hover:bg-white/10 border-white/20'}`}
            icon={isStreamPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          >
            {isStreamPaused ? 'Resume Stream' : 'Pause Stream'}
          </Button>
          <ExportButtons
            onExportExcel={handleExportRealtimeExcel}
            onExportPdf={handleExportRealtimePdf}
            disabled={!telemetry?.liveUsers || telemetry.liveUsers.length === 0}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={loadTelemetry}
            disabled={isLoading}
            className="text-white hover:bg-white/10 border border-white/20"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Poll Sync
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-xs text-rose-700 animate-in fade-in">
          {errorMsg}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2 hover:shadow-md transition-shadow group">
          <span className="text-[11px] font-bold text-slate-400 uppercase group-hover:text-brand-blue transition-colors">Active Sessions</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-blue" />
            <span>{telemetry?.activeSessionsCount ?? 0}</span>
          </div>
          <p className="text-[11px] text-emerald-500 font-semibold flex items-center gap-1">
            <Zap className="w-3 h-3" /> Active across all organizations
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2 hover:shadow-md transition-shadow group">
          <span className="text-[11px] font-bold text-slate-400 uppercase group-hover:text-purple-500 transition-colors">SSE Listeners</span>
          <div className="text-2xl font-black text-purple-600 dark:text-purple-400 font-mono">
            {telemetry?.sseSubscribersCount ?? 0}
          </div>
          <p className="text-[11px] text-slate-400">Zero drop persistent sockets</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2 hover:shadow-md transition-shadow group">
          <span className="text-[11px] font-bold text-slate-400 uppercase group-hover:text-cyan-500 transition-colors">Throughput</span>
          <div className="text-2xl font-black text-cyan-500 font-mono flex items-baseline gap-1">
            {telemetry?.telemetry?.throughputRps ?? 0} <span className="text-xs font-normal text-slate-400">rps</span>
          </div>
          <p className="text-[11px] text-slate-400">Peak capacity: 1,200 rps</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] shadow-xs space-y-2 hover:shadow-md transition-shadow group">
          <span className="text-[11px] font-bold text-slate-400 uppercase group-hover:text-emerald-500 transition-colors">Unhandled Faults</span>
          <div className="text-2xl font-black text-emerald-500 font-mono">
            {telemetry?.telemetry?.unhandledExceptions ?? 0}
          </div>
          <p className="text-[11px] text-emerald-500 font-semibold">100% Graceful Error Handling</p>
        </div>
      </div>

      {/* Live Sessions & Real-time Event Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Active Connected Users */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-brand-blue" />
              <span>Live Connected Users &amp; 360° Protection</span>
            </h3>
            <ExportButtons
              onExportExcel={handleExportRealtimeExcel}
              onExportPdf={handleExportRealtimePdf}
              disabled={!telemetry?.liveUsers || telemetry.liveUsers.length === 0}
              compact
            />
          </div>

          <div className="space-y-3">
            {telemetry?.liveUsers?.length > 0 ? telemetry.liveUsers.map((u: any) => {
              const isBlocked = u.status === 'BLOCKED' || u.status === 'SUSPENDED';
              return (
                <div
                  key={u.id}
                  className={`p-3.5 rounded-xl border transition-all duration-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs hover:shadow-md ${
                    isBlocked
                      ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50'
                      : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 hover:border-brand-blue/40'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 dark:text-white text-sm">{u.name || 'Unknown'}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        u.role === 'Platform Admin' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' :
                        u.role === 'Organization Admin' ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400' :
                        'bg-blue-500/10 text-brand-blue dark:text-cyan-400'
                      }`}>
                        {u.role || 'User'}
                      </span>
                      {isBlocked ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-rose-600 text-white animate-pulse">
                          BLOCKED / REVOKED
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          ACTIVE
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{u.org || 'Unknown Org'}</span>
                      <span className="text-slate-400 mx-1.5">&bull;</span>
                      <span>IP: <strong className="text-slate-900 dark:text-white">{u.ip || '0.0.0.0'}</strong></span>
                    </div>

                    <div className="flex items-center gap-3 text-[10px] text-slate-500 font-sans pt-0.5">
                      <div className="flex items-center gap-1">
                        <Globe className="w-3 h-3 text-cyan-500 shrink-0" />
                        <span>Location: <strong>{u.location || 'Unknown'}</strong></span>
                      </div>
                      <div className="flex items-center gap-1 font-mono text-brand-blue dark:text-cyan-400 font-bold">
                        <Activity className="w-3 h-3 shrink-0" />
                        <span>{u.apiCallsCount ? u.apiCallsCount.toLocaleString() : 0} API Calls</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200/60 dark:border-slate-800">
                    <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1"><Clock className="w-3 h-3" />{u.activeSince || 'N/A'}</span>

                    {u.role !== 'Platform Admin' && (
                      <button
                        onClick={() => setUserToBlockVerifyTarget(u)}
                        disabled={actionInProgressId === u.id}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1.5 transition-all shadow-xs ${
                          isBlocked
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20'
                            : 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-500/20'
                        } ${actionInProgressId === u.id ? 'opacity-50 cursor-not-allowed' : ''}`}
                        title={isBlocked ? 'Restore user access' : 'Immediately sever SSE socket and block user API access'}
                      >
                        {isBlocked ? (
                          <>
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Unblock User</span>
                          </>
                        ) : (
                          <>
                            <UserX className="w-3.5 h-3.5" />
                            <span>Block User</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            }) : (
              <div className="text-center py-12 text-slate-400 text-xs">No active users currently.</div>
            )}
          </div>
        </div>

        {/* Real-time Push Stream */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1628] p-6 shadow-xs space-y-4 flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Radio className={`w-4 h-4 ${isStreamPaused ? 'text-amber-500' : 'text-emerald-500 animate-pulse'}`} />
              <span>Live SSE Event Dispatch Stream</span>
            </h3>
            {isStreamPaused && (
              <span className="text-xs font-semibold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full">Paused</span>
            )}
          </div>

          <div className="flex-1 space-y-2 max-h-[440px] overflow-y-auto font-mono text-xs pr-2 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
            {liveStreamEvents.length > 0 ? (
              liveStreamEvents.map((evt, idx) => (
                <div key={evt.id} className={`p-3 rounded-xl border flex items-start justify-between gap-3 text-[11px] transition-all duration-500 ${
                  idx === 0 && !isStreamPaused ? 'bg-brand-blue/5 border-brand-blue/20 dark:bg-brand-blue/10' : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200/80 dark:border-slate-800'
                }`}>
                  <div>
                    <span className={`font-bold flex items-center gap-1 ${
                      evt.type?.includes('BLOCKED') ? 'text-rose-500' : 'text-brand-blue dark:text-cyan-400'
                    }`}>
                      {evt.type?.includes('BLOCKED') ? <AlertTriangle className="w-3 h-3" /> : <Zap className="w-3 h-3" />}
                      {evt.type || 'UNKNOWN_EVENT'}
                    </span>
                    <div className="text-slate-500 text-[10px] mt-1 break-all bg-white dark:bg-slate-950/50 p-1.5 rounded-md border border-slate-100 dark:border-slate-800/50">
                      {JSON.stringify(evt.data || {})}
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0 flex flex-col items-end gap-1">
                    {evt.receivedAt}
                    {idx === 0 && !isStreamPaused && (
                      <span className="px-1.5 py-0.5 bg-brand-blue/10 text-brand-blue dark:text-cyan-400 rounded text-[9px] font-bold">NEW</span>
                    )}
                  </span>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs py-12">
                <Radio className={`w-8 h-8 mb-3 opacity-20 ${isStreamPaused ? '' : 'animate-ping'}`} />
                {isStreamPaused ? 'Stream is paused.' : 'Listening for real-time SSE events on /api/v1/platform-admin/events...'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Two-Step Verification Modal: Enforce 360° Session Severing & User Blocking */}
      {userToBlockVerifyTarget && (
        <TwoStepVerificationModal
          isOpen={!!userToBlockVerifyTarget}
          title={
            (userToBlockVerifyTarget.status === 'BLOCKED' || userToBlockVerifyTarget.status === 'SUSPENDED')
              ? 'Restore Connected User Access'
              : 'Enforce 360° Security: Sever Session & Block User'
          }
          subtitle={
            (userToBlockVerifyTarget.status === 'BLOCKED' || userToBlockVerifyTarget.status === 'SUSPENDED')
              ? 'Two-Step Verification Protocol - Security Clearance & Socket Re-enablement'
              : 'Two-Step Verification Protocol - Immediate SSE Disconnect & Account Lock'
          }
          targetName={userToBlockVerifyTarget.name}
          targetType="Connected User Session"
          actionType="delete"
          variant={
            (userToBlockVerifyTarget.status === 'BLOCKED' || userToBlockVerifyTarget.status === 'SUSPENDED')
              ? 'primary'
              : 'danger'
          }
          confirmButtonText={
            (userToBlockVerifyTarget.status === 'BLOCKED' || userToBlockVerifyTarget.status === 'SUSPENDED')
              ? 'Restore User Access'
              : 'Sever Session & Block User'
          }
          requireTextConfirmation={
            !(userToBlockVerifyTarget.status === 'BLOCKED' || userToBlockVerifyTarget.status === 'SUSPENDED')
          }
          confirmationKeyword="BLOCK"
          isLoading={isExecutingBlockAction}
          impactDescription={
            (userToBlockVerifyTarget.status === 'BLOCKED' || userToBlockVerifyTarget.status === 'SUSPENDED')
              ? `Re-enables network access for ${userToBlockVerifyTarget.name} (${userToBlockVerifyTarget.org}), allowing new authentication requests and persistent telemetry streaming.`
              : `Immediately terminates the live SSE session for ${userToBlockVerifyTarget.name} from IP ${userToBlockVerifyTarget.ip}. All active API tokens will be revoked across the platform.`
          }
          details={[
            { label: 'User Name', value: userToBlockVerifyTarget.name },
            { label: 'Assigned Role', value: userToBlockVerifyTarget.role },
            { label: 'Tenant Organization', value: userToBlockVerifyTarget.org },
            { label: 'IP Address & Location', value: `${userToBlockVerifyTarget.ip} (${userToBlockVerifyTarget.location || 'Unknown'})`, highlight: true },
            { label: 'Active Session Duration', value: userToBlockVerifyTarget.activeSince || 'Live' },
            { label: 'Cumulative API Calls', value: `${(userToBlockVerifyTarget.apiCallsCount || 0).toLocaleString()} calls` },
          ]}
          consequences={
            (userToBlockVerifyTarget.status === 'BLOCKED' || userToBlockVerifyTarget.status === 'SUSPENDED') ? [
              'Allows user to establish new live socket connections and submit API transactions.',
              'Account status updated to ACTIVE in PostgreSQL storage.',
              'Dispatches real-time USER_UNBLOCKED_RESTORED SSE telemetry notification.',
            ] : [
              'Live socket connection will be terminated immediately with zero reconnect grace period.',
              'Inbound API requests with this bearer token will return HTTP 403 Forbidden.',
              'Dispatches high-severity USER_BLOCKED_SECURITY_ENFORCEMENT telemetry alert across all connected administrators.',
            ]
          }
          onConfirm={handleConfirmBlockUser}
          onCancel={() => setUserToBlockVerifyTarget(null)}
        />
      )}
    </div>
  );
};
