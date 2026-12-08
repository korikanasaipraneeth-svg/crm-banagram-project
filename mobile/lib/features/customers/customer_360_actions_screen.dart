import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../data/models/crm_models.dart';
import '../../shared/widgets/figma_page_chrome.dart';

/// Figma node `169:2` — Customer 360 · Account actions hub
class Customer360AccountActionsScreen extends StatelessWidget {
  final CustomerModel customer;

  const Customer360AccountActionsScreen({super.key, required this.customer});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    const actions = [
      ('Edit Organization Details', 'Update account, tier, ARR, and owner'),
      ('Add Customer Stakeholder', 'Add a decision maker or technical contact'),
      ('Log Communication Touchpoint', 'Record a meeting, call, or follow-up'),
      ('Create Account Task / Activity', 'Add a follow-up to the activity list'),
      ('Raise Support Incident Ticket', 'Send an account issue to support'),
      ('Create Commercial Order', 'Review line items and discount'),
      ('Record Invoice Payment', 'Preview recording an offline payment'),
      ('Add Internal Note', 'Add internal context for the account'),
    ];

    return FigmaPageScaffold(
      eyebrow: 'CRM / CUSTOMER 360',
      title: 'Account actions',
      subtitle: '${customer.name} · Choose a workflow to preview.',
      children: actions
          .map(
            (a) => FigmaChevronNavCard(
              title: a.$1,
              subtitle: a.$2,
              tint: a.$1 == 'Edit Organization Details' || a.$1 == 'Create Commercial Order'
                  ? c.accent
                  : null,
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => Customer360ActionFormScreen(
                    customer: customer,
                    actionTitle: a.$1,
                  ),
                ),
              ),
            ),
          )
          .toList(),
    );
  }
}

/// Figma nodes `169:6..169:34` & `169:38..169:66` — Interactive action forms + preview results.
class Customer360ActionFormScreen extends StatefulWidget {
  final CustomerModel customer;
  final String actionTitle;

  const Customer360ActionFormScreen({
    super.key,
    required this.customer,
    required this.actionTitle,
  });

  @override
  State<Customer360ActionFormScreen> createState() => _Customer360ActionFormScreenState();
}

class _Customer360ActionFormScreenState extends State<Customer360ActionFormScreen> {
  final Map<String, TextEditingController> _controllers = {};

  late final _ActionSpec _spec = _buildSpec(widget.actionTitle, widget.customer);

  @override
  void initState() {
    super.initState();
    for (final f in _spec.fields) {
      _controllers[f.key] = TextEditingController(text: f.initialValue);
    }
  }

  @override
  void dispose() {
    for (final c in _controllers.values) {
      c.dispose();
    }
    super.dispose();
  }

  String _val(String key) => _controllers[key]?.text.trim() ?? '';

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: _spec.eyebrow,
      title: widget.actionTitle,
      subtitle: _spec.subtitle,
      children: [
        FigmaBadgeStatusCard(
          badge: '${widget.customer.name} · SAMPLE DATA',
          title: _spec.cardHeading,
          subtitle: _spec.notice,
          badgeColor: c.accent,
        ),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: context.hrx3dCard(radius: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: _spec.fields
                .map(
                  (f) => Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: TextField(
                      controller: _controllers[f.key],
                      maxLines: f.maxLines,
                      decoration: InputDecoration(labelText: f.label),
                    ),
                  ),
                )
                .toList(),
          ),
        ),
        const SizedBox(height: 14),
        FigmaPrimaryActionCard(
          label: _spec.submitLabel,
          onTap: () => Navigator.of(context).pushReplacement(
            MaterialPageRoute(
              builder: (_) => Customer360ActionPreviewScreen(
                customer: widget.customer,
                resultTitle: _spec.resultTitle,
                resultSubtitle: _spec.resultSubtitle,
                returnLabel: _spec.returnLabel,
                summaryRows: _spec.resultKeys
                    .map((rk) => (rk.$1, _val(rk.$2).isEmpty ? rk.$3 : _val(rk.$2)))
                    .toList(),
              ),
            ),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Cancel',
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }

  static _ActionSpec _buildSpec(String title, CustomerModel customer) {
    final arr = '\$${customer.lifetimeValue > 0 ? customer.lifetimeValue.toStringAsFixed(0) : '48,000'}';
    switch (title) {
      case 'Edit Organization Details':
        return _ActionSpec(
          eyebrow: 'CRM / CUSTOMER 360',
          subtitle: 'Review the customer’s account and commercial details.',
          cardHeading: 'Organization record',
          notice: 'This preview uses preset values. No live record is modified.',
          submitLabel: 'Save Organization',
          resultTitle: 'Organization updated',
          resultSubtitle: 'This shows the expected result using sample data.',
          returnLabel: 'Return to Profile',
          fields: [
            _FieldDef('name', 'Organization Name *', customer.name),
            _FieldDef('industry', 'Industry', customer.industry.isEmpty ? 'Logistics' : customer.industry),
            _FieldDef('tier', 'Tier', customer.tier),
            _FieldDef('status', 'Status', 'Active'),
            _FieldDef('arr', 'Contract ARR (\$)', arr),
            _FieldDef('owner', 'Account Owner', 'Lokesh Executive'),
          ],
          resultKeys: const [
            ('Organization', 'name', 'Apex Logistics Ltd.'),
            ('Account owner', 'owner', 'Lokesh Executive'),
            ('Contract ARR', 'arr', '\$48,000'),
          ],
        );
      case 'Add Customer Stakeholder':
        return _ActionSpec(
          eyebrow: 'CRM / CUSTOMER 360',
          subtitle: 'Add a stakeholder to this account’s contact directory.',
          cardHeading: 'Contact details',
          notice: 'This preview uses preset values. No live record is modified.',
          submitLabel: 'Save Stakeholder',
          resultTitle: 'Stakeholder added',
          resultSubtitle: 'This shows the expected result using sample data.',
          returnLabel: 'Return to Contacts',
          fields: const [
            _FieldDef('name', 'Full Name *', 'Priya Raman'),
            _FieldDef('title', 'Title / Designation', 'IT Procurement Lead'),
            _FieldDef('dept', 'Department', 'Operations'),
            _FieldDef('role', 'Role Type', 'Decision Maker'),
            _FieldDef('phone', 'Phone', '+1 (202) 555-0148'),
            _FieldDef('email', 'Email *', 'priya.raman@example.com'),
          ],
          resultKeys: const [
            ('Stakeholder', 'name', 'Priya Raman'),
            ('Role type', 'role', 'Decision Maker'),
            ('Email', 'email', 'priya.raman@example.com'),
          ],
        );
      case 'Log Communication Touchpoint':
        return _ActionSpec(
          eyebrow: 'CRM / CUSTOMER 360',
          subtitle: 'Record a conversation and its follow-up for this account.',
          cardHeading: 'Touchpoint details',
          notice: 'This preview uses preset values. No live record is modified.',
          submitLabel: 'Record Touchpoint',
          resultTitle: 'Touchpoint recorded',
          resultSubtitle: 'This shows the expected result using sample data.',
          returnLabel: 'Return to Activities',
          fields: const [
            _FieldDef('channel', 'Channel', 'Video Meeting'),
            _FieldDef('subject', 'Subject', 'Q4 Executive Business Review'),
            _FieldDef(
              'summary',
              'Touchpoint Summary & Action Items',
              'Align on renewal timing and send the expansion proposal to Procurement.',
              maxLines: 3,
            ),
          ],
          resultKeys: const [
            ('Channel', 'channel', 'Video Meeting'),
            ('Subject', 'subject', 'Q4 Executive Business Review'),
            ('Next action', 'summary', 'Send expansion proposal to Procurement'),
          ],
        );
      case 'Create Account Task / Activity':
        return _ActionSpec(
          eyebrow: 'CRM / CUSTOMER 360',
          subtitle: 'Add a follow-up to this account’s activity list.',
          cardHeading: 'Task details',
          notice: 'This preview uses preset values. No live record is modified.',
          submitLabel: 'Create Task',
          resultTitle: 'Task created',
          resultSubtitle: 'This shows the expected result using sample data.',
          returnLabel: 'Return to Activities',
          fields: const [
            _FieldDef('title', 'Task Title', 'Schedule compliance briefing'),
            _FieldDef('priority', 'Priority', 'Medium'),
            _FieldDef('due', 'Due Date', 'Dec 11, 2026'),
          ],
          resultKeys: const [
            ('Task', 'title', 'Schedule compliance briefing'),
            ('Priority', 'priority', 'Medium'),
            ('Due', 'due', 'Dec 11, 2026'),
          ],
        );
      case 'Raise Support Incident Ticket':
        return _ActionSpec(
          eyebrow: 'CRM / CUSTOMER 360',
          subtitle: 'Send an account issue to the support queue.',
          cardHeading: 'Support ticket',
          notice: 'This preview uses preset values. No live record is modified.',
          submitLabel: 'Submit Ticket',
          resultTitle: 'Ticket raised',
          resultSubtitle: 'This shows the expected result using sample data.',
          returnLabel: 'Return to Support',
          fields: const [
            _FieldDef('subject', 'Subject', 'Telephony trunking packet loss'),
            _FieldDef('priority', 'Priority', 'High'),
            _FieldDef('severity', 'Severity', 'Severity 2 (Degraded)'),
            _FieldDef('desc', 'Description', 'Intermittent audio dropouts affect the operations desk.', maxLines: 3),
          ],
          resultKeys: const [
            ('Subject', 'subject', 'Telephony trunking packet loss'),
            ('Priority', 'priority', 'High'),
            ('Severity', 'severity', 'Severity 2 (Degraded)'),
          ],
        );
      case 'Create Commercial Order':
        return _ActionSpec(
          eyebrow: 'CRM / CUSTOMER 360',
          subtitle: 'Review line items and discount before previewing.',
          cardHeading: 'Order line items',
          notice: 'This preview uses preset values. No live record is modified.',
          submitLabel: 'Create Order',
          resultTitle: 'Order created',
          resultSubtitle: 'This shows the expected result using sample data.',
          returnLabel: 'Return to Orders',
          fields: const [
            _FieldDef('lines', 'Products / Line Summary *', 'Enterprise CRM License (25 Seats)'),
            _FieldDef('subtotal', 'Subtotal (\$)', '\$25,000'),
            _FieldDef('discount', 'Discount (\$)', '\$2,500'),
          ],
          resultKeys: const [
            ('Line summary', 'lines', 'Enterprise CRM License (25 Seats)'),
            ('Subtotal', 'subtotal', '\$25,000'),
            ('Discount', 'discount', '\$2,500'),
          ],
        );
      case 'Record Invoice Payment':
        return _ActionSpec(
          eyebrow: 'CRM / CUSTOMER 360',
          subtitle: 'Preview recording an offline payment for the open invoice.',
          cardHeading: 'Invoice settlement',
          notice: 'Preview only. No payment is processed or recorded.',
          submitLabel: 'Confirm Payment',
          resultTitle: 'Payment preview complete',
          resultSubtitle: 'No money moved, and the live invoice was not changed.',
          returnLabel: 'Return to Invoices',
          fields: const [
            _FieldDef('invoice', 'Invoice #', 'INV-4081'),
            _FieldDef('amount', 'Payment Amount (\$)', '\$48,000'),
            _FieldDef('method', 'Settlement Method', 'Wire Transfer'),
          ],
          resultKeys: const [
            ('Invoice', 'invoice', 'INV-4081'),
            ('Sample payment amount', 'amount', '\$48,000'),
            ('Settlement method', 'method', 'Wire Transfer'),
          ],
        );
      default: // Add Internal Note
        return _ActionSpec(
          eyebrow: 'CRM / CUSTOMER 360 / PROPOSED',
          subtitle: 'Proposed continuation for the Notes tab.',
          cardHeading: 'Internal note',
          notice: 'This preview uses preset values. No live record is modified.',
          submitLabel: 'Save Note',
          resultTitle: 'Note added',
          resultSubtitle: 'This shows the expected result using sample data.',
          returnLabel: 'Return to Notes',
          fields: const [
            _FieldDef('title', 'Title', 'Renewal follow-up'),
            _FieldDef('note', 'Note', 'Procurement requested a separate breakdown of the 25-seat expansion.', maxLines: 3),
            _FieldDef('pinned', 'Pin to account', 'No'),
          ],
          resultKeys: const [
            ('Note', 'title', 'Renewal follow-up'),
            ('Pinned', 'pinned', 'No'),
          ],
        );
    }
  }
}

/// Figma nodes `169:38..169:66` — Preview result confirmation card.
class Customer360ActionPreviewScreen extends StatelessWidget {
  final CustomerModel customer;
  final String resultTitle;
  final String resultSubtitle;
  final String returnLabel;
  final List<(String label, String value)> summaryRows;

  const Customer360ActionPreviewScreen({
    super.key,
    required this.customer,
    required this.resultTitle,
    required this.resultSubtitle,
    required this.returnLabel,
    required this.summaryRows,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'CRM / CUSTOMER 360 / PREVIEW',
      title: resultTitle,
      subtitle: resultSubtitle,
      children: [
        FigmaBadgeStatusCard(
          badge: 'SAMPLE RESULT',
          title: customer.name,
          subtitle: summaryRows.map((r) => '${r.$1}: ${r.$2}').join(' · '),
          badgeColor: c.accent,
        ),
        FigmaPrimaryActionCard(
          label: returnLabel,
          onTap: () => Navigator.of(context).pop(),
        ),
        FigmaChevronNavCard(
          title: 'Browse account actions',
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}

class _FieldDef {
  final String key;
  final String label;
  final String initialValue;
  final int maxLines;

  const _FieldDef(this.key, this.label, this.initialValue, {this.maxLines = 1});
}

class _ActionSpec {
  final String eyebrow;
  final String subtitle;
  final String cardHeading;
  final String notice;
  final String submitLabel;
  final String resultTitle;
  final String resultSubtitle;
  final String returnLabel;
  final List<_FieldDef> fields;
  final List<(String, String, String)> resultKeys;

  const _ActionSpec({
    required this.eyebrow,
    required this.subtitle,
    required this.cardHeading,
    required this.notice,
    required this.submitLabel,
    required this.resultTitle,
    required this.resultSubtitle,
    required this.returnLabel,
    required this.fields,
    required this.resultKeys,
  });
}
