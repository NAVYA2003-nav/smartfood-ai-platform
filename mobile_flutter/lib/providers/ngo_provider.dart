import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../core/services/api_service.dart';
import 'auth_provider.dart';

class NgoDashboardData {
  final Map<String, dynamic> stats;
  final Map<String, dynamic> profile;

  const NgoDashboardData({required this.stats, required this.profile});

  factory NgoDashboardData.fromJson(Map<String, dynamic> j) => NgoDashboardData(
    stats: j['stats'] as Map<String, dynamic>? ?? {},
    profile: j['profile'] as Map<String, dynamic>? ?? {},
  );
}

class NgoState {
  final NgoDashboardData? dashboard;
  final List<Map<String, dynamic>> availableFood;
  final List<Map<String, dynamic>> requests;
  final bool loading;
  final bool submitting;
  final String? error;

  const NgoState({
    this.dashboard,
    this.availableFood = const [],
    this.requests = const [],
    this.loading = false,
    this.submitting = false,
    this.error,
  });

  NgoState copyWith({
    NgoDashboardData? dashboard,
    List<Map<String, dynamic>>? availableFood,
    List<Map<String, dynamic>>? requests,
    bool? loading,
    bool? submitting,
    String? error,
  }) => NgoState(
    dashboard: dashboard ?? this.dashboard,
    availableFood: availableFood ?? this.availableFood,
    requests: requests ?? this.requests,
    loading: loading ?? this.loading,
    submitting: submitting ?? this.submitting,
    error: error,
  );
}

class NgoNotifier extends StateNotifier<NgoState> {
  final ApiService _api;

  NgoNotifier(this._api) : super(const NgoState());

  Future<void> loadDashboard() async {
    state = state.copyWith(loading: true, error: null);
    try {
      final res = await _api.getNgoDashboard();
      final data = NgoDashboardData.fromJson(
          res.data['data'] as Map<String, dynamic>);
      state = state.copyWith(dashboard: data, loading: false);
    } catch (e) {
      state = state.copyWith(loading: false, error: e.toString());
    }
  }

  Future<void> loadAvailableFood({bool refresh = false}) async {
    state = state.copyWith(loading: true, error: null);
    try {
      final res = await _api.getAvailableFood();
      final data = res.data['data'] as Map<String, dynamic>;
      final list = List<Map<String, dynamic>>.from(
          (data['donations'] as List? ?? []).map((d) => d as Map<String, dynamic>));
      state = state.copyWith(availableFood: list, loading: false);
    } catch (e) {
      state = state.copyWith(loading: false, error: e.toString());
    }
  }

  Future<void> loadRequests({bool refresh = false}) async {
    state = state.copyWith(loading: true, error: null);
    try {
      final res = await _api.getNgoRequests();
      final data = res.data['data'] as Map<String, dynamic>;
      final list = List<Map<String, dynamic>>.from(
          (data['requests'] as List? ?? []).map((r) => r as Map<String, dynamic>));
      state = state.copyWith(requests: list, loading: false);
    } catch (e) {
      state = state.copyWith(loading: false, error: e.toString());
    }
  }

  Future<String?> acceptDonation(String donationId) async {
    state = state.copyWith(submitting: true);
    try {
      await _api.acceptDonation(donationId);
      state = state.copyWith(
        submitting: false,
        availableFood: state.availableFood
            .where((d) => d['_id'] != donationId)
            .toList(),
      );
      return null;
    } catch (e) {
      state = state.copyWith(submitting: false);
      return e.toString();
    }
  }
}

final ngoProvider = StateNotifierProvider<NgoNotifier, NgoState>(
  (ref) => NgoNotifier(ref.read(apiServiceProvider)),
);
