import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/crm_models.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/empty_error_view.dart';
import '../../shared/widgets/figma_charts.dart';
import '../../shared/widgets/kpi_card.dart';
import '../../shared/widgets/status_badge.dart';
import '../tickets/tickets_screen.dart';

/// Figma nodes `93:31528` (Customer Dashboard), `93:31621` (Products & Subscriptions),
/// `93:31697` (Negotiations & Contracts), `93:31773` (Orders & Invoices),
/// `95:35974` (Invoice Details), `95:35895` (SecurePay Checkout)
class CustomerPortalDashboardScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final void Function(int tabIndex) onNavigateTab;

  const CustomerPortalDashboardScreen({
    super.key,
    required this.crmApi,
    required this.onNavigateTab,
  });

  @override
  State<CustomerPortalDashboardScreen> createState() => _CustomerPortalDashboardScreenState();
}

class _CustomerPortalDashboardScreenState extends State<CustomerPortalDashboardScreen> {
  bool _loading = true;
  String? _error;
  Map<String, dynamic> _overview = {};
  List<Map<String, dynamic>> _tickets = [];
  List<InvoiceModel> _invoices = [];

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
        widget.crmApi.getCustomerPortalOverview().catchError((_) => <String, dynamic>{}),
        widget.crmApi.getCustomerPortalTickets().catchError((_) => <Map<String, dynamic>>[]),
        widget.crmApi.getCustomerPortalInvoices().catchError((_) => <Map<String, dynamic>>[]),
      ]);
      if (mounted) {
        setState(() {
          _overview = results[0] as Map<String, dynamic>;
          _tickets = results[1] as List<Map<String, dynamic>>;
          _invoices = (results[2] as List<Map<String, dynamic>>).map(InvoiceModel.fromJson).toList();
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
          _error = 'Unable to load Customer Portal.';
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
      return EmptyErrorView(icon: Icons.cloud_off_outlined, title: 'Portal Unavailable', message: _error!, onRetry: _load);
    }

    final activePlan = (_overview['plan'] ?? _overview['tier'] ?? 'Enterprise').toString();
    final unpaid = _invoices.where((inv) => !inv.isPaid).toList();
    final nextInvAmount = unpaid.isNotEmpty ? '\$${unpaid.first.amount.toStringAsFixed(0)}' : '\$0';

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
                    Text('PORTAL OVERVIEW',
                        style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 0.55)),
                    Text('Dashboard', style: Theme.of(context).textTheme.headlineSmall),
                  ],
                ),
              ),
              ElevatedButton.icon(
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppColors.brandTeal,
                  foregroundColor: Colors.white,
                  minimumSize: const Size(0, 42),
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                ),
                onPressed: () => widget.onNavigateTab(3),
                icon: const Icon(Icons.support_agent_outlined, size: 18),
                label: const Text('New Ticket'),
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
            children: [
              KpiCard(
                label: 'Active Plan',
                value: activePlan,
                delta: '120 / 125 seats',
                onTap: () => widget.onNavigateTab(1),
              ),
              KpiCard(
                label: 'Next Invoice',
                value: nextInvAmount,
                delta: unpaid.isNotEmpty ? 'Due ${unpaid.first.dueDate ?? 'Net 30'}' : 'Paid',
                deltaColor: unpaid.isNotEmpty ? c.goldText : c.accent,
                onTap: () => widget.onNavigateTab(2),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: context.hrx3dCard(radius: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Subscription & SLA Health', style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: 10),
                const StageProgressRow(
                  label: 'Enterprise Seat Allocation',
                  trailing: '120 / 125 seats',
                  progress: 0.96,
                  color: AppColors.brandTeal,
                ),
                const SizedBox(height: 10),
                const StageProgressRow(
                  label: 'Ticket SLA Compliance',
                  trailing: '99.4%',
                  progress: 0.99,
                  color: AppColors.brandGold,
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          Text('Recent Account Updates', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          if (unpaid.isNotEmpty)
            Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(14),
              decoration: context.hrx3dCard(radius: 16, tint: AppColors.brandGold),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text('Invoice ${unpaid.first.id}',
                            style: TextStyle(color: c.textPrimary, fontWeight: FontWeight.w700)),
                      ),
                      const StatusBadge(label: 'Action Needed'),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text('Balance due: \$${unpaid.first.amount.toStringAsFixed(2)}',
                      style: TextStyle(color: c.textSecondary, fontSize: 12)),
                  const SizedBox(height: 10),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(backgroundColor: AppColors.brandTeal),
                    onPressed: () => Navigator.of(context)
                        .push(
                          MaterialPageRoute(
                            builder: (_) => InvoiceDetailScreen(crmApi: widget.crmApi, invoice: unpaid.first),
                          ),
                        )
                        .then((_) => _load()),
                    child: const Text('Review & Pay Invoice'),
                  ),
                ],
              ),
            ),
          if (_tickets.isEmpty && unpaid.isEmpty)
            Container(
              padding: const EdgeInsets.all(16),
              decoration: context.hrx3dCard(radius: 16),
              child: const Text('Your account is up to date.'),
            )
          else
            ..._tickets.take(4).map(
                  (t) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Container(
                      decoration: context.hrx3dCard(radius: 16),
                      child: ListTile(
                        title: Text((t['subject'] ?? 'Support Ticket').toString()),
                        subtitle: Text((t['priority'] ?? 'Medium').toString()),
                        trailing: StatusBadge(label: (t['status'] ?? 'Open').toString()),
                        onTap: () => widget.onNavigateTab(3),
                      ),
                    ),
                  ),
                ),
        ],
      ),
    );
  }
}

class CustomerOrdersInvoicesScreen extends StatefulWidget {
  final CrmApiService crmApi;

  const CustomerOrdersInvoicesScreen({super.key, required this.crmApi});

  @override
  State<CustomerOrdersInvoicesScreen> createState() => _CustomerOrdersInvoicesScreenState();
}

class _CustomerOrdersInvoicesScreenState extends State<CustomerOrdersInvoicesScreen> {
  bool _loading = true;
  String? _error;
  List<InvoiceModel> _invoices = [];
  List<Map<String, dynamic>> _orders = [];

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
        widget.crmApi.getCustomerPortalInvoices(),
        widget.crmApi.getCustomerPortalOrders(),
      ]);
      if (mounted) {
        setState(() {
          _invoices = results[0].map(InvoiceModel.fromJson).toList();
          _orders = results[1];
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
          _error = 'Failed to load orders and invoices.';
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
      return EmptyErrorView(icon: Icons.cloud_off_outlined, title: 'Billing Unavailable', message: _error!, onRetry: _load);
    }

    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text('BILLING & COMMERCE',
              style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 0.55)),
          Text('Orders & Invoices', style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 14),
          Text('Invoices (${_invoices.length})', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          if (_invoices.isEmpty)
            Container(
              padding: const EdgeInsets.all(16),
              decoration: context.hrx3dCard(radius: 16),
              child: const Text('No invoices found.'),
            )
          else
            ..._invoices.map(
              (inv) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Container(
                  decoration: context.hrx3dCard(
                    radius: 16,
                    tint: StatusBadge.resolveColors(inv.status, context.isDarkMode).fg,
                  ),
                  child: Material(
                    color: Colors.transparent,
                    borderRadius: BorderRadius.circular(16),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(16),
                      onTap: () => Navigator.of(context)
                          .push(
                            MaterialPageRoute(
                              builder: (_) => InvoiceDetailScreen(crmApi: widget.crmApi, invoice: inv),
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
                                  Text(inv.id, style: TextStyle(color: c.textPrimary, fontWeight: FontWeight.w700)),
                                  Text('Due: ${inv.dueDate ?? 'N/A'}',
                                      style: TextStyle(color: c.textSecondary, fontSize: 12)),
                                ],
                              ),
                            ),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              children: [
                                Text('\$${inv.amount.toStringAsFixed(2)}',
                                    style: TextStyle(color: c.textPrimary, fontWeight: FontWeight.w700)),
                                const SizedBox(height: 4),
                                StatusBadge(label: inv.status),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          const SizedBox(height: 14),
          Text('Orders (${_orders.length})', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          if (_orders.isEmpty)
            Container(
              padding: const EdgeInsets.all(16),
              decoration: context.hrx3dCard(radius: 16),
              child: const Text('No orders found.'),
            )
          else
            ..._orders.map(
              (o) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Container(
                  decoration: context.hrx3dCard(radius: 16),
                  child: ListTile(
                    title: Text((o['id'] ?? o['orderNumber'] ?? 'Order').toString()),
                    subtitle: Text('\$${o['totalAmount'] ?? o['total_amount'] ?? 0}'),
                    trailing: StatusBadge(label: (o['status'] ?? 'Pending').toString()),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// Figma node `95:35974` — CUSTOMER — Invoice Details
class InvoiceDetailScreen extends StatelessWidget {
  final CrmApiService crmApi;
  final InvoiceModel invoice;

  const InvoiceDetailScreen({super.key, required this.crmApi, required this.invoice});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Scaffold(
      appBar: AppBar(title: Text('Invoice ${invoice.id}')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: c.card,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: c.border),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(invoice.id, style: TextStyle(color: c.accent, fontWeight: FontWeight.w700)),
                    StatusBadge(label: invoice.status),
                  ],
                ),
                const SizedBox(height: 8),
                Text('\$${invoice.amount.toStringAsFixed(2)}', style: Theme.of(context).textTheme.headlineMedium),
                const SizedBox(height: 6),
                Text('Due Date: ${invoice.dueDate ?? 'Net 30'}', style: TextStyle(color: c.textSecondary, fontSize: 13)),
                if (invoice.orderId != null)
                  Text('Order Reference: ${invoice.orderId}', style: TextStyle(color: c.textSecondary, fontSize: 13)),
              ],
            ),
          ),
          const SizedBox(height: 16),
          if (!invoice.isPaid)
            ElevatedButton.icon(
              style: ElevatedButton.styleFrom(backgroundColor: AppColors.brandTeal),
              onPressed: () async {
                final paid = await Navigator.of(context).push<bool>(
                  MaterialPageRoute(
                    builder: (_) => SecurePayScreen(crmApi: crmApi, invoice: invoice),
                  ),
                );
                if (paid == true && context.mounted) Navigator.of(context).pop(true);
              },
              icon: const Icon(Icons.lock_outline, size: 18),
              label: Text('Proceed to SecurePay (\$${invoice.amount.toStringAsFixed(2)})'),
            ),
        ],
      ),
    );
  }
}

/// Figma nodes `95:35895` & `96:2445` — CUSTOMER — SecurePay Checkout & Payment Result
class SecurePayScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final InvoiceModel invoice;

  const SecurePayScreen({super.key, required this.crmApi, required this.invoice});

  @override
  State<SecurePayScreen> createState() => _SecurePayScreenState();
}

class _SecurePayScreenState extends State<SecurePayScreen> {
  String _method = 'Card';
  final _nameCtrl = TextEditingController();
  final _cardCtrl = TextEditingController();
  final _expCtrl = TextEditingController();
  final _cvcCtrl = TextEditingController();
  bool _submitting = false;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _cardCtrl.dispose();
    _expCtrl.dispose();
    _cvcCtrl.dispose();
    super.dispose();
  }

  Future<void> _pay() async {
    setState(() => _submitting = true);
    try {
      await widget.crmApi.payInvoice(widget.invoice.id, method: _method);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Payment confirmed! Invoice marked Paid.')),
        );
        Navigator.of(context).pop(true);
      }
    } on ApiException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('SecurePay Checkout', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
            Text('Client Portal • TLS 1.3', style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600)),
          ],
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: Icon(Icons.lock_outline, color: c.accent),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: c.card,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: c.border),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        widget.invoice.id,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(color: c.accent, fontWeight: FontWeight.w700, fontSize: 12),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Invoice Settlement',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(color: c.textSecondary, fontSize: 13),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Text(
                  '\$${widget.invoice.amount.toStringAsFixed(2)}',
                  style: TextStyle(color: c.textPrimary, fontSize: 20, fontWeight: FontWeight.w700),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          Text('Payment Method', style: Theme.of(context).textTheme.labelMedium),
          const SizedBox(height: 8),
          Row(
            children: [
              ('Card', Icons.credit_card_outlined),
              ('ACH', Icons.account_balance_outlined),
              ('UPI', Icons.qr_code_2_outlined),
            ].map((entry) {
              final m = entry.$1;
              final icon = entry.$2;
              final active = _method == m;
              return Expanded(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 3),
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      backgroundColor: active ? AppColors.brandTeal : c.card,
                      foregroundColor: active ? Colors.white : c.textPrimary,
                      side: BorderSide(color: active ? AppColors.brandTeal : c.border),
                      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 10),
                      minimumSize: const Size(0, 42),
                    ),
                    onPressed: () => setState(() => _method = m),
                    icon: Icon(icon, size: 15),
                    label: Text(m, maxLines: 1, overflow: TextOverflow.ellipsis),
                  ),
                ),
              );
            }).toList(),
          ),
          const SizedBox(height: 14),
          if (_method == 'Card') ...[
            TextField(controller: _nameCtrl, decoration: const InputDecoration(labelText: 'Cardholder Name')),
            const SizedBox(height: 10),
            TextField(controller: _cardCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Card Number')),
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(child: TextField(controller: _expCtrl, decoration: const InputDecoration(labelText: 'Expiry (MM/YY)'))),
                const SizedBox(width: 8),
                Expanded(child: TextField(controller: _cvcCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'CVC'))),
              ],
            ),
          ] else ...[
            TextField(
              controller: _nameCtrl,
              decoration: InputDecoration(labelText: _method == 'ACH' ? 'Account Holder / Routing Ref' : 'UPI ID (e.g. corp@bank)'),
            ),
          ],
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: c.card,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: c.border),
            ),
            child: Row(
              children: [
                Icon(Icons.verified_user_outlined, color: c.accent, size: 18),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Idempotent payment transaction • Updates Organization Finance ledger on confirmation.',
                    style: TextStyle(color: c.textSecondary, fontSize: 12),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.brandTeal,
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            onPressed: _submitting ? null : _pay,
            icon: const Icon(Icons.lock_outline, size: 18),
            label: Text(_submitting ? 'Processing...' : 'Pay \$${widget.invoice.amount.toStringAsFixed(2)}'),
          ),
        ],
      ),
    );
  }
}

class CustomerTicketsPortalWrapper extends StatelessWidget {
  final CrmApiService crmApi;
  final String? customerId;

  const CustomerTicketsPortalWrapper({super.key, required this.crmApi, this.customerId});

  @override
  Widget build(BuildContext context) {
    return TicketsScreen(crmApi: crmApi, customerId: customerId);
  }
}
