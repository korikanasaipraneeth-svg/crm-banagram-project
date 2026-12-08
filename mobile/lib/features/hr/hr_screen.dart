import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/security/rbac.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/crm_models.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/empty_error_view.dart';
import '../../shared/widgets/status_badge.dart';

/// Figma node `81:628` — Attendance Check-in/out, Timesheets & Leave Requests
class HrScreen extends StatefulWidget {
  final CrmApiService crmApi;
  final String userRole;

  const HrScreen({super.key, required this.crmApi, this.userRole = 'Sales Executive'});

  @override
  State<HrScreen> createState() => _HrScreenState();
}

class _HrScreenState extends State<HrScreen> {
  int _tab = 0; // 0: Attendance, 1: Timesheets, 2: Time Off
  bool _loading = true;
  String? _error;
  List<Map<String, dynamic>> _attendance = [];
  List<TimesheetModel> _timesheets = [];
  List<TimeOffModel> _timeOff = [];
  bool _checking = false;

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
        widget.crmApi.getAttendance().catchError((_) => <Map<String, dynamic>>[]),
        widget.crmApi.getTimesheets(),
        widget.crmApi.getTimeOffRequests(),
      ]);
      if (mounted) {
        setState(() {
          _attendance = results[0] as List<Map<String, dynamic>>;
          _timesheets = results[1] as List<TimesheetModel>;
          _timeOff = results[2] as List<TimeOffModel>;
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
          _error = 'Failed to load HR & Attendance data.';
          _loading = false;
        });
      }
    }
  }

  Future<void> _handleCheckInOut(bool isCheckIn) async {
    setState(() => _checking = true);
    try {
      if (isCheckIn) {
        await widget.crmApi.checkIn();
      } else {
        await widget.crmApi.checkOut();
      }
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(isCheckIn ? 'Checked in successfully.' : 'Checked out successfully.')),
        );
        _load();
      }
    } on ApiException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    } finally {
      if (mounted) setState(() => _checking = false);
    }
  }

  Future<void> _openLogHours() async {
    final formKey = GlobalKey<FormState>();
    final projectCtrl = TextEditingController(text: 'Enterprise CRM Rollout');
    final descCtrl = TextEditingController();
    final hoursCtrl = TextEditingController(text: '4');
    var saving = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModal) => Padding(
          padding: EdgeInsets.fromLTRB(16, 4, 16, MediaQuery.of(ctx).viewInsets.bottom + 20),
          child: Form(
            key: formKey,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Log Working Hours', style: Theme.of(ctx).textTheme.titleLarge),
                const SizedBox(height: 12),
                TextFormField(
                  controller: projectCtrl,
                  decoration: const InputDecoration(labelText: 'Project *'),
                  validator: (v) => (v == null || v.trim().isEmpty) ? 'Required' : null,
                ),
                const SizedBox(height: 10),
                TextFormField(
                  controller: descCtrl,
                  decoration: const InputDecoration(labelText: 'Work Summary *'),
                  validator: (v) => (v == null || v.trim().isEmpty) ? 'Required' : null,
                ),
                const SizedBox(height: 10),
                TextFormField(
                  controller: hoursCtrl,
                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                  decoration: const InputDecoration(labelText: 'Hours *'),
                  validator: (v) {
                    final val = double.tryParse(v ?? '');
                    return (val == null || val <= 0 || val > 24) ? 'Enter 0.5 - 24 hours' : null;
                  },
                ),
                const SizedBox(height: 14),
                ElevatedButton(
                  onPressed: saving
                      ? null
                      : () async {
                          if (!formKey.currentState!.validate()) return;
                          setModal(() => saving = true);
                          try {
                            await widget.crmApi.logHours(
                              project: projectCtrl.text,
                              description: descCtrl.text,
                              hours: double.parse(hoursCtrl.text.trim()),
                              date: DateTime.now().toIso8601String().split('T').first,
                            );
                            if (ctx.mounted) Navigator.pop(ctx);
                            if (mounted) _load();
                          } on ApiException catch (e) {
                            setModal(() => saving = false);
                            if (ctx.mounted) ScaffoldMessenger.of(ctx).showSnackBar(SnackBar(content: Text(e.message)));
                          }
                        },
                  child: Text(saving ? 'Saving...' : 'Submit Hours'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _openRequestTimeOff() async {
    final formKey = GlobalKey<FormState>();
    final reasonCtrl = TextEditingController();
    final now = DateTime.now();
    final startCtrl = TextEditingController(text: now.toIso8601String().split('T').first);
    final endCtrl = TextEditingController(text: now.add(const Duration(days: 1)).toIso8601String().split('T').first);
    var type = 'Annual Leave';
    var saving = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModal) => Padding(
          padding: EdgeInsets.fromLTRB(16, 4, 16, MediaQuery.of(ctx).viewInsets.bottom + 20),
          child: Form(
            key: formKey,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Request Time Off / WFH', style: Theme.of(ctx).textTheme.titleLarge),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  initialValue: type,
                  decoration: const InputDecoration(labelText: 'Leave Type'),
                  items: const ['Annual Leave', 'Sick Leave', 'Work From Home', 'Personal Leave']
                      .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                      .toList(),
                  onChanged: (v) => setModal(() => type = v ?? type),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextFormField(
                        controller: startCtrl,
                        decoration: const InputDecoration(labelText: 'Start Date (YYYY-MM-DD)'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextFormField(
                        controller: endCtrl,
                        decoration: const InputDecoration(labelText: 'End Date (YYYY-MM-DD)'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                TextFormField(
                  controller: reasonCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(labelText: 'Reason *'),
                  validator: (v) => (v == null || v.trim().isEmpty) ? 'Reason required' : null,
                ),
                const SizedBox(height: 14),
                ElevatedButton(
                  onPressed: saving
                      ? null
                      : () async {
                          if (!formKey.currentState!.validate()) return;
                          setModal(() => saving = true);
                          try {
                            await widget.crmApi.requestTimeOff(
                              type: type,
                              startDate: startCtrl.text.trim(),
                              endDate: endCtrl.text.trim(),
                              reason: reasonCtrl.text,
                            );
                            if (ctx.mounted) Navigator.pop(ctx);
                            if (mounted) _load();
                          } on ApiException catch (e) {
                            setModal(() => saving = false);
                            if (ctx.mounted) ScaffoldMessenger.of(ctx).showSnackBar(SnackBar(content: Text(e.message)));
                          }
                        },
                  child: Text(saving ? 'Submitting...' : 'Submit Request'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final canApprove = CanonicalRoles.canApproveTimeOff(widget.userRole);
    final totalHours = _timesheets.fold<double>(0, (s, t) => s + t.hours);

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('WORKFORCE & TIME',
                            style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w600, letterSpacing: 0.55)),
                        Text('Attendance & Leave', style: Theme.of(context).textTheme.headlineSmall),
                      ],
                    ),
                  ),
                  ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.brandTeal,
                      foregroundColor: Colors.white,
                      minimumSize: const Size(0, 40),
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                    ),
                    onPressed: _tab == 2 ? _openRequestTimeOff : _openLogHours,
                    icon: const Icon(Icons.add, size: 18),
                    label: Text(_tab == 2 ? 'Request' : 'Log Hours'),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(color: c.elevated, borderRadius: BorderRadius.circular(10)),
                child: Row(
                  children: [
                    _HrTab(label: 'Attendance', active: _tab == 0, onTap: () => setState(() => _tab = 0)),
                    _HrTab(label: 'Timesheets (${totalHours.toStringAsFixed(1)}h)', active: _tab == 1, onTap: () => setState(() => _tab = 1)),
                    _HrTab(label: 'Time Off (${_timeOff.length})', active: _tab == 2, onTap: () => setState(() => _tab = 2)),
                  ],
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: _loading
              ? const Center(child: CircularProgressIndicator())
              : _error != null
                  ? EmptyErrorView(icon: Icons.cloud_off_outlined, title: 'HR Unavailable', message: _error!, onRetry: _load)
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView(
                        padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                        children: [
                          if (_tab == 0) ...[
                            Container(
                              padding: const EdgeInsets.all(16),
                              decoration: BoxDecoration(
                                color: AppColors.brandNavy,
                                borderRadius: BorderRadius.circular(18),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      const Text(
                                        'Shift Status • Today',
                                        style: TextStyle(color: Colors.white70, fontSize: 12, fontWeight: FontWeight.w500),
                                      ),
                                      StatusBadge(label: _attendance.isNotEmpty ? 'Clocked In' : 'Ready'),
                                    ],
                                  ),
                                  const SizedBox(height: 8),
                                  Text(
                                    '${totalHours.toStringAsFixed(1)}h logged',
                                    style: const TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w700),
                                  ),
                                  const SizedBox(height: 2),
                                  const Text(
                                    'Live GPS/server timestamp check-in & shift tracking',
                                    style: TextStyle(color: Colors.white70, fontSize: 12),
                                  ),
                                  const SizedBox(height: 14),
                                  Row(
                                    children: [
                                      Expanded(
                                        child: ElevatedButton.icon(
                                          style: ElevatedButton.styleFrom(
                                            backgroundColor: Colors.white,
                                            foregroundColor: AppColors.brandNavy,
                                            minimumSize: const Size(0, 42),
                                          ),
                                          onPressed: _checking ? null : () => _handleCheckInOut(true),
                                          icon: const Icon(Icons.login, size: 17),
                                          label: const Text('Check In'),
                                        ),
                                      ),
                                      const SizedBox(width: 8),
                                      Expanded(
                                        child: OutlinedButton.icon(
                                          style: OutlinedButton.styleFrom(
                                            foregroundColor: Colors.white,
                                            side: const BorderSide(color: Colors.white38),
                                            minimumSize: const Size(0, 42),
                                          ),
                                          onPressed: _checking ? null : () => _handleCheckInOut(false),
                                          icon: const Icon(Icons.logout, size: 17),
                                          label: const Text('Check Out'),
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 12),
                            Container(
                              padding: const EdgeInsets.all(14),
                              decoration: context.hrx3dCard(radius: 16),
                              child: Row(
                                children: [
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text('Leave Requests',
                                            style: TextStyle(color: c.textPrimary, fontSize: 15, fontWeight: FontWeight.w700)),
                                        Text('${_timeOff.length} active leave / WFH items',
                                            style: TextStyle(color: c.textSecondary, fontSize: 12)),
                                      ],
                                    ),
                                  ),
                                  OutlinedButton(
                                    onPressed: _openRequestTimeOff,
                                    child: const Text('Apply Leave'),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 12),
                            if (_attendance.isEmpty)
                              Container(
                                padding: const EdgeInsets.all(16),
                                decoration: context.hrx3dCard(radius: 16),
                                child: const Text('No attendance punches recorded yet.'),
                              )
                            else
                              ..._attendance.map(
                                (a) => Padding(
                                  padding: const EdgeInsets.only(bottom: 8),
                                  child: Container(
                                    decoration: context.hrx3dCard(radius: 16),
                                    child: ListTile(
                                      title: Text((a['date'] ?? a['checkInAt'] ?? a['check_in'] ?? 'Shift').toString()),
                                      subtitle: Text(
                                        'In: ${a['checkInAt'] ?? a['check_in'] ?? '-'} • Out: ${a['checkOutAt'] ?? a['check_out'] ?? '-'}',
                                        style: const TextStyle(fontSize: 12),
                                      ),
                                      trailing: StatusBadge(label: (a['status'] ?? 'Present').toString()),
                                    ),
                                  ),
                                ),
                              ),
                          ] else if (_tab == 1) ...[
                            if (_timesheets.isEmpty)
                              Container(
                                padding: const EdgeInsets.all(16),
                                decoration: context.hrx3dCard(radius: 16),
                                child: const Text('No timesheet entries yet.'),
                              )
                            else
                              ..._timesheets.map(
                                (t) => Padding(
                                  padding: const EdgeInsets.only(bottom: 8),
                                  child: Container(
                                    decoration: context.hrx3dCard(radius: 16),
                                    child: ListTile(
                                      title: Text(t.project),
                                      subtitle: Text('${t.date} • ${t.description}'),
                                      trailing: Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          StatusBadge(label: '${t.hours.toStringAsFixed(1)}h'),
                                          IconButton(
                                            icon: const Icon(Icons.delete_outline, size: 18),
                                            onPressed: () async {
                                              await widget.crmApi.deleteTimesheet(t.id);
                                              _load();
                                            },
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                          ] else ...[
                            if (_timeOff.isEmpty)
                              Container(
                                padding: const EdgeInsets.all(16),
                                decoration: context.hrx3dCard(radius: 16),
                                child: const Text('No time-off requests.'),
                              )
                            else
                              ..._timeOff.map(
                                (r) => Padding(
                                  padding: const EdgeInsets.only(bottom: 8),
                                  child: Container(
                                    padding: const EdgeInsets.all(14),
                                    decoration: context.hrx3dCard(radius: 16),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            Expanded(
                                              child: Text(r.type,
                                                  style: TextStyle(color: c.textPrimary, fontWeight: FontWeight.w700, fontSize: 14)),
                                            ),
                                            StatusBadge(label: r.status),
                                          ],
                                        ),
                                        const SizedBox(height: 4),
                                        Text('${r.startDate} → ${r.endDate}',
                                            style: TextStyle(color: c.textSecondary, fontSize: 12)),
                                        if (r.reason.isNotEmpty) ...[
                                          const SizedBox(height: 4),
                                          Text(r.reason, style: TextStyle(color: c.textSecondary, fontSize: 12)),
                                        ],
                                        if (canApprove && r.status.toLowerCase() == 'pending') ...[
                                          const SizedBox(height: 10),
                                          Row(
                                            children: [
                                              Expanded(
                                                child: ElevatedButton(
                                                  style: ElevatedButton.styleFrom(
                                                    backgroundColor: AppColors.brandTeal,
                                                    minimumSize: const Size(0, 38),
                                                  ),
                                                  onPressed: () async {
                                                    await widget.crmApi.approveTimeOff(r.id);
                                                    _load();
                                                  },
                                                  child: const Text('Approve'),
                                                ),
                                              ),
                                              const SizedBox(width: 8),
                                              Expanded(
                                                child: OutlinedButton(
                                                  style: OutlinedButton.styleFrom(
                                                    foregroundColor: AppColors.danger,
                                                    minimumSize: const Size(0, 38),
                                                  ),
                                                  onPressed: () async {
                                                    await widget.crmApi.refuseTimeOff(r.id);
                                                    _load();
                                                  },
                                                  child: const Text('Refuse'),
                                                ),
                                              ),
                                            ],
                                          ),
                                        ],
                                      ],
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ],
                      ),
                    ),
        ),
      ],
    );
  }
}

class _HrTab extends StatelessWidget {
  final String label;
  final bool active;
  final VoidCallback onTap;

  const _HrTab({required this.label, required this.active, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(
            color: active ? c.surface : Colors.transparent,
            borderRadius: BorderRadius.circular(8),
          ),
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: TextStyle(
              color: active ? c.textPrimary : c.textSecondary,
              fontSize: 11,
              fontWeight: FontWeight.w600,
            ),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ),
    );
  }
}
