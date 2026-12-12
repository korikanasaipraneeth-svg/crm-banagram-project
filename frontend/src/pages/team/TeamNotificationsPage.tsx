import React, { useState, useEffect } from 'react';
import { teamApi, TeamNotification } from '../../services/teamApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';
import {
  Bell,
  CheckCircle2,
  Trash2,
  AlertCircle,
  Info,
  Clock,
  ArrowRight,
  CheckCheck
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';

export const TeamNotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [notifications, setNotifications] = useState<TeamNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [liveSynced, setLiveSynced] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchNotifs = async () => {
    try {
      setLoading(true);
      const res = await teamApi.getNotifications();
      setNotifications(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      console.error('Error fetching notifications:', err);
      // Fallback state on error
      setNotifications([]);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifs();
    const unsubscribe = teamApi.subscribeToTeamEvents(() => {
      setLiveSynced(true);
      fetchNotifs();
    });
    return () => unsubscribe();
  }, []);

  const handleExportExcel = () => {
    if (!notifications?.length) return;
    const headers = ['Type', 'Title', 'Message', 'Status', 'Timestamp'];
    const rows = notifications.map(n => [n.type, n.title, n.message, n.read ? 'Read' : 'Unread', new Date(n.createdAt).toLocaleString()]);
    exportToExcel('Squad_Notifications_Log.xlsx', headers, rows);
  };

  const handleExportPdf = () => {
    if (!notifications?.length) return;
    const headers = ['Type', 'Notification Title', 'Message Summary', 'Status'];
    const rows = notifications.map(n => [n.type, n.title, n.message, n.read ? 'Read' : 'Unread']);
    exportToPdf('Squad Notifications & System Alerts Log', 'Operational Team Alerts Audit', headers, rows, 'Squad_Notifications.pdf');
  };

  const handleMarkRead = async (id: string) => {
    try {
      // Optimistic update
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
      await teamApi.markNotificationRead(id);
      showToast('Notification marked as read.');
    } catch(e) {
      console.error('Failed to mark notification as read:', e);
      fetchNotifs();
    }
  };

  const handleOpenNotification = async (n: TeamNotification) => {
    if (!n.read) {
      await handleMarkRead(n.id);
    }
    if (n.actionUrl) {
      navigate(n.actionUrl);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      setActionLoading(true);
      // Optimistic update: mark all read and zero unread count immediately
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
      await teamApi.markAllNotificationsRead();
      showToast('All squad notifications marked as read.');
    } catch(e) {
      console.error('Failed to mark all notifications as read:', e);
      showToast('Error syncing read status. Refreshing...');
      fetchNotifs();
    } finally {
      setActionLoading(false);
    }
  };

  const { confirm, ConfirmDialogComponent } = useConfirmDialog();

  const handleClearAll = async () => {
    const confirmed = await confirm({
      title: 'Clear All Squad Notifications?',
      description: 'Are you sure you want to dismiss and purge all active notifications for this squad?',
      consequence: 'This action is irreversible. Historical alerts will no longer be visible in the squad alert log.',
      variant: 'danger',
      confirmLabel: 'Clear All Alerts',
      cancelLabel: 'Keep Notifications',
    });
    if (!confirmed) return;

    try {
      setActionLoading(true);
      setNotifications([]);
      setUnreadCount(0);
      await teamApi.clearAllNotifications();
      showToast('All notifications cleared.');
    } catch(e) {
      console.error('Failed to clear notifications:', e);
      fetchNotifs();
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header with gradient and glassmorphism */}
      <div className="relative p-6 rounded-3xl bg-gradient-to-br from-white to-slate-50 dark:from-surface-dark dark:to-surface-dark/80 border border-slate-200 dark:border-border-dark shadow-sm overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Bell className="w-48 h-48 text-brand-blue" />
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="gold" size="sm">Alert Center</Badge>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{currentUser?.teamName || 'Primary Squad'}</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.2)]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                LIVE SYNC
              </span>
            </div>
            <h1 className="text-3xl font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2 mt-2">
              <div className="p-2 bg-gradient-to-br from-amber-400 to-amber-600 rounded-xl shadow-lg">
                <Bell className="w-6 h-6 text-white" />
              </div>
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-300">Squad Notifications</span>
              {unreadCount > 0 && (
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500 text-white shadow-md animate-bounce">
                  {unreadCount} New
                </span>
              )}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-lg">
              Operational alerts, task milestone notifications, and manager escalation updates.
            </p>
          </div>

          <div className="relative z-10 flex items-center gap-2 flex-wrap">
            <ExportButtons onExportExcel={handleExportExcel} onExportPdf={handleExportPdf} />
            {unreadCount > 0 && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleMarkAllRead}
                disabled={actionLoading}
                icon={<CheckCheck className="w-4 h-4" />}
                className="bg-gradient-to-r from-brand-blue to-blue-600 hover:from-blue-600 hover:to-brand-blue shadow-lg hover:shadow-blue-500/25 transition-all"
              >
                {actionLoading ? 'Updating...' : 'Mark All Read'}
              </Button>
            )}
            {notifications?.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearAll}
                disabled={actionLoading}
                icon={<Trash2 className="w-4 h-4" />}
                className="hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-500/30 transition-all"
              >
                Clear All
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center p-12">
          <div className="w-10 h-10 border-4 border-brand-blue border-t-transparent rounded-full animate-spin shadow-lg" />
        </div>
      ) : !notifications || notifications.length === 0 ? (
        <div className="p-16 text-center rounded-3xl border-2 border-dashed border-slate-300 dark:border-border-dark bg-slate-50/50 dark:bg-surface-dark-elevated/50 flex flex-col items-center justify-center gap-3 animate-in fade-in zoom-in duration-500">
          <div className="p-4 bg-emerald-500/10 rounded-full">
            <CheckCircle2 className="w-12 h-12 text-emerald-500" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">No new notifications</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">You are all caught up on squad operational notifications. Take a break!</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((n, idx) => (
            <div
              key={n.id}
              className={`group relative p-6 rounded-2xl border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-300 hover:shadow-md animate-in fade-in slide-in-from-bottom-2 ${
                !n.read 
                  ? 'border-brand-blue/40 bg-gradient-to-r from-brand-blue/5 to-transparent dark:from-brand-blue/10 dark:to-surface-dark' 
                  : 'border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark hover:border-slate-300 dark:hover:border-slate-600'
              }`}
              style={{ animationDelay: `${idx * 50}ms` }}
            >
              {!n.read && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-12 bg-brand-blue rounded-r-full" />
              )}
              
              <div className="space-y-2 pl-2">
                <div className="flex items-center gap-3">
                  <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wider uppercase flex items-center gap-1 ${
                    n.type === 'warning' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20' :
                    n.type === 'success' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' :
                    'bg-brand-blue/10 text-brand-blue border border-brand-blue/20'
                  }`}>
                    {n.type === 'warning' ? <AlertCircle className="w-3 h-3" /> : n.type === 'success' ? <CheckCircle2 className="w-3 h-3" /> : <Info className="w-3 h-3" />}
                    {n.type}
                  </span>
                  <h4 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-brand-blue transition-colors">{n.title}</h4>
                  {!n.read && (
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-blue shadow-[0_0_8px_rgba(59,130,246,0.6)] animate-pulse" />
                  )}
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{n.message}</p>
                <div className="text-xs text-slate-400 pt-2 flex items-center gap-1.5 font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  <span className="mx-1">&bull;</span>
                  <span>{new Date(n.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {!n.read && (
                  <button
                    onClick={() => handleMarkRead(n.id)}
                    className="px-4 py-2 rounded-xl text-sm font-semibold text-brand-blue bg-brand-blue/5 hover:bg-brand-blue/10 border border-transparent hover:border-brand-blue/20 transition-all"
                  >
                    Mark as Read
                  </button>
                )}
                {n.actionUrl && (
                  <button
                    onClick={() => handleOpenNotification(n)}
                    className="px-4 py-2 rounded-xl bg-brand-navy hover:bg-brand-navy-deep dark:bg-brand-blue dark:hover:bg-blue-600 text-white text-sm font-semibold flex items-center gap-2 shadow-sm hover:shadow-md transition-all cursor-pointer"
                  >
                    <span>View Details</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-from-bottom-2 duration-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {ConfirmDialogComponent}
    </div>
  );
};
