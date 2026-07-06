import 'dart:io';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/donation.dart';
import '../core/services/api_service.dart';
import 'auth_provider.dart';

class DonationState {
  final List<Donation> donations;
  final bool loading;
  final String? error;
  final int page;
  final bool hasMore;

  const DonationState({
    this.donations = const [],
    this.loading = false,
    this.error,
    this.page = 1,
    this.hasMore = true,
  });

  DonationState copyWith({
    List<Donation>? donations,
    bool? loading,
    String? error,
    int? page,
    bool? hasMore,
  }) => DonationState(
    donations: donations ?? this.donations,
    loading: loading ?? this.loading,
    error: error,
    page: page ?? this.page,
    hasMore: hasMore ?? this.hasMore,
  );
}

class DonationNotifier extends StateNotifier<DonationState> {
  final ApiService _api;

  DonationNotifier(this._api) : super(const DonationState());

  Future<void> load({bool refresh = false}) async {
    if (state.loading) return;
    final page = refresh ? 1 : state.page;

    state = state.copyWith(loading: true, error: null);
    try {
      final res = await _api.getMyDonations(page: page);
      final data = res.data['data'] as Map<String, dynamic>;
      final list = ((data['donations'] as List?) ?? [])
          .map((d) => Donation.fromJson(d as Map<String, dynamic>))
          .toList();
      final total = (data['pagination'] as Map<String, dynamic>?)?['total']
          as int? ?? list.length;

      final updated = refresh ? list : [...state.donations, ...list];
      state = state.copyWith(
        donations: updated,
        loading: false,
        page: page + 1,
        hasMore: updated.length < total,
      );
    } catch (e) {
      state = state.copyWith(loading: false, error: e.toString());
    }
  }

  Future<String?> createDonation(
    Map<String, dynamic> data, {
    File? photoFile,
  }) async {
    try {
      if (photoFile != null) {
        final formData = FormData.fromMap({
          ...data,
          'images': await MultipartFile.fromFile(
            photoFile.path,
            filename: 'food.jpg',
          ),
        });
        final res = await _api.createDonationWithImages(formData);
        final donation = Donation.fromJson(
            res.data['data']['donation'] as Map<String, dynamic>);
        state = state.copyWith(donations: [donation, ...state.donations]);
      } else {
        final res = await _api.createDonation(data);
        final donation = Donation.fromJson(
            res.data['data']['donation'] as Map<String, dynamic>);
        state = state.copyWith(donations: [donation, ...state.donations]);
      }
      return null;
    } catch (e) {
      return e.toString();
    }
  }

  Future<void> cancelDonation(String id) async {
    await _api.cancelDonation(id);
    state = state.copyWith(
      donations: state.donations.map((d) {
        if (d.id != id) return d;
        return Donation.fromJson({
          '_id': d.id,
          'foodName': d.foodName,
          'category': d.category,
          'foodType': d.foodType,
          'quantity': {'value': d.quantity.value, 'unit': d.quantity.unit},
          'estimatedMeals': d.estimatedMeals,
          'status': 'cancelled',
          'expiryTime': d.expiryTime.toIso8601String(),
          'createdAt': d.createdAt.toIso8601String(),
          'images': d.images,
        });
      }).toList(),
    );
  }
}

final donationProvider =
    StateNotifierProvider<DonationNotifier, DonationState>(
  (ref) => DonationNotifier(ref.read(apiServiceProvider)),
);
