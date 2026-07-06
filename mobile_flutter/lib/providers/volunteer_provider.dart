import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/delivery.dart';
import '../core/services/api_service.dart';
import 'auth_provider.dart';

class VolunteerDashboardData {
  final Map<String, dynamic> stats;
  final Map<String, dynamic> profile;
  final List<Map<String, dynamic>> activeDeliveries;
  final List<Map<String, dynamic>> upcomingDeliveries;

  const VolunteerDashboardData({
    required this.stats,
    required this.profile,
    required this.activeDeliveries,
    required this.upcomingDeliveries,
  });

  factory VolunteerDashboardData.fromJson(Map<String, dynamic> j) =>
      VolunteerDashboardData(
        stats: j['stats'] ?? {},
        profile: j['profile'] ?? {},
        activeDeliveries: List<Map<String, dynamic>>.from(
            j['activeDeliveries'] ?? []),
        upcomingDeliveries: List<Map<String, dynamic>>.from(
            j['upcomingDeliveries'] ?? []),
      );
}

class VolunteerState {
  final VolunteerDashboardData? dashboard;
  final List<Delivery> deliveries;
  final bool loading;
  final String? error;

  const VolunteerState({
    this.dashboard,
    this.deliveries = const [],
    this.loading = false,
    this.error,
  });

  VolunteerState copyWith({
    VolunteerDashboardData? dashboard,
    List<Delivery>? deliveries,
    bool? loading,
    String? error,
  }) => VolunteerState(
    dashboard: dashboard ?? this.dashboard,
    deliveries: deliveries ?? this.deliveries,
    loading: loading ?? this.loading,
    error: error,
  );
}

class VolunteerNotifier extends StateNotifier<VolunteerState> {
  final ApiService _api;

  VolunteerNotifier(this._api) : super(const VolunteerState());

  Future<void> loadDashboard() async {
    state = state.copyWith(loading: true, error: null);
    try {
      final res = await _api.getVolunteerDashboard();
      final data = VolunteerDashboardData.fromJson(
          res.data['data'] as Map<String, dynamic>);
      state = state.copyWith(dashboard: data, loading: false);
    } catch (e) {
      state = state.copyWith(loading: false, error: e.toString());
    }
  }

  Future<void> loadDeliveries({bool refresh = false}) async {
    state = state.copyWith(loading: true, error: null);
    try {
      final res = await _api.getVolunteerDeliveries();
      final data = res.data['data'] as Map<String, dynamic>;
      final list = (data['deliveries'] as List)
          .map((d) => Delivery.fromJson(d as Map<String, dynamic>))
          .toList();
      state = state.copyWith(deliveries: list, loading: false);
    } catch (e) {
      state = state.copyWith(loading: false, error: e.toString());
    }
  }

  Future<void> updateDeliveryStatus(String deliveryId, String newStatus) async {
    await _api.updateDeliveryStatus(deliveryId, newStatus);
    state = state.copyWith(
      deliveries: state.deliveries.map((d) {
        if (d.id == deliveryId) {
          return Delivery.fromJson({
            '_id': d.id, 'status': newStatus,
            'donation': {'foodName': d.foodName},
          });
        }
        return d;
      }).toList(),
    );
  }

  Future<void> acceptDelivery(String deliveryId) async {
    await _api.acceptDelivery(deliveryId);
    await loadDeliveries(refresh: true);
  }

  Future<void> updateLocation(double lat, double lng) async {
    try { await _api.updateVolunteerLocation(lat, lng); } catch (_) {}
  }
}

final volunteerProvider = StateNotifierProvider<VolunteerNotifier, VolunteerState>(
  (ref) => VolunteerNotifier(ref.read(apiServiceProvider)),
);
