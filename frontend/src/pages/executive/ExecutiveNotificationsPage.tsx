import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { executiveApi, ExecNotification } from '../../services/executiveApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import { Bell, CheckCircle2, AlertTriangle, Info, RefreshCw, CheckCheck, Clock, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const ExecutiveNotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<ExecNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [liveSynced, setLiveSynced] = useState(false);

  const loadNotifs = async () => {
    try {
      setLoading(true);
      const data = await executiveApi.getNotifications();
      setNotifications(data?.notifications || []);
    } catch (err) {
      console.error('Failed to load notifications', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifs();
    const unsubscribe = executiveApi.subscribeToExecutiveEvents((event) => {
      setLiveSynced(true);
      loadNotifs();
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    const headers = ['Title', 'Description', 'Severity', 'Read Status', 'Timestamp'];
    const rows = notifications.map(n => [n.title || 'No Title', n.description || '', n.severity || 'info', n.read ? 'Read' : 'Unread', n.timestamp || '']);
    exportToExcel('Executive_Notifications_Log.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    const headers = ['Title', 'Description', 'Severity', 'Status'];
    const rows = notifications.map(n => [n.title || 'No Title', n.description || '', n.severity || 'info', n.read ? 'Read' : 'Unread']);
    exportToPdf('Executive Notifications & Operational Alerts Log', 'Real-Time Deal & Lead Notification Stream', headers, rows, 'Executive_Notifications.pdf');
  };

  const handleMarkRead = async (id: string) => {
    try {
      await executiveApi.markNotificationRead(id);
      await loadNotifs();
    } catch (err: any) {
      appToast.error(`Failed to mark read: ${err.message}`);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await executiveApi.markAllNotificationsRead();
      await loadNotifs();
    } catch (err: any) {
      console.error(err);
      const unreadIds = notifications.filter(n => !n.read).map(n => n.id);
      for (const id of unreadIds) {
        await executiveApi.markNotificationRead(id);
      }
      await loadNotifs();
    }
  };

  const handleOpenNotification = async (n: ExecNotification) => {
    if (!n.read) {
      await handleMarkRead(n.id);
    }
    if (n.actionUrl) {
      navigate(n.actionUrl);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="space-y-6 text-left pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-8 rounded-3xl bg-gradient-to-br from-slate-900 via-brand-navy to-indigo-900 text-white shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-indigo-500 opacity-10 rounded-full blur-3xl -translate-y-1/3 translate-x-1/3"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <Badge variant="gold" size="sm" className="shadow-lg">Notification Center</Badge>
            <span className="text-sm text-indigo-200 font-medium">&bull; Real-Time Alerts</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              LIVE SYNC
            </span>
          </div>
          <h1 className="text-3xl font-black font-heading text-white tracking-tight drop-shadow-md flex items-center gap-3">
            Operational Alerts
            {unreadCount > 0 && (
              <span className="flex items-center justify-center w-8 h-8 rounded-full bg-rose-500 text-white text-sm font-bold shadow-lg shadow-rose-500/30 animate-bounce">
                {unreadCount}
              </span>
            )}
          </h1>
          <p className="text-sm text-indigo-100 mt-2 max-w-2xl font-light">
            Real-time notifications for incoming qualified leads, stagnant deals, and customer SLA milestones.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <Button
            variant="primary"
            size="sm"
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0}
            icon={<CheckCheck className="w-4 h-4" />}
            className="bg-indigo-500 hover:bg-indigo-400 text-white shadow-lg disabled:opacity-50"
          >
            Mark All Read
          </Button>
          <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
          <Button
            variant="neutral"
            size="sm"
            onClick={loadNotifs}
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            className="bg-slate-800/60 border-slate-700 text-white hover:bg-slate-700/80 backdrop-blur-sm"
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xl p-8 shadow-xl space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
             <div className="p-2.5 bg-indigo-500/10 rounded-xl">
              <Bell className="w-6 h-6 text-indigo-500" />
            </div>
            <h3 className="text-xl font-bold font-heading text-slate-900 dark:text-white">
              Activity Feed
            </h3>
          </div>
          <span className="text-sm font-medium px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-400">
            Total: {notifications.length} Alerts
          </span>
        </div>

        {loading ? (
           <div className="flex flex-col items-center justify-center py-12 space-y-4">
             <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
           </div>
        ) : notifications.length === 0 ? (
           <div className="py-12 text-center text-slate-500">No new notifications.</div>
        ) : (
          <div className="space-y-4">
            {notifications.map((n, idx) => {
              const isUrgent = n.severity === 'urgent';
              const isWarning = n.severity === 'warning';
              const Icon = isUrgent ? AlertTriangle : isWarning ? AlertTriangle : Info;
              
              let containerClasses = n.read 
                ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 opacity-60 hover:opacity-100'
                : isUrgent 
                  ? 'border-rose-500/30 bg-rose-50/50 dark:bg-rose-900/10 shadow-md hover:shadow-lg hover:border-rose-500/50'
                  : isWarning
                    ? 'border-amber-500/30 bg-amber-50/50 dark:bg-amber-900/10 shadow-md hover:shadow-lg hover:border-amber-500/50'
                    : 'border-blue-500/30 bg-blue-50/50 dark:bg-blue-900/10 shadow-md hover:shadow-lg hover:border-blue-500/50';

              let indicatorColor = isUrgent ? 'bg-rose-500' : isWarning ? 'bg-amber-500' : 'bg-blue-500';
              let iconContainer = isUrgent ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400' :
                                 isWarning ? 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400' :
                                 'bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400';

              return (
                <div
                  key={n.id || idx}
                  className={`group relative p-5 rounded-2xl border transition-all duration-300 flex flex-col sm:flex-row sm:items-center justify-between gap-5 overflow-hidden ${containerClasses}`}
                >
                  {!n.read && (
                    <div className={`absolute top-0 left-0 w-1 h-full ${indicatorColor}`} />
                  )}
                  
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${iconContainer}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-3 mb-1.5">
                        <span className="font-bold text-slate-900 dark:text-white text-base">
                          {n.title || 'No Title'}
                        </span>
                        <Badge variant={isUrgent ? 'danger' : isWarning ? 'warning' : 'info'} size="xs" className="uppercase tracking-wider text-[10px]">
                          {n.severity || 'info'}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                        {n.description || 'No description provided.'}
                      </p>
                      <span className="text-xs text-slate-400 mt-2 font-medium flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {n.timestamp || 'Unknown Time'}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 sm:self-center flex items-center gap-2">
                    {n.actionUrl && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleOpenNotification(n)}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center gap-1.5 shadow-sm"
                        icon={<ArrowRight className="w-3.5 h-3.5" />}
                      >
                        View Record
                      </Button>
                    )}
                    {!n.read && (
                      <Button
                        size="sm"
                        variant="neutral"
                        onClick={() => handleMarkRead(n.id)}
                        className="bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-sm border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold"
                        icon={<CheckCircle2 className="w-4 h-4" />}
                      >
                        Mark Read
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
export default ExecutiveNotificationsPage;
