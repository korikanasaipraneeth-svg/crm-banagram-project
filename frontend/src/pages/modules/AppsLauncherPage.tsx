import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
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

  const visibleApps = useMemo(() => {
    const role = currentUser?.role || '';
    const q = query.trim().toLowerCase();
    return APP_TILES.filter((app) => {
      if (app.roles && !app.roles.includes(role)) return false;
      if (!q) return true;
      return app.name.toLowerCase().includes(q) || app.subtitle.toLowerCase().includes(q);
    });
  }, [currentUser?.role, query]);

  return (
    <div className="min-h-[calc(100vh-8rem)] flex flex-col items-center justify-center py-8 px-4">
      <div className="w-full max-w-4xl rounded-3xl border border-slate-200/80 dark:border-border-dark bg-gradient-to-br from-slate-50 via-white to-slate-100/90 dark:from-[#0B1628] dark:via-[#0F1C2E] dark:to-[#07111F] p-6 sm:p-10 shadow-xl space-y-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <h1 className="text-xl sm:text-2xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight">
            Workspace Apps
          </h1>
          <div className="relative w-full max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search apps (CRM, Sales, Project, Helpdesk...)"
              aria-label="Search workspace apps"
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-border-dark bg-white/90 dark:bg-surface-dark text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue/40"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-6 sm:gap-8">
          {visibleApps.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => navigate(app.path)}
              className="group flex flex-col items-center gap-2.5 text-center focus:outline-none"
            >
              <div
                className={`w-[72px] h-[72px] rounded-2xl bg-gradient-to-br ${app.gradient} flex items-center justify-center shadow-lg shadow-slate-900/10 dark:shadow-black/40 group-hover:-translate-y-1 group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-brand-blue transition-all duration-150`}
              >
                {app.icon}
              </div>
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-brand-blue dark:group-hover:text-cyan-400 transition-colors">
                  {app.name}
                </div>
                <div className="text-[10px] text-slate-400 hidden sm:block">
                  {app.subtitle}
                </div>
              </div>
            </button>
          ))}
        </div>

        {visibleApps.length === 0 && (
          <div className="py-8 text-center text-xs text-slate-500">
            No workspace apps match "{query}".
          </div>
        )}
      </div>
    </div>
  );
};
