import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../providers/notification_provider.dart';
import '../../widgets/adaptive_shell.dart';

class AdminShell extends ConsumerStatefulWidget {
  final Widget child;
  const AdminShell({super.key, required this.child});

  @override
  ConsumerState<AdminShell> createState() => _AdminShellState();
}

class _AdminShellState extends ConsumerState<AdminShell> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() => ref.read(notificationProvider.notifier).load());
  }

  static const _tabs = [
    (label: 'Dashboard', icon: Icons.dashboard_outlined,      selectedIcon: Icons.dashboard,        route: '/admin'),
    (label: 'Alerts',    icon: Icons.notifications_outlined,  selectedIcon: Icons.notifications,    route: '/admin/notifications'),
    (label: 'Profile',   icon: Icons.person_outlined,         selectedIcon: Icons.person,           route: '/admin/profile'),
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
