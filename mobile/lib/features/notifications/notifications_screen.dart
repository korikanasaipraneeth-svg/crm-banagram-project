import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/theme/app_theme.dart';
import '../../data/models/crm_models.dart';
import '../../services/api/crm_api_service.dart';
import '../../shared/widgets/empty_error_view.dart';
import '../../shared/widgets/status_badge.dart';

class NotificationsScreen extends StatefulWidget {
  final CrmApiService crmApi;

  const NotificationsScreen({super.key, required this.crmApi});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  bool _loading = true;
  String? _error;
  List<NotificationModel> _items = [];
  bool _unreadOnly = false;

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
      final list = await widget.crmApi.getNotifications();
      if (mounted) {
        setState(() {
          _items = list;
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
          _error = 'Failed to load notifications.';
          _loading = false;
        });
      }
    }
  }

  Future<void> _markAllRead() async {
    try {
      await widget.crmApi.markAllNotificationsRead();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('All notifications marked as read.')));
        _load();
      }
    } on ApiException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.hrx;
    final unreadCount = _items.where((n) => !n.read).length;
    final visible = _unreadOnly ? _items.where((n) => !n.read).toList() : _items;

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                      Text('ALERTS & UPDATES',
                          style: TextStyle(color: c.accent, fontSize: 11, fontWeight: FontWeight.w700, letterSpacing: 0.55)),
                      Text('Notifications ($unreadCount unread)', style: Theme.of(context).textTheme.titleLarge),
                  ],
                ),
              ),
              if (unreadCount > 0)
                TextButton(
                  onPressed: _markAllRead,
                  child: Text('Mark all read', style: TextStyle(color: c.accent, fontWeight: FontWeight.w600)),
                ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Row(
            children: [
              ChoiceChip(
                label: Text('All (${_items.length})'),
                selected: !_unreadOnly,
                showCheckmark: false,
                onSelected: (_) => setState(() => _unreadOnly = false),
                backgroundColor: c.card,
                selectedColor: AppColors.brandTeal,
                side: BorderSide(color: !_unreadOnly ? AppColors.brandTeal : c.border),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                labelStyle: TextStyle(
                  color: !_unreadOnly ? Colors.white : c.textPrimary,
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(width: 8),
              ChoiceChip(
                label: Text('Unread ($unreadCount)'),
                selected: _unreadOnly,
                showCheckmark: false,
                onSelected: (_) => setState(() => _unreadOnly = true),
                backgroundColor: c.card,
                selectedColor: AppColors.brandTeal,
                side: BorderSide(color: _unreadOnly ? AppColors.brandTeal : c.border),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                labelStyle: TextStyle(
                  color: _unreadOnly ? Colors.white : c.textPrimary,
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        Expanded(
          child: _loading
              ? const Center(child: CircularProgressIndicator())
              : _error != null
                  ? EmptyErrorView(icon: Icons.cloud_off_outlined, title: 'Alerts Unavailable', message: _error!, onRetry: _load)
                  : visible.isEmpty
                      ? EmptyErrorView(icon: Icons.notifications_none, title: 'All Caught Up', message: 'No notifications to show.', onRetry: _load)
                      : RefreshIndicator(
                          onRefresh: _load,
                          child: ListView.separated(
                            padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                            itemCount: visible.length,
                            separatorBuilder: (_, _) => const SizedBox(height: 8),
                            itemBuilder: (ctx, i) {
                              final n = visible[i];
                              return Container(
                                decoration: context.hrx3dCard(
                                  radius: 16,
                                  borderColor: n.read ? null : c.accent,
                                  tint: n.read ? null : c.accent,
                                ),
                                child: Material(
                                  color: Colors.transparent,
                                  borderRadius: BorderRadius.circular(16),
                                  child: InkWell(
                                    borderRadius: BorderRadius.circular(16),
                                    onTap: () async {
                                      if (!n.read) {
                                        await widget.crmApi.markNotificationRead(n.id);
                                        _load();
                                      }
                                    },
                                    child: Padding(
                                      padding: const EdgeInsets.all(14),
                                    child: Row(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Icon(
                                          n.read ? Icons.notifications_none : Icons.notifications_active_outlined,
                                          color: n.read ? c.textSecondary : c.accent,
                                          size: 20,
                                        ),
                                        const SizedBox(width: 10),
                                        Expanded(
                                          child: Column(
                                            crossAxisAlignment: CrossAxisAlignment.start,
                                            children: [
                                              Row(
                                                children: [
                                                  Expanded(
                                                    child: Text(n.title,
                                                        style: TextStyle(color: c.textPrimary, fontWeight: FontWeight.w700, fontSize: 14)),
                                                  ),
                                                  if (!n.read) const StatusBadge(label: 'New'),
                                                ],
                                              ),
                                              const SizedBox(height: 4),
                                              Text(n.message, style: TextStyle(color: c.textSecondary, fontSize: 12)),
                                            ],
                                          ),
                                        ),
                                        IconButton(
                                          icon: const Icon(Icons.close, size: 16),
                                          onPressed: () async {
                                            await widget.crmApi.deleteNotification(n.id);
                                            _load();
                                          },
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ),
                            );
                          },
                          ),
                        ),
        ),
      ],
    );
  }
}
