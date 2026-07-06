import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../providers/volunteer_provider.dart';
import '../../models/delivery.dart';

class DeliveriesScreen extends ConsumerStatefulWidget {
  const DeliveriesScreen({super.key});

  @override
  ConsumerState<DeliveriesScreen> createState() => _DeliveriesScreenState();
}

class _DeliveriesScreenState extends ConsumerState<DeliveriesScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() =>
        ref.read(volunteerProvider.notifier).loadDeliveries());
  }

  Color _statusColor(String status, ColorScheme scheme) {
    switch (status) {
      case 'assigned':    return scheme.primary;
      case 'picked_up':   return Colors.orange;
      case 'in_transit':  return Colors.blue;
      case 'delivered':   return Colors.green;
      default:            return scheme.onSurfaceVariant;
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(volunteerProvider);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(title: const Text('My Deliveries')),
      body: state.loading && state.deliveries.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : state.deliveries.isEmpty
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.local_shipping_outlined,
                        size: 64, color: scheme.onSurfaceVariant),
                      const SizedBox(height: 16),
                      Text('No deliveries yet',
                        style: TextStyle(color: scheme.onSurfaceVariant)),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: () => ref
                      .read(volunteerProvider.notifier)
                      .loadDeliveries(refresh: true),
                  child: ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: state.deliveries.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 10),
                    itemBuilder: (context, i) {
                      final delivery = state.deliveries[i];
                      return _DeliveryCard(
                        delivery: delivery,
                        statusColor: _statusColor(delivery.status, scheme),
                        onUpdateStatus: delivery.nextStatus != null
                            ? () async {
                                await ref
                                    .read(volunteerProvider.notifier)
                                    .updateDeliveryStatus(
                                        delivery.id, delivery.nextStatus!);
                              }
                            : null,
                        onViewMap: () => context.go('/volunteer/map'),
                      );
                    },
                  ),
                ),
    );
  }
}

class _DeliveryCard extends StatelessWidget {
  final Delivery delivery;
  final Color statusColor;
  final VoidCallback? onUpdateStatus;
  final VoidCallback onViewMap;

  const _DeliveryCard({
    required this.delivery,
    required this.statusColor,
    this.onUpdateStatus,
    required this.onViewMap,
  });

  String _nextLabel(String? next) {
    switch (next) {
      case 'picked_up':  return 'Mark Picked Up';
      case 'in_transit': return 'Mark In Transit';
      case 'delivered':  return 'Mark Delivered';
      default:           return 'Update';
    }
  }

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
                  child: Text(delivery.foodName,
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
                  child: Text(
                    delivery.status.replaceAll('_', ' '),
                    style: TextStyle(
                      color: statusColor,
                      fontSize: 12, fontWeight: FontWeight.w600)),
                ),
              ],
            ),
            if (delivery.ngoName.isNotEmpty) ...[
              const SizedBox(height: 6),
              Row(children: [
                Icon(Icons.business_outlined,
                  size: 14, color: scheme.onSurfaceVariant),
                const SizedBox(width: 4),
                Text(delivery.ngoName,
                  style: TextStyle(
                    color: scheme.onSurfaceVariant, fontSize: 13)),
              ]),
            ],
            const SizedBox(height: 12),
            Row(children: [
              if (onUpdateStatus != null)
                Expanded(
                  child: FilledButton(
                    onPressed: onUpdateStatus,
                    style: FilledButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 10)),
                    child: Text(_nextLabel(delivery.nextStatus),
                      style: const TextStyle(fontSize: 13)),
                  ),
                ),
              if (onUpdateStatus != null) const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: onViewMap,
                  icon: const Icon(Icons.map_outlined, size: 16),
                  label: const Text('Map'),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 10)),
                ),
              ),
            ]),
          ],
        ),
      ),
    );
  }
}
