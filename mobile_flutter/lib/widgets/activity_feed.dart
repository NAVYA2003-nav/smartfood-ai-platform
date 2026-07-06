import 'package:flutter/material.dart';

class ActivityItem {
  final String title;
  final String detail;
  final String eventType;
  final DateTime timestamp;

  const ActivityItem({
    required this.title,
    required this.detail,
    required this.eventType,
    required this.timestamp,
  });
}

class ActivityFeed extends StatelessWidget {
  final List<ActivityItem> items;
  final bool isLive;

  const ActivityFeed({super.key, required this.items, this.isLive = true});

  IconData _iconFor(String type) {
    switch (type) {
      case 'donation:new':       return Icons.restaurant_outlined;
      case 'donation:accepted':  return Icons.check_circle_outline;
      case 'delivery:assigned':  return Icons.local_shipping_outlined;
      case 'delivery:completed': return Icons.task_alt;
      default:                   return Icons.notifications_outlined;
    }
  }

  Color _colorFor(String type, ColorScheme scheme) {
    switch (type) {
      case 'donation:new':       return scheme.primary;
      case 'donation:accepted':  return Colors.green;
      case 'delivery:assigned':  return Colors.orange;
      case 'delivery:completed': return Colors.green;
      default:                   return scheme.secondary;
    }
  }

  String _timeAgo(DateTime dt) {
    final diff = DateTime.now().difference(dt);
    if (diff.inSeconds < 60)  return 'just now';
    if (diff.inMinutes < 60)  return '${diff.inMinutes}m ago';
    if (diff.inHours < 24)    return '${diff.inHours}h ago';
    return '${diff.inDays}d ago';
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(Icons.bolt, size: 18, color: scheme.primary),
                const SizedBox(width: 6),
                Text('Live Activity',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700)),
                const Spacer(),
                if (isLive)
                  Container(
                    width: 8, height: 8,
                    decoration: BoxDecoration(
                      color: Colors.green,
                      shape: BoxShape.circle,
                      boxShadow: [BoxShadow(
                        color: Colors.green.withValues(alpha:0.5),
                        blurRadius: 6, spreadRadius: 1,
                      )],
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 12),
            if (items.isEmpty)
              Center(
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 24),
                  child: Text('Listening for platform events…',
                    style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 13)),
                ),
              )
            else
              ...items.map((item) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      width: 32, height: 32,
                      decoration: BoxDecoration(
                        color: _colorFor(item.eventType, scheme).withValues(alpha:0.12),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Icon(_iconFor(item.eventType),
                        size: 16,
                        color: _colorFor(item.eventType, scheme)),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(item.title,
                            style: const TextStyle(
                              fontWeight: FontWeight.w600, fontSize: 13)),
                          if (item.detail.isNotEmpty)
                            Text(item.detail,
                              style: TextStyle(
                                fontSize: 12, color: scheme.onSurfaceVariant),
                              maxLines: 1, overflow: TextOverflow.ellipsis),
                        ],
                      ),
                    ),
                    Text(_timeAgo(item.timestamp),
                      style: TextStyle(
                        fontSize: 10, color: scheme.onSurfaceVariant)),
                  ],
                ),
              )),
          ],
        ),
      ),
    );
  }
}
