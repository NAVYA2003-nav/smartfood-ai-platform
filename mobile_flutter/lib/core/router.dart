import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../providers/auth_provider.dart';
import '../screens/splash_screen.dart';
import '../screens/auth/login_screen.dart';
import '../screens/auth/register_screen.dart';
import '../screens/donor/donor_shell.dart';
import '../screens/donor/donor_dashboard.dart';
import '../screens/donor/donate_food_screen.dart';
import '../screens/donor/my_donations_screen.dart';
import '../screens/ngo/ngo_shell.dart';
import '../screens/ngo/ngo_dashboard.dart';
import '../screens/ngo/available_food_screen.dart';
import '../screens/ngo/requests_screen.dart';
import '../screens/volunteer/volunteer_shell.dart';
import '../screens/volunteer/volunteer_dashboard.dart';
import '../screens/volunteer/deliveries_screen.dart';
import '../screens/volunteer/delivery_map_screen.dart';
import '../screens/admin/admin_shell.dart';
import '../screens/admin/admin_dashboard.dart';
import '../screens/common/notifications_screen.dart';
import '../screens/common/profile_screen.dart';
import '../screens/shared/leaderboard_screen.dart';
import '../screens/shared/rewards_screen.dart';
import '../screens/volunteer/qr_scan_screen.dart';
import '../screens/donor/donation_qr_screen.dart';

final routerProvider = Provider<GoRouter>((ref) {
  final auth = ref.watch(authProvider);

  return GoRouter(
    initialLocation: '/splash',
    redirect: (context, state) {
      final splash = state.matchedLocation == '/splash';

      if (!auth.bootstrapped) return splash ? null : '/splash';

      final loggedIn = auth.isAuthenticated;
      final onAuth = state.matchedLocation.startsWith('/login') ||
          state.matchedLocation.startsWith('/register');

      if (!loggedIn && !onAuth) return '/login';
      if (loggedIn && onAuth) return _homeFor(auth.role);
      if (loggedIn && splash) return _homeFor(auth.role);

      return null;
    },
    routes: [
      GoRoute(path: '/splash', builder: (_, __) => const SplashScreen()),
      GoRoute(path: '/login',  builder: (_, __) => const LoginScreen()),
      GoRoute(path: '/register', builder: (_, __) => const RegisterScreen()),
      GoRoute(path: '/leaderboard', builder: (_, __) => const LeaderboardScreen()),

      ShellRoute(
        builder: (_, __, child) => DonorShell(child: child),
        routes: [
          GoRoute(path: '/donor',           builder: (_, __) => const DonorHome()),
          GoRoute(path: '/donor/donate',    builder: (_, __) => const DonateFoodScreen()),
          GoRoute(path: '/donor/donations', builder: (_, __) => const MyDonationsScreen()),
          GoRoute(path: '/donor/rewards',   builder: (_, __) => const RewardsScreen()),
          GoRoute(path: '/donor/profile',   builder: (_, __) => const ProfileScreen(role: 'donor')),
          GoRoute(path: '/donor/notifications', builder: (_, __) => const NotificationsScreen()),
          GoRoute(
            path: '/donor/donation/:id/qr',
            builder: (_, state) => DonationQrScreen(donationId: state.pathParameters['id']!),
          ),
        ],
      ),
      ShellRoute(
        builder: (_, __, child) => NgoShell(child: child),
        routes: [
          GoRoute(path: '/ngo',          builder: (_, __) => const NgoDashboard()),
          GoRoute(path: '/ngo/food',     builder: (_, __) => const AvailableFoodScreen()),
          GoRoute(path: '/ngo/requests', builder: (_, __) => const RequestsScreen()),
          GoRoute(path: '/ngo/profile',  builder: (_, __) => const ProfileScreen(role: 'ngo')),
          GoRoute(path: '/ngo/notifications', builder: (_, __) => const NotificationsScreen()),
        ],
      ),
      ShellRoute(
        builder: (_, __, child) => VolunteerShell(child: child),
        routes: [
          GoRoute(path: '/volunteer',             builder: (_, __) => const VolunteerDashboard()),
          GoRoute(path: '/volunteer/deliveries',  builder: (_, __) => const DeliveriesScreen()),
          GoRoute(path: '/volunteer/map',         builder: (_, __) => const DeliveryMapScreen()),
          GoRoute(path: '/volunteer/scan',        builder: (_, __) => const QrScanScreen()),
          GoRoute(path: '/volunteer/rewards',     builder: (_, __) => const RewardsScreen()),
          GoRoute(path: '/volunteer/profile',     builder: (_, __) => const ProfileScreen(role: 'volunteer')),
          GoRoute(path: '/volunteer/notifications', builder: (_, __) => const NotificationsScreen()),
        ],
      ),
      ShellRoute(
        builder: (_, __, child) => AdminShell(child: child),
        routes: [
          GoRoute(path: '/admin',         builder: (_, __) => const AdminDashboard()),
          GoRoute(path: '/admin/profile', builder: (_, __) => const ProfileScreen(role: 'admin')),
          GoRoute(path: '/admin/notifications', builder: (_, __) => const NotificationsScreen()),
        ],
      ),
    ],
  );
});

String _homeFor(String role) {
  switch (role) {
    case 'ngo':       return '/ngo';
    case 'volunteer': return '/volunteer';
    case 'admin':     return '/admin';
    default:          return '/donor';
  }
}
