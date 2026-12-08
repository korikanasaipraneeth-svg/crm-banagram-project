import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/crm_models.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/empty_error_view.dart';
import '../../shared/widgets/status_badge.dart';

/// Figma nodes `81:2` & `95:36028` — Support Tickets & Escalations
class TicketsScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final String? customerId;

  const TicketsScreen({super.key, required this.crmApi, this.customerId});

  @override
  State<TicketsScreen> createState() => _TicketsScreenState();
}

class _TicketsScreenState extends State<TicketsScreen> {
  bool _loading = true;
  String? _error;
  List<TicketModel> _tickets = [];
  String _statusFilter = 'All';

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
      final list = await widget.crmApi.getTickets();
      if (mounted) {
        setState(() {
          _tickets = list;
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
          _error = 'Failed to load tickets.';
          _loading = false;
        });
      }
    }
  }

  Future<void> _openCreateTicket() async {
    final formKey = GlobalKey<FormState>();
    final subjCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    var priority = 'Medium';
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
                Text('Create Support Ticket', style: Theme.of(ctx).textTheme.titleLarge),
                const SizedBox(height: 12),
                TextFormField(
                  controller: subjCtrl,
                  decoration: const InputDecoration(labelText: 'Subject *'),
                  validator: (v) => (v == null || v.trim().isEmpty) ? 'Subject required' : null,
                ),
                const SizedBox(height: 10),
                TextFormField(
                  controller: descCtrl,
                  maxLines: 3,
                  decoration: const InputDecoration(labelText: 'Description *'),
                  validator: (v) => (v == null || v.trim().isEmpty) ? 'Description required' : null,
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  initialValue: priority,
                  decoration: const InputDecoration(labelText: 'Priority'),
                  items: const ['Low', 'Medium', 'High', 'Urgent']
                      .map((p) => DropdownMenuItem(value: p, child: Text(p)))
                      .toList(),
                  onChanged: (v) => setModal(() => priority = v ?? priority),
                ),
                const SizedBox(height: 14),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: AppColors.brandTeal),
                  onPressed: saving
                      ? null
                      : () async {
                          if (!formKey.currentState!.validate()) return;
                          setModal(() => saving = true);
                          try {
                            await widget.crmApi.createTicket(
                              subject: subjCtrl.text,
                              description: descCtrl.text,
                              priority: priority,
                              customerId: widget.customerId,
                            );
                            if (ctx.mounted) Navigator.pop(ctx);
                            if (mounted) _load();
                          } on ApiException catch (e) {
                            setModal(() => saving = false);
                            if (ctx.mounted) {
                              ScaffoldMessenger.of(ctx).showSnackBar(SnackBar(content: Text(e.message)));
                            }
                          }
                        },
                  child: Text(saving ? 'Submitting...' : 'Submit Ticket'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _updateTicketStatus(TicketModel t, String status) async {
    try {
      await widget.crmApi.updateTicket(t.id, {'status': status});
      if (mounted) _load();
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final visible = _tickets.where((t) {
      if (_statusFilter == 'All') return true;
      return t.status.toLowerCase() == _statusFilter.toLowerCase();
    }).toList();
    final criticalCount = _tickets.where((t) {
      final p = t.priority.toLowerCase();
      return p == 'urgent' || p == 'high' || t.status.toLowerCase() == 'escalated';
    }).length;

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(
            children: [
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('GOVERNANCE & ESCALATIONS',
                            style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w700, letterSpacing: 0.55)),
                        Text('Tickets & Escalations', style: Theme.of(context).textTheme.headlineSmall),
                      ],
                    ),
                  ),
                  if (criticalCount > 0) ...[
                    StatusBadge(label: '$criticalCount Critical'),
                    const SizedBox(width: 8),
                  ],
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.brandTeal,
                      foregroundColor: Colors.white,
                      minimumSize: const Size(0, 40),
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                    onPressed: _openCreateTicket,
                    icon: const Icon(Icons.add, size: 17),
                    label: const Text('New Ticket'),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              SizedBox(
                height: 36,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: ['All', 'Open', 'In Progress', 'Escalated', 'Resolved'].map((st) {
                    final active = _statusFilter == st;
                    return Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: Text(st),
                        selected: active,
                        showCheckmark: false,
                        onSelected: (_) => setState(() => _statusFilter = st),
                        backgroundColor: c.card,
                        selectedColor: AppColors.brandTeal,
                        side: BorderSide(color: active ? AppColors.brandTeal : c.border),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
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
            ],
          ),
        ),
        Expanded(
          child: _loading
              ? const Center(child: CircularProgressIndicator())
              : _error != null
                  ? EmptyErrorView(icon: Icons.cloud_off_outlined, title: 'Tickets Unavailable', message: _error!, onRetry: _load)
                  : visible.isEmpty
                      ? EmptyErrorView(icon: Icons.support_agent_outlined, title: 'No Support Tickets', message: 'Raise a ticket to get support.', onRetry: _load)
                      : RefreshIndicator(
                          onRefresh: _load,
                          child: ListView.separated(
                            padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                            itemCount: visible.length,
                            separatorBuilder: (_, _) => const SizedBox(height: 8),
                            itemBuilder: (ctx, i) {
                              final t = visible[i];
                              final shortId = t.id.length > 6 ? t.id.substring(t.id.length - 6).toUpperCase() : t.id.toUpperCase();
                              return Container(
                                padding: const EdgeInsets.all(14),
                                decoration: context.hrx3dCard(
                                  radius: 16,
                                  tint: StatusBadge.resolveColors(t.priority, context.isDarkMode).fg,
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        Text(
                                          'TKT-$shortId',
                                          style: TextStyle(
                                            color: c.goldText,
                                            fontSize: 11,
                                            fontWeight: FontWeight.w700,
                                            fontFamily: 'monospace',
                                          ),
                                        ),
                                        StatusBadge(label: t.priority),
                                      ],
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      t.subject,
                                      style: TextStyle(color: c.textPrimary, fontSize: 14.5, fontWeight: FontWeight.w700),
                                    ),
                                    if (t.description.isNotEmpty) ...[
                                      const SizedBox(height: 4),
                                      Text(t.description,
                                          style: TextStyle(color: c.textSecondary, fontSize: 12.5),
                                          maxLines: 2,
                                          overflow: TextOverflow.ellipsis),
                                    ],
                                    const SizedBox(height: 10),
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        StatusBadge(label: t.status),
                                        PopupMenuButton<String>(
                                          onSelected: (v) => _updateTicketStatus(t, v),
                                          itemBuilder: (_) => const [
                                            PopupMenuItem(value: 'Open', child: Text('Mark Open')),
                                            PopupMenuItem(value: 'In Progress', child: Text('Mark In Progress')),
                                            PopupMenuItem(value: 'Resolved', child: Text('Mark Resolved')),
                                          ],
                                          child: Container(
                                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                            decoration: BoxDecoration(
                                              color: c.elevated,
                                              borderRadius: BorderRadius.circular(999),
                                              border: Border.all(color: c.border),
                                            ),
                                            child: Text('Update Status ▾',
                                                style: TextStyle(color: c.accent, fontSize: 11.5, fontWeight: FontWeight.w600)),
                                          ),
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
