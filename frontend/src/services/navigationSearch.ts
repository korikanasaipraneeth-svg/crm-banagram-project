import { GlobalSearchResult } from './crmStorage';
import { normalizeRole, isCustomerRole } from '../utils/roleUtils';

export interface NavSearchEntry {
  name: string;
  section: string;
  path: string;
  keywords: string[];
  description: string;
}

const SHARED_INTERNAL_ENTRIES: NavSearchEntry[] = [
  {
    name: 'Workspace Apps',
    section: 'Workspace',
    path: '/app/apps',
    keywords: ['apps', 'launcher', 'modules', 'workspace', 'switcher'],
    description: 'Browse all CRM workspace applications and modules',
  },
  {
    name: 'Projects & Tasks',
    section: 'Workspace',
    path: '/app/projects',
    keywords: ['projects', 'tasks', 'work', 'deliverables', 'kanban', 'board'],
    description: 'Manage project boards, milestones, and team tasks',
  },
  {
    name: 'Calendar',
    section: 'Workspace',
    path: '/app/calendar',
    keywords: ['calendar', 'meetings', 'schedule', 'appointments', 'events'],
    description: 'View scheduled meetings, calls, and activity calendar',
  },
];

const ROLE_NAV_ENTRIES: Record<string, NavSearchEntry[]> = {
  'Platform Admin': [
    { name: 'Application Overview', section: 'Platform Core', path: '/app/dashboard', keywords: ['dashboard', 'overview', 'platform', 'home'], description: 'Platform-wide infrastructure and tenant overview' },
    { name: 'Application Functionality', section: 'Platform Core', path: '/app/platform/application-functionality', keywords: ['functionality', 'features', 'modules', 'toggles'], description: 'Manage global platform capabilities and modules' },
    { name: 'Application Creator', section: 'Platform Core', path: '/app/platform/application-creator', keywords: ['creator', 'builder', 'app', 'studio'], description: 'Configure and scaffold tenant application modules' },
    { name: 'System Configuration', section: 'Platform Core', path: '/app/platform/settings', keywords: ['settings', 'config', 'configuration', 'system'], description: 'Global system parameters and runtime configuration' },
    { name: 'CRM Custom Fields', section: 'Platform Core', path: '/app/platform/crm-configuration', keywords: ['custom', 'fields', 'schema', 'crm', 'configuration'], description: 'Configure custom fields and entity metadata' },
    { name: 'Organization Flow', section: 'Tenant & Governance', path: '/app/organizations', keywords: ['organizations', 'tenants', 'companies', 'accounts'], description: 'Manage multi-tenant organizations and subscriptions' },
    { name: 'Tickets Raised', section: 'Tenant & Governance', path: '/app/platform/tickets', keywords: ['tickets', 'support', 'issues', 'escalations'], description: 'Review platform-wide support tickets and escalations' },
    { name: 'Permissions', section: 'Tenant & Governance', path: '/app/platform/permissions', keywords: ['permissions', 'rbac', 'pbac', 'roles', 'access'], description: 'Manage platform role-based access control policies' },
    { name: 'Security & Auth', section: 'Tenant & Governance', path: '/app/platform/security', keywords: ['security', 'auth', '2fa', 'otp', 'sessions'], description: 'Authentication policies, 2FA, and security guardrails' },
    { name: 'Backend Connection', section: 'Infrastructure', path: '/app/platform/backend', keywords: ['backend', 'database', 'api', 'postgresql', 'connection'], description: 'Inspect backend API and database connectivity' },
    { name: 'AI Connection', section: 'Infrastructure', path: '/app/platform/ai', keywords: ['ai', 'llm', 'agents', 'rag', 'models'], description: 'Manage AI provider connections and RAG pipelines' },
    { name: 'Real-Time Monitoring', section: 'Infrastructure', path: '/app/platform/realtime', keywords: ['realtime', 'monitoring', 'sse', 'telemetry', 'live'], description: 'Monitor real-time events and active SSE streams' },
    { name: 'Application Health', section: 'Infrastructure', path: '/app/platform/health', keywords: ['health', 'uptime', 'latency', 'status', 'metrics'], description: 'System readiness, database latency, and health probes' },
    { name: 'Audit & Activity', section: 'Compliance', path: '/app/audit-logs', keywords: ['audit', 'logs', 'activity', 'compliance', 'history'], description: 'Immutable audit trail and security event logs' },
    { name: 'Reports & Analytics', section: 'Compliance', path: '/app/platform/reports', keywords: ['reports', 'analytics', 'metrics', 'exports'], description: 'Cross-tenant usage reports and analytics' },
  ],
  'Organization Admin': [
    { name: 'Organization Dashboard', section: 'Overview', path: '/app/dashboard', keywords: ['dashboard', 'overview', 'organization', 'home'], description: 'Organization-wide KPIs and executive summary' },
    { name: 'Employee & Workforce', section: 'Workforce', path: '/app/org/workforce', keywords: ['employee', 'workforce', 'staff', 'users', 'hr', 'work'], description: 'Manage organization employees, seats, and departments' },
    { name: 'Roles & Permissions', section: 'Workforce', path: '/app/org/permissions', keywords: ['roles', 'permissions', 'access', 'rbac'], description: 'Configure role permissions across your organization' },
    { name: 'CRM Custom Fields', section: 'Workforce', path: '/app/org/crm-configuration', keywords: ['custom', 'fields', 'crm', 'configuration'], description: 'Customize lead, deal, and customer fields' },
    { name: 'Customer Dashboard', section: 'CRM Core', path: '/app/org/customers', keywords: ['customer', 'customers', 'accounts', 'clients', '360'], description: 'Organization customer directory and health overview' },
    { name: 'Leads & Sales', section: 'CRM Core', path: '/app/org/leads-sales', keywords: ['lead', 'leads', 'sales', 'pipeline', 'deals'], description: 'Track leads, pipeline deals, and conversion metrics' },
    { name: 'Tasks & Workflow', section: 'CRM Core', path: '/app/org/tasks-workflows', keywords: ['task', 'tasks', 'work', 'workflow', 'automation', 'assignment'], description: 'Monitor operational tasks and workflow automations' },
    { name: 'Products & Categories', section: 'Commerce', path: '/app/org/products', keywords: ['products', 'catalog', 'categories', 'pricing', 'sku'], description: 'Manage product catalog, pricing, and categories' },
    { name: 'Orders & Purchases', section: 'Commerce', path: '/app/org/orders', keywords: ['orders', 'purchases', 'billing', 'subscriptions'], description: 'View customer orders, purchases, and fulfillment' },
    { name: 'Billing & Finance', section: 'Finance', path: '/app/org/finance', keywords: ['finance', 'billing', 'invoices', 'revenue', 'payments'], description: 'Organization billing, invoices, and financial metrics' },
    { name: 'Profit & Commission', section: 'Finance', path: '/app/org/profit-commission', keywords: ['profit', 'commission', 'payouts', 'margin', 'finance'], description: 'Sales commissions, margins, and payout tracking' },
    { name: 'Support & Tickets', section: 'Support', path: '/app/org/support', keywords: ['ticket', 'tickets', 'support', 'helpdesk', 'sla'], description: 'Manage customer support tickets and SLA queues' },
    { name: 'Reports & Analytics', section: 'Analytics', path: '/app/org/reports', keywords: ['reports', 'analytics', 'charts', 'export'], description: 'Organization performance and revenue analytics' },
    { name: 'Real-Time & Activity', section: 'Analytics', path: '/app/org/realtime', keywords: ['realtime', 'activity', 'live', 'events'], description: 'Live activity feed across organization teams' },
    { name: 'Data & Documents', section: 'Data', path: '/app/org/documents', keywords: ['documents', 'data', 'files', 'contracts', 'repository'], description: 'Enterprise document vault and data exports' },
  ],
  'Department Head': [
    { name: 'Department Dashboard', section: 'Dashboard', path: '/app/dashboard', keywords: ['dashboard', 'department', 'overview', 'home'], description: 'Department revenue, headcount, and operational KPIs' },
    { name: 'Employee Management', section: 'Workforce', path: '/app/department/employees', keywords: ['employee', 'employees', 'staff', 'workforce', 'people', 'department'], description: 'Manage department employees, roles, and assignments' },
    { name: 'Team Hierarchy', section: 'Workforce', path: '/app/department/hierarchy', keywords: ['team', 'hierarchy', 'org', 'chart', 'reporting', 'managers'], description: 'View department reporting structure and teams' },
    { name: 'Attendance & Workforce', section: 'Workforce', path: '/app/department/attendance', keywords: ['attendance', 'workforce', 'work', 'shifts', 'availability', 'leave'], description: 'Track employee attendance, availability, and capacity' },
    { name: 'Work Assignment', section: 'Operations', path: '/app/department/assignments', keywords: ['work', 'assignment', 'assignments', 'allocation', 'workload', 'tasks'], description: 'Assign leads, accounts, and operational work to teams' },
    { name: 'Task & Activity', section: 'Operations', path: '/app/department/tasks', keywords: ['task', 'tasks', 'activity', 'activities', 'work', 'followups'], description: 'Monitor department tasks, deadlines, and activities' },
    { name: 'Lead & Sales', section: 'CRM', path: '/app/department/leads-sales', keywords: ['lead', 'leads', 'sales', 'deals', 'pipeline'], description: 'Department lead flow, pipeline, and deal velocity' },
    { name: 'Customer Management', section: 'CRM', path: '/app/department/customers', keywords: ['customer', 'customers', 'clients', 'accounts'], description: 'Manage department customer accounts and health' },
    { name: 'Orders & Products', section: 'Commerce', path: '/app/department/orders-products', keywords: ['orders', 'products', 'catalog', 'commerce', 'billing'], description: 'Track department orders, subscriptions, and products' },
    { name: 'Performance & Targets', section: 'Performance', path: '/app/department/performance', keywords: ['performance', 'targets', 'quota', 'kpi', 'goals'], description: 'Evaluate department quota attainment and rep targets' },
    { name: 'Tickets & Support', section: 'Support', path: '/app/department/support', keywords: ['ticket', 'tickets', 'support', 'helpdesk', 'issues'], description: 'Department support tickets and customer escalations' },
    { name: 'Department Finance', section: 'Finance', path: '/app/department/finance', keywords: ['finance', 'department', 'budget', 'revenue', 'billing', 'invoices'], description: 'Department budget, revenue, and financial reporting' },
    { name: 'Reports & Analytics', section: 'Analytics', path: '/app/department/reports', keywords: ['reports', 'analytics', 'insights', 'exports'], description: 'Departmental reports and trend analytics' },
    { name: 'Documents & Data', section: 'Data', path: '/app/department/documents', keywords: ['documents', 'data', 'files', 'attachments'], description: 'Department documents, proposals, and files' },
    { name: 'Audit & Activity Logs', section: 'Compliance', path: '/app/department/audit', keywords: ['audit', 'logs', 'activity', 'compliance', 'history'], description: 'Department-scoped audit trail and activity history' },
  ],
  'Regional Manager': [
    { name: 'Regional Overview', section: 'Overview', path: '/app/dashboard', keywords: ['dashboard', 'regional', 'overview', 'home'], description: 'Regional revenue, branches, and territory summary' },
    { name: 'Sales & Customers', section: 'Commercial', path: '/app/regional/sales-customers', keywords: ['sales', 'customer', 'customers', 'leads', 'deals'], description: 'Regional sales pipeline and customer accounts' },
    { name: 'Customer & Market Intel', section: 'Commercial', path: '/app/regional/customer-intelligence', keywords: ['customer', 'intelligence', 'market', 'insights'], description: 'Regional customer retention and market intelligence' },
    { name: 'Branches & Territories', section: 'Territories', path: '/app/regional/branches-territories', keywords: ['branches', 'territories', 'regions', 'locations'], description: 'Manage regional branches and territory coverage' },
    { name: 'Regional Targets & Planning', section: 'Territories', path: '/app/regional/targets-planning', keywords: ['targets', 'planning', 'quota', 'performance', 'forecast'], description: 'Set and track regional sales targets and plans' },
    { name: 'Teams & Performance', section: 'Workforce', path: '/app/regional/teams-performance', keywords: ['teams', 'performance', 'sales', 'leaderboard'], description: 'Compare team performance across regional branches' },
    { name: 'Resource & Workforce', section: 'Workforce', path: '/app/regional/workforce', keywords: ['workforce', 'employee', 'employees', 'resource', 'work', 'staff'], description: 'Manage regional staff allocation and capacity' },
    { name: 'Tickets & Support', section: 'Operations', path: '/app/regional/tickets-support', keywords: ['ticket', 'tickets', 'support', 'issues'], description: 'Regional customer support tickets and SLAs' },
    { name: 'Approvals & Escalations', section: 'Operations', path: '/app/regional/approvals-escalations', keywords: ['approvals', 'escalations', 'hitl', 'requests'], description: 'Review regional discount approvals and escalations' },
    { name: 'Regional Operations', section: 'Operations', path: '/app/regional/operations', keywords: ['operations', 'work', 'tasks', 'workflows'], description: 'Regional operational metrics and workflows' },
    { name: 'Reports & Analytics', section: 'Analytics', path: '/app/regional/reports', keywords: ['reports', 'analytics', 'exports'], description: 'Regional performance reports and analytics' },
    { name: 'AI Insights', section: 'Analytics', path: '/app/regional/ai-insights', keywords: ['ai', 'insights', 'predictions', 'scoring'], description: 'AI-driven regional risk and growth insights' },
    { name: 'Notifications', section: 'Governance', path: '/app/regional/notifications', keywords: ['notifications', 'alerts', 'updates'], description: 'Regional alerts and workflow notifications' },
    { name: 'Regional Activity & Audit', section: 'Governance', path: '/app/regional/audit', keywords: ['audit', 'activity', 'logs', 'compliance'], description: 'Regional audit logs and activity history' },
    { name: 'Administration', section: 'Governance', path: '/app/regional/administration', keywords: ['administration', 'settings', 'config'], description: 'Regional administration and preferences' },
  ],
  'Sales Manager': [
    { name: 'Sales Dashboard', section: 'Overview', path: '/app/sales/dashboard', keywords: ['dashboard', 'sales', 'overview', 'home'], description: 'Sales team KPIs, pipeline velocity, and forecasts' },
    { name: 'Lead Management', section: 'Pipeline', path: '/app/sales/leads', keywords: ['lead', 'leads', 'prospects', 'qualification'], description: 'Manage and assign incoming sales leads' },
    { name: 'Opportunity Management', section: 'Pipeline', path: '/app/sales/opportunities', keywords: ['opportunity', 'opportunities', 'deals', 'pipeline'], description: 'Track qualified sales opportunities' },
    { name: 'Deal Management', section: 'Pipeline', path: '/app/sales/deals', keywords: ['deal', 'deals', 'revenue', 'closing'], description: 'Review active deals, stages, and closing dates' },
    { name: 'Customer Management', section: 'Pipeline', path: '/app/sales/customers', keywords: ['customer', 'customers', 'accounts', 'clients'], description: 'Manage active customer accounts and contacts' },
    { name: 'Pipeline Management', section: 'Pipeline', path: '/app/sales/pipeline', keywords: ['pipeline', 'stages', 'funnel', 'deals'], description: 'Visual deal pipeline and stage progression' },
    { name: 'Quotation Management', section: 'Commercial', path: '/app/sales/quotations', keywords: ['quotations', 'quotes', 'proposals', 'pricing', 'orders'], description: 'Review and approve sales quotations and proposals' },
    { name: 'Sales Team Management', section: 'Team', path: '/app/sales/teams', keywords: ['team', 'teams', 'employee', 'employees', 'reps', 'workforce'], description: 'Manage sales reps, territories, and assignments' },
    { name: 'Target Management', section: 'Team', path: '/app/sales/targets', keywords: ['targets', 'quota', 'goals', 'performance'], description: 'Assign and monitor team revenue targets' },
    { name: 'Performance Management', section: 'Team', path: '/app/sales/performance', keywords: ['performance', 'metrics', 'conversion', 'analytics'], description: 'Track rep conversion rates and quota attainment' },
    { name: 'Follow-up Management', section: 'Execution', path: '/app/sales/followups', keywords: ['followups', 'tasks', 'work', 'calls', 'activities'], description: 'Monitor pending sales follow-ups and tasks' },
    { name: 'Approval Management', section: 'Execution', path: '/app/sales/approvals', keywords: ['approvals', 'discounts', 'hitl', 'requests'], description: 'Approve or reject deal discounts and proposals' },
    { name: 'Escalation Management', section: 'Execution', path: '/app/sales/escalations', keywords: ['escalations', 'tickets', 'risk', 'issues'], description: 'Handle escalated deals and customer issues' },
    { name: 'Sales Reports', section: 'Analytics', path: '/app/sales/reports', keywords: ['reports', 'analytics', 'exports'], description: 'Sales performance reports and revenue breakdowns' },
    { name: 'Forecasting', section: 'Analytics', path: '/app/sales/forecasting', keywords: ['forecasting', 'forecast', 'revenue', 'pipeline'], description: 'Quarterly and monthly sales revenue forecasting' },
    { name: 'AI Sales Insights', section: 'Analytics', path: '/app/sales/ai-insights', keywords: ['ai', 'insights', 'scoring', 'predictions'], description: 'AI deal risk and win-probability insights' },
    { name: 'Notifications', section: 'Governance', path: '/app/sales/notifications', keywords: ['notifications', 'alerts'], description: 'Sales team alerts and approval notifications' },
    { name: 'Activity Monitoring', section: 'Governance', path: '/app/sales/activities', keywords: ['activity', 'activities', 'tasks', 'calls'], description: 'Monitor sales rep calls, emails, and meetings' },
    { name: 'Permission Management', section: 'Governance', path: '/app/sales/permissions', keywords: ['permissions', 'access', 'roles'], description: 'View sales team permissions and access scope' },
    { name: 'Audit History', section: 'Governance', path: '/app/sales/audit', keywords: ['audit', 'history', 'logs'], description: 'Sales activity and approval audit trail' },
  ],
  'Team Lead': [
    { name: 'Team Overview', section: 'Overview', path: '/app/team/overview', keywords: ['dashboard', 'team', 'overview', 'home'], description: 'Team KPIs, active deals, and daily progress' },
    { name: 'Work & Tasks', section: 'Execution', path: '/app/team/tasks', keywords: ['work', 'task', 'tasks', 'activity', 'todo'], description: 'Track team tasks, deadlines, and operational work' },
    { name: 'Work Assignment', section: 'Execution', path: '/app/team/work-assignment', keywords: ['work', 'assignment', 'assignments', 'allocate', 'reps'], description: 'Assign leads and tasks across team members' },
    { name: 'Leads & Opportunities', section: 'Pipeline', path: '/app/team/leads', keywords: ['lead', 'leads', 'opportunities', 'pipeline'], description: 'Team leads and conversion pipeline' },
    { name: 'Customers & Follow-ups', section: 'Pipeline', path: '/app/team/customers', keywords: ['customer', 'customers', 'followups', 'accounts'], description: 'Team customer accounts and scheduled follow-ups' },
    { name: 'Performance & Targets', section: 'Performance', path: '/app/team/performance', keywords: ['performance', 'targets', 'quota', 'employee'], description: 'Monitor team member targets and performance' },
    { name: 'Reports & Analytics', section: 'Performance', path: '/app/team/reports', keywords: ['reports', 'analytics', 'exports'], description: 'Team sales and activity reports' },
    { name: 'AI Insights', section: 'Performance', path: '/app/team/ai-insights', keywords: ['ai', 'insights', 'recommendations'], description: 'AI coaching and deal-risk recommendations' },
    { name: 'Team Calendar', section: 'Collaboration', path: '/app/team/calendar', keywords: ['calendar', 'schedule', 'meetings'], description: 'Shared team meetings and demo schedule' },
    { name: 'Communication Hub', section: 'Collaboration', path: '/app/team/communication', keywords: ['communication', 'email', 'messages', 'chatter'], description: 'Team communications and customer threads' },
    { name: 'Tickets & Escalations', section: 'Support', path: '/app/team/tickets', keywords: ['ticket', 'tickets', 'escalations', 'support'], description: 'Team support tickets and escalations' },
    { name: 'Approvals & Requests', section: 'Support', path: '/app/team/approvals', keywords: ['approvals', 'requests', 'hitl'], description: 'Pending team approval requests' },
    { name: 'Notifications', section: 'Governance', path: '/app/team/notifications', keywords: ['notifications', 'alerts'], description: 'Team alerts and updates' },
    { name: 'Activity & Audit', section: 'Governance', path: '/app/team/audit', keywords: ['activity', 'audit', 'logs'], description: 'Team activity log and audit trail' },
    { name: 'Resources & Documents', section: 'Governance', path: '/app/team/documents', keywords: ['documents', 'resources', 'files'], description: 'Team playbooks and sales documents' },
  ],
  'Sales Executive': [
    { name: 'My Sales Overview', section: 'Core Sales Desk', path: '/app/dashboard', keywords: ['dashboard', 'overview', 'sales', 'home'], description: 'Personal sales pipeline, quota, and daily actions' },
    { name: 'My Calendar & Schedule', section: 'Core Sales Desk', path: '/app/executive/calendar', keywords: ['calendar', 'schedule', 'meetings', 'demos'], description: 'Scheduled customer demos and sponsor syncs' },
    { name: 'Notifications', section: 'Core Sales Desk', path: '/app/executive/notifications', keywords: ['notifications', 'alerts'], description: 'Deal, lead, and task notifications' },
    { name: 'My Leads', section: 'Lead & Conversion Desk', path: '/app/executive/leads', keywords: ['lead', 'leads', 'prospects', 'bde'], description: 'Assigned leads and qualification status' },
    { name: 'Contact Management', section: 'Lead & Conversion Desk', path: '/app/executive/contacts', keywords: ['contacts', 'people', 'customers', 'directory'], description: 'Manage prospect and customer contacts' },
    { name: 'My Sales Pipeline', section: 'Pipeline & Revenue Desk', path: '/app/executive/pipeline', keywords: ['pipeline', 'deals', 'stages', 'funnel'], description: 'Personal deal pipeline and stage progression' },
    { name: 'My Opportunities & Deals', section: 'Pipeline & Revenue Desk', path: '/app/executive/deals', keywords: ['deal', 'deals', 'opportunities', 'revenue'], description: 'Active deals, values, and win probabilities' },
    { name: 'Quotation / Proposal', section: 'Pipeline & Revenue Desk', path: '/app/executive/quotations', keywords: ['quotation', 'quotations', 'proposal', 'quotes', 'orders', 'products'], description: 'Create and track customer quotations and proposals' },
    { name: 'My Customers', section: 'Account & Support Desk', path: '/app/executive/customers', keywords: ['customer', 'customers', 'accounts', '360'], description: 'Assigned customer accounts and 360 views' },
    { name: 'My Follow-ups & Tasks', section: 'Account & Support Desk', path: '/app/executive/tasks', keywords: ['task', 'tasks', 'work', 'followups', 'todo'], description: 'Personal follow-ups, tasks, and work items' },
    { name: 'Tickets & Support', section: 'Account & Support Desk', path: '/app/executive/tickets', keywords: ['ticket', 'tickets', 'support', 'helpdesk'], description: 'Customer support tickets on your accounts' },
    { name: 'Sales Activities', section: 'Communication & Execution', path: '/app/executive/activities', keywords: ['activities', 'calls', 'meetings', 'emails'], description: 'Log calls, emails, and customer interactions' },
    { name: 'Communication', section: 'Communication & Execution', path: '/app/executive/communication', keywords: ['communication', 'email', 'messages', 'omnichannel'], description: 'Omnichannel customer messaging workspace' },
    { name: 'Activity History', section: 'Communication & Execution', path: '/app/executive/history', keywords: ['history', 'activity', 'audit', 'timeline'], description: 'Chronological timeline of sales activities' },
    { name: 'AI Sales Assistant', section: 'Intelligence & Analytics', path: '/app/executive/ai-assistant', keywords: ['ai', 'assistant', 'copilot', 'insights'], description: 'AI-powered deal coaching and next-best actions' },
    { name: 'Reports', section: 'Intelligence & Analytics', path: '/app/executive/reports', keywords: ['reports', 'analytics', 'exports'], description: 'Personal sales reports and exports' },
    { name: 'My Performance & Analytics', section: 'Intelligence & Analytics', path: '/app/executive/performance', keywords: ['performance', 'analytics', 'targets', 'quota'], description: 'Quota attainment and conversion analytics' },
    { name: 'Documents & Attachments', section: 'Governance & Access', path: '/app/executive/documents', keywords: ['documents', 'attachments', 'files', 'contracts'], description: 'Proposals, contracts, and account files' },
    { name: 'Profile & Availability', section: 'Governance & Access', path: '/app/executive/profile', keywords: ['profile', 'availability', 'settings'], description: 'Manage your profile and calendar availability' },
    { name: 'Permission Access', section: 'Governance & Access', path: '/app/executive/permissions', keywords: ['permissions', 'access', 'role'], description: 'View your role permissions and data scope' },
  ],
  'Customer / Client': [
    { name: 'Dashboard', section: 'Portal Overview', path: '/app/dashboard?tab=overview', keywords: ['dashboard', 'overview', 'portal', 'home'], description: 'Your account summary, health, and active contracts' },
    { name: 'Products & Subscriptions', section: 'Commercial', path: '/app/dashboard?tab=products', keywords: ['products', 'subscriptions', 'plans', 'catalog'], description: 'Browse active subscriptions and available products' },
    { name: 'Negotiations & Contracts', section: 'Commercial', path: '/app/dashboard?tab=contracts', keywords: ['contracts', 'negotiations', 'quotations', 'proposals', 'deals'], description: 'Review active proposals, quotes, and contracts' },
    { name: 'Orders & Invoices', section: 'Commercial', path: '/app/dashboard?tab=orders', keywords: ['orders', 'invoices', 'billing', 'payments'], description: 'View orders, invoices, and payment history' },
    { name: 'Support Tickets', section: 'Support & Success', path: '/app/dashboard?tab=tickets', keywords: ['ticket', 'tickets', 'support', 'helpdesk', 'issues'], description: 'Create and track your support tickets' },
    { name: 'Account Profile', section: 'Support & Success', path: '/app/dashboard?tab=profile', keywords: ['profile', 'account', 'customer', 'company'], description: 'View and update your organization profile' },
    { name: 'Activities & Tasks', section: 'Support & Success', path: '/app/dashboard?tab=activities', keywords: ['activities', 'tasks', 'work', 'schedule'], description: 'Track scheduled onboarding and account activities' },
  ],
};

function getEntriesForRole(role?: string): NavSearchEntry[] {
  if (isCustomerRole(role)) {
    return ROLE_NAV_ENTRIES['Customer / Client'];
  }
  const normalized = normalizeRole(role);
  if (normalized === 'Business Development Executive') {
    return [...ROLE_NAV_ENTRIES['Sales Executive'], ...SHARED_INTERNAL_ENTRIES];
  }
  const roleEntries = ROLE_NAV_ENTRIES[normalized] || ROLE_NAV_ENTRIES['Sales Executive'];
  return [...roleEntries, ...SHARED_INTERNAL_ENTRIES];
}

export function searchDashboardNavigation(query: string, role?: string): GlobalSearchResult[] {
  const trimmed = (query || '').trim().toLowerCase();
  if (!trimmed) return [];

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const entries = getEntriesForRole(role);

  const scored: { score: number; entry: NavSearchEntry }[] = [];

  for (const entry of entries) {
    const nameLower = entry.name.toLowerCase();
    const sectionLower = entry.section.toLowerCase();
    const keywordsStr = entry.keywords.join(' ').toLowerCase();
    const haystack = `${nameLower} ${sectionLower} ${keywordsStr} ${entry.description.toLowerCase()}`;

    const allTokensMatch = tokens.every((t) => haystack.includes(t));
    if (!allTokensMatch) continue;

    let score = 10;
    if (nameLower === trimmed) score += 100;
    else if (nameLower.startsWith(trimmed)) score += 60;
    else if (nameLower.includes(trimmed)) score += 40;
    if (entry.keywords.some((k) => k === trimmed || k.startsWith(trimmed))) score += 25;
    if (sectionLower.includes(trimmed)) score += 10;

    scored.push({ score, entry });
  }

  scored.sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name));

  // Deduplicate by target path
  const seenPaths = new Set<string>();
  const results: GlobalSearchResult[] = [];
  for (const { entry } of scored) {
    if (seenPaths.has(entry.path)) continue;
    seenPaths.add(entry.path);
    results.push({
      id: `nav-${entry.path}`,
      type: 'NAVIGATION',
      typeLabel: 'Module',
      title: entry.name,
      subtitle: `${entry.section} • ${entry.path}`,
      details: entry.description,
      status: 'Page',
      badge: entry.section,
      badgeVariant: 'cyan',
      targetUrl: entry.path,
      entityId: entry.path,
    });
  }

  return results;
}
