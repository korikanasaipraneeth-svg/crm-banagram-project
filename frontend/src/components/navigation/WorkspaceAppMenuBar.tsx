import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutGrid,
  Handshake,
  FileText,
  FolderKanban,
  UserCheck,
} from 'lucide-react';

interface AppMenuGroup {
  id: string;
  appName: string;
  icon: React.ReactNode;
  prefixes: string[];
  links: Array<{ label: string; path: string; allowedRoles?: string[] }>;
}

const APP_MENUS: AppMenuGroup[] = [
  {
    id: 'crm',
    appName: 'CRM',
    icon: <Handshake className="w-3.5 h-3.5 text-cyan-500" />,
    prefixes: ['/app/pipeline', '/app/leads', '/app/customers', '/app/customer-accounts', '/app/customer-360', '/app/workflows', '/app/performance', '/app/whatsapp', '/app/email-marketing'],
    links: [
      { label: 'Pipeline', path: '/app/pipeline' },
      { label: 'Leads', path: '/app/leads' },
      { label: 'Customers', path: '/app/customers' },
      { label: 'WhatsApp', path: '/app/whatsapp' },
      { label: 'Email Marketing', path: '/app/email-marketing' },
      { label: 'Automation', path: '/app/workflows', allowedRoles: ['Platform Admin', 'Organization Admin', 'Department Head', 'Sales Manager'] },
      { label: 'Reporting', path: '/app/performance' },
    ],
  },
  {
    id: 'sales',
    appName: 'Sales & Accounting',
    icon: <FileText className="w-3.5 h-3.5 text-orange-500" />,
    prefixes: ['/app/quotations', '/app/products', '/app/orders', '/app/inventory', '/app/purchase', '/app/subscriptions', '/app/ecommerce'],
    links: [
      { label: 'Quotations', path: '/app/quotations' },
      { label: 'Products', path: '/app/products' },
      { label: 'E-Commerce', path: '/app/ecommerce' },
      { label: 'Subscriptions', path: '/app/subscriptions' },
      { label: 'Orders & Invoices', path: '/app/orders' },
      { label: 'Inventory', path: '/app/inventory' },
      { label: 'Purchase', path: '/app/purchase' },
    ],
  },
  {
    id: 'operations',
    appName: 'Operations',
    icon: <FolderKanban className="w-3.5 h-3.5 text-sky-500" />,
    prefixes: ['/app/projects', '/app/todo', '/app/planning', '/app/calendar', '/app/support', '/app/documents', '/app/doc-signs', '/app/communications'],
    links: [
      { label: 'Projects', path: '/app/projects' },
      { label: 'To-Do', path: '/app/todo' },
      { label: 'Planning', path: '/app/planning' },
      { label: 'Calendar', path: '/app/calendar' },
      { label: 'Helpdesk', path: '/app/support' },
      { label: 'Documents', path: '/app/documents' },
      { label: 'Doc Signs', path: '/app/doc-signs' },
      { label: 'Discuss', path: '/app/communications' },
    ],
  },
  {
    id: 'workspace',
    appName: 'Workspace & HR',
    icon: <UserCheck className="w-3.5 h-3.5 text-fuchsia-500" />,
    prefixes: ['/app/employees', '/app/timesheets', '/app/time-off', '/app/dashboard', '/app/analytics', '/app/ai-command-center', '/app/ai-agents', '/app/rag-knowledge'],
    links: [
      { label: 'Employees', path: '/app/employees', allowedRoles: ['Organization Admin', 'Platform Admin'] },
      { label: 'Timesheets', path: '/app/timesheets' },
      { label: 'Time Off', path: '/app/time-off' },
      { label: 'Dashboard', path: '/app/dashboard' },
      { label: 'Analytics', path: '/app/analytics' },
      { label: 'AI Studio', path: '/app/ai-command-center' },
    ],
  },
];

export const WorkspaceAppMenuBar: React.FC = () => {
  const location = useLocation();
  const { currentUser } = useAuth();
  const activeGroup = APP_MENUS.find((g) =>
    g.prefixes.some((p) => location.pathname.startsWith(p))
  );

  if (!activeGroup) return null;

  const visibleLinks = activeGroup.links.filter(
    (item) => !item.allowedRoles || (currentUser?.role && item.allowedRoles.includes(currentUser.role))
  );

  return (
    <nav
      aria-label={`${activeGroup.appName} module navigation`}
      className="h-11 border-b border-slate-200/80 dark:border-border-dark bg-white/85 dark:bg-[#0B1628]/95 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between gap-4 overflow-x-auto shrink-0 text-xs shadow-2xs"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-white shrink-0 pr-3 border-r border-slate-200 dark:border-slate-700/80">
          {activeGroup.icon}
          <span className="tracking-tight">{activeGroup.appName}</span>
        </div>
        <div className="flex items-center gap-1">
          {visibleLinks.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive ? 'page' : undefined}
                className={`px-3 py-1.5 rounded-full font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-brand-blue text-white shadow-sm shadow-brand-blue/25 dark:bg-cyan-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>

      <Link
        to="/app/apps"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200/80 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/60 text-[11px] font-semibold text-slate-700 hover:text-brand-blue hover:border-brand-blue/40 dark:text-slate-200 dark:hover:text-cyan-300 shrink-0 transition-colors"
      >
        <LayoutGrid className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">All Apps</span>
      </Link>
    </nav>
  );
};
