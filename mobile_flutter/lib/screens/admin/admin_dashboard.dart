import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/auth_provider.dart';
import '../../widgets/stat_card.dart';
import '../../widgets/activity_feed.dart';

class AdminDashboard extends ConsumerStatefulWidget {
  const AdminDashboard({super.key});

  @override
  ConsumerState<AdminDashboard> createState() => _AdminDashboardState();
}

class _AdminDashboardState extends ConsumerState<AdminDashboard> {
  // Exact fields returned by GET /api/admin/overview
  Map<String, dynamic> _stats = {};
  List<ActivityItem> _activity = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    Future.microtask(_load);
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final api = ref.read(apiServiceProvider);
      final res = await api.getAdminDashboard();
      final actRes = await api.getRecentActivity();

      final statsData = res.data['data'] as Map<String, dynamic>? ?? {};
      final actData = actRes.data['data'] as Map<String, dynamic>? ?? {};
      final actList = (actData['events'] as List?) ?? [];

      if (mounted) {
        setState(() {
          _stats = statsData;
          _activity = actList.map((item) => ActivityItem(
            title: item['title'] as String? ?? '',
            detail: item['detail'] as String? ?? '',
            eventType: item['eventName'] as String? ?? 'system',
            timestamp: DateTime.tryParse(
                    (item['timestamp'] ?? '').toString()) ??
                DateTime.now(),
          )).toList();
          _loading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authProvider);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      backgroundColor: scheme.surfaceContainerLowest,
      body: RefreshIndicator(
        onRefresh: _load,
        child: CustomScrollView(
          slivers: [
            SliverAppBar.large(
              title: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Admin Dashboard',
                    style: TextStyle(fontWeight: FontWeight.w800)),
                  Text(auth.user?.email ?? '',
                    style: TextStyle(
                      fontSize: 13, color: scheme.onSurfaceVariant)),
                ],
              ),
            ),
            SliverPadding(
              padding: const EdgeInsets.all(16),
              sliver: SliverList(
                delegate: SliverChildListDelegate([
                  if (_loading)
                    const Center(child: Padding(
                      padding: EdgeInsets.all(40),
                      child: CircularProgressIndicator()))
                  else ...[
                    GridView.count(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      crossAxisCount: 2,
                      childAspectRatio: 1.6,
                      crossAxisSpacing: 12,
                      mainAxisSpacing: 12,
                      children: [
                        StatCard(
                          label: 'Total Users',
                          value: '${_stats['totalUsers'] ?? 0}',
                          icon: Icons.people_outlined,
                          color: scheme.primary,
                        ),
                        StatCard(
                          label: 'Active NGOs',
                          value: '${_stats['activeNgos'] ?? 0}',
                          icon: Icons.business_outlined,
                          color: Colors.green,
                        ),
                        StatCard(
                          label: 'Volunteers',
                          value: '${_stats['activeVolunteers'] ?? 0}',
                          icon: Icons.directions_bike_outlined,
                          color: Colors.orange,
                        ),
                        StatCard(
                          label: 'Active Donations',
                          value: '${_stats['activeDonations'] ?? 0}',
                          icon: Icons.volunteer_activism,
                          color: scheme.tertiary,
                        ),
                        StatCard(
                          label: 'Meals Saved',
                          value: '${_stats['mealsSaved'] ?? 0}',
                          icon: Icons.lunch_dining_outlined,
                          color: Colors.blue,
                        ),
                        StatCard(
                          label: 'Deliveries Today',
                          value: '${_stats['deliveriesToday'] ?? 0}',
                          icon: Icons.local_shipping_outlined,
                          color: Colors.purple,
                        ),
                      ],
                    ),
                    if (_stats['successRate'] != null) ...[
                      const SizedBox(height: 16),
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Row(
                            children: [
                              Icon(Icons.trending_up,
                                color: scheme.primary, size: 28),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text('Success Rate',
                                      style: TextStyle(
                                        color: scheme.onSurfaceVariant,
                                        fontSize: 13)),
                                    Text('${_stats['successRate']}%',
                                      style: Theme.of(context)
                                        .textTheme.headlineSmall?.copyWith(
                                          fontWeight: FontWeight.w800,
                                          color: scheme.primary)),
                                  ],
                                ),
                              ),
                              Text('Waste reduced: '
                                  '${_stats['wasteReducedKg'] ?? 0} kg',
                                style: TextStyle(
                                  color: scheme.onSurfaceVariant,
                                  fontSize: 12)),
                            ],
                          ),
                        ),
                      ),
                    ],
                    const SizedBox(height: 16),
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
