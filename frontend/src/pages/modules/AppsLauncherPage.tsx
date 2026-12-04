import React, { useEffect, useMemo, useState } from 'react';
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
} from 'lucide-react';

interface AppTile {
  id: string;
  name: string;
  subtitle: string;
  path: string;
  gradient: string;
  icon: React.ReactNode;
  roles?: string[];
}

const APP_TILES: AppTile[] = [
  {
    id: 'crm',
    name: 'CRM',
    subtitle: 'Pipeline & Deals',
    path: '/app/pipeline',
    gradient: 'from-cyan-500 to-blue-600',
    icon: <Handshake className="w-8 h-8 text-white" />,
  },
  {
    id: 'leads',
    name: 'Leads',
    subtitle: 'Prospects & Scoring',
    path: '/app/leads',
    gradient: 'from-indigo-500 to-purple-600',
    icon: <Target className="w-8 h-8 text-white" />,
  },
  {
    id: 'contacts',
    name: 'Contacts',
    subtitle: 'Customers & 360',
    path: '/app/customers',
    gradient: 'from-teal-500 to-emerald-600',
    icon: <Users className="w-8 h-8 text-white" />,
  },
  {
    id: 'sales',
    name: 'Sales',
    subtitle: 'Quotations & Quotes',
    path: '/app/quotations',
    gradient: 'from-orange-500 to-rose-500',
    icon: <FileText className="w-8 h-8 text-white" />,
    roles: ['Platform Admin', 'Organization Admin', 'Department Head', 'Sales Manager', 'Sales Executive', 'Sales Representative'],
  },
  {
    id: 'products',
    name: 'Products',
    subtitle: 'Catalog & SKUs',
    path: '/app/products',
    gradient: 'from-amber-500 to-orange-600',
    icon: <Boxes className="w-8 h-8 text-white" />,
  },
  {
    id: 'inventory',
    name: 'Inventory',
    subtitle: 'Stock & Warehouses',
    path: '/app/inventory',
    gradient: 'from-teal-500 to-cyan-600',
    icon: <PackageCheck className="w-8 h-8 text-white" />,
  },
  {
    id: 'purchase',
    name: 'Purchase',
    subtitle: 'POs & Vendors',
    path: '/app/purchase',
    gradient: 'from-emerald-600 to-green-700',
    icon: <ShoppingCart className="w-8 h-8 text-white" />,
  },
  {
    id: 'accounting',
    name: 'Accounting',
    subtitle: 'Orders & Invoices',
    path: '/app/orders',
    gradient: 'from-fuchsia-500 to-pink-600',
    icon: <CreditCard className="w-8 h-8 text-white" />,
    roles: ['Platform Admin', 'Organization Admin', 'Department Head', 'Sales Manager', 'Sales Executive', 'Sales Representative'],
  },
  {
    id: 'project',
    name: 'Project',
    subtitle: 'Tasks & Delivery',
    path: '/app/projects',
    gradient: 'from-sky-500 to-indigo-600',
    icon: <FolderKanban className="w-8 h-8 text-white" />,
  },
  {
    id: 'timesheets',
    name: 'Timesheets',
    subtitle: 'Hours & Attendance',
    path: '/app/timesheets',
    gradient: 'from-cyan-500 to-sky-600',
    icon: <Clock className="w-8 h-8 text-white" />,
  },
  {
    id: 'timeoff',
    name: 'Time Off',
    subtitle: 'Leave & Approvals',
    path: '/app/time-off',
    gradient: 'from-teal-400 to-emerald-600',
    icon: <Umbrella className="w-8 h-8 text-white" />,
  },
  {
    id: 'helpdesk',
    name: 'Helpdesk',
    subtitle: 'Support & SLA',
    path: '/app/support',
    gradient: 'from-emerald-500 to-teal-600',
    icon: <LifeBuoy className="w-8 h-8 text-white" />,
  },
  {
    id: 'calendar',
    name: 'Calendar',
    subtitle: 'Meetings & Schedule',
    path: '/app/calendar',
    gradient: 'from-rose-500 to-orange-500',
    icon: <Calendar className="w-8 h-8 text-white" />,
  },
  {
    id: 'discuss',
    name: 'Discuss',
    subtitle: 'Communications',
    path: '/app/communications',
    gradient: 'from-amber-400 to-orange-500',
    icon: <MessageSquare className="w-8 h-8 text-white" />,
  },
  {
    id: 'documents',
    name: 'Documents',
    subtitle: 'Files & Contracts',
    path: '/app/documents',
    gradient: 'from-yellow-500 to-amber-600',
    icon: <FolderOpen className="w-8 h-8 text-white" />,
  },
  {
    id: 'employees',
    name: 'Employees',
    subtitle: 'HR Directory & Staff',
    path: '/app/employees',
    gradient: 'from-violet-500 to-fuchsia-600',
    icon: <UserCheck className="w-8 h-8 text-white" />,
  },
  {
    id: 'automation',
    name: 'Automation',
    subtitle: 'Workflows & Rules',
    path: '/app/workflows',
    gradient: 'from-violet-500 to-purple-700',
    icon: <GitBranch className="w-8 h-8 text-white" />,
    roles: ['Platform Admin', 'Organization Admin', 'Department Head', 'Sales Manager'],
  },
  {
    id: 'dashboards',
    name: 'Dashboards',
    subtitle: 'Executive KPIs',
    path: '/app/dashboard',
    gradient: 'from-blue-500 to-indigo-700',
    icon: <LayoutDashboard className="w-8 h-8 text-white" />,
  },
  {
    id: 'ai',
    name: 'AI Studio',
    subtitle: 'Command Center',
    path: '/app/ai-command-center',
    gradient: 'from-purple-600 to-pink-600',
    icon: <Cpu className="w-8 h-8 text-white" />,
  },
  {
    id: 'performance',
    name: 'Reporting',
    subtitle: 'Sales Performance',
    path: '/app/performance',
    gradient: 'from-rose-500 to-red-600',
    icon: <TrendingUp className="w-8 h-8 text-white" />,
  },
  {
    id: 'settings',
    name: 'Settings',
    subtitle: 'Profile & Preferences',
    path: '/app/profile',
    gradient: 'from-slate-600 to-slate-800',
    icon: <Settings className="w-8 h-8 text-white" />,
  },
];

export const AppsLauncherPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [query, setQuery] = useState('');
  const [manageMode, setManageMode] = useState(false);
  const [appState, setAppState] = useState<Record<string, boolean>>({});
  const [busyApp, setBusyApp] = useState<string | null>(null);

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
  }, []);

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
      return app.name.toLowerCase().includes(q) || app.subtitle.toLowerCase().includes(q);
    });
  }, [currentUser?.role, query, manageMode, appState]);

  return (
    <div className="min-h-full flex flex-col items-center justify-center py-10 px-4 bg-gradient-to-br from-[#1b1f32] via-[#171d2f] to-[#111524] text-white">
      <div className="w-full max-w-4xl space-y-10">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 text-center">
          <div className="relative w-full max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search internal apps (CRM, Sales, Employees, Project...)"
              aria-label="Search workspace apps"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/15 bg-white/10 backdrop-blur-md text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/50"
            />
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setManageMode((m) => !m)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                manageMode
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/15'
              }`}
            >
              {manageMode ? 'Done Managing' : 'Manage Apps'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-6 sm:gap-8">
          {visibleApps.map((app) => {
            const enabled = isAppEnabled(app.id);
            const locked = app.id === 'crm' || app.id === 'settings';
            return (
              <div key={app.id} className="flex flex-col items-center gap-2 text-center">
                <button
                  type="button"
                  onClick={() => {
                    if (manageMode) {
                      if (!locked && busyApp !== app.id) handleToggleApp(app.id, !enabled);
                    } else {
                      navigate(app.path);
                    }
                  }}
                  className={`group flex flex-col items-center gap-2.5 text-center focus:outline-none ${
                    !enabled ? 'opacity-45' : ''
                  }`}
                >
                  <div
                    className={`w-[72px] h-[72px] rounded-2xl bg-gradient-to-br ${app.gradient} flex items-center justify-center shadow-xl shadow-black/40 ring-1 ring-white/15 group-hover:-translate-y-1 group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-cyan-400 transition-all duration-150`}
                  >
                    {app.icon}
                  </div>
                  <div className="text-xs font-semibold text-slate-100 group-hover:text-cyan-300 transition-colors">
                    {app.name}
                  </div>
                </button>
                {manageMode && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      locked
                        ? 'bg-slate-700 text-slate-300'
                        : enabled
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {locked ? 'Core' : enabled ? 'Active' : 'Disabled'}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {visibleApps.length === 0 && (
          <div className="py-8 text-center text-xs text-slate-400">
            No internal apps match "{query}".
          </div>
        )}
      </div>
    </div>
  );
};
