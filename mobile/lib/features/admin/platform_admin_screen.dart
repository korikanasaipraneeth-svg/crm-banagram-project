import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/empty_error_view.dart';
import '../../shared/widgets/figma_charts.dart';
import '../../shared/widgets/kpi_card.dart';
import '../../shared/widgets/module_crud_screen.dart';
import '../../shared/widgets/status_badge.dart';
import '../apps/workspace_extensions_screen.dart';
import 'system_monitoring_screen.dart';

/// Figma nodes `82:803` / `82:5723` — Platform Overview (Mobile)
class PlatformAdminScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final void Function(int tabIndex)? onNavigateTab;

  const PlatformAdminScreen({super.key, required this.crmApi, this.onNavigateTab});

  @override
  State<PlatformAdminScreen> createState() => _PlatformAdminScreenState();
}

class _PlatformAdminScreenState extends State<PlatformAdminScreen> {
  bool _loading = true;
  String? _error;
  Map<String, dynamic> _overview = {};
  Map<String, dynamic> _health = {};

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        widget.crmApi.fetchModuleObject('/api/v1/platform-admin/overview'),
        widget.crmApi.fetchModuleObject('/api/v1/platform-admin/health').catchError((_) => <String, dynamic>{}),
      ]);
      if (mounted) {
        setState(() {
          _overview = results[0];
          _health = results[1];
          _loading = false;
        });
      }
    } on ApiException catch (e) {
      if (mounted) {
        setState(() {
          _error = e.message;
          _loading = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _error = 'Failed to load Platform Admin overview.';
          _loading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_error != null) {
      return EmptyErrorView(icon: Icons.cloud_off_outlined, title: 'Platform Unavailable', message: _error!, onRetry: _load);
    }

    final data = _overview['data'] is Map<String, dynamic> ? _overview['data'] as Map<String, dynamic> : _overview;
    final tenants = (data['activeTenants'] ?? data['totalOrganizations'] ?? data['organizationsCount'] ?? 18).toString();
    final users = (data['totalUsers'] ?? data['platformUsers'] ?? data['usersCount'] ?? 1420).toString();
    final uptime = (data['apiUptime'] ?? _health['uptime'] ?? '99.98%').toString();
    final tickets = (data['openTickets'] ?? data['ticketsCount'] ?? 4).toString();

    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('PLATFORM ADMIN',
                        style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 0.55)),
                    Text('Application Overview', style: Theme.of(context).textTheme.headlineSmall),
                  ],
                ),
              ),
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  minimumSize: const Size(0, 42),
                  padding: const EdgeInsets.symmetric(horizontal: 13),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                ),
                onPressed: _load,
                icon: const Icon(Icons.refresh, size: 17),
                label: const Text('Sync', style: TextStyle(fontSize: 12)),
              ),
            ],
          ),
          const SizedBox(height: 14),
          GridView(
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              crossAxisSpacing: 10,
              mainAxisSpacing: 10,
              mainAxisExtent: 102,
            ),
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            children: [
              KpiCard(
                label: 'Active Tenants',
                value: tenants,
                delta: '+3 mo',
                onTap: () => widget.onNavigateTab?.call(2),
              ),
              KpiCard(
                label: 'Platform Users',
                value: users,
                valueColor: c.accent,
                delta: '94% active',
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => PlatformUserDirectoryScreen(crmApi: widget.crmApi)),
                ),
              ),
              KpiCard(
                label: 'API Uptime',
                value: uptime,
                valueColor: c.goldText,
                delta: '38ms p95',
                deltaColor: c.textSecondary,
                onTap: () => widget.onNavigateTab?.call(3),
              ),
              KpiCard(
                label: 'Open Tickets',
                value: tickets,
                delta: '1 P1',
                deltaColor: AppColors.danger,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => PlatformAdminModules.ticketsRaised(widget.crmApi)),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          const FigmaBarChartCard(
            title: 'Cross-Tenant Traffic',
            subtitle: 'Requests/min • Last 7 intervals',
            trailingMetric: '4.8K/m',
            bars: [
              FigmaBarItem(label: 'M', value: 42),
              FigmaBarItem(label: 'T', value: 58),
              FigmaBarItem(label: 'W', value: 50),
              FigmaBarItem(label: 'T', value: 84, highlightTeal: true),
              FigmaBarItem(label: 'F', value: 62),
              FigmaBarItem(label: 'S', value: 38),
              FigmaBarItem(label: 'S', value: 56, highlightGold: true),
            ],
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: context.hrx3dCard(radius: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Core Services', style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: 10),
                _ServiceRow(dotColor: c.accent, name: 'PostgreSQL Primary Cluster', status: '12ms', statusColor: c.accent),
                const Divider(height: 1),
                _ServiceRow(dotColor: c.accent, name: 'AI Gateway (Gemini + RAG)', status: 'Online', statusColor: c.accent),
                const Divider(height: 1),
                _ServiceRow(dotColor: c.goldText, name: 'Webhook Dispatcher Queue', status: '3 queued', statusColor: c.goldText),
                const SizedBox(height: 8),
                InkWell(
                  borderRadius: BorderRadius.circular(10),
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => PlatformSystemMonitoringScreen(
                        crmApi: widget.crmApi,
                        onOpenHumanReview: () => Navigator.of(context).push(
                          MaterialPageRoute(builder: (_) => AiHumanReviewScreen(crmApi: widget.crmApi)),
                        ),
                      ),
                    ),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: Row(
                      children: [
                        Text(
                          'Open System Monitoring',
                          style: TextStyle(color: c.accent, fontSize: 12.5, fontWeight: FontWeight.w700),
                        ),
                        const Spacer(),
                        Icon(Icons.chevron_right, size: 18, color: c.accent),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.brandTeal),
            onPressed: () => Navigator.of(context)
                .push(MaterialPageRoute(builder: (_) => TenantProvisioningScreen(crmApi: widget.crmApi)))
                .then((_) => _load()),
            icon: const Icon(Icons.add_business_outlined, size: 18),
            label: const Text('Provision New Tenant'),
          ),
        ],
      ),
    );
  }
}

class _ServiceRow extends StatelessWidget {
  final Color dotColor;
  final String name;
  final String status;
  final Color statusColor;

  const _ServiceRow({
    required this.dotColor,
    required this.name,
    required this.status,
    required this.statusColor,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          Container(width: 8, height: 8, decoration: BoxDecoration(color: dotColor, shape: BoxShape.circle)),
          const SizedBox(width: 10),
          Expanded(child: Text(name, style: TextStyle(color: c.textPrimary, fontSize: 13))),
          Text(status, style: TextStyle(color: statusColor, fontSize: 12, fontWeight: FontWeight.w600)),
        ],
      ),
    );
  }
}

/// Figma node `95:35749` — PLATFORM — Tenant Provisioning (Mobile)
class TenantProvisioningScreen extends StatefulWidget {
  final CrmApiService crmApi;

  const TenantProvisioningScreen({super.key, required this.crmApi});

  @override
  State<TenantProvisioningScreen> createState() => _TenantProvisioningScreenState();
}

class _TenantProvisioningScreenState extends State<TenantProvisioningScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _domainCtrl = TextEditingController();
  final _seatsCtrl = TextEditingController(text: '250');
  final _adminNameCtrl = TextEditingController();
  final _adminEmailCtrl = TextEditingController();
  String _planTier = 'Enterprise OS';
  bool _activateNow = true;
  bool _saving = false;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _domainCtrl.dispose();
    _seatsCtrl.dispose();
    _adminNameCtrl.dispose();
    _adminEmailCtrl.dispose();
    super.dispose();
  }

  Future<void> _provision() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    try {
      await widget.crmApi.postAction('/api/v1/platform-admin/organizations', body: {
        'name': _nameCtrl.text.trim(),
        'domain': _domainCtrl.text.trim(),
        'planTier': _planTier,
        'tier': _planTier,
        'seats': int.tryParse(_seatsCtrl.text.trim()) ?? 250,
        'adminName': _adminNameCtrl.text.trim(),
        'adminEmail': _adminEmailCtrl.text.trim(),
        'status': _activateNow ? 'ACTIVE' : 'INACTIVE',
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Tenant provisioned successfully.')),
        );
        Navigator.of(context).pop(true);
      }
    } on ApiException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Provision Tenant', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
            Text('Rank 9 • Platform Workflow', style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600)),
          ],
        ),
        actions: const [
          Padding(padding: EdgeInsets.only(right: 12), child: Center(child: StatusBadge(label: 'ORG-NEW'))),
        ],
      ),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            TextFormField(
              controller: _nameCtrl,
              decoration: const InputDecoration(labelText: 'Organization Legal Name *', hintText: 'Horizon BioLabs Pvt Ltd'),
              validator: (v) => (v == null || v.trim().isEmpty) ? 'Required' : null,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _domainCtrl,
              decoration: const InputDecoration(labelText: 'Tenant Subdomain / Domain *', hintText: 'horizon.tenanthrx.app'),
              validator: (v) => (v == null || v.trim().isEmpty) ? 'Required' : null,
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: DropdownButtonFormField<String>(
                    initialValue: _planTier,
                    decoration: const InputDecoration(labelText: 'Plan Tier'),
                    items: const ['Enterprise OS', 'Growth', 'Standard']
                        .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                        .toList(),
                    onChanged: (v) => setState(() => _planTier = v ?? _planTier),
                  ),
                ),
                const SizedBox(width: 8),
                SizedBox(
                  width: 110,
                  child: TextFormField(
                    controller: _seatsCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: 'Seats'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: context.hrx3dCard(radius: 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('ASSIGN ORGANIZATION ADMIN (RANK 8)',
                      style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 10),
                  TextFormField(
                    controller: _adminNameCtrl,
                    decoration: const InputDecoration(labelText: 'Admin Full Name *'),
                    validator: (v) => (v == null || v.trim().isEmpty) ? 'Required' : null,
                  ),
                  const SizedBox(height: 10),
                  TextFormField(
                    controller: _adminEmailCtrl,
                    keyboardType: TextInputType.emailAddress,
                    decoration: const InputDecoration(labelText: 'Admin Email *'),
                    validator: (v) => (v == null || !v.contains('@')) ? 'Valid email required' : null,
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Container(
              decoration: context.hrx3dCard(radius: 16),
              child: SwitchListTile(
                title: const Text('Activate Tenant Immediately'),
                subtitle: const Text('Provision isolated DB schema & send invite'),
                value: _activateNow,
                onChanged: (v) => setState(() => _activateNow = v),
              ),
            ),
            const SizedBox(height: 18),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed: () => Navigator.of(context).pop(),
                    child: const Text('Cancel'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(backgroundColor: AppColors.brandTeal),
                    onPressed: _saving ? null : _provision,
                    child: Text(_saving ? 'Provisioning...' : 'Provision Tenant'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class PlatformAdminModules {
  static Widget organizations(CrmApiService api, {bool showAppBar = true}) => ModuleCrudScreen(
        crmApi: api,
        eyebrow: 'PLATFORM ADMIN',
        title: 'Organization Flow',
        endpoint: '/api/v1/platform-admin/organizations',
        listKeys: const ['organizations', 'tenants', 'data', 'items'],
        titleBuilder: (m) => (m['name'] ?? 'Organization').toString(),
        subtitleBuilder: (m) => '${m['domain'] ?? m['planTier'] ?? 'Tenant'} • ${m['id'] ?? ''}',
        statusBuilder: (m) => (m['status'] ?? 'ACTIVE').toString(),
        filterStatuses: const ['ACTIVE', 'SUSPENDED', 'INACTIVE'],
        showAppBar: showAppBar,
        rowActions: [
          ModuleRowAction(
            label: 'Activate',
            icon: Icons.check_circle_outline,
            onExecute: (m) => api.patchAction('/api/v1/platform-admin/organizations/${m['id']}/status', body: {'status': 'ACTIVE'}),
          ),
          ModuleRowAction(
            label: 'Suspend',
            icon: Icons.pause_circle_outline,
            onExecute: (m) => api.patchAction('/api/v1/platform-admin/organizations/${m['id']}/status', body: {'status': 'SUSPENDED'}),
          ),
        ],
      );

  static Widget ticketsRaised(CrmApiService api) => ModuleCrudScreen(
        crmApi: api,
        eyebrow: 'PLATFORM SUPPORT',
        title: 'Tickets Raised',
        endpoint: '/api/v1/platform-admin/tickets',
        listKeys: const ['tickets', 'data', 'items'],
        showSummaryChart: true,
        titleBuilder: (m) {
          final raw = m['subject'] ?? m['title'] ?? m['ticketNumber'] ?? m['category'] ?? m['description'];
          if (raw != null && raw.toString().trim().isNotEmpty && raw.toString().trim() != 'Ticket') {
            return raw.toString().trim();
          }
          final id = m['id']?.toString().trim() ?? '';
          final shortId = id.length > 6 ? id.substring(id.length - 6).toUpperCase() : id.toUpperCase();
          return shortId.isNotEmpty ? 'Support Ticket #$shortId' : 'Platform Ticket';
        },
        subtitleBuilder: (m) {
          final prio = (m['priority'] ?? 'Medium').toString();
          final org = (m['organizationName'] ?? m['organizationId'] ?? m['tenantId'] ?? 'Tenant').toString();
          return '$prio · $org';
        },
        statusBuilder: (m) => (m['status'] ?? 'Open').toString(),
      );

  static Widget appFunctionality(CrmApiService api) => ModuleCrudScreen(
        crmApi: api,
        eyebrow: 'PLATFORM ADMIN',
        title: 'App Functionality',
        endpoint: '/api/v1/platform-admin/application-functionality',
        listKeys: const ['features', 'modules', 'data', 'items'],
        titleBuilder: (m) => (m['name'] ?? m['module'] ?? 'Feature').toString(),
        subtitleBuilder: (m) => (m['description'] ?? m['category'] ?? '').toString(),
        statusBuilder: (m) => (m['enabled'] == false ? 'Disabled' : 'Enabled'),
      );

  static Widget appCreator(CrmApiService api) => ModuleCrudScreen(
        crmApi: api,
        eyebrow: 'PLATFORM ADMIN',
        title: 'App Creator',
        endpoint: '/api/v1/platform-admin/application-creator',
        listKeys: const ['applications', 'apps', 'data', 'items'],
        titleBuilder: (m) => (m['name'] ?? m['appName'] ?? 'CRM Module').toString(),
        subtitleBuilder: (m) => (m['description'] ?? m['version'] ?? '').toString(),
        statusBuilder: (m) => (m['status'] ?? 'Deployed').toString(),
      );

  static Widget permissions(CrmApiService api) => ModuleCrudScreen(
        crmApi: api,
        eyebrow: 'ACCESS & SECURITY',
        title: 'Platform Permissions',
        endpoint: '/api/v1/platform-admin/permissions',
        listKeys: const ['roles', 'permissions', 'data', 'items'],
        titleBuilder: (m) => (m['role'] ?? m['name'] ?? 'Role Policy').toString(),
        subtitleBuilder: (m) => (m['description'] ?? '${(m['permissions'] as List?)?.length ?? 0} permissions').toString(),
        statusBuilder: (_) => 'Enforced',
      );

  static Widget healthMonitoring(CrmApiService api, {bool showAppBar = true}) => PlatformSystemMonitoringScreen(
        crmApi: api,
        showAppBar: showAppBar,
      );

  static Widget securityAndAuth(CrmApiService api) => ModuleCrudScreen(
        crmApi: api,
        eyebrow: 'ACCESS & SECURITY',
        title: 'Security & Auth',
        endpoint: '/api/v1/platform-admin/security',
        listKeys: const ['events', 'logs', 'policies', 'data', 'items'],
        titleBuilder: (m) => (m['event'] ?? m['type'] ?? m['action'] ?? 'Security Event').toString(),
        subtitleBuilder: (m) => (m['detail'] ?? m['ipAddress'] ?? m['createdAt'] ?? '').toString(),
        statusBuilder: (m) => (m['severity'] ?? m['result'] ?? 'Protected').toString(),
      );

  static Widget customFields(CrmApiService api) => ModuleCrudScreen(
        crmApi: api,
        eyebrow: 'CONFIGURATION',
        title: 'CRM Custom Fields',
        endpoint: '/api/v1/custom-fields/definitions',
        createEndpoint: '/api/v1/custom-fields/definitions',
        listKeys: const ['definitions', 'fields', 'data', 'items'],
        titleBuilder: (m) => (m['label'] ?? m['name'] ?? m['fieldKey'] ?? 'Custom Field').toString(),
        subtitleBuilder: (m) => '${m['entityType'] ?? 'lead'} • ${m['fieldType'] ?? 'text'}',
        statusBuilder: (m) => (m['archived'] == true ? 'Archived' : 'Active'),
        createFields: const [
          ModuleFormField(key: 'label', label: 'Field Label', required: true),
          ModuleFormField(key: 'entityType', label: 'Entity Type', options: ['lead', 'deal', 'customer', 'ticket']),
          ModuleFormField(key: 'fieldType', label: 'Field Type', options: ['text', 'number', 'select', 'date']),
        ],
      );
}
