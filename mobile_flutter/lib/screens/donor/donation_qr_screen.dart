import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../../core/services/api_service.dart';
import '../../providers/auth_provider.dart';

// ── Provider ──────────────────────────────────────────────────────────────────

final _donationQrProvider = FutureProvider.family<Map<String, dynamic>, String>((ref, donationId) async {
  final api = ref.read(apiServiceProvider);
  final res = await api.getDonationQr(donationId);
  return res.data['data'] as Map<String, dynamic>? ?? res.data as Map<String, dynamic>;
});

// ── Screen ────────────────────────────────────────────────────────────────────

class DonationQrScreen extends ConsumerWidget {
  final String donationId;
  const DonationQrScreen({super.key, required this.donationId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cs = Theme.of(context).colorScheme;
    final async = ref.watch(_donationQrProvider(donationId));

    return Scaffold(
      appBar: AppBar(
        title: const Text('Donation QR Code', style: TextStyle(fontWeight: FontWeight.w700)),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => ref.invalidate(_donationQrProvider(donationId)),
          ),
        ],
      ),
      body: async.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.qr_code_2, size: 64, color: Colors.grey),
              const SizedBox(height: 16),
              const Text('Could not load QR code', style: TextStyle(fontSize: 16, color: Colors.grey)),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => ref.invalidate(_donationQrProvider(donationId)),
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
        data: (data) {
          // API response shape (GET /api/qr/donation/:id):
          // { donationId, foodName, status, qrDataUrl, qrToken, generatedAt, scanHistory }
          final token = data['qrToken'] as String? ?? '';
          final scanHistory = (data['scanHistory'] as List? ?? []).cast<Map<String, dynamic>>();
          final foodName = data['foodName'] as String? ?? 'Donation';
          final status = data['status'] as String? ?? '';
          final generatedAt = data['generatedAt'] as String?;

          return SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(24, 16, 24, 32),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                // Status chip
                _StatusChip(status: status),
                const SizedBox(height: 20),
                // Food name
                Text(
                  foodName,
                  style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 4),
                Text(
                  'ID: ...${donationId.length > 8 ? donationId.substring(donationId.length - 8) : donationId}',
                  style: TextStyle(color: cs.onSurface.withOpacity(0.45), fontSize: 12),
                ),
                const SizedBox(height: 28),
                // QR code display
                if (token.isNotEmpty) ...[
                  Container(
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(24),
                      boxShadow: [
                        BoxShadow(
                          color: cs.primary.withOpacity(0.15),
                          blurRadius: 24,
                          offset: const Offset(0, 8),
                        ),
                      ],
                    ),
                    child: QrImageView(
                      data: token,
                      version: QrVersions.auto,
                      size: 220,
                      backgroundColor: Colors.white,
                      eyeStyle: QrEyeStyle(
                        eyeShape: QrEyeShape.square,
                        color: cs.primary,
                      ),
                      dataModuleStyle: QrDataModuleStyle(
                        dataModuleShape: QrDataModuleShape.square,
                        color: Colors.black87,
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    decoration: BoxDecoration(
                      color: cs.surfaceContainerHighest,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.info_outline, size: 14, color: cs.onSurface.withOpacity(0.5)),
                        const SizedBox(width: 6),
                        Text(
                          'Show this to the volunteer at pickup & NGO at delivery',
                          style: TextStyle(fontSize: 11, color: cs.onSurface.withOpacity(0.6)),
                        ),
                      ],
                    ),
                  ),
                ] else ...[
                  Container(
                    padding: const EdgeInsets.all(32),
                    decoration: BoxDecoration(
                      color: cs.surfaceContainerHighest,
                      borderRadius: BorderRadius.circular(24),
                    ),
                    child: const Icon(Icons.qr_code_2, size: 80, color: Colors.grey),
                  ),
                  const SizedBox(height: 12),
                  const Text('QR code not yet generated', style: TextStyle(color: Colors.grey)),
                ],
                const SizedBox(height: 32),
                // Scan history
                _ScanHistorySection(history: scanHistory),
              ],
            ),
          );
        },
      ),
    );
  }
}

// ── Status chip ───────────────────────────────────────────────────────────────

class _StatusChip extends StatelessWidget {
  final String status;
  const _StatusChip({required this.status});

  Color get _color {
    switch (status) {
      case 'pending': return Colors.orange;
      case 'accepted': return Colors.blue;
      case 'picked_up': return Colors.purple;
      case 'delivered': return Colors.green;
      case 'cancelled': return Colors.red;
      default: return Colors.grey;
    }
  }

  String get _label {
    switch (status) {
      case 'pending': return 'Pending';
      case 'accepted': return 'Accepted';
      case 'picked_up': return 'Picked Up';
      case 'delivered': return 'Delivered';
      case 'cancelled': return 'Cancelled';
      default: return status;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
      decoration: BoxDecoration(
        color: _color.withOpacity(0.12),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: _color.withOpacity(0.4)),
      ),
      child: Text(
        _label,
        style: TextStyle(color: _color, fontWeight: FontWeight.w700, fontSize: 13),
      ),
    );
  }
}

// ── Scan history ──────────────────────────────────────────────────────────────

class _ScanHistorySection extends StatelessWidget {
  final List<Map<String, dynamic>> history;
  const _ScanHistorySection({required this.history});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const Text('📋', style: TextStyle(fontSize: 18)),
            const SizedBox(width: 8),
            Text(
              'Scan History (${history.length})',
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
            ),
          ],
        ),
        const SizedBox(height: 12),
        if (history.isEmpty)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: cs.surfaceContainerHighest.withOpacity(0.5),
              borderRadius: BorderRadius.circular(14),
            ),
            child: const Text(
              'No scans recorded yet',
              textAlign: TextAlign.center,
              style: TextStyle(color: Colors.grey, fontSize: 14),
            ),
          )
        else
          ...history.map((scan) => _ScanHistoryTile(scan: scan)),
      ],
    );
  }
}

class _ScanHistoryTile extends StatelessWidget {
  final Map<String, dynamic> scan;
  const _ScanHistoryTile({required this.scan});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final scanType = scan['scanType'] as String? ?? '';
    final role = scan['role'] as String? ?? '';
    final timestampStr = scan['timestamp'] as String?;
    final note = scan['note'] as String?;

    String label = scanType == 'pickup' ? 'Pickup Scan' : 'Delivery Scan';
    String roleLabel = role.isNotEmpty ? '${role[0].toUpperCase()}${role.substring(1)}' : '';
    String timeLabel = '';
    if (timestampStr != null) {
      try {
        final dt = DateTime.parse(timestampStr).toLocal();
        timeLabel = '${dt.day}/${dt.month}/${dt.year} ${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}';
      } catch (_) {}
    }

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: cs.surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: cs.outlineVariant.withOpacity(0.4)),
      ),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: scanType == 'pickup' ? Colors.blue.withOpacity(0.1) : Colors.green.withOpacity(0.1),
              shape: BoxShape.circle,
            ),
            child: Center(
              child: Text(
                scanType == 'pickup' ? '📦' : '✅',
                style: const TextStyle(fontSize: 20),
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                Text(
                  '$roleLabel${timeLabel.isNotEmpty ? ' · $timeLabel' : ''}',
                  style: TextStyle(fontSize: 12, color: cs.onSurface.withOpacity(0.55)),
                ),
                if (note != null && note.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(note, style: TextStyle(fontSize: 11, color: cs.onSurface.withOpacity(0.4))),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
