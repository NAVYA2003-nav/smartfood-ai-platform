class Delivery {
  final String id;
  final String status;
  final String? donationId;
  final String _foodName;
  final String? donorName;
  final String _ngoName;
  final double? distanceKm;
  final DateTime? assignedAt;
  final DateTime? deliveredAt;
  final LatLng? pickupLocation;
  final LatLng? dropoffLocation;

  const Delivery({
    required this.id,
    required this.status,
    this.donationId,
    required String foodName,
    this.donorName,
    required String ngoName,
    this.distanceKm,
    this.assignedAt,
    this.deliveredAt,
    this.pickupLocation,
    this.dropoffLocation,
  })  : _foodName = foodName,
        _ngoName = ngoName;

  String get foodName => _foodName.isNotEmpty ? _foodName : 'Unknown food';
  String get ngoName => _ngoName;

  factory Delivery.fromJson(Map<String, dynamic> j) {
    // Backend sends two shapes:
    // 1. The "card" format from volunteer controller (toDeliveryCard)
    //    with top-level foodItem / ngo object (already simplified)
    // 2. Raw Delivery document (from Delivery.findById)
    //    with populated donation / ngo objects

    final donation = j['donation'];
    final foodItem = j['foodItem'];
    final ngo = j['ngo'];
    final donor = j['donor'];
    // Card format uses 'timestamps', raw doc uses 'timestamps_'
    final ts = (j['timestamps'] ?? j['timestamps_'] ?? {}) as Map<String, dynamic>;
    final pickup  = j['pickupLocation'];
    final dropoff = j['dropoffLocation'];

    // Resolve food name: card format first, raw doc fallback
    String foodName = '';
    if (foodItem is Map) {
      foodName = foodItem['foodName'] as String? ?? '';
    } else if (donation is Map) {
      foodName = donation['foodName'] as String? ?? '';
    }

    // Resolve NGO name: card format gives { _id, name } already simplified
    String ngoName = '';
    if (ngo is Map) {
      ngoName = ngo['name'] as String?
          ?? ngo['ngoProfile']?['organizationName'] as String?
          ?? '';
    }

    // donorName: comes either from donor object (raw doc) or card's donor object
    String? donorName;
    if (donor is Map) donorName = donor['name'] as String?;

    return Delivery(
      id: j['_id']?.toString() ?? '',
      status: j['status'] as String? ?? 'assigned',
      donationId: (donation is Map ? donation['_id'] : j['donationId'])?.toString(),
      foodName: foodName,
      donorName: donorName,
      ngoName: ngoName,
      distanceKm: (j['distanceKm'] as num?)?.toDouble(),
      assignedAt:  DateTime.tryParse(ts['assignedAt']  as String? ?? ''),
      deliveredAt: DateTime.tryParse(ts['deliveredAt'] as String? ?? ''),
      pickupLocation:  pickup  != null ? LatLng.fromGeoJson(pickup  as Map<String, dynamic>) : null,
      dropoffLocation: dropoff != null ? LatLng.fromGeoJson(dropoff as Map<String, dynamic>) : null,
    );
  }

  // Convenience getters for map screen
  double? get pickupLat  => pickupLocation?.lat;
  double? get pickupLng  => pickupLocation?.lng;
  double? get dropoffLat => dropoffLocation?.lat;
  double? get dropoffLng => dropoffLocation?.lng;

  String get statusLabel {
    switch (status) {
      case 'assigned':    return 'Assigned';
      case 'accepted':    return 'Accepted';
      case 'picked_up':   return 'Picked Up';
      case 'on_the_way':  return 'On the Way';
      case 'delivered':   return 'Delivered';
      case 'cancelled':   return 'Cancelled';
      default:            return status;
    }
  }

  /// Returns the next status the volunteer can transition to.
  String? get nextStatus {
    switch (status) {
      case 'assigned':   return 'picked_up';
      case 'picked_up':  return 'on_the_way';
      case 'on_the_way': return 'delivered';
      default:           return null;
    }
  }
}

class LatLng {
  final double lat;
  final double lng;

  const LatLng(this.lat, this.lng);

  /// Parses MongoDB GeoJSON Point { type: "Point", coordinates: [lng, lat] }
  factory LatLng.fromGeoJson(Map<String, dynamic> j) {
    final coords = j['coordinates'] as List;
    return LatLng(
      (coords[1] as num).toDouble(),
      (coords[0] as num).toDouble(),
    );
  }
}
