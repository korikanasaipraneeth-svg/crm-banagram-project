import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/authApi';
import { ThemeToggle } from '../common/ThemeToggle';
import { DensitySelector } from '../common/DensitySelector';
import { UserRole } from '../../types/auth';
import {
  Search,
  Bell,
  Sparkles,
  Shield,
  ChevronDown,
  Building2,
  UserCheck,
  LogOut,
  ExternalLink,
  Check,
  Command,
  Menu,
  ArrowLeft,
  LayoutGrid,
  Send
} from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useCRMRealtime } from '../../services/realtimeClient';
import { useUniversalNotifications } from '../../hooks/useUniversalNotifications';
import { appToast } from '../../context/ToastContext';

interface TopNavbarProps {
  onOpenNLQuery?: () => void;
  onToggleSidebar?: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({ onOpenNLQuery, onToggleSidebar }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, switchRole, allDemoUsers, logout } = useAuth();
  const isCustomer = ['Customer / Client', 'Customer Account', 'Customer', 'Client'].includes(
    String(currentUser?.role || '')
  );
  const { isConnected, isConnecting, reconnect, lastEventId } = useCRMRealtime();

  const hasInAppHistory =
    typeof window !== 'undefined' &&
    typeof window.history?.state?.idx === 'number' &&
    window.history.state.idx > 0;
  const isAtRootDashboard = location.pathname === '/app/dashboard' || location.pathname === '/';
  const canGoBack = hasInAppHistory || !isAtRootDashboard;

  const handleGoBack = () => {
    if (!canGoBack) return;
    if (hasInAppHistory) {
      navigate(-1);
    } else {
      navigate('/app/dashboard');
    }
  };
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'unread' | 'all'>('unread');
  const [alertTitle, setAlertTitle] = useState('');
  const [sendingAlert, setSendingAlert] = useState(false);

  const roleMenuRef = useRef<HTMLDivElement>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target as Node)) {
        setRoleDropdownOpen(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target as Node)) {
        setNotifDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    markAsDone,
    openNotification,
  } = useUniversalNotifications();

  // Auto-trigger notifications for Today's due To-Do tasks and Calendar activities
  useEffect(() => {
    if (!currentUser?.id || isCustomer) return;
    const todayStr = new Date().toISOString().slice(0, 10);
    const dedupKey = `arsp_today_due_notified_${currentUser.id}_${todayStr}`;
    let alreadyNotified: string[] = [];
    try {
      const saved = localStorage.getItem(dedupKey);
      if (saved) alreadyNotified = JSON.parse(saved);
    } catch {}

    const checkDueToday = async () => {
      try {
        const [tRes, aRes] = await Promise.all([
          fetch('/api/v1/tasks', { headers: authApi.getAuthHeaders() }).then((r) => r.json()).catch(() => ({ data: [] })),
          fetch('/api/v1/activities', { headers: authApi.getAuthHeaders() }).then((r) => r.json()).catch(() => ({ data: [] })),
        ]);
        const tasks = Array.isArray(tRes?.data) ? tRes.data : [];
        const activities = Array.isArray(aRes?.data) ? aRes.data : [];
        const newlyTriggered: string[] = [];

        for (const t of tasks) {
          const due = String(t.dueDate || t.due_date || '').slice(0, 10);
          const done = ['completed', 'done', 'cancelled'].includes(String(t.status || '').toLowerCase());
          const key = `task:${t.id}`;
          if (due === todayStr && !done && !alreadyNotified.includes(key)) {
            newlyTriggered.push(key);
            await fetch('/api/v1/notifications', {
              method: 'POST',
              headers: authApi.getAuthHeaders(),
              body: JSON.stringify({
                title: `To-Do Due Today: ${t.title}`,
                message: `Your To-Do task "${t.title}" is scheduled for today (${todayStr}).`,
                type: 'TASK_DUE_TODAY',
                entityType: 'task',
                entityId: t.id,
                actionUrl: '/app/todo',
              }),
            }).catch(() => {});
          }
        }

        for (const a of activities) {
          const due = String(a.dueDate || a.due_date || '').slice(0, 10);
          const done = ['done', 'completed', 'cancelled'].includes(String(a.status || '').toLowerCase());
          const key = `act:${a.id}`;
          if (due === todayStr && !done && !alreadyNotified.includes(key)) {
            newlyTriggered.push(key);
            await fetch('/api/v1/notifications', {
              method: 'POST',
              headers: authApi.getAuthHeaders(),
              body: JSON.stringify({
                title: `Calendar Reminder Today: ${a.summary}`,
                message: `Scheduled today (${todayStr}): ${a.summary}`,
                type: 'CALENDAR_DUE_TODAY',
                entityType: 'activity',
                entityId: a.id,
                actionUrl: '/app/calendar',
              }),
            }).catch(() => {});
          }
        }

        if (newlyTriggered.length > 0) {
          try {
            localStorage.setItem(dedupKey, JSON.stringify([...alreadyNotified, ...newlyTriggered]));
          } catch {}
          appToast.info(`${newlyTriggered.length} reminder(s) scheduled for today triggered in Notifications.`);
        }
      } catch {}
    };

    checkDueToday();
  }, [currentUser?.id, isCustomer]);

  return (
    <header className="sticky top-0 z-30 h-14 sm:h-16 border-b border-slate-200/80 dark:border-border-dark bg-white/95 dark:bg-surface-dark/95 backdrop-blur-md px-3 sm:px-4 lg:px-6 flex items-center justify-between transition-all select-none">
      <div className="flex items-center flex-1 min-w-0 max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg mr-2 sm:mr-3">
        {/* Sidebar Toggle */}
        <button
          onClick={onToggleSidebar}
          className="p-1.5 sm:p-2 mr-1 text-slate-500 hover:text-brand-blue hover:bg-slate-100 dark:text-slate-400 dark:hover:text-cyan-400 dark:hover:bg-surface-dark-elevated rounded-lg transition-colors focus:outline-none shrink-0"
          aria-label="Toggle Navigation Sidebar"
          title="Toggle Navigation Sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Workspace 9-dot App Switcher */}
        {!isCustomer && (
          <button
            type="button"
            onClick={() => navigate('/app/apps')}
            className={`p-1.5 sm:p-2 mr-1 rounded-lg transition-colors focus:outline-none shrink-0 ${
              location.pathname === '/app/apps'
                ? 'bg-brand-blue/10 text-brand-blue dark:bg-cyan-500/15 dark:text-cyan-400'
                : 'text-slate-500 hover:text-brand-blue hover:bg-slate-100 dark:text-slate-400 dark:hover:text-cyan-400 dark:hover:bg-surface-dark-elevated'
            }`}
            aria-label="Open Workspace Apps Launcher"
            title="Workspace Apps"
          >
            <LayoutGrid className="w-5 h-5" />
          </button>
        )}

        {/* Page-to-Page Back Navigation Button */}
        <button
          type="button"
          onClick={handleGoBack}
          disabled={!canGoBack}
          className={`p-1.5 sm:p-2 mr-1.5 sm:mr-2 rounded-lg transition-colors focus:outline-none shrink-0 ${
            canGoBack
              ? 'text-slate-500 hover:text-brand-blue hover:bg-slate-100 dark:text-slate-400 dark:hover:text-cyan-400 dark:hover:bg-surface-dark-elevated cursor-pointer'
              : 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
          }`}
          aria-label="Go back to previous page"
          title={canGoBack ? 'Go back to previous page' : 'No previous page'}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* 1. Left: Intelligent Search Bar */}
        <button
          id="global-search-trigger"
          onClick={onOpenNLQuery}
          className="w-full min-w-[140px] h-9 sm:h-9.5 md:h-10 flex items-center justify-between gap-2 px-3 sm:px-3.5 text-xs text-slate-500 dark:text-slate-400 bg-slate-100/90 dark:bg-surface-dark-subtle hover:bg-white dark:hover:bg-surface-dark-elevated hover:border-brand-blue/50 dark:hover:border-cyan-500/50 border border-slate-200/90 dark:border-border-dark rounded-2xl transition-all duration-200 group shadow-2xs hover:shadow-xs overflow-hidden"
          title="Search CRM or ask Natural Language query (Press ⌘K or Ctrl+K)"
          aria-label="Search CRM records (Press ⌘K or Ctrl+K)"
          aria-haspopup="dialog"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Search className="w-4 h-4 text-slate-400 group-hover:text-brand-blue dark:group-hover:text-cyan-400 transition-colors shrink-0" />
            <span className="truncate font-medium text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
              Search CRM or ask AI...
              <span className="hidden xl:inline text-slate-400/80 dark:text-slate-500 font-normal ml-1.5">
                (e.g. "Deals at risk")
              </span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 pl-1.5">
            <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 dark:text-slate-400 bg-white dark:bg-surface-dark rounded-md border border-slate-200 dark:border-border-dark shadow-2xs">
              <Command className="w-2.5 h-2.5" />K
            </kbd>
            <span className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-gradient-to-r from-purple-500/10 via-indigo-500/10 to-brand-blue/10 dark:from-purple-500/20 dark:via-cyan-500/20 dark:to-cyan-500/20 text-brand-purple dark:text-cyan-300 border border-purple-500/25 dark:border-cyan-500/30 text-[10px] font-semibold tracking-wide shadow-2xs group-hover:scale-105 transition-transform">
              <Sparkles className="w-2.5 h-2.5 text-brand-purple dark:text-cyan-400 animate-pulse" />
              AI
            </span>
          </div>
        </button>
      </div>

      {/* 2. Right: Executive Controls & Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Explicit Demo Mode Indicator */}
        {authApi.isDemoSession() && (
          <div
            className="flex items-center gap-1.5 h-8 sm:h-9 px-2 sm:px-2.5 rounded-xl border text-xs font-bold shadow-2xs transition-colors bg-amber-500/10 dark:bg-amber-950/40 border-amber-500/30 text-amber-600 dark:text-amber-400"
            title="Active session is running in Demo Mode. Real server authentication is bypassed."
          >
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            <span className="tracking-wider text-[10px] sm:text-[11px]">DEMO</span>
          </div>
        )}

        {/* Real-Time Live Status Indicator */}
        <div
          onClick={() => reconnect()}
          className="hidden sm:flex items-center gap-1.5 h-8 sm:h-9 px-2 sm:px-2.5 rounded-xl border text-xs font-semibold shadow-2xs cursor-pointer transition-colors bg-emerald-500/10 dark:bg-emerald-950/40 border-emerald-500/25 text-emerald-600 dark:text-emerald-400"
          title="Real-Time Monotonic Event Stream Active. Click to sync."
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="tracking-wide text-xs">Live</span>
        </div>

        {/* Region Scope Pill (for Regional Manager) */}
        {currentUser?.role === 'Regional Manager' && (currentUser?.regionName || (currentUser as any)?.region) && (
          <div
            className="hidden 2xl:flex items-center gap-1.5 h-8 sm:h-9 px-2.5 rounded-xl bg-slate-100/80 dark:bg-surface-dark-subtle border border-slate-200/90 dark:border-border-dark text-xs font-medium text-slate-700 dark:text-slate-200 shadow-2xs"
            title={`Regional Scope: ${currentUser.regionName || (currentUser as any)?.region}`}
          >
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Region:</span>
            <span className="truncate max-w-[120px] font-bold text-slate-900 dark:text-white">
              {currentUser.regionName || (currentUser as any)?.region}
            </span>
          </div>
        )}

        {/* Department Scope Pill (for Department Manager / Head & scoped roles) */}
        {currentUser?.role !== 'Regional Manager' && (currentUser?.departmentName || currentUser?.department) && (
          <div
            className="hidden 2xl:flex items-center gap-1.5 h-8 sm:h-9 px-2.5 rounded-xl bg-slate-100/80 dark:bg-surface-dark-subtle border border-slate-200/90 dark:border-border-dark text-xs font-medium text-slate-700 dark:text-slate-200 shadow-2xs"
            title={`Department Scope: ${currentUser.departmentName || currentUser.department}`}
          >
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Dept:</span>
            <span className="truncate max-w-[120px] font-bold text-slate-900 dark:text-white">
              {currentUser.departmentName || currentUser.department}
            </span>
          </div>
        )}

        {/* Tenant Scope Badge */}
        <div
          className="hidden md:flex items-center gap-1.5 h-8 sm:h-9 px-2.5 rounded-xl bg-slate-100/80 dark:bg-surface-dark-subtle border border-slate-200/90 dark:border-border-dark text-xs font-medium text-slate-700 dark:text-slate-200 shadow-2xs"
          title={`Active Tenant Scope: ${currentUser?.organizationName || 'Acme Global Enterprises'}`}
        >
          <Building2 className="w-3.5 h-3.5 text-brand-blue dark:text-cyan-400 shrink-0" />
          <span className="truncate max-w-[110px] font-semibold text-slate-800 dark:text-slate-100">
            {currentUser?.organizationName || 'Acme Global'}
          </span>
          <span
            className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20"
            title="Tenant Isolated Environment"
          />
        </div>

        {/* Active Authenticated Role Badge */}
        <div
          className="h-8 sm:h-9 flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 rounded-xl border border-slate-200/90 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-xs font-semibold text-slate-800 dark:text-slate-200 shadow-2xs"
          title={`Authenticated Role: ${currentUser?.role}`}
        >
          <Shield className="w-3.5 h-3.5 text-brand-gold shrink-0" />
          <span className="hidden xl:inline text-slate-400 font-normal">Role:</span>
          <span className="font-bold text-slate-900 dark:text-white truncate max-w-[110px] sm:max-w-[130px]">
            {currentUser?.role || 'User'}
          </span>
        </div>

        {/* Density & Zoom Controller */}
        <DensitySelector />

        {/* Notifications Dropdown */}
        <div className="relative" ref={notifMenuRef}>
          <button
            type="button"
            aria-label="Notifications"
            aria-expanded={notifDropdownOpen}
            aria-haspopup="menu"
            onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200/90 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-surface-dark-elevated transition-colors relative shadow-2xs"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-surface-dark animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifDropdownOpen && (() => {
            const unreadNotifs = notifications.filter((n) => !n.read);
            const displayedNotifs = notifFilter === 'unread' ? unreadNotifs : notifications;

            return (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 dark:border-border-dark bg-white dark:bg-surface-dark shadow-2xl p-3 z-50 animate-in fade-in slide-in-from-top-2 text-left">
                {/* Header */}
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-border-dark">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Live Real-Time Alerts</span>
                    {unreadCount > 0 ? (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                        {unreadCount} new
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-surface-dark-subtle text-slate-400 border border-slate-200 dark:border-border-dark">
                        0 new
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={() => markAllAsRead()}
                      className="text-[11px] font-medium text-brand-blue dark:text-cyan-400 hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                {/* Filter Selector: Unread vs All */}
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-surface-dark-subtle rounded-lg mb-2 text-[11px] font-medium">
                  <button
                    onClick={() => setNotifFilter('unread')}
                    className={`flex-1 py-1 px-2 rounded-md transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer ${
                      notifFilter === 'unread'
                        ? 'bg-white dark:bg-surface-dark text-slate-900 dark:text-white font-bold shadow-2xs'
                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                  >
                    <span>Unread</span>
                    {unreadCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-rose-500 text-white font-bold">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => setNotifFilter('all')}
                    className={`flex-1 py-1 px-2 rounded-md transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer ${
                      notifFilter === 'all'
                        ? 'bg-white dark:bg-surface-dark text-slate-900 dark:text-white font-bold shadow-2xs'
                        : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                  >
                    <span>All</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold">
                      {notifications.length}
                    </span>
                  </button>
                </div>

                {/* Quick Team / Data Alert Trigger */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!alertTitle.trim() || sendingAlert) return;
                    setSendingAlert(true);
                    try {
                      const res = await fetch('/api/v1/notifications', {
                        method: 'POST',
                        headers: authApi.getAuthHeaders(),
                        body: JSON.stringify({
                          title: 'Team Data Alert',
                          message: alertTitle.trim(),
                          type: 'info',
                        }),
                      });
                      if (!res.ok) throw new Error('Failed to send alert.');
                      setAlertTitle('');
                      appToast.success('Notification sent to team.');
                    } catch {
                      appToast.error('Could not send notification.');
                    } finally {
                      setSendingAlert(false);
                    }
                  }}
                  className="flex items-center gap-1.5 mb-2"
                >
                  <input
                    type="text"
                    value={alertTitle}
                    onChange={(e) => setAlertTitle(e.target.value)}
                    placeholder="Notify team about data update..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle text-[11px]"
                  />
                  <button
                    type="submit"
                    disabled={sendingAlert || !alertTitle.trim()}
                    className="p-1.5 rounded-lg bg-brand-blue text-white hover:bg-blue-700 disabled:opacity-40"
                    title="Send notification"
                    aria-label="Send notification"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>

                {/* Notification Items List */}
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {displayedNotifs.length === 0 ? (
                    <div className="py-7 px-3 text-center flex flex-col items-center justify-center">
                      <div className="w-9 h-9 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-1.5">
                        <Check className="w-4 h-4 stroke-[2.5]" />
                      </div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100">All caught up!</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {notifFilter === 'unread'
                          ? 'No unread alerts. New alerts will appear here in real-time.'
                          : 'No notifications recorded yet.'}
                      </p>
                    </div>
                  ) : (
                    displayedNotifs.slice(0, 8).map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          if (isCustomer) {
                            markAsRead(n.id);
                            navigate('/app/dashboard?tab=tickets');
                          } else {
                            openNotification(n);
                          }
                          setNotifDropdownOpen(false);
                        }}
                        className={`group/card p-2.5 rounded-xl border text-xs cursor-pointer transition-all flex flex-col gap-1.5 relative ${
                          !n.read
                            ? 'bg-blue-50/70 dark:bg-blue-950/20 border-blue-200/70 dark:border-blue-900/40 hover:border-blue-400'
                            : 'bg-slate-50 dark:bg-surface-dark-subtle border-slate-100 dark:border-border-dark hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 truncate">
                            {!n.read && <span className="w-2 h-2 rounded-full bg-brand-blue shrink-0 animate-pulse" />}
                            <span className={`font-bold truncate ${!n.read ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                              {n.title}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[10px] text-slate-400 font-mono">
                              {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                markAsDone(n.id);
                              }}
                              className="w-5 h-5 flex items-center justify-center rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-500/10 transition-colors ml-0.5 cursor-pointer"
                              title="Mark as done / Dismiss"
                              aria-label="Mark as done"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">{n.message}</p>
                        <div className="flex items-center justify-between pt-1">
                          <span className={`text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                            n.severity === 'CRITICAL' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' :
                            n.severity === 'WARNING' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                            'bg-blue-500/10 text-brand-blue border-blue-500/20'
                          }`}>
                            {n.severity}
                          </span>
                          <span className="text-[10px] font-semibold text-brand-blue dark:text-cyan-400 flex items-center gap-0.5 group-hover/card:translate-x-0.5 transition-transform">
                            Open Record &rarr;
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Footer Link: View All Notifications */}
                <div className="pt-2 mt-2 border-t border-slate-100 dark:border-border-dark text-center">
                  <Link
                    to={
                      currentUser?.role === 'Sales Executive' ||
                      currentUser?.role === 'Sales Representative' ||
                      currentUser?.role === 'Business Development Executive' ||
                      currentUser?.role === 'BDE'
                        ? '/app/executive/notifications'
                        : currentUser?.role === 'Sales Manager'
                        ? '/app/sales/notifications'
                        : currentUser?.role === 'Regional Manager'
                        ? '/app/regional/notifications'
                        : currentUser?.role === 'Team Lead' || currentUser?.role === 'Team Manager'
                        ? '/app/team/notifications'
                        : isCustomer
                        ? '/app/dashboard?tab=tickets'
                        : '/app/sales/notifications'
                    }
                    onClick={() => setNotifDropdownOpen(false)}
                    className="text-xs font-semibold text-brand-blue dark:text-cyan-400 hover:underline flex items-center justify-center gap-1"
                  >
                    View All Notifications &rarr;
                  </Link>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Theme Toggle (Unified 36x36 size) */}
        <ThemeToggle className="w-9 h-9 border-slate-200/90 dark:border-border-dark bg-slate-50 dark:bg-surface-dark-subtle shadow-2xs" />

        {/* User Profile Pill & Sign-out */}
        <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-slate-200/80 dark:border-border-dark">
          <button
            type="button"
            onClick={() => navigate('/app/profile')}
            title="View & Edit Profile"
            className="flex items-center gap-2 rounded-xl px-1.5 py-1 hover:bg-slate-100 dark:hover:bg-surface-dark-subtle transition-colors cursor-pointer"
          >
            <img
              src={currentUser?.profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
              alt={currentUser?.name}
              className="w-8 h-8 rounded-full object-cover ring-2 ring-brand-blue/30 shadow-2xs"
            />
            <div className="hidden lg:block text-left">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight truncate max-w-[120px]">
                {currentUser?.name}
              </div>
              <div className="text-[10px] text-slate-400 leading-tight truncate max-w-[120px]">
                {currentUser?.email}
              </div>
            </div>
          </button>

          <button
            type="button"
            aria-label="Log out"
            onClick={logout}
            className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
            title="Log out of TENANTHRX CRM"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
