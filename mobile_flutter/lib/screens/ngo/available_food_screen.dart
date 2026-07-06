import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/ngo_provider.dart';

class AvailableFoodScreen extends ConsumerStatefulWidget {
  const AvailableFoodScreen({super.key});

  @override
  ConsumerState<AvailableFoodScreen> createState() =>
      _AvailableFoodScreenState();
}

class _AvailableFoodScreenState extends ConsumerState<AvailableFoodScreen> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() =>
        ref.read(ngoProvider.notifier).loadAvailableFood());
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(ngoProvider);
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(title: const Text('Available Food')),
      body: state.loading && state.availableFood.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : state.availableFood.isEmpty
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.search_off,
                        size: 64, color: scheme.onSurfaceVariant),
                      const SizedBox(height: 16),
                      Text('No food available nearby',
                        style: TextStyle(color: scheme.onSurfaceVariant)),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: () => ref.read(ngoProvider.notifier)
                      .loadAvailableFood(refresh: true),
                  child: ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: state.availableFood.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 10),
                    itemBuilder: (context, i) {
                      final food = state.availableFood[i];
                      final qty = food['quantity'] as Map<String, dynamic>? ?? {};
                      return Card(
                        child: ListTile(
                          contentPadding: const EdgeInsets.all(16),
                          leading: CircleAvatar(
                            backgroundColor: scheme.primaryContainer,
                            child: Icon(Icons.restaurant_outlined,
                              color: scheme.primary),
                          ),
                          title: Text(food['foodName'] as String? ?? '',
                            style: const TextStyle(fontWeight: FontWeight.w700)),
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('${qty['value']} ${qty['unit']}',
                                style: TextStyle(
                                  color: scheme.primary,
                                  fontWeight: FontWeight.w600)),
                              Text(food['category'] as String? ?? '',
                                style: TextStyle(
                                  color: scheme.onSurfaceVariant,
                                  fontSize: 12)),
                            ],
                          ),
                          trailing: FilledButton(
                            onPressed: state.submitting
                                ? null
                                : () async {
                                    final err = await ref
                                        .read(ngoProvider.notifier)
                                        .acceptDonation(
                                            food['_id'].toString());
                                    if (err != null && context.mounted) {
                                      ScaffoldMessenger.of(context)
                                          .showSnackBar(SnackBar(
                                        content: Text(err)));
                                    } else if (context.mounted) {
                                      ScaffoldMessenger.of(context)
                                          .showSnackBar(const SnackBar(
                                        content: Text('Donation accepted!')));
                                    }
                                  },
                            child: const Text('Accept'),
                          ),
                        ),
                      );
                    },
                  ),
                ),
    );
  }
}
