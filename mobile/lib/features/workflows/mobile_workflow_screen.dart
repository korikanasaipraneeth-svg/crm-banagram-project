import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../shared/widgets/figma_page_chrome.dart';
import 'mobile_workflow_catalog.dart';

/// Figma node `180:2` — Mobile Workflow Directory (`MF / hub`) with live search across all 307 screens.
class MobileWorkflowDirectoryScreen extends StatefulWidget {
  const MobileWorkflowDirectoryScreen({super.key});

  @override
  State<MobileWorkflowDirectoryScreen> createState() => _MobileWorkflowDirectoryScreenState();
}

class _MobileWorkflowDirectoryScreenState extends State<MobileWorkflowDirectoryScreen> {
  String _query = '';

  static const List<(String slug, String title, String subtitle)> _hubs = [
    ('sales', 'Sales & lead operations', 'Lead capture, CSV import, BANT, merge, quotes'),
    ('comms', 'Communications & automation', 'Chatter, inbox, AI reply drafts, workflow rules'),
    ('commerce', 'Products, purchase & finance', 'Catalog, POs, invoices, subscriptions'),
    ('people', 'People, time & delivery', 'Workforce, attendance, timesheets, tasks'),
    ('admin', 'Administration workflows', 'Tenants, users, permissions, security & health'),
    ('config', 'CRM configuration & intelligence', 'Custom fields, AI studio, RAG & audit'),
    ('public', 'Public security & contact', 'HITL governance, privacy, contact HRX'),
    ('support', 'Support & escalations', 'Helpdesk, SLAs, regional & platform resolution'),
    ('payment.methods', 'Payment methods', 'Settlement, cards, wire & billing preferences'),
  ];

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final matches = _query.isEmpty
        ? <MobileWorkflowSpec>[]
        : kMobileWorkflowCatalog.values
            .where((w) =>
                w.title.toLowerCase().contains(_query.toLowerCase()) ||
                w.slug.toLowerCase().contains(_query.toLowerCase()))
            .take(30)
            .toList();

    return FigmaPageScaffold(
      eyebrow: 'MOBILE WORKFLOWS / DIRECTORY',
      title: 'Mobile workflow directory',
      subtitle: 'Explore all ${kMobileWorkflowCatalog.length} connected mobile workflows across CRM, AI, HR, Commerce, and Governance.',
      children: [
        TextField(
          onChanged: (v) => setState(() => _query = v.trim()),
          decoration: const InputDecoration(
            hintText: 'Search 307 mobile workflows...',
            prefixIcon: Icon(Icons.search, size: 20),
          ),
        ),
        const SizedBox(height: 16),
        if (_query.isNotEmpty) ...[
          FigmaSectionHeading('Matching workflows (${matches.length})'),
          if (matches.isEmpty)
            const FigmaBadgeStatusCard(
              title: 'No matching workflows',
              subtitle: 'Try searching by module name such as lead, quote, invoice, or audit.',
            )
          else
            ...matches.map(
              (m) => FigmaChevronNavCard(
                title: m.title,
                subtitle: '${m.eyebrow} · ${m.slug}',
                tint: c.accent,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => MobileWorkflowScreen(slug: m.slug)),
                ),
              ),
            ),
        ] else ...[
          const FigmaSectionHeading('Application coverage'),
          ..._hubs.map(
            (h) => FigmaChevronNavCard(
              title: h.$2,
              subtitle: h.$3,
              tint: c.accent,
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => MobileWorkflowScreen(slug: h.$1)),
              ),
            ),
          ),
        ],
      ],
    );
  }
}

/// Renders any of the 307 Figma `180:*` workflow screens by `slug`.
class MobileWorkflowScreen extends StatelessWidget {
  final String slug;

  const MobileWorkflowScreen({super.key, required this.slug});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final spec = kMobileWorkflowCatalog[slug] ??
        MobileWorkflowSpec(
          slug: slug,
          title: slug,
          eyebrow: 'MOBILE WORKFLOW',
          subtitle: 'Connected workspace workflow.',
          details: const [],
          gotos: const ['hub'],
        );

    final doneSlug = '$slug.done';
    final hasDone = !slug.endsWith('.done') && kMobileWorkflowCatalog.containsKey(doneSlug);

    return FigmaPageScaffold(
      eyebrow: spec.eyebrow,
      title: spec.title,
      subtitle: spec.subtitle,
      children: [
        if (spec.details.isNotEmpty) ...[
          for (var i = 0; i < spec.details.length; i += 2)
            FigmaBadgeStatusCard(
              badge: i == 0 ? (slug.endsWith('.done') ? '✓ COMPLETE' : 'WORKFLOW') : null,
              title: spec.details[i],
              subtitle: (i + 1 < spec.details.length) ? spec.details[i + 1] : spec.subtitle,
              badgeColor: i == 0 ? c.accent : null,
            ),
        ] else
          FigmaBadgeStatusCard(
            badge: slug.endsWith('.done') ? '✓ COMPLETE' : 'PREVIEW',
            title: spec.title,
            subtitle: spec.subtitle,
            badgeColor: c.accent,
          ),
        if (hasDone) ...[
          const SizedBox(height: 6),
          FigmaPrimaryActionCard(
            label: 'Run & preview result',
            onTap: () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => MobileWorkflowScreen(slug: doneSlug)),
            ),
          ),
        ],
        if (spec.gotos.isNotEmpty) ...[
          const SizedBox(height: 8),
          const FigmaSectionHeading('Connected workflows'),
          ...spec.gotos.map((targetSlug) {
            final target = kMobileWorkflowCatalog[targetSlug];
            return FigmaChevronNavCard(
              title: target?.title ?? targetSlug,
              subtitle: target?.eyebrow,
              tint: targetSlug == 'hub' ? c.accent : null,
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => MobileWorkflowScreen(slug: targetSlug)),
              ),
            );
          }),
        ],
      ],
    );
  }
}
