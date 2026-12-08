import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/crm_models.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/empty_error_view.dart';
import '../../shared/widgets/status_badge.dart';

/// Figma node `81:412` — Deal Pipeline (Mobile)
class PipelineScreen extends StatefulWidget {
  final CrmApiService crmApi;

  const PipelineScreen({super.key, required this.crmApi});

  @override
  State<PipelineScreen> createState() => _PipelineScreenState();
}

class _PipelineScreenState extends State<PipelineScreen> {
  static const List<String> _stages = [
    'Discovery',
    'Qualification',
    'Proposal',
    'Negotiation',
    'Closed Won',
    'Closed Lost',
  ];

  bool _loading = true;
  String? _error;
  List<DealModel> _deals = [];
  String _selectedStage = 'All';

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
      final list = await widget.crmApi.getDeals();
      if (mounted) {
        setState(() {
          _deals = list;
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
          _error = 'Failed to load pipeline deals.';
          _loading = false;
        });
      }
    }
  }

  Future<void> _moveStage(DealModel deal, String newStage) async {
    try {
      await widget.crmApi.moveDealStage(deal.id, newStage);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Moved "${deal.title}" to $newStage')),
        );
        _load();
      }
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  Future<void> _openCreateDeal() async {
    final formKey = GlobalKey<FormState>();
    final titleCtrl = TextEditingController();
    final customerCtrl = TextEditingController();
    final valueCtrl = TextEditingController(text: '48000');
    var stage = 'Proposal';
    var saving = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModal) => Padding(
          padding: EdgeInsets.fromLTRB(16, 4, 16, MediaQuery.of(ctx).viewInsets.bottom + 20),
          child: Form(
            key: formKey,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('New Deal', style: Theme.of(ctx).textTheme.titleLarge),
                const SizedBox(height: 12),
                TextFormField(
                  controller: titleCtrl,
                  decoration: const InputDecoration(labelText: 'Deal Title *'),
                  validator: (v) => (v == null || v.trim().isEmpty) ? 'Required' : null,
                ),
                const SizedBox(height: 10),
                TextFormField(
                  controller: customerCtrl,
                  decoration: const InputDecoration(labelText: 'Customer Name *'),
                  validator: (v) => (v == null || v.trim().isEmpty) ? 'Required' : null,
                ),
                const SizedBox(height: 10),
                TextFormField(
                  controller: valueCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(labelText: 'Deal Value (USD) *'),
                  validator: (v) => (double.tryParse(v ?? '') == null) ? 'Enter valid amount' : null,
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  initialValue: stage,
                  decoration: const InputDecoration(labelText: 'Stage'),
                  items: _stages.map((s) => DropdownMenuItem(value: s, child: Text(s))).toList(),
                  onChanged: (v) => setModal(() => stage = v ?? stage),
                ),
                const SizedBox(height: 14),
                ElevatedButton(
                  onPressed: saving
                      ? null
                      : () async {
                          if (!formKey.currentState!.validate()) return;
                          setModal(() => saving = true);
                          try {
                            await widget.crmApi.createDeal({
                              'title': titleCtrl.text.trim(),
                              'customerName': customerCtrl.text.trim(),
                              'value': double.parse(valueCtrl.text.trim()),
                              'stage': stage,
                            });
                            if (ctx.mounted) Navigator.pop(ctx);
                            if (mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(content: Text('Deal added to pipeline.')),
                              );
                              _load();
                            }
                          } on ApiException catch (e) {
                            setModal(() => saving = false);
                            if (ctx.mounted) {
                              ScaffoldMessenger.of(ctx).showSnackBar(SnackBar(content: Text(e.message)));
                            }
                          }
                        },
                  child: Text(saving ? 'Saving...' : 'Create Deal'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _runAiRescue(DealModel deal) async {
    try {
      final res = await widget.crmApi.aiRescueDeal(deal.id);
      if (!mounted) return;
      final summary = (res['recommendation'] ?? res['message'] ?? res['data']?['recommendation'] ?? 'AI rescue plan generated.').toString();
      showDialog<void>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('AI Deal Rescue Plan'),
          content: Text(summary),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Close')),
          ],
        ),
      );
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  String _nextStageFor(String current) {
    final idx = _stages.indexWhere((s) => s.toLowerCase() == current.toLowerCase());
    if (idx < 0 || idx >= _stages.length - 2) return 'Negotiation';
    return _stages[idx + 1];
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final visible = _deals.where((d) {
      if (_selectedStage == 'All') return true;
      return d.stage.toLowerCase() == _selectedStage.toLowerCase();
    }).toList();

    final weightedForecast = _deals.fold<double>(
      0,
      (sum, d) => sum + (d.value * (d.probability / 100.0)),
    );

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(
            children: [
              // Weighted Forecast Card (Figma 81:412)
              Container(
                padding: const EdgeInsets.all(14),
                decoration: context.hrx3dCard(radius: 16, tint: AppColors.brandTeal),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Weighted Forecast', style: TextStyle(color: c.textSecondary, fontSize: 12)),
                          const SizedBox(height: 2),
                          Text(
                            '\$${weightedForecast.toStringAsFixed(0)}',
                            style: TextStyle(color: c.textPrimary, fontSize: 24, fontWeight: FontWeight.w700),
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
                      onPressed: _openCreateDeal,
                      icon: const Icon(Icons.add, size: 18),
                      label: const Text('Deal'),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              SizedBox(
                height: 36,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: ['All', ..._stages].map((st) {
                    final count = st == 'All'
                        ? _deals.length
                        : _deals.where((d) => d.stage.toLowerCase() == st.toLowerCase()).length;
                    final active = _selectedStage == st;
                    return Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: Text('$st ($count)'),
                        selected: active,
                        onSelected: (_) => setState(() => _selectedStage = st),
                        selectedColor: AppColors.brandNavy,
                        labelStyle: TextStyle(
                          color: active ? Colors.white : c.textPrimary,
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(999),
                          side: BorderSide(color: active ? AppColors.brandNavy : c.border),
                        ),
                      ),
                    );
                  }).toList(),
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: _loading
              ? const Center(child: CircularProgressIndicator())
              : _error != null
                  ? EmptyErrorView(
                      icon: Icons.cloud_off_outlined,
                      title: 'Pipeline Unavailable',
                      message: _error!,
                      onRetry: _load,
                    )
                  : visible.isEmpty
                      ? EmptyErrorView(
                          icon: Icons.view_kanban_outlined,
                          title: 'No Deals in Stage',
                          message: 'Create a deal or switch stage filter.',
                          onRetry: _load,
                        )
                      : RefreshIndicator(
                          onRefresh: _load,
                          child: ListView.separated(
                            padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                            itemCount: visible.length,
                            separatorBuilder: (_, _) => const SizedBox(height: 10),
                            itemBuilder: (ctx, i) {
                              final deal = visible[i];
                              final nextStage = _nextStageFor(deal.stage);
                              return Container(
                                padding: const EdgeInsets.all(14),
                                decoration: context.hrx3dCard(
                                  radius: 16,
                                  tint: deal.probability >= 70 ? AppColors.brandTeal : c.goldText,
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Expanded(
                                          child: Text(
                                            deal.title,
                                            style: TextStyle(
                                              color: c.textPrimary,
                                              fontSize: 15,
                                              fontWeight: FontWeight.w700,
                                            ),
                                          ),
                                        ),
                                        StatusBadge(label: '${deal.probability}% Win'),
                                      ],
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      '${deal.customerName}${deal.expectedClose != null ? ' • Close ${deal.expectedClose}' : ''}',
                                      style: TextStyle(color: c.textSecondary, fontSize: 12),
                                    ),
                                    const SizedBox(height: 10),
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                                      decoration: BoxDecoration(
                                        color: c.elevated,
                                        borderRadius: BorderRadius.circular(10),
                                      ),
                                      child: Row(
                                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                        children: [
                                          Text(
                                            '\$${deal.value.toStringAsFixed(0)}',
                                            style: TextStyle(
                                              color: c.textPrimary,
                                              fontSize: 16,
                                              fontWeight: FontWeight.w700,
                                            ),
                                          ),
                                          Text(
                                            deal.riskScore > 25
                                                ? 'High Risk (${deal.riskScore}%)'
                                                : 'Low Risk (${deal.riskScore}%)',
                                            style: TextStyle(
                                              color: deal.riskScore > 25 ? c.goldText : c.accent,
                                              fontSize: 12,
                                              fontWeight: FontWeight.w600,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    const SizedBox(height: 10),
                                    Row(
                                      children: [
                                        Expanded(
                                          child: ElevatedButton(
                                            style: ElevatedButton.styleFrom(
                                              backgroundColor: AppColors.brandNavy,
                                              foregroundColor: Colors.white,
                                              minimumSize: const Size(0, 42),
                                            ),
                                            onPressed: () => _moveStage(deal, nextStage),
                                            child: Text('Move to $nextStage'),
                                          ),
                                        ),
                                        const SizedBox(width: 8),
                                        OutlinedButton(
                                          style: OutlinedButton.styleFrom(
                                            minimumSize: const Size(44, 42),
                                            padding: const EdgeInsets.symmetric(horizontal: 10),
                                          ),
                                          onPressed: () => _runAiRescue(deal),
                                          child: const Icon(Icons.auto_awesome_outlined, size: 18),
                                        ),
                                      ],
                                    ),
                                  ],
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
