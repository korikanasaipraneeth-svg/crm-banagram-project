import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../shared/widgets/figma_page_chrome.dart';

/// Figma node `123:2` — About HRX Tech Solutions
class AboutHrxScreen extends StatelessWidget {
  const AboutHrxScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      topRightLabel: 'TENANTHRX / HRX TECH SOLUTIONS',
      eyebrow: 'PUBLIC SITE',
      title: 'About HRX Tech Solutions',
      subtitle: 'Multi-tenant enterprise CRM with AI orchestration across commercial teams.',
      footerText: 'HRX Tech Solutions • TenantHRX CRM',
      children: [
        const FigmaSectionHeading('Our mission'),
        Container(
          margin: const EdgeInsets.only(bottom: 18),
          padding: const EdgeInsets.all(14),
          decoration: context.hrx3dCard(radius: 16),
          child: Text(
            'Connect sales, business development, support, and executive teams on a unified, isolated multi-tenant revenue platform.',
            style: TextStyle(color: c.textSecondary, fontSize: 13.5, height: 1.45),
          ),
        ),
        const FigmaSectionHeading('What sets us apart'),
        const FigmaBadgeStatusCard(
          title: 'Global scale',
          subtitle: 'Built for teams operating across markets.',
        ),
        const FigmaBadgeStatusCard(
          title: 'Multi-tenant architecture',
          subtitle: 'Separate workspaces and data for each organization.',
        ),
        const FigmaBadgeStatusCard(
          title: 'Precision AI',
          subtitle: 'Lead scoring and outcome prediction.',
        ),
        const FigmaBadgeStatusCard(
          title: 'Enterprise ready',
          subtitle: 'Built for complex org hierarchies and reporting.',
        ),
        const SizedBox(height: 6),
        FigmaChevronNavCard(
          title: 'Explore careers',
          tint: c.accent,
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const CareersScreen()),
          ),
        ),
      ],
    );
  }
}

/// Figma node `123:6` — Careers at HRX
class CareersScreen extends StatelessWidget {
  const CareersScreen({super.key});

  static const List<(String team, String title, String location)> _roles = [
    ('Engineering', 'Senior AI Systems Engineer', 'San Francisco, CA · Hybrid'),
    ('Sales', 'Enterprise Account Executive', 'New York, NY · Remote'),
    ('Engineering', 'Platform Security Architect', 'London, UK · Hybrid'),
    ('Customer Support', 'Director of Customer Success', 'Austin, TX'),
  ];

  void _showApplySheet(BuildContext context, String roleTitle) {
    final emailCtrl = TextEditingController();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) => Padding(
        padding: EdgeInsets.fromLTRB(16, 4, 16, MediaQuery.of(ctx).viewInsets.bottom + 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Apply: $roleTitle', style: Theme.of(ctx).textTheme.titleLarge),
            const SizedBox(height: 8),
            Text(
              'Share your work email or LinkedIn profile to connect with HRX Recruiting.',
              style: TextStyle(color: context.hrx.textSecondary, fontSize: 13),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: emailCtrl,
              keyboardType: TextInputType.emailAddress,
              decoration: const InputDecoration(labelText: 'Work email'),
            ),
            const SizedBox(height: 14),
            ElevatedButton(
              onPressed: () {
                Navigator.pop(ctx);
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text('Interest recorded for $roleTitle.')),
                );
              },
              child: const Text('Submit application'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      topRightLabel: 'TENANTHRX / HRX TECH SOLUTIONS',
      eyebrow: 'PUBLIC SITE',
      title: 'Careers at HRX',
      subtitle: 'Build enterprise software for teams managing revenue at scale.',
      footerText: 'HRX Tech Solutions • TenantHRX CRM',
      children: [
        const FigmaSectionHeading('Open positions'),
        ..._roles.map(
          (r) => FigmaBadgeStatusCard(
            badge: r.$1.toUpperCase(),
            title: r.$2,
            subtitle: r.$3,
            badgeColor: c.accent,
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => CareerRoleDetailScreen(
                  department: r.$1,
                  title: r.$2,
                  location: r.$3,
                  onApply: () => _showApplySheet(context, r.$2),
                ),
              ),
            ),
          ),
        ),
        const SizedBox(height: 6),
        FigmaChevronNavCard(
          title: 'About HRX Tech Solutions',
          tint: c.accent,
          onTap: () => Navigator.of(context).pushReplacement(
            MaterialPageRoute(builder: (_) => const AboutHrxScreen()),
          ),
        ),
      ],
    );
  }
}

/// Figma nodes `169:70..169:82` — Career Role Detail Page
class CareerRoleDetailScreen extends StatelessWidget {
  final String department;
  final String title;
  final String location;
  final VoidCallback onApply;

  const CareerRoleDetailScreen({
    super.key,
    required this.department,
    required this.title,
    required this.location,
    required this.onApply,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      topRightLabel: 'TENANTHRX / HRX TECH SOLUTIONS',
      eyebrow: 'PUBLIC SITE / CAREERS',
      title: title,
      subtitle: 'Open position at HRX Tech Solutions',
      footerText: 'HRX Tech Solutions • TenantHRX CRM',
      children: [
        FigmaBadgeStatusCard(
          badge: 'LISTING DETAILS',
          title: department,
          subtitle: '$location · Full-time opportunity',
          badgeColor: c.accent,
        ),
        const FigmaBadgeStatusCard(
          title: 'Applications',
          subtitle: 'Share your work email to connect with HRX Recruiting.',
        ),
        FigmaPrimaryActionCard(
          label: 'Express interest',
          onTap: onApply,
        ),
        FigmaChevronNavCard(
          title: 'Return to open positions',
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}

/// Figma node `123:10` — Privacy & Terms
class PrivacyTermsScreen extends StatelessWidget {
  const PrivacyTermsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const FigmaPageScaffold(
      topRightLabel: 'TENANTHRX / HRX TECH SOLUTIONS',
      eyebrow: 'PUBLIC SITE',
      title: 'Privacy & Terms',
      subtitle: 'Last updated: October 2026',
      footerText: 'HRX Tech Solutions • TenantHRX CRM',
      children: [
        FigmaBadgeStatusCard(
          title: '1. Data Privacy Framework',
          subtitle:
              'At HRX Tech Solutions, your data security is our highest priority. Tenant isolation, field masking, and strict RBAC policies safeguard every organization.',
        ),
        FigmaBadgeStatusCard(
          title: '2. AI and Machine Learning Usage',
          subtitle:
              'Our AI features (including the Agentic Orchestrator and RAG Knowledge Base) enforce role-scoped permissions and record human-in-the-loop audit trails.',
        ),
        FigmaBadgeStatusCard(
          title: '3. Terms of Service',
          subtitle:
              'By utilizing the HRX Tech Solutions CRM platform, organizations agree to enterprise SLA governance and fair multi-tenant API stewardship.',
        ),
      ],
    );
  }
}

/// Figma node `123:14` — Support Desk
class PublicSupportDeskScreen extends StatefulWidget {
  const PublicSupportDeskScreen({super.key});

  @override
  State<PublicSupportDeskScreen> createState() => _PublicSupportDeskScreenState();
}

class _PublicSupportDeskScreenState extends State<PublicSupportDeskScreen> {
  final _emailCtrl = TextEditingController(text: 'alex@example.com');
  final _descCtrl = TextEditingController(text: 'I need help accessing my organization’s workspace.');
  String _category = 'Access & Permissions';

  @override
  void dispose() {
    _emailCtrl.dispose();
    _descCtrl.dispose();
    super.dispose();
  }

  void _showTopicSheet(String title, String detail) {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: Theme.of(ctx).textTheme.titleLarge),
            const SizedBox(height: 8),
            Text(detail, style: TextStyle(color: context.hrx.textSecondary, fontSize: 13.5, height: 1.45)),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      topRightLabel: 'TENANTHRX / HRX TECH SOLUTIONS',
      eyebrow: 'PUBLIC SITE',
      title: 'Support Desk',
      subtitle: 'Find help with access, billing, or technical issues.',
      footerText: 'HRX Tech Solutions • TenantHRX CRM',
      children: [
        FigmaBadgeStatusCard(
          title: 'Knowledge Base',
          subtitle: 'Tutorials, API documentation, and integration guides.',
          onTap: () => _showTopicSheet(
            'Knowledge Base',
            'Explore step-by-step setup guides for SSO, RBAC role mapping, webhook delivery, and mobile CRM deployment.',
          ),
        ),
        FigmaBadgeStatusCard(
          title: 'Community Forum',
          subtitle: 'Connect with enterprise administrators and developers.',
          onTap: () => _showTopicSheet(
            'Community Forum',
            'Join fellow Organization Admins and solutions architects sharing playbooks, AI prompts, and automation templates.',
          ),
        ),
        const SizedBox(height: 8),
        const FigmaSectionHeading('Contact support'),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: context.hrx3dCard(radius: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Work email', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              TextField(
                controller: _emailCtrl,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(hintText: 'alex@example.com'),
              ),
              const SizedBox(height: 12),
              Text('Issue category', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              DropdownButtonFormField<String>(
                initialValue: _category,
                items: const [
                  'Access & Permissions',
                  'Billing & Invoices',
                  'API & Integrations',
                  'Mobile App Support',
                ].map((cat) => DropdownMenuItem(value: cat, child: Text(cat))).toList(),
                onChanged: (v) => setState(() => _category = v ?? _category),
              ),
              const SizedBox(height: 12),
              Text('Description', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              TextField(
                controller: _descCtrl,
                maxLines: 3,
                decoration: const InputDecoration(hintText: 'Describe your issue...'),
              ),
              const SizedBox(height: 14),
              FigmaPrimaryActionCard(
                label: 'Submit ticket',
                onTap: () {
                  final email = _emailCtrl.text.trim().isEmpty ? 'alex@example.com' : _emailCtrl.text.trim();
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => SupportRequestSentScreen(
                        email: email,
                        category: _category,
                      ),
                    ),
                  );
                },
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Figma node `123:18` — Support request sent
class SupportRequestSentScreen extends StatelessWidget {
  final String email;
  final String category;

  const SupportRequestSentScreen({
    super.key,
    required this.email,
    required this.category,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      topRightLabel: 'TENANTHRX / HRX TECH SOLUTIONS',
      eyebrow: 'PUBLIC SITE',
      title: 'Message sent',
      subtitle: 'Your sample support request has been submitted.',
      footerText: 'HRX Tech Solutions • TenantHRX CRM',
      children: [
        FigmaBadgeStatusCard(
          badge: 'PREVIEW',
          title: category,
          subtitle: 'A reply would go to $email. No email was sent from the preview.',
          badgeColor: c.accent,
        ),
        const SizedBox(height: 4),
        FigmaChevronNavCard(
          title: 'Send another',
          tint: c.accent,
          onTap: () => Navigator.of(context).pop(),
        ),
        FigmaChevronNavCard(
          title: 'Back to the website',
          onTap: () => Navigator.of(context).popUntil((route) => route.isFirst),
        ),
      ],
    );
  }
}
