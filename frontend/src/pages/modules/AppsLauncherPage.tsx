import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { isCustomerRole } from '../../utils/roleUtils';
import { authApi } from '../../services/authApi';
import { appToast } from '../../context/ToastContext';
import {
  Handshake,
  Users,
  Target,
  FileText,
  Boxes,
  CreditCard,
  FolderKanban,
  LifeBuoy,
  MessageSquare,
  FolderOpen,
  GitBranch,
  LayoutDashboard,
  Cpu,
  TrendingUp,
  Settings,
  Search,
  Calendar,
  UserCheck,
  PackageCheck,
  ShoppingCart,
  Clock,
  Umbrella,
  X,
  Plus,
  CheckSquare,
  MessageCircle,
  Mail,
  Repeat,
  ShoppingBag,
  FileSignature,
  BarChart3,
  CalendarRange,
} from 'lucide-react';

type AppCategory =
  | 'CRM & Pipeline'
  | 'Marketing & Outreach'
  | 'Sales & Commerce'
  | 'Billing & Supply'
  | 'Projects & Planning'
  | 'Desk & Docs'
  | 'HR & Time'
  | 'AI & Workspace';

interface AppTile {
  id: string;
  name: string;
  subtitle: string;
  path: string;
  gradient: string;
  category: AppCategory;
  icon: React.ReactNode;
  roles?: string[];
}

const CATEGORIES: AppCategory[] = [
  'CRM & Pipeline',
  'Marketing & Outreach',
  'Sales & Commerce',
  'Billing & Supply',
  'Projects & Planning',
  'Desk & Docs',
  'HR & Time',
  'AI & Workspace',
];

const DEFAULT_HOME_IDS = ['crm', 'leads', 'sales', 'project', 'helpdesk', 'employees'];

const APP_TILES: AppTile[] = [
  {
    id: 'crm',
    name: 'CRM',
    subtitle: 'Pipeline & Deals',
    path: '/app/pipeline',
    category: 'CRM & Pipeline',
    gradient: 'from-cyan-400 to-blue-600',
    icon: <Handshake className="w-7 h-7 text-white" />,
  },
  {
    id: 'leads',
    name: 'Leads',
    subtitle: 'Prospects & Scoring',
    path: '/app/leads',
    category: 'CRM & Pipeline',
    gradient: 'from-indigo-500 to-purple-600',
    icon: <Target className="w-7 h-7 text-white" />,
  },
  {
    id: 'contacts',
    name: 'Contacts',
    subtitle: 'Customers & 360',
    path: '/app/customers',
    category: 'CRM & Pipeline',
    gradient: 'from-emerald-400 to-teal-600',
    icon: <Users className="w-7 h-7 text-white" />,
  },
  {
    id: 'performance',
    name: 'Reporting',
    subtitle: 'Sales Performance',
    path: '/app/performance',
    category: 'CRM & Pipeline',
    gradient: 'from-rose-500 to-red-600',
    icon: <TrendingUp className="w-7 h-7 text-white" />,
  },
  {
    id: 'sales',
    name: 'Sales',
    subtitle: 'Quotations & Quotes',
    path: '/app/quotations',
    category: 'Sales & Commerce',
    gradient: 'from-orange-400 to-rose-500',
    icon: <FileText className="w-7 h-7 text-white" />,
    roles: ['Platform Admin', 'Organization Admin', 'Department Head', 'Sales Manager', 'Sales Executive', 'Sales Representative'],
  },
  {
    id: 'products',
    name: 'Products',
    subtitle: 'Catalog & SKUs',
    path: '/app/products',
    category: 'Sales & Commerce',
    gradient: 'from-amber-400 to-orange-600',
    icon: <Boxes className="w-7 h-7 text-white" />,
  },
  {
    id: 'inventory',
    name: 'Inventory',
    subtitle: 'Stock & Warehouses',
    path: '/app/inventory',
    category: 'Billing & Supply',
    gradient: 'from-teal-400 to-cyan-600',
    icon: <PackageCheck className="w-7 h-7 text-white" />,
  },
  {
    id: 'purchase',
    name: 'Purchase',
    subtitle: 'POs & Vendors',
    path: '/app/purchase',
    category: 'Billing & Supply',
    gradient: 'from-blue-500 to-indigo-600',
    icon: <ShoppingCart className="w-7 h-7 text-white" />,
  },
  {
    id: 'accounting',
    name: 'Accounting',
    subtitle: 'Orders & Invoices',
    path: '/app/orders',
    category: 'Billing & Supply',
    gradient: 'from-fuchsia-500 to-pink-600',
    icon: <CreditCard className="w-7 h-7 text-white" />,
    roles: ['Platform Admin', 'Organization Admin', 'Department Head', 'Sales Manager', 'Sales Executive', 'Sales Representative'],
  },
  {
    id: 'project',
    name: 'Project',
    subtitle: 'Tasks & Delivery',
    path: '/app/projects',
    category: 'Projects & Planning',
    gradient: 'from-sky-400 to-indigo-600',
    icon: <FolderKanban className="w-7 h-7 text-white" />,
  },
  {
    id: 'todo',
    name: 'To-Do',
    subtitle: 'Checklist & Tasks',
    path: '/app/todo',
    category: 'Projects & Planning',
    gradient: 'from-indigo-400 to-blue-600',
    icon: <CheckSquare className="w-7 h-7 text-white" />,
  },
  {
    id: 'calendar',
    name: 'Calendar',
    subtitle: 'Meetings & Schedule',
    path: '/app/calendar',
    category: 'Projects & Planning',
    gradient: 'from-rose-400 to-orange-500',
    icon: <Calendar className="w-7 h-7 text-white" />,
  },
  {
    id: 'helpdesk',
    name: 'Helpdesk',
    subtitle: 'Support & SLA',
    path: '/app/support',
    category: 'Desk & Docs',
    gradient: 'from-emerald-500 to-teal-600',
    icon: <LifeBuoy className="w-7 h-7 text-white" />,
  },
  {
    id: 'discuss',
    name: 'Discuss',
    subtitle: 'Communications',
    path: '/app/communications',
    category: 'Marketing & Outreach',
    gradient: 'from-green-400 to-emerald-600',
    icon: <MessageSquare className="w-7 h-7 text-white" />,
  },
  {
    id: 'documents',
    name: 'Documents',
    subtitle: 'Files & Contracts',
    path: '/app/documents',
    category: 'Desk & Docs',
    gradient: 'from-yellow-400 to-amber-600',
    icon: <FolderOpen className="w-7 h-7 text-white" />,
  },
  {
    id: 'employees',
    name: 'Employees',
    subtitle: 'HR Directory & Staff',
    path: '/app/employees',
    category: 'HR & Time',
    gradient: 'from-violet-500 to-fuchsia-600',
    icon: <UserCheck className="w-7 h-7 text-white" />,
  },
  {
    id: 'timesheets',
    name: 'Timesheets',
    subtitle: 'Hours & Attendance',
    path: '/app/timesheets',
    category: 'HR & Time',
    gradient: 'from-cyan-500 to-sky-600',
    icon: <Clock className="w-7 h-7 text-white" />,
  },
  {
    id: 'timeoff',
    name: 'Time Off',
    subtitle: 'Leave & Approvals',
    path: '/app/time-off',
    category: 'HR & Time',
    gradient: 'from-teal-400 to-emerald-600',
    icon: <Umbrella className="w-7 h-7 text-white" />,
  },
  {
    id: 'automation',
    name: 'Automation',
    subtitle: 'Workflows & Rules',
    path: '/app/workflows',
    category: 'Marketing & Outreach',
    gradient: 'from-violet-500 to-purple-700',
    icon: <GitBranch className="w-7 h-7 text-white" />,
    roles: ['Platform Admin', 'Organization Admin', 'Department Head', 'Sales Manager'],
  },
  {
    id: 'dashboards',
    name: 'Dashboards',
    subtitle: 'Executive KPIs',
    path: '/app/dashboard',
    category: 'AI & Workspace',
    gradient: 'from-blue-500 to-indigo-700',
    icon: <LayoutDashboard className="w-7 h-7 text-white" />,
  },
  {
    id: 'ai',
    name: 'AI Studio',
    subtitle: 'Command Center',
    path: '/app/ai-command-center',
    category: 'AI & Workspace',
    gradient: 'from-purple-600 to-pink-600',
    icon: <Cpu className="w-7 h-7 text-white" />,
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    subtitle: 'Client Messaging',
    path: '/app/whatsapp',
    category: 'Marketing & Outreach',
    gradient: 'from-emerald-500 to-green-600',
    icon: <MessageCircle className="w-7 h-7 text-white" />,
  },
  {
    id: 'email-marketing',
    name: 'Email Marketing',
    subtitle: 'Campaigns & Blasts',
    path: '/app/email-marketing',
    category: 'Marketing & Outreach',
    gradient: 'from-pink-500 to-rose-600',
    icon: <Mail className="w-7 h-7 text-white" />,
  },
  {
    id: 'subscriptions',
    name: 'Subscriptions',
    subtitle: 'Recurring Plans & MRR',
    path: '/app/subscriptions',
    category: 'Sales & Commerce',
    gradient: 'from-indigo-500 to-blue-700',
    icon: <Repeat className="w-7 h-7 text-white" />,
  },
  {
    id: 'ecommerce',
    name: 'E-Commerce',
    subtitle: 'Storefront Catalog',
    path: '/app/ecommerce',
    category: 'Sales & Commerce',
    gradient: 'from-amber-500 to-orange-600',
    icon: <ShoppingBag className="w-7 h-7 text-white" />,
  },
  {
    id: 'doc-signs',
    name: 'Doc Signs',
    subtitle: 'E-Signatures',
    path: '/app/doc-signs',
    category: 'Desk & Docs',
    gradient: 'from-sky-500 to-indigo-600',
    icon: <FileSignature className="w-7 h-7 text-white" />,
  },
  {
    id: 'planning',
    name: 'Planning',
    subtitle: 'Tasks & Feature Plans',
    path: '/app/planning',
    category: 'Projects & Planning',
    gradient: 'from-teal-500 to-cyan-600',
    icon: <CalendarRange className="w-7 h-7 text-white" />,
  },
  {
    id: 'analytics',
    name: 'Analytics',
    subtitle: 'App-Wide Insights',
    path: '/app/analytics',
    category: 'Desk & Docs',
    gradient: 'from-blue-600 to-violet-700',
    icon: <BarChart3 className="w-7 h-7 text-white" />,
  },
  {
    id: 'settings',
    name: 'Settings',
    subtitle: 'Profile & Preferences',
    path: '/app/profile',
    category: 'AI & Workspace',
    gradient: 'from-slate-600 to-slate-800',
    icon: <Settings className="w-7 h-7 text-white" />,
  },
];

export const AppsLauncherPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [query, setQuery] = useState('');
  const [manageMode, setManageMode] = useState(false);
  const [organizeMode, setOrganizeMode] = useState(false);
  const [appState, setAppState] = useState<Record<string, boolean>>({});
  const [busyApp, setBusyApp] = useState<string | null>(null);
  const [dragInfo, setDragInfo] = useState<{ appId: string; from: 'home' | AppCategory } | null>(null);
  const [overZone, setOverZone] = useState<'home' | 'library' | AppCategory | null>(null);
  const [pulse, setPulse] = useState<{
    leads: number;
    pipelineValue: number;
    openTickets: number;
    openTasks: number;
    deals: number;
    customers: number;
    products: number;
  } | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const storageKey = `arsp_apps_home_${currentUser?.id || 'default'}`;
  const shellStorageKey = `arsp_apps_shells_${currentUser?.id || 'default'}`;
  const [homeIds, setHomeIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return DEFAULT_HOME_IDS;
  });

  const [shellOverrides, setShellOverrides] = useState<Record<string, AppCategory | null>>(() => {
    try {
      const saved = localStorage.getItem(shellStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(homeIds));
    } catch {}
  }, [homeIds, storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(shellStorageKey, JSON.stringify(shellOverrides));
    } catch {}
  }, [shellOverrides, shellStorageKey]);

  const isAdmin = ['Platform Admin', 'Organization Admin'].includes(currentUser?.role || '');

  if (isCustomerRole(currentUser?.role)) {
    return <Navigate to="/app/dashboard" replace />;
  }

  useEffect(() => {
    fetch('/api/v1/apps', { headers: authApi.getAuthHeaders() })
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.data) setAppState(json.data);
      })
      .catch(() => {});

    fetch('/api/v1/operations/analytics', { headers: authApi.getAuthHeaders() })
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json.data) {
          const d = json.data;
          setPulse({
            leads: Number(d.leads?.total || 0),
            pipelineValue: Number(d.deals?.pipeline_value || 0),
            openTickets: Number(d.tickets?.open_tickets || 0),
            openTasks: Math.max(0, Number(d.tasks?.total || 0) - Number(d.tasks?.completed || 0)),
            deals: Number(d.deals?.total || 0),
            customers: Number(d.customers?.total || 0),
            products: Number(d.products?.total || 0),
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const appBadges = useMemo<Record<string, number>>(() => {
    if (!pulse) return {} as Record<string, number>;
    return {
      leads: pulse.leads,
      crm: pulse.deals,
      helpdesk: pulse.openTickets,
      todo: pulse.openTasks,
      contacts: pulse.customers,
      products: pulse.products,
    };
  }, [pulse]);

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const firstName = (currentUser?.name || 'Workspace').split(' ')[0];
  const formatCompactCurrency = (v: number) =>
    v >= 1_000_000
      ? `$${(v / 1_000_000).toFixed(1)}M`
      : v >= 1_000
      ? `$${(v / 1_000).toFixed(0)}K`
      : `$${v}`;

  const isAppEnabled = (appId: string) => appState[appId] !== false;

  const handleToggleApp = async (appId: string, nextEnabled: boolean) => {
    setBusyApp(appId);
    try {
      const res = await fetch(`/api/v1/apps/${encodeURIComponent(appId)}`, {
        method: 'PUT',
        headers: authApi.getAuthHeaders(),
        body: JSON.stringify({ enabled: nextEnabled }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Failed to update app status.');
      }
      setAppState((prev) => ({ ...prev, [appId]: nextEnabled }));
      appToast.success(`${appId.toUpperCase()} ${nextEnabled ? 'enabled' : 'disabled'}.`);
    } catch (err: any) {
      appToast.error(err?.message || 'Update failed.');
    } finally {
      setBusyApp(null);
    }
  };

  const visibleApps = useMemo(() => {
    const role = currentUser?.role || '';
    const q = query.trim().toLowerCase();
    return APP_TILES.filter((app) => {
      if (app.roles && !app.roles.includes(role)) return false;
      if (!manageMode && !isAppEnabled(app.id)) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.subtitle.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q)
      );
    });
  }, [currentUser?.role, query, manageMode, appState]);

  const homeApps = useMemo(
    () =>
      homeIds
        .map((id) => visibleApps.find((a) => a.id === id))
        .filter((a): a is AppTile => Boolean(a)),
    [homeIds, visibleApps]
  );

  const getEffectiveCategory = (app: AppTile): AppCategory | null => {
    if (Object.prototype.hasOwnProperty.call(shellOverrides, app.id)) {
      return shellOverrides[app.id];
    }
    return app.category;
  };

  const pinToHome = (appId: string, targetIndex?: number, removeFromShell = false) => {
    setHomeIds((prev) => {
      const filtered = prev.filter((id) => id !== appId);
      if (typeof targetIndex === 'number' && targetIndex >= 0 && targetIndex <= filtered.length) {
        filtered.splice(targetIndex, 0, appId);
        return filtered;
      }
      return [...filtered, appId];
    });
    if (removeFromShell) {
      setShellOverrides((prev) => ({ ...prev, [appId]: null }));
    }
  };

  const removeFromHome = (appId: string, targetCategory?: AppCategory) => {
    setHomeIds((prev) => prev.filter((id) => id !== appId));
    setShellOverrides((prev) => {
      const next = { ...prev };
      if (targetCategory) {
        next[appId] = targetCategory;
      } else {
        delete next[appId];
      }
      return next;
    });
  };

  const moveToShell = (appId: string, targetCategory: AppCategory) => {
    setHomeIds((prev) => prev.filter((id) => id !== appId));
    setShellOverrides((prev) => ({ ...prev, [appId]: targetCategory }));
  };

  const resetLayout = () => {
    setHomeIds(DEFAULT_HOME_IDS);
    setShellOverrides({});
  };

  const handleDropOnHome = (e: React.DragEvent, targetIndex?: number) => {
    e.preventDefault();
    e.stopPropagation();
    const droppedId = e.dataTransfer.getData('text/plain') || dragInfo?.appId;
    if (droppedId) {
      pinToHome(droppedId, targetIndex, dragInfo?.from !== 'home');
    }
    setDragInfo(null);
    setOverZone(null);
  };

  const handleDropOnShell = (e: React.DragEvent, category: AppCategory) => {
    e.preventDefault();
    e.stopPropagation();
    const droppedId = e.dataTransfer.getData('text/plain') || dragInfo?.appId;
    if (droppedId) {
      moveToShell(droppedId, category);
    }
    setDragInfo(null);
    setOverZone(null);
  };

  const handleDropOnLibrary = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const droppedId = e.dataTransfer.getData('text/plain') || dragInfo?.appId;
    if (droppedId) {
      if (dragInfo?.from === 'home') {
        removeFromHome(droppedId);
      } else if (dragInfo?.from) {
        // Dragged out of a shell onto open library area -> move out onto Home Screen
        pinToHome(droppedId, undefined, true);
      }
    }
    setDragInfo(null);
    setOverZone(null);
  };

  const handleDropOutside = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedId = e.dataTransfer.getData('text/plain') || dragInfo?.appId;
    if (droppedId && dragInfo?.from && dragInfo.from !== 'home') {
      // Dragged out of a shell onto the outer canvas -> move out onto Home Screen
      pinToHome(droppedId, undefined, true);
    }
    setDragInfo(null);
    setOverZone(null);
  };

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDropOutside}
      className="min-h-full relative overflow-hidden flex flex-col items-center py-8 px-4 sm:px-6 bg-[#060b19] text-white"
    >
      {/* Optical / Iridescent Oil-Slick Aurora Background */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(56,189,248,0.22),transparent_55%),radial-gradient(ellipse_at_top_right,rgba(168,85,247,0.20),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(16,185,129,0.16),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(59,130,246,0.24),transparent_55%)]" />
      <div className="pointer-events-none absolute -top-32 -left-24 w-[30rem] h-[30rem] rounded-full bg-cyan-400/20 blur-[110px]" />
      <div className="pointer-events-none absolute top-1/3 right-[-6rem] w-[28rem] h-[28rem] rounded-full bg-fuchsia-500/15 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-28 left-1/3 w-[32rem] h-[32rem] rounded-full bg-indigo-500/25 blur-[120px]" />

      <div className="relative z-10 w-full max-w-6xl space-y-6">
        {/* Flagship Workspace Pulse Header */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-[28px] border border-white/20 bg-white/[0.08] backdrop-blur-2xl px-6 py-4 shadow-xl">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-cyan-300/90">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{currentUser?.role || 'Workspace'} · Live OS</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white mt-0.5">
              {greeting}, {firstName}
            </h1>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/app/leads')}
              className="text-left px-3.5 py-2 rounded-2xl border border-white/15 bg-white/[0.08] hover:bg-white/[0.16] transition-colors"
            >
              <div className="text-[10px] font-semibold uppercase tracking-wide text-white/65">Leads</div>
              <div className="text-base font-extrabold text-white">{pulse ? pulse.leads : '—'}</div>
            </button>
            <button
              type="button"
              onClick={() => navigate('/app/pipeline')}
              className="text-left px-3.5 py-2 rounded-2xl border border-white/15 bg-white/[0.08] hover:bg-white/[0.16] transition-colors"
            >
              <div className="text-[10px] font-semibold uppercase tracking-wide text-white/65">Pipeline</div>
              <div className="text-base font-extrabold text-cyan-300">
                {pulse ? formatCompactCurrency(pulse.pipelineValue) : '—'}
              </div>
            </button>
            <button
              type="button"
              onClick={() => navigate('/app/support')}
              className="text-left px-3.5 py-2 rounded-2xl border border-white/15 bg-white/[0.08] hover:bg-white/[0.16] transition-colors"
            >
              <div className="text-[10px] font-semibold uppercase tracking-wide text-white/65">Open Tickets</div>
              <div className="text-base font-extrabold text-amber-300">{pulse ? pulse.openTickets : '—'}</div>
            </button>
            <button
              type="button"
              onClick={() => navigate('/app/todo')}
              className="text-left px-3.5 py-2 rounded-2xl border border-white/15 bg-white/[0.08] hover:bg-white/[0.16] transition-colors"
            >
              <div className="text-[10px] font-semibold uppercase tracking-wide text-white/65">Open Tasks</div>
              <div className="text-base font-extrabold text-emerald-300">{pulse ? pulse.openTasks : '—'}</div>
            </button>
          </div>
        </header>

        {/* Top Frosted Pill Search & Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (visibleApps.length > 0 && query.trim()) {
                navigate(visibleApps[0].path);
              }
            }}
            className="relative w-full max-w-md"
          >
            <Search className="w-4 h-4 text-white/75 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search apps or press / (Enter to launch)"
              aria-label="Search App Library"
              className="w-full pl-11 pr-10 py-2.5 rounded-full border border-white/25 bg-white/15 backdrop-blur-2xl text-sm text-white placeholder:text-white/70 shadow-lg focus:outline-none focus:ring-2 focus:ring-cyan-300/70"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-white/70 hover:text-white hover:bg-white/15"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOrganizeMode((v) => !v);
                setManageMode(false);
              }}
              className={`px-4 py-2 rounded-full text-xs font-semibold border backdrop-blur-xl transition-all ${
                organizeMode
                  ? 'bg-white text-slate-900 border-white shadow-md'
                  : 'bg-white/15 text-white border-white/25 hover:bg-white/25'
              }`}
            >
              {organizeMode ? 'Done' : 'Organize Home'}
            </button>
            {organizeMode && (
              <button
                type="button"
                onClick={resetLayout}
                className="px-4 py-2 rounded-full text-xs font-semibold border border-white/25 bg-white/15 text-white hover:bg-white/25 backdrop-blur-xl transition-all"
              >
                Reset Layout
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setManageMode((m) => !m);
                  setOrganizeMode(false);
                }}
                className={`px-4 py-2 rounded-full text-xs font-semibold border backdrop-blur-xl transition-all ${
                  manageMode
                    ? 'bg-cyan-400 text-slate-950 border-cyan-300 shadow-md'
                    : 'bg-white/15 text-white border-white/25 hover:bg-white/25'
                }`}
              >
                {manageMode ? 'Done Managing' : 'Manage Apps'}
              </button>
            )}
          </div>
        </div>

        {/* Home Screen / Pinned Dock Dropzone */}
        <section
          aria-label="Home Screen Pinned Apps"
          onDragOver={(e) => {
            e.preventDefault();
            setOverZone('home');
          }}
          onDragLeave={() => setOverZone((z) => (z === 'home' ? null : z))}
          onDrop={(e) => handleDropOnHome(e)}
          className={`rounded-[30px] border backdrop-blur-2xl p-5 transition-all ${
            overZone === 'home'
              ? 'border-cyan-300 bg-white/25 ring-2 ring-cyan-300/50'
              : 'border-white/20 bg-white/10'
          }`}
        >
          <div className="flex items-center justify-between mb-4 px-1">
            <span className="text-xs font-bold tracking-wide uppercase text-white/80">
              Home Screen ({homeApps.length})
            </span>
            <span className="text-[11px] text-white/65">
              Drag apps here from folders below, or drag out to remove
            </span>
          </div>

          {homeApps.length === 0 ? (
            <div className="py-8 text-center text-xs text-white/70 border border-dashed border-white/25 rounded-2xl">
              Drag any app icon from the App Library below to pin it to Home.
            </div>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-4">
              {homeApps.map((app, index) => (
                <div
                  key={`home-${app.id}`}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', app.id);
                    setDragInfo({ appId: app.id, from: 'home' });
                  }}
                  onDragEnd={() => {
                    setDragInfo(null);
                    setOverZone(null);
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDropOnHome(e, index)}
                  className="relative group flex flex-col items-center gap-1.5 text-center cursor-grab active:cursor-grabbing"
                >
                  {organizeMode && (
                    <button
                      type="button"
                      onClick={() => removeFromHome(app.id)}
                      aria-label={`Remove ${app.name} from Home`}
                      className="absolute -top-1.5 -right-1 z-20 w-5 h-5 rounded-full bg-slate-900/90 text-white border border-white/40 flex items-center justify-center hover:bg-rose-500 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    title={app.subtitle}
                    onClick={() => {
                      if (!organizeMode) navigate(app.path);
                    }}
                    className="relative flex flex-col items-center gap-1.5 focus:outline-none"
                  >
                    {!organizeMode && appBadges[app.id] > 0 && (
                      <span className="absolute -top-1.5 -right-1 z-10 min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-md ring-2 ring-[#0f294a]">
                        {appBadges[app.id] > 99 ? '99+' : appBadges[app.id]}
                      </span>
                    )}
                    <div
                      className={`relative overflow-hidden w-16 h-16 rounded-[20px] bg-gradient-to-br ${app.gradient} flex items-center justify-center shadow-[0_10px_22px_-6px_rgba(0,0,0,0.6),0_4px_8px_-2px_rgba(0,0,0,0.4),inset_0_1.5px_1px_rgba(255,255,255,0.45),inset_0_-3px_6px_rgba(0,0,0,0.3)] ring-1 ring-inset ring-white/30 group-hover:-translate-y-1.5 group-hover:scale-105 group-hover:shadow-[0_16px_28px_-6px_rgba(0,0,0,0.65),inset_0_1.5px_1px_rgba(255,255,255,0.55),inset_0_-3px_6px_rgba(0,0,0,0.35)] transition-all duration-200`}
                    >
                      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 via-white/10 to-transparent rounded-t-[19px]" />
                      <div className="relative z-10 drop-shadow-[0_3px_5px_rgba(0,0,0,0.35)]">
                        {app.icon}
                      </div>
                    </div>
                    <span className="text-[11px] leading-tight font-semibold text-white/95 line-clamp-2 max-w-[80px]">
                      {app.name}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* iOS-Style App Library Category Pods */}
        <section
          aria-label="App Library Categories"
          onDragOver={(e) => {
            e.preventDefault();
            if (dragInfo?.from === 'home') setOverZone('library');
          }}
          onDragLeave={() => setOverZone((z) => (z === 'library' ? null : z))}
          onDrop={handleDropOnLibrary}
          className={`rounded-[30px] transition-all ${
            overZone === 'library' ? 'ring-2 ring-rose-300/60 bg-rose-500/10 p-2 -m-2' : ''
          }`}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CATEGORIES.map((category) => {
              const catApps = visibleApps.filter((a) => getEffectiveCategory(a) === category);
              if (catApps.length === 0 && !dragInfo) return null;
              const isOverShell = overZone === category;
              return (
                <div
                  key={category}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (dragInfo) setOverZone(category);
                  }}
                  onDragLeave={(e) => {
                    e.stopPropagation();
                    setOverZone((z) => (z === category ? null : z));
                  }}
                  onDrop={(e) => handleDropOnShell(e, category)}
                  className="flex flex-col items-center gap-2.5"
                >
                  <div
                    className={`w-full rounded-[28px] border backdrop-blur-2xl p-4 shadow-xl transition-all ${
                      isOverShell
                        ? 'border-cyan-300 bg-white/25 ring-2 ring-cyan-300/50'
                        : 'border-white/25 bg-white/15'
                    }`}
                  >
                    <div className="grid grid-cols-2 gap-3.5">
                      {catApps.map((app) => {
                        const enabled = isAppEnabled(app.id);
                        const locked = app.id === 'crm' || app.id === 'settings';
                        const inHome = homeIds.includes(app.id);
                        return (
                          <div
                            key={app.id}
                            draggable={!manageMode}
                            onDragStart={(e) => {
                              e.dataTransfer.setData('text/plain', app.id);
                              setDragInfo({ appId: app.id, from: category });
                            }}
                            onDragEnd={() => {
                              setDragInfo(null);
                              setOverZone(null);
                            }}
                            className={`relative group flex flex-col items-center gap-1.5 text-center ${
                              !manageMode ? 'cursor-grab active:cursor-grabbing' : ''
                            } ${!enabled ? 'opacity-45' : ''}`}
                          >
                            {organizeMode && !inHome && (
                              <button
                                type="button"
                                onClick={() => pinToHome(app.id, undefined, true)}
                                aria-label={`Move ${app.name} out to Home`}
                                className="absolute -top-1.5 right-1 z-20 w-5 h-5 rounded-full bg-cyan-500 text-slate-950 flex items-center justify-center shadow hover:bg-cyan-400"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              title={app.subtitle}
                              onClick={() => {
                                if (manageMode) {
                                  if (!locked && busyApp !== app.id) handleToggleApp(app.id, !enabled);
                                } else {
                                  navigate(app.path);
                                }
                              }}
                              className="relative flex flex-col items-center gap-1.5 focus:outline-none"
                            >
                              {!manageMode && !organizeMode && appBadges[app.id] > 0 && (
                                <span className="absolute -top-1.5 -right-1 z-10 min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-md ring-2 ring-[#0f294a]">
                                  {appBadges[app.id] > 99 ? '99+' : appBadges[app.id]}
                                </span>
                              )}
                              <div
                                className={`relative overflow-hidden w-16 h-16 rounded-[20px] bg-gradient-to-br ${app.gradient} flex items-center justify-center shadow-[0_10px_22px_-6px_rgba(0,0,0,0.6),0_4px_8px_-2px_rgba(0,0,0,0.4),inset_0_1.5px_1px_rgba(255,255,255,0.45),inset_0_-3px_6px_rgba(0,0,0,0.3)] ring-1 ring-inset ring-white/30 group-hover:-translate-y-1.5 group-hover:scale-105 group-hover:shadow-[0_16px_28px_-6px_rgba(0,0,0,0.65),inset_0_1.5px_1px_rgba(255,255,255,0.55),inset_0_-3px_6px_rgba(0,0,0,0.35)] transition-all duration-200`}
                              >
                                <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 via-white/10 to-transparent rounded-t-[19px]" />
                                <div className="relative z-10 drop-shadow-[0_3px_5px_rgba(0,0,0,0.35)]">
                                  {app.icon}
                                </div>
                              </div>
                              <span className="text-[11px] leading-tight font-semibold text-white/95 line-clamp-2 max-w-[82px]">
                                {app.name}
                              </span>
                            </button>
                            {manageMode && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                  locked
                                    ? 'bg-slate-800/80 text-slate-300'
                                    : enabled
                                    ? 'bg-emerald-400/25 text-emerald-200'
                                    : 'bg-rose-400/25 text-rose-200'
                                }`}
                              >
                                {locked ? 'Core' : enabled ? 'Active' : 'Disabled'}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-white/90 tracking-tight">
                    {category}
                  </span>
                </div>
              );
            })}
          </div>

          {visibleApps.length === 0 && (
            <div className="py-10 text-center text-xs text-white/75">
              No internal apps match "{query}".
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
