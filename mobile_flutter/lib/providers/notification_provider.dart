import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/app_notification.dart';
import '../core/services/api_service.dart';
import 'auth_provider.dart';

class NotificationState {
  final List<AppNotification> items;
  final int unreadCount;
  final bool loading;

  const NotificationState({
    this.items = const [],
    this.unreadCount = 0,
    this.loading = false,
  });

  NotificationState copyWith({
    List<AppNotification>? items, int? unreadCount, bool? loading,
  }) => NotificationState(
    items: items ?? this.items,
    unreadCount: unreadCount ?? this.unreadCount,
    loading: loading ?? this.loading,
  );
}

class NotificationNotifier extends StateNotifier<NotificationState> {
  final ApiService _api;

  NotificationNotifier(this._api) : super(const NotificationState());

  Future<void> load({bool refresh = false}) async {
    state = state.copyWith(loading: true);
    try {
      final res = await _api.getNotifications();
      final data = res.data['data'] as Map<String, dynamic>;
      final list = (data['notifications'] as List)
          .map((n) => AppNotification.fromJson(n as Map<String, dynamic>))
          .toList();
      final unread = list.where((n) => !n.isRead).length;
      state = state.copyWith(
          items: list, unreadCount: unread, loading: false);
    } catch (_) {
      state = state.copyWith(loading: false);
    }
  }

  Future<void> markRead(String id) async {
    await _api.markNotificationRead(id);
    final updated = state.items.map((n) =>
      n.id == id ? AppNotification.fromJson({
        '_id': n.id, 'title': n.title, 'message': n.message,
        'type': n.type, 'priority': n.priority,
        'isRead': true, 'createdAt': n.createdAt.toIso8601String(),
      }) : n
    ).toList();
    state = state.copyWith(
      items: updated,
      unreadCount: updated.where((n) => !n.isRead).length,
    );
  }

  Future<void> markAllRead() async {
    await _api.markAllRead();
    final updated = state.items.map((n) => AppNotification.fromJson({
      '_id': n.id, 'title': n.title, 'message': n.message,
      'type': n.type, 'priority': n.priority,
      'isRead': true, 'createdAt': n.createdAt.toIso8601String(),
    })).toList();
    state = state.copyWith(items: updated, unreadCount: 0);
  }

  void addFromSocket(Map<String, dynamic> payload) {
    final notification = AppNotification.fromJson({
      '_id': 'live-${DateTime.now().millisecondsSinceEpoch}',
      'title': payload['title'] ?? 'SmartFood AI',
      'message': payload['message'] ?? '',
      'type': payload['type'] ?? 'system',
      'priority': payload['priority'] ?? 'normal',
      'isRead': false,
      'createdAt': DateTime.now().toIso8601String(),
    });
    state = state.copyWith(
      items: [notification, ...state.items],
      unreadCount: state.unreadCount + 1,
    );
  }
}

final notificationProvider =
    StateNotifierProvider<NotificationNotifier, NotificationState>(
  (ref) => NotificationNotifier(ref.read(apiServiceProvider)),
);
