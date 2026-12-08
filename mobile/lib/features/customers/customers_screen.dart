import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/crm_models.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/empty_error_view.dart';
import '../../shared/widgets/figma_page_chrome.dart';
import '../../shared/widgets/status_badge.dart';
import 'customer_360_screen.dart';
import 'customer_360_sections_screen.dart';

class CustomersScreen extends StatefulWidget {
  final CrmApiService crmApi;

  const CustomersScreen({super.key, required this.crmApi});

  @override
  State<CustomersScreen> createState() => _CustomersScreenState();
}

class _CustomersScreenState extends State<CustomersScreen> {
  bool _loading = true;
  String? _error;
  List<CustomerModel> _customers = [];
  String _search = '';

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
      final list = await widget.crmApi.getCustomers();
      if (mounted) {
        setState(() {
          _customers = list;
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
          _error = 'Failed to load customers.';
          _loading = false;
        });
      }
    }
  }

  Future<void> _openCreateCustomer() async {
    final created = await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => CreateCustomerAccountScreen(crmApi: widget.crmApi),
      ),
    );
    if (created == true && mounted) {
      _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final filtered = _customers.where((cu) {
      if (_search.isEmpty) return true;
      final q = _search.toLowerCase();
      return cu.name.toLowerCase().contains(q) ||
          cu.email.toLowerCase().contains(q) ||
          cu.industry.toLowerCase().contains(q);
    }).toList();

    return Column(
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
                          'ACCOUNTS & 360°',
                          style: TextStyle(
                            color: c.accent,
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                            letterSpacing: 0.55,
                          ),
                        ),
                        Text('Customers', style: Theme.of(context).textTheme.headlineSmall),
                      ],
                    ),
                  ),
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.brandNavy,
                      foregroundColor: Colors.white,
                      minimumSize: const Size(0, 42),
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                    ),
                    onPressed: _openCreateCustomer,
                    icon: const Icon(Icons.add, size: 18),
                    label: const Text('New'),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              TextField(
                onChanged: (v) => setState(() => _search = v.trim()),
                decoration: const InputDecoration(
                  hintText: 'Search customer accounts...',
                  prefixIcon: Icon(Icons.search, size: 20),
                ),
              ),
              if (!_loading && _customers.isNotEmpty) ...[
                const SizedBox(height: 10),
                Builder(
                  builder: (_) {
                    final totalArr = _customers.fold<double>(0, (s, e) => s + e.lifetimeValue);
                    final arrLabel = totalArr >= 1000
                        ? '\$${(totalArr / 1000).toStringAsFixed(0)}K'
                        : '\$${totalArr.toStringAsFixed(0)}';
                    return FigmaKpiPair(
                      leftLabel: 'Accounts',
                      leftValue: '${_customers.length}',
                      leftColor: c.accent,
                      rightLabel: 'Contract ARR',
                      rightValue: arrLabel,
                      rightColor: c.textPrimary,
                    );
                  },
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
                      title: 'Customers Unavailable',
                      message: _error!,
                      onRetry: _load,
                    )
                  : filtered.isEmpty
                      ? EmptyErrorView(
                          icon: Icons.business_outlined,
                          title: 'No Customers Found',
                          message: 'No matching customer accounts in this tenant.',
                          onRetry: _load,
                        )
                      : RefreshIndicator(
                          onRefresh: _load,
                          child: ListView.separated(
                            padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                            itemCount: filtered.length,
                            separatorBuilder: (_, _) => const SizedBox(height: 8),
                            itemBuilder: (ctx, i) {
                              final cu = filtered[i];
                              return Container(
                                decoration: context.hrx3dCard(radius: 16, tint: c.accent),
                                child: Material(
                                  color: Colors.transparent,
                                  borderRadius: BorderRadius.circular(16),
                                  child: InkWell(
                                    borderRadius: BorderRadius.circular(16),
                                    onTap: () => Navigator.of(context)
                                        .push(
                                          MaterialPageRoute(
                                            builder: (_) => Customer360Screen(
                                              crmApi: widget.crmApi,
                                              customer: cu,
                                            ),
                                          ),
                                        )
                                        .then((_) => _load()),
                                    child: Padding(
                                      padding: const EdgeInsets.all(14),
                                    child: Row(
                                      children: [
                                        Expanded(
                                          child: Column(
                                            crossAxisAlignment: CrossAxisAlignment.start,
                                            children: [
                                              Text(
                                                cu.name,
                                                style: TextStyle(
                                                  color: c.textPrimary,
                                                  fontSize: 15,
                                                  fontWeight: FontWeight.w700,
                                                ),
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                              ),
                                              const SizedBox(height: 3),
                                              Text(
                                                '${cu.tier} • ${cu.industry} • ${cu.email}',
                                                style: TextStyle(color: c.textSecondary, fontSize: 12),
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                              ),
                                            ],
                                          ),
                                        ),
                                        const SizedBox(width: 8),
                                        Column(
                                          crossAxisAlignment: CrossAxisAlignment.end,
                                          children: [
                                            StatusBadge(label: 'Healthy ${cu.healthScore}%'),
                                            const SizedBox(height: 4),
                                            Text(
                                              '\$${cu.lifetimeValue.toStringAsFixed(0)}',
                                              style: TextStyle(
                                                color: c.textPrimary,
                                                fontSize: 12,
                                                fontWeight: FontWeight.w700,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ),
                            );
                          },
                          ),
                        ),
        ),
      ],
    );
  }
}
