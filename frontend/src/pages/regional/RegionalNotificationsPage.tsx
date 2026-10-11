import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { regionalApi } from '../../services/regionalApi';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Clock,
  ExternalLink
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Link, useNavigate } from 'react-router-dom';

export const RegionalNotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, tenantId: authTenantId } = useAuth();
  const tenantId = currentUser?.organizationId || authTenantId || 'tenant-acme';
  const regionName = currentUser?.regionName || (currentUser as any)?.region || 'North America';

  const [notifications, setNotifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const res = await regionalApi.getNotifications(regionName, tenantId);
      setNotifications(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [regionName, tenantId]);

  const handleMarkRead = async (id: string) => {
    try {
      await regionalApi.markNotificationRead(id, regionName, tenantId);
      setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await regionalApi.markAllNotificationsRead(regionName, tenantId);
      setNotifications(notifications.map(n => ({ ...n, read: true })));
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenNotification = async (n: any) => {
    if (!n.read) {
      await handleMarkRead(n.id);
    }
    if (n.actionUrl) {
      navigate(n.actionUrl);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="space-y-6 text-left selection:bg-brand-blue selection:text-white">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="blue" size="sm">Regional Alert Hub</Badge>
            <span className="text-xs text-slate-400 font-mono">&bull; Region: {regionName}</span>
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
            Regional Notifications & Alerts
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real-time notifications for approval requests, SLA warnings, and team quota pacing anomalies.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={loadNotifications}
            disabled={isLoading}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              icon={<CheckCheck className="w-4 h-4" />}
              onClick={handleMarkAllRead}
            >
              Mark All as Read
            </Button>
          )}
        </div>
      </div>

      {/* Notifications List */}
      <div className="p-6 rounded-3xl bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-border-dark shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="text-base font-bold font-heading text-slate-900 dark:text-white">
            Notifications Log ({notifications.length})
          </h2>
          <span className="text-xs font-bold text-brand-blue">{unreadCount} unread</span>
        </div>

        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                n.read
                  ? 'bg-slate-50/50 dark:bg-slate-800/20 border-slate-100 dark:border-slate-800 text-slate-500'
                  : 'bg-white dark:bg-surface-dark border-slate-200/90 dark:border-border-dark shadow-xs'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant={n.severity === 'CRITICAL' ? 'rose' : (n.severity === 'WARNING' ? 'amber' : 'blue')} size="sm">
                    {n.category}
                  </Badge>
                  <h4 className={`text-xs font-bold ${n.read ? 'text-slate-600 dark:text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                    {n.title}
                  </h4>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-brand-blue shrink-0" />}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                  {n.message}
                </p>
                <span className="text-[10px] text-slate-400 font-mono block">
                  {new Date(n.createdAt).toLocaleString()}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {n.actionUrl && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-[11px] h-8 px-2.5"
                    onClick={() => handleOpenNotification(n)}
                  >
                    Open <ExternalLink className="w-3 h-3 ml-1" />
                  </Button>
                )}
                {!n.read && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-[11px] h-8 px-2.5"
                    onClick={() => handleMarkRead(n.id)}
                  >
                    Dismiss
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
