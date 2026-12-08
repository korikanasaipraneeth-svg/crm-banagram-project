import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../data/models/user_model.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/figma_page_chrome.dart';
import '../admin/system_monitoring_screen.dart';
import '../customer_portal/customer_portal_extensions.dart';
import '../customers/customers_screen.dart';
import '../operations/helpdesk_project_bde_screens.dart';
import '../sales/sales_desk_and_cross_tenant_screens.dart';
import '../workflows/mobile_workflow_screen.dart';

/// Figma node `123:42` — Workspace extensions hub.
class WorkspaceExtensionsScreen extends StatelessWidget {
  final UserModel user;
  final CrmApiService crmApi;
  final VoidCallback? onToggleTheme;

  const WorkspaceExtensionsScreen({
    super.key,
    required this.user,
    required this.crmApi,
    this.onToggleTheme,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'TENANTHRX CRM / APP LIBRARY',
      title: 'Workspace extensions',
      subtitle: 'Additional CRM workflows for customers, AI, and administration.',
      children: [
        FigmaPrimaryActionCard(
          label: 'Explore complete mobile workflows (307)',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const MobileWorkflowDirectoryScreen()),
          ),
        ),
        const FigmaSectionHeading('Customers & commerce'),
        FigmaChevronNavCard(
          title: 'Customer Accounts Directory',
          tint: c.accent,
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => Scaffold(
                appBar: AppBar(title: const Text('Customer Accounts')),
                body: CustomersScreen(crmApi: crmApi),
              ),
            ),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Commercial quotations',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => CommercialQuotationsScreen(crmApi: crmApi)),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Orders & billing',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => OrdersBillingScreen(crmApi: crmApi)),
          ),
        ),
        const SizedBox(height: 10),
        const FigmaSectionHeading('Administration'),
        FigmaChevronNavCard(
          title: 'Platform user directory',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => PlatformUserDirectoryScreen(crmApi: crmApi)),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Platform system monitoring',
          tint: c.accent,
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => PlatformSystemMonitoringScreen(
                crmApi: crmApi,
                onOpenHumanReview: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => AiHumanReviewScreen(crmApi: crmApi)),
                ),
              ),
            ),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Team resources',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => TeamResourcesScreen(
                crmApi: crmApi,
                onToggleTheme: onToggleTheme,
              ),
            ),
          ),
        ),
        const SizedBox(height: 10),
        const FigmaSectionHeading('AI & governance'),
        FigmaChevronNavCard(
          title: 'AI Command Center',
          tint: c.accent,
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => AiCommandCenterScreen(crmApi: crmApi, userRole: user.role),
            ),
          ),
        ),
        FigmaChevronNavCard(
          title: 'AI Agents · Human review',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => AiHumanReviewScreen(crmApi: crmApi)),
          ),
        ),
        FigmaChevronNavCard(
          title: 'RAG Knowledge Base',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => RagKnowledgeBaseScreen(crmApi: crmApi, defaultRole: user.role),
            ),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Operational performance',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => OperationalPerformanceScreen(crmApi: crmApi)),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Shared audit logs',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => SharedAuditLogsScreen(
                crmApi: crmApi,
                onOpenHumanReview: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => AiHumanReviewScreen(crmApi: crmApi)),
                ),
              ),
            ),
          ),
        ),
        const SizedBox(height: 10),
        const FigmaSectionHeading('Role desks & operations'),
        FigmaChevronNavCard(
          title: 'Sales Desk · Executive',
          tint: c.accent,
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => SalesDeskExecutiveScreen(crmApi: crmApi, onToggleTheme: onToggleTheme),
            ),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Cross-Tenant CRM',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => CrossTenantCrmScreen(crmApi: crmApi, onToggleTheme: onToggleTheme),
            ),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Project · Task board',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => ProjectTaskBoardScreen(crmApi: crmApi)),
          ),
        ),
        FigmaChevronNavCard(
          title: 'BDE · Qualification queue',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => BdeQualificationQueueScreen(crmApi: crmApi)),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Helpdesk · Ticket details',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => TicketDetailsScreen(crmApi: crmApi)),
          ),
        ),
        const SizedBox(height: 10),
        const FigmaSectionHeading('Portal & App Library'),
        FigmaChevronNavCard(
          title: 'Request negotiation',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const RequestNegotiationScreen()),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Edit configuration',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const EditConfigurationScreen()),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Schedule review',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const ScheduleReviewScreen()),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Organize Home',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const OrganizeHomeScreen()),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Manage Apps',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const ManageAppsScreen()),
          ),
        ),
      ],
    );
  }
}

/// Figma nodes `123:22` (Dark) & `123:26` (Light) — Team Resources & Documents
class TeamResourcesScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final VoidCallback? onToggleTheme;

  const TeamResourcesScreen({
    super.key,
    required this.crmApi,
    this.onToggleTheme,
  });

  @override
  State<TeamResourcesScreen> createState() => _TeamResourcesScreenState();
}

class _TeamResourcesScreenState extends State<TeamResourcesScreen> {
  List<Map<String, dynamic>> _resources = _fallbackResources;
  bool? _localDarkOverride;

  static const List<Map<String, dynamic>> _fallbackResources = [
    {
      'format': 'PDF',
      'title': 'Enterprise discovery battlecard',
      'subtitle': 'Sales Enablement · Dec 5',
    },
    {
      'format': 'DOCX',
      'title': 'Objection handling playbook',
      'subtitle': 'Sales Enablement · Dec 3',
    },
    {
      'format': 'XLSX',
      'title': 'Enterprise pricing calculator',
      'subtitle': 'Revenue Operations · Dec 2',
    },
    {
      'format': 'DOCX',
      'title': 'Master services agreement',
      'subtitle': 'Commercial templates · Nov 28',
    },
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final rows = await widget.crmApi.fetchModuleList(
        '/api/v1/team/documents',
        keys: const ['documents', 'resources', 'data', 'items'],
      );
      if (mounted && rows.isNotEmpty) {
        setState(() => _resources = rows);
      }
    } catch (_) {
      // Keep sample resources offline
    }
  }

  void _toggleMode(BuildContext context) {
    if (widget.onToggleTheme != null) {
      widget.onToggleTheme!();
    } else {
      final isCurrentlyDark = _localDarkOverride ?? (Theme.of(context).brightness == Brightness.dark);
      setState(() => _localDarkOverride = !isCurrentlyDark);
    }
  }

  @override
  Widget build(BuildContext context) {
    final effectiveDark = _localDarkOverride ?? (Theme.of(context).brightness == Brightness.dark);
    final inner = Theme(
      data: effectiveDark ? AppTheme.darkTheme : AppTheme.lightTheme,
      child: Builder(
        builder: (themedContext) {
          final c = themedContext.hrx;
          return FigmaPageScaffold(
            eyebrow: 'TEAM LEAD / KNOWLEDGE ASSETS',
            title: 'Team Resources & Documents',
            subtitle: 'Sales playbooks, contract templates, and calculators shared across the team.',
            onRefresh: _load,
            children: [
              FigmaPrimaryActionCard(
                label: 'Upload resource',
                onTap: () => Navigator.of(themedContext)
                    .push<Map<String, dynamic>>(
                  MaterialPageRoute(
                    builder: (_) => UploadResourceScreen(crmApi: widget.crmApi),
                  ),
                )
                    .then((created) {
                  if (created != null && mounted) {
                    setState(() => _resources = [created, ..._resources]);
                  }
                }),
              ),
              const SizedBox(height: 8),
              const FigmaSectionHeading('Recent resources'),
              ..._resources.map((r) {
                final badge = (r['format'] ?? r['fileType'] ?? 'PDF').toString().toUpperCase();
                final title = (r['title'] ?? r['name'] ?? r['fileName'] ?? 'Resource').toString();
                final sub = (r['subtitle'] ?? '${r['category'] ?? 'Sales Enablement'} · ${r['updatedAt'] ?? 'Recent'}').toString();
                return FigmaBadgeStatusCard(
                  badge: badge,
                  title: title,
                  subtitle: sub,
                  badgeColor: badge == 'XLSX' ? c.goldText : c.accent,
                );
              }),
              const SizedBox(height: 6),
              FigmaChevronNavCard(
                title: effectiveDark ? 'View in light mode' : 'View in dark mode',
                tint: c.accent,
                onTap: () => _toggleMode(themedContext),
              ),
              FigmaChevronNavCard(
                title: 'Team calendar',
                onTap: () => Navigator.of(themedContext).push(
                  MaterialPageRoute(
                    builder: (_) => TeamCalendarScreen(
                      crmApi: widget.crmApi,
                      onToggleTheme: widget.onToggleTheme,
                    ),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
    return inner;
  }
}

/// Figma node `123:30` — Team Calendar
class TeamCalendarScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final VoidCallback? onToggleTheme;

  const TeamCalendarScreen({
    super.key,
    required this.crmApi,
    this.onToggleTheme,
  });

  @override
  State<TeamCalendarScreen> createState() => _TeamCalendarScreenState();
}

class _TeamCalendarScreenState extends State<TeamCalendarScreen> {
  List<Map<String, dynamic>> _events = _fallbackEvents;
  bool? _localDarkOverride;

  static const List<Map<String, dynamic>> _fallbackEvents = [
    {
      'time': '10:00 AM',
      'title': 'Daily Squad Sync',
      'detail': '9 members · Blockers & priority deal handoffs',
    },
    {
      'time': '02:30 PM',
      'title': 'Acme Enterprise QBR',
      'detail': 'With Rohan Verma & VP Procurement',
    },
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final rows = await widget.crmApi.fetchModuleList(
        '/api/v1/team/calendar',
        keys: const ['events', 'slots', 'calendar', 'data', 'items'],
      );
      if (mounted && rows.isNotEmpty) {
        setState(() => _events = rows);
      }
    } catch (_) {
      // Keep daily squad schedule defaults
    }
  }

  @override
  Widget build(BuildContext context) {
    final effectiveDark = _localDarkOverride ?? (Theme.of(context).brightness == Brightness.dark);
    return Theme(
      data: effectiveDark ? AppTheme.darkTheme : AppTheme.lightTheme,
      child: Builder(
        builder: (themedCtx) {
          final c = themedCtx.hrx;
          return FigmaPageScaffold(
            eyebrow: 'TEAM LEAD / SCHEDULE',
            title: 'Team Calendar',
            subtitle: 'Monday, December 7 · India Standard Time',
            onRefresh: _load,
            children: [
              const FigmaSectionHeading('Today'),
              ..._events.map(
                (ev) => FigmaBadgeStatusCard(
                  badge: (ev['time'] ?? ev['startTime'] ?? '10:00 AM').toString(),
                  title: (ev['title'] ?? ev['summary'] ?? 'Team Meeting').toString(),
                  subtitle: (ev['detail'] ?? ev['description'] ?? 'Team session').toString(),
                  badgeColor: c.accent,
                ),
              ),
              const SizedBox(height: 6),
              FigmaChevronNavCard(
                title: effectiveDark ? 'View in light mode' : 'View in dark mode',
                tint: c.accent,
                onTap: () {
                  if (widget.onToggleTheme != null) {
                    widget.onToggleTheme!();
                  } else {
                    setState(() => _localDarkOverride = !effectiveDark);
                  }
                },
              ),
              FigmaChevronNavCard(
                title: 'Team documents',
                onTap: () => Navigator.of(themedCtx).pushReplacement(
                  MaterialPageRoute(
                    builder: (_) => TeamResourcesScreen(
                      crmApi: widget.crmApi,
                      onToggleTheme: widget.onToggleTheme,
                    ),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

/// Figma node `123:34` — Upload squad resource
class UploadResourceScreen extends StatefulWidget {
  final CrmApiService crmApi;

  const UploadResourceScreen({super.key, required this.crmApi});

  @override
  State<UploadResourceScreen> createState() => _UploadResourceScreenState();
}

class _UploadResourceScreenState extends State<UploadResourceScreen> {
  final _titleCtrl = TextEditingController(text: 'Q4 discovery checklist');
  String _category = 'Playbook';
  String _format = 'PDF';
  bool _saving = false;

  @override
  void dispose() {
    _titleCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final title = _titleCtrl.text.trim().isEmpty ? 'Q4 discovery checklist' : _titleCtrl.text.trim();
    setState(() => _saving = true);
    try {
      await widget.crmApi.postAction('/api/v1/team/documents', body: {
        'title': title,
        'category': _category,
        'format': _format,
      });
    } catch (_) {
      // Allow preview flow even when offline
    }
    if (!mounted) return;
    setState(() => _saving = false);
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(
        builder: (_) => ResourceUploadedScreen(
          title: title,
          category: _category,
          format: _format,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final cleanTitle = _titleCtrl.text.trim().isEmpty ? 'Q4 discovery checklist' : _titleCtrl.text.trim();
    return FigmaPageScaffold(
      eyebrow: 'TEAM LEAD / KNOWLEDGE ASSETS',
      title: 'Upload squad resource',
      subtitle: 'Add a document to your team’s resource library.',
      children: [
        Container(
          padding: const EdgeInsets.all(14),
          decoration: context.hrx3dCard(radius: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Document title', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              TextField(
                controller: _titleCtrl,
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(hintText: 'Q4 discovery checklist'),
              ),
              const SizedBox(height: 12),
              Text('Category', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              DropdownButtonFormField<String>(
                initialValue: _category,
                items: const ['Playbook', 'Sales Enablement', 'Revenue Operations', 'Commercial templates']
                    .map((cat) => DropdownMenuItem(value: cat, child: Text(cat)))
                    .toList(),
                onChanged: (v) => setState(() => _category = v ?? _category),
              ),
              const SizedBox(height: 12),
              Text('Format', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              DropdownButtonFormField<String>(
                initialValue: _format,
                items: const ['PDF', 'DOCX', 'XLSX', 'PPTX']
                    .map((f) => DropdownMenuItem(value: f, child: Text(f)))
                    .toList(),
                onChanged: (v) => setState(() => _format = v ?? _format),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        FigmaBadgeStatusCard(
          badge: 'SAMPLE FILE',
          title: '$cleanTitle.${_format.toLowerCase()}',
          subtitle: 'Supports PDF, DOCX, XLSX, and PPTX.',
          badgeColor: c.accent,
        ),
        const SizedBox(height: 4),
        FigmaPrimaryActionCard(
          label: _saving ? 'Uploading...' : 'Confirm upload',
          onTap: _saving ? null : _submit,
        ),
        FigmaChevronNavCard(
          title: 'Cancel',
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}

/// Figma node `123:38` — Squad resource uploaded
class ResourceUploadedScreen extends StatelessWidget {
  final String title;
  final String category;
  final String format;

  const ResourceUploadedScreen({
    super.key,
    required this.title,
    required this.category,
    required this.format,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'TEAM LEAD / KNOWLEDGE ASSETS',
      title: 'Resource uploaded',
      subtitle: 'The sample resource is ready to review.',
      children: [
        FigmaBadgeStatusCard(
          badge: 'PREVIEW',
          title: title,
          subtitle: '$category · $format · Just now',
          badgeColor: c.accent,
        ),
        const SizedBox(height: 4),
        FigmaChevronNavCard(
          title: 'Back to resources',
          tint: c.accent,
          onTap: () => Navigator.of(context).pop({
            'format': format,
            'title': title,
            'subtitle': '$category · Just now',
          }),
        ),
      ],
    );
  }
}

/// Figma node `123:46` — AI Command Center
class AiCommandCenterScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final String userRole;

  const AiCommandCenterScreen({
    super.key,
    required this.crmApi,
    this.userRole = 'Sales Manager',
  });

  @override
  State<AiCommandCenterScreen> createState() => _AiCommandCenterScreenState();
}

class _AiCommandCenterScreenState extends State<AiCommandCenterScreen> {
  String _pendingCount = '3';
  String _criticalRisk = '1';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final queue = await widget.crmApi.getHitlQueue();
      if (mounted && queue.isNotEmpty) {
        final critical = queue.where((q) => '${q['priority'] ?? q['risk'] ?? ''}'.toUpperCase().contains('HIGH') || '${q['risk'] ?? ''}'.toUpperCase().contains('CRIT')).length;
        setState(() {
          _pendingCount = '${queue.length}';
          _criticalRisk = critical > 0 ? '$critical' : '1';
        });
      }
    } catch (_) {
      // Keep snapshot KPI values
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'AI STUDIO / OPERATIONAL AI',
      title: 'AI Command Center',
      subtitle: 'Triage signals and review sensitive actions proposed by copilots.',
      onRefresh: _load,
      children: [
        FigmaKpiPair(
          leftLabel: 'Pending review',
          leftValue: _pendingCount,
          leftColor: c.accent,
          rightLabel: 'Critical risk',
          rightValue: _criticalRisk,
          rightColor: AppColors.brandGold,
        ),
        const SizedBox(height: 18),
        const FigmaSectionHeading('Needs your attention'),
        Container(
          margin: const EdgeInsets.only(bottom: 12),
          padding: const EdgeInsets.all(14),
          decoration: context.hrx3dCard(radius: 16, tint: AppColors.brandGold),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const FigmaBadgeStatusCard(
                badge: 'HIGH PRIORITY',
                title: 'Deal Copilot',
                subtitle: 'Proposes an ownership handoff for Apex Logistics Ltd.',
                badgeColor: AppColors.brandGold,
              ),
              FigmaPrimaryActionCard(
                label: 'Review & adjudicate',
                color: AppColors.brandTeal,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => AiHumanReviewScreen(crmApi: widget.crmApi)),
                ),
              ),
            ],
          ),
        ),
        FigmaChevronNavCard(
          title: 'Test knowledge retrieval',
          subtitle: 'Check which documents a role can retrieve.',
          tint: c.accent,
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => RagKnowledgeBaseScreen(
                crmApi: widget.crmApi,
                defaultRole: widget.userRole,
              ),
            ),
          ),
        ),
      ],
    );
  }
}

/// Figma node `123:50` — AI Agents · Human review
class AiHumanReviewScreen extends StatefulWidget {
  final CrmApiService crmApi;

  const AiHumanReviewScreen({super.key, required this.crmApi});

  @override
  State<AiHumanReviewScreen> createState() => _AiHumanReviewScreenState();
}

class _AiHumanReviewScreenState extends State<AiHumanReviewScreen> {
  String _itemId = 'hitl-demo-1';
  String _actionTitle = 'Account ownership handoff';
  String _description = 'Deal Copilot proposes moving Apex Logistics Ltd. to Enterprise Squad A.';
  String _rationale = 'The account is expanding and has an open renewal quote requiring enterprise specialist coverage.';
  final String _reviewer = 'Sales Lead · Sample workspace';
  bool _submitting = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final queue = await widget.crmApi.getHitlQueue();
      if (mounted && queue.isNotEmpty) {
        final first = queue.first;
        setState(() {
          _itemId = (first['id'] ?? _itemId).toString();
          _actionTitle = (first['title'] ?? first['actionType'] ?? _actionTitle).toString();
          _description = (first['description'] ?? first['summary'] ?? _description).toString();
          if (first['rationale'] != null) _rationale = first['rationale'].toString();
        });
      }
    } catch (_) {
      // Keep preview payload
    }
  }

  Future<void> _approve() async {
    setState(() => _submitting = true);
    try {
      await widget.crmApi.actOnHitl(_itemId, 'APPROVE');
    } catch (_) {
      // Offline preview continues gracefully
    }
    if (!mounted) return;
    setState(() => _submitting = false);
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(
        builder: (_) => AiReviewRecordedScreen(crmApi: widget.crmApi),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'AI STUDIO / HUMAN OVERSIGHT',
      title: 'AI Agents',
      subtitle: 'Review a proposed action before it changes a customer record.',
      children: [
        const FigmaSectionHeading('Human-in-the-loop queue'),
        FigmaBadgeStatusCard(
          badge: 'PENDING',
          title: _actionTitle,
          subtitle: _description,
          badgeColor: AppColors.brandGold,
        ),
        FigmaBadgeStatusCard(
          title: 'Rationale',
          subtitle: _rationale,
        ),
        FigmaBadgeStatusCard(
          title: 'Reviewer',
          subtitle: _reviewer,
        ),
        const SizedBox(height: 4),
        FigmaPrimaryActionCard(
          label: _submitting ? 'Approving...' : 'Approve preview',
          color: c.accent,
          onTap: _submitting ? null : _approve,
        ),
      ],
    );
  }
}

/// Figma node `123:54` — AI review recorded
class AiReviewRecordedScreen extends StatelessWidget {
  final CrmApiService crmApi;

  const AiReviewRecordedScreen({super.key, required this.crmApi});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'AI STUDIO / HUMAN OVERSIGHT',
      title: 'Review recorded',
      subtitle: 'The sample ownership handoff was approved in the workspace preview.',
      children: [
        FigmaBadgeStatusCard(
          badge: 'APPROVED',
          title: 'Apex Logistics Ltd.',
          subtitle: 'Reviewed by Sales Lead · Deal Copilot request',
          badgeColor: c.accent,
        ),
        const SizedBox(height: 4),
        FigmaChevronNavCard(
          title: 'Return to command center',
          tint: c.accent,
          onTap: () => Navigator.of(context).pop(),
        ),
        FigmaChevronNavCard(
          title: 'View audit records',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => SharedAuditLogsScreen(crmApi: crmApi)),
          ),
        ),
      ],
    );
  }
}

/// Figma node `123:58` — RAG Knowledge Base
class RagKnowledgeBaseScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final String defaultRole;

  const RagKnowledgeBaseScreen({
    super.key,
    required this.crmApi,
    this.defaultRole = 'Sales Manager',
  });

  @override
  State<RagKnowledgeBaseScreen> createState() => _RagKnowledgeBaseScreenState();
}

class _RagKnowledgeBaseScreenState extends State<RagKnowledgeBaseScreen> {
  final _queryCtrl = TextEditingController(
    text: 'What approval is required for an enterprise discount?',
  );
  late String _actingRole;
  bool _running = false;

  static const List<String> _roles = [
    'Sales Manager',
    'Organization Admin',
    'Team Lead',
    'Sales Executive',
    'Platform Admin',
  ];

  @override
  void initState() {
    super.initState();
    _actingRole = _roles.contains(widget.defaultRole) ? widget.defaultRole : 'Sales Manager';
  }

  @override
  void dispose() {
    _queryCtrl.dispose();
    super.dispose();
  }

  Future<void> _runQuery() async {
    final query = _queryCtrl.text.trim().isEmpty
        ? 'What approval is required for an enterprise discount?'
        : _queryCtrl.text.trim();
    setState(() => _running = true);
    var docTitle = 'Enterprise Discount Policy';
    var snippet = 'This result is limited to material permitted for $_actingRole.';
    try {
      final results = await widget.crmApi.ragSearch(query);
      if (results.isNotEmpty) {
        docTitle = (results.first['title'] ?? results.first['document'] ?? docTitle).toString();
        snippet = (results.first['snippet'] ?? results.first['content'] ?? snippet).toString();
      }
    } catch (_) {
      // Fall back cleanly to scoped sample policy card
    }
    if (!mounted) return;
    setState(() => _running = false);
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => KnowledgeRetrievalResultScreen(
          query: query,
          actingRole: _actingRole,
          matchedDocument: docTitle,
          snippet: snippet,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'AI STUDIO / KNOWLEDGE',
      title: 'RAG Knowledge Base',
      subtitle: 'Test a query against role-scoped documents.',
      children: [
        const FigmaSectionHeading('Permission-aware retrieval'),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: context.hrx3dCard(radius: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Sample query', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              TextField(
                controller: _queryCtrl,
                maxLines: 2,
                decoration: const InputDecoration(hintText: 'Ask a policy or playbook question...'),
              ),
              const SizedBox(height: 12),
              Text('Acting role', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              DropdownButtonFormField<String>(
                initialValue: _actingRole,
                items: _roles.map((r) => DropdownMenuItem(value: r, child: Text(r))).toList(),
                onChanged: (v) => setState(() => _actingRole = v ?? _actingRole),
              ),
              const SizedBox(height: 14),
              FigmaPrimaryActionCard(
                label: _running ? 'Searching...' : 'Run sample query',
                onTap: _running ? null : _runQuery,
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        const FigmaSectionHeading('Indexed documents'),
        FigmaBadgeStatusCard(
          badge: 'INDEXED',
          title: 'Enterprise Discount Policy',
          subtitle: 'Sales Manager, Org Admin',
          badgeColor: c.accent,
        ),
        FigmaBadgeStatusCard(
          badge: 'INDEXED',
          title: 'Customer Renewal Playbook',
          subtitle: 'Sales Manager, Team Lead',
          badgeColor: c.accent,
        ),
      ],
    );
  }
}

/// Figma node `123:62` — Knowledge retrieval result
class KnowledgeRetrievalResultScreen extends StatelessWidget {
  final String query;
  final String actingRole;
  final String matchedDocument;
  final String snippet;

  const KnowledgeRetrievalResultScreen({
    super.key,
    required this.query,
    required this.actingRole,
    required this.matchedDocument,
    required this.snippet,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'AI STUDIO / KNOWLEDGE',
      title: 'Retrieval result',
      subtitle: 'Query run as $actingRole in the sample workspace.',
      children: [
        FigmaBadgeStatusCard(
          badge: 'ACL MATCH',
          title: matchedDocument,
          subtitle: snippet,
          badgeColor: c.accent,
        ),
        FigmaBadgeStatusCard(
          title: 'Query',
          subtitle: query,
        ),
        const SizedBox(height: 4),
        FigmaChevronNavCard(
          title: 'Run another query',
          tint: c.accent,
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}

/// Figma node `123:150` — Commercial Quotations & Proposals
class CommercialQuotationsScreen extends StatefulWidget {
  final CrmApiService crmApi;

  const CommercialQuotationsScreen({super.key, required this.crmApi});

  @override
  State<CommercialQuotationsScreen> createState() => _CommercialQuotationsScreenState();
}

class _CommercialQuotationsScreenState extends State<CommercialQuotationsScreen> {
  List<Map<String, dynamic>> _quotations = _fallbackQuotations;

  static const List<Map<String, dynamic>> _fallbackQuotations = [
    {
      'status': 'SENT',
      'title': 'QT-4088 · Zenith Logistics',
      'subtitle': '\$47,500 · Awaiting e-signature',
      'amount': 47500,
    },
    {
      'status': 'DRAFT',
      'title': 'QT-4089 · Apex Logistics Ltd.',
      'subtitle': '\$48,000 · Enterprise CRM annual plan',
      'amount': 48000,
    },
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final rows = await widget.crmApi.fetchModuleList(
        '/api/v1/quotations',
        keys: const ['quotations', 'quotes', 'data', 'items'],
      );
      if (mounted && rows.isNotEmpty) {
        setState(() => _quotations = rows);
      }
    } catch (_) {
      // Keep clean proposal snapshot
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final total = _quotations.fold<double>(
      0,
      (sum, q) => sum + (double.tryParse('${q['total_amount'] ?? q['totalAmount'] ?? q['amount'] ?? 0}') ?? 0),
    );
    final totalLabel = total >= 1000 ? '\$${(total / 1000).toStringAsFixed(1)}K' : '\$${total.toStringAsFixed(0)}';

    return FigmaPageScaffold(
      eyebrow: 'CRM / COMMERCE',
      title: 'Commercial Quotations',
      subtitle: 'Review line-item quotes and track proposals.',
      onRefresh: _load,
      children: [
        FigmaKpiPair(
          leftLabel: 'Open quotations',
          leftValue: '${_quotations.length}',
          leftColor: c.accent,
          rightLabel: 'Open quote value',
          rightValue: totalLabel,
          rightColor: c.textPrimary,
        ),
        const SizedBox(height: 18),
        const FigmaSectionHeading('Recent quotations'),
        ..._quotations.map((q) {
          final status = (q['status'] ?? 'DRAFT').toString().toUpperCase();
          final title = (q['title'] ?? '${q['quoteNumber'] ?? 'QT'} · ${q['customerName'] ?? 'Enterprise Account'}').toString();
          final sub = (q['subtitle'] ?? '\$${q['total_amount'] ?? q['amount'] ?? 0} · Commercial proposal').toString();
          return FigmaBadgeStatusCard(
            badge: status,
            title: title,
            subtitle: sub,
            badgeColor: status == 'SENT' ? c.accent : AppColors.brandGold,
          );
        }),
        const SizedBox(height: 4),
        FigmaChevronNavCard(
          title: 'Open orders & billing',
          tint: c.accent,
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => OrdersBillingScreen(crmApi: widget.crmApi)),
          ),
        ),
      ],
    );
  }
}

/// Figma node `123:154` — Orders & Billing
class OrdersBillingScreen extends StatefulWidget {
  final CrmApiService crmApi;

  const OrdersBillingScreen({super.key, required this.crmApi});

  @override
  State<OrdersBillingScreen> createState() => _OrdersBillingScreenState();
}

class _OrdersBillingScreenState extends State<OrdersBillingScreen> {
  List<Map<String, dynamic>> _items = _fallbackItems;

  static const List<Map<String, dynamic>> _fallbackItems = [
    {
      'status': 'CONFIRMED',
      'title': 'SO-4092 · Apex Logistics Ltd.',
      'subtitle': '\$48,000 · Enterprise CRM annual plan',
      'amount': 48000,
    },
    {
      'status': 'OPEN',
      'title': 'INV-4081 · Apex Logistics Ltd.',
      'subtitle': '\$48,000 · Due Dec 31',
      'amount': 48000,
    },
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final invoices = await widget.crmApi.getInvoices();
      if (mounted && invoices.isNotEmpty) {
        setState(() {
          _items = invoices
              .map((inv) => {
                    'status': inv.status.toUpperCase(),
                    'title': '${inv.id} · ${inv.customerId ?? 'Account'}',
                    'subtitle': '\$${inv.amount.toStringAsFixed(0)} · ${inv.dueDate}',
                    'amount': inv.amount,
                  })
              .toList();
        });
      }
    } catch (_) {
      // Keep billing ledger snapshot
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final openInvoices = _items.where((i) => '${i['status']}'.toUpperCase() != 'PAID' && '${i['status']}'.toUpperCase() != 'CONFIRMED').toList();
    final openValue = (openInvoices.isNotEmpty ? openInvoices : _items).fold<double>(
      0,
      (sum, i) => sum + (double.tryParse('${i['amount'] ?? 0}') ?? 0),
    );
    final openLabel = openValue >= 1000 ? '\$${(openValue / 1000).toStringAsFixed(0)}K' : '\$${openValue.toStringAsFixed(0)}';

    return FigmaPageScaffold(
      eyebrow: 'CRM / COMMERCE',
      title: 'Orders & Billing',
      subtitle: 'Track fulfillment, receivables, and settlement.',
      onRefresh: _load,
      children: [
        FigmaKpiPair(
          leftLabel: 'Open receivables',
          leftValue: openLabel,
          leftColor: c.accent,
          rightLabel: 'Open invoice',
          rightValue: '${openInvoices.isEmpty ? 1 : openInvoices.length}',
          rightColor: c.textPrimary,
        ),
        const SizedBox(height: 18),
        const FigmaSectionHeading('Orders & invoices'),
        ..._items.map((item) {
          final status = (item['status'] ?? 'OPEN').toString().toUpperCase();
          return FigmaBadgeStatusCard(
            badge: status,
            title: (item['title'] ?? 'Order').toString(),
            subtitle: (item['subtitle'] ?? '').toString(),
            badgeColor: status == 'CONFIRMED' ? c.accent : AppColors.brandGold,
          );
        }),
        const SizedBox(height: 4),
        FigmaChevronNavCard(
          title: 'Open customer account',
          tint: c.accent,
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => Scaffold(
                appBar: AppBar(title: const Text('Customer Accounts')),
                body: CustomersScreen(crmApi: widget.crmApi),
              ),
            ),
          ),
        ),
        FigmaChevronNavCard(
          title: 'View commercial quotations',
          onTap: () => Navigator.of(context).pushReplacement(
            MaterialPageRoute(builder: (_) => CommercialQuotationsScreen(crmApi: widget.crmApi)),
          ),
        ),
      ],
    );
  }
}
