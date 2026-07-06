import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/ngo_provider.dart';

class RequestsScreen extends ConsumerStatefulWidget {
  const RequestsScreen({super.key});

  @override
  ConsumerState<RequestsScreen> createState() => _RequestsScreenState();
}

class _RequestsScreenState extends ConsumerState<RequestsScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() =>
        ref.read(ngoProvider.notifier).loadRequests());
  }

  Color _statusColor(String status, ColorScheme scheme) {
    switch (status) {
      case 'ngo_assigned': return scheme.primary;
      case 'picked_up':   return Colors.blue;
      case 'delivered':   return Colors.green;
      default:            return scheme.onSurfaceVariant;
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(ngoProvider);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(title: const Text('My Requests')),
      body: state.loading && state.requests.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : state.requests.isEmpty
              ? Center(
                  child: Text('No requests yet',
                    style: TextStyle(color: scheme.onSurfaceVariant)))
              : RefreshIndicator(
                  onRefresh: () =>
                      ref.read(ngoProvider.notifier).loadRequests(refresh: true),
                  child: ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: state.requests.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 10),
                    itemBuilder: (context, i) {
                      final req = state.requests[i];
                      final status = req['status'] as String? ?? '';
                      final donation = req['donation'] as Map<String, dynamic>? ?? {};
                      final qty = donation['quantity'] as Map<String, dynamic>? ?? {};
                      return Card(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Row(
                            children: [
                              CircleAvatar(
                                backgroundColor:
                                    scheme.secondaryContainer,
                                child: Icon(Icons.inbox_outlined,
                                  color: scheme.secondary),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment:
                                      CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      donation['foodName'] as String? ??
                                          'Unknown',
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w700)),
                                    const SizedBox(height: 4),
                                    Text(
                                      '${qty['value']} ${qty['unit']}',
                                      style: TextStyle(
                                        color: scheme.onSurfaceVariant,
                                        fontSize: 13)),
                                  ],
                                ),
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 10, vertical: 4),
                                decoration: BoxDecoration(
                                  color: _statusColor(status, scheme)
                                      .withValues(alpha: 0.12),
                                  borderRadius: BorderRadius.circular(20),
                                ),
                                child: Text(
                                  status.replaceAll('_', ' '),
                                  style: TextStyle(
                                    color: _statusColor(status, scheme),
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600)),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
    );
  }
}
