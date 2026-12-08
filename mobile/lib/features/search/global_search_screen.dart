import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/crm_models.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/empty_error_view.dart';
import '../../shared/widgets/status_badge.dart';

/// Figma node `95:35650` — SHARED — Global Search (Mobile)
class GlobalSearchScreen extends StatefulWidget {
  final CrmApiService crmApi;

  const GlobalSearchScreen({super.key, required this.crmApi});

  @override
  State<GlobalSearchScreen> createState() => _GlobalSearchScreenState();
}

class _GlobalSearchScreenState extends State<GlobalSearchScreen> {
  final _ctrl = TextEditingController();
  bool _loading = false;
  String? _error;
  String _category = 'ALL';
  List<SearchResultModel> _results = [];

  static const _categories = [
    ('ALL', 'All'),
    ('DEAL', 'Deals'),
    ('CUSTOMER', 'Customers'),
    ('TICKET', 'Tickets'),
    ('LEAD', 'Leads'),
    ('TASK', 'Tasks'),
  ];

  static const _suggestions = ['Acme', 'Enterprise', 'Escalated', 'Renewal'];

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  Future<void> _search([String? overrideQuery]) async {
    if (overrideQuery != null) {
      _ctrl.text = overrideQuery;
      _ctrl.selection = TextSelection.fromPosition(
        TextPosition(offset: overrideQuery.length),
      );
    }
    final q = _ctrl.text.trim();
    if (q.isEmpty) {
      setState(() {
        _results = [];
        _error = null;
      });
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final list = await widget.crmApi.globalSearch(q, category: _category);
      if (mounted) {
        setState(() {
          _results = list;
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
          _error = 'Search failed.';
          _loading = false;
        });
      }
    }
  }

  String _groupTitle(String type) {
    final t = type.toUpperCase();
    if (t.contains('CUSTOMER') || t.contains('ACCOUNT')) return 'Customers & Accounts';
    if (t.contains('DEAL') || t.contains('QUOTE')) return 'Deals & Quotations';
    if (t.contains('TICKET')) return 'Support Tickets';
    if (t.contains('LEAD')) return 'Leads & Prospects';
    if (t.contains('TASK')) return 'Tasks & Approvals';
    return 'CRM Records';
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;

    final grouped = <String, List<SearchResultModel>>{};
    for (final item in _results) {
      final g = _groupTitle(item.type);
      grouped.putIfAbsent(g, () => []).add(item);
    }

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 0,
        title: Padding(
          padding: const EdgeInsets.only(right: 16),
          child: TextField(
            controller: _ctrl,
            autofocus: true,
            textInputAction: TextInputAction.search,
            onChanged: (_) => setState(() {}),
            onSubmitted: (_) => _search(),
            decoration: InputDecoration(
              hintText: 'Search leads, deals, customers...',
              filled: true,
              fillColor: c.card,
              isDense: true,
              contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              prefixIcon: const Icon(Icons.search, size: 19),
              suffixIcon: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (_ctrl.text.isNotEmpty)
                    IconButton(
                      icon: const Icon(Icons.close, size: 17),
                      onPressed: () {
                        _ctrl.clear();
                        _search();
                      },
                    ),
                  IconButton(
                    icon: Icon(Icons.arrow_forward_rounded, size: 18, color: c.accent),
                    onPressed: _search,
                  ),
                ],
              ),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide: BorderSide(color: c.border),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide: BorderSide(color: c.border),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide: BorderSide(color: c.accent, width: 1.4),
              ),
            ),
          ),
        ),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 8),
            child: SizedBox(
              height: 36,
              child: ListView(
                scrollDirection: Axis.horizontal,
                children: _categories.map((cat) {
                  final active = _category == cat.$1;
                  final count = cat.$1 == 'ALL' && _results.isNotEmpty
                      ? ' (${_results.length})'
                      : '';
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      label: Text('${cat.$2}$count'),
                      selected: active,
                      showCheckmark: false,
                      onSelected: (_) {
                        setState(() => _category = cat.$1);
                        if (_ctrl.text.trim().isNotEmpty) _search();
                      },
                      backgroundColor: c.card,
                      selectedColor: AppColors.brandTeal,
                      side: BorderSide(color: active ? AppColors.brandTeal : c.border),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(999),
                      ),
                      labelStyle: TextStyle(
                        color: active ? Colors.white : c.textPrimary,
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  );
                }).toList(),
              ),
            ),
          ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                    ? EmptyErrorView(
                        icon: Icons.cloud_off_outlined,
                        title: 'Search Error',
                        message: _error!,
                        onRetry: _search,
                      )
                    : _results.isEmpty
                        ? ListView(
                            padding: const EdgeInsets.all(16),
                            children: [
                              EmptyErrorView(
                                icon: Icons.search_rounded,
                                title: _ctrl.text.trim().isEmpty
                                    ? 'Global CRM Search'
                                    : 'No Results',
                                message: _ctrl.text.trim().isEmpty
                                    ? 'Search across leads, deals, accounts, tasks, and support tickets.'
                                    : 'No records found matching "${_ctrl.text.trim()}".',
                              ),
                              if (_ctrl.text.trim().isEmpty) ...[
                                const SizedBox(height: 12),
                                Text(
                                  'Quick Searches',
                                  style: TextStyle(
                                    color: c.textSecondary,
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                const SizedBox(height: 8),
                                Wrap(
                                  spacing: 8,
                                  runSpacing: 8,
                                  children: _suggestions
                                      .map(
                                        (s) => ActionChip(
                                          label: Text(s),
                                          backgroundColor: c.card,
                                          side: BorderSide(color: c.border),
                                          onPressed: () => _search(s),
                                        ),
                                      )
                                      .toList(),
                                ),
                              ],
                            ],
                          )
                        : ListView(
                            padding: const EdgeInsets.all(16),
                            children: grouped.entries.map((entry) {
                              return Padding(
                                padding: const EdgeInsets.only(bottom: 16),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      entry.key,
                                      style: TextStyle(
                                        color: c.textPrimary,
                                        fontSize: 13,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                    const SizedBox(height: 8),
                                    ...entry.value.map(
                                      (r) => Padding(
                                        padding: const EdgeInsets.only(bottom: 8),
                                        child: Container(
                                          padding: const EdgeInsets.all(14),
                                          decoration: context.hrx3dCard(radius: 16, tint: c.accent),
                                          child: Row(
                                            children: [
                                              Expanded(
                                                child: Column(
                                                  crossAxisAlignment:
                                                      CrossAxisAlignment.start,
                                                  children: [
                                                    Text(
                                                      r.title,
                                                      style: TextStyle(
                                                        color: c.textPrimary,
                                                        fontWeight: FontWeight.w700,
                                                        fontSize: 14,
                                                      ),
                                                    ),
                                                    const SizedBox(height: 3),
                                                    Text(
                                                      r.subtitle,
                                                      style: TextStyle(
                                                        color: c.textSecondary,
                                                        fontSize: 12,
                                                      ),
                                                      maxLines: 1,
                                                      overflow: TextOverflow.ellipsis,
                                                    ),
                                                  ],
                                                ),
                                              ),
                                              const SizedBox(width: 8),
                                              if (r.type
                                                  .toUpperCase()
                                                  .contains('CUSTOMER'))
                                                Icon(Icons.chevron_right,
                                                    color: c.accent)
                                              else
                                                StatusBadge(
                                                  label: r.badge ?? r.typeLabel,
                                                ),
                                            ],
                                          ),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              );
                            }).toList(),
                          ),
          ),
        ],
      ),
    );
  }
}
