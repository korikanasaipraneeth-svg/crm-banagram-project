import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/kpi_card.dart';
import '../../shared/widgets/status_badge.dart';
import '../apps/workspace_extensions_screen.dart';

class AiCopilotScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final int initialTab;

  const AiCopilotScreen({super.key, required this.crmApi, this.initialTab = 0});

  @override
  State<AiCopilotScreen> createState() => _AiCopilotScreenState();
}

class _AiCopilotScreenState extends State<AiCopilotScreen> {
  late int _tab; // 0: Copilot, 1: HITL Agents, 2: RAG Search
  final _promptCtrl = TextEditingController();
  final _ragCtrl = TextEditingController();
  bool _loading = false;
  String? _answer;
  String? _error;
  List<Map<String, dynamic>> _hitlQueue = [];
  List<Map<String, dynamic>> _ragResults = [];

  @override
  void initState() {
    super.initState();
    _tab = widget.initialTab;
    _loadHitl();
  }

  @override
  void dispose() {
    _promptCtrl.dispose();
    _ragCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadHitl() async {
    try {
      final q = await widget.crmApi.getHitlQueue();
      if (mounted) setState(() => _hitlQueue = q);
    } catch (_) {}
  }

  Future<void> _askCopilot() async {
    final p = _promptCtrl.text.trim();
    if (p.isEmpty) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await widget.crmApi.queryCopilot(p);
      if (mounted) {
        setState(() {
          _answer = (res['response'] ?? res['answer'] ?? res['message'] ?? res['data']?.toString() ?? res.toString()).toString();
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
    }
  }

  Future<void> _searchRag() async {
    final q = _ragCtrl.text.trim();
    if (q.isEmpty) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await widget.crmApi.ragSearch(q);
      if (mounted) {
        setState(() {
          _ragResults = res;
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
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;

    return Scaffold(
      appBar: AppBar(title: const Text('AI Studio & Copilot')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'HRX LIVE OS · NEURAL AGENTS',
                            style: TextStyle(
                              color: c.accent,
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.55,
                            ),
                          ),
                          Text('AI Studio', style: Theme.of(context).textTheme.headlineSmall),
                        ],
                      ),
                    ),
                    FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: AppColors.brandTeal,
                        foregroundColor: Colors.white,
                        minimumSize: const Size(0, 38),
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      onPressed: () => setState(() {
                        _tab = 0;
                        _promptCtrl.clear();
                        _answer = null;
                        _error = null;
                      }),
                      icon: const Icon(Icons.auto_awesome, size: 16),
                      label: const Text('New Query', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700)),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                InkWell(
                  borderRadius: BorderRadius.circular(12),
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => AiCommandCenterScreen(crmApi: widget.crmApi)),
                  ),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                    decoration: BoxDecoration(
                      color: c.accent.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: c.accent.withValues(alpha: 0.25)),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.hub_outlined, size: 16, color: c.accent),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'Open AI Command Center',
                            style: TextStyle(color: c.textPrimary, fontSize: 12.5, fontWeight: FontWeight.w700),
                          ),
                        ),
                        Icon(Icons.chevron_right, size: 17, color: c.accent),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: SizedBox(
                        height: 102,
                        child: KpiCard(
                          label: 'Active Agents',
                          value: '${_hitlQueue.isNotEmpty ? _hitlQueue.length : 7}',
                          delta: '18.4K tok/hr',
                          icon: Icons.memory_rounded,
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: SizedBox(
                        height: 102,
                        child: KpiCard(
                          label: 'Deal Assist',
                          value: '94.2%',
                          delta: 'Forecast acc',
                          valueColor: c.goldText,
                          deltaColor: c.goldText,
                          icon: Icons.auto_awesome_rounded,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Container(
                  padding: const EdgeInsets.all(4),
                  decoration: BoxDecoration(
                    color: c.elevated,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: c.border),
                  ),
                  child: Row(
                    children: [
                      _AiTab(label: 'Copilot', active: _tab == 0, onTap: () => setState(() => _tab = 0)),
                      _AiTab(label: 'HITL (${_hitlQueue.length})', active: _tab == 1, onTap: () => setState(() => _tab = 1)),
                      _AiTab(label: 'RAG Knowledge', active: _tab == 2, onTap: () => setState(() => _tab = 2)),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                if (_tab == 0) ...[
                  TextField(
                    controller: _promptCtrl,
                    maxLines: 3,
                    decoration: const InputDecoration(
                      labelText: 'Ask TENANTHRX AI Copilot',
                      hintText: 'e.g. Summarize at-risk deals and top qualified leads...',
                    ),
                  ),
                  const SizedBox(height: 10),
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(backgroundColor: AppColors.brandTeal),
                    onPressed: _loading ? null : _askCopilot,
                    icon: const Icon(Icons.auto_awesome, size: 18),
                    label: Text(_loading ? 'Analyzing...' : 'Run Copilot Query'),
                  ),
                  const SizedBox(height: 14),
                  InkWell(
                    borderRadius: BorderRadius.circular(16),
                    onTap: () {
                      _promptCtrl.text = 'Summarize top negotiation deals, risks, and mutual action plans';
                      _askCopilot();
                    },
                    child: Container(
                      padding: const EdgeInsets.all(14),
                      decoration: context.hrx3dCard(radius: 16, tint: AppColors.brandTeal),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  'Deal Copilot · Gemini 2.5',
                                  style: TextStyle(color: c.textPrimary, fontSize: 14.5, fontWeight: FontWeight.w700),
                                ),
                              ),
                              const StatusBadge(label: 'Online'),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Drafts call summaries, next-best-actions, and mutual action plans.',
                            style: TextStyle(color: c.textSecondary, fontSize: 12.5),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  InkWell(
                    borderRadius: BorderRadius.circular(16),
                    onTap: () {
                      _promptCtrl.text = 'Classify escalated support tickets by SLA urgency';
                      _askCopilot();
                    },
                    child: Container(
                      padding: const EdgeInsets.all(14),
                      decoration: context.hrx3dCard(radius: 16, tint: AppColors.brandTeal),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  'Support Triage Classifier',
                                  style: TextStyle(color: c.textPrimary, fontSize: 14.5, fontWeight: FontWeight.w700),
                                ),
                              ),
                              const StatusBadge(label: '99.1% Acc'),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Routes Helpdesk & WhatsApp tickets with SLA urgency tagging.',
                            style: TextStyle(color: c.textSecondary, fontSize: 12.5),
                          ),
                        ],
                      ),
                    ),
                  ),
                  if (_error != null) ...[
                    const SizedBox(height: 10),
                    Text(_error!, style: const TextStyle(color: AppColors.danger)),
                  ],
                  if (_answer != null) ...[
                    const SizedBox(height: 14),
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: context.hrx3dCard(radius: 16, tint: AppColors.brandTeal),
                      child: SelectableText(_answer!, style: TextStyle(color: c.textPrimary, fontSize: 13, height: 1.45)),
                    ),
                  ],
                ] else if (_tab == 1) ...[
                  if (_hitlQueue.isEmpty)
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: context.hrx3dCard(radius: 16),
                      child: const Text('No pending HITL agent approvals.'),
                    )
                  else
                    ..._hitlQueue.map(
                      (h) => Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: Container(
                          padding: const EdgeInsets.all(14),
                          decoration: context.hrx3dCard(radius: 16, tint: c.accent),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text((h['agentName'] ?? 'AI Agent').toString(),
                                        style: TextStyle(color: c.textPrimary, fontWeight: FontWeight.w700)),
                                  ),
                                  StatusBadge(label: (h['status'] ?? 'Pending').toString()),
                                ],
                              ),
                              const SizedBox(height: 4),
                              Text((h['actionType'] ?? '').toString(),
                                  style: TextStyle(color: c.accent, fontSize: 12, fontWeight: FontWeight.w600)),
                              const SizedBox(height: 4),
                              Text((h['recommendation'] ?? '').toString(),
                                  style: TextStyle(color: c.textSecondary, fontSize: 12)),
                              const SizedBox(height: 10),
                              Row(
                                children: [
                                  Expanded(
                                    child: ElevatedButton(
                                      style: ElevatedButton.styleFrom(backgroundColor: AppColors.brandTeal, minimumSize: const Size(0, 38)),
                                      onPressed: () async {
                                        await widget.crmApi.actOnHitl(h['id'].toString(), 'approve');
                                        _loadHitl();
                                      },
                                      child: const Text('Approve'),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: OutlinedButton(
                                      style: OutlinedButton.styleFrom(foregroundColor: AppColors.danger, minimumSize: const Size(0, 38)),
                                      onPressed: () async {
                                        await widget.crmApi.actOnHitl(h['id'].toString(), 'reject');
                                        _loadHitl();
                                      },
                                      child: const Text('Reject'),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                ] else ...[
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _ragCtrl,
                          onSubmitted: (_) => _searchRag(),
                          decoration: const InputDecoration(hintText: 'Search indexed enterprise documents...'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      ElevatedButton(onPressed: _searchRag, child: const Text('Search')),
                    ],
                  ),
                  const SizedBox(height: 12),
                  if (_ragResults.isEmpty)
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: context.hrx3dCard(radius: 16),
                      child: const Text('Enter a query to search semantic RAG documents.'),
                    )
                  else
                    ..._ragResults.map(
                      (r) => Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: Container(
                          decoration: context.hrx3dCard(radius: 16),
                          child: ListTile(
                            title: Text((r['title'] ?? 'Document Chunk').toString()),
                            subtitle: Text((r['content'] ?? r['snippet'] ?? '').toString(), maxLines: 3, overflow: TextOverflow.ellipsis),
                          ),
                        ),
                      ),
                    ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _AiTab extends StatelessWidget {
  final String label;
  final bool active;
  final VoidCallback onTap;

  const _AiTab({required this.label, required this.active, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(color: active ? c.surface : Colors.transparent, borderRadius: BorderRadius.circular(8)),
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: TextStyle(color: active ? c.textPrimary : c.textSecondary, fontSize: 11, fontWeight: FontWeight.w600),
          ),
        ),
      ),
    );
  }
}
