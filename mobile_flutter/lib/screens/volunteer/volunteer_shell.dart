import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../providers/notification_provider.dart';
import '../../widgets/adaptive_shell.dart';

class VolunteerShell extends ConsumerStatefulWidget {
  final Widget child;
  const VolunteerShell({super.key, required this.child});

  @override
  ConsumerState<VolunteerShell> createState() => _VolunteerShellState();
}

class _VolunteerShellState extends ConsumerState<VolunteerShell> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() => ref.read(notificationProvider.notifier).load());
  }

  static const _tabs = [
    (label: 'Home',       icon: Icons.home_outlined,           selectedIcon: Icons.home,            route: '/volunteer'),
    (label: 'Deliveries', icon: Icons.local_shipping_outlined, selectedIcon: Icons.local_shipping,  route: '/volunteer/deliveries'),
    (label: 'Scan QR',    icon: Icons.qr_code_scanner_outlined, selectedIcon: Icons.qr_code_scanner, route: '/volunteer/scan'),
    (label: 'Map',        icon: Icons.map_outlined,            selectedIcon: Icons.map,             route: '/volunteer/map'),
    (label: 'Alerts',     icon: Icons.notifications_outlined,  selectedIcon: Icons.notifications,   route: '/volunteer/notifications'),
    (label: 'Profile',    icon: Icons.person_outlined,         selectedIcon: Icons.person,          route: '/volunteer/profile'),
  ];

  int _indexFor(String loc) {
    for (int i = 0; i < _tabs.length; i++) {
      if (loc.startsWith(_tabs[i].route)) return i;
    }
    return 0;
  }

  @override
  Widget build(BuildContext context) {
    final location = GoRouterState.of(context).matchedLocation;
    final currentIndex = _indexFor(location);
    final unread = ref.watch(notificationProvider).unreadCount;

    return AdaptiveShell(
      currentIndex: currentIndex,
      onDestinationSelected: (i) => context.go(_tabs[i].route),
      destinations: _tabs.map((t) => AdaptiveDestination(
        label: t.label,
        icon: t.icon,
        selectedIcon: t.selectedIcon,
        route: t.route,
        badgeCount: t.label == 'Alerts' ? unread : 0,
      )).toList(),
      child: widget.child,
    );
  }
}
