import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../providers/auth_provider.dart';
import '../../providers/volunteer_provider.dart';
import '../../widgets/stat_card.dart';

class VolunteerDashboard extends ConsumerStatefulWidget {
  const VolunteerDashboard({super.key});

  @override
  ConsumerState<VolunteerDashboard> createState() => _VolunteerDashboardState();
}

class _VolunteerDashboardState extends ConsumerState<VolunteerDashboard> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() =>
        ref.read(volunteerProvider.notifier).loadDashboard());
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authProvider);
    final state = ref.watch(volunteerProvider);
    final scheme = Theme.of(context).colorScheme;
    final stats = state.dashboard?.stats ?? {};
    final active = state.dashboard?.activeDeliveries ?? [];

    return Scaffold(
      backgroundColor: scheme.surfaceContainerLowest,
      body: RefreshIndicator(
        onRefresh: () =>
            ref.read(volunteerProvider.notifier).loadDashboard(),
        child: CustomScrollView(
          slivers: [
            SliverAppBar.large(
              title: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Volunteer Hub',
                    style: const TextStyle(fontWeight: FontWeight.w800)),
                  Text(auth.user?.name ?? '',
                    style: TextStyle(
                      fontSize: 13, color: scheme.onSurfaceVariant)),
                ],
              ),
              actions: [
                IconButton(
                  icon: const Icon(Icons.map_outlined),
                  onPressed: () => context.go('/volunteer/map'),
                ),
                IconButton(
                  icon: const Icon(Icons.notifications_outlined),
                  onPressed: () => context.go('/volunteer/notifications'),
                ),
              ],
            ),
            SliverPadding(
              padding: const EdgeInsets.all(16),
              sliver: SliverList(
                delegate: SliverChildListDelegate([
                  if (state.loading && state.dashboard == null)
                    const Center(child: Padding(
                      padding: EdgeInsets.all(40),
                      child: CircularProgressIndicator()))
                  else ...[
                    Row(children: [
                      Expanded(child: StatCard(
                        label: 'Active',
                        value: '${stats['assignedDeliveries'] ?? 0}',
                        icon: Icons.local_shipping_outlined,
                        color: scheme.primary,
                      )),
                      const SizedBox(width: 12),
                      Expanded(child: StatCard(
                        label: 'Completed',
                        value: '${stats['completedDeliveries'] ?? 0}',
                        icon: Icons.task_alt,
                        color: Colors.green,
                      )),
                      const SizedBox(width: 12),
                      Expanded(child: StatCard(
                        label: 'Score',
                        value: '${stats['volunteerScore'] ?? 0}',
                        icon: Icons.star_outline,
                        color: Colors.amber,
                      )),
                    ]),
                    const SizedBox(height: 20),

                    if (active.isNotEmpty) ...[
                      Text('Active Deliveries',
                        style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w700)),
                      const SizedBox(height: 12),
                      ...active.map((d) {
                        final donation = d['donation'] as Map<String, dynamic>? ?? {};
                        return Card(
                          margin: const EdgeInsets.only(bottom: 10),
                          child: ListTile(
                            leading: CircleAvatar(
                              backgroundColor: scheme.primaryContainer,
                              child: Icon(Icons.local_shipping_outlined,
                                color: scheme.primary),
                            ),
                            title: Text(
                              donation['foodName'] as String? ?? 'Unknown',
                              style: const TextStyle(fontWeight: FontWeight.w600)),
                            subtitle: Text(
                              d['status'] as String? ?? '',
                              style: TextStyle(color: scheme.primary)),
                            trailing: const Icon(Icons.chevron_right),
                            onTap: () => context.go('/volunteer/deliveries'),
                          ),
                        );
                      }),
                    ] else
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Column(
                            children: [
                              Icon(Icons.directions_bike_outlined,
                                size: 48, color: scheme.onSurfaceVariant),
                              const SizedBox(height: 12),
                              Text('No active deliveries',
                                style: TextStyle(color: scheme.onSurfaceVariant)),
                              const SizedBox(height: 16),
                              FilledButton.icon(
                                onPressed: () =>
                                    context.go('/volunteer/deliveries'),
                                icon: const Icon(Icons.search),
                                label: const Text('Find Deliveries'),
                              ),
                            ],
                          ),
                        ),
                      ),
                  ],
                ]),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
