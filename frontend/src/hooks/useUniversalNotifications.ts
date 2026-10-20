import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { CRMNotification } from '../types/crm';
import { universalNotificationService } from '../services/notificationService';
import { useAuth } from '../context/AuthContext';

export function useUniversalNotifications() {
  const { currentUser, tenantId } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<CRMNotification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const activeTenant = currentUser?.organizationId || tenantId || 'tenant-acme';

  const loadNotifications = useCallback(async () => {
    try {
      const data = await universalNotificationService.getNotifications(activeTenant);
      setNotifications(data);
    } catch (err) {
      console.error('Error fetching universal notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [activeTenant]);

  useEffect(() => {
    loadNotifications();
    const unsubscribe = universalNotificationService.subscribe(() => {
      loadNotifications();
    });
    return () => unsubscribe();
  }, [loadNotifications]);

  const markAsRead = useCallback(
    async (id: string) => {
      // Optimistic local update
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      await universalNotificationService.markAsRead(id, activeTenant);
    },
    [activeTenant]
  );

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await universalNotificationService.markAllAsRead(activeTenant);
  }, [activeTenant]);

  const markAsDone = useCallback(
    async (id: string) => {
      // Optimistic local removal
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      await universalNotificationService.deleteNotification(id, activeTenant);
    },
    [activeTenant]
  );

  const openNotification = useCallback(
    async (notification: CRMNotification) => {
      // 1. Mark as read immediately (completing the unread -> open -> read lifecycle)
      if (!notification.read) {
        await markAsRead(notification.id);
      }
      // 2. Resolve destination URL and navigate
      const targetUrl = universalNotificationService.resolveActionUrl(
        notification,
        currentUser?.role
      );
      if (targetUrl) {
        navigate(targetUrl);
      }
    },
    [currentUser?.role, markAsRead, navigate]
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    markAsDone,
    dismissNotification: markAsDone,
    openNotification,
    refresh: loadNotifications,
  };
}
