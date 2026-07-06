class AppNotification {
  final String id;
  final String title;
  final String message;
  final String type;
  final String priority;
  final bool isRead;
  final DateTime createdAt;

  const AppNotification({
    required this.id,
    required this.title,
    required this.message,
    required this.type,
    required this.priority,
    required this.isRead,
    required this.createdAt,
  });

  factory AppNotification.fromJson(Map<String, dynamic> j) => AppNotification(
    id: j['_id'] ?? '',
    title: j['title'] ?? '',
    message: j['message'] ?? '',
    type: j['type'] ?? 'system',
    priority: j['priority'] ?? 'normal',
    isRead: j['isRead'] ?? false,
    createdAt: DateTime.tryParse(j['createdAt'] ?? '') ?? DateTime.now(),
  );
}
