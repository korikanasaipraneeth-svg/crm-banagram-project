import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/figma_charts.dart';
import '../../shared/widgets/figma_page_chrome.dart';
import '../admin/system_monitoring_screen.dart';
import '../ai/ai_copilot_screen.dart';
import '../apps/workspace_extensions_screen.dart';
import '../customers/customers_screen.dart';
import '../leads/leads_screen.dart';
import '../pipeline/pipeline_screen.dart';
import '../public/enterprise_info_screens.dart';
import '../tasks/tasks_screen.dart';

/// Figma nodes `144:2` (Dark) & `144:6` (Light) — Sales Desk · Executive
class SalesDeskExecutiveScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final VoidCallback? onToggleTheme;

  const SalesDeskExecutiveScreen({
    super.key,
    required this.crmApi,
    this.onToggleTheme,
  });

  @override
  State<SalesDeskExecutiveScreen> createState() => _SalesDeskExecutiveScreenState();
}

class _SalesDeskExecutiveScreenState extends State<SalesDeskExecutiveScreen> {
  bool? _localDarkOverride;

  @override
  Widget build(BuildContext context) {
    final effectiveDark = _localDarkOverride ?? (Theme.of(context).brightness == Brightness.dark);
    return Theme(
      data: effectiveDark ? AppTheme.darkTheme : AppTheme.lightTheme,
      child: Builder(
        builder: (themedCtx) {
          final c = themedCtx.hrx;
          return FigmaPageScaffold(
            topRightLabel: 'TENANTHRX / SALES DESK',
            eyebrow: 'SALES EXECUTIVE',
            title: 'My Sales Overview',
            subtitle: 'Track your assigned opportunities, qualification queue, and monthly quota.',
            footerText: 'TENANTHRX CRM • Sample data',
            children: [
              FigmaKpiPair(
                leftLabel: 'Assigned opportunities',
                leftValue: '18',
                leftColor: c.accent,
                rightLabel: 'Active pipeline value',
                rightValue: '\$284K',
                rightColor: c.textPrimary,
              ),
              const SizedBox(height: 10),
              FigmaKpiPair(
                leftLabel: 'Leads in qualification',
                leftValue: '12',
                leftColor: AppColors.brandGold,
                rightLabel: 'Month-to-date quota',
                rightValue: '76%',
                rightColor: c.accent,
              ),
              const SizedBox(height: 16),
              const FigmaSectionHeading('Pipeline by stage'),
              const StageProgressRow(label: 'Discovery', trailing: '\$112K', progress: 0.72, color: AppColors.brandTeal),
              const StageProgressRow(label: 'Proposal', trailing: '\$98K', progress: 0.56, color: AppColors.brandGold),
              const StageProgressRow(label: 'Negotiation', trailing: '\$74K', progress: 0.42, color: AppColors.brandNavy),
              const SizedBox(height: 14),
              FigmaChevronNavCard(
                title: 'Open Pipeline Bill Board',
                subtitle: 'Review current stages and active deals.',
                tint: c.accent,
                onTap: () => Navigator.of(themedCtx).push(
                  MaterialPageRoute(
                    builder: (_) => Scaffold(
                      appBar: AppBar(title: const Text('Pipeline')),
                      body: PipelineScreen(crmApi: widget.crmApi),
                    ),
                  ),
                ),
              ),
              FigmaChevronNavCard(
                title: 'My Leads & Customers',
                subtitle: 'Find prospects and account records.',
                onTap: () => Navigator.of(themedCtx).push(
                  MaterialPageRoute(
                    builder: (_) => Scaffold(
                      appBar: AppBar(title: const Text('Leads')),
                      body: LeadsScreen(crmApi: widget.crmApi),
                    ),
                  ),
                ),
              ),
              FigmaChevronNavCard(
                title: 'View Quote & Proposal',
                onTap: () => Navigator.of(themedCtx).push(
                  MaterialPageRoute(
                    builder: (_) => CommercialQuotationsScreen(crmApi: widget.crmApi),
                  ),
                ),
              ),
              const SizedBox(height: 8),
              const FigmaSectionHeading('More Sales Desk actions'),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  ActionChip(
                    label: const Text('Tasks'),
                    onPressed: () => Navigator.of(themedCtx).push(
                      MaterialPageRoute(
                        builder: (_) => Scaffold(
                          appBar: AppBar(title: const Text('Tasks')),
                          body: TasksScreen(crmApi: widget.crmApi),
                        ),
                      ),
                    ),
                  ),
                  ActionChip(
                    label: const Text('Customers'),
                    onPressed: () => Navigator.of(themedCtx).push(
                      MaterialPageRoute(
                        builder: (_) => Scaffold(
                          appBar: AppBar(title: const Text('Customers')),
                          body: CustomersScreen(crmApi: widget.crmApi),
                        ),
                      ),
                    ),
                  ),
                  ActionChip(
                    label: const Text('AI Assistant'),
                    onPressed: () => Navigator.of(themedCtx).push(
                      MaterialPageRoute(
                        builder: (_) => AiCopilotScreen(crmApi: widget.crmApi),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              FigmaChevronNavCard(
                title: effectiveDark ? 'Light theme' : 'Dark theme',
                tint: c.accent,
                onTap: () {
                  if (widget.onToggleTheme != null) {
                    widget.onToggleTheme!();
                  } else {
                    setState(() => _localDarkOverride = !effectiveDark);
                  }
                },
              ),
            ],
          );
        },
      ),
    );
  }
}

/// Figma nodes `144:10` (Dark) & `144:14` (Light) — Cross-Tenant CRM
class CrossTenantCrmScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final VoidCallback? onToggleTheme;

  const CrossTenantCrmScreen({
    super.key,
    required this.crmApi,
    this.onToggleTheme,
  });

  @override
  State<CrossTenantCrmScreen> createState() => _CrossTenantCrmScreenState();
}

class _CrossTenantCrmScreenState extends State<CrossTenantCrmScreen> {
  bool? _localDarkOverride;

  @override
  Widget build(BuildContext context) {
    final effectiveDark = _localDarkOverride ?? (Theme.of(context).brightness == Brightness.dark);
    return Theme(
      data: effectiveDark ? AppTheme.darkTheme : AppTheme.lightTheme,
      child: Builder(
        builder: (themedCtx) {
          final c = themedCtx.hrx;
          return FigmaPageScaffold(
            topRightLabel: 'TENANTHRX / PLATFORM',
            eyebrow: 'PLATFORM ADMIN / AGGREGATE',
            title: 'Cross-Tenant CRM',
            subtitle: 'Platform-Level Aggregated CRM Telemetry. This preview shows totals, not tenant records.',
            footerText: 'TENANTHRX CRM • Sample data',
            children: [
              FigmaKpiPair(
                leftLabel: 'Cross-org leads',
                leftValue: '1,284',
                leftColor: c.accent,
                rightLabel: 'Open pipeline value',
                rightValue: '\$2.48M',
                rightColor: c.textPrimary,
              ),
              const SizedBox(height: 10),
              FigmaKpiPair(
                leftLabel: 'High risk deals',
                leftValue: '18',
                leftColor: AppColors.danger,
                rightLabel: 'Pending HITL reviews',
                rightValue: '7',
                rightColor: AppColors.brandGold,
              ),
              const SizedBox(height: 16),
              const FigmaTrendAreaChartCard(
                title: 'Sales & Revenue Trajectory',
                subtitle: 'LAST 30 DAYS',
                trailingMetric: '\$2.48M',
                points: [
                  ('W1', 32),
                  ('W2', 46),
                  ('W3', 41),
                  ('W4', 68),
                  ('W5', 74),
                  ('W6', 88),
                  ('Now', 92),
                ],
              ),
              const SizedBox(height: 16),
              const FigmaSectionHeading('Cross-Tenant Conversion Funnel'),
              const StageProgressRow(label: 'Qualified', trailing: '68%', progress: 0.68, color: AppColors.brandTeal),
              const StageProgressRow(label: 'Opportunity', trailing: '44%', progress: 0.44, color: AppColors.brandGold),
              const StageProgressRow(label: 'Won', trailing: '26%', progress: 0.26, color: AppColors.brandNavy),
              const SizedBox(height: 16),
              const FigmaSectionHeading('Global Pipeline Composition'),
              const StageProgressRow(label: 'Discovery', trailing: '\$940K', progress: 0.65, color: AppColors.brandTeal),
              const StageProgressRow(label: 'Proposal', trailing: '\$860K', progress: 0.55, color: AppColors.brandGold),
              const StageProgressRow(label: 'Negotiation', trailing: '\$680K', progress: 0.42, color: AppColors.brandNavy),
              const SizedBox(height: 12),
              FigmaChevronNavCard(
                title: 'Health & Diagnostics',
                subtitle: 'Open the platform service health snapshot.',
                tint: c.accent,
                onTap: () => Navigator.of(themedCtx).push(
                  MaterialPageRoute(
                    builder: (_) => PlatformSystemMonitoringScreen(crmApi: widget.crmApi),
                  ),
                ),
              ),
              FigmaChevronNavCard(
                title: effectiveDark ? 'Light theme' : 'Dark theme',
                onTap: () {
                  if (widget.onToggleTheme != null) {
                    widget.onToggleTheme!();
                  } else {
                    setState(() => _localDarkOverride = !effectiveDark);
                  }
                },
              ),
            ],
          );
        },
      ),
    );
  }
}

/// Figma node `144:18` — Set New Password
class SetNewPasswordScreen extends StatefulWidget {
  const SetNewPasswordScreen({super.key});

  @override
  State<SetNewPasswordScreen> createState() => _SetNewPasswordScreenState();
}

class _SetNewPasswordScreenState extends State<SetNewPasswordScreen> {
  final _passCtrl = TextEditingController();
  final _confirmCtrl = TextEditingController();

  @override
  void dispose() {
    _passCtrl.dispose();
    _confirmCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      topRightLabel: 'TENANTHRX / ACCOUNT',
      eyebrow: 'ACCOUNT RECOVERY / PREVIEW',
      title: 'Set New Password',
      subtitle: 'Use the link in your reset email to choose a new password.',
      footerText: 'TENANTHRX CRM • Sample data',
      children: [
        Container(
          padding: const EdgeInsets.all(14),
          decoration: context.hrx3dCard(radius: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('New Password', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              TextField(
                controller: _passCtrl,
                obscureText: true,
                decoration: const InputDecoration(hintText: '••••••••••', helperText: 'Use at least 8 characters.'),
              ),
              const SizedBox(height: 12),
              Text('Confirm Password', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              TextField(
                controller: _confirmCtrl,
                obscureText: true,
                decoration: const InputDecoration(hintText: '••••••••••'),
              ),
              const SizedBox(height: 14),
              FigmaPrimaryActionCard(
                label: 'Update Password',
                onTap: () => Navigator.of(context).pushReplacement(
                  MaterialPageRoute(builder: (_) => const PasswordResetCompleteScreen()),
                ),
              ),
              FigmaChevronNavCard(
                title: 'Cancel',
                onTap: () => Navigator.of(context).pop(),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        const FigmaBadgeStatusCard(
          badge: 'DEMO ONLY',
          title: 'No password will change',
          subtitle: 'The fields show an example. This preview isn’t connected to email or account settings.',
        ),
      ],
    );
  }
}

/// Figma node `144:22` — Password Reset Complete
class PasswordResetCompleteScreen extends StatelessWidget {
  const PasswordResetCompleteScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      topRightLabel: 'TENANTHRX / ACCOUNT',
      eyebrow: 'ACCOUNT RECOVERY / PREVIEW',
      title: 'Password Reset Complete',
      subtitle: 'In the live flow, you can now sign in using your new password.',
      footerText: 'TENANTHRX CRM • Sample data',
      children: [
        FigmaBadgeStatusCard(
          badge: 'PREVIEW COMPLETE',
          title: 'No account changes were made',
          subtitle: 'Return to sign in to continue exploring the demo.',
          badgeColor: c.accent,
        ),
        FigmaPrimaryActionCard(
          label: 'Proceed to Login',
          onTap: () => Navigator.of(context).popUntil((r) => r.isFirst),
        ),
      ],
    );
  }
}

/// Figma node `144:26` — Customer 360 · Prepare Quote
class PrepareQuoteScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final String customerName;

  const PrepareQuoteScreen({
    super.key,
    required this.crmApi,
    this.customerName = 'Apex Logistics Ltd.',
  });

  @override
  State<PrepareQuoteScreen> createState() => _PrepareQuoteScreenState();
}

class _PrepareQuoteScreenState extends State<PrepareQuoteScreen> {
  int _seats = 25;
  String _term = 'Annual';

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final total = _seats * 480;
    return FigmaPageScaffold(
      eyebrow: 'CUSTOMER 360 / PROPOSED FLOW',
      title: 'Prepare Quote',
      subtitle: '${widget.customerName} · Enterprise CRM expansion',
      footerText: 'TENANTHRX CRM • Sample data',
      children: [
        FigmaBadgeStatusCard(
          badge: 'DRAFT · SAMPLE DATA',
          title: 'Enterprise CRM expansion',
          subtitle: 'Example configuration for the catalog offer. This draft will not be sent.',
          badgeColor: AppColors.brandGold,
        ),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: context.hrx3dCard(radius: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Quantity ($_seats seats)', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              Slider(
                value: _seats.toDouble(),
                min: 10,
                max: 100,
                divisions: 9,
                onChanged: (v) => setState(() => _seats = v.round()),
              ),
              const SizedBox(height: 6),
              Text('Billing term', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              DropdownButtonFormField<String>(
                initialValue: _term,
                items: const ['Annual', 'Quarterly']
                    .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                    .toList(),
                onChanged: (v) => setState(() => _term = v ?? _term),
              ),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('Estimated subtotal', style: TextStyle(color: c.textSecondary, fontSize: 13)),
                  Text(
                    '\$$total',
                    style: TextStyle(color: c.accent, fontSize: 18, fontWeight: FontWeight.w800),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        FigmaPrimaryActionCard(
          label: 'Review quote',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => QuotePreviewScreen(
                crmApi: widget.crmApi,
                customerName: widget.customerName,
                seats: _seats,
                term: _term,
                subtotal: '\$$total',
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
}

/// Figma node `144:30` — Customer 360 · Quote Preview
class QuotePreviewScreen extends StatelessWidget {
  final CrmApiService crmApi;
  final String customerName;
  final int seats;
  final String term;
  final String subtotal;

  const QuotePreviewScreen({
    super.key,
    required this.crmApi,
    required this.customerName,
    required this.seats,
    required this.term,
    required this.subtotal,
  });

  @override
  Widget build(BuildContext context) {
    return FigmaPageScaffold(
      eyebrow: 'CUSTOMER 360 / PROPOSED FLOW',
      title: 'Quote Preview',
      subtitle: '$customerName · Draft quotation',
      footerText: 'TENANTHRX CRM • Sample data',
      children: [
        FigmaBadgeStatusCard(
          badge: 'DRAFT · NOT SENT',
          title: 'Enterprise CRM expansion',
          subtitle: 'Seats: $seats · $term · Valid for 30 days · Estimated subtotal $subtotal',
        ),
        const FigmaBadgeStatusCard(
          badge: 'PROTOTYPE ONLY',
          title: 'No quote has been issued',
          subtitle: 'The draft demonstrates the route from the account catalog. It does not write to the CRM.',
        ),
        FigmaPrimaryActionCard(
          label: 'Open Quotations & Proposals',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => CommercialQuotationsScreen(crmApi: crmApi)),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Return to account',
          onTap: () {
            Navigator.of(context)
              ..pop()
              ..pop();
          },
        ),
      ],
    );
  }
}

/// Figma node `144:34` — Contact Sales
class ContactSalesScreen extends StatefulWidget {
  const ContactSalesScreen({super.key});

  @override
  State<ContactSalesScreen> createState() => _ContactSalesScreenState();
}

class _ContactSalesScreenState extends State<ContactSalesScreen> {
  final _firstCtrl = TextEditingController(text: 'Alex');
  final _lastCtrl = TextEditingController(text: 'Morgan');
  final _emailCtrl = TextEditingController(text: 'alex@example.com');
  final _phoneCtrl = TextEditingController(text: '+1 202 555 0142');
  final _companyCtrl = TextEditingController(text: 'Northstar Logistics');
  final _titleCtrl = TextEditingController(text: 'Operations Lead');
  String _focus = 'Sales & operations';

  @override
  void dispose() {
    _firstCtrl.dispose();
    _lastCtrl.dispose();
    _emailCtrl.dispose();
    _phoneCtrl.dispose();
    _companyCtrl.dispose();
    _titleCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      topRightLabel: 'TENANTHRX / PUBLIC SITE',
      eyebrow: 'HRX TECH SOLUTIONS / PUBLIC',
      title: 'Contact Sales',
      subtitle: 'Request a guided enterprise session for your team.',
      footerText: 'TENANTHRX CRM • Sample data',
      children: [
        Container(
          padding: const EdgeInsets.all(14),
          decoration: context.hrx3dCard(radius: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _firstCtrl,
                      decoration: const InputDecoration(labelText: 'First Name *'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: TextField(
                      controller: _lastCtrl,
                      decoration: const InputDecoration(labelText: 'Last Name *'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _emailCtrl,
                decoration: const InputDecoration(labelText: 'Corporate Email *'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _phoneCtrl,
                decoration: const InputDecoration(labelText: 'Phone / Mobile *'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _companyCtrl,
                decoration: const InputDecoration(labelText: 'Company Name *'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _titleCtrl,
                decoration: const InputDecoration(labelText: 'Job Title'),
              ),
              const SizedBox(height: 10),
              DropdownButtonFormField<String>(
                initialValue: _focus,
                decoration: const InputDecoration(labelText: 'Primary Enterprise Focus'),
                items: const ['Sales & operations', 'Multi-tenant governance', 'AI & automation']
                    .map((f) => DropdownMenuItem(value: f, child: Text(f)))
                    .toList(),
                onChanged: (v) => setState(() => _focus = v ?? _focus),
              ),
              const SizedBox(height: 14),
              FigmaPrimaryActionCard(
                label: 'Request Guided Enterprise Session',
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const DemoRequestPreviewScreen()),
                ),
              ),
              Text(
                'Example fields only. This preview does not submit a request.',
                style: TextStyle(color: c.textSecondary, fontSize: 11.5),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Figma node `144:38` — Demo Request · Preview Confirmation
class DemoRequestPreviewScreen extends StatelessWidget {
  const DemoRequestPreviewScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      topRightLabel: 'TENANTHRX / PUBLIC SITE',
      eyebrow: 'CONTACT SALES / PREVIEW',
      title: 'Demo request preview',
      subtitle: 'See what happens after requesting a guided enterprise session.',
      footerText: 'TENANTHRX CRM • Sample data',
      children: [
        FigmaBadgeStatusCard(
          badge: 'NO REQUEST WAS SENT',
          title: 'Your next step in the live flow',
          subtitle: 'The sales team would follow up about your organization’s priorities and the guided session.',
          badgeColor: c.accent,
        ),
        FigmaPrimaryActionCard(
          label: 'Close Window',
          onTap: () => Navigator.of(context).popUntil((r) => r.isFirst),
        ),
        FigmaChevronNavCard(
          title: 'Contact Support',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const PublicSupportDeskScreen()),
          ),
        ),
      ],
    );
  }
}
