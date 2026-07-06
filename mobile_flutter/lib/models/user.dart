class User {
  final String id;
  final String name;
  final String email;
  final String role;
  final String? phone;
  final String? avatar;
  final bool isActive;
  final String approvalStatus;
  final DonorProfile? donorProfile;
  final NgoProfile? ngoProfile;
  final VolunteerProfile? volunteerProfile;

  const User({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    this.phone,
    this.avatar,
    this.isActive = true,
    this.approvalStatus = 'approved',
    this.donorProfile,
    this.ngoProfile,
    this.volunteerProfile,
  });

  factory User.fromJson(Map<String, dynamic> j) => User(
    id: j['_id'] ?? j['id'] ?? '',
    name: j['name'] ?? '',
    email: j['email'] ?? '',
    role: j['role'] ?? '',
    phone: j['phone'],
    avatar: j['avatar'],
    isActive: j['isActive'] ?? true,
    approvalStatus: j['approvalStatus'] ?? 'approved',
    donorProfile: j['donorProfile'] != null
        ? DonorProfile.fromJson(j['donorProfile']) : null,
    ngoProfile: j['ngoProfile'] != null
        ? NgoProfile.fromJson(j['ngoProfile']) : null,
    volunteerProfile: j['volunteerProfile'] != null
        ? VolunteerProfile.fromJson(j['volunteerProfile']) : null,
  );

  Map<String, dynamic> toJson() => {
    '_id': id, 'name': name, 'email': email, 'role': role,
    'phone': phone, 'avatar': avatar,
    'isActive': isActive, 'approvalStatus': approvalStatus,
  };

  bool get isApproved => approvalStatus == 'approved';
}

class DonorProfile {
  final int totalDonations;
  final int mealsSaved;
  final int impactScore;
  final String? organizationName;

  const DonorProfile({
    this.totalDonations = 0,
    this.mealsSaved = 0,
    this.impactScore = 0,
    this.organizationName,
  });

  factory DonorProfile.fromJson(Map<String, dynamic> j) => DonorProfile(
    totalDonations: j['totalDonations'] ?? 0,
    mealsSaved: j['mealsSaved'] ?? 0,
    impactScore: j['impactScore'] ?? 0,
    organizationName: j['organizationName'],
  );
}

class NgoProfile {
  final String? organizationName;
  final int capacity;
  final double rating;
  final int beneficiariesServed;
  final int mealsDistributed;

  const NgoProfile({
    this.organizationName,
    this.capacity = 0,
    this.rating = 0,
    this.beneficiariesServed = 0,
    this.mealsDistributed = 0,
  });

  factory NgoProfile.fromJson(Map<String, dynamic> j) => NgoProfile(
    organizationName: j['organizationName'],
    capacity: j['capacity'] ?? 0,
    rating: (j['rating'] ?? 0).toDouble(),
    beneficiariesServed: j['beneficiariesServed'] ?? 0,
    mealsDistributed: j['mealsDistributed'] ?? 0,
  );
}

class VolunteerProfile {
  final String vehicleType;
  final bool isAvailable;
  final double rating;
  final int completedDeliveries;
  final int score;

  const VolunteerProfile({
    this.vehicleType = 'bike',
    this.isAvailable = false,
    this.rating = 0,
    this.completedDeliveries = 0,
    this.score = 0,
  });

  factory VolunteerProfile.fromJson(Map<String, dynamic> j) => VolunteerProfile(
    vehicleType: j['vehicleType'] ?? 'bike',
    isAvailable: j['isAvailable'] ?? false,
    rating: (j['rating'] ?? 0).toDouble(),
    completedDeliveries: j['completedDeliveries'] ?? 0,
    score: j['score'] ?? 0,
  );
}
