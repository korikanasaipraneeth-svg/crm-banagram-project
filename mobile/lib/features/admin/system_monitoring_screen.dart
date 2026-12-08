import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/figma_page_chrome.dart';
import 'platform_admin_screen.dart';

/// Figma node `123:138` / `123:140` + `123:1222` — Platform System Monitoring & Real-Time Events.
class PlatformSystemMonitoringScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final VoidCallback? onOpenHumanReview;
  final bool showAppBar;

  const PlatformSystemMonitoringScreen({
    super.key,
    required this.crmApi,
    this.onOpenHumanReview,
    this.showAppBar = true,
  });

  @override
  State<PlatformSystemMonitoringScreen> createState() => _PlatformSystemMonitoringScreenState();
}

class _PlatformSystemMonitoringScreenState extends State<PlatformSystemMonitoringScreen> {
  String _uptime = '99.9%';
  String _memoryRss = '312 MB';
  String _apiDetail = 'Production requests healthy';
  String _dbDetail = '18 of 40 connections in use';
  String _streamDetail = 'SSE · Connected to telemetry';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await widget.crmApi.fetchModuleObject('/api/v1/platform-admin/realtime');
      final data = widget.crmApi.extractMap(res);
      if (!mounted || data.isEmpty) return;
      setState(() {
        final uptimeRaw = data['uptime'] ?? data['apiUptime'] ?? data['availability'];
        final memRaw = data['memoryRssMb'] ?? data['memoryRss'] ?? data['rss'];
        final poolUsed = data['dbPoolUsed'] ?? data['activeConnections'];
        final poolMax = data['dbPoolMax'] ?? data['maxConnections'] ?? 40;
        if (uptimeRaw != null) _uptime = '$uptimeRaw'.contains('%') ? '$uptimeRaw' : '$uptimeRaw%';
        if (memRaw != null) _memoryRss = '$memRaw'.contains('MB') ? '$memRaw' : '$memRaw MB';
        if (poolUsed != null) _dbDetail = '$poolUsed of $poolMax connections in use';
        if (data['streamStatus'] != null) _streamDetail = 'SSE · ${data['streamStatus']}';
        if (data['apiStatus'] != null) _apiDetail = '${data['apiStatus']}';
      });
    } catch (_) {
      // Retain clean snapshot when running offline or in mocked tests.
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      showAppBar: widget.showAppBar,
      eyebrow: 'PLATFORM ADMIN / MONITORING',
      title: 'System monitoring',
      subtitle: 'Sample infrastructure and service availability snapshot.',
      onRefresh: _load,
      children: [
        FigmaKpiPair(
          leftLabel: 'Core API uptime',
          leftValue: _uptime,
          leftColor: c.accent,
          rightLabel: 'Memory RSS',
          rightValue: _memoryRss,
          rightColor: c.textPrimary,
        ),
        const SizedBox(height: 18),
        const FigmaSectionHeading('Service availability'),
        FigmaBadgeStatusCard(
          badge: 'OPERATIONAL',
          title: 'Core REST API',
          subtitle: _apiDetail,
          badgeColor: c.accent,
        ),
        FigmaBadgeStatusCard(
          badge: 'OPERATIONAL',
          title: 'PostgreSQL pool',
          subtitle: _dbDetail,
          badgeColor: c.accent,
        ),
        FigmaBadgeStatusCard(
          badge: 'OPERATIONAL',
          title: 'Event stream',
          subtitle: _streamDetail,
          badgeColor: c.accent,
        ),
        const SizedBox(height: 6),
        // Figma node `123:1222` CTA linking directly to live event / audit stream
        FigmaChevronNavCard(
          title: 'View real-time events',
          tint: c.accent,
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => SharedAuditLogsScreen(
                crmApi: widget.crmApi,
                onOpenHumanReview: widget.onOpenHumanReview,
              ),
            ),
          ),
        ),
      ],
    );
  }
}

/// Figma node `123:134` — Platform user directory
class PlatformUserDirectoryScreen extends StatefulWidget {
  final CrmApiService crmApi;

  const PlatformUserDirectoryScreen({super.key, required this.crmApi});

  @override
  State<PlatformUserDirectoryScreen> createState() => _PlatformUserDirectoryScreenState();
}

class _PlatformUserDirectoryScreenState extends State<PlatformUserDirectoryScreen> {
  String _search = '';
  String _selectedRole = 'All roles';
  List<Map<String, dynamic>> _users = _fallbackUsers;

  static const List<Map<String, dynamic>> _fallbackUsers = [
    {
      'name': 'Nisha Patel',
      'email': 'nisha.patel@apexlogistics.com',
      'organization': 'Apex Logistics Ltd.',
      'role': 'Customer',
      'status': 'ACTIVE',
    },
    {
      'name': 'Lokesh Executive',
      'email': 'lokesh@acmeenterprise.com',
      'organization': 'Acme Enterprise',
      'role': 'Sales Executive',
      'status': 'ACTIVE',
    },
    {
      'name': 'Mohan Ashapu',
      'email': 'mohan@acmeenterprise.com',
      'organization': 'Acme Enterprise',
      'role': 'BDE',
      'status': 'ACTIVE',
    },
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final rows = await widget.crmApi.fetchModuleList(
        '/api/v1/platform-admin/users',
        keys: const ['users', 'data', 'items'],
      );
      if (mounted && rows.isNotEmpty) {
        setState(() => _users = rows);
      }
    } catch (_) {
      // Keep fallback corporate users
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final roles = <String>{
      'All roles',
      ..._users.map((u) => (u['role'] ?? 'Member').toString()),
    }.toList();

    final filtered = _users.where((u) {
      final name = '${u['firstName'] ?? ''} ${u['lastName'] ?? ''} ${u['name'] ?? ''}'.trim();
      final email = (u['email'] ?? '').toString();
      final role = (u['role'] ?? '').toString();
      final matchesRole = _selectedRole == 'All roles' || role.toLowerCase() == _selectedRole.toLowerCase();
      final matchesQuery = _search.isEmpty ||
          name.toLowerCase().contains(_search.toLowerCase()) ||
          email.toLowerCase().contains(_search.toLowerCase()) ||
          role.toLowerCase().contains(_search.toLowerCase());
      return matchesRole && matchesQuery;
    }).toList();

    return FigmaPageScaffold(
      eyebrow: 'PLATFORM ADMIN / ACCESS',
      title: 'Platform user directory',
      subtitle: 'Review users across organizations and check assigned roles.',
      onRefresh: _load,
      children: [
        Text('Search users', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
        const SizedBox(height: 6),
        TextField(
          onChanged: (v) => setState(() => _search = v.trim()),
          decoration: const InputDecoration(hintText: 'Search by name or corporate email'),
        ),
        const SizedBox(height: 12),
        Text('Role', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
        const SizedBox(height: 6),
        DropdownButtonFormField<String>(
          initialValue: roles.contains(_selectedRole) ? _selectedRole : 'All roles',
          items: roles.map((r) => DropdownMenuItem(value: r, child: Text(r))).toList(),
          onChanged: (v) => setState(() => _selectedRole = v ?? 'All roles'),
        ),
        const SizedBox(height: 18),
        const FigmaSectionHeading('Corporate users'),
        ...filtered.map((u) {
          final name = (u['name'] ??
                  '${u['firstName'] ?? ''} ${u['lastName'] ?? ''}'.trim())
              .toString();
          final org = (u['organizationName'] ?? u['organization'] ?? 'TenantHRX Org').toString();
          final role = (u['role'] ?? 'Member').toString();
          final status = (u['status'] ?? 'ACTIVE').toString().toUpperCase();
          return FigmaBadgeStatusCard(
            badge: status,
            title: name.isEmpty ? (u['email'] ?? 'Platform User').toString() : name,
            subtitle: '$org · $role',
            badgeColor: c.accent,
          );
        }),
        const SizedBox(height: 4),
        FigmaChevronNavCard(
          title: 'Security & authentication',
          tint: c.accent,
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => PlatformAdminModules.securityAndAuth(widget.crmApi)),
          ),
        ),
      ],
    );
  }
}

/// Figma node `123:142` — Operational Performance
class OperationalPerformanceScreen extends StatefulWidget {
  final CrmApiService crmApi;

  const OperationalPerformanceScreen({super.key, required this.crmApi});

  @override
  State<OperationalPerformanceScreen> createState() => _OperationalPerformanceScreenState();
}

class _OperationalPerformanceScreenState extends State<OperationalPerformanceScreen> {
  String _verified = '18 / 24';
  String _attainment = '75%';
  List<(String badge, String title, String subtitle)> _items = const [
    ('80%', 'Client calls', '8 verified of 10 planned'),
    ('75%', 'Follow-ups', '6 verified of 8 planned'),
    ('67%', 'Scheduled demos', '4 verified of 6 planned'),
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await widget.crmApi.getOperationsAnalytics();
      final data = widget.crmApi.extractMap(res);
      if (!mounted || data.isEmpty) return;
      final completed = data['verifiedActivities'] ?? data['completed'];
      final total = data['plannedActivities'] ?? data['total'];
      final rate = data['attainmentRate'] ?? data['completionRate'];
      setState(() {
        if (completed != null && total != null) _verified = '$completed / $total';
        if (rate != null) _attainment = '$rate%'.replaceAll('%%', '%');
        final breakdown = data['breakdown'];
        if (breakdown is List && breakdown.isNotEmpty) {
          _items = breakdown.whereType<Map<String, dynamic>>().map((b) {
            return (
              '${b['rate'] ?? b['percentage'] ?? '80%'}',
              (b['label'] ?? b['name'] ?? 'Activity').toString(),
              '${b['verified'] ?? 0} verified of ${b['planned'] ?? 0} planned',
            );
          }).toList();
        }
      });
    } catch (_) {
      // Keep snapshot defaults
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'CRM / OPERATIONS',
      title: 'Operational Performance',
      subtitle: 'Track verified activity and progress against team plans.',
      onRefresh: _load,
      children: [
        FigmaKpiPair(
          leftLabel: 'Verified activities',
          leftValue: _verified,
          leftColor: c.accent,
          rightLabel: 'Target attainment',
          rightValue: _attainment,
          rightColor: c.textPrimary,
        ),
        const SizedBox(height: 18),
        const FigmaSectionHeading('Activity verification'),
        ..._items.map(
          (item) => FigmaBadgeStatusCard(
            badge: item.$1,
            title: item.$2,
            subtitle: item.$3,
            badgeColor: c.accent,
          ),
        ),
      ],
    );
  }
}

/// Figma node `123:146` — Shared Audit Logs (also linked from Real-Time Events `123:1222`)
class SharedAuditLogsScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final VoidCallback? onOpenHumanReview;

  const SharedAuditLogsScreen({
    super.key,
    required this.crmApi,
    this.onOpenHumanReview,
  });

  @override
  State<SharedAuditLogsScreen> createState() => _SharedAuditLogsScreenState();
}

class _SharedAuditLogsScreenState extends State<SharedAuditLogsScreen> {
  String _decisionFilter = 'All decisions';
  List<Map<String, dynamic>> _logs = _fallbackLogs;

  static const List<Map<String, dynamic>> _fallbackLogs = [
    {
      'status': 'APPROVED',
      'action': 'Account ownership handoff',
      'detail': 'Deal Copilot · Reviewed by Sales Lead',
    },
    {
      'status': 'REJECTED',
      'action': 'Discount request',
      'detail': 'QT-4088 · Reviewed by Sales Manager',
    },
    {
      'status': 'AUTO EXECUTED',
      'action': 'Lead scoring refresh',
      'detail': 'Lead Intelligence completed scoring',
    },
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final aiLogs = await widget.crmApi.fetchModuleList(
        '/api/v1/ai/audit-logs',
        keys: const ['logs', 'auditLogs', 'data', 'items'],
      );
      if (mounted && aiLogs.isNotEmpty) {
        setState(() => _logs = aiLogs);
      }
    } catch (_) {
      // Retain sample governance stream
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final filtered = _logs.where((log) {
      if (_decisionFilter == 'All decisions') return true;
      final status = (log['status'] ?? log['result'] ?? 'APPROVED').toString().toUpperCase();
      return status == _decisionFilter;
    }).toList();

    return FigmaPageScaffold(
      eyebrow: 'CRM / GOVERNANCE',
      title: 'Shared Audit Logs',
      subtitle: 'Review recorded actions, outcomes, and reviewers.',
      onRefresh: _load,
      children: [
        Text('Filter decisions', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
        const SizedBox(height: 6),
        DropdownButtonFormField<String>(
          initialValue: _decisionFilter,
          items: const ['All decisions', 'APPROVED', 'REJECTED', 'AUTO EXECUTED']
              .map((d) => DropdownMenuItem(value: d, child: Text(d)))
              .toList(),
          onChanged: (v) => setState(() => _decisionFilter = v ?? 'All decisions'),
        ),
        const SizedBox(height: 18),
        const FigmaSectionHeading('Recent activity'),
        ...filtered.map((log) {
          final status = (log['status'] ?? log['result'] ?? 'APPROVED').toString().toUpperCase();
          final title = (log['action'] ?? log['event'] ?? 'Governance Event').toString();
          final detail = (log['detail'] ??
                  '${log['actorName'] ?? log['agent'] ?? 'AI Copilot'} · ${log['createdAt'] ?? 'Sample workspace'}')
              .toString();
          return FigmaBadgeStatusCard(
            badge: status,
            title: title,
            subtitle: detail,
            badgeColor: status == 'REJECTED' ? AppColors.danger : c.accent,
          );
        }),
        const SizedBox(height: 4),
        if (widget.onOpenHumanReview != null)
          FigmaChevronNavCard(
            title: 'Review pending AI actions',
            tint: c.accent,
            onTap: widget.onOpenHumanReview!,
          ),
      ],
    );
  }
}
