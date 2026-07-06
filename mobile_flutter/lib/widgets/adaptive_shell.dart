import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

/// On screens narrower than 720 dp (phones) a [NavigationBar] sits at the
/// bottom — identical to the existing mobile shell behaviour.
///
/// On wider screens (Windows desktop, tablet landscape) a [NavigationRail] is
/// rendered on the left so the interface feels native to a desktop window.
class AdaptiveShell extends StatelessWidget {
  final Widget child;
  final List<AdaptiveDestination> destinations;
  final int currentIndex;
  final ValueChanged<int> onDestinationSelected;
  final String title;

  const AdaptiveShell({
    super.key,
    required this.child,
    required this.destinations,
    required this.currentIndex,
    required this.onDestinationSelected,
    this.title = 'SmartFood AI',
  });

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.of(context).size.width;
    final useRail = width >= 720;

    if (useRail) {
      return Scaffold(
        body: Row(
          children: [
            NavigationRail(
              selectedIndex: currentIndex,
              onDestinationSelected: onDestinationSelected,
              labelType: NavigationRailLabelType.all,
              leading: Padding(
                padding: const EdgeInsets.symmetric(vertical: 16),
                child: Column(
                  children: [
                    Container(
                      width: 44, height: 44,
                      decoration: BoxDecoration(
                        color: Theme.of(context).colorScheme.primary,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Icon(Icons.volunteer_activism,
                          color: Colors.white, size: 24),
                    ),
                    const SizedBox(height: 6),
                    Text('SmartFood',
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: Theme.of(context).colorScheme.primary,
                            )),
                  ],
                ),
              ),
              destinations: destinations.map((d) => NavigationRailDestination(
                icon: Badge(
                  isLabelVisible: d.badgeCount > 0,
                  label: Text('${d.badgeCount}'),
                  child: Icon(d.icon),
                ),
                selectedIcon: Badge(
                  isLabelVisible: d.badgeCount > 0,
                  label: Text('${d.badgeCount}'),
                  child: Icon(d.selectedIcon ?? d.icon),
                ),
                label: Text(d.label),
              )).toList(),
            ),
            const VerticalDivider(width: 1),
            Expanded(child: child),
          ],
        ),
      );
    }

    // Mobile — bottom navigation bar (existing behaviour)
    return Scaffold(
      body: child,
      bottomNavigationBar: NavigationBar(
        selectedIndex: currentIndex,
        onDestinationSelected: onDestinationSelected,
        destinations: destinations.map((d) => NavigationDestination(
          icon: Badge(
            isLabelVisible: d.badgeCount > 0,
            label: Text('${d.badgeCount}'),
            child: Icon(d.icon),
          ),
          label: d.label,
        )).toList(),
      ),
    );
  }
}

class AdaptiveDestination {
  final String label;
  final IconData icon;
  final IconData? selectedIcon;
  final String route;
  final int badgeCount;

  const AdaptiveDestination({
    required this.label,
    required this.icon,
    this.selectedIcon,
    required this.route,
    this.badgeCount = 0,
  });
}
