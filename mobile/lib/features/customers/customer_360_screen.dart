import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/crm_models.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/figma_page_chrome.dart';
import '../../shared/widgets/status_badge.dart';
import 'customer_360_actions_screen.dart';
import 'customer_360_sections_screen.dart';

/// Figma node `81:523` — Customer 360 Workspace (Mobile)
class Customer360Screen extends StatefulWidget {
  final CrmApiService crmApi;
  final CustomerModel customer;

  const Customer360Screen({
    super.key,
    required this.crmApi,
    required this.customer,
  });

  @override
  State<Customer360Screen> createState() => _Customer360ScreenState();
}

class _Customer360ScreenState extends State<Customer360Screen> {
  int _tabIndex = 0; // 0: Overview, 1: Quotes, 2: Tickets, 3: Chatter
  bool _loading = true;
  List<Map<String, dynamic>> _contacts = [];
  List<Map<String, dynamic>> _quotes = [];
  List<Map<String, dynamic>> _tickets = [];
  List<Map<String, dynamic>> _activities = [];
  List<Map<String, dynamic>> _chatter = [];
  final _chatterCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _chatterCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final id = widget.customer.id;
    try {
      final results = await Future.wait([
        widget.crmApi.getCustomerContacts(id).catchError((_) => <Map<String, dynamic>>[]),
        widget.crmApi.getCustomerQuotes(id).catchError((_) => <Map<String, dynamic>>[]),
        widget.crmApi.getCustomerTickets(id).catchError((_) => <Map<String, dynamic>>[]),
        widget.crmApi.getCustomerActivities(id).catchError((_) => <Map<String, dynamic>>[]),
        widget.crmApi.getChatterMessages('customer', id).catchError((_) => <Map<String, dynamic>>[]),
      ]);
      if (mounted) {
        setState(() {
          _contacts = results[0];
          _quotes = results[1];
          _tickets = results[2];
          _activities = results[3];
          _chatter = results[4];
          _loading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _sendChatter() async {
    final msg = _chatterCtrl.text.trim();
    if (msg.isEmpty) return;
    _chatterCtrl.clear();
    try {
      await widget.crmApi.postChatterMessage('customer', widget.customer.id, msg);
      _load();
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final primaryContact = _contacts.isNotEmpty ? _contacts.first : null;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Customer 360'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _load,
            tooltip: 'Refresh',
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            // Account Summary Header Card (Figma 81:523)
            Container(
              padding: const EdgeInsets.all(14),
              decoration: context.hrx3dCard(radius: 16, tint: AppColors.brandTeal),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          widget.customer.name,
                          style: TextStyle(color: c.textPrimary, fontSize: 18, fontWeight: FontWeight.w700),
                        ),
                      ),
                      StatusBadge(label: 'Healthy ${widget.customer.healthScore}%'),
                    ],
                  ),
                  const SizedBox(height: 3),
                  Text(
                    '${widget.customer.tier} Account • ${widget.customer.location ?? widget.customer.industry}',
                    style: TextStyle(color: c.textSecondary, fontSize: 12),
                  ),
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: c.elevated,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: _MetricCol(
                            label: 'ARR',
                            value: '\$${widget.customer.lifetimeValue.toStringAsFixed(0)}',
                          ),
                        ),
                        Expanded(
                          child: _MetricCol(label: 'Open Quotes', value: '${_quotes.length}'),
                        ),
                        Expanded(
                          child: _MetricCol(label: 'Tickets', value: '${_tickets.length} Open'),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),

            // Segmented Tabs (Figma 81:523)
            Container(
              padding: const EdgeInsets.all(4),
              decoration: BoxDecoration(
                color: c.elevated,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Row(
                children: [
                  _TabPill(label: 'Overview', active: _tabIndex == 0, onTap: () => setState(() => _tabIndex = 0)),
                  _TabPill(label: 'Quotes (${_quotes.length})', active: _tabIndex == 1, onTap: () => setState(() => _tabIndex = 1)),
                  _TabPill(label: 'Tickets (${_tickets.length})', active: _tabIndex == 2, onTap: () => setState(() => _tabIndex = 2)),
                  _TabPill(label: 'Chatter', active: _tabIndex == 3, onTap: () => setState(() => _tabIndex = 3)),
                ],
              ),
            ),
            const SizedBox(height: 12),

            if (_loading)
              const Padding(
                padding: EdgeInsets.all(32),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (_tabIndex == 0) ...[
              FigmaChevronNavCard(
                title: 'Account actions',
                subtitle: 'Edit org, add stakeholder, log touchpoint, create order & more.',
                tint: c.accent,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => Customer360AccountActionsScreen(customer: widget.customer),
                  ),
                ),
              ),
              FigmaChevronNavCard(
                title: 'Browse account sections',
                subtitle: 'Profile, commercial records, support, and more.',
                tint: c.accent,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => Customer360SectionsScreen(
                      crmApi: widget.crmApi,
                      customer: widget.customer,
                      contacts: _contacts,
                      quotes: _quotes,
                      tickets: _tickets,
                      activities: _activities,
                    ),
                  ),
                ),
              ),
              // Primary Decision Maker Card
              Container(
                padding: const EdgeInsets.all(14),
                decoration: context.hrx3dCard(radius: 16),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Primary Decision Maker',
                            style: TextStyle(color: c.textSecondary, fontSize: 11, fontWeight: FontWeight.w600),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            (primaryContact?['name'] ?? widget.customer.name).toString(),
                            style: TextStyle(color: c.textPrimary, fontSize: 15, fontWeight: FontWeight.w700),
                          ),
                          Text(
                            (primaryContact?['email'] ?? widget.customer.email).toString(),
                            style: TextStyle(color: c.textSecondary, fontSize: 12),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        color: AppColors.brandMintBg,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: IconButton(
                        icon: const Icon(Icons.chat_bubble_outline, color: AppColors.brandMintInk, size: 18),
                        onPressed: () => setState(() => _tabIndex = 3),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              // Unified Activity Loop
              Container(
                padding: const EdgeInsets.all(14),
                decoration: context.hrx3dCard(radius: 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Unified Activity Loop', style: Theme.of(context).textTheme.titleMedium),
                    const SizedBox(height: 10),
                    if (_activities.isEmpty)
                      Text(
                        'No recorded activities yet for this customer.',
                        style: TextStyle(color: c.textSecondary, fontSize: 13),
                      )
                    else
                      ..._activities.take(8).map(
                            (a) => Padding(
                              padding: const EdgeInsets.only(bottom: 10),
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Icon(Icons.verified_outlined, size: 18, color: c.accent),
                                  const SizedBox(width: 10),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          (a['title'] ?? a['type'] ?? 'Activity').toString(),
                                          style: TextStyle(color: c.textPrimary, fontSize: 13, fontWeight: FontWeight.w600),
                                        ),
                                        Text(
                                          (a['description'] ?? a['created_at'] ?? '').toString(),
                                          style: TextStyle(color: c.textSecondary, fontSize: 12),
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                  ],
                ),
              ),
            ] else if (_tabIndex == 1) ...[
              if (_quotes.isEmpty)
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: context.hrx3dCard(radius: 16),
                  child: const Text('No quotations for this account.'),
                )
              else
                ..._quotes.map(
                  (q) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Container(
                      decoration: context.hrx3dCard(radius: 16),
                      child: ListTile(
                        title: Text((q['title'] ?? 'Quotation').toString()),
                        subtitle: Text('\$${q['total_amount'] ?? q['total'] ?? 0}'),
                        trailing: StatusBadge(label: (q['status'] ?? 'Draft').toString()),
                      ),
                    ),
                  ),
                ),
            ] else if (_tabIndex == 2) ...[
              if (_tickets.isEmpty)
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: context.hrx3dCard(radius: 16),
                  child: const Text('No support tickets for this account.'),
                )
              else
                ..._tickets.map(
                  (t) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Container(
                      decoration: context.hrx3dCard(radius: 16),
                      child: ListTile(
                        title: Text((t['subject'] ?? 'Ticket').toString()),
                        subtitle: Text((t['priority'] ?? 'Medium').toString()),
                        trailing: StatusBadge(label: (t['status'] ?? 'Open').toString()),
                      ),
                    ),
                  ),
                ),
            ] else ...[
              Container(
                padding: const EdgeInsets.all(12),
                decoration: context.hrx3dCard(radius: 16),
                child: Column(
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _chatterCtrl,
                            decoration: const InputDecoration(hintText: 'Post internal note or message...'),
                          ),
                        ),
                        const SizedBox(width: 8),
                        ElevatedButton(onPressed: _sendChatter, child: const Text('Post')),
                      ],
                    ),
                    const SizedBox(height: 12),
                    if (_chatter.isEmpty)
                      Text('No chatter messages yet.', style: TextStyle(color: c.textSecondary, fontSize: 13))
                    else
                      ..._chatter.map(
                        (m) => ListTile(
                          dense: true,
                          contentPadding: EdgeInsets.zero,
                          title: Text((m['author_name'] ?? m['sender'] ?? 'Staff').toString(),
                              style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                          subtitle: Text((m['message'] ?? m['body'] ?? '').toString()),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _MetricCol extends StatelessWidget {
  final String label;
  final String value;

  const _MetricCol({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: TextStyle(color: c.textSecondary, fontSize: 11)),
        const SizedBox(height: 2),
        Text(value, style: TextStyle(color: c.textPrimary, fontSize: 14, fontWeight: FontWeight.w700)),
      ],
    );
  }
}

class _TabPill extends StatelessWidget {
  final String label;
  final bool active;
  final VoidCallback onTap;

  const _TabPill({required this.label, required this.active, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(
            color: active ? c.surface : Colors.transparent,
            borderRadius: BorderRadius.circular(8),
          ),
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: TextStyle(
              color: active ? c.textPrimary : c.textSecondary,
              fontSize: 11,
              fontWeight: FontWeight.w600,
            ),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ),
    );
  }
}
