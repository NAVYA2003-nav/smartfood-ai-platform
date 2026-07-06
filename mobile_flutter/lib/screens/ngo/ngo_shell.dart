import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../providers/notification_provider.dart';
import '../../widgets/adaptive_shell.dart';

class NgoShell extends ConsumerStatefulWidget {
  final Widget child;
  const NgoShell({super.key, required this.child});

  @override
  ConsumerState<NgoShell> createState() => _NgoShellState();
}

class _NgoShellState extends ConsumerState<NgoShell> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() => ref.read(notificationProvider.notifier).load());
  }

  static const _tabs = [
    (label: 'Home',     icon: Icons.home_outlined,            selectedIcon: Icons.home,                route: '/ngo'),
    (label: 'Food',     icon: Icons.restaurant_menu_outlined, selectedIcon: Icons.restaurant_menu,     route: '/ngo/food'),
    (label: 'Requests', icon: Icons.inbox_outlined,           selectedIcon: Icons.inbox,               route: '/ngo/requests'),
    (label: 'Alerts',   icon: Icons.notifications_outlined,   selectedIcon: Icons.notifications,       route: '/ngo/notifications'),
    (label: 'Profile',  icon: Icons.person_outlined,          selectedIcon: Icons.person,              route: '/ngo/profile'),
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
