import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import '../../core/services/api_service.dart';
import '../../providers/auth_provider.dart';

enum _ScanType { pickup, delivery }

class QrScanScreen extends ConsumerStatefulWidget {
  const QrScanScreen({super.key});

  @override
  ConsumerState<QrScanScreen> createState() => _QrScanScreenState();
}

class _QrScanScreenState extends ConsumerState<QrScanScreen> {
  final MobileScannerController _controller = MobileScannerController(
    detectionSpeed: DetectionSpeed.noDuplicates,
    facing: CameraFacing.back,
  );

  _ScanType _scanType = _ScanType.pickup;
  bool _isProcessing = false;
  String? _lastResult;
  String? _errorMessage;
  bool _torchOn = false;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _onDetect(BarcodeCapture capture) async {
    if (_isProcessing) return;
    final barcode = capture.barcodes.firstOrNull;
    if (barcode?.rawValue == null) return;
    final raw = barcode!.rawValue!;

    // QR payload is a JSON string {"donationId":…,"token":"<hex>",…}.
    // Fall back to treating raw value as the token directly if not JSON.
    String token = raw;
    try {
      final decoded = jsonDecode(raw);
      if (decoded is Map && decoded['token'] is String) {
        token = decoded['token'] as String;
      }
    } catch (_) {}

    setState(() {
      _isProcessing = true;
      _errorMessage = null;
      _lastResult = null;
    });

    try {
      final api = ref.read(apiServiceProvider);
      final scanTypeStr = _scanType == _ScanType.pickup ? 'pickup' : 'delivery';
      await api.scanQr(token: token, scanType: scanTypeStr);
      setState(() {
        _lastResult = _scanType == _ScanType.pickup
            ? '✅ Pickup confirmed!'
            : '✅ Delivery confirmed!';
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(_lastResult!),
            backgroundColor: Colors.green,
            behavior: SnackBarBehavior.floating,
          ),
        );
      }
    } catch (e) {
      String msg = 'Scan failed. Please try again.';
      final errorData = _extractError(e);
      if (errorData != null) msg = errorData;
      setState(() => _errorMessage = msg);
    } finally {
      await Future.delayed(const Duration(seconds: 2));
      if (mounted) {
        setState(() => _isProcessing = false);
      }
    }
  }

  String? _extractError(dynamic e) {
    try {
      return e.response?.data?['message'] as String?;
    } catch (_) {
      return null;
    }
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;

    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.black,
        foregroundColor: Colors.white,
        title: const Text('Scan QR Code', style: TextStyle(fontWeight: FontWeight.w700)),
        actions: [
          IconButton(
            icon: Icon(_torchOn ? Icons.flash_off : Icons.flash_on, color: Colors.white),
            onPressed: () {
              _controller.toggleTorch();
              setState(() => _torchOn = !_torchOn);
            },
          ),
        ],
      ),
      body: Stack(
        children: [
          // Camera
          MobileScanner(
            controller: _controller,
            onDetect: _onDetect,
          ),
          // Overlay
          CustomPaint(
            painter: _ScannerOverlayPainter(
              borderColor: _isProcessing
                  ? Colors.orange
                  : (_lastResult != null ? Colors.green : cs.primary),
            ),
            child: const SizedBox.expand(),
          ),
          // Top instruction
          Positioned(
            top: 24,
            left: 16,
            right: 16,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              decoration: BoxDecoration(
                color: Colors.black.withOpacity(0.65),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(
                _isProcessing
                    ? 'Processing...'
                    : 'Point camera at the donation QR code',
                textAlign: TextAlign.center,
                style: const TextStyle(color: Colors.white, fontSize: 14),
              ),
            ),
          ),
          // Scan type selector
          Positioned(
            bottom: 120,
            left: 16,
            right: 16,
            child: Container(
              decoration: BoxDecoration(
                color: Colors.black.withOpacity(0.75),
                borderRadius: BorderRadius.circular(16),
              ),
              padding: const EdgeInsets.all(12),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text(
                    'Scan Type',
                    style: TextStyle(color: Colors.white70, fontSize: 12),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: _ScanTypeButton(
                          label: 'Pickup',
                          icon: Icons.inventory_2_outlined,
                          selected: _scanType == _ScanType.pickup,
                          onTap: () => setState(() => _scanType = _ScanType.pickup),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: _ScanTypeButton(
                          label: 'Delivery',
                          icon: Icons.check_circle_outline,
                          selected: _scanType == _ScanType.delivery,
                          onTap: () => setState(() => _scanType = _ScanType.delivery),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          // Status message
          if (_lastResult != null || _errorMessage != null)
            Positioned(
              bottom: 40,
              left: 24,
              right: 24,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                decoration: BoxDecoration(
                  color: _lastResult != null
                      ? Colors.green.withOpacity(0.9)
                      : Colors.red.withOpacity(0.9),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Text(
                  _lastResult ?? _errorMessage!,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w600,
                    fontSize: 15,
                  ),
                ),
              ),
            ),
          // Processing indicator
          if (_isProcessing)
            const Center(
              child: CircularProgressIndicator(color: Colors.orange),
            ),
        ],
      ),
    );
  }
}

// ── Scan type button ──────────────────────────────────────────────────────────

class _ScanTypeButton extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  const _ScanTypeButton({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 150),
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: BoxDecoration(
          color: selected ? cs.primary : Colors.white.withOpacity(0.1),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: Colors.white, size: 18),
            const SizedBox(width: 6),
            Text(
              label,
              style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600),
            ),
          ],
        ),
      ),
    );
  }
}

// ── Scanner overlay painter ───────────────────────────────────────────────────

class _ScannerOverlayPainter extends CustomPainter {
  final Color borderColor;
  const _ScannerOverlayPainter({required this.borderColor});

  @override
  void paint(Canvas canvas, Size size) {
    final cutoutSize = size.width * 0.65;
    final cutoutLeft = (size.width - cutoutSize) / 2;
    final cutoutTop = (size.height - cutoutSize) / 2 - 40;
    final rect = Rect.fromLTWH(cutoutLeft, cutoutTop, cutoutSize, cutoutSize);
    final rrect = RRect.fromRectAndRadius(rect, const Radius.circular(16));

    // Dim overlay
    final dimPaint = Paint()..color = Colors.black.withOpacity(0.55);
    canvas.drawPath(
      Path.combine(
        PathOperation.difference,
        Path()..addRect(Rect.fromLTWH(0, 0, size.width, size.height)),
        Path()..addRRect(rrect),
      ),
      dimPaint,
    );

    // Corner brackets
    const cornerLen = 28.0;
    const strokeW = 3.5;
    final cornerPaint = Paint()
      ..color = borderColor
      ..strokeWidth = strokeW
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;

    final corners = [
      [Offset(rect.left, rect.top + cornerLen), Offset(rect.left, rect.top), Offset(rect.left + cornerLen, rect.top)],
      [Offset(rect.right - cornerLen, rect.top), Offset(rect.right, rect.top), Offset(rect.right, rect.top + cornerLen)],
      [Offset(rect.left, rect.bottom - cornerLen), Offset(rect.left, rect.bottom), Offset(rect.left + cornerLen, rect.bottom)],
      [Offset(rect.right - cornerLen, rect.bottom), Offset(rect.right, rect.bottom), Offset(rect.right, rect.bottom - cornerLen)],
    ];

    for (final pts in corners) {
      final path = Path()
        ..moveTo(pts[0].dx, pts[0].dy)
        ..lineTo(pts[1].dx, pts[1].dy)
        ..lineTo(pts[2].dx, pts[2].dy);
      canvas.drawPath(path, cornerPaint);
    }
  }

  @override
  bool shouldRepaint(_ScannerOverlayPainter old) => old.borderColor != borderColor;
}
