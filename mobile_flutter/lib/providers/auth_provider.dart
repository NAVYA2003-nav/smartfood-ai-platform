import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/user.dart';
import '../core/services/api_service.dart';
import '../core/services/storage_service.dart';
import '../core/services/socket_service.dart';

// ── State ──────────────────────────────────────────────────────────────────
class AuthState {
  final User? user;
  final bool loading;
  final String? error;
  final bool bootstrapped;

  const AuthState({
    this.user,
    this.loading = false,
    this.error,
    this.bootstrapped = false,
  });

  AuthState copyWith({User? user, bool? loading, String? error, bool? bootstrapped}) =>
      AuthState(
        user: user ?? this.user,
        loading: loading ?? this.loading,
        error: error,
        bootstrapped: bootstrapped ?? this.bootstrapped,
      );

  bool get isAuthenticated => user != null;
  String get role => user?.role ?? '';
}

// ── Notifier ───────────────────────────────────────────────────────────────
class AuthNotifier extends StateNotifier<AuthState> {
  final ApiService _api;
  final SocketService _socket;

  AuthNotifier(this._api, this._socket) : super(const AuthState()) {
    _bootstrap();
  }

  // Restore session from secure storage on app launch
  Future<void> _bootstrap() async {
    final token = await StorageService.getToken();
    final userJson = await StorageService.getUser();

    if (token != null && userJson != null) {
      try {
          // Verify token is still valid (getMe returns { success, user } — no 'data' wrapper)
        final res = await _api.getMe();
        final freshUser = User.fromJson(res.data['user'] as Map<String, dynamic>);
        await StorageService.saveUser(jsonEncode(freshUser.toJson()));
        _socket.connect(freshUser.id, freshUser.role);
        state = state.copyWith(user: freshUser, bootstrapped: true);
        return;
      } catch (_) {
        await StorageService.clear();
      }
    }
    state = state.copyWith(bootstrapped: true);
  }

  Future<String?> login(String email, String password) async {
    state = state.copyWith(loading: true, error: null);
    try {
      final res = await _api.login(email, password);
      // Login response: { success, message, user, accessToken } — no 'data' wrapper
      final token = res.data['accessToken'] as String;
      final user = User.fromJson(res.data['user'] as Map<String, dynamic>);

      await StorageService.saveToken(token);
      await StorageService.saveUser(jsonEncode(user.toJson()));
      _socket.connect(user.id, user.role);

      state = state.copyWith(user: user, loading: false);
      return null;
    } catch (e) {
      final msg = _extractError(e);
      state = state.copyWith(loading: false, error: msg);
      return msg;
    }
  }

  Future<String?> register({
    required String name,
    required String email,
    required String password,
    required String role,
    String? organizationName,
    String? donorType,
    String? registrationNumber,
  }) async {
    state = state.copyWith(loading: true, error: null);
    try {
      final body = <String, dynamic>{
        'name': name, 'email': email, 'password': password, 'role': role,
        if (organizationName != null) 'organizationName': organizationName,
        if (donorType != null) 'donorType': donorType,
        if (registrationNumber != null) 'registrationNumber': registrationNumber,
      };
      await _api.register(body);
      // Registration sends a verification email; no auto-login.
      // Return a special marker so the screen can show the success message.
      state = state.copyWith(loading: false);
      return null;
    } catch (e) {
      final msg = _extractError(e);
      state = state.copyWith(loading: false, error: msg);
      return msg;
    }
  }

  Future<void> logout() async {
    try { await _api.logout(); } catch (_) {}
    _socket.disconnect();
    await StorageService.clear();
    state = const AuthState(bootstrapped: true);
  }

  String _extractError(dynamic e) {
    try {
      final data = (e as dynamic).response?.data;
      return data?['message'] ?? 'Something went wrong';
    } catch (_) {
      return e.toString();
    }
  }
}

// ── Providers ──────────────────────────────────────────────────────────────
final apiServiceProvider = Provider<ApiService>((_) => ApiService());
final socketServiceProvider = Provider<SocketService>((_) => SocketService());

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>(
  (ref) => AuthNotifier(
    ref.read(apiServiceProvider),
    ref.read(socketServiceProvider),
  ),
);
