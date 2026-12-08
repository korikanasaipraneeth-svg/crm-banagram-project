import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/figma_page_chrome.dart';

/// Figma node `155:2` — Helpdesk · Ticket details
class TicketDetailsScreen extends StatelessWidget {
  final CrmApiService crmApi;
  final String ticketCode;
  final String subject;
  final String account;

  const TicketDetailsScreen({
    super.key,
    required this.crmApi,
    this.ticketCode = 'TKT-4819',
    this.subject = 'SSO token refresh',
    this.account = 'Acme Enterprise · Assigned to Priya Nair',
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'HELPDESK',
      title: 'Ticket details',
      subtitle: 'Follow the issue timeline and coordinate an update.',
      children: [
        FigmaBadgeStatusCard(
          badge: '$ticketCode · P1',
          title: subject,
          subtitle: account,
          badgeColor: AppColors.danger,
        ),
        const FigmaSectionHeading('Activities'),
        FigmaBadgeStatusCard(
          badge: 'URGENT',
          title: 'SLA response due',
          subtitle: '42 minutes remaining · First response',
          badgeColor: AppColors.brandGold,
        ),
        const FigmaBadgeStatusCard(
          title: 'Priya Nair assigned',
          subtitle: 'Today · 10:12 AM',
        ),
        const FigmaBadgeStatusCard(
          title: 'Ticket opened',
          subtitle: 'Today · 9:54 AM · Customer portal',
        ),
        const SizedBox(height: 6),
        FigmaPrimaryActionCard(
          label: 'Open Chatter',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => TicketChatterScreen(ticketCode: ticketCode, subject: subject),
            ),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Escalate ticket',
          tint: AppColors.brandGold,
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const EscalateTicketScreen()),
          ),
        ),
        FigmaChevronNavCard(
          title: 'Review resolution',
          tint: c.accent,
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const PlatformReviewResolutionScreen()),
          ),
        ),
      ],
    );
  }
}

/// Figma node `155:6` — Helpdesk · Chatter
class TicketChatterScreen extends StatefulWidget {
  final String ticketCode;
  final String subject;

  const TicketChatterScreen({
    super.key,
    this.ticketCode = 'TKT-4819',
    this.subject = 'SSO token refresh',
  });

  @override
  State<TicketChatterScreen> createState() => _TicketChatterScreenState();
}

class _TicketChatterScreenState extends State<TicketChatterScreen> {
  final _noteCtrl = TextEditingController(
    text: 'Identity team isolated the refresh issue. Rechecking the patch before customer follow-up.',
  );
  String _visibility = 'Internal note';

  @override
  void dispose() {
    _noteCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'HELPDESK',
      title: 'Ticket chatter',
      subtitle: 'Keep the investigation and customer updates on the right channel.',
      children: [
        FigmaBadgeStatusCard(
          badge: '${widget.ticketCode} · ACME ENTERPRISE',
          title: widget.subject,
          subtitle: 'Only staff can see internal notes.',
          badgeColor: c.accent,
        ),
        const FigmaSectionHeading('Thread'),
        FigmaBadgeStatusCard(
          badge: 'INTERNAL NOTE · 10:24 AM',
          title: 'Priya Nair',
          subtitle: 'Reproduced the issue after the session refresh. Investigating the identity provider logs.',
          badgeColor: c.accent,
        ),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: context.hrx3dCard(radius: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Message visibility', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              DropdownButtonFormField<String>(
                initialValue: _visibility,
                items: const ['Internal note', 'Customer reply']
                    .map((v) => DropdownMenuItem(value: v, child: Text(v)))
                    .toList(),
                onChanged: (v) => setState(() => _visibility = v ?? _visibility),
              ),
              const SizedBox(height: 10),
              Text('Draft note', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              TextField(controller: _noteCtrl, maxLines: 3),
              const SizedBox(height: 12),
              FigmaPrimaryActionCard(
                label: 'Post internal note',
                onTap: () => Navigator.of(context).pushReplacement(
                  MaterialPageRoute(
                    builder: (_) => TicketNotePostedScreen(note: _noteCtrl.text.trim()),
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Figma node `155:10` — Helpdesk · Note posted
class TicketNotePostedScreen extends StatelessWidget {
  final String note;

  const TicketNotePostedScreen({super.key, required this.note});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'HELPDESK',
      title: 'Note posted',
      subtitle: 'The update is saved in this prototype preview.',
      children: [
        FigmaBadgeStatusCard(
          badge: '✓ POSTED',
          title: 'Internal note added',
          subtitle: 'Visible to staff only. No customer message was sent.',
          badgeColor: c.accent,
        ),
        FigmaBadgeStatusCard(
          badge: 'PRIYA NAIR · JUST NOW',
          title: 'Latest update',
          subtitle: note,
        ),
        FigmaChevronNavCard(
          title: 'Back to ticket details',
          tint: c.accent,
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}

/// Figma node `155:14` — Regional support · Escalate ticket
class EscalateTicketScreen extends StatefulWidget {
  const EscalateTicketScreen({super.key});

  @override
  State<EscalateTicketScreen> createState() => _EscalateTicketScreenState();
}

class _EscalateTicketScreenState extends State<EscalateTicketScreen> {
  final _reasonCtrl = TextEditingController(
    text: 'Data sync is blocking daily account reconciliation. Regional operations needs to coordinate a fix.',
  );

  @override
  void dispose() {
    _reasonCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'REGIONAL SUPPORT',
      title: 'Escalate ticket',
      subtitle: 'Record why this customer issue needs additional attention.',
      children: [
        const FigmaBadgeStatusCard(
          badge: 'TKT-412 / HIGH',
          title: 'Data sync delay',
          subtitle: 'Deccan Mobility · Bengaluru',
          badgeColor: AppColors.brandGold,
        ),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: context.hrx3dCard(radius: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Escalation rationale *', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              TextField(controller: _reasonCtrl, maxLines: 3),
              const SizedBox(height: 12),
              FigmaPrimaryActionCard(
                label: 'Confirm escalation',
                onTap: () => Navigator.of(context).pushReplacement(
                  MaterialPageRoute(
                    builder: (_) => TicketEscalatedScreen(rationale: _reasonCtrl.text.trim()),
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Figma node `155:18` — Regional support · Ticket escalated
class TicketEscalatedScreen extends StatelessWidget {
  final String rationale;

  const TicketEscalatedScreen({super.key, required this.rationale});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'REGIONAL SUPPORT',
      title: 'Ticket escalated',
      subtitle: 'Review the updated status before returning to your queue.',
      children: [
        FigmaBadgeStatusCard(
          badge: '✓ TKT-412 / ESCALATED',
          title: 'Data sync delay',
          subtitle: 'Deccan Mobility · Bengaluru',
          badgeColor: c.accent,
        ),
        FigmaBadgeStatusCard(
          title: 'Escalation rationale',
          subtitle: rationale,
        ),
        FigmaChevronNavCard(
          title: 'Back to regional support',
          tint: c.accent,
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}

/// Figma node `155:22` — Platform support · Review resolution
class PlatformReviewResolutionScreen extends StatelessWidget {
  const PlatformReviewResolutionScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'PLATFORM SUPPORT',
      title: 'Review resolution',
      subtitle: 'Review the incident and the impact of resolving it.',
      children: [
        FigmaBadgeStatusCard(
          badge: 'TKT-4088',
          title: 'Bulk lead CSV import quota',
          subtitle: 'Nexus Global · P2 · In review',
          badgeColor: c.accent,
        ),
        const FigmaBadgeStatusCard(
          badge: 'STEP 1 OF 2 · REVIEW IMPACT',
          title: 'Impact review · New status: Resolved',
          subtitle: 'The incident leaves the open escalation queue. Its history is retained.',
        ),
        FigmaPrimaryActionCard(
          label: 'Continue to confirmation',
          onTap: () => Navigator.of(context).pushReplacement(
            MaterialPageRoute(builder: (_) => const PlatformConfirmResolutionScreen()),
          ),
        ),
      ],
    );
  }
}

/// Figma node `155:26` — Platform support · Confirm resolution
class PlatformConfirmResolutionScreen extends StatelessWidget {
  const PlatformConfirmResolutionScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return FigmaPageScaffold(
      eyebrow: 'PLATFORM SUPPORT',
      title: 'Confirm resolution',
      subtitle: 'Acknowledge the impact before changing the ticket status.',
      children: [
        const FigmaBadgeStatusCard(
          badge: 'STEP 2 OF 2',
          title: 'Resolve TKT-4088',
          subtitle: 'Bulk lead CSV import quota · Nexus Global',
          badgeColor: AppColors.brandGold,
        ),
        const FigmaBadgeStatusCard(
          title: 'Your confirmation',
          subtitle: 'By selecting Acknowledge and resolve, you confirm that you reviewed the incident impact.',
        ),
        FigmaPrimaryActionCard(
          label: 'Acknowledge and resolve',
          onTap: () => Navigator.of(context).pushReplacement(
            MaterialPageRoute(builder: (_) => const PlatformTicketResolvedScreen()),
          ),
        ),
      ],
    );
  }
}

/// Figma node `155:30` — Platform support · Ticket resolved
class PlatformTicketResolvedScreen extends StatelessWidget {
  const PlatformTicketResolvedScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'PLATFORM SUPPORT',
      title: 'Ticket resolved',
      subtitle: 'The resolved status is shown below for this prototype.',
      children: [
        FigmaBadgeStatusCard(
          badge: '✓ TKT-4088 / RESOLVED',
          title: 'Bulk lead CSV import quota',
          subtitle: 'Nexus Global · P2',
          badgeColor: c.accent,
        ),
        const FigmaBadgeStatusCard(
          title: 'Resolution recorded',
          subtitle: 'The incident is now in the Resolved queue.',
        ),
        FigmaChevronNavCard(
          title: 'Back to tickets raised',
          tint: c.accent,
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}

/// Figma nodes `155:34` & `155:46` — Project · Task board
class ProjectTaskBoardScreen extends StatefulWidget {
  final CrmApiService crmApi;

  const ProjectTaskBoardScreen({super.key, required this.crmApi});

  @override
  State<ProjectTaskBoardScreen> createState() => _ProjectTaskBoardScreenState();
}

class _ProjectTaskBoardScreenState extends State<ProjectTaskBoardScreen> {
  final List<Map<String, String>> _todo = [
    {'priority': 'MEDIUM', 'title': 'Review access checklist', 'meta': 'Delivery · Dec 12'},
  ];
  final List<Map<String, String>> _inProgress = [
    {'priority': 'HIGH', 'title': 'Validate SSO setup', 'meta': 'Acme onboarding · Dec 10'},
  ];
  final List<Map<String, String>> _done = [
    {'priority': 'DONE', 'title': 'Confirm project scope', 'meta': 'Delivery · Completed Dec 5'},
  ];

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'PROJECT',
      title: 'Task board',
      subtitle: 'Organize delivery work and move tasks through the board.',
      children: [
        FigmaSectionHeading('To Do · ${_todo.length}'),
        ..._todo.map(
          (t) => FigmaBadgeStatusCard(
            badge: t['priority'],
            title: t['title']!,
            subtitle: t['meta']!,
            badgeColor: AppColors.brandGold,
            onTap: () {
              setState(() {
                _todo.remove(t);
                _inProgress.insert(0, {...t, 'priority': '✓ IN PROGRESS'});
              });
            },
          ),
        ),
        FigmaSectionHeading('In Progress · ${_inProgress.length}'),
        ..._inProgress.map(
          (t) => FigmaBadgeStatusCard(
            badge: t['priority'],
            title: t['title']!,
            subtitle: t['meta']!,
            badgeColor: c.accent,
          ),
        ),
        FigmaSectionHeading('Done · ${_done.length}'),
        ..._done.map(
          (t) => FigmaBadgeStatusCard(
            badge: t['priority'],
            title: t['title']!,
            subtitle: t['meta']!,
          ),
        ),
        const SizedBox(height: 6),
        FigmaPrimaryActionCard(
          label: 'New Task',
          onTap: () => Navigator.of(context)
              .push<Map<String, String>>(
            MaterialPageRoute(builder: (_) => const CreateProjectTaskScreen()),
          )
              .then((created) {
            if (created != null && mounted) {
              setState(() => _todo.insert(0, created));
            }
          }),
        ),
      ],
    );
  }
}

/// Figma nodes `155:38` & `155:42` — Project · Create task
class CreateProjectTaskScreen extends StatefulWidget {
  const CreateProjectTaskScreen({super.key});

  @override
  State<CreateProjectTaskScreen> createState() => _CreateProjectTaskScreenState();
}

class _CreateProjectTaskScreenState extends State<CreateProjectTaskScreen> {
  final _titleCtrl = TextEditingController(text: 'Prepare onboarding checklist');
  final _deptCtrl = TextEditingController(text: 'Delivery');
  String _priority = 'Medium';

  @override
  void dispose() {
    _titleCtrl.dispose();
    _deptCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'PROJECT',
      title: 'Create project task',
      subtitle: 'Add a delivery task to the To Do column.',
      children: [
        Container(
          padding: const EdgeInsets.all(14),
          decoration: context.hrx3dCard(radius: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Task Title *', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              TextField(controller: _titleCtrl),
              const SizedBox(height: 10),
              Text('Priority', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              DropdownButtonFormField<String>(
                initialValue: _priority,
                items: const ['Low', 'Medium', 'High']
                    .map((p) => DropdownMenuItem(value: p, child: Text(p)))
                    .toList(),
                onChanged: (v) => setState(() => _priority = v ?? _priority),
              ),
              const SizedBox(height: 10),
              Text('Department / Project', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              TextField(controller: _deptCtrl),
              const SizedBox(height: 14),
              FigmaPrimaryActionCard(
                label: 'Create Task',
                onTap: () {
                  final title = _titleCtrl.text.trim().isEmpty
                      ? 'Prepare onboarding checklist'
                      : _titleCtrl.text.trim();
                  Navigator.of(context).pop({
                    'priority': _priority.toUpperCase(),
                    'title': title,
                    'meta': '${_deptCtrl.text.trim()} · Dec 14, 2026',
                  });
                },
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Figma node `155:50` — BDE · Qualification queue
class BdeQualificationQueueScreen extends StatelessWidget {
  final CrmApiService crmApi;

  const BdeQualificationQueueScreen({super.key, required this.crmApi});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'BDE WORKSPACE',
      title: 'Qualification queue',
      subtitle: 'Review prospect signals and hand off qualified leads to Sales Managers.',
      children: [
        FigmaBadgeStatusCard(
          badge: 'READY FOR REVIEW',
          title: '2 Prospects awaiting qualification',
          subtitle: 'Prioritized by AI score and recent response.',
          badgeColor: c.accent,
        ),
        FigmaBadgeStatusCard(
          badge: 'SCORE 93',
          title: 'Helios Manufacturing',
          subtitle: 'Vikram Nair · Outbound ABM · Est. \$85K',
          badgeColor: c.accent,
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const BdeAiLeadScoreScreen()),
          ),
        ),
        const FigmaBadgeStatusCard(
          badge: 'WARM 78',
          title: 'Crestline Retail',
          subtitle: 'Neha Kulkarni · Partner Referral · Est. \$52K',
          badgeColor: AppColors.brandGold,
        ),
        FigmaChevronNavCard(
          title: 'View AI score breakdown',
          tint: c.accent,
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const BdeAiLeadScoreScreen()),
          ),
        ),
        FigmaPrimaryActionCard(
          label: 'Forward Helios lead',
          onTap: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const BdeForwardLeadScreen()),
          ),
        ),
      ],
    );
  }
}

/// Figma node `155:54` — BDE · AI lead score
class BdeAiLeadScoreScreen extends StatelessWidget {
  const BdeAiLeadScoreScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'BDE WORKSPACE',
      title: 'AI lead score breakdown',
      subtitle: 'Review the signals behind the predictive score before acting on it.',
      children: [
        FigmaBadgeStatusCard(
          badge: 'HELIOS MANUFACTURING',
          title: '93 / 100',
          subtitle: 'Source: Outbound ABM · High confidence',
          badgeColor: c.accent,
        ),
        const FigmaBadgeStatusCard(
          title: 'Scoring rationale',
          subtitle: 'Strong account fit and a recent executive response suggest this lead is ready for a sales conversation.',
        ),
        const FigmaSectionHeading('Multi-factor signals'),
        FigmaBadgeStatusCard(
          badge: 'STRONG',
          title: 'Account fit',
          subtitle: 'Enterprise size and industrial segment',
          badgeColor: c.accent,
        ),
        const FigmaBadgeStatusCard(
          badge: 'POSITIVE',
          title: 'Engagement',
          subtitle: 'Recent reply from Vikram Nair',
        ),
        FigmaChevronNavCard(
          title: 'Back to qualification queue',
          tint: c.accent,
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}

/// Figma node `155:58` — BDE · Forward lead
class BdeForwardLeadScreen extends StatefulWidget {
  const BdeForwardLeadScreen({super.key});

  @override
  State<BdeForwardLeadScreen> createState() => _BdeForwardLeadScreenState();
}

class _BdeForwardLeadScreenState extends State<BdeForwardLeadScreen> {
  String _owner = 'Priya Nair · Sales Manager';
  final _notesCtrl = TextEditingController(
    text: 'Vikram confirmed the rollout timeline and is ready to discuss pricing.',
  );

  @override
  void dispose() {
    _notesCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'BDE WORKSPACE',
      title: 'Forward lead ownership',
      subtitle: 'Hand off a qualified lead to an eligible Sales Manager.',
      children: [
        FigmaBadgeStatusCard(
          badge: 'LEAD HANDOFF',
          title: 'Helios Manufacturing',
          subtitle: 'Vikram Nair · Outbound ABM · Est. \$85K',
          badgeColor: c.accent,
        ),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: context.hrx3dCard(radius: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Select New Owner *', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              DropdownButtonFormField<String>(
                initialValue: _owner,
                items: const [
                  'Priya Nair · Sales Manager',
                  'Rohan Verma · Sales Manager',
                ].map((o) => DropdownMenuItem(value: o, child: Text(o))).toList(),
                onChanged: (v) => setState(() => _owner = v ?? _owner),
              ),
              const SizedBox(height: 10),
              Text('Forwarding Reason / Context Notes *', style: TextStyle(color: c.textPrimary, fontSize: 12, fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              TextField(controller: _notesCtrl, maxLines: 3),
              const SizedBox(height: 14),
              FigmaPrimaryActionCard(
                label: 'Confirm Forward',
                onTap: () => Navigator.of(context).pushReplacement(
                  MaterialPageRoute(builder: (_) => BdeLeadForwardedScreen(owner: _owner)),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Figma node `155:62` — BDE · Lead forwarded
class BdeLeadForwardedScreen extends StatelessWidget {
  final String owner;

  const BdeLeadForwardedScreen({super.key, required this.owner});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return FigmaPageScaffold(
      eyebrow: 'BDE WORKSPACE',
      title: 'Lead forwarded',
      subtitle: 'Ownership has changed in this prototype preview.',
      children: [
        FigmaBadgeStatusCard(
          badge: '✓ QUALIFIED',
          title: 'Helios Manufacturing',
          subtitle: 'Assigned to $owner',
          badgeColor: c.accent,
        ),
        const FigmaSectionHeading('Remaining in qualification'),
        const FigmaBadgeStatusCard(
          badge: 'WARM 78',
          title: 'Crestline Retail',
          subtitle: 'Neha Kulkarni · Partner Referral · Est. \$52K',
          badgeColor: AppColors.brandGold,
        ),
        FigmaChevronNavCard(
          title: 'Back to BDE overview',
          tint: c.accent,
          onTap: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}
