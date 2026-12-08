import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { normalizeRole, isCustomerRole } from '../../utils/roleUtils';
import { Link, useLocation } from 'react-router-dom';
import {
  Handshake,
  LayoutDashboard,
  Users,
  Target,
  Briefcase,
  Layers,
  FileText,
  CreditCard,
  MessageSquare,
  LifeBuoy,
  Cpu,
  Bot,
  BookOpen,
  GitBranch,
  ShieldCheck,
  TrendingUp,
  Boxes,
  Building2,
  FolderOpen,
  Settings,
  Database,
  Activity,
  HeartPulse,
  PieChart,
  Lock,
  UserCheck,
  ShoppingCart,
  DollarSign,
  CheckSquare,
  Globe,
  MapPin,
  Bell,
  Sparkles,
  ArrowRightLeft,
  Calendar,
  Scale,
  CheckCircle2,
  RefreshCw,
  LayoutGrid,
  FolderKanban,
  Clock,
  Umbrella,
  MessageCircle,
  Mail,
  Repeat,
  ShoppingBag,
  FileSignature,
  BarChart3,
  CalendarRange
} from 'lucide-react';

interface SidebarItem {
  name: string;
  path: string;
  icon: React.ReactNode;
  roles?: string[]; // If undefined, available to all internal roles
  badge?: string;
  badgeColor?: string;
}

export const RoleSidebar: React.FC = () => {
  const { currentUser, isCustomer } = useAuth();
  const location = useLocation();

  // Navigation schema filtered by role permissions
  const internalNavSections: { title: string; items: SidebarItem[] }[] = [
    {
      title: 'Overview',
      items: [
        {
          name: 'Workspace Apps',
          path: '/app/apps',
          icon: <LayoutGrid className="w-4 h-4 text-brand-blue" />,
        },
        {
          name: 'Dashboard',
          path: '/app/dashboard',
          icon: <LayoutDashboard className="w-4 h-4" />,
        },
        {
          name: 'Projects & Tasks',
          path: '/app/projects',
          icon: <FolderKanban className="w-4 h-4 text-sky-500" />,
        },
        {
          name: 'To-Do List',
          path: '/app/todo',
          icon: <CheckSquare className="w-4 h-4 text-indigo-500" />,
        },
        {
          name: 'Planning',
          path: '/app/planning',
          icon: <CalendarRange className="w-4 h-4 text-teal-500" />,
        },
        {
          name: 'Analytics',
          path: '/app/analytics',
          icon: <BarChart3 className="w-4 h-4 text-violet-500" />,
        },
        {
          name: 'WhatsApp',
          path: '/app/whatsapp',
          icon: <MessageCircle className="w-4 h-4 text-emerald-500" />,
        },
        {
          name: 'Email Marketing',
          path: '/app/email-marketing',
          icon: <Mail className="w-4 h-4 text-pink-500" />,
        },
        {
          name: 'Subscriptions',
          path: '/app/subscriptions',
          icon: <Repeat className="w-4 h-4 text-blue-500" />,
        },
        {
          name: 'E-Commerce',
          path: '/app/ecommerce',
          icon: <ShoppingBag className="w-4 h-4 text-amber-500" />,
        },
        {
          name: 'Doc Signs',
          path: '/app/doc-signs',
          icon: <FileSignature className="w-4 h-4 text-sky-500" />,
        },
        {
          name: 'Calendar',
          path: '/app/calendar',
          icon: <Calendar className="w-4 h-4 text-rose-500" />,
        },
        {
          name: 'Employees (HR)',
          path: '/app/employees',
          icon: <UserCheck className="w-4 h-4 text-fuchsia-500" />,
          roles: ['Platform Admin', 'Organization Admin', 'Department Head', 'Regional Manager', 'Sales Manager', 'Team Lead'],
        },
        {
          name: 'Timesheets',
          path: '/app/timesheets',
          icon: <Clock className="w-4 h-4 text-cyan-500" />,
        },
        {
          name: 'Time Off',
          path: '/app/time-off',
          icon: <Umbrella className="w-4 h-4 text-emerald-500" />,
        },
        {
          name: 'Inventory & Stock',
          path: '/app/inventory',
          icon: <Boxes className="w-4 h-4 text-teal-500" />,
        },
        {
          name: 'Purchase & Vendors',
          path: '/app/purchase',
          icon: <ShoppingCart className="w-4 h-4 text-emerald-500" />,
        },
        {
          name: 'AI Command Center',
          path: '/app/ai-command-center',
          icon: <Cpu className="w-4 h-4 text-brand-purple dark:text-cyan-400" />,
          badge: 'AI',
          badgeColor: 'bg-purple-500/20 text-purple-600 dark:text-cyan-300',
        },
        {
          name: 'Daily Performance',
          path: '/app/performance',
          icon: <TrendingUp className="w-4 h-4 text-emerald-500" />,
          roles: ['Sales Executive', 'Business Development Executive', 'Team Lead', 'Sales Manager', 'Department Head', 'Regional Manager'],
        },
      ],
    },
    {
      title: 'CRM Lifecycle',
      items: [
        {
          name: 'Lead Management',
          path: '/app/leads',
          icon: <Target className="w-4 h-4" />,
          roles: ['Business Development Executive', 'Sales Executive', 'Team Lead', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin'],
        },
        {
          name: 'Customers & 360°',
          path: '/app/customers',
          icon: <Users className="w-4 h-4" />,
          roles: ['Sales Executive', 'Team Lead', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin'],
        },
        {
          name: 'Pipeline & Deals',
          path: '/app/pipeline',
          icon: <Briefcase className="w-4 h-4" />,
          roles: ['Sales Executive', 'Team Lead', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin'],
        },
        {
          name: 'Quotations & Proposals',
          path: '/app/quotations',
          icon: <FileText className="w-4 h-4" />,
          roles: ['Sales Executive', 'Sales Manager', 'Department Head', 'Organization Admin'],
        },
        {
          name: 'Orders & Billing',
          path: '/app/orders',
          icon: <CreditCard className="w-4 h-4" />,
          roles: ['Sales Executive', 'Sales Manager', 'Department Head', 'Organization Admin'],
        },
        {
          name: 'Product Catalog',
          path: '/app/products',
          icon: <Boxes className="w-4 h-4" />,
          roles: ['Sales Executive', 'Team Lead', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin'],
        },
      ],
    },
    {
      title: 'Engagement & Support',
      items: [
        {
          name: 'Omnichannel Context',
          path: '/app/communications',
          icon: <MessageSquare className="w-4 h-4" />,
          roles: ['Sales Executive', 'Team Lead', 'Sales Manager', 'Organization Admin'],
        },
        {
          name: 'Support Tickets',
          path: '/app/support',
          icon: <LifeBuoy className="w-4 h-4" />,
          roles: ['Sales Executive', 'Team Lead', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin'],
        },
        {
          name: 'Documents Repository',
          path: '/app/documents',
          icon: <FolderOpen className="w-4 h-4" />,
          roles: ['Sales Executive', 'Team Lead', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin'],
        },
      ],
    },
    {
      title: 'AI & Intelligence',
      items: [
        {
          name: 'Autonomous AI Agents',
          path: '/app/ai-agents',
          icon: <Bot className="w-4 h-4 text-cyan-500" />,
          badge: 'HITL',
          badgeColor: 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300',
          roles: ['Sales Executive', 'Team Lead', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin'],
        },
        {
          name: 'RAG Knowledge Base',
          path: '/app/rag-knowledge',
          icon: <BookOpen className="w-4 h-4 text-brand-gold" />,
          roles: ['Sales Executive', 'Team Lead', 'Sales Manager', 'Regional Manager', 'Department Head', 'Organization Admin'],
        },
        {
          name: 'Workflow Automation',
          path: '/app/workflows',
          icon: <GitBranch className="w-4 h-4" />,
          roles: ['Organization Admin', 'Sales Manager'],
        },
      ],
    },
    {
      title: 'Governance & Security',
      items: [
        {
          name: 'Audit Trail & Compliance',
          path: '/app/audit-logs',
          icon: <ShieldCheck className="w-4 h-4" />,
          roles: ['Organization Admin', 'Department Head'],
        },
      ],
    },
  ];

  const platformAdminNavSections: { title: string; items: SidebarItem[] }[] = [
    {
      title: 'PLATFORM ADMIN',
      items: [
        {
          name: 'Application Overview',
          path: '/app/dashboard',
          icon: <LayoutDashboard className="w-4 h-4" />,
        }
      ]
    },
    {
      title: 'Application',
      items: [
        {
          name: 'Application Functionality',
          path: '/app/platform/application-functionality',
          icon: <Layers className="w-4 h-4" />,
        },
        {
          name: 'Application Creator',
          path: '/app/platform/application-creator',
          icon: <Boxes className="w-4 h-4" />,
        },
        {
          name: 'System Configuration',
          path: '/app/platform/settings',
          icon: <Settings className="w-4 h-4" />,
        },
        {
          name: 'CRM Custom Fields',
          path: '/app/platform/crm-configuration',
          icon: <Database className="w-4 h-4 text-cyan-400" />,
        },
      ]
    },
    {
      title: 'Organizations',
      items: [
        {
          name: 'Organization Flow',
          path: '/app/organizations',
          icon: <Building2 className="w-4 h-4 text-brand-gold" />,
        },
      ]
    },
    {
      title: 'Support',
      items: [
        {
          name: 'Tickets Raised',
          path: '/app/platform/tickets',
          icon: <LifeBuoy className="w-4 h-4" />,
        }
      ]
    },
    {
      title: 'Access & Security',
      items: [
        {
          name: 'Permissions',
          path: '/app/platform/permissions',
          icon: <ShieldCheck className="w-4 h-4" />,
        },
        {
          name: 'Security & Auth',
          path: '/app/platform/security',
          icon: <Lock className="w-4 h-4" />,
        }
      ]
    },
    {
      title: 'Infrastructure',
      items: [
        {
          name: 'Backend Connection',
          path: '/app/platform/backend',
          icon: <Database className="w-4 h-4" />,
        },
        {
          name: 'AI Connection',
          path: '/app/platform/ai',
          icon: <Cpu className="w-4 h-4 text-cyan-400" />,
        },
        {
          name: 'Real-Time Monitoring',
          path: '/app/platform/realtime',
          icon: <Activity className="w-4 h-4 text-emerald-400" />,
        },
        {
          name: 'Application Health',
          path: '/app/platform/health',
          icon: <HeartPulse className="w-4 h-4 text-rose-400" />,
        }
      ]
    },
    {
      title: 'Monitoring',
      items: [
        {
          name: 'Audit & Activity',
          path: '/app/audit-logs',
          icon: <FileText className="w-4 h-4" />,
        },
        {
          name: 'Reports & Analytics',
          path: '/app/platform/reports',
          icon: <PieChart className="w-4 h-4" />,
        }
      ]
    }
  ];

  // Specific portal items for Organization Admin (14 Primary Modules)
  const orgAdminNavSections: { title: string; items: SidebarItem[] }[] = [
    {
      title: 'Dashboard',
      items: [
        {
          name: 'Organization Dashboard',
          path: '/app/dashboard',
          icon: <LayoutDashboard className="w-4 h-4" />,
        },
      ],
    },
    {
      title: 'Workforce',
      items: [
        {
          name: 'Employee & Workforce',
          path: '/app/org/workforce',
          icon: <Users className="w-4 h-4" />,
        },
      ],
    },
    {
      title: 'Access',
      items: [
        {
          name: 'Roles & Permissions',
          path: '/app/org/permissions',
          icon: <ShieldCheck className="w-4 h-4" />,
        },
        {
          name: 'CRM Custom Fields',
          path: '/app/org/crm-configuration',
          icon: <Database className="w-4 h-4 text-cyan-400" />,
        },
      ],
    },
    {
      title: 'CRM',
      items: [
        {
          name: 'Customer Dashboard',
          path: '/app/org/customers',
          icon: <UserCheck className="w-4 h-4 text-cyan-400" />,
        },
        {
          name: 'Leads & Sales',
          path: '/app/org/leads-sales',
          icon: <Target className="w-4 h-4 text-brand-gold" />,
        },
      ],
    },
    {
      title: 'Operations',
      items: [
        {
          name: 'Tasks & Workflow',
          path: '/app/org/tasks-workflows',
          icon: <GitBranch className="w-4 h-4" />,
        },
        {
          name: 'Products & Categories',
          path: '/app/org/products',
          icon: <Boxes className="w-4 h-4" />,
        },
        {
          name: 'Orders & Purchases',
          path: '/app/org/orders',
          icon: <ShoppingCart className="w-4 h-4 text-blue-400" />,
        },
      ],
    },
    {
      title: 'Finance',
      items: [
        {
          name: 'Billing & Finance',
          path: '/app/org/finance',
          icon: <CreditCard className="w-4 h-4" />,
        },
        {
          name: 'Profit & Commission',
          path: '/app/org/profit-commission',
          icon: <TrendingUp className="w-4 h-4 text-emerald-400" />,
        },
      ],
    },
    {
      title: 'Support',
      items: [
        {
          name: 'Support & Tickets',
          path: '/app/org/support',
          icon: <LifeBuoy className="w-4 h-4" />,
        },
      ],
    },
    {
      title: 'Analytics',
      items: [
        {
          name: 'Reports & Analytics',
          path: '/app/org/reports',
          icon: <PieChart className="w-4 h-4 text-cyan-400" />,
        },
      ],
    },
    {
      title: 'Monitoring',
      items: [
        {
          name: 'Real-Time & Activity',
          path: '/app/org/realtime',
          icon: <Activity className="w-4 h-4 text-emerald-400" />,
        },
      ],
    },
    {
      title: 'Data',
      items: [
        {
          name: 'Data & Documents',
          path: '/app/org/documents',
          icon: <FolderOpen className="w-4 h-4 text-amber-400" />,
        },
      ],
    },
  ];

  // Specific portal items for Department Manager / Department Admin (Section 32 of Master Prompt)
  const departmentNavSections: { title: string; items: SidebarItem[] }[] = [
    {
      title: 'Dashboard',
      items: [
        {
          name: 'Department Dashboard',
          path: '/app/dashboard',
          icon: <LayoutDashboard className="w-4 h-4" />,
        },
      ],
    },
    {
      title: 'Workforce',
      items: [
        {
          name: 'Employee Management',
          path: '/app/department/employees',
          icon: <Users className="w-4 h-4" />,
        },
        {
          name: 'Team Hierarchy',
          path: '/app/department/hierarchy',
          icon: <GitBranch className="w-4 h-4 text-cyan-400" />,
        },
        {
          name: 'Attendance & Workforce',
          path: '/app/department/attendance',
          icon: <UserCheck className="w-4 h-4 text-emerald-400" />,
        },
      ],
    },
    {
      title: 'Operations',
      items: [
        {
          name: 'Work Assignment',
          path: '/app/department/assignments',
          icon: <CheckSquare className="w-4 h-4 text-brand-gold" />,
        },
        {
          name: 'Task & Activity',
          path: '/app/department/tasks',
          icon: <Layers className="w-4 h-4" />,
        },
      ],
    },
    {
      title: 'CRM',
      items: [
        {
          name: 'Lead & Sales',
          path: '/app/department/leads-sales',
          icon: <Target className="w-4 h-4 text-brand-gold" />,
        },
        {
          name: 'Customer Management',
          path: '/app/department/customers',
          icon: <Briefcase className="w-4 h-4 text-cyan-400" />,
        },
      ],
    },
    {
      title: 'Commerce',
      items: [
        {
          name: 'Orders & Products',
          path: '/app/department/orders-products',
          icon: <ShoppingCart className="w-4 h-4 text-blue-400" />,
        },
      ],
    },
    {
      title: 'Performance',
      items: [
        {
          name: 'Performance & Targets',
          path: '/app/department/performance',
          icon: <TrendingUp className="w-4 h-4 text-emerald-400" />,
        },
      ],
    },
    {
      title: 'Support',
      items: [
        {
          name: 'Tickets & Support',
          path: '/app/department/support',
          icon: <LifeBuoy className="w-4 h-4 text-rose-400" />,
        },
      ],
    },
    {
      title: 'Finance',
      items: [
        {
          name: 'Department Finance',
          path: '/app/department/finance',
          icon: <DollarSign className="w-4 h-4 text-emerald-400" />,
        },
      ],
    },
    {
      title: 'Analytics',
      items: [
        {
          name: 'Reports & Analytics',
          path: '/app/department/reports',
          icon: <PieChart className="w-4 h-4 text-cyan-400" />,
        },
      ],
    },
    {
      title: 'Data',
      items: [
        {
          name: 'Documents & Data',
          path: '/app/department/documents',
          icon: <FolderOpen className="w-4 h-4 text-amber-400" />,
        },
      ],
    },
    {
      title: 'Monitoring',
      items: [
        {
          name: 'Audit & Activity Logs',
          path: '/app/department/audit',
          icon: <Activity className="w-4 h-4 text-purple-400" />,
        },
      ],
    },
  ];

  // Enterprise Customer Account Navigation (Section 7 of Master Prompt)
      const customerAccountNavSections: { title: string; items: SidebarItem[] }[] = [
    {
      title: 'Portal Overview',
      items: [
        {
          name: 'Dashboard',
          path: '/app/dashboard?tab=overview',
          icon: <LayoutDashboard className="w-4 h-4 text-brand-blue" />,
        }
      ],
    },
    {
      title: 'Commercial',
      items: [
        {
          name: 'Products & Subscriptions',
          path: '/app/dashboard?tab=products',
          icon: <Boxes className="w-4 h-4 text-emerald-400" />,
        },
          {
            name: 'Negotiations & Contracts',
            path: '/app/dashboard?tab=contracts',
            icon: <Handshake className="w-4 h-4 text-brand-gold" />,
          },
        {
          name: 'Orders & Invoices',
          path: '/app/dashboard?tab=orders',
          icon: <CreditCard className="w-4 h-4 text-purple-400" />,
        },
      ],
    },
    {
      title: 'Support & Success',
      items: [
        {
          name: 'Support Tickets',
          path: '/app/dashboard?tab=tickets',
          icon: <LifeBuoy className="w-4 h-4 text-brand-gold" />,
        },
        {
          name: 'Account Profile',
          path: '/app/dashboard?tab=profile',
          icon: <Building2 className="w-4 h-4 text-cyan-400" />,
        },
        {
          name: 'Activities & Tasks',
          path: '/app/dashboard?tab=activities',
          icon: <CheckSquare className="w-4 h-4 text-amber-400" />,
        },
      ],
    }
  ];

  // Specific navigation items for Regional Manager (Section 5 of Master Prompt)
  const regionalNavSections: { title: string; items: SidebarItem[] }[] = [
    {
      title: 'Overview',
      items: [
        {
          name: 'Regional Overview',
          path: '/app/dashboard',
          icon: <LayoutDashboard className="w-4 h-4" />,
        },
      ],
    },
    {
      title: 'Business',
      items: [
        {
          name: 'Sales & Customers',
          path: '/app/regional/sales-customers',
          icon: <Briefcase className="w-4 h-4" />,
        },
        {
          name: 'Customer & Market Intel',
          path: '/app/regional/customer-intelligence',
          icon: <TrendingUp className="w-4 h-4 text-emerald-400" />,
        },
        {
          name: 'Branches & Territories',
          path: '/app/regional/branches-territories',
          icon: <Building2 className="w-4 h-4 text-cyan-400" />,
        },
        {
          name: 'Regional Targets & Planning',
          path: '/app/regional/targets-planning',
          icon: <Target className="w-4 h-4 text-brand-gold" />,
        },
      ],
    },
    {
      title: 'Workforce',
      items: [
        {
          name: 'Teams & Performance',
          path: '/app/regional/teams-performance',
          icon: <Users className="w-4 h-4" />,
        },
        {
          name: 'Resource & Workforce',
          path: '/app/regional/workforce',
          icon: <ArrowRightLeft className="w-4 h-4 text-purple-400" />,
        },
      ],
    },
    {
      title: 'Operations',
      items: [
        {
          name: 'Tickets & Support',
          path: '/app/regional/tickets-support',
          icon: <LifeBuoy className="w-4 h-4" />,
        },
        {
          name: 'Approvals & Escalations',
          path: '/app/regional/approvals-escalations',
          icon: <CheckSquare className="w-4 h-4 text-brand-gold" />,
        },
        {
          name: 'Regional Operations',
          path: '/app/regional/operations',
          icon: <Layers className="w-4 h-4 text-cyan-400" />,
        },
      ],
    },
    {
      title: 'Intelligence',
      items: [
        {
          name: 'Reports & Analytics',
          path: '/app/regional/reports',
          icon: <PieChart className="w-4 h-4 text-cyan-400" />,
        },
        {
          name: 'AI Insights',
          path: '/app/regional/ai-insights',
          icon: <Sparkles className="w-4 h-4 text-purple-400" />,
          badge: 'AI',
          badgeColor: 'bg-purple-500/20 text-purple-600 dark:text-cyan-300',
        },
      ],
    },
    {
      title: 'Activity',
      items: [
        {
          name: 'Notifications',
          path: '/app/regional/notifications',
          icon: <Bell className="w-4 h-4 text-amber-400" />,
        },
        {
          name: 'Regional Activity & Audit',
          path: '/app/regional/audit',
          icon: <Activity className="w-4 h-4 text-emerald-400" />,
        },
      ],
    },
    {
      title: 'Administration',
      items: [
        {
          name: 'Administration',
          path: '/app/regional/administration',
          icon: <ShieldCheck className="w-4 h-4 text-purple-400" />,
        },
      ],
    },
  ];

  const salesNavSections: { title: string; items: SidebarItem[] }[] = [
    {
      title: 'OVERVIEW',
      items: [
        {
          name: 'Sales Dashboard',
          path: '/app/sales/dashboard',
          icon: <LayoutDashboard className="w-4 h-4" />,
        },
      ],
    },
    {
      title: 'SALES',
      items: [
        {
          name: 'Lead Management',
          path: '/app/sales/leads',
          icon: <Target className="w-4 h-4" />,
        },
        {
          name: 'Opportunity Management',
          path: '/app/sales/opportunities',
          icon: <TrendingUp className="w-4 h-4 text-emerald-400" />,
        },
        {
          name: 'Deal Management',
          path: '/app/sales/deals',
          icon: <Briefcase className="w-4 h-4 text-brand-blue" />,
        },
        {
          name: 'Customer Management',
          path: '/app/sales/customers',
          icon: <Users className="w-4 h-4" />,
        },
        {
          name: 'Pipeline Management',
          path: '/app/sales/pipeline',
          icon: <Layers className="w-4 h-4 text-cyan-400" />,
        },
        {
          name: 'Quotation Management',
          path: '/app/sales/quotations',
          icon: <FileText className="w-4 h-4" />,
        },
      ],
    },
    {
      title: 'TEAM',
      items: [
        {
          name: 'Sales Team Management',
          path: '/app/sales/teams',
          icon: <UserCheck className="w-4 h-4" />,
        },
        {
          name: 'Target Management',
          path: '/app/sales/targets',
          icon: <Target className="w-4 h-4 text-amber-400" />,
        },
        {
          name: 'Performance Management',
          path: '/app/sales/performance',
          icon: <TrendingUp className="w-4 h-4 text-purple-400" />,
        },
        {
          name: 'Follow-up Management',
          path: '/app/sales/followups',
          icon: <CheckSquare className="w-4 h-4" />,
        },
      ],
    },
    {
      title: 'OPERATIONS',
      items: [
        {
          name: 'Approval Management',
          path: '/app/sales/approvals',
          icon: <ShieldCheck className="w-4 h-4 text-brand-gold" />,
        },
        {
          name: 'Escalation Management',
          path: '/app/sales/escalations',
          icon: <Activity className="w-4 h-4 text-rose-400" />,
        },
      ],
    },
    {
      title: 'ANALYTICS',
      items: [
        {
          name: 'Sales Reports',
          path: '/app/sales/reports',
          icon: <PieChart className="w-4 h-4" />,
        },
        {
          name: 'Forecasting',
          path: '/app/sales/forecasting',
          icon: <DollarSign className="w-4 h-4 text-emerald-400" />,
        },
        {
          name: 'AI Sales Insights',
          path: '/app/sales/ai-insights',
          icon: <Sparkles className="w-4 h-4 text-purple-400" />,
          badge: 'AI',
          badgeColor: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
        },
      ],
    },
    {
      title: 'COMMUNICATION',
      items: [
        {
          name: 'Notifications',
          path: '/app/sales/notifications',
          icon: <Bell className="w-4 h-4 text-amber-400" />,
        },
        {
          name: 'Activity Monitoring',
          path: '/app/sales/activities',
          icon: <Activity className="w-4 h-4 text-emerald-400" />,
        },
      ],
    },
    {
      title: 'ADMINISTRATION',
      items: [
        {
          name: 'Permission Management',
          path: '/app/sales/permissions',
          icon: <Lock className="w-4 h-4" />,
        },
        {
          name: 'Audit History',
          path: '/app/sales/audit',
          icon: <ShieldCheck className="w-4 h-4 text-cyan-400" />,
        },
      ],
    },
  ];

  // Specific portal items for Team Lead / Team Manager (15 Sections organized in 7 groups)
  const teamLeadNavSections: { title: string; items: SidebarItem[] }[] = [
    {
      title: 'CORE SQUAD OPERATIONS',
      items: [
        {
          name: 'Team Overview',
          path: '/app/team/overview',
          icon: <LayoutDashboard className="w-4 h-4" />,
        },
        {
          name: 'Work & Tasks',
          path: '/app/team/tasks',
          icon: <CheckSquare className="w-4 h-4 text-brand-gold" />,
        },
        {
          name: 'Work Assignment',
          path: '/app/team/work-assignment',
          icon: <Scale className="w-4 h-4 text-cyan-400" />,
        },
      ],
    },
    {
      title: 'PIPELINE & CLIENT OPS',
      items: [
        {
          name: 'Leads & Opportunities',
          path: '/app/team/leads',
          icon: <Briefcase className="w-4 h-4" />,
        },
        {
          name: 'Customers & Follow-ups',
          path: '/app/team/customers',
          icon: <Users className="w-4 h-4 text-emerald-400" />,
        },
      ],
    },
    {
      title: 'PERFORMANCE & AI INTEL',
      items: [
        {
          name: 'Performance & Targets',
          path: '/app/team/performance',
          icon: <TrendingUp className="w-4 h-4 text-brand-gold" />,
        },
        {
          name: 'Reports & Analytics',
          path: '/app/team/reports',
          icon: <PieChart className="w-4 h-4 text-cyan-400" />,
        },
        {
          name: 'AI Insights',
          path: '/app/team/ai-insights',
          icon: <Sparkles className="w-4 h-4 text-purple-400" />,
          badge: 'AI',
          badgeColor: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
        },
      ],
    },
    {
      title: 'SCHEDULE & COORDINATION',
      items: [
        {
          name: 'Team Calendar',
          path: '/app/team/calendar',
          icon: <Calendar className="w-4 h-4 text-purple-400" />,
        },
        {
          name: 'Communication Hub',
          path: '/app/team/communication',
          icon: <MessageSquare className="w-4 h-4 text-brand-blue" />,
        },
      ],
    },
    {
      title: 'GOVERNANCE & ESCALATIONS',
      items: [
        {
          name: 'Tickets & Escalations',
          path: '/app/team/tickets',
          icon: <LifeBuoy className="w-4 h-4 text-rose-400" />,
        },
        {
          name: 'Approvals & Requests',
          path: '/app/team/approvals',
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
        },
      ],
    },
    {
      title: 'COLLABORATION & ALERTS',
      items: [
        {
          name: 'Notifications',
          path: '/app/team/notifications',
          icon: <Bell className="w-4 h-4 text-amber-400" />,
        },
        {
          name: 'Activity & Audit',
          path: '/app/team/audit',
          icon: <Activity className="w-4 h-4 text-emerald-400" />,
        },
      ],
    },
    {
      title: 'KNOWLEDGE & RESOURCES',
      items: [
        {
          name: 'Resources & Documents',
          path: '/app/team/documents',
          icon: <FolderOpen className="w-4 h-4 text-amber-400" />,
        },
      ],
    },
  ];

  const salesExecutiveNavSections: { title: string; items: SidebarItem[] }[] = [
    {
      title: 'CORE SALES DESK',
      items: [
        {
          name: 'My Sales Overview',
          path: '/app/dashboard',
          icon: <LayoutDashboard className="w-4 h-4 text-brand-blue" />,
        },
        {
          name: 'My Calendar & Schedule',
          path: '/app/executive/calendar',
          icon: <Calendar className="w-4 h-4 text-emerald-400" />,
        },
        {
          name: 'Notifications',
          path: '/app/executive/notifications',
          icon: <Bell className="w-4 h-4 text-amber-400" />,
        },
      ],
    },
    {
      title: 'LEAD & CONVERSION DESK',
      items: [
        {
          name: 'My Leads',
          path: '/app/executive/leads',
          icon: <Target className="w-4 h-4 text-rose-400" />,
        },
        {
          name: 'Contact Management',
          path: '/app/executive/contacts',
          icon: <Users className="w-4 h-4 text-cyan-400" />,
        },
      ],
    },
    {
      title: 'PIPELINE & REVENUE DESK',
      items: [
        {
          name: 'My Sales Pipeline',
          path: '/app/executive/pipeline',
          icon: <Layers className="w-4 h-4 text-purple-400" />,
        },
        {
          name: 'My Opportunities & Deals',
          path: '/app/executive/deals',
          icon: <Briefcase className="w-4 h-4 text-brand-gold" />,
        },
        {
          name: 'Quotation / Proposal',
          path: '/app/executive/quotations',
          icon: <FileText className="w-4 h-4 text-emerald-400" />,
        },
      ],
    },
    {
      title: 'CUSTOMER EXECUTION DESK',
      items: [
        {
          name: 'My Customers',
          path: '/app/executive/customers',
          icon: <Building2 className="w-4 h-4 text-brand-blue" />,
        },
        {
          name: 'My Follow-ups & Tasks',
          path: '/app/executive/tasks',
          icon: <CheckSquare className="w-4 h-4 text-emerald-400" />,
        },
        {
          name: 'Tickets & Support',
          path: '/app/executive/tickets',
          icon: <LifeBuoy className="w-4 h-4 text-rose-400" />,
        },
      ],
    },
    {
      title: 'SALES ACTIVITY & OUTREACH',
      items: [
        {
          name: 'Sales Activities',
          path: '/app/executive/activities',
          icon: <Activity className="w-4 h-4 text-emerald-400" />,
        },
        {
          name: 'Communication',
          path: '/app/executive/communication',
          icon: <MessageSquare className="w-4 h-4 text-cyan-400" />,
        },
        {
          name: 'Activity History',
          path: '/app/executive/history',
          icon: <TrendingUp className="w-4 h-4 text-amber-400" />,
        },
      ],
    },
    {
      title: 'INTELLIGENCE & PERFORMANCE',
      items: [
        {
          name: 'AI Sales Assistant',
          path: '/app/executive/ai-assistant',
          icon: <Bot className="w-4 h-4 text-brand-purple dark:text-cyan-400" />,
          badge: 'AI',
          badgeColor: 'bg-purple-500/20 text-purple-300',
        },
        {
          name: 'Reports',
          path: '/app/executive/reports',
          icon: <PieChart className="w-4 h-4 text-emerald-400" />,
        },
        {
          name: 'My Performance & Analytics',
          path: '/app/executive/performance',
          icon: <TrendingUp className="w-4 h-4 text-brand-gold" />,
        },
      ],
    },
    {
      title: 'GOVERNANCE & ACCESS',
      items: [
        {
          name: 'Documents & Attachments',
          path: '/app/executive/documents',
          icon: <FolderOpen className="w-4 h-4 text-amber-400" />,
        },
        {
          name: 'Profile & Availability',
          path: '/app/executive/profile',
          icon: <UserCheck className="w-4 h-4 text-cyan-400" />,
        },
        {
          name: 'Permission Access',
          path: '/app/executive/permissions',
          icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />,
        },
      ],
    },
  ];

  const normalizedRole = normalizeRole(currentUser?.role);
  const isCustomerScope = isCustomer || isCustomerRole(currentUser?.role);

  const sections = isCustomerScope 
    ? customerAccountNavSections 
    : (normalizedRole === 'Platform Admin'
        ? platformAdminNavSections 
        : (normalizedRole === 'Organization Admin'
            ? orgAdminNavSections
            : (normalizedRole === 'Department Head'
                ? departmentNavSections
                : (normalizedRole === 'Regional Manager'
                    ? regionalNavSections
                    : (normalizedRole === 'Sales Manager'
                        ? salesNavSections
                        : (normalizedRole === 'Team Lead'
                            ? teamLeadNavSections
                            : (normalizedRole === 'Sales Executive' || normalizedRole === 'Business Development Executive'
                                ? salesExecutiveNavSections
                                : internalNavSections)))))));

  return (
    <aside className="w-64 h-full flex flex-col border-r border-slate-200/80 dark:border-border-dark bg-[#0B1F3A] dark:bg-[#07111F] text-slate-300 select-none z-20 overflow-hidden">
      {/* Brand Header */}
      <div className="h-[68px] px-3 py-2 flex items-center justify-center border-b border-white/10 shrink-0">
        <Link
          to="/"
          className="flex h-full w-full items-center justify-center rounded-xl bg-slate-100/95 dark:bg-slate-200/90 px-2.5 py-1 shadow-sm ring-1 ring-white/20 dark:ring-slate-700/60 transition-all hover:shadow-md"
          title={isCustomer ? 'HRX Tech Solutions — Client Portal' : 'HRX Tech Solutions — Enterprise CRM'}
        >
          <picture className="flex h-full w-full items-center justify-center">
            <source srcSet="/hrx-logo.webp" type="image/webp" />
            <img
              src="/hrx-logo.png"
              alt="HRX Tech Solutions"
              width={320}
              height={109}
              decoding="async"
              className="h-full w-auto max-w-full object-contain"
            />
          </picture>
        </Link>
      </div>

      {/* Scrollable Nav Items */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-4 custom-scrollbar">
        {sections.map((section, idx) => {
          const allowedItems = section.items.filter(item => {
            if (!item.roles) return true;
            return currentUser && item.roles.includes(currentUser.role);
          });

          if (allowedItems.length === 0) return null;

          return (
            <div key={idx}>
              <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {section.title}
              </div>
              <div className="space-y-0.5">
                {allowedItems.map(item => {
                  const fullPath = location.pathname + location.search;
                  const isActive = item.path.includes('?')
                    ? fullPath === item.path
                    : location.pathname === item.path && !location.search;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-brand-blue text-white shadow-md font-semibold'
                          : 'text-slate-300 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={isActive ? 'text-white [&_svg]:text-white' : 'text-slate-400'}>
                          {item.icon}
                        </span>
                        <span>{item.name}</span>
                      </div>
                      {item.badge && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold uppercase ${item.badgeColor || 'bg-white/10 text-white'}`}>
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Role Context Footer - Permanently Docked & Never Cut Off */}
      <Link 
        to="/app/profile" 
        className="shrink-0 block p-3.5 border-t border-white/10 bg-black/25 hover:bg-black/35 transition-colors cursor-pointer text-xs group"
        title="View User Profile & Active Permissions"
      >
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] text-slate-400 uppercase font-semibold group-hover:text-white transition-colors">Active Scope</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-emerald-400/20" title="Connected" />
        </div>
        <div className="text-white font-semibold truncate text-xs flex justify-between items-center gap-2">
          <span className="truncate">{currentUser?.name || currentUser?.role}</span>
          <div className="w-6 h-6 rounded-full overflow-hidden bg-slate-700 flex items-center justify-center shrink-0 border border-slate-600">
            {currentUser?.profilePicture ? (
              <img src={currentUser.profilePicture} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <span className="text-[9px] font-bold">{currentUser?.name?.charAt(0) || 'U'}</span>
            )}
          </div>
        </div>
        <div className="text-[11px] text-brand-gold font-mono truncate mt-1" title={`${currentUser?.role} - ${currentUser?.organizationName || 'Acme Global'}`}>
          {currentUser?.role} - {currentUser?.organizationName || 'Acme Global'}
        </div>
      </Link>
    </aside>
  );
};
