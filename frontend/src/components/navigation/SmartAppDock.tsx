import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Handshake,
  Target,
  FileText,
  FolderKanban,
  LifeBuoy,
  Users,
  Package,
  Boxes,
  ShoppingCart,
  Receipt,
  Calendar,
  MessageSquare,
  CheckSquare,
  Clock,
  Umbrella,
  Cpu,
  BarChart3,
  Settings,
  X,
  LayoutGrid,
  Megaphone,
  Mail,
  RefreshCw,
  ShoppingBag,
  PenTool,
  CalendarRange,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';

export interface DockAppItem {
  id: string;
  name: string;
  path: string;
  matchPrefixes: string[];
  gradient: string;
  icon: React.ReactNode;
}

const DOCK_APPS: DockAppItem[] = [
  { id: 'crm', name: 'CRM', path: '/app/customers', matchPrefixes: ['/app/customers', '/app/customer-accounts'], gradient: 'from-sky-400 to-blue-600', icon: <Handshake className="w-4 h-4 text-white" /> },
  { id: 'leads', name: 'Leads', path: '/app/sales/leads', matchPrefixes: ['/app/sales/leads', '/app/team/leads'], gradient: 'from-violet-400 to-purple-600', icon: <Target className="w-4 h-4 text-white" /> },
  { id: 'sales', name: 'Sales', path: '/app/sales/deals', matchPrefixes: ['/app/sales/deals', '/app/executive/pipeline'], gradient: 'from-orange-400 to-rose-500', icon: <FileText className="w-4 h-4 text-white" /> },
  { id: 'project', name: 'Project', path: '/app/projects', matchPrefixes: ['/app/projects'], gradient: 'from-blue-400 to-indigo-600', icon: <FolderKanban className="w-4 h-4 text-white" /> },
  { id: 'helpdesk', name: 'Helpdesk', path: '/app/support', matchPrefixes: ['/app/support', '/app/tickets'], gradient: 'from-emerald-400 to-teal-600', icon: <LifeBuoy className="w-4 h-4 text-white" /> },
  { id: 'employees', name: 'Employees', path: '/app/employees', matchPrefixes: ['/app/employees'], gradient: 'from-fuchsia-400 to-purple-600', icon: <Users className="w-4 h-4 text-white" /> },
  { id: 'products', name: 'Products', path: '/app/products', matchPrefixes: ['/app/products'], gradient: 'from-amber-400 to-orange-600', icon: <Package className="w-4 h-4 text-white" /> },
  { id: 'inventory', name: 'Inventory', path: '/app/inventory', matchPrefixes: ['/app/inventory'], gradient: 'from-teal-400 to-cyan-600', icon: <Boxes className="w-4 h-4 text-white" /> },
  { id: 'purchase', name: 'Purchase', path: '/app/purchase', matchPrefixes: ['/app/purchase'], gradient: 'from-indigo-400 to-blue-600', icon: <ShoppingCart className="w-4 h-4 text-white" /> },
  { id: 'accounting', name: 'Accounting', path: '/app/accounting', matchPrefixes: ['/app/accounting'], gradient: 'from-pink-400 to-rose-600', icon: <Receipt className="w-4 h-4 text-white" /> },
  { id: 'calendar', name: 'Calendar', path: '/app/calendar', matchPrefixes: ['/app/calendar'], gradient: 'from-orange-400 to-red-500', icon: <Calendar className="w-4 h-4 text-white" /> },
  { id: 'discuss', name: 'Discuss', path: '/app/discuss', matchPrefixes: ['/app/discuss'], gradient: 'from-emerald-400 to-green-600', icon: <MessageSquare className="w-4 h-4 text-white" /> },
  { id: 'todo', name: 'To-Do', path: '/app/todo', matchPrefixes: ['/app/todo', '/app/team/tasks'], gradient: 'from-blue-400 to-indigo-500', icon: <CheckSquare className="w-4 h-4 text-white" /> },
  { id: 'documents', name: 'Documents', path: '/app/documents', matchPrefixes: ['/app/documents'], gradient: 'from-amber-400 to-yellow-600', icon: <FileText className="w-4 h-4 text-white" /> },
  { id: 'timesheets', name: 'Timesheets', path: '/app/timesheets', matchPrefixes: ['/app/timesheets'], gradient: 'from-cyan-400 to-sky-600', icon: <Clock className="w-4 h-4 text-white" /> },
  { id: 'timeoff', name: 'Time Off', path: '/app/time-off', matchPrefixes: ['/app/time-off'], gradient: 'from-emerald-400 to-teal-500', icon: <Umbrella className="w-4 h-4 text-white" /> },
  { id: 'whatsapp', name: 'WhatsApp', path: '/app/whatsapp', matchPrefixes: ['/app/whatsapp'], gradient: 'from-green-400 to-emerald-600', icon: <Megaphone className="w-4 h-4 text-white" /> },
  { id: 'email', name: 'Email Marketing', path: '/app/email-marketing', matchPrefixes: ['/app/email-marketing'], gradient: 'from-rose-400 to-pink-600', icon: <Mail className="w-4 h-4 text-white" /> },
  { id: 'subscriptions', name: 'Subscriptions', path: '/app/subscriptions', matchPrefixes: ['/app/subscriptions'], gradient: 'from-blue-500 to-indigo-600', icon: <RefreshCw className="w-4 h-4 text-white" /> },
  { id: 'ecommerce', name: 'E-Commerce', path: '/app/ecommerce', matchPrefixes: ['/app/ecommerce'], gradient: 'from-amber-500 to-orange-600', icon: <ShoppingBag className="w-4 h-4 text-white" /> },
  { id: 'docsigns', name: 'Doc Signs', path: '/app/doc-signs', matchPrefixes: ['/app/doc-signs'], gradient: 'from-sky-400 to-blue-600', icon: <PenTool className="w-4 h-4 text-white" /> },
  { id: 'planning', name: 'Planning', path: '/app/planning', matchPrefixes: ['/app/planning'], gradient: 'from-teal-400 to-cyan-600', icon: <CalendarRange className="w-4 h-4 text-white" /> },
  { id: 'analytics', name: 'Analytics', path: '/app/analytics', matchPrefixes: ['/app/analytics', '/app/reports'], gradient: 'from-indigo-500 to-violet-600', icon: <BarChart3 className="w-4 h-4 text-white" /> },
  { id: 'ai', name: 'AI Studio', path: '/app/ai', matchPrefixes: ['/app/ai', '/app/team/ai-insights'], gradient: 'from-fuchsia-500 to-pink-600', icon: <Cpu className="w-4 h-4 text-white" /> },
  { id: 'dashboard', name: 'Dashboard', path: '/app/dashboard', matchPrefixes: ['/app/dashboard', '/app/team/overview'], gradient: 'from-blue-500 to-indigo-600', icon: <LayoutGrid className="w-4 h-4 text-white" /> },
  { id: 'settings', name: 'Settings', path: '/app/settings', matchPrefixes: ['/app/settings', '/app/profile'], gradient: 'from-slate-600 to-slate-800', icon: <Settings className="w-4 h-4 text-white" /> },
];

const DOCK_STORAGE_PREFIX = 'crm_smart_dock_';

export function clearSmartAppDockSession() {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(DOCK_STORAGE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    // ignore storage errors
  }
}

export const SmartAppDock: React.FC = () => {
  const { currentUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const storageKey = `${DOCK_STORAGE_PREFIX}${currentUser?.id || 'anon'}`;

  const [recentIds, setRecentIds] = useState<string[]>(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [isHydrated, setIsHydrated] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const prevPathRef = useRef<string | null>(null);

  const activeApp = useMemo(() => {
    return DOCK_APPS.find((app) =>
      app.matchPrefixes.some((prefix) => location.pathname.startsWith(prefix))
    );
  }, [location.pathname]);

  // Load persisted dock preferences from PostgreSQL when user session initializes/switches
  useEffect(() => {
    let active = true;
    setIsHydrated(false);
    prevPathRef.current = location.pathname;

    if (!currentUser?.id) {
      setRecentIds([]);
      return;
    }

    const loadDockState = async () => {
      try {
        const res = await fetch('/api/v1/apps/dock', {
          headers: authApi.getAuthHeaders(currentUser.organizationId),
        });
        const json = await res.json().catch(() => ({}));
        if (!active) return;
        if (res.ok && json?.success && Array.isArray(json?.data?.recentAppIds)) {
          const serverIds: string[] = json.data.recentAppIds;
          setRecentIds(serverIds);
          try {
            sessionStorage.setItem(storageKey, JSON.stringify(serverIds));
          } catch {}
        }
      } catch {
        // Retain current sessionStorage state silently on transient load error
      } finally {
        if (active) setIsHydrated(true);
      }
    };

    loadDockState();
    return () => {
      active = false;
    };
  }, [currentUser?.id, currentUser?.organizationId, storageKey]);

  // Record app visit ONLY on explicit route navigation after initial hydration (never re-adds after Clear All on page refresh)
  useEffect(() => {
    if (!isHydrated || !currentUser?.id || !activeApp) return;
    if (prevPathRef.current === location.pathname) return;
    prevPathRef.current = location.pathname;

    if (recentIds.includes(activeApp.id)) return;

    const appId = activeApp.id;
    setRecentIds((prev) => {
      if (prev.includes(appId)) return prev;
      const next = [...prev, appId];
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      return next;
    });

    fetch('/api/v1/apps/dock/visit', {
      method: 'POST',
      headers: authApi.getAuthHeaders(currentUser.organizationId),
      body: JSON.stringify({ appId }),
    }).catch(() => {});
  }, [location.pathname, activeApp, isHydrated, currentUser?.id, currentUser?.organizationId, storageKey, recentIds]);

  const handleRemove = async (e: React.MouseEvent, appId: string) => {
    e.stopPropagation();
    const prevSnapshot = recentIds;
    const optimistic = prevSnapshot.filter((id) => id !== appId);
    setRecentIds(optimistic);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(optimistic));
    } catch {}

    try {
      const res = await fetch(`/api/v1/apps/dock/${encodeURIComponent(appId)}`, {
        method: 'DELETE',
        headers: authApi.getAuthHeaders(currentUser?.organizationId),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.message || 'Failed to remove dock item.');
      }
    } catch (err: any) {
      setRecentIds(prevSnapshot);
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(prevSnapshot));
      } catch {}
      appToast.error(err?.message || 'Failed to update taskbar.');
    }
  };

  const handleClearAll = async () => {
    if (isClearing) return;
    setIsClearing(true);
    try {
      const res = await fetch('/api/v1/apps/dock', {
        method: 'DELETE',
        headers: authApi.getAuthHeaders(currentUser?.organizationId),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || json?.error || 'Failed to clear recent applications.');
      }
      prevPathRef.current = location.pathname;
      setRecentIds([]);
      try {
        sessionStorage.setItem(storageKey, '[]');
      } catch {}
    } catch (err: any) {
      appToast.error(err?.message || 'Unable to clear recent applications.');
    } finally {
      setIsClearing(false);
    }
  };

  if (!currentUser || recentIds.length === 0) return null;

  const recentApps = recentIds
    .map((id) => DOCK_APPS.find((a) => a.id === id))
    .filter((a): a is DockAppItem => Boolean(a));

  if (recentApps.length === 0) return null;

  return (
    <nav
      aria-label="Recently Opened Applications"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[92vw] overflow-x-auto no-scrollbar rounded-2xl border border-slate-200/80 dark:border-white/15 bg-white/75 dark:bg-slate-900/75 backdrop-blur-2xl shadow-[0_8px_32px_rgba(15,23,42,0.12)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.45)] px-2.5 py-2 flex items-center gap-2"
    >
      {recentApps.map((app) => {
        const isActive = activeApp?.id === app.id;
        return (
          <div key={app.id} className="relative group shrink-0">
            <button
              type="button"
              onClick={() => navigate(app.path)}
              title={app.name}
              aria-label={`Switch to ${app.name}`}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl transition-all duration-150 ${
                isActive
                  ? 'bg-slate-900/10 text-slate-900 ring-1 ring-slate-900/10 dark:bg-white/15 dark:text-white dark:ring-white/20 shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-lg bg-gradient-to-br ${app.gradient} flex items-center justify-center shadow-md ring-1 ring-inset ring-white/25 group-hover:scale-105 transition-transform`}
              >
                {app.icon}
              </span>
              <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">
                {app.name}
              </span>
            </button>
            {isActive && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-cyan-400" />
            )}
            <button
              type="button"
              onClick={(e) => handleRemove(e, app.id)}
              aria-label={`Close ${app.name} from taskbar`}
              className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-slate-900 border border-white/25 text-slate-300 hover:text-white hover:bg-rose-500 flex items-center justify-center transition-all"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          </div>
        );
      })}
      <div className="h-5 w-px bg-slate-200 dark:bg-white/15 mx-0.5 shrink-0" />
      <button
        type="button"
        onClick={handleClearAll}
        disabled={isClearing}
        title="Clear all recent apps"
        aria-label="Clear all recently opened applications"
        className="shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-white hover:bg-rose-500 border border-slate-200/80 dark:border-white/15 transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isClearing ? 'Clearing...' : 'Clear All'}
      </button>
    </nav>
  );
};
