import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/crm_models.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/figma_page_chrome.dart';
import '../apps/workspace_extensions_screen.dart';
import '../sales/sales_desk_and_cross_tenant_screens.dart';
import '../tickets/tickets_screen.dart';

/// Figma nodes `123:70` & `123:1361` — Create customer account + Preview confirmation.
class CreateCustomerAccountScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final String? initialName;
  final String? initialLegalName;
  final String? initialType;
  final String? initialTier;
  final String? initialArr;
  final String? initialRegion;
  final String? initialEmail;

  const CreateCustomerAccountScreen({
    super.key,
    required this.crmApi,
    this.initialName,
    this.initialLegalName,
    this.initialType,
    this.initialTier,
    this.initialArr,
    this.initialRegion,
    this.initialEmail,
  });

  @override
  State<CreateCustomerAccountScreen> createState() => _CreateCustomerAccountScreenState();
}

class _CreateCustomerAccountScreenState extends State<CreateCustomerAccountScreen> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _nameCtrl;
  late final TextEditingController _legalCtrl;
  late final TextEditingController _arrCtrl;
  late final TextEditingController _regionCtrl;
  late final TextEditingController _emailCtrl;
  late String _accountType;
  late String _accountTier;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _nameCtrl = TextEditingController(text: widget.initialName ?? 'Orion Supply Co.');
    _legalCtrl = TextEditingController(text: widget.initialLegalName ?? 'Orion Supply Co. Ltd.');
    _arrCtrl = TextEditingController(text: widget.initialArr ?? '\$36,000');
    _regionCtrl = TextEditingController(text: widget.initialRegion ?? 'Logistics · APAC');
    _emailCtrl = TextEditingController(text: widget.initialEmail ?? 'ops@orion.example');
    _accountType = widget.initialType ?? 'Enterprise';
    _accountTier = widget.initialTier ?? 'Tier 2';
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _legalCtrl.dispose();
    _arrCtrl.dispose();
    _regionCtrl.dispose();
    _emailCtrl.dispose();
    super.dispose();
  }

  Future<void> _saveRealAccount() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    try {
      await widget.crmApi.createCustomer({
        'name': _nameCtrl.text.trim(),
        'legalName': _legalCtrl.text.trim(),
        'email': _emailCtrl.text.trim(),
        'industry': _regionCtrl.text.trim(),
        'tier': _accountType,
        'status': 'Active',
      });
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Customer account created.')),
      );
      Navigator.of(context).pop(true);
    } on ApiException catch (e) {
      if (mounted) {
        setState(() => _saving = false);
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    } catch (_) {
      if (mounted) {
        setState(() => _saving = false);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Unable to save right now. Try preview instead.')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'CRM / ACCOUNT DIRECTORY',
      title: 'Create customer account',
      subtitle: 'Register a sample client organization.',
      children: [
        Form(
          key: _formKey,
          child: Container(
            padding: const EdgeInsets.all(14),
            decoration: context.hrx3dCard(radius: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Organization name', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                TextFormField(
                  controller: _nameCtrl,
                  decoration: const InputDecoration(hintText: 'Orion Supply Co.'),
                  validator: (v) => (v == null || v.trim().isEmpty) ? 'Required' : null,
                ),
                const SizedBox(height: 10),
                Text('Legal name', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                TextFormField(
                  controller: _legalCtrl,
                  decoration: const InputDecoration(hintText: 'Orion Supply Co. Ltd.'),
                ),
                const SizedBox(height: 10),
                Text('Account type', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                DropdownButtonFormField<String>(
                  initialValue: _accountType,
                  items: const ['Enterprise', 'Growth', 'Standard']
                      .map((e) => DropdownMenuItem(value: e, child: Text(e)))
                      .toList(),
                  onChanged: (v) => setState(() => _accountType = v ?? _accountType),
                ),
                const SizedBox(height: 10),
                Text('Account tier', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                DropdownButtonFormField<String>(
                  initialValue: _accountTier,
                  items: const ['Tier 1', 'Tier 2', 'Tier 3']
                      .map((e) => DropdownMenuItem(value: e, child: Text(e)))
                      .toList(),
                  onChanged: (v) => setState(() => _accountTier = v ?? _accountTier),
                ),
                const SizedBox(height: 10),
                Text('Contracted ARR (\$)', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                TextFormField(
                  controller: _arrCtrl,
                  decoration: const InputDecoration(hintText: '\$36,000'),
                ),
                const SizedBox(height: 10),
                Text('Industry / Region', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                TextFormField(
                  controller: _regionCtrl,
                  decoration: const InputDecoration(hintText: 'Logistics · APAC'),
                ),
                const SizedBox(height: 10),
                Text('Corporate email', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                TextFormField(
                  controller: _emailCtrl,
                  keyboardType: TextInputType.emailAddress,
                  decoration: const InputDecoration(hintText: 'ops@orion.example'),
                  validator: (v) => (v == null || !v.contains('@')) ? 'Valid email required' : null,
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        FigmaPrimaryActionCard(
          label: 'Preview account creation',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => CustomerAccountPreviewScreen(
                organizationName: _nameCtrl.text.trim().isEmpty ? 'Orion Supply Co.' : _nameCtrl.text.trim(),
                summary:
                    '$_accountType · ${_regionCtrl.text.trim()} · ${_arrCtrl.text.trim()} ARR. No account was saved.',
              ),
            ),
          ),
        ),
        FigmaChevronNavCard(
          title: _saving ? 'Saving account...' : 'Save customer account',
          tint: c.accent,
          onTap: _saving ? () {} : _saveRealAccount,
        ),
      ],
    );
  }
}

/// Figma node `123:1361` — Customer account · Preview confirmation
class CustomerAccountPreviewScreen extends StatelessWidget {
  final String organizationName;
  final String summary;

  const CustomerAccountPreviewScreen({
    super.key,
    required this.organizationName,
    required this.summary,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'CRM / ACCOUNT DIRECTORY',
      title: 'Account ready to preview',
      subtitle: 'Review the organization details for this sample account.',
      children: [
        FigmaBadgeStatusCard(
          badge: 'PREVIEW',
          title: organizationName,
          subtitle: summary,
          badgeColor: c.accent,
        ),
        const SizedBox(height: 4),
        FigmaChevronNavCard(
          title: 'Back to customer accounts',
          tint: c.accent,
          onTap: () {
            Navigator.of(context)
              ..pop()
              ..pop();
          },
        ),
        FigmaChevronNavCard(
          title: 'Edit sample details',
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}

/// Figma node `123:78` — Customer 360 · Sections
class Customer360SectionsScreen extends StatelessWidget {
  final CrmApiService crmApi;
  final CustomerModel customer;
  final List<Map<String, dynamic>> contacts;
  final List<Map<String, dynamic>> quotes;
  final List<Map<String, dynamic>> tickets;
  final List<Map<String, dynamic>> activities;

  const Customer360SectionsScreen({
    super.key,
    required this.crmApi,
    required this.customer,
    this.contacts = const [],
    this.quotes = const [],
    this.tickets = const [],
    this.activities = const [],
  });

  static const List<String> _sections = [
    'Overview',
    'Profile',
    'Contacts',
    'Products',
    'Catalog',
    'Subscriptions',
    'Orders',
    'Invoices',
    'Activities',
    'Support',
    'Notes',
    'Health',
    'AI Insights',
    'Timeline',
  ];

  void _openSection(BuildContext context, String section) {
    if (section == 'Overview') {
      Navigator.of(context).pop();
      return;
    }
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => Customer360SectionDetailScreen(
          section: section,
          crmApi: crmApi,
          customer: customer,
          contacts: contacts,
          quotes: quotes,
          tickets: tickets,
          activities: activities,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'CRM / CUSTOMER 360',
      title: 'Account sections',
      subtitle: customer.name,
      children: _sections
          .map(
            (s) => FigmaChevronNavCard(
              title: s,
              tint: s == 'Overview' || s == 'Health' || s == 'AI Insights' ? c.accent : null,
              onTap: () => _openSection(context, s),
            ),
          )
          .toList(),
    );
  }
}

/// Figma nodes `123:82`..`123:130` — Dedicated Customer 360 detail pages
class Customer360SectionDetailScreen extends StatelessWidget {
  final String section;
  final CrmApiService crmApi;
  final CustomerModel customer;
  final List<Map<String, dynamic>> contacts;
  final List<Map<String, dynamic>> quotes;
  final List<Map<String, dynamic>> tickets;
  final List<Map<String, dynamic>> activities;

  const Customer360SectionDetailScreen({
    super.key,
    required this.section,
    required this.crmApi,
    required this.customer,
    this.contacts = const [],
    this.quotes = const [],
    this.tickets = const [],
    this.activities = const [],
  });

  void _pushSections(BuildContext context) {
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final arrText = '\$${customer.lifetimeValue > 0 ? customer.lifetimeValue.toStringAsFixed(0) : '48,000'}';

    late final String subtitle;
    late final List<Widget> bodyCards;

    switch (section) {
      case 'Profile':
        subtitle = 'Company, commercial, and legal details.';
        bodyCards = [
          FigmaBadgeStatusCard(
            badge: customer.tier.toUpperCase(),
            title: 'Organization',
            subtitle: '${customer.name} · ${customer.industry.isEmpty ? 'Enterprise SaaS' : customer.industry}',
            badgeColor: c.accent,
          ),
          FigmaBadgeStatusCard(
            title: 'Commercial',
            subtitle: 'Contract ARR $arrText · USD · ${customer.email}',
          ),
          const FigmaBadgeStatusCard(
            title: 'Legal & billing',
            subtitle: 'Billing jurisdiction: India. Enterprise MSA active.',
          ),
        ];
        break;
      case 'Contacts':
        subtitle = 'Authorized stakeholders and contacts.';
        bodyCards = contacts.isNotEmpty
            ? contacts
                .map(
                  (ct) => FigmaBadgeStatusCard(
                    badge: (ct['role'] ?? 'STAKEHOLDER').toString().toUpperCase(),
                    title: (ct['name'] ?? customer.name).toString(),
                    subtitle: '${ct['title'] ?? 'Contact'} · ${ct['email'] ?? customer.email}',
                    badgeColor: c.accent,
                  ),
                )
                .toList()
            : [
                FigmaBadgeStatusCard(
                  badge: 'DECISION MAKER',
                  title: customer.name,
                  subtitle: 'Primary Stakeholder · ${customer.email}',
                  badgeColor: c.accent,
                ),
                const FigmaBadgeStatusCard(
                  badge: 'TECHNICAL',
                  title: 'Arjun Mehta',
                  subtitle: 'IT Operations · Technical owner',
                ),
              ];
        break;
      case 'Products':
        subtitle = 'Provisioned services and utilization.';
        bodyCards = [
          FigmaBadgeStatusCard(
            badge: 'ACTIVE',
            title: 'Enterprise CRM',
            subtitle: '44 of 50 licenses used · $arrText annual value',
            badgeColor: c.accent,
          ),
          FigmaChevronNavCard(
            title: 'Explore offerable products',
            tint: c.accent,
            onTap: () => Navigator.of(context).pushReplacement(
              MaterialPageRoute(
                builder: (_) => Customer360SectionDetailScreen(
                  section: 'Catalog',
                  crmApi: crmApi,
                  customer: customer,
                  contacts: contacts,
                  quotes: quotes,
                  tickets: tickets,
                  activities: activities,
                ),
              ),
            ),
          ),
        ];
        break;
      case 'Catalog':
        subtitle = 'Products available to quote for this account.';
        bodyCards = [
          const FigmaBadgeStatusCard(
            title: 'Enterprise CRM expansion',
            subtitle: 'Add licenses to the existing deployment.',
          ),
          const FigmaBadgeStatusCard(
            title: 'AI Sales Studio',
            subtitle: 'Lead scoring and sales assistance.',
          ),
          FigmaChevronNavCard(
            title: 'Prepare Quote',
            tint: c.accent,
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => PrepareQuoteScreen(crmApi: crmApi, customerName: customer.name),
              ),
            ),
          ),
          FigmaChevronNavCard(
            title: 'Open commercial quotations',
            tint: c.accent,
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => CommercialQuotationsScreen(crmApi: crmApi)),
            ),
          ),
        ];
        break;
      case 'Subscriptions':
        subtitle = 'Recurring subscriptions and renewal status.';
        bodyCards = [
          FigmaBadgeStatusCard(
            badge: 'AUTO-RENEW',
            title: 'Enterprise CRM annual plan',
            subtitle: '50 licenses · $arrText annual value · Active',
            badgeColor: c.accent,
          ),
          FigmaChevronNavCard(
            title: 'View billing ledger',
            tint: c.accent,
            onTap: () => Navigator.of(context).pushReplacement(
              MaterialPageRoute(
                builder: (_) => Customer360SectionDetailScreen(
                  section: 'Invoices',
                  crmApi: crmApi,
                  customer: customer,
                  contacts: contacts,
                  quotes: quotes,
                  tickets: tickets,
                  activities: activities,
                ),
              ),
            ),
          ),
        ];
        break;
      case 'Orders':
        subtitle = 'Purchase orders and fulfillment status.';
        bodyCards = [
          FigmaBadgeStatusCard(
            badge: 'CONFIRMED',
            title: 'SO-4092',
            subtitle: 'Enterprise CRM · 50 licenses · $arrText',
            badgeColor: c.accent,
          ),
          FigmaChevronNavCard(
            title: 'View linked invoices',
            tint: c.accent,
            onTap: () => Navigator.of(context).pushReplacement(
              MaterialPageRoute(
                builder: (_) => Customer360SectionDetailScreen(
                  section: 'Invoices',
                  crmApi: crmApi,
                  customer: customer,
                  contacts: contacts,
                  quotes: quotes,
                  tickets: tickets,
                  activities: activities,
                ),
              ),
            ),
          ),
        ];
        break;
      case 'Invoices':
        subtitle = 'Billing ledger and settlement status.';
        bodyCards = [
          FigmaBadgeStatusCard(
            badge: 'OPEN',
            title: 'INV-4081',
            subtitle: 'Issued Dec 1 · Due Dec 31 · $arrText',
            badgeColor: AppColors.brandGold,
          ),
          FigmaChevronNavCard(
            title: 'Open shared billing workspace',
            tint: c.accent,
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => OrdersBillingScreen(crmApi: crmApi)),
            ),
          ),
        ];
        break;
      case 'Activities':
        subtitle = 'Follow-ups and planned touchpoints.';
        bodyCards = activities.isNotEmpty
            ? activities
                .map(
                  (a) => FigmaBadgeStatusCard(
                    badge: (a['status'] ?? a['type'] ?? 'SCHEDULED').toString().toUpperCase(),
                    title: (a['title'] ?? a['type'] ?? 'Activity').toString(),
                    subtitle: (a['description'] ?? 'Logged touchpoint').toString(),
                    badgeColor: c.accent,
                  ),
                )
                .toList()
            : [
                FigmaBadgeStatusCard(
                  badge: 'TO DO',
                  title: 'QBR preparation',
                  subtitle: 'Review health and renewal scope · Due Dec 9',
                  badgeColor: AppColors.brandGold,
                ),
                FigmaBadgeStatusCard(
                  badge: 'COMPLETE',
                  title: 'Procurement check-in',
                  subtitle: 'Call with ${customer.name} · Dec 4',
                  badgeColor: c.accent,
                ),
              ];
        break;
      case 'Support':
        subtitle = 'Service desk tickets for this account.';
        bodyCards = [
          if (tickets.isNotEmpty)
            ...tickets.map(
              (t) => FigmaBadgeStatusCard(
                badge: (t['status'] ?? 'OPEN').toString().toUpperCase(),
                title: (t['subject'] ?? 'Support Ticket').toString(),
                subtitle: 'Priority: ${t['priority'] ?? 'Normal'}',
                badgeColor: c.accent,
              ),
            )
          else
            const FigmaBadgeStatusCard(
              badge: 'IN PROGRESS',
              title: 'SLA review',
              subtitle: 'Customer requested a review of response times.',
              badgeColor: AppColors.brandGold,
            ),
          FigmaChevronNavCard(
            title: 'Open Helpdesk',
            tint: c.accent,
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => Scaffold(
                  appBar: AppBar(title: const Text('Helpdesk')),
                  body: TicketsScreen(crmApi: crmApi, customerId: customer.id),
                ),
              ),
            ),
          ),
        ];
        break;
      case 'Notes':
        subtitle = 'Internal context kept with the account.';
        bodyCards = const [
          FigmaBadgeStatusCard(
            badge: 'PINNED',
            title: 'Renewal discussion',
            subtitle: 'Procurement is reviewing expansion options.',
          ),
          FigmaBadgeStatusCard(
            title: 'Deployment handoff',
            subtitle: 'Confirm the license count before the next review.',
          ),
        ];
        break;
      case 'Health':
        subtitle = 'Signals used to assess the account.';
        bodyCards = [
          FigmaKpiPair(
            leftLabel: 'Health index',
            leftValue: '${customer.healthScore}%',
            leftColor: c.accent,
            rightLabel: 'License use',
            rightValue: '88%',
            rightColor: c.textPrimary,
          ),
          const SizedBox(height: 16),
          FigmaBadgeStatusCard(
            badge: 'HEALTHY',
            title: 'Product adoption',
            subtitle: '44 of 50 licenses are in use.',
            badgeColor: c.accent,
          ),
          FigmaBadgeStatusCard(
            title: 'Support',
            subtitle: tickets.isEmpty ? 'One issue is in progress.' : '${tickets.length} tracked ticket(s).',
          ),
        ];
        break;
      case 'AI Insights':
        subtitle = 'Recommendations grounded in the account record.';
        bodyCards = [
          FigmaBadgeStatusCard(
            badge: 'RECOMMENDED',
            title: 'Capacity expansion',
            subtitle: 'Present an expansion option before renewal.',
            badgeColor: c.accent,
          ),
          const FigmaBadgeStatusCard(
            title: 'Why this surfaced',
            subtitle: 'License utilization is 88%, and a procurement renewal check-in is approaching.',
          ),
          FigmaChevronNavCard(
            title: 'Review account health',
            tint: c.accent,
            onTap: () => Navigator.of(context).pushReplacement(
              MaterialPageRoute(
                builder: (_) => Customer360SectionDetailScreen(
                  section: 'Health',
                  crmApi: crmApi,
                  customer: customer,
                  contacts: contacts,
                  quotes: quotes,
                  tickets: tickets,
                  activities: activities,
                ),
              ),
            ),
          ),
        ];
        break;
      default: // Timeline
        subtitle = 'Recent commercial and support events.';
        bodyCards = [
          FigmaBadgeStatusCard(
            badge: 'DEC 05',
            title: 'Lead forwarded & HITL audited',
            subtitle: 'Mohan Ashapu → Lokesh Executive · 09:45 AM',
            badgeColor: c.accent,
          ),
          const FigmaBadgeStatusCard(
            badge: 'DEC 04',
            title: 'Quotation generated',
            subtitle: 'Enterprise 50-seat plan · 04:15 PM',
          ),
          FigmaBadgeStatusCard(
            badge: 'DEC 01',
            title: 'Invoice issued',
            subtitle: 'INV-4081 · $arrText annual plan',
          ),
        ];
    }

    return FigmaPageScaffold(
      eyebrow: 'CRM / CUSTOMER 360',
      title: section,
      subtitle: subtitle,
      children: [
        FigmaChevronNavCard(
          title: 'Browse account sections',
          tint: c.accent,
          onTap: () => _pushSections(context),
        ),
        ...bodyCards,
      ],
    );
  }
}
