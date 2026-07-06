import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:geolocator/geolocator.dart';
import '../../providers/volunteer_provider.dart';
import '../../models/delivery.dart' hide LatLng;
import '../../core/platform_utils.dart';

class DeliveryMapScreen extends ConsumerStatefulWidget {
  const DeliveryMapScreen({super.key});

  @override
  ConsumerState<DeliveryMapScreen> createState() => _DeliveryMapScreenState();
}

class _DeliveryMapScreenState extends ConsumerState<DeliveryMapScreen> {
  GoogleMapController? _mapCtrl;
  LatLng? _currentPos;
  Set<Marker> _markers = {};
  bool _locating = false;

  static const _defaultPos = LatLng(12.9716, 77.5946); // Bengaluru

  @override
  void initState() {
    super.initState();
    if (PlatformUtils.supportsMaps) {
      _getCurrentLocation();
    }
    Future.microtask(() =>
        ref.read(volunteerProvider.notifier).loadDeliveries());
  }

  Future<void> _getCurrentLocation() async {
    setState(() => _locating = true);
    try {
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.whileInUse ||
          permission == LocationPermission.always) {
        final pos = await Geolocator.getCurrentPosition(
          desiredAccuracy: LocationAccuracy.high,
        );
        if (mounted) {
          setState(() {
            _currentPos = LatLng(pos.latitude, pos.longitude);
          });
          _mapCtrl?.animateCamera(
              CameraUpdate.newLatLngZoom(_currentPos!, 14));
          ref.read(volunteerProvider.notifier)
              .updateLocation(pos.latitude, pos.longitude);
        }
      }
    } catch (_) {}
    if (mounted) setState(() => _locating = false);
  }

  void _buildMarkers(List<Delivery> deliveries) {
    final markers = <Marker>{};
    for (final d in deliveries) {
      if (d.pickupLat != null && d.pickupLng != null) {
        markers.add(Marker(
          markerId: MarkerId('pickup-${d.id}'),
          position: LatLng(d.pickupLat!, d.pickupLng!),
          icon: BitmapDescriptor.defaultMarkerWithHue(
              BitmapDescriptor.hueGreen),
          infoWindow: InfoWindow(
            title: 'Pickup: ${d.foodName}',
            snippet: d.status,
          ),
        ));
      }
      if (d.dropoffLat != null && d.dropoffLng != null) {
        markers.add(Marker(
          markerId: MarkerId('dropoff-${d.id}'),
          position: LatLng(d.dropoffLat!, d.dropoffLng!),
          icon: BitmapDescriptor.defaultMarkerWithHue(
              BitmapDescriptor.hueRed),
          infoWindow: InfoWindow(
            title: 'Dropoff: ${d.foodName}',
            snippet: d.ngoName,
          ),
        ));
      }
    }
    if (mounted) setState(() => _markers = markers);
  }

  @override
  Widget build(BuildContext context) {
    final deliveries = ref.watch(volunteerProvider).deliveries;

    // Desktop (Windows/macOS/Linux): Google Maps is not supported.
    // Show a delivery list with location details instead.
    if (!PlatformUtils.supportsMaps) {
      return _DesktopDeliveryList(deliveries: deliveries);
    }

    _buildMarkers(deliveries);

    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(title: const Text('Delivery Map')),
      body: Stack(
        children: [
          GoogleMap(
            initialCameraPosition: CameraPosition(
              target: _currentPos ?? _defaultPos,
              zoom: 13,
            ),
            myLocationEnabled: true,
            myLocationButtonEnabled: false,
            markers: _markers,
            onMapCreated: (ctrl) => _mapCtrl = ctrl,
          ),
          if (_locating)
            Positioned(
              top: 16, left: 0, right: 0,
              child: Center(
                child: Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 16, vertical: 8),
                  decoration: BoxDecoration(
                    color: scheme.surface,
                    borderRadius: BorderRadius.circular(20),
                    boxShadow: [BoxShadow(
                      color: Colors.black.withValues(alpha: 0.1),
                      blurRadius: 8,
                    )],
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      SizedBox(
                        width: 16, height: 16,
                        child: CircularProgressIndicator(strokeWidth: 2)),
                      SizedBox(width: 8),
                      Text('Getting location…',
                          style: TextStyle(fontSize: 13)),
                    ],
                  ),
                ),
              ),
            ),
          Positioned(
            bottom: 24, right: 16,
            child: FloatingActionButton(
              onPressed: _getCurrentLocation,
              child: const Icon(Icons.my_location),
            ),
          ),
        ],
      ),
    );
  }

  @override
  void dispose() {
    _mapCtrl?.dispose();
    super.dispose();
  }
}

/// Desktop fallback — shows deliveries as a scrollable list with address
/// information instead of an interactive map.
class _DesktopDeliveryList extends StatelessWidget {
  final List<Delivery> deliveries;
  const _DesktopDeliveryList({required this.deliveries});

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(title: const Text('Deliveries')),
      body: Column(
        children: [
          Container(
            margin: const EdgeInsets.all(16),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: scheme.secondaryContainer,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Row(
              children: [
                Icon(Icons.info_outline,
                    color: scheme.onSecondaryContainer, size: 20),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Live map view is available on the Android app. '
                    'Below is a list of all active deliveries with addresses.',
                    style: TextStyle(
                      fontSize: 13, color: scheme.onSecondaryContainer),
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: deliveries.isEmpty
                ? Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.local_shipping_outlined,
                            size: 64, color: scheme.outlineVariant),
                        const SizedBox(height: 16),
                        Text('No active deliveries',
                            style: Theme.of(context).textTheme.titleMedium),
                      ],
                    ),
                  )
                : ListView.separated(
                    padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                    itemCount: deliveries.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 8),
                    itemBuilder: (ctx, i) {
                      final d = deliveries[i];
                      return Card(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(children: [
                                Icon(Icons.local_shipping,
                                    size: 18,
                                    color: scheme.primary),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(d.foodName,
                                    style: const TextStyle(
                                        fontWeight: FontWeight.w600,
                                        fontSize: 15)),
                                ),
                                Chip(
                                  label: Text(d.status,
                                    style: const TextStyle(fontSize: 11)),
                                  visualDensity: VisualDensity.compact,
                                ),
                              ]),
                              const SizedBox(height: 12),
                              if (d.pickupLat != null) ...[
                                Row(children: [
                                  Icon(Icons.location_on,
                                      size: 16, color: Colors.green.shade600),
                                  const SizedBox(width: 6),
                                  Text('Pickup: '
                                    '${d.pickupLat!.toStringAsFixed(4)}, '
                                    '${d.pickupLng!.toStringAsFixed(4)}',
                                    style: const TextStyle(fontSize: 13)),
                                ]),
                                const SizedBox(height: 4),
                              ],
                              if (d.dropoffLat != null) ...[
                                Row(children: [
                                  Icon(Icons.flag,
                                      size: 16, color: Colors.red.shade600),
                                  const SizedBox(width: 6),
                                  Text('Dropoff (${d.ngoName ?? "NGO"}): '
                                    '${d.dropoffLat!.toStringAsFixed(4)}, '
                                    '${d.dropoffLng!.toStringAsFixed(4)}',
                                    style: const TextStyle(fontSize: 13)),
                                ]),
                              ],
                            ],
                          ),
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}
