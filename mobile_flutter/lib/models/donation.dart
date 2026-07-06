class Donation {
  final String id;
  final String foodName;
  final String category;
  final String foodType;
  final String? description;
  final Quantity quantity;
  final int estimatedMeals;
  final String status;
  final DateTime expiryTime;
  final DateTime createdAt;
  final List<String> images;
  final double? distanceKm;
  final double? priorityScore;
  final String? expiryRisk;

  const Donation({
    required this.id,
    required this.foodName,
    required this.category,
    required this.foodType,
    this.description,
    required this.quantity,
    required this.estimatedMeals,
    required this.status,
    required this.expiryTime,
    required this.createdAt,
    this.images = const [],
    this.distanceKm,
    this.priorityScore,
    this.expiryRisk,
  });

  factory Donation.fromJson(Map<String, dynamic> j) => Donation(
    id: j['_id'] ?? '',
    foodName: j['foodName'] ?? '',
    category: j['category'] ?? '',
    foodType: j['foodType'] ?? '',
    description: j['description'],
    quantity: Quantity.fromJson(j['quantity'] ?? {}),
    estimatedMeals: j['estimatedMeals'] ?? 0,
    status: j['status'] ?? 'pending',
    expiryTime: DateTime.tryParse(j['expiryTime'] ?? '') ?? DateTime.now(),
    createdAt: DateTime.tryParse(j['createdAt'] ?? '') ?? DateTime.now(),
    images: List<String>.from(j['images'] ?? []),
    distanceKm: (j['distanceKm'] ?? j['aiMatchMeta']?['distanceKm'])?.toDouble(),
    priorityScore: (j['priorityScore'])?.toDouble(),
    expiryRisk: j['expiryRisk'],
  );

  bool get isExpired => expiryTime.isBefore(DateTime.now());
  bool get isPending => status == 'pending';

  String get statusLabel {
    switch (status) {
      case 'pending':        return 'Pending';
      case 'ngo_assigned':   return 'NGO Assigned';
      case 'volunteer_assigned': return 'En Route';
      case 'picked_up':      return 'Picked Up';
      case 'delivered':      return 'Delivered';
      case 'cancelled':      return 'Cancelled';
      case 'expired':        return 'Expired';
      default:               return status;
    }
  }
}

class Quantity {
  final double value;
  final String unit;

  const Quantity({required this.value, required this.unit});

  factory Quantity.fromJson(Map<String, dynamic> j) => Quantity(
    value: (j['value'] ?? 0).toDouble(),
    unit: j['unit'] ?? 'kg',
  );

  @override
  String toString() => '${value.toStringAsFixed(value.truncateToDouble() == value ? 0 : 1)} $unit';
}
