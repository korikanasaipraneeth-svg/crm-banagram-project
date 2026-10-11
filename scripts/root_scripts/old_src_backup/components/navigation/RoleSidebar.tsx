import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link, useLocation } from 'react-router-dom';
import {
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
  RefreshCw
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
          name: 'Dashboard',
          path: '/app/dashboard',
          icon: <LayoutDashboard className="w-4 h-4" />,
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
          roles: ['Organization Admin', 'Sales Manager', 'Department Head'],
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
  // Structured into 8 Groups: Overview, Customer & Contacts, Products & Commercial, Orders & Finance, Sales & Relationship, Support & Success, Documents & Intelligence, Governance
  const customerAccountNavSections: { title: string; items: SidebarItem[] }[] = [
    {
      title: 'Overview',
      items: [
        {
          name: 'Account Overview',
          path: '/app/customer-accounts',
          icon: <LayoutDashboard className="w-4 h-4 text-brand-blue" />,
        },
        {
          name: 'Customer 360°',
          path: '/app/customer-360?tab=overview',
          icon: <Activity className="w-4 h-4 text-cyan-400" />,
          badge: '360°',
          badgeColor: 'bg-cyan-500/20 text-cyan-300',
        },
      ],
    },
    {
      title: 'Customer & Contacts',
      items: [
        {
          name: 'Customer Details',
          path: '/app/customer-360?tab=details',
          icon: <Building2 className="w-4 h-4 text-emerald-400" />,
        },
        {
          name: 'Contacts',
          path: '/app/customer-360?tab=contacts',
          icon: <Users className="w-4 h-4 text-purple-400" />,
        },
        {
          name: 'Account Team',
          path: '/app/customer-360?tab=team',
          icon: <UserCheck className="w-4 h-4 text-amber-400" />,
        },
        {
          name: 'Customer Notes',
          path: '/app/customer-360?tab=notes',
          icon: <FileText className="w-4 h-4 text-rose-400" />,
        },
      ],
    },
    {
      title: 'Products & Commercial',
      items: [
        {
          name: 'Products',
          path: '/app/customer-360?tab=products',
          icon: <Boxes className="w-4 h-4 text-blue-400" />,
        },
        {
          name: 'Product Catalog',
          path: '/app/customer-360?tab=catalog',
          icon: <Layers className="w-4 h-4 text-cyan-400" />,
        },
        {
          name: 'Pricing Rules',
          path: '/app/customer-360?tab=pricing',
          icon: <DollarSign className="w-4 h-4 text-emerald-400" />,
        },
        {
          name: 'Purchased Products',
          path: '/app/customer-360?tab=products',
          icon: <ShoppingCart className="w-4 h-4 text-amber-400" />,
        },
        {
          name: 'Subscriptions',
          path: '/app/customer-360?tab=subscriptions',
          icon: <TrendingUp className="w-4 h-4 text-purple-400" />,
        },
      ],
    },
    {
      title: 'Orders & Finance',
      items: [
        {
          name: 'Orders',
          path: '/app/customer-360?tab=orders',
          icon: <ShoppingCart className="w-4 h-4 text-blue-400" />,
        },
        {
          name: 'Invoices',
          path: '/app/customer-360?tab=invoices',
          icon: <CreditCard className="w-4 h-4 text-emerald-400" />,
        },
        {
          name: 'Payments',
          path: '/app/customer-360?tab=invoices',
          icon: <DollarSign className="w-4 h-4 text-brand-gold" />,
        },
        {
          name: 'Contracts',
          path: '/app/customer-360?tab=contracts',
          icon: <FileText className="w-4 h-4 text-purple-400" />,
        },
        {
          name: 'Quotes / Proposals',
          path: '/app/customer-360?tab=quotes',
          icon: <Briefcase className="w-4 h-4 text-cyan-400" />,
        },
      ],
    },
    {
      title: 'Sales & Relationship',
      items: [
        {
          name: 'Sales History',
          path: '/app/customer-360?tab=sales-history',
          icon: <TrendingUp className="w-4 h-4 text-emerald-400" />,
        },
        {
          name: 'Communication History',
          path: '/app/customer-360?tab=communication',
          icon: <MessageSquare className="w-4 h-4 text-cyan-400" />,
        },
        {
          name: 'Activities & Tasks',
          path: '/app/customer-360?tab=activities',
          icon: <CheckSquare className="w-4 h-4 text-amber-400" />,
        },
      ],
    },
    {
      title: 'Support & Success',
      items: [
        {
          name: 'Support Tickets',
          path: '/app/customer-360?tab=tickets',
          icon: <LifeBuoy className="w-4 h-4 text-rose-400" />,
        },
        {
          name: 'Product Usage',
          path: '/app/customer-360?tab=usage',
          icon: <Activity className="w-4 h-4 text-cyan-400" />,
        },
        {
          name: 'Renewals',
          path: '/app/customer-360?tab=renewals',
          icon: <RefreshCw className="w-4 h-4 text-purple-400" />,
        },
        {
          name: 'Customer Feedback',
          path: '/app/customer-360?tab=feedback',
          icon: <Sparkles className="w-4 h-4 text-amber-400" />,
        },
        {
          name: 'Customer Health',
          path: '/app/customer-360?tab=health',
          icon: <HeartPulse className="w-4 h-4 text-emerald-400" />,
        },
      ],
    },
    {
      title: 'Documents & Intelligence',
      items: [
        {
          name: 'Documents',
          path: '/app/customer-360?tab=documents',
          icon: <FolderOpen className="w-4 h-4 text-amber-400" />,
        },
        {
          name: 'Reports & Analytics',
          path: '/app/customer-360?tab=reports',
          icon: <PieChart className="w-4 h-4 text-cyan-400" />,
        },
        {
          name: 'AI Insights',
          path: '/app/customer-360?tab=ai-insights',
          icon: <Bot className="w-4 h-4 text-purple-400" />,
          badge: 'AI',
          badgeColor: 'bg-purple-500/20 text-purple-300',
        },
      ],
    },
    {
      title: 'Governance',
      items: [
        {
          name: 'Audit History',
          path: '/app/customer-360?tab=audit',
          icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />,
        },
        {
          name: 'Permissions',
          path: '/app/customer-360?tab=permissions',
          icon: <Lock className="w-4 h-4 text-rose-400" />,
        },
      ],
    },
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

  const isCustomerScope = isCustomer || (currentUser as any)?.role === 'Customer Account' || (currentUser as any)?.role === 'Customer / Client' || (currentUser as any)?.role === 'Customer';

  const sections = isCustomerScope 
    ? customerAccountNavSections 
    : (currentUser?.role === 'Platform Admin'
        ? platformAdminNavSections 
        : (currentUser?.role === 'Organization Admin'
            ? orgAdminNavSections
            : (currentUser?.role === 'Department Head'
                ? departmentNavSections
                : (currentUser?.role === 'Regional Manager'
                    ? regionalNavSections
                    : (currentUser?.role === 'Sales Manager'
                        ? salesNavSections
                        : (currentUser?.role === 'Team Lead' || (currentUser as any)?.role === 'Team Manager'
                            ? teamLeadNavSections
                            : (currentUser?.role === 'Sales Executive' || (currentUser as any)?.role === 'Sales Representative' || (currentUser as any)?.role === 'Business Development Executive'
                                ? salesExecutiveNavSections
                                : internalNavSections)))))));

  return (
    <aside className="w-64 border-r border-slate-200/80 dark:border-border-dark bg-[#0B1F3A] dark:bg-[#07111F] text-slate-300 flex flex-col justify-between shrink-0 h-screen sticky top-0 transition-colors select-none z-20">
      {/* Brand Header */}
      <div>
        <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-blue to-cyan-400 flex items-center justify-center text-white font-bold font-heading text-lg shadow-md shadow-brand-blue/30">
              A
            </div>
            <div>
              <div className="font-extrabold font-heading text-white text-base tracking-wider flex items-center gap-1.5">
                <span>ARSP</span>
                <span className="text-brand-gold text-xs font-semibold px-1.5 py-0.2 rounded bg-brand-gold/20 border border-brand-gold/30">CRM</span>
              </div>
              <div className="text-[10px] text-slate-400 tracking-tight font-medium">
                {isCustomer ? 'Client Portal' : 'Enterprise Operating System'}
              </div>
            </div>
          </Link>
        </div>

        {/* Scrollable Nav Items */}
        <div className="p-3 space-y-6 overflow-y-auto max-h-[calc(100vh-140px)]">
          {sections.map((section, idx) => {
            const allowedItems = section.items.filter(item => {
              if (!item.roles) return true;
              return currentUser && item.roles.includes(currentUser.role);
            });

            if (allowedItems.length === 0) return null;

            return (
              <div key={idx}>
                <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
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
                          <span className={isActive ? 'text-white' : 'text-slate-400'}>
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
      </div>

      {/* Role Context Footer */}
      <Link 
        to="/app/profile" 
        className="block p-4 border-t border-white/10 bg-black/20 hover:bg-black/30 transition-colors cursor-pointer text-xs group"
      >
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] text-slate-400 uppercase font-semibold group-hover:text-white transition-colors">Active Scope</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
        </div>
        <div className="text-white font-semibold truncate text-xs flex justify-between items-center">
          {currentUser?.name || currentUser?.role}
          <div className="w-6 h-6 rounded-full overflow-hidden bg-slate-700 flex items-center justify-center shrink-0 border border-slate-600">
            {currentUser?.profilePicture ? (
              <img src={currentUser.profilePicture} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <span className="text-[9px] font-bold">{currentUser?.name?.charAt(0) || 'U'}</span>
            )}
          </div>
        </div>
        <div className="text-[11px] text-brand-gold font-mono truncate mt-1">
          {currentUser?.role} - {currentUser?.organizationName}
        </div>
      </Link>
    </aside>
  );
};
