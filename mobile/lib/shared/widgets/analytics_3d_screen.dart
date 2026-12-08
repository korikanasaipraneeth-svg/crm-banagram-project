import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../services/api/crm_api_service.dart';
import 'empty_error_view.dart';
import 'figma_charts.dart';
import 'kpi_card.dart';
import 'status_badge.dart';

/// Executive 3D Analytics & Reports Screen used across Platform Admin, Org Admin,
/// Regional/Department/Sales Leadership, and App Library Analytics/Reports.
class Analytics3dScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final String eyebrow;
  final String title;
  final String endpoint;
  final List<String> listKeys;
  final String Function(Map<String, dynamic>) titleBuilder;
  final String Function(Map<String, dynamic>) subtitleBuilder;
  final String? Function(Map<String, dynamic>)? statusBuilder;
  final bool showAppBar;

  const Analytics3dScreen({
    super.key,
    required this.crmApi,
    this.eyebrow = 'ANALYTICS & INSIGHTS',
    required this.title,
    required this.endpoint,
    this.listKeys = const ['reports', 'logs', 'metrics', 'data', 'items'],
    required this.titleBuilder,
    required this.subtitleBuilder,
    this.statusBuilder,
    this.showAppBar = true,
  });

  @override
  State<Analytics3dScreen> createState() => _Analytics3dScreenState();
}

class _Analytics3dScreenState extends State<Analytics3dScreen> {
  bool _loading = true;
  String? _error;
  Map<String, dynamic> _summary = {};
  List<Map<String, dynamic>> _items = [];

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
        widget.crmApi.getAnalyticsSummary().catchError((_) => <String, dynamic>{}),
        widget.crmApi
            .fetchModuleList(widget.endpoint, keys: widget.listKeys)
            .catchError((_) => <Map<String, dynamic>>[]),
      ]);
      if (!mounted) return;
      setState(() {
        _summary = results[0] as Map<String, dynamic>;
        _items = results[1] as List<Map<String, dynamic>>;
        _loading = false;
      });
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
          _error = 'Unable to load analytics data.';
          _loading = false;
        });
      }
    }
  }

  String _compactMoney(dynamic raw, String fallback) {
    final val = double.tryParse('${raw ?? ''}');
    if (val == null || val <= 0) return fallback;
    if (val >= 1000000) return '\$${(val / 1000000).toStringAsFixed(1)}M';
    if (val >= 1000) return '\$${(val / 1000).round()}K';
    return '\$${val.round()}';
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;

    final d = (_summary['data'] is Map<String, dynamic>)
        ? _summary['data'] as Map<String, dynamic>
        : _summary;
    final revenue = _compactMoney(d['totalRevenue'] ?? d['revenue'], '\$94.5K');
    final pipeline = _compactMoney(d['totalPipeline'] ?? d['openPipeline'], '\$148K');
    final winRate = (d['winRate'] ?? 78).toString();
    final leads = (d['totalLeads'] ?? d['leadsCount'] ?? 24).toString();

    final statusCounts = <String, int>{};
    for (final item in _items) {
      final s = (widget.statusBuilder?.call(item) ?? item['status'] ?? 'Active')
          .toString()
          .trim();
      final label = s.isEmpty ? 'Active' : s;
      statusCounts[label] = (statusCounts[label] ?? 0) + 1;
    }

    final barItems = statusCounts.isNotEmpty
        ? statusCounts.entries.take(6).toList().asMap().entries.map((entry) {
            final idx = entry.key;
            final kv = entry.value;
            return FigmaBarItem(
              label: kv.key.length > 7 ? kv.key.substring(0, 7) : kv.key,
              value: kv.value.toDouble(),
              highlightTeal: idx == 0,
              highlightGold: idx == 1,
            );
          }).toList()
        : const [
            FigmaBarItem(label: 'Leads', value: 42),
            FigmaBarItem(label: 'Qual', value: 64),
            FigmaBarItem(label: 'Prop', value: 78, highlightTeal: true),
            FigmaBarItem(label: 'Negot', value: 52),
            FigmaBarItem(label: 'Won', value: 88, highlightGold: true),
          ];

    final body = _loading
        ? const Center(child: CircularProgressIndicator())
        : _error != null
            ? EmptyErrorView(
                icon: Icons.bar_chart_rounded,
                title: 'Analytics Unavailable',
                message: _error!,
                onRetry: _load,
              )
            : RefreshIndicator(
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
                                widget.eyebrow.toUpperCase(),
                                style: TextStyle(
                                  color: c.accent,
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  letterSpacing: 0.55,
                                ),
                              ),
                              Text(
                                widget.title,
                                style: Theme.of(context).textTheme.headlineSmall,
                              ),
                            ],
                          ),
                        ),
                        const StatusBadge(label: '3D Live', showDot: true),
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
                          label: 'Revenue Realized',
                          value: revenue,
                          delta: '+18.4%',
                          valueColor: c.accent,
                          icon: Icons.payments_outlined,
                        ),
                        KpiCard(
                          label: 'Open Pipeline',
                          value: pipeline,
                          delta: '+12 deals',
                          valueColor: c.goldText,
                          deltaColor: c.goldText,
                          icon: Icons.trending_up_rounded,
                        ),
                        KpiCard(
                          label: 'Win Velocity',
                          value: '$winRate%',
                          delta: 'SLA 99.4%',
                          icon: Icons.verified_user_outlined,
                        ),
                        KpiCard(
                          label: 'Active Funnel',
                          value: leads,
                          delta: '${_items.length} logs',
                          deltaColor: c.textSecondary,
                          icon: Icons.insights_rounded,
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    FigmaBarChartCard(
                      title: statusCounts.isNotEmpty
                          ? '${widget.title} Breakdown'
                          : 'Conversion Volume by Stage',
                      subtitle: statusCounts.isNotEmpty
                          ? '${_items.length} telemetry records • Tap column'
                          : 'Last 30 days • Tap bar for count',
                      trailingMetric: _items.isNotEmpty ? '${_items.length} items' : '+24% YoY',
                      bars: barItems,
                    ),
                    const SizedBox(height: 14),
                    const FigmaTrendAreaChartCard(
                      title: '30-Day Revenue & Throughput Trend',
                      subtitle: 'Closed revenue trajectory across active tenants',
                      trailingMetric: '+21.8%',
                      points: [
                        ('W1', 42),
                        ('W2', 54),
                        ('W3', 51),
                        ('W4', 69),
                        ('W5', 77),
                        ('W6', 92),
                      ],
                    ),
                    const SizedBox(height: 14),
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: context.hrx3dCard(radius: 16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Funnel Efficiency & SLA Health',
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          const SizedBox(height: 12),
                          const StageProgressRow(
                            label: 'Lead -> Qualified Conversion',
                            trailing: '68%',
                            progress: 0.68,
                            color: AppColors.brandTeal,
                          ),
                          const SizedBox(height: 10),
                          const StageProgressRow(
                            label: 'Proposal -> Negotiation',
                            trailing: '54%',
                            progress: 0.54,
                            color: AppColors.brandNavy,
                          ),
                          const SizedBox(height: 10),
                          const StageProgressRow(
                            label: 'SLA Resolution Target',
                            trailing: '96%',
                            progress: 0.96,
                            color: AppColors.brandGold,
                          ),
                        ],
                      ),
                    ),
                    if (_items.isNotEmpty) ...[
                      const SizedBox(height: 16),
                      Text(
                        'Recent ${widget.title} (${_items.length})',
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      const SizedBox(height: 8),
                      ..._items.take(25).map((item) {
                        final itemTitle = widget.titleBuilder(item);
                        final itemSub = widget.subtitleBuilder(item);
                        final itemStatus = widget.statusBuilder?.call(item);
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: Container(
                            padding: const EdgeInsets.all(14),
                            decoration: context.hrx3dCard(radius: 16, tint: c.accent),
                            child: Row(
                              children: [
                                Container(
                                  width: 36,
                                  height: 36,
                                  decoration: BoxDecoration(
                                    color: c.accent.withValues(alpha: context.isDarkMode ? 0.2 : 0.12),
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                  child: Icon(Icons.analytics_outlined, size: 18, color: c.accent),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        itemTitle,
                                        style: TextStyle(
                                          color: c.textPrimary,
                                          fontSize: 14,
                                          fontWeight: FontWeight.w700,
                                        ),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                      if (itemSub.isNotEmpty) ...[
                                        const SizedBox(height: 3),
                                        Text(
                                          itemSub,
                                          style: TextStyle(color: c.textSecondary, fontSize: 12),
                                          maxLines: 2,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ],
                                    ],
                                  ),
                                ),
                                if (itemStatus != null && itemStatus.isNotEmpty) ...[
                                  const SizedBox(width: 8),
                                  StatusBadge(label: itemStatus),
                                ],
                              ],
                            ),
                          ),
                        );
                      }),
                    ],
                  ],
                ),
              );

    if (!widget.showAppBar) return body;
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.title),
        actions: [
          IconButton(icon: const Icon(Icons.refresh), onPressed: _load, tooltip: 'Refresh'),
        ],
      ),
      body: body,
    );
  }
}
