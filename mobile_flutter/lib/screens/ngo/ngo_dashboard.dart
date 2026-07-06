import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../providers/auth_provider.dart';
import '../../providers/ngo_provider.dart';
import '../../widgets/stat_card.dart';
import '../../widgets/activity_feed.dart';

class NgoDashboard extends ConsumerStatefulWidget {
  const NgoDashboard({super.key});

  @override
  ConsumerState<NgoDashboard> createState() => _NgoDashboardState();
}

class _NgoDashboardState extends ConsumerState<NgoDashboard> {
  List<ActivityItem> _activity = [];

  @override
  void initState() {
    super.initState();
    Future.microtask(() async {
      ref.read(ngoProvider.notifier).loadDashboard();
      _fetchActivity();
    });
  }

  Future<void> _fetchActivity() async {
    try {
      final api = ref.read(apiServiceProvider);
      final res = await api.getRecentActivity();
      final data = res.data['data'] as Map<String, dynamic>? ?? {};
      final list = (data['events'] as List?) ?? [];
      if (mounted) {
        setState(() {
          _activity = list.map((item) => ActivityItem(
            title: item['title'] as String? ?? '',
            detail: item['detail'] as String? ?? '',
            eventType: item['eventName'] as String? ?? 'system',
            timestamp: DateTime.tryParse(
                    (item['timestamp'] ?? '').toString()) ??
                DateTime.now(),
          )).toList();
        });
      }
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authProvider);
    final state = ref.watch(ngoProvider);
    final scheme = Theme.of(context).colorScheme;

    final stats = state.dashboard?.stats ?? {};

    return Scaffold(
      backgroundColor: scheme.surfaceContainerLowest,
      body: RefreshIndicator(
        onRefresh: () async {
          ref.read(ngoProvider.notifier).loadDashboard();
          await _fetchActivity();
        },
        child: CustomScrollView(
          slivers: [
            SliverAppBar.large(
              title: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('NGO Dashboard',
                    style: const TextStyle(fontWeight: FontWeight.w800)),
                  Text(auth.user?.name ?? '',
                    style: TextStyle(
                      fontSize: 13, color: scheme.onSurfaceVariant)),
                ],
              ),
              actions: [
                IconButton(
                  icon: const Icon(Icons.notifications_outlined),
                  onPressed: () => context.go('/ngo/notifications'),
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
                      child: CircularProgressIndicator(),
                    ))
                  else ...[
                    Row(children: [
                      Expanded(child: StatCard(
                        label: 'Active',
                        value: '${stats['activeRequests'] ?? 0}',
                        icon: Icons.restaurant_outlined,
                        color: scheme.primary,
                      )),
                      const SizedBox(width: 12),
                      Expanded(child: StatCard(
                        label: 'Accepted',
                        value: '${stats['totalAccepted'] ?? 0}',
                        icon: Icons.check_circle_outline,
                        color: Colors.green,
                      )),
                      const SizedBox(width: 12),
                      Expanded(child: StatCard(
                        label: 'Delivered',
                        value: '${stats['delivered'] ?? 0}',
                        icon: Icons.task_alt,
                        color: scheme.tertiary,
                      )),
                    ]),
                    const SizedBox(height: 16),
                    Row(children: [
                      Expanded(
                        child: FilledButton.icon(
                          onPressed: () => context.go('/ngo/food'),
                          icon: const Icon(Icons.search),
                          label: const Text('Find Food'),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () => context.go('/ngo/requests'),
                          icon: const Icon(Icons.inbox_outlined),
                          label: const Text('My Requests'),
                        ),
                      ),
                    ]),
                    const SizedBox(height: 20),
                    ActivityFeed(items: _activity),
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
