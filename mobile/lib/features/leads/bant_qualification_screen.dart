import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/crm_models.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/status_badge.dart';

/// Figma node `95:35565` — BDE — BANT Lead Qualification (Mobile)
class BantQualificationScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final LeadModel lead;

  const BantQualificationScreen({
    super.key,
    required this.crmApi,
    required this.lead,
  });

  @override
  State<BantQualificationScreen> createState() => _BantQualificationScreenState();
}

class _BantQualificationScreenState extends State<BantQualificationScreen> {
  String _budget = 'Approved (\$120K - \$180K ARR)';
  String _authority = 'Economic Buyer (VP Procurement + CTO)';
  final _needCtrl = TextEditingController(
    text: 'Replacing legacy spreadsheets with multi-tenant CRM + 9-tier RBAC.',
  );
  String _timeline = 'Immediate (Go-live within 30 days)';
  final _assigneeCtrl = TextEditingController(text: 'u-liam');
  bool _saving = false;

  static const _budgetOptions = [
    'Approved (\$120K - \$180K ARR)',
    'Allocated (\$50K - \$120K ARR)',
    'Pending Budget Review (<\$50K)',
    'Unbudgeted / Discovery',
  ];

  static const _authorityOptions = [
    'Economic Buyer (VP Procurement + CTO)',
    'Department Champion / Manager',
    'Technical Evaluator',
    'End User / Researcher',
  ];

  static const _timelineOptions = [
    'Immediate (Go-live within 30 days)',
    'This Quarter (30-90 days)',
    'Next Quarter (3-6 months)',
    'Exploratory (>6 months)',
  ];

  int get _bantScore {
    var score = 0;
    score += _budget.startsWith('Approved')
        ? 25
        : _budget.startsWith('Allocated')
            ? 20
            : _budget.startsWith('Pending')
                ? 12
                : 5;
    score += _authority.startsWith('Economic')
        ? 25
        : _authority.startsWith('Department')
            ? 20
            : 12;
    score += _needCtrl.text.trim().length > 15 ? 22 : 12;
    score += _timeline.startsWith('Immediate')
        ? 20
        : _timeline.startsWith('This Quarter')
            ? 15
            : 8;
    return score.clamp(0, 100);
  }

  @override
  void dispose() {
    _needCtrl.dispose();
    _assigneeCtrl.dispose();
    super.dispose();
  }

  Future<void> _saveDraft() async {
    setState(() => _saving = true);
    try {
      await widget.crmApi.qualifyLeadBant(widget.lead.id, {
        'budget': _budget,
        'authority': _authority,
        'need': _needCtrl.text.trim(),
        'timeline': _timeline,
        'score': _bantScore,
      });
      await widget.crmApi.updateLead(widget.lead.id, {
        'status': 'Qualified',
        'score': _bantScore,
        'notes': 'BANT: $_budget | $_authority | ${_needCtrl.text.trim()} | $_timeline',
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('BANT qualification saved.')),
        );
        Navigator.of(context).pop(true);
      }
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Future<void> _forwardToSe() async {
    setState(() => _saving = true);
    try {
      await widget.crmApi.updateLead(widget.lead.id, {
        'status': 'Forwarded',
        'score': _bantScore,
        'assignedToId': _assigneeCtrl.text.trim(),
        'notes': 'BANT Qualified ($_bantScore/100): ${_needCtrl.text.trim()}',
      });
      await widget.crmApi.forwardLead(
        widget.lead.id,
        assigneeId: _assigneeCtrl.text.trim(),
        assigneeName: _assigneeCtrl.text.trim(),
        assigneeRole: 'Sales Executive',
        notes: 'BANT Score $_bantScore/100',
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Lead qualified and forwarded to Sales Executive.')),
        );
        Navigator.of(context).pop(true);
      }
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final score = _bantScore;

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('BANT Qualification', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
            Text('Rank 2 • BDE Workflow', style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600)),
          ],
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: Center(child: StatusBadge(label: 'Score $score/100')),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            padding: const EdgeInsets.all(14),
            decoration: context.hrx3dCard(radius: 16, tint: score >= 80 ? AppColors.brandTeal : c.goldText),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${widget.lead.id} • Enterprise Prospect',
                        style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        widget.lead.company.isNotEmpty ? widget.lead.company : widget.lead.name,
                        style: TextStyle(color: c.textPrimary, fontSize: 16, fontWeight: FontWeight.w700),
                      ),
                      Text(
                        'Contact: ${widget.lead.name} • ${widget.lead.email}',
                        style: TextStyle(color: c.textSecondary, fontSize: 12),
                      ),
                    ],
                  ),
                ),
                StatusBadge(label: score >= 80 ? 'Hot Lead' : 'Warm Lead'),
              ],
            ),
          ),
          const SizedBox(height: 12),
          _BantSectionCard(
            title: '1. Budget',
            points: _budget.startsWith('Approved') ? '+25 pts' : '+15 pts',
            child: DropdownButtonFormField<String>(
              initialValue: _budget,
              isExpanded: true,
              items: _budgetOptions
                  .map((o) => DropdownMenuItem(value: o, child: Text(o, maxLines: 1, overflow: TextOverflow.ellipsis)))
                  .toList(),
              onChanged: (v) => setState(() => _budget = v ?? _budget),
            ),
          ),
          const SizedBox(height: 10),
          _BantSectionCard(
            title: '2. Authority',
            points: _authority.startsWith('Economic') ? '+25 pts' : '+15 pts',
            child: DropdownButtonFormField<String>(
              initialValue: _authority,
              isExpanded: true,
              items: _authorityOptions
                  .map((o) => DropdownMenuItem(value: o, child: Text(o, maxLines: 1, overflow: TextOverflow.ellipsis)))
                  .toList(),
              onChanged: (v) => setState(() => _authority = v ?? _authority),
            ),
          ),
          const SizedBox(height: 10),
          _BantSectionCard(
            title: '3. Need',
            points: '+22 pts',
            child: TextField(
              controller: _needCtrl,
              maxLines: 3,
              onChanged: (_) => setState(() {}),
            ),
          ),
          const SizedBox(height: 10),
          _BantSectionCard(
            title: '4. Timeline',
            points: _timeline.startsWith('Immediate') ? '+20 pts' : '+12 pts',
            child: DropdownButtonFormField<String>(
              initialValue: _timeline,
              isExpanded: true,
              items: _timelineOptions
                  .map((o) => DropdownMenuItem(value: o, child: Text(o, maxLines: 1, overflow: TextOverflow.ellipsis)))
                  .toList(),
              onChanged: (v) => setState(() => _timeline = v ?? _timeline),
            ),
          ),
          const SizedBox(height: 10),
          _BantSectionCard(
            title: 'Forward Qualified Lead To (Sales Executive ID)',
            points: 'Hand-off',
            child: TextField(
              controller: _assigneeCtrl,
              decoration: const InputDecoration(hintText: 'e.g. u-liam or u-7'),
            ),
          ),
          const SizedBox(height: 18),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: _saving ? null : _saveDraft,
                  child: const Text('Save Draft'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.brandTeal,
                    foregroundColor: Colors.white,
                  ),
                  onPressed: _saving ? null : _forwardToSe,
                  icon: const Icon(Icons.send_outlined, size: 18),
                  label: Text(_saving ? 'Sending...' : 'Forward to SE'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _BantSectionCard extends StatelessWidget {
  final String title;
  final String points;
  final Widget child;

  const _BantSectionCard({
    required this.title,
    required this.points,
    required this.child,
  });

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: context.hrx3dCard(radius: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  title,
                  style: TextStyle(color: c.textPrimary, fontSize: 13, fontWeight: FontWeight.w700),
                ),
              ),
              const SizedBox(width: 8),
              Text(points, style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w700)),
            ],
          ),
          const SizedBox(height: 8),
          child,
        ],
      ),
    );
  }
}
