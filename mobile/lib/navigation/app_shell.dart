import 'package:flutter/material.dart';

import '../core/security/rbac.dart';
import '../core/theme/app_theme.dart';
import '../features/admin/org_admin_screen.dart';
import '../features/admin/platform_admin_screen.dart';
import '../features/ai/ai_copilot_screen.dart';
import '../features/apps/app_catalog_screen.dart';
import '../features/customer_portal/customer_portal_screen.dart';
import '../features/customers/customers_screen.dart';
import '../features/dashboard/role_dashboard_screen.dart';
import '../features/hr/hr_screen.dart';
import '../features/leads/leads_screen.dart';
import '../features/notifications/notifications_screen.dart';
import '../features/pipeline/pipeline_screen.dart';
import '../features/profile/profile_screen.dart';
import '../features/search/global_search_screen.dart';
import '../features/tasks/tasks_screen.dart';
import '../features/tickets/tickets_screen.dart';
import '../services/api/crm_api_service.dart';
import '../services/authentication/auth_service.dart';
import '../shared/widgets/analytics_3d_screen.dart';
import '../shared/widgets/module_crud_screen.dart';
import '../shared/widgets/status_badge.dart';
import 'role_nav_config.dart';

class _NavDestination {
  final String label;
  final IconData icon;
  final Widget screen;

  const _NavDestination({
    required this.label,
    required this.icon,
    required this.screen,
  });
}

/// Figma Top Bar (`82:831`), Dark Navy Drawer (`83:7387`), and 5-Tab Bottom Bar (`82:805`)
class AppShell extends StatefulWidget {
  final AuthService authService;
  final CrmApiService crmApi;
  final bool isDarkMode;
  final VoidCallback onToggleTheme;

  const AppShell({
    super.key,
    required this.authService,
    required this.crmApi,
    required this.isDarkMode,
    required this.onToggleTheme,
  });

  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  int _selectedIndex = 0;
  int _unreadCount = 0;

  @override
  void initState() {
    super.initState();
    _refreshUnreadCount();
    final role = CanonicalRoles.normalize(widget.authService.currentUser?.role);
    // Operational roles: Sales Executive defaults to Home (tab 1) with Library at tab 0;
    // Leadership & BDE start on Overview / Home (tab 0) matching Figma screens.
    if (role == CanonicalRoles.salesExecutive) {
      _selectedIndex = 1;
    }
  }

  Future<void> _refreshUnreadCount() async {
    try {
      final list = await widget.crmApi.getNotifications();
      if (mounted) {
        setState(() => _unreadCount = list.where((n) => !n.read).length);
      }
    } catch (_) {}
  }

  void _openScreen(BuildContext context, Widget screen) {
    Navigator.pop(context);
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => screen));
  }

  List<_NavDestination> _buildDestinations() {
    final user = widget.authService.currentUser!;
    final role = CanonicalRoles.normalize(user.role);

    if (role == CanonicalRoles.platformAdmin) {
      return [
        _NavDestination(
          label: 'Overview',
          icon: Icons.grid_view_rounded,
          screen: RoleDashboardScreen(
            user: user,
            crmApi: widget.crmApi,
            onNavigateTab: (i) => setState(() => _selectedIndex = i),
          ),
        ),
        _NavDestination(
          label: 'Apps',
          icon: Icons.apps_rounded,
          screen: AppCatalogScreen(
            user: user,
            authService: widget.authService,
            crmApi: widget.crmApi,
            isDarkMode: widget.isDarkMode,
            onToggleTheme: widget.onToggleTheme,
          ),
        ),
        _NavDestination(
          label: 'Orgs',
          icon: Icons.apartment_outlined,
          screen: PlatformAdminModules.organizations(widget.crmApi, showAppBar: false),
        ),
        _NavDestination(
          label: 'Health',
          icon: Icons.monitor_heart_outlined,
          screen: PlatformAdminModules.healthMonitoring(widget.crmApi, showAppBar: false),
        ),
        _NavDestination(
          label: 'Admin',
          icon: Icons.admin_panel_settings_outlined,
          screen: ProfileScreen(
            authService: widget.authService,
            isDarkMode: widget.isDarkMode,
            onToggleTheme: widget.onToggleTheme,
          ),
        ),
      ];
    }

    if (role == CanonicalRoles.orgAdmin) {
      return [
        _NavDestination(
          label: 'Home',
          icon: Icons.grid_view_rounded,
          screen: RoleDashboardScreen(
            user: user,
            crmApi: widget.crmApi,
            onNavigateTab: (i) => setState(() => _selectedIndex = i),
          ),
        ),
        _NavDestination(
          label: 'Team',
          icon: Icons.groups_outlined,
          screen: OrgAdminModules.workforce(widget.crmApi, showAppBar: false),
        ),
        _NavDestination(
          label: 'CRM',
          icon: Icons.people_outline,
          screen: CustomersScreen(crmApi: widget.crmApi),
        ),
        _NavDestination(
          label: 'Finance',
          icon: Icons.credit_card_outlined,
          screen: OrgAdminModules.financeBilling(widget.crmApi, showAppBar: false),
        ),
        _NavDestination(
          label: 'Reports',
          icon: Icons.pie_chart_outline,
          screen: Analytics3dScreen(
            crmApi: widget.crmApi,
            eyebrow: 'ORGANIZATION ADMIN',
            title: 'Org Analytics & Reports',
            endpoint: '/api/v1/reports/saved',
            listKeys: const ['reports', 'data', 'items'],
            titleBuilder: (m) => (m['name'] ?? m['title'] ?? 'Executive Report').toString(),
            subtitleBuilder: (m) => (m['description'] ?? m['type'] ?? 'Organization KPI').toString(),
            statusBuilder: (m) => (m['status'] ?? 'Ready').toString(),
            showAppBar: false,
          ),
        ),
      ];
    }

    if (role == CanonicalRoles.regionalManager) {
      return [
        _NavDestination(
          label: 'Overview',
          icon: Icons.grid_view_rounded,
          screen: RoleDashboardScreen(
            user: user,
            crmApi: widget.crmApi,
            onNavigateTab: (i) => setState(() => _selectedIndex = i),
          ),
        ),
        _NavDestination(
          label: 'Sales',
          icon: Icons.work_outline,
          screen: LeadsScreen(crmApi: widget.crmApi),
        ),
        _NavDestination(
          label: 'Teams',
          icon: Icons.groups_outlined,
          screen: ModuleCrudScreen(
            crmApi: widget.crmApi,
            eyebrow: 'REGIONAL',
            title: 'Regional Workforce',
            endpoint: '/api/v1/regional/workforce',
            listKeys: const ['workforce', 'users', 'data'],
            titleBuilder: (m) => (m['name'] ?? m['fullName'] ?? 'Member').toString(),
            subtitleBuilder: (m) => '${m['role'] ?? 'Rep'} • ${m['branch'] ?? ''}',
            statusBuilder: (m) => (m['status'] ?? 'Active').toString(),
            showAppBar: false,
          ),
        ),
        _NavDestination(
          label: 'Approvals',
          icon: Icons.check_box_outlined,
          screen: ModuleCrudScreen(
            crmApi: widget.crmApi,
            eyebrow: 'GOVERNANCE',
            title: 'Regional Approvals',
            endpoint: '/api/v1/regional/approvals',
            listKeys: const ['approvals', 'data'],
            titleBuilder: (m) => (m['title'] ?? m['type'] ?? 'Approval Request').toString(),
            subtitleBuilder: (m) => (m['requester'] ?? m['description'] ?? 'Pending review').toString(),
            statusBuilder: (m) => (m['status'] ?? 'Pending').toString(),
            showAppBar: false,
          ),
        ),
        _NavDestination(
          label: 'Reports',
          icon: Icons.pie_chart_outline,
          screen: Analytics3dScreen(
            crmApi: widget.crmApi,
            eyebrow: 'REGIONAL',
            title: 'Regional Reports',
            endpoint: '/api/v1/regional/reports',
            listKeys: const ['reports', 'data'],
            titleBuilder: (m) => (m['title'] ?? m['name'] ?? 'Regional Summary').toString(),
            subtitleBuilder: (m) => (m['period'] ?? m['region'] ?? '').toString(),
            statusBuilder: (m) => (m['status'] ?? 'Published').toString(),
            showAppBar: false,
          ),
        ),
      ];
    }

    if (role == CanonicalRoles.departmentHead) {
      return [
        _NavDestination(
          label: 'Home',
          icon: Icons.grid_view_rounded,
          screen: RoleDashboardScreen(
            user: user,
            crmApi: widget.crmApi,
            onNavigateTab: (i) => setState(() => _selectedIndex = i),
          ),
        ),
        _NavDestination(
          label: 'Team',
          icon: Icons.groups_outlined,
          screen: ModuleCrudScreen(
            crmApi: widget.crmApi,
            eyebrow: 'DEPARTMENT',
            title: 'Department Employees',
            endpoint: '/api/v1/department/employees',
            listKeys: const ['employees', 'users', 'data'],
            titleBuilder: (m) => (m['name'] ?? m['fullName'] ?? 'Employee').toString(),
            subtitleBuilder: (m) => '${m['role'] ?? 'Staff'} • ${m['email'] ?? ''}',
            statusBuilder: (m) => (m['status'] ?? 'Active').toString(),
            showAppBar: false,
          ),
        ),
        _NavDestination(
          label: 'Work',
          icon: Icons.check_box_outlined,
          screen: TasksScreen(crmApi: widget.crmApi),
        ),
        _NavDestination(
          label: 'CRM',
          icon: Icons.track_changes_outlined,
          screen: CustomersScreen(crmApi: widget.crmApi),
        ),
        _NavDestination(
          label: 'Reports',
          icon: Icons.pie_chart_outline,
          screen: ModuleCrudScreen(
            crmApi: widget.crmApi,
            eyebrow: 'DEPARTMENT',
            title: 'Department Finance',
            endpoint: '/api/v1/department/finance',
            listKeys: const ['records', 'items', 'data'],
            titleBuilder: (m) => (m['title'] ?? m['category'] ?? 'Budget Line').toString(),
            subtitleBuilder: (m) => '\$${m['amount'] ?? m['value'] ?? 0}',
            statusBuilder: (m) => (m['status'] ?? 'Approved').toString(),
            showAppBar: false,
          ),
        ),
      ];
    }

    if (role == CanonicalRoles.salesManager) {
      return [
        _NavDestination(
          label: 'Home',
          icon: Icons.grid_view_rounded,
          screen: RoleDashboardScreen(
            user: user,
            crmApi: widget.crmApi,
            onNavigateTab: (i) => setState(() => _selectedIndex = i),
          ),
        ),
        _NavDestination(
          label: 'Leads',
          icon: Icons.track_changes_outlined,
          screen: LeadsScreen(crmApi: widget.crmApi),
        ),
        _NavDestination(
          label: 'Deals',
          icon: Icons.work_outline,
          screen: PipelineScreen(crmApi: widget.crmApi),
        ),
        _NavDestination(
          label: 'Team',
          icon: Icons.groups_outlined,
          screen: ModuleCrudScreen(
            crmApi: widget.crmApi,
            eyebrow: 'SALES MANAGEMENT',
            title: 'Sales Approvals',
            endpoint: '/api/v1/sales/approvals',
            listKeys: const ['approvals', 'data'],
            titleBuilder: (m) => (m['title'] ?? 'Quote Approval').toString(),
            subtitleBuilder: (m) => (m['requester'] ?? m['deal'] ?? '').toString(),
            statusBuilder: (m) => (m['status'] ?? 'Pending').toString(),
            showAppBar: false,
          ),
        ),
        _NavDestination(
          label: 'Reports',
          icon: Icons.pie_chart_outline,
          screen: ModuleCrudScreen(
            crmApi: widget.crmApi,
            eyebrow: 'SALES FORECASTING',
            title: 'Pipeline Forecast',
            endpoint: '/api/v1/sales/forecasting',
            listKeys: const ['forecasts', 'data', 'items'],
            titleBuilder: (m) => (m['period'] ?? m['name'] ?? 'Quarterly Forecast').toString(),
            subtitleBuilder: (m) => 'Projected: \$${m['projected'] ?? m['value'] ?? 0}',
            statusBuilder: (m) => (m['confidence'] ?? 'On Track').toString(),
            showAppBar: false,
          ),
        ),
      ];
    }

    if (role == CanonicalRoles.teamLead) {
      return [
        _NavDestination(
          label: 'Overview',
          icon: Icons.grid_view_rounded,
          screen: RoleDashboardScreen(
            user: user,
            crmApi: widget.crmApi,
            onNavigateTab: (i) => setState(() => _selectedIndex = i),
          ),
        ),
        _NavDestination(
          label: 'Tasks',
          icon: Icons.assignment_outlined,
          screen: TasksScreen(crmApi: widget.crmApi),
        ),
        _NavDestination(
          label: 'Leads',
          icon: Icons.track_changes_outlined,
          screen: LeadsScreen(crmApi: widget.crmApi),
        ),
        _NavDestination(
          label: 'Targets',
          icon: Icons.trending_up,
          screen: ModuleCrudScreen(
            crmApi: widget.crmApi,
            eyebrow: 'TEAM LEAD',
            title: 'Work Distribution',
            endpoint: '/api/v1/team/work-distribution',
            listKeys: const ['assignments', 'items', 'data'],
            titleBuilder: (m) => (m['assignee'] ?? m['title'] ?? 'Squad Target').toString(),
            subtitleBuilder: (m) => (m['summary'] ?? m['description'] ?? 'Active quota').toString(),
            statusBuilder: (m) => (m['status'] ?? 'Active').toString(),
            showAppBar: false,
          ),
        ),
        _NavDestination(
          label: 'Approvals',
          icon: Icons.verified_user_outlined,
          screen: ModuleCrudScreen(
            crmApi: widget.crmApi,
            eyebrow: 'TEAM LEAD',
            title: 'Team Approvals',
            endpoint: '/api/v1/team/approvals',
            listKeys: const ['approvals', 'data'],
            titleBuilder: (m) => (m['title'] ?? 'Squad Request').toString(),
            subtitleBuilder: (m) => (m['requester'] ?? '').toString(),
            statusBuilder: (m) => (m['status'] ?? 'Pending').toString(),
            showAppBar: false,
          ),
        ),
      ];
    }

    if (role == CanonicalRoles.bde) {
      return [
        _NavDestination(
          label: 'Overview',
          icon: Icons.grid_view_rounded,
          screen: RoleDashboardScreen(
            user: user,
            crmApi: widget.crmApi,
            onNavigateTab: (i) => setState(() => _selectedIndex = i),
          ),
        ),
        _NavDestination(
          label: 'Leads',
          icon: Icons.track_changes_outlined,
          screen: LeadsScreen(crmApi: widget.crmApi),
        ),
        _NavDestination(
          label: 'Pipeline',
          icon: Icons.layers_outlined,
          screen: PipelineScreen(crmApi: widget.crmApi),
        ),
        _NavDestination(
          label: 'AI',
          icon: Icons.smart_toy_outlined,
          screen: AiCopilotScreen(crmApi: widget.crmApi),
        ),
        _NavDestination(
          label: 'Profile',
          icon: Icons.person_outline,
          screen: ProfileScreen(
            authService: widget.authService,
            isDarkMode: widget.isDarkMode,
            onToggleTheme: widget.onToggleTheme,
          ),
        ),
      ];
    }

    if (role == CanonicalRoles.customer) {
      return [
        _NavDestination(
          label: 'Dashboard',
          icon: Icons.grid_view_rounded,
          screen: RoleDashboardScreen(
            user: user,
            crmApi: widget.crmApi,
            onNavigateTab: (i) => setState(() => _selectedIndex = i),
          ),
        ),
        _NavDestination(
          label: 'Products',
          icon: Icons.inventory_2_outlined,
          screen: ModuleCrudScreen(
            crmApi: widget.crmApi,
            eyebrow: 'COMMERCIAL',
            title: 'Products & Subscriptions',
            endpoint: '/api/v1/customer/products',
            listKeys: const ['products', 'data', 'items'],
            titleBuilder: (m) => (m['name'] ?? m['planName'] ?? 'Product').toString(),
            subtitleBuilder: (m) => (m['tier'] ?? m['description'] ?? 'Active subscription').toString(),
            statusBuilder: (m) => (m['status'] ?? 'Active').toString(),
            showAppBar: false,
          ),
        ),
        _NavDestination(
          label: 'Orders',
          icon: Icons.credit_card_outlined,
          screen: CustomerOrdersInvoicesScreen(crmApi: widget.crmApi),
        ),
        _NavDestination(
          label: 'Tickets',
          icon: Icons.support_agent_outlined,
          screen: TicketsScreen(crmApi: widget.crmApi, customerId: user.customerId),
        ),
        _NavDestination(
          label: 'Account',
          icon: Icons.apartment_outlined,
          screen: ProfileScreen(
            authService: widget.authService,
            isDarkMode: widget.isDarkMode,
            onToggleTheme: widget.onToggleTheme,
          ),
        ),
      ];
    }

    // Sales Executive (Figma 75:382 App Library + 81:81 Sales Dashboard)
    return [
      _NavDestination(
        label: 'Library',
        icon: Icons.apps_rounded,
        screen: AppCatalogScreen(
          user: user,
          authService: widget.authService,
          crmApi: widget.crmApi,
          isDarkMode: widget.isDarkMode,
          onToggleTheme: widget.onToggleTheme,
        ),
      ),
      _NavDestination(
        label: 'Home',
        icon: Icons.dashboard_outlined,
        screen: RoleDashboardScreen(
          user: user,
          crmApi: widget.crmApi,
          onNavigateTab: (i) => setState(() => _selectedIndex = i),
        ),
      ),
      _NavDestination(
        label: 'Leads',
        icon: Icons.person_search_outlined,
        screen: LeadsScreen(crmApi: widget.crmApi),
      ),
      _NavDestination(
        label: 'Pipeline',
        icon: Icons.view_kanban_outlined,
        screen: PipelineScreen(crmApi: widget.crmApi),
      ),
      _NavDestination(
        label: 'Time',
        icon: Icons.schedule_outlined,
        screen: HrScreen(crmApi: widget.crmApi, userRole: user.role),
      ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final destinations = _buildDestinations();
    final safeIndex = _selectedIndex.clamp(0, destinations.length - 1);
    final user = widget.authService.currentUser!;
    final drawerSections = buildRoleDrawerSections(user, widget.crmApi);

    return Scaffold(
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(62),
        child: Container(
          decoration: BoxDecoration(
            color: c.surface,
            boxShadow: [
              BoxShadow(
                color: context.isDarkMode
                    ? Colors.black.withValues(alpha: 0.28)
                    : AppColors.brandNavy.withValues(alpha: 0.05),
                blurRadius: 10,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: AppBar(
            automaticallyImplyLeading: false,
            toolbarHeight: 62,
            titleSpacing: 0,
            backgroundColor: c.surface,
            surfaceTintColor: Colors.transparent,
            elevation: 0,
            scrolledUnderElevation: 0,
            shape: Border(
              bottom: BorderSide(color: c.border.withValues(alpha: 0.85)),
            ),
            title: LayoutBuilder(
              builder: (ctx, constraints) {
                final compact = constraints.maxWidth < 355;
                final btnSize = compact ? 31.0 : 34.0;
                final iconSize = compact ? 16.5 : 18.0;
                final gap = compact ? 5.0 : 7.0;
                final horizontalEdge = compact ? 10.0 : 16.0;

                Widget actionPill({
                  required IconData icon,
                  required String tooltip,
                  required VoidCallback onTap,
                }) {
                  return Tooltip(
                    message: tooltip,
                    child: Material(
                      color: c.elevated,
                      borderRadius: BorderRadius.circular(10),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(10),
                        onTap: onTap,
                        child: Container(
                          width: btnSize,
                          height: btnSize,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: c.border.withValues(alpha: 0.72),
                            ),
                          ),
                          child: Icon(icon, size: iconSize, color: c.textPrimary),
                        ),
                      ),
                    ),
                  );
                }

                return Padding(
                  padding: EdgeInsets.symmetric(horizontal: horizontalEdge),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Builder(
                        builder: (btnCtx) => actionPill(
                          icon: Icons.menu_rounded,
                          tooltip: 'Navigation menu',
                          onTap: () => Scaffold.of(btnCtx).openDrawer(),
                        ),
                      ),
                      SizedBox(width: compact ? 6 : 10),
                      Flexible(
                        child: ConstrainedBox(
                          constraints: BoxConstraints(
                            maxHeight: 22,
                            maxWidth: compact ? 62 : 82,
                          ),
                          child: Align(
                            alignment: Alignment.centerLeft,
                            child: Image.asset(
                              'assets/images/hrx-logo.png',
                              height: 22,
                              fit: BoxFit.contain,
                              errorBuilder: (_, _, _) => Text(
                                'HRX CRM',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  color: c.textPrimary,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                      SizedBox(width: compact ? 4 : 7),
                      const StatusBadge(label: 'Live', showDot: true),
                      const Spacer(),
                      actionPill(
                        icon: Icons.search_rounded,
                        tooltip: 'Global Search',
                        onTap: () => Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) => GlobalSearchScreen(crmApi: widget.crmApi),
                          ),
                        ),
                      ),
                      SizedBox(width: gap),
                      Stack(
                        clipBehavior: Clip.none,
                        children: [
                          actionPill(
                            icon: Icons.notifications_outlined,
                            tooltip: 'Notifications',
                            onTap: () => Navigator.of(context)
                                .push(
                                  MaterialPageRoute(
                                    builder: (_) => Scaffold(
                                      appBar: AppBar(title: const Text('Notifications')),
                                      body: NotificationsScreen(crmApi: widget.crmApi),
                                    ),
                                  ),
                                )
                                .then((_) => _refreshUnreadCount()),
                          ),
                          if (_unreadCount > 0)
                            Positioned(
                              right: -4,
                              top: -4,
                              child: Container(
                                constraints: const BoxConstraints(minWidth: 17, minHeight: 16),
                                alignment: Alignment.center,
                                padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
                                decoration: BoxDecoration(
                                  color: AppColors.danger,
                                  borderRadius: BorderRadius.circular(999),
                                  border: Border.all(color: c.surface, width: 1.5),
                                ),
                                child: Text(
                                  _unreadCount > 9 ? '9+' : '$_unreadCount',
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 9,
                                    fontWeight: FontWeight.w700,
                                    height: 1.0,
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                      SizedBox(width: gap),
                      actionPill(
                        icon: widget.isDarkMode
                            ? Icons.light_mode_outlined
                            : Icons.dark_mode_outlined,
                        tooltip: widget.isDarkMode
                            ? 'Switch to light theme'
                            : 'Switch to dark theme',
                        onTap: widget.onToggleTheme,
                      ),
                      SizedBox(width: gap + 1),
                      InkWell(
                        borderRadius: BorderRadius.circular(999),
                        onTap: () => Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) => Scaffold(
                              appBar: AppBar(title: const Text('Profile')),
                              body: ProfileScreen(
                                authService: widget.authService,
                                isDarkMode: widget.isDarkMode,
                                onToggleTheme: widget.onToggleTheme,
                              ),
                            ),
                          ),
                        ),
                        child: Container(
                          width: btnSize,
                          height: btnSize,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            gradient: const LinearGradient(
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                              colors: [AppColors.brandNavy, AppColors.brandTeal],
                            ),
                            border: Border.all(
                              color: AppColors.brandMint.withValues(alpha: 0.55),
                              width: 1.4,
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: AppColors.brandTeal.withValues(alpha: 0.25),
                                blurRadius: 8,
                                offset: const Offset(0, 3),
                              ),
                            ],
                          ),
                          child: Center(
                            child: Text(
                              user.initials,
                              style: TextStyle(
                                color: Colors.white,
                                fontSize: compact ? 10.5 : 11.5,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        ),
      ),
      drawer: Drawer(
        backgroundColor: AppColors.darkSurface,
        child: SafeArea(
          child: Column(
            children: [
              // Top White Brand Pill matching Figma 83:7390
              Padding(
                padding: const EdgeInsets.all(16),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Row(
                    children: [
                      Flexible(
                        child: Image.asset(
                          'assets/images/hrx-logo.png',
                          height: 28,
                          fit: BoxFit.contain,
                          errorBuilder: (_, _, _) => const Text(
                            'HRX',
                            style: TextStyle(color: AppColors.brandNavy, fontWeight: FontWeight.w700),
                          ),
                        ),
                      ),
                      const SizedBox(width: 6),
                      InkWell(
                        borderRadius: BorderRadius.circular(999),
                        onTap: () => _openScreen(
                          context,
                          RoleWorkspacesScreen(currentUser: user, crmApi: widget.crmApi),
                        ),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                          decoration: BoxDecoration(
                            color: AppColors.brandMintBg,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: const Text(
                            'Workspaces',
                            style: TextStyle(
                              color: AppColors.brandMintInk,
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ),
                      IconButton(
                        icon: const Icon(Icons.close, color: AppColors.brandNavy, size: 20),
                        visualDensity: VisualDensity.compact,
                        padding: EdgeInsets.zero,
                        constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
                        onPressed: () => Navigator.pop(context),
                      ),
                    ],
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  decoration: BoxDecoration(
                    color: AppColors.brandNavy,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: AppColors.darkDrawerActiveBorder.withValues(alpha: 0.45)),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              user.fullName,
                              style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                            Text(
                              '${CanonicalRoles.normalize(user.role)} • Rank ${CanonicalRoles.rankOf(user.role)}',
                              style: const TextStyle(color: AppColors.brandMint, fontSize: 11, fontWeight: FontWeight.w600),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 10),
              Expanded(
                child: ListView(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  children: [
                    ListTile(
                      dense: true,
                      minLeadingWidth: 24,
                      leading: const Icon(Icons.apps_rounded, color: AppColors.brandMint, size: 18),
                      title: const Text(
                        'App Library (29 Apps)',
                        style: TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700),
                      ),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      onTap: () => _openScreen(
                        context,
                        Scaffold(
                          appBar: AppBar(title: const Text('App Library')),
                          body: AppCatalogScreen(
                            user: user,
                            authService: widget.authService,
                            crmApi: widget.crmApi,
                            isDarkMode: widget.isDarkMode,
                            onToggleTheme: widget.onToggleTheme,
                          ),
                        ),
                      ),
                    ),
                    ...drawerSections.map((sec) {
                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Padding(
                          padding: const EdgeInsets.fromLTRB(12, 10, 12, 4),
                          child: Text(
                            sec.title,
                            style: const TextStyle(
                              color: AppColors.darkTextSecondary,
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              letterSpacing: 0.55,
                            ),
                          ),
                        ),
                        ...sec.items.map(
                          (item) => ListTile(
                            dense: true,
                            minLeadingWidth: 24,
                            leading: Icon(item.icon, color: AppColors.darkTextPrimary, size: 18),
                            title: Text(
                              item.title,
                              style: const TextStyle(color: AppColors.darkTextPrimary, fontSize: 13),
                            ),
                            trailing: item.badge != null ? StatusBadge(label: item.badge!) : null,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                            onTap: () => _openScreen(context, item.builder(context)),
                          ),
                        ),
                      ],
                    );
                  }),
                ],
              ),
            ),
              const Divider(color: AppColors.darkBorder),
              ListTile(
                leading: const Icon(Icons.settings_outlined, color: AppColors.darkTextPrimary, size: 19),
                title: const Text('Settings', style: TextStyle(color: AppColors.darkTextPrimary, fontSize: 13)),
                onTap: () => _openScreen(
                  context,
                  SettingsScreen(
                    authService: widget.authService,
                    isDarkMode: widget.isDarkMode,
                    onToggleTheme: widget.onToggleTheme,
                  ),
                ),
              ),
              ListTile(
                leading: const Icon(Icons.logout, color: AppColors.dangerLightText, size: 19),
                title: const Text('Sign Out', style: TextStyle(color: AppColors.dangerLightText, fontSize: 13)),
                onTap: () {
                  Navigator.pop(context);
                  widget.authService.logout();
                },
              ),
            ],
          ),
        ),
      ),
      body: IndexedStack(
        index: safeIndex,
        children: destinations.map((d) => d.screen).toList(),
      ),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: c.surface,
          border: Border(top: BorderSide(color: c.border.withValues(alpha: 0.85))),
          boxShadow: [
            BoxShadow(
              color: context.isDarkMode
                  ? Colors.black.withValues(alpha: 0.3)
                  : AppColors.brandNavy.withValues(alpha: 0.05),
              blurRadius: 10,
              offset: const Offset(0, -3),
            ),
          ],
        ),
        child: SafeArea(
          top: false,
          child: SizedBox(
            height: 64,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 6),
              child: Row(
                children: List.generate(destinations.length, (i) {
                  final d = destinations[i];
                  final active = i == safeIndex;
                  final color = active ? c.accent : c.textSecondary;
                  return Expanded(
                    child: InkWell(
                      borderRadius: BorderRadius.circular(12),
                      onTap: () => setState(() => _selectedIndex = i),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          AnimatedContainer(
                            duration: const Duration(milliseconds: 180),
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 3),
                            decoration: BoxDecoration(
                              color: active
                                  ? c.accent.withValues(alpha: context.isDarkMode ? 0.16 : 0.12)
                                  : Colors.transparent,
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Icon(d.icon, size: 21, color: color),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            d.label,
                            style: TextStyle(
                              color: color,
                              fontSize: 10.5,
                              fontWeight: active ? FontWeight.w700 : FontWeight.w600,
                              letterSpacing: 0.25,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                  );
                }),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
