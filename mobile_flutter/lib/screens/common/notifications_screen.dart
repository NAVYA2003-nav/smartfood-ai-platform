import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/notification_provider.dart';
import '../../models/app_notification.dart';

class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({super.key});

  IconData _iconFor(String type) {
    switch (type) {
      case 'donation':    return Icons.volunteer_activism;
      case 'delivery':    return Icons.local_shipping_outlined;
      case 'acceptance':  return Icons.check_circle_outlined;
      case 'alert':       return Icons.warning_amber_outlined;
      default:            return Icons.notifications_outlined;
    }
  }

  Color _colorFor(String priority, ColorScheme scheme) {
    switch (priority) {
      case 'high':   return scheme.error;
      case 'medium': return Colors.orange;
      default:       return scheme.primary;
    }
  }

  String _timeAgo(DateTime dt) {
    final diff = DateTime.now().difference(dt);
    if (diff.inSeconds < 60)   return 'just now';
    if (diff.inMinutes < 60)   return '${diff.inMinutes}m ago';
    if (diff.inHours < 24)     return '${diff.inHours}h ago';
    return '${diff.inDays}d ago';
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(notificationProvider);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          if (state.unreadCount > 0)
            TextButton(
              onPressed: () =>
                  ref.read(notificationProvider.notifier).markAllRead(),
              child: const Text('Mark all read'),
            ),
        ],
      ),
      body: state.loading && state.items.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : state.items.isEmpty
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.notifications_none,
                        size: 64, color: scheme.onSurfaceVariant),
                      const SizedBox(height: 16),
                      Text('No notifications',
                        style: TextStyle(color: scheme.onSurfaceVariant)),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: () =>
                      ref.read(notificationProvider.notifier).load(refresh: true),
                  child: ListView.separated(
                    itemCount: state.items.length,
                    separatorBuilder: (_, __) =>
                        Divider(height: 1, color: scheme.outlineVariant),
                    itemBuilder: (context, i) {
                      final n = state.items[i];
                      return _NotificationTile(
                        notification: n,
                        icon: _iconFor(n.type),
                        iconColor: _colorFor(n.priority, scheme),
                        timeAgo: _timeAgo(n.createdAt),
                        onTap: n.isRead
                            ? null
                            : () => ref
                                .read(notificationProvider.notifier)
                                .markRead(n.id),
                      );
                    },
                  ),
                ),
    );
  }
}

class _NotificationTile extends StatelessWidget {
  final AppNotification notification;
  final IconData icon;
  final Color iconColor;
  final String timeAgo;
  final VoidCallback? onTap;

  const _NotificationTile({
    required this.notification,
    required this.icon,
    required this.iconColor,
    required this.timeAgo,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return ListTile(
      tileColor: notification.isRead
          ? null
          : scheme.primaryContainer.withValues(alpha: 0.3),
      onTap: onTap,
      leading: CircleAvatar(
        backgroundColor: iconColor.withValues(alpha: 0.12),
        child: Icon(icon, color: iconColor, size: 20),
      ),
      title: Text(notification.title,
        style: TextStyle(
          fontWeight: notification.isRead
              ? FontWeight.w400 : FontWeight.w700)),
      subtitle: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (notification.message.isNotEmpty)
            Text(notification.message,
              maxLines: 2, overflow: TextOverflow.ellipsis,
              style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 13)),
          Text(timeAgo,
            style: TextStyle(
              fontSize: 11, color: scheme.onSurfaceVariant)),
        ],
      ),
      trailing: notification.isRead
          ? null
          : Container(
              width: 8, height: 8,
              decoration: BoxDecoration(
                color: scheme.primary,
                shape: BoxShape.circle,
              ),
            ),
    );
  }
}
