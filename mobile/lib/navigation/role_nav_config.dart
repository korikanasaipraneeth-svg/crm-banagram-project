import 'package:flutter/material.dart';

import '../core/security/rbac.dart';
import '../data/models/user_model.dart';
import '../features/admin/org_admin_screen.dart';
import '../features/admin/platform_admin_screen.dart';
import '../features/admin/system_monitoring_screen.dart';
import '../features/ai/ai_copilot_screen.dart';
import '../features/apps/workspace_extensions_screen.dart';
import '../features/customers/customers_screen.dart';
import '../features/hr/hr_screen.dart';
import '../features/leads/leads_screen.dart';
import '../features/notifications/notifications_screen.dart';
import '../features/tasks/tasks_screen.dart';
import '../features/tickets/tickets_screen.dart';
import '../services/api/crm_api_service.dart';
import '../shared/widgets/analytics_3d_screen.dart';
import '../shared/widgets/module_crud_screen.dart';

class DrawerNavItem {
  final String title;
  final IconData icon;
  final Widget Function(BuildContext) builder;
  final String? badge;

  const DrawerNavItem({
    required this.title,
    required this.icon,
    required this.builder,
    this.badge,
  });
}

class DrawerNavSection {
  final String title;
  final List<DrawerNavItem> items;

  const DrawerNavSection({required this.title, required this.items});
}

/// Complete role-specific drawer navigation matching `RoleSidebar.tsx` and Figma Nav Bars.
List<DrawerNavSection> buildRoleDrawerSections(UserModel user, CrmApiService api) {
  final role = CanonicalRoles.normalize(user.role);

  if (role == CanonicalRoles.platformAdmin) {
    return [
      DrawerNavSection(
        title: 'APPLICATION',
        items: [
          DrawerNavItem(
            title: 'Application Functionality',
            icon: Icons.layers_outlined,
            builder: (_) => PlatformAdminModules.appFunctionality(api),
          ),
          DrawerNavItem(
            title: 'Application Creator',
            icon: Icons.widgets_outlined,
            builder: (_) => PlatformAdminModules.appCreator(api),
          ),
          DrawerNavItem(
            title: 'System Configuration',
            icon: Icons.settings_applications_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'PLATFORM ADMIN',
              title: 'System Configuration',
              endpoint: '/api/v1/platform-admin/configuration',
              listKeys: const ['configurations', 'settings', 'data', 'items'],
              titleBuilder: (m) => (m['key'] ?? m['name'] ?? 'Config').toString(),
              subtitleBuilder: (m) => (m['value'] ?? m['description'] ?? '').toString(),
              statusBuilder: (_) => 'Active',
            ),
          ),
          DrawerNavItem(
            title: 'CRM Custom Fields',
            icon: Icons.tune,
            builder: (_) => PlatformAdminModules.customFields(api),
          ),
        ],
      ),
      DrawerNavSection(
        title: 'ORGANIZATIONS & SUPPORT',
        items: [
          DrawerNavItem(
            title: 'Organization Flow',
            icon: Icons.apartment_outlined,
            builder: (_) => PlatformAdminModules.organizations(api),
          ),
          DrawerNavItem(
            title: 'Provision New Tenant',
            icon: Icons.add_business_outlined,
            builder: (_) => TenantProvisioningScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'Tickets Raised',
            icon: Icons.support_agent_outlined,
            builder: (_) => PlatformAdminModules.ticketsRaised(api),
          ),
        ],
      ),
      DrawerNavSection(
        title: 'SECURITY & INFRASTRUCTURE',
        items: [
          DrawerNavItem(
            title: 'Permissions',
            icon: Icons.shield_outlined,
            builder: (_) => PlatformAdminModules.permissions(api),
          ),
          DrawerNavItem(
            title: 'Security & Auth',
            icon: Icons.lock_outline,
            builder: (_) => PlatformAdminModules.securityAndAuth(api),
          ),
          DrawerNavItem(
            title: 'Backend Connection',
            icon: Icons.dns_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'INFRASTRUCTURE',
              title: 'Backend Connection',
              endpoint: '/api/v1/platform-admin/backend/health',
              listKeys: const ['checks', 'services', 'data', 'items'],
              titleBuilder: (m) => (m['name'] ?? m['service'] ?? 'DB Connection').toString(),
              subtitleBuilder: (m) => (m['latency'] ?? m['message'] ?? '').toString(),
              statusBuilder: (m) => (m['status'] ?? 'Connected').toString(),
            ),
          ),
          DrawerNavItem(
            title: 'AI Connection',
            icon: Icons.memory_outlined,
            builder: (_) => AiCopilotScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'Real-Time Monitoring',
            icon: Icons.monitor_heart_outlined,
            builder: (ctx) => PlatformSystemMonitoringScreen(
              crmApi: api,
              onOpenHumanReview: () => Navigator.of(ctx).push(
                MaterialPageRoute(builder: (_) => AiHumanReviewScreen(crmApi: api)),
              ),
            ),
          ),
          DrawerNavItem(
            title: 'Platform User Directory',
            icon: Icons.badge_outlined,
            builder: (_) => PlatformUserDirectoryScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'Shared Audit Logs',
            icon: Icons.fact_check_outlined,
            builder: (ctx) => SharedAuditLogsScreen(
              crmApi: api,
              onOpenHumanReview: () => Navigator.of(ctx).push(
                MaterialPageRoute(builder: (_) => AiHumanReviewScreen(crmApi: api)),
              ),
            ),
          ),
          DrawerNavItem(
            title: 'Audit & Activity',
            icon: Icons.history,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'MONITORING',
              title: 'Platform Audit',
              endpoint: '/api/v1/platform-admin/audit',
              listKeys: const ['logs', 'auditLogs', 'data', 'items'],
              titleBuilder: (m) => (m['action'] ?? m['event'] ?? 'Audit').toString(),
              subtitleBuilder: (m) => '${m['actorName'] ?? ''} • ${m['createdAt'] ?? ''}',
              statusBuilder: (m) => (m['result'] ?? 'SUCCESS').toString(),
            ),
          ),
          DrawerNavItem(
            title: 'Reports & Analytics',
            icon: Icons.pie_chart_outline,
            builder: (_) => Analytics3dScreen(
              crmApi: api,
              eyebrow: 'ANALYTICS',
              title: 'Platform Reports',
              endpoint: '/api/v1/platform-admin/reports',
              listKeys: const ['reports', 'data', 'items'],
              titleBuilder: (m) => (m['name'] ?? m['title'] ?? 'Platform Report').toString(),
              subtitleBuilder: (m) => (m['summary'] ?? m['type'] ?? '').toString(),
            ),
          ),
        ],
      ),
    ];
  }

  if (role == CanonicalRoles.orgAdmin) {
    return [
      DrawerNavSection(
        title: 'WORKFORCE & ACCESS',
        items: [
          DrawerNavItem(
            title: 'Employee & Workforce',
            icon: Icons.groups_outlined,
            builder: (_) => OrgAdminModules.workforce(api),
          ),
          DrawerNavItem(
            title: 'Create Employee',
            icon: Icons.person_add_outlined,
            builder: (_) => EmployeeCreateScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'Roles & Permissions',
            icon: Icons.shield_outlined,
            builder: (_) => OrgAdminModules.rolesPermissions(api),
          ),
          DrawerNavItem(
            title: 'CRM Custom Fields',
            icon: Icons.tune,
            builder: (_) => PlatformAdminModules.customFields(api),
          ),
        ],
      ),
      DrawerNavSection(
        title: 'CRM & OPERATIONS',
        items: [
          DrawerNavItem(
            title: 'Customer Dashboard',
            icon: Icons.business_outlined,
            builder: (_) => Scaffold(appBar: AppBar(title: const Text('Customers')), body: CustomersScreen(crmApi: api)),
          ),
          DrawerNavItem(
            title: 'Leads & Sales',
            icon: Icons.track_changes_outlined,
            builder: (_) => Scaffold(appBar: AppBar(title: const Text('Leads')), body: LeadsScreen(crmApi: api)),
          ),
          DrawerNavItem(
            title: 'Tasks & Workflow',
            icon: Icons.account_tree_outlined,
            builder: (_) => Scaffold(appBar: AppBar(title: const Text('Tasks')), body: TasksScreen(crmApi: api)),
          ),
          DrawerNavItem(
            title: 'Products & Categories',
            icon: Icons.inventory_2_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'CATALOG',
              title: 'Products',
              endpoint: '/api/v1/org/products',
              listKeys: const ['products', 'data', 'items'],
              titleBuilder: (m) => (m['name'] ?? 'Product').toString(),
              subtitleBuilder: (m) => '\$${m['price'] ?? 0}',
              statusBuilder: (m) => (m['status'] ?? 'Active').toString(),
            ),
          ),
          DrawerNavItem(
            title: 'Orders & Purchases',
            icon: Icons.shopping_cart_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'COMMERCE',
              title: 'Orders & Purchases',
              endpoint: '/api/v1/org/orders',
              listKeys: const ['orders', 'data', 'items'],
              titleBuilder: (m) => (m['id'] ?? m['orderNumber'] ?? 'Order').toString(),
              subtitleBuilder: (m) => '\$${m['totalAmount'] ?? m['amount'] ?? 0}',
              statusBuilder: (m) => (m['status'] ?? 'Pending').toString(),
            ),
          ),
        ],
      ),
      DrawerNavSection(
        title: 'FINANCE, SUPPORT & DATA',
        items: [
          DrawerNavItem(
            title: 'Billing & Finance',
            icon: Icons.receipt_long_outlined,
            builder: (_) => OrgAdminModules.financeBilling(api),
          ),
          DrawerNavItem(
            title: 'Profit & Commission',
            icon: Icons.trending_up,
            builder: (_) => OrgAdminModules.profitCommission(api),
          ),
          DrawerNavItem(
            title: 'Support & Tickets',
            icon: Icons.support_agent_outlined,
            builder: (_) => Scaffold(appBar: AppBar(title: const Text('Support Tickets')), body: TicketsScreen(crmApi: api)),
          ),
          DrawerNavItem(
            title: 'Data & Documents',
            icon: Icons.folder_open_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'DATA',
              title: 'Org Documents',
              endpoint: '/api/v1/org/documents',
              listKeys: const ['documents', 'data', 'items'],
              titleBuilder: (m) => (m['title'] ?? m['file_name'] ?? 'Document').toString(),
              subtitleBuilder: (m) => (m['category'] ?? '').toString(),
            ),
          ),
        ],
      ),
    ];
  }

  if (role == CanonicalRoles.departmentHead) {
    return [
      DrawerNavSection(
        title: 'WORKFORCE & HIERARCHY',
        items: [
          DrawerNavItem(
            title: 'Employee Management',
            icon: Icons.groups_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'DEPARTMENT',
              title: 'Employees',
              endpoint: '/api/v1/department/employees',
              listKeys: const ['employees', 'users', 'data', 'items'],
              titleBuilder: (m) => (m['name'] ?? m['email'] ?? 'Employee').toString(),
              subtitleBuilder: (m) => (m['role'] ?? m['department'] ?? '').toString(),
              statusBuilder: (m) => (m['status'] ?? 'Active').toString(),
            ),
          ),
          DrawerNavItem(
            title: 'Team Hierarchy',
            icon: Icons.account_tree_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'DEPARTMENT',
              title: 'Team Hierarchy',
              endpoint: '/api/v1/department/hierarchy',
              listKeys: const ['teams', 'nodes', 'hierarchy', 'data', 'items'],
              titleBuilder: (m) => (m['name'] ?? m['teamName'] ?? 'Team').toString(),
              subtitleBuilder: (m) => (m['leadName'] ?? m['manager'] ?? '').toString(),
            ),
          ),
          DrawerNavItem(
            title: 'Attendance & Workforce',
            icon: Icons.schedule_outlined,
            builder: (_) => Scaffold(appBar: AppBar(title: const Text('Attendance & Leave')), body: HrScreen(crmApi: api, userRole: user.role)),
          ),
        ],
      ),
      DrawerNavSection(
        title: 'OPERATIONS & FINANCE',
        items: [
          DrawerNavItem(
            title: 'Work Assignment',
            icon: Icons.assignment_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'OPERATIONS',
              title: 'Work Assignments',
              endpoint: '/api/v1/department/assignments',
              createEndpoint: '/api/v1/department/assignments',
              listKeys: const ['assignments', 'data', 'items'],
              titleBuilder: (m) => (m['title'] ?? 'Assignment').toString(),
              subtitleBuilder: (m) => (m['assigneeName'] ?? m['assignee'] ?? '').toString(),
              statusBuilder: (m) => (m['status'] ?? 'Assigned').toString(),
              createFields: const [
                ModuleFormField(key: 'title', label: 'Assignment Title', required: true),
                ModuleFormField(key: 'assigneeName', label: 'Assignee Name', required: true),
              ],
            ),
          ),
          DrawerNavItem(
            title: 'Department Finance',
            icon: Icons.attach_money,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'FINANCE',
              title: 'Department Finance',
              endpoint: '/api/v1/department/finance',
              listKeys: const ['records', 'budgets', 'data', 'items'],
              titleBuilder: (m) => (m['title'] ?? m['category'] ?? 'Budget Line').toString(),
              subtitleBuilder: (m) => '\$${m['amount'] ?? m['allocated'] ?? 0}',
              statusBuilder: (m) => (m['status'] ?? 'Active').toString(),
            ),
          ),
          DrawerNavItem(
            title: 'Audit & Activity Logs',
            icon: Icons.history,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'MONITORING',
              title: 'Department Audit',
              endpoint: '/api/v1/department/audit',
              listKeys: const ['logs', 'data', 'items'],
              titleBuilder: (m) => (m['action'] ?? 'Audit Event').toString(),
              subtitleBuilder: (m) => (m['actorName'] ?? m['createdAt'] ?? '').toString(),
            ),
          ),
        ],
      ),
    ];
  }

  if (role == CanonicalRoles.regionalManager) {
    return [
      DrawerNavSection(
        title: 'REGIONAL BUSINESS',
        items: [
          DrawerNavItem(
            title: 'Branches & Territories',
            icon: Icons.location_city_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'REGIONAL',
              title: 'Branches & Territories',
              endpoint: '/api/v1/regional/branches',
              createEndpoint: '/api/v1/regional/branches',
              listKeys: const ['branches', 'territories', 'data', 'items'],
              titleBuilder: (m) => (m['name'] ?? m['branchName'] ?? 'Branch').toString(),
              subtitleBuilder: (m) => '${m['region'] ?? ''} • ${m['managerName'] ?? ''}',
              statusBuilder: (m) => (m['status'] ?? 'Active').toString(),
              createFields: const [
                ModuleFormField(key: 'name', label: 'Branch Name', required: true),
                ModuleFormField(key: 'region', label: 'Region', required: true),
              ],
            ),
          ),
          DrawerNavItem(
            title: 'Targets & Planning',
            icon: Icons.track_changes,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'REGIONAL',
              title: 'Regional Targets',
              endpoint: '/api/v1/regional/targets',
              createEndpoint: '/api/v1/regional/targets',
              listKeys: const ['targets', 'data', 'items'],
              titleBuilder: (m) => (m['name'] ?? m['quarter'] ?? 'Target').toString(),
              subtitleBuilder: (m) => 'Goal: \$${m['targetAmount'] ?? m['target'] ?? 0}',
              statusBuilder: (m) => (m['status'] ?? 'Active').toString(),
              createFields: const [
                ModuleFormField(key: 'name', label: 'Target Period', required: true),
                ModuleFormField(key: 'targetAmount', label: 'Target Amount', keyboardType: TextInputType.number, required: true),
              ],
            ),
          ),
          DrawerNavItem(
            title: 'Approvals & Escalations',
            icon: Icons.verified_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'GOVERNANCE',
              title: 'Regional Approvals',
              endpoint: '/api/v1/regional/approvals',
              listKeys: const ['approvals', 'data', 'items'],
              titleBuilder: (m) => (m['title'] ?? m['type'] ?? 'Approval').toString(),
              subtitleBuilder: (m) => (m['reason'] ?? m['requesterName'] ?? '').toString(),
              statusBuilder: (m) => (m['status'] ?? 'Pending').toString(),
              rowActions: [
                ModuleRowAction(
                  label: 'Approve',
                  icon: Icons.check_circle_outline,
                  onExecute: (m) => api.postAction('/api/v1/regional/approvals/${m['id']}/action', body: {'action': 'approve'}),
                ),
                ModuleRowAction(
                  label: 'Reject',
                  icon: Icons.cancel_outlined,
                  onExecute: (m) => api.postAction('/api/v1/regional/approvals/${m['id']}/action', body: {'action': 'reject'}),
                ),
              ],
            ),
          ),
          DrawerNavItem(
            title: 'AI Insights',
            icon: Icons.auto_awesome_outlined,
            builder: (_) => AiCopilotScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'Team Resources & Docs',
            icon: Icons.folder_copy_outlined,
            builder: (_) => TeamResourcesScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'Team Calendar',
            icon: Icons.calendar_today_outlined,
            builder: (_) => TeamCalendarScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'Operational Performance',
            icon: Icons.insights_outlined,
            builder: (_) => OperationalPerformanceScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'Regional Workforce',
            icon: Icons.groups_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'REGIONAL',
              title: 'Regional Workforce',
              endpoint: '/api/v1/regional/workforce',
              listKeys: const ['workforce', 'employees', 'users', 'data', 'items'],
              titleBuilder: (m) => (m['name'] ?? m['email'] ?? 'Staff').toString(),
              subtitleBuilder: (m) => '${m['role'] ?? ''} • ${m['branch'] ?? m['region'] ?? ''}',
              statusBuilder: (m) => (m['status'] ?? 'Active').toString(),
            ),
          ),
          DrawerNavItem(
            title: 'Regional Reports',
            icon: Icons.pie_chart_outline,
            builder: (_) => Analytics3dScreen(
              crmApi: api,
              eyebrow: 'REGIONAL',
              title: 'Regional Reports',
              endpoint: '/api/v1/regional/reports',
              listKeys: const ['reports', 'data', 'items'],
              titleBuilder: (m) => (m['name'] ?? m['title'] ?? 'Regional Report').toString(),
              subtitleBuilder: (m) => (m['summary'] ?? m['period'] ?? '').toString(),
            ),
          ),
        ],
      ),
    ];
  }

  if (role == CanonicalRoles.salesManager) {
    return [
      DrawerNavSection(
        title: 'SALES MANAGEMENT',
        items: [
          DrawerNavItem(
            title: 'Opportunities',
            icon: Icons.trending_up,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'SALES MANAGER',
              title: 'Opportunities',
              endpoint: '/api/v1/sales/opportunities',
              createEndpoint: '/api/v1/sales/opportunities',
              listKeys: const ['opportunities', 'data', 'items'],
              titleBuilder: (m) => (m['title'] ?? m['name'] ?? 'Opportunity').toString(),
              subtitleBuilder: (m) => '\$${m['value'] ?? 0} • ${m['stage'] ?? ''}',
              statusBuilder: (m) => (m['stage'] ?? 'Open').toString(),
              createFields: const [
                ModuleFormField(key: 'title', label: 'Opportunity Title', required: true),
                ModuleFormField(key: 'value', label: 'Value (USD)', keyboardType: TextInputType.number, required: true),
              ],
            ),
          ),
          DrawerNavItem(
            title: 'Sales Teams & Targets',
            icon: Icons.groups_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'TEAM',
              title: 'Sales Targets',
              endpoint: '/api/v1/sales/targets',
              createEndpoint: '/api/v1/sales/targets',
              listKeys: const ['targets', 'data', 'items'],
              titleBuilder: (m) => (m['name'] ?? m['repName'] ?? 'Quota').toString(),
              subtitleBuilder: (m) => 'Target: \$${m['targetAmount'] ?? m['amount'] ?? 0}',
              statusBuilder: (m) => (m['status'] ?? 'On Track').toString(),
              createFields: const [
                ModuleFormField(key: 'name', label: 'Target Name', required: true),
                ModuleFormField(key: 'targetAmount', label: 'Amount', keyboardType: TextInputType.number, required: true),
              ],
            ),
          ),
          DrawerNavItem(
            title: 'Discount Approvals',
            icon: Icons.verified_user_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'OPERATIONS',
              title: 'Sales Approvals',
              endpoint: '/api/v1/sales/approvals',
              listKeys: const ['approvals', 'data', 'items'],
              titleBuilder: (m) => (m['title'] ?? 'Discount Approval').toString(),
              subtitleBuilder: (m) => (m['reason'] ?? '').toString(),
              statusBuilder: (m) => (m['status'] ?? 'Pending').toString(),
              rowActions: [
                ModuleRowAction(
                  label: 'Approve',
                  icon: Icons.check_circle_outline,
                  onExecute: (m) => api.postAction('/api/v1/sales/approvals/${m['id']}/action', body: {'action': 'approve'}),
                ),
              ],
            ),
          ),
          DrawerNavItem(
            title: 'Forecasting',
            icon: Icons.attach_money,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'ANALYTICS',
              title: 'Sales Forecasting',
              endpoint: '/api/v1/sales/forecasting',
              listKeys: const ['forecasts', 'periods', 'data', 'items'],
              titleBuilder: (m) => (m['period'] ?? m['month'] ?? m['name'] ?? 'Forecast').toString(),
              subtitleBuilder: (m) => 'Projected: \$${m['projected'] ?? m['value'] ?? 0}',
              statusBuilder: (m) => (m['confidence'] ?? 'Committed').toString(),
            ),
          ),
          DrawerNavItem(
            title: 'AI Sales Insights',
            icon: Icons.auto_awesome_outlined,
            builder: (_) => AiCopilotScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'AI Command Center',
            icon: Icons.hub_outlined,
            badge: 'AI',
            builder: (_) => AiCommandCenterScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'Commercial Quotations',
            icon: Icons.request_quote_outlined,
            builder: (_) => CommercialQuotationsScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'Orders & Billing',
            icon: Icons.receipt_long_outlined,
            builder: (_) => OrdersBillingScreen(crmApi: api),
          ),
        ],
      ),
    ];
  }

  if (role == CanonicalRoles.teamLead) {
    return [
      DrawerNavSection(
        title: 'SQUAD OPERATIONS',
        items: [
          DrawerNavItem(
            title: 'Work Assignment & Rebalance',
            icon: Icons.balance_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'TEAM LEAD',
              title: 'Work Distribution',
              endpoint: '/api/v1/team/work-distribution',
              listKeys: const ['assignments', 'members', 'data', 'items'],
              titleBuilder: (m) => (m['memberName'] ?? m['title'] ?? m['name'] ?? 'Squad Member').toString(),
              subtitleBuilder: (m) => 'Workload: ${m['openTasks'] ?? m['taskCount'] ?? 0} tasks',
              statusBuilder: (m) => (m['status'] ?? 'Balanced').toString(),
            ),
          ),
          DrawerNavItem(
            title: 'Team Approvals',
            icon: Icons.check_circle_outline,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'GOVERNANCE',
              title: 'Team Approvals',
              endpoint: '/api/v1/team/approvals',
              listKeys: const ['approvals', 'data', 'items'],
              titleBuilder: (m) => (m['title'] ?? 'Approval Request').toString(),
              subtitleBuilder: (m) => (m['requesterName'] ?? '').toString(),
              statusBuilder: (m) => (m['status'] ?? 'Pending').toString(),
              rowActions: [
                ModuleRowAction(
                  label: 'Approve',
                  icon: Icons.check,
                  onExecute: (m) => api.postAction('/api/v1/team/approvals/${m['id']}/action', body: {'action': 'approve'}),
                ),
              ],
            ),
          ),
          DrawerNavItem(
            title: 'Tickets & Escalations',
            icon: Icons.support_agent_outlined,
            builder: (_) => Scaffold(appBar: AppBar(title: const Text('Tickets')), body: TicketsScreen(crmApi: api)),
          ),
          DrawerNavItem(
            title: 'AI Insights',
            icon: Icons.auto_awesome_outlined,
            builder: (_) => AiCopilotScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'Team Resources & Docs',
            icon: Icons.folder_copy_outlined,
            builder: (_) => TeamResourcesScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'Team Calendar',
            icon: Icons.calendar_today_outlined,
            builder: (_) => TeamCalendarScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'Operational Performance',
            icon: Icons.insights_outlined,
            builder: (_) => OperationalPerformanceScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'Regional Workforce',
            icon: Icons.groups_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'REGIONAL',
              title: 'Regional Workforce',
              endpoint: '/api/v1/regional/workforce',
              listKeys: const ['workforce', 'employees', 'users', 'data', 'items'],
              titleBuilder: (m) => (m['name'] ?? m['email'] ?? 'Staff').toString(),
              subtitleBuilder: (m) => '${m['role'] ?? ''} • ${m['branch'] ?? m['region'] ?? ''}',
              statusBuilder: (m) => (m['status'] ?? 'Active').toString(),
            ),
          ),
          DrawerNavItem(
            title: 'Regional Reports',
            icon: Icons.pie_chart_outline,
            builder: (_) => Analytics3dScreen(
              crmApi: api,
              eyebrow: 'REGIONAL',
              title: 'Regional Reports',
              endpoint: '/api/v1/regional/reports',
              listKeys: const ['reports', 'data', 'items'],
              titleBuilder: (m) => (m['name'] ?? m['title'] ?? 'Regional Report').toString(),
              subtitleBuilder: (m) => (m['summary'] ?? m['period'] ?? '').toString(),
            ),
          ),
        ],
      ),
    ];
  }

  if (role == CanonicalRoles.customer) {
    return [
      DrawerNavSection(
        title: 'CLIENT PORTAL',
        items: [
          DrawerNavItem(
            title: 'Products & Subscriptions',
            icon: Icons.inventory_2_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'COMMERCIAL',
              title: 'Products & Subscriptions',
              endpoint: '/api/v1/customer/products',
              listKeys: const ['products', 'data', 'items'],
              titleBuilder: (m) => (m['name'] ?? m['planName'] ?? 'Product').toString(),
              subtitleBuilder: (m) => (m['tier'] ?? m['description'] ?? 'Active subscription').toString(),
              statusBuilder: (m) => (m['status'] ?? 'Active').toString(),
            ),
          ),
          DrawerNavItem(
            title: 'Negotiations & Contracts',
            icon: Icons.handshake_outlined,
            builder: (_) => ModuleCrudScreen(
              crmApi: api,
              eyebrow: 'COMMERCIAL',
              title: 'Negotiations & Contracts',
              endpoint: '/api/v1/customer/quotations',
              listKeys: const ['quotations', 'quotes', 'contracts', 'data', 'items'],
              titleBuilder: (m) => (m['title'] ?? 'Contract / Proposal').toString(),
              subtitleBuilder: (m) => '\$${m['total_amount'] ?? m['total'] ?? 0}',
              statusBuilder: (m) => (m['status'] ?? 'Review').toString(),
            ),
          ),
          DrawerNavItem(
            title: 'Support Tickets',
            icon: Icons.support_agent_outlined,
            builder: (_) => Scaffold(appBar: AppBar(title: const Text('Support Tickets')), body: TicketsScreen(crmApi: api, customerId: user.customerId)),
          ),
          DrawerNavItem(
            title: 'Notifications',
            icon: Icons.notifications_outlined,
            builder: (_) => Scaffold(appBar: AppBar(title: const Text('Notifications')), body: NotificationsScreen(crmApi: api)),
          ),
        ],
      ),
    ];
  }

  // Sales Executive & Business Development Executive
  return [
    DrawerNavSection(
      title: 'SALES & CONVERSION DESK',
      items: [
        DrawerNavItem(
          title: 'My Customers & 360°',
          icon: Icons.business_outlined,
          builder: (_) => Scaffold(appBar: AppBar(title: const Text('Customers')), body: CustomersScreen(crmApi: api)),
        ),
        DrawerNavItem(
          title: 'Follow-ups & Tasks',
          icon: Icons.task_alt_outlined,
          builder: (_) => Scaffold(appBar: AppBar(title: const Text('Tasks')), body: TasksScreen(crmApi: api)),
        ),
          DrawerNavItem(
            title: 'Quotations & Proposals',
            icon: Icons.request_quote_outlined,
            builder: (_) => CommercialQuotationsScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'Orders & Billing',
            icon: Icons.receipt_long_outlined,
            builder: (_) => OrdersBillingScreen(crmApi: api),
          ),
          DrawerNavItem(
            title: 'AI Command Center',
            icon: Icons.hub_outlined,
            badge: 'AI',
            builder: (_) => AiCommandCenterScreen(crmApi: api, userRole: user.role),
          ),
        DrawerNavItem(
          title: 'Tickets & Support',
          icon: Icons.support_agent_outlined,
          builder: (_) => Scaffold(appBar: AppBar(title: const Text('Support Tickets')), body: TicketsScreen(crmApi: api)),
        ),
        DrawerNavItem(
          title: 'AI Sales Assistant',
          icon: Icons.auto_awesome_outlined,
          badge: 'AI',
          builder: (_) => AiCopilotScreen(crmApi: api),
        ),
        DrawerNavItem(
          title: 'Permission Access',
          icon: Icons.shield_outlined,
          builder: (_) => ModuleCrudScreen(
            crmApi: api,
            eyebrow: 'GOVERNANCE',
            title: 'Permission Access',
            endpoint: '/api/v1/executive/permissions',
            listKeys: const ['permissions', 'roles', 'data', 'items'],
            titleBuilder: (m) => (m['permission'] ?? m['name'] ?? m['module'] ?? 'Capability').toString(),
            subtitleBuilder: (m) => (m['description'] ?? m['scope'] ?? 'Role-scoped access').toString(),
            statusBuilder: (m) => (m['granted'] == false ? 'Restricted' : 'Granted'),
          ),
        ),
        DrawerNavItem(
          title: 'Attendance & Time Off',
          icon: Icons.badge_outlined,
          builder: (_) => Scaffold(appBar: AppBar(title: const Text('Attendance & Leave')), body: HrScreen(crmApi: api, userRole: user.role)),
        ),
      ],
    ),
  ];
}
