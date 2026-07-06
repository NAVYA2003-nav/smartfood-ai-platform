import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../providers/auth_provider.dart';
import '../../providers/donation_provider.dart';
import '../../widgets/stat_card.dart';
import '../../widgets/activity_feed.dart';

class DonorHome extends ConsumerStatefulWidget {
  const DonorHome({super.key});

  @override
  ConsumerState<DonorHome> createState() => _DonorHomeState();
}

class _DonorHomeState extends ConsumerState<DonorHome> {
  List<ActivityItem> _activity = [];

  @override
  void initState() {
    super.initState();
    Future.microtask(() async {
      ref.read(donationProvider.notifier).load();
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
    final donState = ref.watch(donationProvider);
    final scheme = Theme.of(context).colorScheme;

    final active = donState.donations
        .where((d) => d.status == 'pending' || d.status == 'ngo_assigned')
        .length;
    final completed = donState.donations
        .where((d) => d.status == 'delivered')
        .length;

    return Scaffold(
      backgroundColor: scheme.surfaceContainerLowest,
      body: RefreshIndicator(
        onRefresh: () async {
          ref.read(donationProvider.notifier).load(refresh: true);
          await _fetchActivity();
        },
        child: CustomScrollView(
          slivers: [
            SliverAppBar.large(
              title: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Hello, ${auth.user?.name.split(' ').first ?? 'Donor'}!',
                    style: const TextStyle(fontWeight: FontWeight.w800)),
                  Text('Make a difference today',
                    style: TextStyle(
                      fontSize: 13, color: scheme.onSurfaceVariant)),
                ],
              ),
              actions: [
                IconButton(
                  icon: const Icon(Icons.notifications_outlined),
                  onPressed: () => context.go('/donor/notifications'),
                ),
              ],
            ),
            SliverPadding(
              padding: const EdgeInsets.all(16),
              sliver: SliverList(
                delegate: SliverChildListDelegate([
                  // Stats row
                  Row(children: [
                    Expanded(child: StatCard(
                      label: 'Active Donations',
                      value: '$active',
                      icon: Icons.restaurant_outlined,
                      color: scheme.primary,
                    )),
                    const SizedBox(width: 12),
                    Expanded(child: StatCard(
                      label: 'Completed',
                      value: '$completed',
                      icon: Icons.task_alt,
                      color: Colors.green,
                    )),
                    const SizedBox(width: 12),
                    Expanded(child: StatCard(
                      label: 'Total',
                      value: '${donState.donations.length}',
                      icon: Icons.volunteer_activism,
                      color: scheme.tertiary,
                    )),
                  ]),
                  const SizedBox(height: 20),

                  // Quick donate CTA
                  Container(
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: [scheme.primary, scheme.tertiary],
                      ),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Ready to donate?',
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w800,
                                  fontSize: 18)),
                              const SizedBox(height: 4),
                              Text('Your food can feed families nearby',
                                style: TextStyle(
                                  color: Colors.white.withValues(alpha: 0.85),
                                  fontSize: 13)),
                              const SizedBox(height: 16),
                              ElevatedButton.icon(
                                onPressed: () => context.go('/donor/donate'),
                                icon: const Icon(Icons.add, size: 18),
                                label: const Text('Donate Food'),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: Colors.white,
                                  foregroundColor: scheme.primary,
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 16, vertical: 10),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 12),
                        Icon(Icons.lunch_dining,
                          size: 64, color: Colors.white.withValues(alpha: 0.3)),
                      ],
                    ),
                  ),
                  const SizedBox(height: 20),

                  // Live activity
                  ActivityFeed(items: _activity),
                ]),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
