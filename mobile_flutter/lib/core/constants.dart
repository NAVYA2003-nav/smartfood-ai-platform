class AppConstants {
  // ── Backend base URL ─────────────────────────────────────────────────────
  // Override at build time with --dart-define flags:
  //
  //   Local (same WiFi, replace IP):
  //     flutter build apk --dart-define=API_BASE_URL=http://192.168.1.100:5000/api
  //                       --dart-define=SOCKET_URL=http://192.168.1.100:5000
  //
  //   Production (deployed server):
  //     flutter build apk --dart-define=API_BASE_URL=https://api.smartfoodai.com/api
  //                       --dart-define=SOCKET_URL=https://api.smartfoodai.com
  //
  //   Android emulator only (10.0.2.2 routes to host localhost):
  //     flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5000/api
  //                 --dart-define=SOCKET_URL=http://10.0.2.2:5000
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://YOUR_PRODUCTION_BACKEND_URL/api',
  );

  static const String socketUrl = String.fromEnvironment(
    'SOCKET_URL',
    defaultValue: 'https://YOUR_PRODUCTION_BACKEND_URL',
  );

  // Storage keys
  static const String kAccessToken  = 'sf_access_token';
  static const String kUser         = 'sf_user';
  static const String kThemeMode    = 'sf_theme_mode';

  // Connect / reconnect timeouts
  static const Duration connectTimeout  = Duration(seconds: 20);
  static const Duration receiveTimeout  = Duration(seconds: 30);

  // Roles
  static const String roleDonor    = 'donor';
  static const String roleNgo      = 'ngo';
  static const String roleVolunteer = 'volunteer';
  static const String roleAdmin    = 'admin';
}
