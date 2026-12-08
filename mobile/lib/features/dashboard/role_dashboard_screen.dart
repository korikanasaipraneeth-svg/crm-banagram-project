import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/security/rbac.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/user_model.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/empty_error_view.dart';
import '../../shared/widgets/figma_charts.dart';
import '../../shared/widgets/kpi_card.dart';
import '../../shared/widgets/status_badge.dart';
import '../admin/org_admin_screen.dart';
import '../admin/platform_admin_screen.dart';
import '../customer_portal/customer_portal_screen.dart';

/// Dispatches the role-specific Figma dashboard for all 9 canonical roles.
class RoleDashboardScreen extends StatelessWidget {
  final UserModel user;
  final CrmApiService crmApi;
  final void Function(int tabIndex) onNavigateTab;

  const RoleDashboardScreen({
    super.key,
    required this.user,
    required this.crmApi,
    required this.onNavigateTab,
  });

  @override
  Widget build(BuildContext context) {
    final role = CanonicalRoles.normalize(user.role);
    if (role == CanonicalRoles.platformAdmin) {
      return PlatformAdminScreen(crmApi: crmApi, onNavigateTab: onNavigateTab);
    }
    if (role == CanonicalRoles.orgAdmin) {
      return OrgAdminDashboardScreen(crmApi: crmApi, onNavigateTab: onNavigateTab);
    }
    if (role == CanonicalRoles.customer) {
      return CustomerPortalDashboardScreen(crmApi: crmApi, onNavigateTab: onNavigateTab);
    }

    return _OperationalRoleDashboard(
      user: user,
      role: role,
      crmApi: crmApi,
      onNavigateTab: onNavigateTab,
    );
  }
}

/// Figma node `81:81` — Sales / Regional / Department / Team / BDE Dashboard (Mobile)
class _OperationalRoleDashboard extends StatefulWidget {
  final UserModel user;
  final String role;
  final CrmApiService crmApi;
  final void Function(int tabIndex) onNavigateTab;

  const _OperationalRoleDashboard({
    required this.user,
    required this.role,
    required this.crmApi,
    required this.onNavigateTab,
  });

  @override
  State<_OperationalRoleDashboard> createState() => _OperationalRoleDashboardState();
}

class _OperationalRoleDashboardState extends State<_OperationalRoleDashboard> {
  bool _loading = true;
  String? _error;
  Map<String, dynamic> _summary = {};
  Map<String, dynamic> _roleData = {};

  @override
  void initState() {
    super.initState();
    _load();
  }

  String _roleEndpoint() {
    switch (widget.role) {
      case CanonicalRoles.regionalManager:
        return '/api/v1/regional/overview';
      case CanonicalRoles.departmentHead:
        return '/api/v1/department/overview';
      case CanonicalRoles.salesManager:
        return '/api/v1/sales/overview';
      case CanonicalRoles.teamLead:
        return '/api/v1/team/overview';
      default:
        return '/api/v1/executive/overview';
    }
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        widget.crmApi.getAnalyticsSummary(),
        widget.crmApi.getRoleOverview(_roleEndpoint()).catchError((_) => <String, dynamic>{}),
      ]);
      if (mounted) {
        setState(() {
          _summary = results[0];
          _roleData = results[1];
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
          _error = 'Failed to load workspace metrics.';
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
      return EmptyErrorView(icon: Icons.cloud_off_outlined, title: 'Dashboard Unavailable', message: _error!, onRetry: _load);
    }

    final d = _roleData['data'] is Map<String, dynamic> ? _roleData['data'] as Map<String, dynamic> : _roleData;
    final openPipeline = (_summary['totalPipeline'] ?? d['pipelineValue'] ?? 148200).toString();
    final totalRevenue = (_summary['totalRevenue'] ?? d['revenue'] ?? 94500).toString();
    final totalLeads = (_summary['totalLeads'] ?? d['leadsCount'] ?? 24).toString();
    final activeDeals = (_summary['activeDeals'] ?? d['dealsCount'] ?? 14).toString();
    final winRate = (_summary['winRate'] ?? 68).toString();

    if (widget.role == CanonicalRoles.regionalManager ||
        widget.role == CanonicalRoles.departmentHead ||
        widget.role == CanonicalRoles.salesManager ||
        widget.role == CanonicalRoles.teamLead) {
      return _buildLeadershipDashboard(context, c, d, totalRevenue, activeDeals, winRate);
    }

    if (widget.role == CanonicalRoles.bde) {
      return _buildBdeDashboard(context, c, d, openPipeline, totalRevenue, activeDeals);
    }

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
                    Text(
                      widget.role.toUpperCase(),
                      style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 0.55),
                    ),
                    Text(
                      widget.user.fullName,
                      style: Theme.of(context).textTheme.headlineSmall,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.brandNavy,
                  foregroundColor: Colors.white,
                  minimumSize: const Size(0, 40),
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                onPressed: () => widget.onNavigateTab(widget.role == CanonicalRoles.bde ? 2 : 3),
                icon: const Icon(Icons.add, size: 17),
                label: Text(widget.role == CanonicalRoles.bde ? 'New Lead' : 'New Deal'),
              ),
            ],
          ),
          const SizedBox(height: 14),

          // 2x2 KPIs (Figma 81:81)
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
                label: 'Open Pipeline',
                value: '\$$openPipeline',
                delta: '+14%',
                onTap: () => widget.onNavigateTab(3),
              ),
              KpiCard(
                label: 'Revenue Won',
                value: '\$$totalRevenue',
                delta: '$winRate% win',
                deltaColor: c.goldText,
              ),
              KpiCard(
                label: 'Active Leads',
                value: totalLeads,
                delta: 'Live',
                onTap: () => widget.onNavigateTab(2),
              ),
              KpiCard(
                label: 'Active Deals',
                value: activeDeals,
                delta: 'In flow',
                deltaColor: c.textSecondary,
                onTap: () => widget.onNavigateTab(3),
              ),
            ],
          ),
          const SizedBox(height: 14),

          // AI Sales Intelligence Card (Figma 81:81)
          Container(
            padding: const EdgeInsets.all(14),
            decoration: context.hrx3dCard(radius: 16, tint: c.accent),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(Icons.smart_toy_outlined, color: c.textPrimary, size: 18),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text('AI Sales Intelligence', style: Theme.of(context).textTheme.titleMedium),
                    ),
                    const StatusBadge(label: 'Live'),
                  ],
                ),
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: c.elevated,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Workspace Priority Signal',
                                style: TextStyle(color: c.textPrimary, fontWeight: FontWeight.w700, fontSize: 14)),
                            Text('${widget.role} • Real-time tenant telemetry',
                                style: TextStyle(color: c.textSecondary, fontSize: 12)),
                          ],
                        ),
                      ),
                      const StatusBadge(label: '92/100'),
                    ],
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  'Focus on qualified opportunities in Proposal & Negotiation stages and review pending approvals.',
                  style: TextStyle(color: c.textSecondary, fontSize: 12, height: 1.4),
                ),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(backgroundColor: AppColors.brandNavy, foregroundColor: Colors.white),
                    onPressed: () => widget.onNavigateTab(0),
                    child: const Text('Open Apps Catalog'),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          const FigmaTrendAreaChartCard(
            title: 'Weekly Revenue Velocity',
            subtitle: 'Closed & forecasted pipeline trajectory',
            trailingMetric: '+16.4%',
            points: [
              ('Mon', 28),
              ('Tue', 35),
              ('Wed', 33),
              ('Thu', 48),
              ('Fri', 54),
              ('Sat', 62),
            ],
          ),
          const SizedBox(height: 14),

          // Pipeline by Stage Card (Figma 81:81)
          Container(
            padding: const EdgeInsets.all(14),
            decoration: context.hrx3dCard(radius: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        'Pipeline by Stage',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                    ),
                    const SizedBox(width: 8),
                    GestureDetector(
                      onTap: () => widget.onNavigateTab(3),
                      child: Text('View board', style: TextStyle(color: c.accent, fontSize: 12, fontWeight: FontWeight.w600)),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                const StageProgressRow(label: 'Qualification (6 deals)', trailing: '\$42,000', progress: 0.35, color: AppColors.brandNavy),
                const SizedBox(height: 10),
                const StageProgressRow(label: 'Proposal Sent (5 deals)', trailing: '\$64,200', progress: 0.52, color: AppColors.brandTeal),
                const SizedBox(height: 10),
                const StageProgressRow(label: 'Negotiation (3 deals)', trailing: '\$42,000', progress: 0.28, color: AppColors.brandGold),
              ],
            ),
          ),
          const SizedBox(height: 14),
          Text("Today's Priorities", style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: context.hrx3dCard(radius: 16),
            child: Column(
              children: [
                InkWell(
                  onTap: () => widget.onNavigateTab(2),
                  child: Row(
                    children: [
                      Icon(Icons.phone_outlined, color: c.accent, size: 20),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Follow up with priority accounts',
                                style: TextStyle(color: c.textPrimary, fontSize: 13, fontWeight: FontWeight.w700)),
                            Text('Review active leads & open quotations',
                                style: TextStyle(color: c.textSecondary, fontSize: 12)),
                          ],
                        ),
                      ),
                      Icon(Icons.chevron_right, color: c.textSecondary, size: 18),
                    ],
                  ),
                ),
                Divider(height: 20, color: c.border),
                InkWell(
                  onTap: () => widget.onNavigateTab(0),
                  child: Row(
                    children: [
                      const Icon(Icons.fact_check_outlined, color: AppColors.brandGold, size: 20),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Review AI / HITL Governance Queue',
                                style: TextStyle(color: c.textPrimary, fontSize: 13, fontWeight: FontWeight.w700)),
                            Text('Pending approval & scoring items',
                                style: TextStyle(color: c.textSecondary, fontSize: 12)),
                          ],
                        ),
                      ),
                      Icon(Icons.chevron_right, color: c.textSecondary, size: 18),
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

  Widget _buildLeadershipDashboard(
    BuildContext context,
    HrxThemeColors c,
    Map<String, dynamic> d,
    String totalRevenue,
    String activeDeals,
    String winRate,
  ) {
    final role = widget.role;
    late final String eyebrow;
    late final String title;
    late final String scopePill;
    late final Color scopePillColor;
    late final List<({String label, String value, String? delta, Color? valueColor, int tabIndex})> kpis;
    late final String listTitle;
    late final List<({String label, String metric, Color color})> rows;

    if (role == CanonicalRoles.regionalManager) {
      eyebrow = 'REGIONAL MANAGER';
      title = 'Regional Overview';
      scopePill = (d['regionName'] ?? 'South Zone').toString();
      scopePillColor = c.goldText;
      kpis = [
        (label: 'Regional Revenue', value: (d['regionalRevenue'] ?? '\$312K').toString(), delta: null, valueColor: c.accent, tabIndex: 1),
        (label: 'Active Branches', value: (d['branchesCount'] ?? '8').toString(), delta: null, valueColor: null, tabIndex: 2),
        (label: 'Quota Attainment', value: (d['quotaAttainment'] ?? '108%').toString(), delta: null, valueColor: c.goldText, tabIndex: 4),
        (label: 'Pending Approvals', value: (d['pendingApprovals'] ?? '4').toString(), delta: null, valueColor: AppColors.dangerLightText, tabIndex: 3),
      ];
      listTitle = 'Top Performing Branches';
      rows = [
        (label: 'Bengaluru Hub', metric: '118% target', color: c.accent),
        (label: 'Hyderabad Metro', metric: '109% target', color: c.accent),
        (label: 'Chennai Coastal', metric: '96% target', color: c.goldText),
      ];
    } else if (role == CanonicalRoles.departmentHead) {
      eyebrow = 'DEPARTMENT HEAD';
      title = 'Department Dashboard';
      scopePill = (d['departmentName'] ?? 'Sales Dept').toString();
      scopePillColor = c.goldText;
      kpis = [
        (label: 'Dept Revenue', value: (d['deptRevenue'] ?? '\$218K').toString(), delta: null, valueColor: c.accent, tabIndex: 3),
        (label: 'Team Size', value: (d['teamSize'] ?? '38').toString(), delta: null, valueColor: null, tabIndex: 1),
        (label: 'Tasks Done', value: (d['tasksDoneRate'] ?? '94%').toString(), delta: null, valueColor: c.goldText, tabIndex: 2),
        (label: 'Open Tickets', value: (d['openTickets'] ?? '3').toString(), delta: null, valueColor: AppColors.dangerLightText, tabIndex: 4),
      ];
      listTitle = 'Squad Output';
      rows = [
        (label: 'Inbound Pod A', metric: '116% target', color: c.accent),
        (label: 'Outbound Pod B', metric: '104% target', color: c.accent),
        (label: 'Account Expansion', metric: '98% target', color: c.goldText),
      ];
    } else if (role == CanonicalRoles.salesManager) {
      eyebrow = 'SALES MANAGER';
      title = 'Sales Dashboard';
      scopePill = 'Q4 Active';
      scopePillColor = c.accent;
      kpis = [
        (label: 'Closed Won', value: (d['closedWon'] ?? '\$348K').toString(), delta: null, valueColor: c.accent, tabIndex: 2),
        (label: 'Open Deals', value: activeDeals, delta: null, valueColor: null, tabIndex: 2),
        (label: 'Win Rate', value: '$winRate%', delta: null, valueColor: c.goldText, tabIndex: 4),
        (label: 'At-Risk Deals', value: (d['atRiskDeals'] ?? '4').toString(), delta: null, valueColor: AppColors.dangerLightText, tabIndex: 2),
      ];
      listTitle = 'Top Closing Deals';
      rows = [
        (label: 'Apex Logistics • Enterprise', metric: '\$64,000', color: c.accent),
        (label: 'Northstar FinTech • Renewal', metric: '\$48,500', color: c.accent),
        (label: 'Veridian Bio • Expansion', metric: '\$36,000', color: c.goldText),
      ];
    } else {
      // CanonicalRoles.teamLead (Figma 90:22983)
      eyebrow = 'TEAM LEAD';
      title = 'Team Overview';
      scopePill = (d['teamName'] ?? 'Squad Alpha').toString();
      scopePillColor = c.goldText;
      kpis = [
        (label: 'Squad Members', value: (d['squadMembers'] ?? '9 / 10').toString(), delta: null, valueColor: null, tabIndex: 3),
        (label: 'Sprint Velocity', value: (d['sprintVelocity'] ?? '94%').toString(), delta: null, valueColor: c.accent, tabIndex: 1),
        (label: 'Active Tasks', value: (d['activeTasks'] ?? '32').toString(), delta: null, valueColor: c.goldText, tabIndex: 1),
        (label: 'Escalations', value: (d['escalations'] ?? '3').toString(), delta: null, valueColor: AppColors.dangerLightText, tabIndex: 4),
      ];
      listTitle = 'Squad Standup Status';
      rows = [
        (label: 'Rohan Verma • Enterprise', metric: '6/6 tasks', color: c.accent),
        (label: 'Ananya Nair • Mid-Market', metric: '5/6 tasks', color: c.accent),
        (label: 'Karthik Rao • Renewals', metric: '1 blocker', color: c.goldText),
      ];
    }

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
                    Text(
                      eyebrow,
                      style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 0.55),
                    ),
                    Text(
                      title,
                      style: Theme.of(context).textTheme.headlineSmall,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: c.elevated,
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: c.border),
                ),
                child: Text(
                  scopePill,
                  style: TextStyle(color: scopePillColor, fontSize: 11, fontWeight: FontWeight.w700),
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
            children: kpis
                .map(
                  (k) => KpiCard(
                    label: k.label,
                    value: k.value,
                    delta: k.delta,
                    valueColor: k.valueColor,
                    onTap: () => widget.onNavigateTab(k.tabIndex),
                  ),
                )
                .toList(),
          ),
          const SizedBox(height: 14),
          const FigmaTrendAreaChartCard(
            title: 'Hierarchy Execution Trend',
            subtitle: 'Team quota attainment • Last 6 sprints',
            trailingMetric: '96.4% SLA',
            points: [
              ('W1', 72),
              ('W2', 76),
              ('W3', 75),
              ('W4', 84),
              ('W5', 91),
              ('W6', 96),
            ],
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: context.hrx3dCard(radius: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(listTitle, style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: 10),
                ...List.generate(rows.length, (i) {
                  final r = rows[i];
                  return Column(
                    children: [
                      if (i > 0) const Divider(height: 1),
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 8),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                r.label,
                                style: TextStyle(color: c.textPrimary, fontSize: 13),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              r.metric,
                              style: TextStyle(
                                color: r.color,
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                fontFamily: 'monospace',
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  );
                }),
              ],
            ),
          ),
        ],
      ),
    );
  }

  /// Figma node `91:28379` — BDE / Core Sales Desk Overview
  Widget _buildBdeDashboard(
    BuildContext context,
    HrxThemeColors c,
    Map<String, dynamic> d,
    String openPipeline,
    String totalRevenue,
    String activeDeals,
  ) {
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
                    Text(
                      'CORE SALES DESK',
                      style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 0.55),
                    ),
                    Text(
                      'My Sales Overview',
                      style: Theme.of(context).textTheme.headlineSmall,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.brandTeal,
                  foregroundColor: Colors.white,
                  minimumSize: const Size(0, 40),
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                ),
                onPressed: () => widget.onNavigateTab(1),
                icon: const Icon(Icons.add, size: 17),
                label: const Text('New Deal'),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: KpiCard(
                  label: 'Monthly Quota',
                  value: '\$$totalRevenue',
                  delta: '89% target',
                  onTap: () => widget.onNavigateTab(1),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: KpiCard(
                  label: 'Active Pipeline',
                  value: '$activeDeals Deals',
                  delta: '\$$openPipeline',
                  deltaColor: c.goldText,
                  onTap: () => widget.onNavigateTab(2),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          const FigmaBarChartCard(
            title: 'Weekly Outbound Velocity',
            subtitle: 'Qualified BANT touches • This week',
            trailingMetric: '42 BANT',
            bars: [
              FigmaBarItem(label: 'M', value: 18),
              FigmaBarItem(label: 'T', value: 26),
              FigmaBarItem(label: 'W', value: 34, highlightTeal: true),
              FigmaBarItem(label: 'T', value: 29),
              FigmaBarItem(label: 'F', value: 38, highlightGold: true),
            ],
          ),
          const SizedBox(height: 14),
          Text('Priority Outbound Focus', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.all(14),
            margin: const EdgeInsets.only(bottom: 8),
            decoration: context.hrx3dCard(radius: 16),
            child: InkWell(
              onTap: () => widget.onNavigateTab(1),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          'Acme Cloud Expansion',
                          style: TextStyle(color: c.textPrimary, fontSize: 15, fontWeight: FontWeight.w700),
                        ),
                      ),
                      const StatusBadge(label: 'Proposal Sent'),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Decision call with VP Procurement • Qualify BANT & forward to SE',
                    style: TextStyle(color: c.textSecondary, fontSize: 12),
                  ),
                ],
              ),
            ),
          ),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: context.hrx3dCard(radius: 16),
            child: InkWell(
              onTap: () => widget.onNavigateTab(1),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          'Vertex FinTech Pilot',
                          style: TextStyle(color: c.textPrimary, fontSize: 15, fontWeight: FontWeight.w700),
                        ),
                      ),
                      const StatusBadge(label: 'Discovery'),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Technical demo & BANT qualification scheduled',
                    style: TextStyle(color: c.textSecondary, fontSize: 12),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
