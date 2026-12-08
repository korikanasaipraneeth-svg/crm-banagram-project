import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/security/rbac.dart';
import '../../core/theme/app_theme.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/empty_error_view.dart';
import '../../shared/widgets/figma_charts.dart';
import '../../shared/widgets/kpi_card.dart';
import '../../shared/widgets/module_crud_screen.dart';
import '../../shared/widgets/status_badge.dart';

/// Figma node `83:7513` — Organization Dashboard (Mobile)
class OrgAdminDashboardScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final void Function(int tabIndex)? onNavigateTab;

  const OrgAdminDashboardScreen({super.key, required this.crmApi, this.onNavigateTab});

  @override
  State<OrgAdminDashboardScreen> createState() => _OrgAdminDashboardScreenState();
}

class _OrgAdminDashboardScreenState extends State<OrgAdminDashboardScreen> {
  bool _loading = true;
  String? _error;
  Map<String, dynamic> _overview = {};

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
      final res = await widget.crmApi.fetchModuleObject('/api/v1/org/overview');
      if (mounted) {
        setState(() {
          _overview = res;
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
          _error = 'Failed to load Organization Dashboard.';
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
      return EmptyErrorView(icon: Icons.cloud_off_outlined, title: 'Org Overview Unavailable', message: _error!, onRetry: _load);
    }

    final d = _overview['data'] is Map<String, dynamic> ? _overview['data'] as Map<String, dynamic> : _overview;
    final workforce = (d['totalEmployees'] ?? d['workforceCount'] ?? d['usersCount'] ?? 124).toString();
    final revenue = (d['totalRevenue'] ?? d['revenue'] ?? '\$482K').toString();
    final pipeline = (d['pipelineValue'] ?? d['activePipeline'] ?? '\$1.2M').toString();
    final tickets = (d['openTickets'] ?? d['ticketsCount'] ?? 7).toString();
    final orgLabel = (d['organizationName'] ?? d['orgName'] ?? 'Acme Corp').toString();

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
                    Text('ORGANIZATION ADMIN',
                        style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 0.55)),
                    Text('Organization Dashboard', style: Theme.of(context).textTheme.headlineSmall),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: c.elevated,
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: c.border),
                ),
                child: Text(
                  orgLabel,
                  style: TextStyle(color: c.goldText, fontSize: 11, fontWeight: FontWeight.w700),
                ),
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
                label: 'Monthly Revenue',
                value: revenue,
                valueColor: c.accent,
                onTap: () => widget.onNavigateTab?.call(3),
              ),
              KpiCard(
                label: 'Workforce',
                value: workforce,
                onTap: () => widget.onNavigateTab?.call(1),
              ),
              KpiCard(
                label: 'Active Pipeline',
                value: pipeline,
                valueColor: c.goldText,
                onTap: () => widget.onNavigateTab?.call(2),
              ),
              KpiCard(
                label: 'Open Tickets',
                value: tickets,
              ),
            ],
          ),
          const SizedBox(height: 14),
          const FigmaBarChartCard(
            title: 'Monthly Quota Velocity',
            subtitle: 'Organization revenue attainment • Q4',
            trailingMetric: '+18% QoQ',
            bars: [
              FigmaBarItem(label: 'Jul', value: 64),
              FigmaBarItem(label: 'Aug', value: 72),
              FigmaBarItem(label: 'Sep', value: 80),
              FigmaBarItem(label: 'Oct', value: 96, highlightTeal: true),
              FigmaBarItem(label: 'Nov', value: 88),
              FigmaBarItem(label: 'Dec', value: 112, highlightGold: true),
            ],
          ),
          const SizedBox(height: 14),
          // Figma 83:7513 Department Velocity Card
          Container(
            padding: const EdgeInsets.all(14),
            decoration: context.hrx3dCard(radius: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Department Velocity', style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: 10),
                _VelocityRow(label: 'Enterprise Sales', metric: '112% quota', color: c.accent),
                const Divider(height: 1),
                _VelocityRow(label: 'Customer Success', metric: '97% CSAT', color: c.accent),
                const Divider(height: 1),
                _VelocityRow(label: 'Operations & Billing', metric: '99.1% SLA', color: c.goldText),
              ],
            ),
          ),
          const SizedBox(height: 12),
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.brandTeal),
            onPressed: () => Navigator.of(context)
                .push(MaterialPageRoute(builder: (_) => EmployeeCreateScreen(crmApi: widget.crmApi)))
                .then((_) => _load()),
            icon: const Icon(Icons.person_add_outlined, size: 18),
            label: const Text('Add Employee to Organization'),
          ),
        ],
      ),
    );
  }
}

class _VelocityRow extends StatelessWidget {
  final String label;
  final String metric;
  final Color color;

  const _VelocityRow({required this.label, required this.metric, required this.color});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          Expanded(
            child: Text(label, style: TextStyle(color: c.textPrimary, fontSize: 13)),
          ),
          Text(
            metric,
            style: TextStyle(
              color: color,
              fontSize: 12,
              fontWeight: FontWeight.w700,
              fontFamily: 'monospace',
            ),
          ),
        ],
      ),
    );
  }
}

/// Figma node `95:35826` — ORG ADMIN — Employee Creation (Mobile)
class EmployeeCreateScreen extends StatefulWidget {
  final CrmApiService crmApi;

  const EmployeeCreateScreen({super.key, required this.crmApi});

  @override
  State<EmployeeCreateScreen> createState() => _EmployeeCreateScreenState();
}

class _EmployeeCreateScreenState extends State<EmployeeCreateScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _deptCtrl = TextEditingController(text: 'Enterprise Sales');
  final _branchCtrl = TextEditingController(text: 'Hyderabad HQ');
  final _passwordCtrl = TextEditingController(text: 'Password123!');
  String _selectedRole = CanonicalRoles.salesExecutive;
  bool _saving = false;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _deptCtrl.dispose();
    _branchCtrl.dispose();
    _passwordCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    final parts = _nameCtrl.text.trim().split(RegExp(r'\s+'));
    try {
      await widget.crmApi.postAction('/api/v1/org/users', body: {
        'name': _nameCtrl.text.trim(),
        'firstName': parts.first,
        'lastName': parts.length > 1 ? parts.sublist(1).join(' ') : '',
        'email': _emailCtrl.text.trim(),
        'role': _selectedRole,
        'department': _deptCtrl.text.trim(),
        'region': _branchCtrl.text.trim(),
        'password': _passwordCtrl.text,
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Employee created & invited.')),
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
    final staffRoles = CanonicalRoles.allRoles.where((r) => r != CanonicalRoles.customer && r != CanonicalRoles.platformAdmin).toList();

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Create Employee', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
            Text('Rank 8 • Org Admin Workflow', style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600)),
          ],
        ),
        actions: const [
          Padding(padding: EdgeInsets.only(right: 12), child: Center(child: StatusBadge(label: 'HRX-EMP'))),
        ],
      ),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            TextFormField(
              controller: _nameCtrl,
              decoration: const InputDecoration(labelText: 'Full Name *', hintText: 'Rohan Deshmukh'),
              validator: (v) => (v == null || v.trim().length < 2) ? 'Full name required' : null,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _emailCtrl,
              keyboardType: TextInputType.emailAddress,
              decoration: const InputDecoration(labelText: 'Corporate Email *', hintText: 'rohan.d@company.com'),
              validator: (v) => (v == null || !v.contains('@')) ? 'Valid email required' : null,
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: _selectedRole,
              decoration: const InputDecoration(labelText: 'Canonical Role (9-Tier RBAC) *'),
              items: staffRoles
                  .map((r) => DropdownMenuItem(value: r, child: Text('Rank ${CanonicalRoles.rankOf(r)} • $r')))
                  .toList(),
              onChanged: (v) => setState(() => _selectedRole = v ?? _selectedRole),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: TextFormField(
                    controller: _deptCtrl,
                    decoration: const InputDecoration(labelText: 'Department'),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: TextFormField(
                    controller: _branchCtrl,
                    decoration: const InputDecoration(labelText: 'Branch / Region'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _passwordCtrl,
              obscureText: true,
              decoration: const InputDecoration(labelText: 'Initial Password *'),
              validator: (v) => (v == null || v.length < 8) ? 'Min 8 characters' : null,
            ),
            const SizedBox(height: 20),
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
                    onPressed: _saving ? null : _submit,
                    child: Text(_saving ? 'Creating...' : 'Create & Invite'),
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

class OrgAdminModules {
  static Widget workforce(CrmApiService api, {bool showAppBar = true}) => ModuleCrudScreen(
        crmApi: api,
        eyebrow: 'WORKFORCE',
        title: 'Employee & Workforce',
        endpoint: '/api/v1/org/workforce',
        listKeys: const ['employees', 'users', 'data', 'items'],
        titleBuilder: (m) {
          final full = '${m['firstName'] ?? ''} ${m['lastName'] ?? ''}'.trim();
          return full.isNotEmpty ? full : (m['name'] ?? m['email'] ?? 'Employee').toString();
        },
        subtitleBuilder: (m) => '${m['role'] ?? 'Staff'} • ${m['department'] ?? m['email'] ?? ''}',
        statusBuilder: (m) => (m['status'] ?? 'Active').toString(),
        showAppBar: showAppBar,
        rowActions: [
          ModuleRowAction(
            label: 'Lock User',
            icon: Icons.lock_outline,
            onExecute: (m) => api.postAction('/api/v1/org/users/${m['id']}/lock'),
          ),
          ModuleRowAction(
            label: 'Unlock User',
            icon: Icons.lock_open_outlined,
            onExecute: (m) => api.postAction('/api/v1/org/users/${m['id']}/unlock'),
          ),
        ],
      );

  static Widget financeBilling(CrmApiService api, {bool showAppBar = true}) => ModuleCrudScreen(
        crmApi: api,
        eyebrow: 'FINANCE & BILLING',
        title: 'Billing & Finance',
        endpoint: '/api/v1/org/finance',
        listKeys: const ['invoices', 'records', 'data', 'items'],
        titleBuilder: (m) => (m['id'] ?? m['invoiceNumber'] ?? m['title'] ?? 'Billing Record').toString(),
        subtitleBuilder: (m) => '\$${m['amount'] ?? m['totalAmount'] ?? 0} • ${m['customerName'] ?? m['customer_id'] ?? ''}',
        statusBuilder: (m) => (m['status'] ?? 'Pending').toString(),
        showAppBar: showAppBar,
      );

  static Widget profitCommission(CrmApiService api) => ModuleCrudScreen(
        crmApi: api,
        eyebrow: 'FINANCE',
        title: 'Profit & Commission',
        endpoint: '/api/v1/org/profit-commission',
        listKeys: const ['commissions', 'records', 'data', 'items'],
        titleBuilder: (m) => (m['repName'] ?? m['name'] ?? m['title'] ?? 'Commission Entry').toString(),
        subtitleBuilder: (m) => 'Commission: \$${m['commission'] ?? m['amount'] ?? 0}',
        statusBuilder: (m) => (m['status'] ?? 'Calculated').toString(),
      );

  static Widget rolesPermissions(CrmApiService api) => ModuleCrudScreen(
        crmApi: api,
        eyebrow: 'ACCESS',
        title: 'Org Roles & Permissions',
        endpoint: '/api/v1/org/roles',
        listKeys: const ['roles', 'data', 'items'],
        titleBuilder: (m) => (m['role'] ?? m['name'] ?? 'Role').toString(),
        subtitleBuilder: (m) => '${(m['permissions'] as List?)?.length ?? 0} assigned permissions',
        statusBuilder: (_) => 'Active',
      );
}
