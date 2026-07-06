import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../providers/notification_provider.dart';
import '../../widgets/adaptive_shell.dart';

class DonorShell extends ConsumerStatefulWidget {
  final Widget child;
  const DonorShell({super.key, required this.child});

  @override
  ConsumerState<DonorShell> createState() => _DonorShellState();
}

class _DonorShellState extends ConsumerState<DonorShell> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() => ref.read(notificationProvider.notifier).load());
  }

  static const _tabs = [
    (label: 'Home',     icon: Icons.home_outlined,          selectedIcon: Icons.home,           route: '/donor'),
    (label: 'Donate',   icon: Icons.add_box_outlined,       selectedIcon: Icons.add_box,        route: '/donor/donate'),
    (label: 'My Gifts', icon: Icons.list_alt_outlined,      selectedIcon: Icons.list_alt,       route: '/donor/donations'),
    (label: 'Rewards',  icon: Icons.emoji_events_outlined,  selectedIcon: Icons.emoji_events,   route: '/donor/rewards'),
    (label: 'Alerts',   icon: Icons.notifications_outlined, selectedIcon: Icons.notifications,  route: '/donor/notifications'),
    (label: 'Profile',  icon: Icons.person_outlined,        selectedIcon: Icons.person,         route: '/donor/profile'),
  ];

  int _indexFor(String location) {
    for (int i = 0; i < _tabs.length; i++) {
      if (location.startsWith(_tabs[i].route)) return i;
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
