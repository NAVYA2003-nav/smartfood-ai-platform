import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/donation_provider.dart';
import '../../models/donation.dart';

class MyDonationsScreen extends ConsumerStatefulWidget {
  const MyDonationsScreen({super.key});

  @override
  ConsumerState<MyDonationsScreen> createState() => _MyDonationsScreenState();
}

class _MyDonationsScreenState extends ConsumerState<MyDonationsScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() => ref.read(donationProvider.notifier).load());
  }

  Color _statusColor(String status, ColorScheme scheme) {
    switch (status) {
      case 'pending':      return Colors.orange;
      case 'ngo_assigned': return scheme.primary;
      case 'picked_up':   return Colors.blue;
      case 'delivered':   return Colors.green;
      case 'cancelled':   return scheme.error;
      default:            return scheme.onSurfaceVariant;
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(donationProvider);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(title: const Text('My Donations')),
      body: state.loading && state.donations.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : state.donations.isEmpty
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.restaurant_outlined,
                        size: 64, color: scheme.onSurfaceVariant),
                      const SizedBox(height: 16),
                      Text('No donations yet',
                        style: TextStyle(color: scheme.onSurfaceVariant)),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: () =>
                      ref.read(donationProvider.notifier).load(refresh: true),
                  child: ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: state.donations.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 10),
                    itemBuilder: (context, i) {
                      final d = state.donations[i];
                      return _DonationCard(
                        donation: d,
                        statusColor: _statusColor(d.status, scheme),
                        onCancel: d.status == 'pending'
                            ? () async {
                                await ref.read(donationProvider.notifier)
                                    .cancelDonation(d.id);
                              }
                            : null,
                      );
                    },
                  ),
                ),
    );
  }
}

class _DonationCard extends StatelessWidget {
  final Donation donation;
  final Color statusColor;
  final VoidCallback? onCancel;

  const _DonationCard({
    required this.donation,
    required this.statusColor,
    this.onCancel,
  });

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(donation.foodName,
                    style: const TextStyle(
                      fontWeight: FontWeight.w700, fontSize: 15)),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: statusColor.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(donation.statusLabel,
                    style: TextStyle(
                      color: statusColor,
                      fontSize: 12, fontWeight: FontWeight.w600)),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text('${donation.quantity.value} ${donation.quantity.unit}',
              style: TextStyle(color: scheme.onSurfaceVariant)),
            const SizedBox(height: 4),
            Text(donation.category,
              style: TextStyle(color: scheme.onSurfaceVariant, fontSize: 12)),
            if (onCancel != null) ...[
              const SizedBox(height: 12),
              TextButton.icon(
                onPressed: onCancel,
                icon: const Icon(Icons.cancel_outlined, size: 16),
                label: const Text('Cancel'),
                style: TextButton.styleFrom(
                  foregroundColor: scheme.error,
                  padding: EdgeInsets.zero,
                  minimumSize: const Size(0, 0),
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
