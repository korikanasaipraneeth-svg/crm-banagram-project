import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../services/api/crm_api_service.dart';
import 'empty_error_view.dart';
import 'figma_charts.dart';
import 'status_badge.dart';

class ModuleFormField {
  final String key;
  final String label;
  final String? hint;
  final bool required;
  final TextInputType keyboardType;
  final List<String>? options;
  final int maxLines;
  final String? defaultValue;

  const ModuleFormField({
    required this.key,
    required this.label,
    this.hint,
    this.required = false,
    this.keyboardType = TextInputType.text,
    this.options,
    this.maxLines = 1,
    this.defaultValue,
  });
}

class ModuleRowAction {
  final String label;
  final IconData icon;
  final Future<void> Function(Map<String, dynamic> item) onExecute;

  const ModuleRowAction({
    required this.label,
    required this.icon,
    required this.onExecute,
  });
}

class ModuleCrudScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final String eyebrow;
  final String title;
  final String endpoint;
  final String? createEndpoint;
  final String? updateEndpointPrefix;
  final String? deleteEndpointPrefix;
  final List<String> listKeys;
  final String Function(Map<String, dynamic>) titleBuilder;
  final String Function(Map<String, dynamic>) subtitleBuilder;
  final String? Function(Map<String, dynamic>)? statusBuilder;
  final String? Function(Map<String, dynamic>)? trailingMetricBuilder;
  final List<String> filterStatuses;
  final String statusFieldKey;
  final List<ModuleFormField> createFields;
  final List<ModuleRowAction> rowActions;
  final Widget? headerBanner;
  final bool showAppBar;
  final bool? showSummaryChart;

  const ModuleCrudScreen({
    super.key,
    required this.crmApi,
    this.eyebrow = 'MODULE',
    required this.title,
    required this.endpoint,
    this.createEndpoint,
    this.updateEndpointPrefix,
    this.deleteEndpointPrefix,
    this.listKeys = const ['data', 'items', 'records', 'rows'],
    required this.titleBuilder,
    required this.subtitleBuilder,
    this.statusBuilder,
    this.trailingMetricBuilder,
    this.filterStatuses = const [],
    this.statusFieldKey = 'status',
    this.createFields = const [],
    this.rowActions = const [],
    this.headerBanner,
    this.showAppBar = true,
    this.showSummaryChart,
  });

  @override
  State<ModuleCrudScreen> createState() => _ModuleCrudScreenState();
}

class _ModuleCrudScreenState extends State<ModuleCrudScreen> {
  bool _loading = true;
  String? _error;
  List<Map<String, dynamic>> _items = [];
  String _search = '';
  String _selectedFilter = 'All';
  int _page = 1;
  static const int _pageSize = 20;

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
      final list = await widget.crmApi.fetchModuleList(widget.endpoint, keys: widget.listKeys);
      if (mounted) {
        setState(() {
          _items = list;
          _page = 1;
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
          _error = 'Unable to load ${widget.title}.';
          _loading = false;
        });
      }
    }
  }

  String _resolveDisplayTitle(Map<String, dynamic> item) {
    final built = widget.titleBuilder(item).trim();
    const generic = {'Ticket', 'Record', 'Report', 'Feature', 'Approval', 'Activity', 'Order', 'Plan', 'Invoice'};
    if (built.isNotEmpty && !generic.contains(built)) return built;

    final candidate = item['subject'] ??
        item['title'] ??
        item['name'] ??
        item['ticketNumber'] ??
        item['code'] ??
        item['category'] ??
        item['description'];
    if (candidate != null && candidate.toString().trim().isNotEmpty) {
      return candidate.toString().trim();
    }
    final id = item['id']?.toString().trim() ?? '';
    if (id.isNotEmpty) {
      final shortId = id.length > 8 ? id.substring(id.length - 6).toUpperCase() : id.toUpperCase();
      return '${built.isNotEmpty ? built : widget.title} #$shortId';
    }
    return built.isNotEmpty ? built : widget.title;
  }

  IconData _moduleIcon() {
    final text = '${widget.eyebrow} ${widget.title}'.toLowerCase();
    if (text.contains('ticket') || text.contains('support') || text.contains('escalat')) {
      return Icons.confirmation_number_outlined;
    }
    if (text.contains('report') || text.contains('analytic') || text.contains('insight')) {
      return Icons.bar_chart_rounded;
    }
    if (text.contains('health') || text.contains('monitor') || text.contains('realtime')) {
      return Icons.monitor_heart_outlined;
    }
    if (text.contains('tenant') || text.contains('org')) {
      return Icons.apartment_rounded;
    }
    if (text.contains('workforce') || text.contains('employee') || text.contains('team')) {
      return Icons.groups_2_outlined;
    }
    if (text.contains('finance') || text.contains('billing') || text.contains('invoice') || text.contains('commission')) {
      return Icons.receipt_long_outlined;
    }
    if (text.contains('security') || text.contains('permission') || text.contains('audit')) {
      return Icons.verified_user_outlined;
    }
    if (text.contains('product') || text.contains('inventory') || text.contains('commerce')) {
      return Icons.inventory_2_outlined;
    }
    if (text.contains('doc') || text.contains('contract') || text.contains('quote')) {
      return Icons.description_outlined;
    }
    return Icons.layers_outlined;
  }

  Color _statusTone(String? status, HrxThemeColors c) {
    if (status == null || status.trim().isEmpty) return c.accent;
    final resolved = StatusBadge.resolveColors(status, context.isDarkMode);
    if (!context.isDarkMode && resolved.fg.computeLuminance() > 0.7) {
      return resolved.bg;
    }
    return resolved.fg;
  }

  bool get _shouldShowChart {
    if (widget.showSummaryChart != null) return widget.showSummaryChart!;
    final text = '${widget.eyebrow} ${widget.title}'.toLowerCase();
    return text.contains('report') ||
        text.contains('analytic') ||
        text.contains('ticket') ||
        text.contains('health') ||
        text.contains('monitor') ||
        text.contains('audit') ||
        text.contains('finance') ||
        text.contains('billing') ||
        text.contains('insight');
  }

  Future<void> _openCreateOrEditSheet({Map<String, dynamic>? existing}) async {
    if (widget.createFields.isEmpty) return;
    final formKey = GlobalKey<FormState>();
    final controllers = <String, TextEditingController>{};
    final dropdownValues = <String, String>{};

    for (final f in widget.createFields) {
      final initial = existing != null
          ? (existing[f.key] ?? f.defaultValue ?? '').toString()
          : (f.defaultValue ?? (f.options?.isNotEmpty == true ? f.options!.first : ''));
      if (f.options != null && f.options!.isNotEmpty) {
        dropdownValues[f.key] = f.options!.contains(initial) ? initial : f.options!.first;
      } else {
        controllers[f.key] = TextEditingController(text: initial);
      }
    }

    var submitting = false;
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.fromLTRB(
            16,
            4,
            16,
            MediaQuery.of(ctx).viewInsets.bottom + 20,
          ),
          child: SingleChildScrollView(
            child: Form(
              key: formKey,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    existing == null ? 'New ${widget.title}' : 'Edit ${widget.title}',
                    style: Theme.of(ctx).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 14),
                  ...widget.createFields.map((f) {
                    if (f.options != null && f.options!.isNotEmpty) {
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: DropdownButtonFormField<String>(
                          initialValue: dropdownValues[f.key],
                          decoration: InputDecoration(labelText: f.label),
                          items: f.options!
                              .map((o) => DropdownMenuItem(value: o, child: Text(o)))
                              .toList(),
                          onChanged: (v) {
                            if (v != null) setModalState(() => dropdownValues[f.key] = v);
                          },
                        ),
                      );
                    }
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: TextFormField(
                        controller: controllers[f.key],
                        keyboardType: f.keyboardType,
                        maxLines: f.maxLines,
                        decoration: InputDecoration(labelText: f.label, hintText: f.hint),
                        validator: f.required
                            ? (v) => (v == null || v.trim().isEmpty) ? '${f.label} is required' : null
                            : null,
                      ),
                    );
                  }),
                  const SizedBox(height: 6),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(backgroundColor: AppColors.brandTeal),
                    onPressed: submitting
                        ? null
                        : () async {
                            if (!formKey.currentState!.validate()) return;
                            setModalState(() => submitting = true);
                            final payload = <String, dynamic>{};
                            for (final f in widget.createFields) {
                              if (f.options != null && f.options!.isNotEmpty) {
                                payload[f.key] = dropdownValues[f.key];
                              } else {
                                final txt = controllers[f.key]!.text.trim();
                                if (f.keyboardType == TextInputType.number) {
                                  payload[f.key] = double.tryParse(txt) ?? 0;
                                } else {
                                  payload[f.key] = txt;
                                }
                              }
                            }
                            try {
                              if (existing == null) {
                                await widget.crmApi.postAction(
                                  widget.createEndpoint ?? widget.endpoint,
                                  body: payload,
                                );
                              } else {
                                final id = existing['id']?.toString() ?? '';
                                final prefix = widget.updateEndpointPrefix ?? widget.endpoint;
                                await widget.crmApi.patchAction('$prefix/$id', body: payload);
                              }
                              if (ctx.mounted) Navigator.pop(ctx);
                              if (mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text(existing == null ? 'Created successfully.' : 'Updated successfully.'),
                                  ),
                                );
                                _load();
                              }
                            } on ApiException catch (e) {
                              setModalState(() => submitting = false);
                              if (mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(content: Text(e.message)),
                                );
                              }
                            } catch (e) {
                              setModalState(() => submitting = false);
                              if (mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(content: Text(e.toString())),
                                );
                              }
                            }
                          },
                    child: submitting
                        ? const SizedBox(
                            height: 20,
                            width: 20,
                            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                          )
                        : Text(existing == null ? 'Create' : 'Save Changes'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  void _openDetailSheet(Map<String, dynamic> item) {
    final c = context.hrx;
    final entries = item.entries
        .where((e) => e.value != null && e.value.toString().isNotEmpty && e.key != 'file_data')
        .take(14)
        .toList();

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      _resolveDisplayTitle(item),
                      style: Theme.of(ctx).textTheme.titleLarge,
                    ),
                  ),
                  if (widget.statusBuilder != null && widget.statusBuilder!(item) != null)
                    StatusBadge(label: widget.statusBuilder!(item)!),
                ],
              ),
              const SizedBox(height: 6),
              Text(widget.subtitleBuilder(item), style: TextStyle(color: c.textSecondary, fontSize: 13)),
              const SizedBox(height: 14),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(14),
                decoration: context.hrx3dCard(radius: 14),
                child: Column(
                  children: entries
                      .map(
                        (e) => Padding(
                          padding: const EdgeInsets.symmetric(vertical: 5),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              SizedBox(
                                width: 115,
                                child: Text(
                                  e.key,
                                  style: TextStyle(
                                    color: c.textSecondary,
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                              Expanded(
                                child: Text(
                                  e.value.toString(),
                                  style: TextStyle(color: c.textPrimary, fontSize: 12),
                                ),
                              ),
                            ],
                          ),
                        ),
                      )
                      .toList(),
                ),
              ),
              if (widget.rowActions.isNotEmpty ||
                  widget.updateEndpointPrefix != null ||
                  widget.deleteEndpointPrefix != null) ...[
                const SizedBox(height: 14),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    ...widget.rowActions.map(
                      (act) => OutlinedButton.icon(
                        onPressed: () async {
                          Navigator.pop(ctx);
                          try {
                            await act.onExecute(item);
                            if (mounted) _load();
                          } on ApiException catch (e) {
                            if (mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(content: Text(e.message)),
                              );
                            }
                          }
                        },
                        icon: Icon(act.icon, size: 16),
                        label: Text(act.label),
                      ),
                    ),
                    if (widget.updateEndpointPrefix != null && widget.createFields.isNotEmpty)
                      OutlinedButton.icon(
                        onPressed: () {
                          Navigator.pop(ctx);
                          _openCreateOrEditSheet(existing: item);
                        },
                        icon: const Icon(Icons.edit_outlined, size: 16),
                        label: const Text('Edit'),
                      ),
                    if (widget.deleteEndpointPrefix != null)
                      OutlinedButton.icon(
                        style: OutlinedButton.styleFrom(
                          foregroundColor: AppColors.danger,
                          side: const BorderSide(color: AppColors.danger),
                        ),
                        onPressed: () async {
                          Navigator.pop(ctx);
                          final id = item['id']?.toString() ?? '';
                          if (id.isEmpty) return;
                          try {
                            await widget.crmApi.deleteAction('${widget.deleteEndpointPrefix}/$id');
                            if (mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(content: Text('Deleted successfully.')),
                              );
                              _load();
                            }
                          } on ApiException catch (e) {
                            if (mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(content: Text(e.message)),
                              );
                            }
                          }
                        },
                        icon: const Icon(Icons.delete_outline, size: 16),
                        label: const Text('Delete'),
                      ),
                  ],
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSummaryChart(HrxThemeColors c) {
    final counts = <String, int>{};
    for (final m in _items) {
      final st = (widget.statusBuilder?.call(m) ?? m[widget.statusFieldKey] ?? 'Active')
          .toString()
          .trim();
      final key = st.isEmpty ? 'Active' : st;
      counts[key] = (counts[key] ?? 0) + 1;
    }
    final entries = counts.entries.take(6).toList();
    final bars = List.generate(entries.length, (i) {
      final e = entries[i];
      final label = e.key.replaceAll('_', ' ');
      return FigmaBarItem(
        label: label.length > 7 ? label.substring(0, 7) : label,
        value: e.value.toDouble(),
        highlightTeal: i == 0,
        highlightGold: i == 1,
      );
    });

    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: FigmaBarChartCard(
        title: '${widget.title} Overview',
        subtitle: '${_items.length} records by current state',
        trailingMetric: '${_items.length} total',
        bars: bars,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final filtered = _items.where((m) {
      if (_selectedFilter != 'All' && widget.filterStatuses.isNotEmpty) {
        final s = (m[widget.statusFieldKey] ?? widget.statusBuilder?.call(m) ?? '').toString();
        if (s.toLowerCase() != _selectedFilter.toLowerCase()) return false;
      }
      if (_search.isNotEmpty) {
        final q = _search.toLowerCase();
        final hay = '${_resolveDisplayTitle(m)} ${widget.subtitleBuilder(m)}'.toLowerCase();
        if (!hay.contains(q)) return false;
      }
      return true;
    }).toList();

    final visible = filtered.take(_page * _pageSize).toList();
    final hasMore = visible.length < filtered.length;
    final iconData = _moduleIcon();

    final body = Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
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
                  if (widget.createFields.isNotEmpty)
                    ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppColors.brandTeal,
                        foregroundColor: Colors.white,
                        minimumSize: const Size(0, 42),
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      onPressed: () => _openCreateOrEditSheet(),
                      icon: const Icon(Icons.add, size: 18),
                      label: const Text('New'),
                    ),
                ],
              ),
              if (widget.headerBanner != null) ...[
                const SizedBox(height: 10),
                widget.headerBanner!,
              ],
              const SizedBox(height: 10),
              TextField(
                onChanged: (v) => setState(() => _search = v.trim()),
                decoration: InputDecoration(
                  hintText: 'Search ${widget.title.toLowerCase()}...',
                  filled: true,
                  fillColor: c.card,
                  isDense: true,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  prefixIcon: const Icon(Icons.search, size: 20),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: BorderSide(color: c.border),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: BorderSide(color: c.border),
                  ),
                ),
              ),
              if (widget.filterStatuses.isNotEmpty) ...[
                const SizedBox(height: 10),
                SizedBox(
                  height: 36,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    children: ['All', ...widget.filterStatuses].map((st) {
                      final active = _selectedFilter == st;
                      return Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: ChoiceChip(
                          label: Text(st),
                          selected: active,
                          showCheckmark: false,
                          onSelected: (_) => setState(() => _selectedFilter = st),
                          backgroundColor: c.card,
                          selectedColor: AppColors.brandTeal,
                          labelStyle: TextStyle(
                            color: active ? Colors.white : c.textPrimary,
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(999),
                            side: BorderSide(color: active ? AppColors.brandTeal : c.border),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ],
            ],
          ),
        ),
        Expanded(
          child: _loading
              ? const Center(child: CircularProgressIndicator())
              : _error != null
                  ? EmptyErrorView(
                      icon: Icons.cloud_off_outlined,
                      title: 'Unable to Load ${widget.title}',
                      message: _error!,
                      onRetry: _load,
                    )
                  : visible.isEmpty
                      ? EmptyErrorView(
                          icon: Icons.inbox_outlined,
                          title: 'No ${widget.title}',
                          message: _search.isEmpty
                              ? 'No records available in this workspace yet.'
                              : 'No records match "$_search".',
                          onRetry: _load,
                          retryLabel: 'Refresh',
                        )
                      : RefreshIndicator(
                          onRefresh: _load,
                          child: ListView(
                            padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                            children: [
                              if (_shouldShowChart && _items.length >= 2)
                                _buildSummaryChart(c),
                              ...List.generate(visible.length, (i) {
                                final item = visible[i];
                                final status = widget.statusBuilder?.call(item);
                                final metric = widget.trailingMetricBuilder?.call(item);
                                final tone = _statusTone(status, c);
                                final displayTitle = _resolveDisplayTitle(item);
                                final displaySub = widget.subtitleBuilder(item).trim();

                                return Padding(
                                  padding: const EdgeInsets.only(bottom: 10),
                                  child: Container(
                                    decoration: context.hrx3dCard(radius: 16, tint: tone),
                                    child: Material(
                                      color: Colors.transparent,
                                      borderRadius: BorderRadius.circular(16),
                                      child: InkWell(
                                        borderRadius: BorderRadius.circular(16),
                                        onTap: () => _openDetailSheet(item),
                                        child: Padding(
                                          padding: const EdgeInsets.all(13),
                                          child: Row(
                                            children: [
                                              Container(
                                                width: 4,
                                                height: 38,
                                                decoration: BoxDecoration(
                                                  color: tone,
                                                  borderRadius: BorderRadius.circular(999),
                                                ),
                                              ),
                                              const SizedBox(width: 10),
                                              Container(
                                                width: 36,
                                                height: 36,
                                                decoration: BoxDecoration(
                                                  borderRadius: BorderRadius.circular(10),
                                                  color: tone.withValues(
                                                    alpha: context.isDarkMode ? 0.2 : 0.12,
                                                  ),
                                                  border: Border.all(
                                                    color: tone.withValues(alpha: 0.28),
                                                  ),
                                                ),
                                                child: Icon(iconData, size: 18, color: tone),
                                              ),
                                              const SizedBox(width: 12),
                                              Expanded(
                                                child: Column(
                                                  crossAxisAlignment: CrossAxisAlignment.start,
                                                  children: [
                                                    Text(
                                                      displayTitle,
                                                      style: TextStyle(
                                                        color: c.textPrimary,
                                                        fontSize: 14,
                                                        fontWeight: FontWeight.w700,
                                                      ),
                                                      maxLines: 1,
                                                      overflow: TextOverflow.ellipsis,
                                                    ),
                                                    if (displaySub.isNotEmpty) ...[
                                                      const SizedBox(height: 3),
                                                      Text(
                                                        displaySub,
                                                        style: TextStyle(
                                                          color: c.textSecondary,
                                                          fontSize: 12,
                                                        ),
                                                        maxLines: 2,
                                                        overflow: TextOverflow.ellipsis,
                                                      ),
                                                    ],
                                                  ],
                                                ),
                                              ),
                                              const SizedBox(width: 8),
                                              Column(
                                                crossAxisAlignment: CrossAxisAlignment.end,
                                                children: [
                                                  if (status != null && status.isNotEmpty)
                                                    StatusBadge(label: status),
                                                  if (metric != null && metric.isNotEmpty) ...[
                                                    const SizedBox(height: 4),
                                                    Text(
                                                      metric,
                                                      style: TextStyle(
                                                        color: c.accent,
                                                        fontSize: 12,
                                                        fontWeight: FontWeight.w700,
                                                      ),
                                                    ),
                                                  ],
                                                ],
                                              ),
                                            ],
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                );
                              }),
                              if (hasMore)
                                Center(
                                  child: TextButton(
                                    onPressed: () => setState(() => _page++),
                                    child: Text(
                                      'Load More (${filtered.length - visible.length} remaining)',
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        ),
        ),
      ],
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
