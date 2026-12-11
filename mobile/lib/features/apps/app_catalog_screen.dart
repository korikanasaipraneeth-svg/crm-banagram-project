import 'dart:async';

import 'package:flutter/material.dart';

import '../../core/security/rbac.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/user_model.dart';
import '../../services/api/crm_api_service.dart';
import '../../services/authentication/auth_service.dart';
import '../../shared/widgets/analytics_3d_screen.dart';
import '../../shared/widgets/empty_error_view.dart';
import '../../shared/widgets/module_crud_screen.dart';
import '../../shared/widgets/status_badge.dart';
import '../admin/org_admin_screen.dart';
import '../ai/ai_copilot_screen.dart';
import '../customers/customers_screen.dart';
import '../hr/hr_screen.dart';
import '../leads/leads_screen.dart';
import '../pipeline/pipeline_screen.dart';
import '../profile/profile_screen.dart';
import '../search/global_search_screen.dart';
import '../tasks/tasks_screen.dart';
import '../tickets/tickets_screen.dart';
import 'workspace_extensions_screen.dart';

class AppCatalogItem {
  final String id;
  final String name;
  final String subtitle;
  final String category;
  final IconData icon;
  final List<String>? allowedRoles;
  final Widget Function(BuildContext) builder;

  const AppCatalogItem({
    required this.id,
    required this.name,
    required this.subtitle,
    required this.category,
    required this.icon,
    this.allowedRoles,
    required this.builder,
  });
}

/// Figma nodes `96:51` (App catalog) & `93:32635`..`94:34796` (29 CRM Apps)
class AppCatalogScreen extends StatefulWidget {
  final UserModel user;
  final AuthService authService;
  final CrmApiService crmApi;
  final bool isDarkMode;
  final VoidCallback onToggleTheme;

  const AppCatalogScreen({
    super.key,
    required this.user,
    required this.authService,
    required this.crmApi,
    required this.isDarkMode,
    required this.onToggleTheme,
  });

  static List<AppCatalogItem> buildCatalog(
    UserModel user,
    AuthService authService,
    CrmApiService api,
    bool isDarkMode,
    VoidCallback onToggleTheme,
  ) {
    return [
      // SALES & REVENUE
      AppCatalogItem(
        id: 'crm',
        name: 'CRM',
        subtitle: 'Pipeline & Deals',
        category: 'SALES & REVENUE',
        icon: Icons.handshake_outlined,
        builder: (_) => Scaffold(appBar: AppBar(title: const Text('CRM Pipeline')), body: PipelineScreen(crmApi: api)),
      ),
      AppCatalogItem(
        id: 'leads',
        name: 'Leads',
        subtitle: 'Prospects & BANT',
        category: 'SALES & REVENUE',
        icon: Icons.track_changes_outlined,
        builder: (_) => Scaffold(appBar: AppBar(title: const Text('Leads')), body: LeadsScreen(crmApi: api)),
      ),
      AppCatalogItem(
        id: 'contacts',
        name: 'Contacts',
        subtitle: 'Customers & 360',
        category: 'SALES & REVENUE',
        icon: Icons.people_outline,
        builder: (_) => Scaffold(appBar: AppBar(title: const Text('Customers')), body: CustomersScreen(crmApi: api)),
      ),
      AppCatalogItem(
        id: 'reporting',
        name: 'Reporting',
        subtitle: 'Saved Reports',
        category: 'SALES & REVENUE',
        icon: Icons.trending_up,
        builder: (_) => Analytics3dScreen(
          crmApi: api,
          eyebrow: 'REPORTING',
          title: 'Reports & Insights',
          endpoint: '/api/v1/reports/saved',
          listKeys: const ['reports', 'data', 'items'],
          titleBuilder: (m) => (m['name'] ?? m['title'] ?? 'Saved Report').toString(),
          subtitleBuilder: (m) => (m['module'] ?? m['type'] ?? 'Analytics').toString(),
          statusBuilder: (_) => 'Saved',
        ),
      ),
      AppCatalogItem(
        id: 'sales',
        name: 'Sales',
        subtitle: 'Quotations & Proposals',
        category: 'SALES & REVENUE',
        icon: Icons.request_quote_outlined,
        allowedRoles: const ['Platform Admin', 'Organization Admin', 'Department Head', 'Sales Manager', 'Sales Executive', 'Business Development Executive'],
        builder: (_) => ModuleCrudScreen(
          crmApi: api,
          eyebrow: 'SALES & COMMERCE',
          title: 'Quotations',
          endpoint: '/api/v1/quotations',
          createEndpoint: '/api/v1/quotations',
          updateEndpointPrefix: '/api/v1/quotations',
          deleteEndpointPrefix: '/api/v1/quotations',
          listKeys: const ['quotations', 'data', 'items'],
          titleBuilder: (m) => (m['title'] ?? m['quoteNumber'] ?? 'Quotation').toString(),
          subtitleBuilder: (m) => '\$${m['total_amount'] ?? m['total'] ?? 0} • ${m['customer_id'] ?? ''}',
          statusBuilder: (m) => (m['status'] ?? 'Draft').toString(),
          filterStatuses: const ['Draft', 'Sent', 'Approved'],
          createFields: const [
            ModuleFormField(key: 'title', label: 'Proposal Title', required: true),
            ModuleFormField(key: 'totalAmount', label: 'Amount (USD)', keyboardType: TextInputType.number, required: true),
            ModuleFormField(key: 'status', label: 'Status', options: ['Draft', 'Sent', 'Approved']),
          ],
        ),
      ),
      AppCatalogItem(
        id: 'products',
        name: 'Products',
        subtitle: 'Catalog & SKUs',
        category: 'SALES & REVENUE',
        icon: Icons.inventory_2_outlined,
        builder: (_) => ModuleCrudScreen(
          crmApi: api,
          eyebrow: 'CATALOG',
          title: 'Products',
          endpoint: '/api/v1/products',
          createEndpoint: '/api/v1/products',
          updateEndpointPrefix: '/api/v1/products',
          deleteEndpointPrefix: '/api/v1/products',
          listKeys: const ['products', 'data', 'items'],
          titleBuilder: (m) => (m['name'] ?? 'Product').toString(),
          subtitleBuilder: (m) => 'SKU: ${m['sku'] ?? 'N/A'} • \$${m['price'] ?? 0}',
          statusBuilder: (m) => (m['status'] ?? 'Active').toString(),
          createFields: const [
            ModuleFormField(key: 'name', label: 'Product Name', required: true),
            ModuleFormField(key: 'sku', label: 'SKU', required: true),
            ModuleFormField(key: 'price', label: 'Price (USD)', keyboardType: TextInputType.number, required: true),
          ],
        ),
      ),

      // COMMERCE & FINANCE
      AppCatalogItem(
        id: 'inventory',
        name: 'Inventory',
        subtitle: 'Stock & Warehouses',
        category: 'COMMERCE & FINANCE',
        icon: Icons.warehouse_outlined,
        builder: (_) => ModuleCrudScreen(
          crmApi: api,
          eyebrow: 'SUPPLY CHAIN',
          title: 'Inventory',
          endpoint: '/api/v1/products',
          listKeys: const ['products', 'data', 'items'],
          titleBuilder: (m) => (m['name'] ?? 'SKU').toString(),
          subtitleBuilder: (m) => 'Stock: ${m['stock'] ?? m['quantity'] ?? 100} units • ${m['category'] ?? 'Standard'}',
          statusBuilder: (m) => (num.tryParse((m['stock'] ?? m['quantity'] ?? 10).toString()) ?? 10) > 0 ? 'In Stock' : 'Low Stock',
        ),
      ),
      AppCatalogItem(
        id: 'purchase',
        name: 'Purchase',
        subtitle: 'POs & Vendors',
        category: 'COMMERCE & FINANCE',
        icon: Icons.shopping_cart_outlined,
        builder: (_) => ModuleCrudScreen(
          crmApi: api,
          eyebrow: 'PROCUREMENT',
          title: 'Purchase Orders',
          endpoint: '/api/v1/purchase/orders',
          createEndpoint: '/api/v1/purchase/orders',
          listKeys: const ['orders', 'data', 'items'],
          titleBuilder: (m) => (m['poNumber'] ?? m['title'] ?? m['id'] ?? 'PO').toString(),
          subtitleBuilder: (m) => '\$${m['total'] ?? m['amount'] ?? 0} • ${m['vendorName'] ?? 'Vendor'}',
          statusBuilder: (m) => (m['status'] ?? 'Pending').toString(),
          createFields: const [
            ModuleFormField(key: 'title', label: 'PO Description', required: true),
            ModuleFormField(key: 'amount', label: 'Amount (USD)', keyboardType: TextInputType.number, required: true),
          ],
        ),
      ),
      AppCatalogItem(
        id: 'accounting',
        name: 'Accounting',
        subtitle: 'Orders & Invoices',
        category: 'COMMERCE & FINANCE',
        icon: Icons.receipt_long_outlined,
        allowedRoles: const ['Platform Admin', 'Organization Admin', 'Department Head', 'Sales Manager', 'Sales Executive', 'Business Development Executive'],
        builder: (_) => ModuleCrudScreen(
          crmApi: api,
          eyebrow: 'FINANCE',
          title: 'Orders & Invoices',
          endpoint: '/api/v1/invoices',
          createEndpoint: '/api/v1/invoices',
          listKeys: const ['invoices', 'data', 'items'],
          titleBuilder: (m) => (m['id'] ?? 'Invoice').toString(),
          subtitleBuilder: (m) => '\$${m['amount'] ?? m['totalAmount'] ?? 0} • Customer ${m['customerId'] ?? ''}',
          statusBuilder: (m) => (m['status'] ?? 'Pending').toString(),
          filterStatuses: const ['Paid', 'Unpaid', 'Pending'],
          createFields: const [
            ModuleFormField(key: 'customerId', label: 'Customer ID', required: true),
            ModuleFormField(key: 'amount', label: 'Amount (USD)', keyboardType: TextInputType.number, required: true),
          ],
        ),
      ),
      AppCatalogItem(
        id: 'subscriptions',
        name: 'Subscriptions',
        subtitle: 'Recurring Plans',
        category: 'COMMERCE & FINANCE',
        icon: Icons.autorenew,
        builder: (_) => ModuleCrudScreen(
          crmApi: api,
          eyebrow: 'MRR & BILLING',
          title: 'Subscriptions',
          endpoint: '/api/v1/operations/subscriptions',
          createEndpoint: '/api/v1/operations/subscriptions',
          listKeys: const ['subscriptions', 'data', 'items'],
          titleBuilder: (m) => (m['planName'] ?? m['name'] ?? 'Plan').toString(),
          subtitleBuilder: (m) => '\$${m['amount'] ?? 0} / ${m['interval'] ?? 'month'}',
          statusBuilder: (m) => (m['status'] ?? 'ACTIVE').toString(),
          createFields: const [
            ModuleFormField(key: 'planName', label: 'Plan Name', required: true),
            ModuleFormField(key: 'amount', label: 'Monthly Amount', keyboardType: TextInputType.number, required: true),
          ],
        ),
      ),
      AppCatalogItem(
        id: 'ecommerce',
        name: 'E-Commerce',
        subtitle: 'Storefront Catalog',
        category: 'COMMERCE & FINANCE',
        icon: Icons.shopping_bag_outlined,
        builder: (_) => ModuleCrudScreen(
          crmApi: api,
          eyebrow: 'STOREFRONT',
          title: 'E-Commerce Orders',
          endpoint: '/api/v1/orders',
          createEndpoint: '/api/v1/orders',
          listKeys: const ['orders', 'data', 'items'],
          titleBuilder: (m) => (m['id'] ?? m['orderNumber'] ?? 'Order').toString(),
          subtitleBuilder: (m) => '\$${m['totalAmount'] ?? m['total_amount'] ?? 0}',
          statusBuilder: (m) => (m['status'] ?? 'Pending').toString(),
          createFields: const [
            ModuleFormField(key: 'customerId', label: 'Customer ID', required: true),
            ModuleFormField(key: 'totalAmount', label: 'Order Total', keyboardType: TextInputType.number, required: true),
          ],
        ),
      ),
      AppCatalogItem(
        id: 'doc-signs',
        name: 'Doc Signs',
        subtitle: 'E-Signatures',
        category: 'COMMERCE & FINANCE',
        icon: Icons.draw_outlined,
        builder: (_) => ModuleCrudScreen(
          crmApi: api,
          eyebrow: 'CONTRACTS',
          title: 'Doc Signs',
          endpoint: '/api/v1/operations/doc-signs',
          createEndpoint: '/api/v1/operations/doc-signs',
          listKeys: const ['docSigns', 'requests', 'data', 'items'],
          titleBuilder: (m) => (m['title'] ?? m['documentName'] ?? 'Signature Request').toString(),
          subtitleBuilder: (m) => (m['signerEmail'] ?? m['recipient'] ?? '').toString(),
          statusBuilder: (m) => (m['status'] ?? 'PENDING').toString(),
          createFields: const [
            ModuleFormField(key: 'title', label: 'Document Title', required: true),
            ModuleFormField(key: 'signerEmail', label: 'Signer Email', required: true),
          ],
          rowActions: [
            ModuleRowAction(
              label: 'Sign Document',
              icon: Icons.edit_document,
              onExecute: (m) => api.postAction('/api/v1/operations/doc-signs/${m['id']}/sign', body: {'signatureText': user.fullName}),
            ),
          ],
        ),
      ),

      // WORK & SUPPORT
      AppCatalogItem(
        id: 'project',
        name: 'Project',
        subtitle: 'Tasks & Delivery',
        category: 'WORK & SUPPORT',
        icon: Icons.folder_copy_outlined,
        builder: (_) => Scaffold(appBar: AppBar(title: const Text('Projects & Tasks')), body: TasksScreen(crmApi: api)),
      ),
      AppCatalogItem(
        id: 'todo',
        name: 'To-Do',
        subtitle: 'Checklist & Tasks',
        category: 'WORK & SUPPORT',
        icon: Icons.check_box_outlined,
        builder: (_) => Scaffold(appBar: AppBar(title: const Text('To-Do List')), body: TasksScreen(crmApi: api)),
      ),
      AppCatalogItem(
        id: 'calendar',
        name: 'Calendar',
        subtitle: 'Activities & Schedule',
        category: 'WORK & SUPPORT',
        icon: Icons.calendar_month_outlined,
        builder: (_) => ModuleCrudScreen(
          crmApi: api,
          eyebrow: 'SCHEDULE',
          title: 'Calendar & Activities',
          endpoint: '/api/v1/activities',
          createEndpoint: '/api/v1/activities',
          listKeys: const ['activities', 'data', 'items'],
          titleBuilder: (m) => (m['title'] ?? 'Activity').toString(),
          subtitleBuilder: (m) => '${m['type'] ?? 'Meeting'} • ${m['description'] ?? ''}',
          statusBuilder: (m) => (m['type'] ?? 'Scheduled').toString(),
          createFields: const [
            ModuleFormField(key: 'title', label: 'Event / Call Title', required: true),
            ModuleFormField(key: 'type', label: 'Type', options: ['CALL', 'MEETING', 'DEMO', 'FOLLOW_UP']),
            ModuleFormField(key: 'description', label: 'Notes'),
          ],
        ),
      ),
      AppCatalogItem(
        id: 'helpdesk',
        name: 'Helpdesk',
        subtitle: 'Support & SLA',
        category: 'WORK & SUPPORT',
        icon: Icons.support_agent_outlined,
        builder: (_) => Scaffold(appBar: AppBar(title: const Text('Helpdesk')), body: TicketsScreen(crmApi: api)),
      ),
      AppCatalogItem(
        id: 'discuss',
        name: 'Discuss',
        subtitle: 'Org Rooms & Chatter',
        category: 'WORK & SUPPORT',
        icon: Icons.forum_outlined,
        builder: (_) => ModuleCrudScreen(
          crmApi: api,
          eyebrow: 'COMMUNICATION',
          title: 'Discuss Rooms',
          endpoint: '/api/v1/operations/org-rooms',
          createEndpoint: '/api/v1/operations/org-rooms',
          listKeys: const ['rooms', 'data', 'items'],
          titleBuilder: (m) => (m['name'] ?? m['title'] ?? 'Channel').toString(),
          subtitleBuilder: (m) => (m['description'] ?? m['topic'] ?? 'Organization channel').toString(),
          statusBuilder: (_) => 'Active',
          createFields: const [
            ModuleFormField(key: 'name', label: 'Channel Name', required: true),
            ModuleFormField(key: 'description', label: 'Topic'),
          ],
        ),
      ),
      AppCatalogItem(
        id: 'documents',
        name: 'Documents',
        subtitle: 'Files & Contracts',
        category: 'WORK & SUPPORT',
        icon: Icons.folder_open_outlined,
        builder: (_) => ModuleCrudScreen(
          crmApi: api,
          eyebrow: 'REPOSITORY',
          title: 'Documents',
          endpoint: '/api/v1/documents',
          createEndpoint: '/api/v1/documents',
          listKeys: const ['documents', 'data', 'items'],
          titleBuilder: (m) => (m['title'] ?? m['file_name'] ?? 'Document').toString(),
          subtitleBuilder: (m) => '${m['category'] ?? 'File'} • ${m['uploaded_by'] ?? ''}',
          statusBuilder: (m) => (m['category'] ?? 'Stored').toString(),
          createFields: const [
            ModuleFormField(key: 'title', label: 'Document Title', required: true),
            ModuleFormField(key: 'fileName', label: 'File Name (e.g. proposal.pdf)', required: true),
            ModuleFormField(key: 'category', label: 'Category', options: ['Contracts', 'Proposals', 'Policies', 'Attachments']),
            ModuleFormField(key: 'content', label: 'Document Text / Notes', maxLines: 3),
          ],
        ),
      ),

      // HR & TIME
      AppCatalogItem(
        id: 'employees',
        name: 'Employees',
        subtitle: 'HR Directory',
        category: 'HR & TIME',
        icon: Icons.badge_outlined,
        allowedRoles: const ['Platform Admin', 'Organization Admin', 'Department Head'],
        builder: (_) => OrgAdminModules.workforce(api),
      ),
      AppCatalogItem(
        id: 'timesheets',
        name: 'Timesheets',
        subtitle: 'Hours & Attendance',
        category: 'HR & TIME',
        icon: Icons.schedule_outlined,
        builder: (_) => Scaffold(appBar: AppBar(title: const Text('Timesheets & Attendance')), body: HrScreen(crmApi: api, userRole: user.role)),
      ),
      AppCatalogItem(
        id: 'timeoff',
        name: 'Time Off',
        subtitle: 'Leave & WFH',
        category: 'HR & TIME',
        icon: Icons.beach_access_outlined,
        builder: (_) => Scaffold(appBar: AppBar(title: const Text('Time Off')), body: HrScreen(crmApi: api, userRole: user.role)),
      ),
      AppCatalogItem(
        id: 'planning',
        name: 'Planning',
        subtitle: 'Shifts & Slots',
        category: 'HR & TIME',
        icon: Icons.calendar_view_week_outlined,
        builder: (_) => ModuleCrudScreen(
          crmApi: api,
          eyebrow: 'OPERATIONS',
          title: 'Planning',
          endpoint: '/api/v1/operations/planning',
          createEndpoint: '/api/v1/operations/planning',
          listKeys: const ['slots', 'planning', 'data', 'items'],
          titleBuilder: (m) => (m['title'] ?? m['project'] ?? 'Schedule Slot').toString(),
          subtitleBuilder: (m) => (m['date'] ?? m['startDate'] ?? '').toString(),
          statusBuilder: (m) => (m['status'] ?? 'PLANNED').toString(),
          createFields: const [
            ModuleFormField(key: 'title', label: 'Plan / Milestone Title', required: true),
            ModuleFormField(key: 'project', label: 'Project Name'),
          ],
        ),
      ),

      // AI, COMMS & GOVERNANCE
      AppCatalogItem(
        id: 'automation',
        name: 'Automation',
        subtitle: 'Workflows & Rules',
        category: 'AI, COMMS & GOVERNANCE',
        icon: Icons.account_tree_outlined,
        allowedRoles: const ['Platform Admin', 'Organization Admin', 'Department Head', 'Sales Manager'],
        builder: (_) => ModuleCrudScreen(
          crmApi: api,
          eyebrow: 'WORKFLOWS',
          title: 'Automation Rules',
          endpoint: '/api/v1/automation/rules',
          createEndpoint: '/api/v1/automation/rules',
          listKeys: const ['rules', 'workflows', 'data', 'items'],
          titleBuilder: (m) => (m['name'] ?? 'Workflow Rule').toString(),
          subtitleBuilder: (m) => (m['trigger'] ?? m['description'] ?? '').toString(),
          statusBuilder: (m) => (m['enabled'] == true ? 'Active' : 'Paused'),
          createFields: const [
            ModuleFormField(key: 'name', label: 'Rule Name', required: true),
            ModuleFormField(key: 'trigger', label: 'Trigger Event', options: ['LEAD_CREATED', 'DEAL_STAGE_CHANGED', 'TICKET_ESCALATED']),
          ],
        ),
      ),
      AppCatalogItem(
        id: 'dashboards',
        name: 'Dashboards',
        subtitle: 'Executive KPIs',
        category: 'AI, COMMS & GOVERNANCE',
        icon: Icons.dashboard_outlined,
        builder: (_) => Scaffold(
          appBar: AppBar(title: const Text('Executive Analytics')),
          body: ModuleCrudScreen(
            crmApi: api,
            eyebrow: 'INTELLIGENCE',
            title: 'Approvals & KPIs',
            endpoint: '/api/v1/approvals',
            listKeys: const ['approvals', 'data', 'items'],
            titleBuilder: (m) => (m['title'] ?? m['type'] ?? 'Approval').toString(),
            subtitleBuilder: (m) => (m['reason'] ?? m['requesterName'] ?? '').toString(),
            statusBuilder: (m) => (m['status'] ?? 'Pending').toString(),
            showAppBar: false,
            rowActions: [
              ModuleRowAction(
                label: 'Approve',
                icon: Icons.check_circle_outline,
                onExecute: (m) => api.actOnApproval(m['id'].toString(), 'approve'),
              ),
              ModuleRowAction(
                label: 'Reject',
                icon: Icons.cancel_outlined,
                onExecute: (m) => api.actOnApproval(m['id'].toString(), 'reject'),
              ),
            ],
          ),
        ),
      ),
      AppCatalogItem(
        id: 'ai',
        name: 'AI Studio',
        subtitle: 'Copilot & HITL',
        category: 'AI, COMMS & GOVERNANCE',
        icon: Icons.auto_awesome_outlined,
        builder: (_) => AiCopilotScreen(crmApi: api),
      ),
      AppCatalogItem(
        id: 'whatsapp',
        name: 'WhatsApp',
        subtitle: 'Client Messaging',
        category: 'AI, COMMS & GOVERNANCE',
        icon: Icons.chat_outlined,
        builder: (_) => ModuleCrudScreen(
          crmApi: api,
          eyebrow: 'OUTREACH',
          title: 'WhatsApp Messaging',
          endpoint: '/api/v1/marketing/whatsapp',
          createEndpoint: '/api/v1/marketing/whatsapp',
          listKeys: const ['messages', 'data', 'items'],
          titleBuilder: (m) => (m['recipient'] ?? m['to'] ?? 'Contact').toString(),
          subtitleBuilder: (m) => (m['body'] ?? m['message'] ?? '').toString(),
          statusBuilder: (m) => (m['status'] ?? 'Sent').toString(),
          createFields: const [
            ModuleFormField(key: 'to', label: 'Phone (E.164 e.g. +15551234567)', required: true),
            ModuleFormField(key: 'body', label: 'Message Body', maxLines: 3, required: true),
          ],
        ),
      ),
      AppCatalogItem(
        id: 'email-marketing',
        name: 'Email Marketing',
        subtitle: 'Campaigns',
        category: 'AI, COMMS & GOVERNANCE',
        icon: Icons.campaign_outlined,
        builder: (_) => ModuleCrudScreen(
          crmApi: api,
          eyebrow: 'MARKETING',
          title: 'Email Campaigns',
          endpoint: '/api/v1/marketing/campaigns',
          createEndpoint: '/api/v1/marketing/campaigns',
          listKeys: const ['campaigns', 'data', 'items'],
          titleBuilder: (m) => (m['name'] ?? m['subject'] ?? 'Campaign').toString(),
          subtitleBuilder: (m) => (m['subject'] ?? '').toString(),
          statusBuilder: (m) => (m['status'] ?? 'Draft').toString(),
          createFields: const [
            ModuleFormField(key: 'name', label: 'Campaign Name', required: true),
            ModuleFormField(key: 'subject', label: 'Email Subject', required: true),
            ModuleFormField(key: 'body', label: 'Email Content', maxLines: 3),
          ],
        ),
      ),
      AppCatalogItem(
        id: 'analytics',
        name: 'Analytics',
        subtitle: 'App-Wide Insights',
        category: 'AI, COMMS & GOVERNANCE',
        icon: Icons.bar_chart_outlined,
        builder: (_) => Analytics3dScreen(
          crmApi: api,
          eyebrow: 'AUDIT & INSIGHTS',
          title: '3D Analytics & Audit',
          endpoint: '/api/v1/ai/audit-logs',
          listKeys: const ['logs', 'auditLogs', 'data', 'items'],
          titleBuilder: (m) => (m['action'] ?? m['event'] ?? 'Audit Event').toString(),
          subtitleBuilder: (m) => '${m['actorName'] ?? m['actor'] ?? 'System'} • ${m['createdAt'] ?? ''}',
          statusBuilder: (m) => (m['result'] ?? 'Logged').toString(),
        ),
      ),
      AppCatalogItem(
        id: 'settings',
        name: 'Settings',
        subtitle: 'Preferences',
        category: 'AI, COMMS & GOVERNANCE',
        icon: Icons.settings_outlined,
        builder: (_) => SettingsScreen(
          authService: authService,
          isDarkMode: isDarkMode,
          onToggleTheme: onToggleTheme,
        ),
      ),
    ];
  }

  @override
  State<AppCatalogScreen> createState() => _AppCatalogScreenState();
}

class _AppCatalogScreenState extends State<AppCatalogScreen> {
  String _query = '';
  final TextEditingController _searchController = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  final GlobalKey _catalogKey = GlobalKey();
  late final ValueNotifier<DateTime> _clockNow = ValueNotifier<DateTime>(DateTime.now());
  Timer? _clockTimer;

  String _leadsCount = '6';
  String _pipelineText = '\$624K';
  String _ticketsCount = '0';
  String _tasksCount = '2';

  @override
  void initState() {
    super.initState();
    _clockTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) _clockNow.value = DateTime.now();
    });
    _hydrateTelemetry();
  }

  Future<void> _hydrateTelemetry() async {
    try {
      final summary = await widget.crmApi.getAnalyticsSummary();
      if (!mounted || summary.isEmpty) return;
      final leads = summary['totalLeads'] ?? summary['leads'] ?? summary['leadsCount'];
      final pipelineRaw = summary['totalPipeline'] ?? summary['openPipeline'] ?? summary['pipelineValue'];
      final tickets = summary['openTickets'] ?? summary['ticketsCount'] ?? summary['tickets'];
      final tasks = summary['pendingTasks'] ?? summary['tasksCount'] ?? summary['tasks'];
      setState(() {
        if (leads != null) _leadsCount = '$leads';
        final pipeNum = double.tryParse('${pipelineRaw ?? ''}');
        if (pipeNum != null && pipeNum > 0) {
          if (pipeNum >= 1000000) {
            _pipelineText = '\$${(pipeNum / 1000000).toStringAsFixed(1)}M';
          } else if (pipeNum >= 1000) {
            _pipelineText = '\$${(pipeNum / 1000).round()}K';
          } else {
            _pipelineText = '\$${pipeNum.round()}';
          }
        }
        if (tickets != null) _ticketsCount = '$tickets';
        if (tasks != null) _tasksCount = '$tasks';
      });
    } catch (_) {
      // Keep fast fallback telemetry when offline or unauthenticated
    }
  }

  @override
  void dispose() {
    _clockTimer?.cancel();
    _clockNow.dispose();
    _searchController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  String _greetingText() {
    final hour = DateTime.now().hour;
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  String _formattedClock(DateTime now) {
    final h12 = now.hour % 12 == 0 ? 12 : now.hour % 12;
    final hh = h12.toString().padLeft(2, '0');
    final mm = now.minute.toString().padLeft(2, '0');
    final ss = now.second.toString().padLeft(2, '0');
    final suffix = now.hour >= 12 ? 'PM' : 'AM';
    return '$hh:$mm:$ss $suffix';
  }

  void _openItem(AppCatalogItem item) {
    final allowed = CanonicalRoles.canAccessRoute(widget.user.role, item.allowedRoles);
    if (!allowed) {
      Navigator.of(context).push(
        MaterialPageRoute(
          builder: (_) => AccessRestrictedScreen(
            moduleName: item.name,
            currentRole: CanonicalRoles.normalize(widget.user.role),
            currentRank: CanonicalRoles.rankOf(widget.user.role),
            requiredPrivilege: item.allowedRoles?.join(' / ') ?? 'Elevated Role',
          ),
        ),
      );
      return;
    }
    Navigator.of(context).push(MaterialPageRoute(builder: item.builder));
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final all = AppCatalogScreen.buildCatalog(
      widget.user,
      widget.authService,
      widget.crmApi,
      widget.isDarkMode,
      widget.onToggleTheme,
    );

    final visible = all.where((item) {
      if (_query.isEmpty) return true;
      final q = _query.toLowerCase();
      return item.name.toLowerCase().contains(q) ||
          item.subtitle.toLowerCase().contains(q) ||
          item.category.toLowerCase().contains(q);
    }).toList();

    final categories = <String>[];
    for (final item in visible) {
      if (!categories.contains(item.category)) categories.add(item.category);
    }

    final folderSpecs = [
      (
        title: 'Suggestions',
        category: categories.isNotEmpty ? categories.first : 'SALES & REVENUE',
        tiles: [
          (id: 'crm', icon: Icons.handshake_outlined, color: AppColors.brandNavy, badge: '22'),
          (id: 'leads', icon: Icons.track_changes_outlined, color: const Color(0xFF1E3252), badge: '6'),
          (id: 'documents', icon: Icons.description_outlined, color: AppColors.danger, badge: null),
        ],
        miniIcons: [
          (icon: Icons.folder_outlined, color: const Color(0xFF364764)),
          (icon: Icons.support_outlined, color: AppColors.brandTeal),
          (icon: Icons.badge_outlined, color: AppColors.brandGold),
          (icon: Icons.grid_view_rounded, color: AppColors.brandNavy),
        ],
      ),
      (
        title: 'Sales & Revenue',
        category: 'SALES & REVENUE',
        tiles: [
          (id: 'sales', icon: Icons.view_kanban_outlined, color: AppColors.brandTeal, badge: null),
          (id: 'contacts', icon: Icons.groups_outlined, color: const Color(0xFF006B5D), badge: '20'),
          (id: 'accounting', icon: Icons.request_quote_outlined, color: AppColors.brandGold, badge: null),
        ],
        miniIcons: [
          (icon: Icons.inventory_2_outlined, color: AppColors.brandGold),
          (icon: Icons.sync, color: const Color(0xFF1E3252)),
          (icon: Icons.trending_up, color: AppColors.danger),
          (icon: Icons.storefront_outlined, color: AppColors.brandNavy),
        ],
      ),
      (
        title: 'HR & Time',
        category: 'HR & TIME',
        tiles: [
          (id: 'employees', icon: Icons.badge_outlined, color: const Color(0xFF775A00), badge: null),
          (id: 'timesheets', icon: Icons.schedule_outlined, color: AppColors.brandTeal, badge: null),
          (id: 'time-off', icon: Icons.beach_access_outlined, color: const Color(0xFF006B5D), badge: null),
        ],
        miniIcons: [
          (icon: Icons.check_box_outlined, color: const Color(0xFF1E3252)),
          (icon: Icons.calendar_today_outlined, color: AppColors.brandGold),
          (icon: Icons.view_in_ar_outlined, color: AppColors.brandTeal),
          (icon: Icons.shopping_cart_outlined, color: AppColors.brandNavy),
        ],
      ),
      (
        title: 'AI & Comms',
        category: 'AI, COMMS & GOVERNANCE',
        tiles: [
          (id: 'ai-studio', icon: Icons.memory_outlined, color: const Color(0xFF1E3252), badge: null),
          (id: 'discuss', icon: Icons.chat_bubble_outline, color: const Color(0xFF006B5D), badge: null),
          (id: 'email-marketing', icon: Icons.mail_outline, color: AppColors.danger, badge: null),
        ],
        miniIcons: [
          (icon: Icons.account_tree_outlined, color: const Color(0xFF1E3252)),
          (icon: Icons.forum_outlined, color: AppColors.brandTeal),
          (icon: Icons.draw_outlined, color: const Color(0xFF006B5D)),
          (icon: Icons.smart_toy_outlined, color: AppColors.brandGold),
        ],
      ),
      (
        title: 'Finance & Docs',
        category: 'COMMERCE & FINANCE',
        tiles: [
          (id: 'purchase', icon: Icons.account_balance_outlined, color: AppColors.danger, badge: null),
          (id: 'documents', icon: Icons.folder_outlined, color: const Color(0xFF775A00), badge: null),
          (id: 'accounting', icon: Icons.receipt_long_outlined, color: const Color(0xFF1E3252), badge: null),
        ],
        miniIcons: [
          (icon: Icons.payments_outlined, color: AppColors.brandGold),
          (icon: Icons.bar_chart_outlined, color: AppColors.brandNavy),
          (icon: Icons.description_outlined, color: AppColors.brandTeal),
          (icon: Icons.assignment_turned_in_outlined, color: const Color(0xFF1E3252)),
        ],
      ),
      (
        title: 'Governance',
        category: 'WORK & SUPPORT',
        tiles: [
          (id: 'analytics', icon: Icons.admin_panel_settings_outlined, color: const Color(0xFF1E3252), badge: null),
          (id: 'to-do', icon: Icons.check_box_outlined, color: AppColors.brandNavy, badge: '2'),
          (id: 'settings', icon: Icons.settings_outlined, color: const Color(0xFF1E3252), badge: null),
        ],
        miniIcons: [
          (icon: Icons.verified_user_outlined, color: const Color(0xFF006B5D)),
          (icon: Icons.history, color: const Color(0xFF775A00)),
          (icon: Icons.monitor_heart_outlined, color: const Color(0xFF1E3252)),
          (icon: Icons.lock_outline, color: AppColors.danger),
        ],
      ),
    ];

    return ListView(
      controller: _scrollController,
      padding: const EdgeInsets.all(16),
      children: [
        // Figma 75:382 Rounded Search Bar ("App Library")
        TextField(
          controller: _searchController,
          onChanged: (v) => setState(() => _query = v.trim()),
          decoration: InputDecoration(
            hintText: 'App Library',
            filled: true,
            fillColor: c.card,
            isDense: true,
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
            prefixIcon: const Icon(Icons.search, size: 20),
            suffixIcon: _query.isNotEmpty
                ? IconButton(
                    icon: const Icon(Icons.close, size: 18),
                    onPressed: () {
                      _searchController.clear();
                      setState(() => _query = '');
                    },
                  )
                : null,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(999)),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(999),
              borderSide: BorderSide(color: c.border),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(999),
              borderSide: BorderSide(color: c.accent, width: 1.5),
            ),
          ),
        ),
        const SizedBox(height: 12),

        // Figma 75:382 Greeting + Live Monospace Clock + 4-KPI Ribbon
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: context.hrx3dCard(radius: 16, tint: c.accent),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 8,
                    height: 8,
                    decoration: const BoxDecoration(color: AppColors.brandMint, shape: BoxShape.circle),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      '${_greetingText()}, ${widget.user.firstName.isNotEmpty ? widget.user.firstName : 'Workspace'}',
                      style: TextStyle(color: c.textPrimary, fontSize: 14, fontWeight: FontWeight.w700),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  ValueListenableBuilder<DateTime>(
                    valueListenable: _clockNow,
                    builder: (_, now, _) => Text(
                      _formattedClock(now),
                      style: TextStyle(
                        color: c.accent,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        fontFamily: 'monospace',
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Divider(height: 1, color: c.border.withValues(alpha: 0.55)),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: _MiniStat(
                      label: 'Leads',
                      value: _leadsCount,
                      color: c.textPrimary,
                      onTap: () => _openItem(all.firstWhere((e) => e.id == 'leads', orElse: () => all.first)),
                    ),
                  ),
                  Expanded(
                    child: _MiniStat(
                      label: 'Pipeline',
                      value: _pipelineText,
                      color: c.accent,
                      onTap: () => _openItem(all.firstWhere((e) => e.id == 'pipeline' || e.id == 'deals', orElse: () => all.first)),
                    ),
                  ),
                  Expanded(
                    child: _MiniStat(
                      label: 'Tickets',
                      value: _ticketsCount,
                      color: c.goldText,
                      onTap: () => _openItem(all.firstWhere((e) => e.id == 'tickets' || e.id == 'helpdesk', orElse: () => all.first)),
                    ),
                  ),
                  Expanded(
                    child: _MiniStat(
                      label: 'Tasks',
                      value: _tasksCount,
                      color: c.textPrimary,
                      onTap: () => _openItem(all.firstWhere((e) => e.id == 'tasks' || e.id == 'to-do', orElse: () => all.first)),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),

        if (_query.isEmpty) ...[
          // Figma 75:382 Exact Square iOS-Style 2x3 App Library Folder Grid
          LayoutBuilder(
            builder: (context, constraints) {
              const spacing = 12.0;
              final cols = constraints.maxWidth >= 560 ? 3 : 2;
              final folderSize = (constraints.maxWidth - (cols - 1) * spacing) / cols;
              const labelHeight = 28.0;
              return GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: folderSpecs.length,
                gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: cols,
                  crossAxisSpacing: spacing,
                  mainAxisSpacing: 14,
                  mainAxisExtent: folderSize + labelHeight,
                ),
                itemBuilder: (ctx, idx) {
                  final spec = folderSpecs[idx];
                  final catItems = all.where((e) => e.category == spec.category).toList();
                  void openFolder() {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => _FolderLaunchPadScreen(
                          category: spec.title,
                          userRole: widget.user.role,
                          items: catItems,
                          onOpenItem: _openItem,
                        ),
                      ),
                    );
                  }

                  Widget buildAppTile(({String id, IconData icon, Color color, String? badge}) t) {
                    final target = all.firstWhere(
                      (item) => item.id == t.id,
                      orElse: () => all.first,
                    );
                    return GestureDetector(
                      onTap: () => _openItem(target),
                      child: Stack(
                        clipBehavior: Clip.none,
                        children: [
                          Container(
                            width: double.infinity,
                            height: double.infinity,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: t.color,
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: Icon(t.icon, color: Colors.white, size: 22),
                          ),
                          if (t.badge != null)
                            Positioned(
                              top: -4,
                              right: -4,
                              child: Container(
                                constraints: const BoxConstraints(minWidth: 18, minHeight: 18),
                                alignment: Alignment.center,
                                padding: EdgeInsets.symmetric(
                                  horizontal: t.badge!.length > 1 ? 5 : 4,
                                  vertical: 1,
                                ),
                                decoration: BoxDecoration(
                                  color: AppColors.danger,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Text(
                                  t.badge!,
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 9,
                                    fontWeight: FontWeight.w700,
                                    height: 1.1,
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                    );
                  }

                  Widget buildMiniCell(({IconData icon, Color color}) mini) {
                    return Container(
                      width: double.infinity,
                      height: double.infinity,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: mini.color,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Icon(mini.icon, color: Colors.white, size: 12),
                    );
                  }

                  return Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      SizedBox(
                        width: folderSize,
                        height: folderSize,
                        child: GestureDetector(
                          onTap: openFolder,
                          child: Container(
                            padding: const EdgeInsets.all(11),
                            decoration: context.hrx3dCard(radius: 22),
                            child: Column(
                              children: [
                                Expanded(
                                  child: Row(
                                    children: [
                                      Expanded(child: buildAppTile(spec.tiles[0])),
                                      const SizedBox(width: 9),
                                      Expanded(child: buildAppTile(spec.tiles[1])),
                                    ],
                                  ),
                                ),
                                const SizedBox(height: 9),
                                Expanded(
                                  child: Row(
                                    children: [
                                      Expanded(child: buildAppTile(spec.tiles[2])),
                                      const SizedBox(width: 9),
                                      Expanded(
                                        child: GestureDetector(
                                          onTap: openFolder,
                                          child: Container(
                                            padding: const EdgeInsets.all(5),
                                            decoration: BoxDecoration(
                                              color: c.elevated,
                                              borderRadius: BorderRadius.circular(14),
                                              border: Border.all(color: c.border),
                                            ),
                                            child: Column(
                                              children: [
                                                Expanded(
                                                  child: Row(
                                                    children: [
                                                      Expanded(child: buildMiniCell(spec.miniIcons[0])),
                                                      const SizedBox(width: 4),
                                                      Expanded(child: buildMiniCell(spec.miniIcons[1])),
                                                    ],
                                                  ),
                                                ),
                                                const SizedBox(height: 4),
                                                Expanded(
                                                  child: Row(
                                                    children: [
                                                      Expanded(child: buildMiniCell(spec.miniIcons[2])),
                                                      const SizedBox(width: 4),
                                                      Expanded(child: buildMiniCell(spec.miniIcons[3])),
                                                    ],
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 7),
                      InkWell(
                        borderRadius: BorderRadius.circular(6),
                        onTap: openFolder,
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 4),
                          child: Text(
                            spec.title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            textAlign: TextAlign.center,
                            style: TextStyle(color: c.textPrimary, fontSize: 13, fontWeight: FontWeight.w600),
                          ),
                        ),
                      ),
                    ],
                  );
                },
              );
            },
          ),
          const SizedBox(height: 14),

          // Twin Action Buttons matching Figma 75:382 bottom ("All apps" | "Role workspaces")
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    backgroundColor: c.card,
                    foregroundColor: c.accent,
                    side: BorderSide(color: c.border),
                    minimumSize: const Size(0, 44),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  onPressed: () {
                    final ctx = _catalogKey.currentContext;
                    if (ctx != null) {
                      Scrollable.ensureVisible(ctx, duration: const Duration(milliseconds: 300));
                    }
                  },
                  child: const Text('All apps', style: TextStyle(fontWeight: FontWeight.w700)),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    backgroundColor: c.card,
                    foregroundColor: c.accent,
                    side: BorderSide(color: c.border),
                    minimumSize: const Size(0, 44),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => RoleWorkspacesScreen(
                        currentUser: widget.user,
                        crmApi: widget.crmApi,
                      ),
                    ),
                  ),
                  child: const Text('Role workspaces', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontWeight: FontWeight.w700)),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          OutlinedButton(
            style: OutlinedButton.styleFrom(
              backgroundColor: c.card,
              foregroundColor: c.textPrimary,
              side: BorderSide(color: c.accent.withValues(alpha: 0.35)),
              minimumSize: const Size.fromHeight(46),
              padding: const EdgeInsets.symmetric(horizontal: 16),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            ),
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => WorkspaceExtensionsScreen(
                  user: widget.user,
                  crmApi: widget.crmApi,
                  onToggleTheme: widget.onToggleTheme,
                ),
              ),
            ),
            child: Row(
              children: [
                Icon(Icons.extension_outlined, size: 18, color: c.accent),
                const SizedBox(width: 10),
                const Expanded(
                  child: Text(
                    'Workspace extensions',
                    style: TextStyle(fontWeight: FontWeight.w700),
                  ),
                ),
                Icon(Icons.chevron_right, size: 18, color: c.accent),
              ],
            ),
          ),
          const SizedBox(height: 18),
        ],
        if (_query.isNotEmpty && visible.isEmpty)
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: c.card,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: c.border),
            ),
            child: Column(
              children: [
                Icon(Icons.search_off_rounded, size: 32, color: c.textSecondary),
                const SizedBox(height: 8),
                Text(
                  'No apps found for "$_query"',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: c.textPrimary, fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ),

        // Figma 96:51 Full 29-Module Catalog Section
        Column(
          key: _catalogKey,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('TENANTHRX CRM / APP LIBRARY',
                style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 0.55)),
            Text('App catalog (${all.length})', style: Theme.of(context).textTheme.headlineSmall),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          'Open a module directly or search across all 29 workspace applications.',
          style: TextStyle(color: c.textSecondary, fontSize: 13),
        ),
        const SizedBox(height: 12),
        SizedBox(
          height: 36,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: categories.length,
            separatorBuilder: (_, _) => const SizedBox(width: 8),
            itemBuilder: (ctx, i) {
              final cat = categories[i];
              return ActionChip(
                backgroundColor: c.card,
                side: BorderSide(color: c.border),
                label: Text(
                  cat,
                  style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600),
                ),
                onPressed: () {
                  final catItems = all.where((e) => e.category == cat).toList();
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => _FolderLaunchPadScreen(
                        category: cat,
                        userRole: widget.user.role,
                        items: catItems,
                        onOpenItem: _openItem,
                      ),
                    ),
                  );
                },
              );
            },
          ),
        ),
        const SizedBox(height: 16),
        ...categories.map((cat) {
          final items = visible.where((e) => e.category == cat).toList();
          return Padding(
            padding: const EdgeInsets.only(bottom: 18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  cat,
                  style: TextStyle(
                    color: c.accent,
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.55,
                  ),
                ),
                const SizedBox(height: 8),
                GridView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: items.length,
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 3,
                    crossAxisSpacing: 8,
                    mainAxisSpacing: 8,
                    childAspectRatio: 1.08,
                  ),
                  itemBuilder: (ctx, i) {
                    final item = items[i];
                    final allowed = CanonicalRoles.canAccessRoute(widget.user.role, item.allowedRoles);
                    return Container(
                      decoration: context.hrx3dCard(radius: 14, tint: allowed ? c.accent : null),
                      child: Material(
                        color: Colors.transparent,
                        borderRadius: BorderRadius.circular(14),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(14),
                          onTap: () => _openItem(item),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(
                                  item.icon,
                                  size: 20,
                                  color: allowed ? c.accent : c.textSecondary.withValues(alpha: 0.5),
                                ),
                                const SizedBox(height: 4),
                                Flexible(
                                  child: Text(
                                    item.name,
                                    textAlign: TextAlign.center,
                                    style: TextStyle(
                                      color: allowed ? c.textPrimary : c.textSecondary,
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w600,
                                    ),
                                    maxLines: 2,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ],
            ),
          );
        }),
      ],
    );
  }
}

/// Figma node `96:2` — Role Workspaces & RBAC Scope Explorer
class RoleWorkspacesScreen extends StatelessWidget {
  final UserModel currentUser;
  final CrmApiService crmApi;

  const RoleWorkspacesScreen({
    super.key,
    required this.currentUser,
    required this.crmApi,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final activeRole = CanonicalRoles.normalize(currentUser.role);
    final activeRank = CanonicalRoles.rankOf(currentUser.role);

    const descriptors = [
      (CanonicalRoles.platformAdmin, 'Platform & tenants'),
      (CanonicalRoles.orgAdmin, 'People & operations'),
      (CanonicalRoles.regionalManager, 'Branches & territory'),
      (CanonicalRoles.departmentHead, 'Workforce & delivery'),
      (CanonicalRoles.salesManager, 'Pipeline & approvals'),
      (CanonicalRoles.teamLead, 'Squad & tasks'),
      (CanonicalRoles.salesExecutive, 'Accounts & follow-ups'),
      (CanonicalRoles.bde, 'Leads & BANT'),
      (CanonicalRoles.customer, 'Orders & support'),
    ];

    return Scaffold(
      appBar: AppBar(title: const Text('Choose a workspace')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text('TENANTHRX CRM / PROTOTYPE',
              style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 0.55)),
          const SizedBox(height: 2),
          Text('Choose a workspace', style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 4),
          Text(
            'Explore nine canonical roles ($activeRole • Rank $activeRank). Restricted scopes enforce HTTP 403 isolation.',
            style: TextStyle(color: c.textSecondary, fontSize: 13),
          ),
          const SizedBox(height: 14),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: descriptors.length,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              crossAxisSpacing: 8,
              mainAxisSpacing: 8,
              childAspectRatio: 1.75,
            ),
            itemBuilder: (ctx, i) {
              final d = descriptors[i];
              final rank = CanonicalRoles.rankOf(d.$1);
              final isMine = d.$1 == activeRole;
              return Material(
                color: c.card,
                borderRadius: BorderRadius.circular(14),
                child: InkWell(
                  borderRadius: BorderRadius.circular(14),
                  onTap: () {
                    if (activeRank < rank && activeRole != CanonicalRoles.platformAdmin) {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => AccessRestrictedScreen(
                            moduleName: '${d.$1} Workspace',
                            currentRole: activeRole,
                            currentRank: activeRank,
                            requiredPrivilege: '${d.$1} (Rank $rank)',
                          ),
                        ),
                      );
                    } else {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text('Active scope covers ${d.$1} (Rank $rank).')),
                      );
                    }
                  },
                  child: Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: isMine ? c.accent : c.border),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text('Rank $rank', style: TextStyle(color: c.accent, fontSize: 10, fontWeight: FontWeight.w700)),
                            if (isMine) const StatusBadge(label: 'Active'),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(d.$1, style: TextStyle(color: c.textPrimary, fontSize: 13, fontWeight: FontWeight.w700), maxLines: 1, overflow: TextOverflow.ellipsis),
                        Text(d.$2, style: TextStyle(color: c.textSecondary, fontSize: 11), maxLines: 1, overflow: TextOverflow.ellipsis),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
          const SizedBox(height: 18),
          Text('SHARED PREVIEWS',
              style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w700, letterSpacing: 0.55)),
          const SizedBox(height: 8),
          OutlinedButton(
            style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(44)),
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => WorkspaceExtensionsScreen(
                  user: currentUser,
                  crmApi: crmApi,
                ),
              ),
            ),
            child: const Text('Workspace extensions'),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(minimumSize: const Size(0, 44)),
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => GlobalSearchScreen(crmApi: crmApi)),
                  ),
                  child: const Text('Global search', maxLines: 1, overflow: TextOverflow.ellipsis),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(minimumSize: const Size(0, 44)),
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => AccessRestrictedScreen(
                        moduleName: 'Restricted Policy Preview',
                        currentRole: activeRole,
                        currentRank: activeRank,
                        requiredPrivilege: 'Higher Role Clearance',
                      ),
                    ),
                  ),
                  child: const Text('Access restricted', maxLines: 1, overflow: TextOverflow.ellipsis),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _MiniStat extends StatelessWidget {
  final String label;
  final String value;
  final Color color;
  final VoidCallback? onTap;

  const _MiniStat({
    required this.label,
    required this.value,
    required this.color,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return InkWell(
      borderRadius: BorderRadius.circular(8),
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 2),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: TextStyle(color: c.textSecondary, fontSize: 11)),
            Text(value, style: TextStyle(color: color, fontSize: 15, fontWeight: FontWeight.w700)),
          ],
        ),
      ),
    );
  }
}

/// Figma node `75:640` — App Library Category Folder Launch Pad
class _FolderLaunchPadScreen extends StatelessWidget {
  final String category;
  final String userRole;
  final List<AppCatalogItem> items;
  final void Function(AppCatalogItem item) onOpenItem;

  const _FolderLaunchPadScreen({
    required this.category,
    required this.userRole,
    required this.items,
    required this.onOpenItem,
  });

  static const List<Color> _tileColors = [
    AppColors.brandTeal,
    AppColors.brandNavy,
    AppColors.brandGold,
    AppColors.danger,
  ];

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final normRole = CanonicalRoles.normalize(userRole);
    return Scaffold(
      appBar: AppBar(title: Text(category)),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: c.card,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: c.border),
            ),
            child: Column(
              children: [
                Text(
                  category,
                  style: Theme.of(context).textTheme.headlineSmall,
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 4),
                Text(
                  '${items.length} Enterprise Apps • $normRole',
                  style: TextStyle(color: c.textSecondary, fontSize: 13),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 20),
                GridView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: items.length,
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 3,
                    crossAxisSpacing: 12,
                    mainAxisSpacing: 14,
                    childAspectRatio: 0.9,
                  ),
                  itemBuilder: (ctx, i) {
                    final item = items[i];
                    final allowed = CanonicalRoles.canAccessRoute(userRole, item.allowedRoles);
                    final tileColor = allowed
                        ? _tileColors[i % _tileColors.length]
                        : c.elevated;
                    return InkWell(
                      borderRadius: BorderRadius.circular(14),
                      onTap: () => onOpenItem(item),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Stack(
                            clipBehavior: Clip.none,
                            children: [
                              Container(
                                width: 54,
                                height: 54,
                                decoration: BoxDecoration(
                                  color: tileColor,
                                  borderRadius: BorderRadius.circular(16),
                                  border: allowed ? null : Border.all(color: c.border),
                                ),
                                child: Icon(
                                  item.icon,
                                  color: allowed ? Colors.white : c.textSecondary,
                                  size: 26,
                                ),
                              ),
                              if (!allowed)
                                Positioned(
                                  right: -3,
                                  bottom: -3,
                                  child: Container(
                                    width: 18,
                                    height: 18,
                                    decoration: BoxDecoration(
                                      color: c.card,
                                      shape: BoxShape.circle,
                                      border: Border.all(color: c.border),
                                    ),
                                    child: Icon(Icons.lock_outline, size: 11, color: c.textSecondary),
                                  ),
                                ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          Text(
                            item.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              color: allowed ? c.textPrimary : c.textSecondary,
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
                const SizedBox(height: 20),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  decoration: BoxDecoration(
                    color: c.elevated,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: c.border),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'LIVE WORKSPACE',
                              style: TextStyle(
                                color: c.accent,
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 0.55,
                              ),
                            ),
                            Text(
                              'Tap any app icon to launch module',
                              style: TextStyle(color: c.textSecondary, fontSize: 12),
                            ),
                          ],
                        ),
                      ),
                      Icon(Icons.touch_app_outlined, color: c.accent, size: 22),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
