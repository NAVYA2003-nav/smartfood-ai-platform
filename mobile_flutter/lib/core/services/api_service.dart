import 'dart:io';
import 'package:dio/dio.dart';
import 'package:dio/io.dart';
import 'package:flutter/foundation.dart';
import '../constants.dart';
import 'storage_service.dart';

class ApiService {
  static final ApiService _instance = ApiService._internal();
  factory ApiService() => _instance;
  ApiService._internal() { _init(); }

  late final Dio _dio;
  late final Dio _refreshDio;

  void _init() {
    final opts = BaseOptions(
      baseUrl: AppConstants.baseUrl,
      connectTimeout: AppConstants.connectTimeout,
      receiveTimeout: AppConstants.receiveTimeout,
      headers: {'Content-Type': 'application/json'},
    );

    _dio = Dio(opts);
    _refreshDio = Dio(opts);

    // Debug only: trust self-signed / localhost certs during development.
    // In release builds this block is compiled out — TLS is enforced normally.
    if (kDebugMode) {
      (_dio.httpClientAdapter as IOHttpClientAdapter).createHttpClient = () {
        final client = HttpClient();
        client.badCertificateCallback = (_, __, ___) => true;
        return client;
      };
    }

    _dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) async {
        final token = await StorageService.getToken();
        if (token != null) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        handler.next(options);
      },
      onError: (error, handler) async {
        if (error.response?.statusCode == 401 && !_isRefreshRequest(error)) {
          try {
            final res = await _refreshDio.post('/auth/refresh');
            final newToken = res.data['accessToken'] as String?;
            if (newToken != null) {
              await StorageService.saveToken(newToken);
              error.requestOptions.headers['Authorization'] = 'Bearer $newToken';
              final retry = await _dio.fetch(error.requestOptions);
              return handler.resolve(retry);
            }
          } catch (_) {
            await StorageService.clear();
          }
        }
        handler.next(error);
      },
    ));
  }

  bool _isRefreshRequest(DioException e) =>
      e.requestOptions.path.contains('/auth/refresh');

  // ── Auth ───────────────────────────────────────────────────────────────
  Future<Response> login(String email, String password) =>
      _dio.post('/auth/login', data: {'email': email, 'password': password});

  Future<Response> register(Map<String, dynamic> data) =>
      _dio.post('/auth/register', data: data);

  Future<Response> getMe() => _dio.get('/auth/me');

  Future<Response> logout() => _dio.post('/auth/logout');

  // ── Stats ──────────────────────────────────────────────────────────────
  Future<Response> getPlatformStats() => _dio.get('/stats');

  Future<Response> getRecentActivity() => _dio.get('/stats/activity');

  // ── Donor ──────────────────────────────────────────────────────────────
  Future<Response> getMyDonations({int page = 1, int limit = 10, String? status}) =>
      _dio.get('/donations', queryParameters: {
        'page': page, 'limit': limit, if (status != null) 'status': status,
      });

  Future<Response> createDonation(Map<String, dynamic> data) =>
      _dio.post('/donations', data: data);

  Future<Response> createDonationWithImages(FormData formData) =>
      _dio.post('/donations', data: formData,
          options: Options(contentType: 'multipart/form-data'));

  Future<Response> getDonationById(String id) =>
      _dio.get('/donations/$id');

  Future<Response> cancelDonation(String id, {String? reason}) =>
      _dio.patch('/donations/$id/cancel', data: {'reason': reason ?? ''});

  Future<Response> getDonorStats() => _dio.get('/donations/stats');

  // ── NGO ────────────────────────────────────────────────────────────────
  Future<Response> getNgoDashboard() => _dio.get('/ngo/dashboard');

  Future<Response> getAvailableFood({
    int page = 1, int limit = 10,
    int maxDistance = 50,
    String? category,
  }) =>
      _dio.get('/ngo/available-food', queryParameters: {
        'page': page, 'limit': limit, 'maxDistance': maxDistance,
        if (category != null) 'category': category,
      });

  Future<Response> acceptDonation(String id) =>
      _dio.post('/ngo/donations/$id/accept');

  Future<Response> getNgoRequests({int page = 1, String? status}) =>
      _dio.get('/ngo/requests', queryParameters: {
        'page': page, if (status != null) 'status': status,
      });

  Future<Response> getNgoRequestById(String id) =>
      _dio.get('/ngo/requests/$id');

  Future<Response> getNearbyVolunteers({String? donationId, int radius = 25}) =>
      _dio.get('/ngo/volunteers', queryParameters: {
        if (donationId != null) 'donationId': donationId,
        'radius': radius,
      });

  Future<Response> assignVolunteer(String requestId, String volunteerId) =>
      _dio.post('/ngo/requests/$requestId/assign-volunteer',
          data: {'volunteerId': volunteerId});

  Future<Response> getNgoAnalytics() => _dio.get('/ngo/analytics');

  // ── Volunteer ──────────────────────────────────────────────────────────
  Future<Response> getVolunteerDashboard() =>
      _dio.get('/volunteer/dashboard');

  Future<Response> getVolunteerDeliveries({
    int page = 1, String? status,
  }) =>
      _dio.get('/volunteer/deliveries', queryParameters: {
        'page': page, if (status != null) 'status': status,
      });

  Future<Response> getDeliveryById(String id) =>
      _dio.get('/volunteer/deliveries/$id');

  Future<Response> acceptDelivery(String id) =>
      _dio.post('/volunteer/deliveries/$id/accept');

  Future<Response> updateDeliveryStatus(String id, String status) =>
      _dio.patch('/volunteer/deliveries/$id/status', data: {'status': status});

  Future<Response> getVolunteerHistory({int page = 1}) =>
      _dio.get('/volunteer/history', queryParameters: {'page': page});

  Future<Response> getVolunteerAnalytics() =>
      _dio.get('/volunteer/analytics');

  Future<Response> updateVolunteerLocation(double lat, double lng) =>
      _dio.patch('/auth/location', data: {'latitude': lat, 'longitude': lng});

  // ── Admin ──────────────────────────────────────────────────────────────
  Future<Response> getAdminDashboard() => _dio.get('/admin/overview');

  Future<Response> getAdminUsers({int page = 1, String? role}) =>
      _dio.get('/admin/users', queryParameters: {
        'page': page, if (role != null) 'role': role,
      });

  Future<Response> getAdminDonations({int page = 1}) =>
      _dio.get('/admin/donations', queryParameters: {'page': page});

  Future<Response> getAdminDeliveries({int page = 1}) =>
      _dio.get('/admin/deliveries', queryParameters: {'page': page});

  Future<Response> approveUser(String id) =>
      _dio.patch('/admin/users/$id/approve');

  // ── Notifications ──────────────────────────────────────────────────────
  Future<Response> getNotifications({int page = 1}) =>
      _dio.get('/notifications', queryParameters: {'page': page});

  Future<Response> markNotificationRead(String id) =>
      _dio.patch('/notifications/$id/read');

  Future<Response> markAllRead() =>
      _dio.patch('/notifications/read-all');

  // ── Profile ────────────────────────────────────────────────────────────
  Future<Response> updateProfile(Map<String, dynamic> data) =>
      _dio.patch('/auth/profile', data: data);

  Future<Response> changePassword(String current, String newPwd) =>
      _dio.patch('/auth/change-password',
          data: {'currentPassword': current, 'newPassword': newPwd});

  // ── Rewards & Badges ─────────────────────────────────────────────────────
  Future<Response> getMyRewards() => _dio.get('/rewards/me');

  Future<Response> getBadges({String? category}) =>
      _dio.get('/rewards/badges',
          queryParameters: {if (category != null) 'category': category});

  // ── Leaderboard ──────────────────────────────────────────────────────────
  Future<Response> getLeaderboard({
    required String role,
    String period = 'all-time',
    int page = 1,
    int limit = 20,
  }) =>
      _dio.get('/leaderboard', queryParameters: {
        'role': role, 'period': period, 'page': page, 'limit': limit,
      });

  // ── QR Code ──────────────────────────────────────────────────────────────
  Future<Response> getDonationQr(String donationId) =>
      _dio.get('/qr/donation/$donationId');

  Future<Response> scanQr({
    required String token,
    required String scanType,
    double? latitude,
    double? longitude,
  }) =>
      _dio.post('/qr/scan', data: {
        'token': token,
        'scanType': scanType,
        if (latitude != null) 'latitude': latitude,
        if (longitude != null) 'longitude': longitude,
      });

  // ── Ratings ──────────────────────────────────────────────────────────────
  Future<Response> submitRating({
    required String deliveryId,
    required String ratingType,
    required int score,
    String? feedback,
  }) =>
      _dio.post('/ratings', data: {
        'deliveryId': deliveryId,
        'ratingType': ratingType,
        'score': score,
        if (feedback != null && feedback.isNotEmpty) 'feedback': feedback,
      });

  Future<Response> getMyRatings() => _dio.get('/ratings/me');

  // ── Search ───────────────────────────────────────────────────────────────
  Future<Response> globalSearch({
    required String q,
    String type = 'all',
    int page = 1,
    int limit = 20,
  }) =>
      _dio.get('/search', queryParameters: {
        'q': q, 'type': type, 'page': page, 'limit': limit,
      });

  // ── Chat ─────────────────────────────────────────────────────────────────
  Future<Response> chat(String message) =>
      _dio.post('/chat', data: {'message': message});

  // ── Stats timeline ───────────────────────────────────────────────────────
  Future<Response> getStatsTimeline({String period = 'monthly'}) =>
      _dio.get('/stats/timeline', queryParameters: {'period': period});
}
