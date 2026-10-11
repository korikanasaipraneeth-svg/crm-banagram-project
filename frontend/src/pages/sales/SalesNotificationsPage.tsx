import React, { useState, useEffect } from 'react';
import { appToast } from '../../context/ToastContext';
import { salesApi } from '../../services/salesApi';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  Bell,
  CheckCheck,
  AlertTriangle,
  RefreshCw,
  Clock,
  ArrowRight,
  CheckCircle
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ExportButtons } from '../../components/common/ExportButtons';
import { exportToExcel, exportToPdf } from '../../utils/exportUtils';

export const SalesNotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const res = await salesApi.getNotifications();
      setNotifications(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (id: string) => {
    try {
      await salesApi.markNotificationRead(id);
      showToast('Notification dismissed.');
      loadNotifications();
    } catch (err: any) {
      appToast.error(err.message);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await salesApi.markAllNotificationsRead();
      showToast('All notifications marked as read.');
      loadNotifications();
    } catch (err: any) {
      appToast.error(err.message);
    }
  };

  const handleOpenNotification = async (n: any) => {
    if (!n.read) {
      try {
        await salesApi.markNotificationRead(n.id);
      } catch (e) {
        console.error(e);
      }
    }
    if (n.actionUrl) {
      navigate(n.actionUrl);
    }
  };

  const exportExcel = () => {
    const headers = ['Category', 'Severity', 'Title', 'Message', 'Read State', 'Timestamp'];
    const rows = notifications.map((n) => [
      n.category,
      n.severity,
      n.title,
      n.message,
      n.read ? 'Read' : 'Unread',
      n.timestamp
    ]);
    exportToExcel('Sales_Notifications_Dispatch.xlsx', headers, rows);
  };

  const exportPdf = () => {
    const headers = ['Category', 'Severity', 'Title', 'Read State', 'Timestamp'];
    const rows = notifications.map((n) => [
      n.category,
      n.severity,
      n.title,
      n.read ? 'Read' : 'Unread',
      new Date(n.timestamp).toLocaleString()
    ]);
    exportToPdf('Notifications & Dispatch Center Report', 'Real-time sales alerts and system triggers audit', headers, rows, 'Sales_Notifications_Report.pdf');
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-left relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700 text-xs flex items-center gap-2 animate-bounce">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="blue" size="sm">Communication Hub</Badge>
            <span className="text-xs text-slate-400 font-mono">Department: Enterprise Sales</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live SSE Synchronized
            </span>
          </div>
          <h1 className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white mt-1">
            Notifications & Dispatch Center
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real-time triggers on deal stage stagnation, approval requests, quotation submissions, and critical SLAs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportButtons onExportExcel={exportExcel} onExportPdf={exportPdf} />
          <Button variant="outline" size="sm" onClick={loadNotifications} icon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
          <Button variant="secondary" size="sm" onClick={handleMarkAllRead} icon={<CheckCheck className="w-4 h-4" />}>
            Mark All Read
          </Button>
        </div>
      </div>

      {/* Notifications list */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">No active notifications.</div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-2xl bg-white dark:bg-surface-dark border transition-all flex items-center justify-between text-xs shadow-sm ${
                !n.read
                  ? 'border-brand-blue/40 bg-brand-blue/[0.02]'
                  : 'border-slate-200 dark:border-border-dark hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    n.severity === 'CRITICAL'
                      ? 'bg-rose-500/10 text-rose-500'
                      : n.severity === 'WARNING'
                      ? 'bg-amber-500/10 text-amber-500'
                      : 'bg-brand-blue/10 text-brand-blue'
                  }`}
                >
                  <Bell className="w-4 h-4" />
                </div>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`font-bold ${!n.read ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'}`}>
                      {n.title}
                    </span>
                    {!n.read && <span className="w-2 h-2 rounded-full bg-brand-blue" />}
                    <Badge variant={n.severity === 'CRITICAL' ? 'rose' : n.severity === 'WARNING' ? 'amber' : 'blue'} size="sm">
                      {n.category}
                    </Badge>
                  </div>
                  <p className="text-slate-500 mt-0.5">{n.message}</p>
                  <span className="text-[10px] text-slate-400 font-mono">{new Date(n.timestamp).toLocaleString()}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {n.actionUrl && (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<ArrowRight className="w-3 h-3" />}
                    onClick={() => handleOpenNotification(n)}
                  >
                    View Record
                  </Button>
                )}
                {!n.read && (
                  <Button variant="outline" size="sm" onClick={() => handleMarkRead(n.id)}>
                    Dismiss
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
