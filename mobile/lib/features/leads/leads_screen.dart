import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/crm_models.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/empty_error_view.dart';
import '../../shared/widgets/status_badge.dart';
import 'bant_qualification_screen.dart';

class LeadsScreen extends StatefulWidget {
  final CrmApiService crmApi;

  const LeadsScreen({super.key, required this.crmApi});

  @override
  State<LeadsScreen> createState() => _LeadsScreenState();
}

class _LeadsScreenState extends State<LeadsScreen> {
  bool _loading = true;
  String? _error;
  List<LeadModel> _leads = [];
  String _search = '';
  String _statusFilter = 'All';

  static const _statuses = ['All', 'New', 'Contacted', 'Qualified', 'Forwarded', 'Converted'];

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
      final list = await widget.crmApi.getLeads();
      if (mounted) {
        setState(() {
          _leads = list;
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
          _error = 'Failed to load leads.';
          _loading = false;
        });
      }
    }
  }

  Future<void> _openCreateOrEditLead({LeadModel? existing}) async {
    final formKey = GlobalKey<FormState>();
    final nameCtrl = TextEditingController(text: existing?.name ?? '');
    final companyCtrl = TextEditingController(text: existing?.company ?? '');
    final emailCtrl = TextEditingController(text: existing?.email ?? '');
    final phoneCtrl = TextEditingController(text: existing?.phone ?? '');
    final notesCtrl = TextEditingController(text: existing?.notes ?? '');
    var status = existing?.status ?? 'New';
    var saving = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModal) => Padding(
          padding: EdgeInsets.fromLTRB(16, 4, 16, MediaQuery.of(ctx).viewInsets.bottom + 20),
          child: SingleChildScrollView(
            child: Form(
              key: formKey,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    existing == null ? 'New Lead' : 'Edit Lead',
                    style: Theme.of(ctx).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: nameCtrl,
                    decoration: const InputDecoration(labelText: 'Lead / Contact Name *'),
                    validator: (v) => (v == null || v.trim().length < 2) ? 'Minimum 2 characters' : null,
                  ),
                  const SizedBox(height: 10),
                  TextFormField(
                    controller: companyCtrl,
                    decoration: const InputDecoration(labelText: 'Company *'),
                    validator: (v) => (v == null || v.trim().length < 2) ? 'Company required' : null,
                  ),
                  const SizedBox(height: 10),
                  TextFormField(
                    controller: emailCtrl,
                    keyboardType: TextInputType.emailAddress,
                    decoration: const InputDecoration(labelText: 'Email *'),
                    validator: (v) => (v == null || !v.contains('@')) ? 'Valid email required' : null,
                  ),
                  const SizedBox(height: 10),
                  TextFormField(
                    controller: phoneCtrl,
                    keyboardType: TextInputType.phone,
                    decoration: const InputDecoration(labelText: 'Phone'),
                  ),
                  if (existing != null) ...[
                    const SizedBox(height: 10),
                    DropdownButtonFormField<String>(
                      initialValue: _statuses.contains(status) ? status : 'New',
                      decoration: const InputDecoration(labelText: 'Status'),
                      items: _statuses
                          .where((s) => s != 'All')
                          .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                          .toList(),
                      onChanged: (v) => setModal(() => status = v ?? status),
                    ),
                  ],
                  const SizedBox(height: 10),
                  TextFormField(
                    controller: notesCtrl,
                    maxLines: 2,
                    decoration: const InputDecoration(labelText: 'Notes / Requirements'),
                  ),
                  const SizedBox(height: 14),
                  ElevatedButton(
                    onPressed: saving
                        ? null
                        : () async {
                            if (!formKey.currentState!.validate()) return;
                            setModal(() => saving = true);
                            try {
                              if (existing == null) {
                                await widget.crmApi.createLead(
                                  name: nameCtrl.text,
                                  email: emailCtrl.text,
                                  phone: phoneCtrl.text,
                                  company: companyCtrl.text,
                                  notes: notesCtrl.text,
                                );
                              } else {
                                await widget.crmApi.updateLead(existing.id, {
                                  'name': nameCtrl.text.trim(),
                                  'company': companyCtrl.text.trim(),
                                  'email': emailCtrl.text.trim(),
                                  if (phoneCtrl.text.trim().isNotEmpty) 'phone': phoneCtrl.text.trim(),
                                  'status': status,
                                  if (notesCtrl.text.trim().isNotEmpty) 'notes': notesCtrl.text.trim(),
                                });
                              }
                              if (ctx.mounted) Navigator.pop(ctx);
                              if (mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(content: Text(existing == null ? 'Lead created.' : 'Lead updated.')),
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
                    child: Text(saving ? 'Saving...' : (existing == null ? 'Create Lead' : 'Save Lead')),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  void _openLeadActions(LeadModel lead) {
    final c = context.hrx;
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(lead.company.isNotEmpty ? lead.company : lead.name, style: Theme.of(ctx).textTheme.titleLarge),
                      Text('${lead.name} • ${lead.email}', style: TextStyle(color: c.textSecondary, fontSize: 13)),
                    ],
                  ),
                ),
                StatusBadge(label: 'Score ${lead.score}/100'),
              ],
            ),
            if (lead.notes != null && lead.notes!.isNotEmpty) ...[
              const SizedBox(height: 10),
              Text(lead.notes!, style: TextStyle(color: c.textSecondary, fontSize: 13)),
            ],
            const SizedBox(height: 14),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(backgroundColor: AppColors.brandTeal),
                  onPressed: () {
                    Navigator.pop(ctx);
                    Navigator.of(context)
                        .push(
                          MaterialPageRoute(
                            builder: (_) => BantQualificationScreen(crmApi: widget.crmApi, lead: lead),
                          ),
                        )
                        .then((_) => _load());
                  },
                  icon: const Icon(Icons.fact_check_outlined, size: 18),
                  label: const Text('BANT Qualify'),
                ),
                OutlinedButton.icon(
                  onPressed: () async {
                    Navigator.pop(ctx);
                    try {
                      await widget.crmApi.scoreLead(lead.id);
                      if (mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('AI lead score recalculated.')),
                        );
                        _load();
                      }
                    } on ApiException catch (e) {
                      if (mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
                      }
                    }
                  },
                  icon: const Icon(Icons.auto_awesome_outlined, size: 18),
                  label: const Text('AI Score'),
                ),
                OutlinedButton.icon(
                  onPressed: () async {
                    Navigator.pop(ctx);
                    try {
                      await widget.crmApi.convertLead(lead.id);
                      if (mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Lead converted to deal & customer.')),
                        );
                        _load();
                      }
                    } on ApiException catch (e) {
                      if (mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
                      }
                    }
                  },
                  icon: const Icon(Icons.swap_horiz, size: 18),
                  label: const Text('Convert'),
                ),
                OutlinedButton.icon(
                  onPressed: () {
                    Navigator.pop(ctx);
                    _openCreateOrEditLead(existing: lead);
                  },
                  icon: const Icon(Icons.edit_outlined, size: 18),
                  label: const Text('Edit'),
                ),
                OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppColors.danger,
                    side: const BorderSide(color: AppColors.danger),
                  ),
                  onPressed: () async {
                    Navigator.pop(ctx);
                    try {
                      await widget.crmApi.deleteLead(lead.id);
                      if (mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Lead deleted.')));
                        _load();
                      }
                    } on ApiException catch (e) {
                      if (mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
                      }
                    }
                  },
                  icon: const Icon(Icons.delete_outline, size: 18),
                  label: const Text('Delete'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final filtered = _leads.where((l) {
      if (_statusFilter != 'All' && l.status.toLowerCase() != _statusFilter.toLowerCase()) {
        return false;
      }
      if (_search.isNotEmpty) {
        final q = _search.toLowerCase();
        return l.name.toLowerCase().contains(q) ||
            l.company.toLowerCase().contains(q) ||
            l.email.toLowerCase().contains(q);
      }
      return true;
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
                          '${_leads.length} leads • AI-scored & audited',
                          style: TextStyle(
                            color: c.textSecondary,
                            fontSize: 12,
                          ),
                        ),
                        Text('Inbound Leads', style: Theme.of(context).textTheme.headlineSmall),
                      ],
                    ),
                  ),
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.brandNavy,
                      foregroundColor: Colors.white,
                      minimumSize: const Size(0, 42),
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                    onPressed: () => _openCreateOrEditLead(),
                    icon: const Icon(Icons.person_add_outlined, size: 17),
                    label: const Text('Add Lead'),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              TextField(
                onChanged: (v) => setState(() => _search = v.trim()),
                decoration: const InputDecoration(
                  hintText: 'Search leads by name, company, email...',
                  prefixIcon: Icon(Icons.search, size: 20),
                ),
              ),
              const SizedBox(height: 10),
              SizedBox(
                height: 36,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: _statuses.map((st) {
                    final active = _statusFilter == st;
                    return Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: Text(st),
                        selected: active,
                        onSelected: (_) => setState(() => _statusFilter = st),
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
                      title: 'Leads Unavailable',
                      message: _error!,
                      onRetry: _load,
                    )
                  : filtered.isEmpty
                      ? EmptyErrorView(
                          icon: Icons.person_search_outlined,
                          title: 'No Leads Found',
                          message: 'Create a new lead or adjust your filters.',
                          onRetry: _load,
                        )
                      : RefreshIndicator(
                          onRefresh: _load,
                          child: ListView.separated(
                            padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                            itemCount: filtered.length,
                            separatorBuilder: (_, _) => const SizedBox(height: 8),
                            itemBuilder: (ctx, i) {
                              final l = filtered[i];
                              return Container(
                                decoration: context.hrx3dCard(
                                  radius: 16,
                                  tint: l.score >= 80 ? AppColors.brandTeal : c.accent,
                                ),
                                child: Material(
                                  color: Colors.transparent,
                                  borderRadius: BorderRadius.circular(16),
                                  child: InkWell(
                                    borderRadius: BorderRadius.circular(16),
                                    onTap: () => _openLeadActions(l),
                                    child: Padding(
                                      padding: const EdgeInsets.all(14),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            Expanded(
                                              child: Text(
                                                l.company.isNotEmpty ? l.company : l.name,
                                                style: TextStyle(
                                                  color: c.textPrimary,
                                                  fontSize: 15,
                                                  fontWeight: FontWeight.w700,
                                                ),
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                              ),
                                            ),
                                            StatusBadge(label: l.score >= 80 ? 'Hot ${l.score}' : 'Score ${l.score}'),
                                          ],
                                        ),
                                        const SizedBox(height: 4),
                                        Text(
                                          '${l.contactPerson.isNotEmpty ? l.contactPerson : l.name} • ${l.email}',
                                          style: TextStyle(color: c.textSecondary, fontSize: 12),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                        const SizedBox(height: 10),
                                        Container(
                                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                                          decoration: BoxDecoration(
                                            color: c.elevated,
                                            borderRadius: BorderRadius.circular(10),
                                          ),
                                          child: Row(
                                            children: [
                                              Expanded(
                                                child: Column(
                                                  crossAxisAlignment: CrossAxisAlignment.start,
                                                  children: [
                                                    Text('Status', style: TextStyle(color: c.textSecondary, fontSize: 11)),
                                                    Text(l.status, style: TextStyle(color: c.textPrimary, fontSize: 13, fontWeight: FontWeight.w700)),
                                                  ],
                                                ),
                                              ),
                                              Expanded(
                                                child: Column(
                                                  crossAxisAlignment: CrossAxisAlignment.start,
                                                  children: [
                                                    Text('Channel', style: TextStyle(color: c.textSecondary, fontSize: 11)),
                                                    Text(l.source, style: TextStyle(color: c.accent, fontSize: 13, fontWeight: FontWeight.w700), maxLines: 1, overflow: TextOverflow.ellipsis),
                                                  ],
                                                ),
                                              ),
                                            ],
                                          ),
                                        ),
                                        const SizedBox(height: 10),
                                        Row(
                                          children: [
                                            Expanded(
                                              child: ElevatedButton.icon(
                                                style: ElevatedButton.styleFrom(
                                                  backgroundColor: AppColors.brandNavy,
                                                  foregroundColor: Colors.white,
                                                  minimumSize: const Size(0, 40),
                                                ),
                                                onPressed: () => Navigator.of(context)
                                                    .push(
                                                      MaterialPageRoute(
                                                        builder: (_) => BantQualificationScreen(crmApi: widget.crmApi, lead: l),
                                                      ),
                                                    )
                                                    .then((_) => _load()),
                                                icon: const Icon(Icons.send_outlined, size: 16),
                                                label: const Text('BANT & Forward'),
                                              ),
                                            ),
                                            const SizedBox(width: 8),
                                            OutlinedButton(
                                              style: OutlinedButton.styleFrom(
                                                minimumSize: const Size(42, 40),
                                                padding: const EdgeInsets.symmetric(horizontal: 10),
                                              ),
                                              onPressed: () => _openLeadActions(l),
                                              child: const Icon(Icons.more_horiz, size: 18),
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
