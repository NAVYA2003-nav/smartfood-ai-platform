import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'package:file_picker/file_picker.dart';
import 'package:geolocator/geolocator.dart';
import 'dart:io';
import '../../providers/donation_provider.dart';
import '../../core/platform_utils.dart';

class DonateFoodScreen extends ConsumerStatefulWidget {
  const DonateFoodScreen({super.key});

  @override
  ConsumerState<DonateFoodScreen> createState() => _DonateFoodScreenState();
}

class _DonateFoodScreenState extends ConsumerState<DonateFoodScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl    = TextEditingController();
  final _qtyCtrl     = TextEditingController();
  final _addressCtrl = TextEditingController();
  final _notesCtrl   = TextEditingController();

  String _category = 'cooked_meals';
  String _foodType = 'veg';
  String _qtyUnit  = 'kg';
  int _expiryHours = 4;
  File? _photo;
  bool _loading = false;
  String? _error;

  // Must match backend FOOD_CATEGORIES
  static const _categories = [
    {'value': 'cooked_meals',    'label': 'Cooked Meals'},
    {'value': 'raw_ingredients', 'label': 'Raw Ingredients'},
    {'value': 'packaged_food',   'label': 'Packaged Food'},
    {'value': 'bakery',          'label': 'Bakery'},
    {'value': 'dairy',           'label': 'Dairy'},
    {'value': 'beverages',       'label': 'Beverages'},
    {'value': 'fruits_vegetables','label': 'Fruits & Vegetables'},
    {'value': 'other',           'label': 'Other'},
  ];

  // Must match backend FOOD_TYPES
  static const _foodTypes = [
    {'value': 'veg',     'label': 'Vegetarian'},
    {'value': 'non_veg', 'label': 'Non-Vegetarian'},
    {'value': 'vegan',   'label': 'Vegan'},
    {'value': 'jain',    'label': 'Jain'},
  ];

  // Must match backend allowed units
  static const _units = ['kg', 'plates', 'packets', 'liters', 'servings'];

  @override
  void dispose() {
    _nameCtrl.dispose();
    _qtyCtrl.dispose();
    _addressCtrl.dispose();
    _notesCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickImage() async {
    if (PlatformUtils.isDesktop) {
      // Desktop: use file_picker for image selection (no camera on desktop)
      final result = await FilePicker.platform.pickFiles(
        type: FileType.image,
        allowMultiple: false,
      );
      if (result != null && result.files.single.path != null) {
        setState(() => _photo = File(result.files.single.path!));
      }
    } else {
      // Mobile: camera capture (preferred) falling back to gallery
      final picker = ImagePicker();
      final picked = await picker.pickImage(
          source: ImageSource.camera, imageQuality: 80);
      if (picked != null) setState(() => _photo = File(picked.path));
    }
  }

  Future<(double, double)?> _getLocation() async {
    try {
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.whileInUse ||
          permission == LocationPermission.always) {
        final pos = await Geolocator.getCurrentPosition(
          desiredAccuracy: LocationAccuracy.medium);
        return (pos.latitude, pos.longitude);
      }
    } catch (_) {}
    return null;
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() { _loading = true; _error = null; });

    // Try to get GPS; fall back to zero coords (backend will use donor profile location)
    final loc = await _getLocation();
    final lat = loc?.$1 ?? 0.0;
    final lng = loc?.$2 ?? 0.0;

    final payload = {
      'foodName': _nameCtrl.text.trim(),
      'category': _category,
      'foodType': _foodType,
      'quantityValue': double.tryParse(_qtyCtrl.text) ?? 1.0,
      'quantityUnit': _qtyUnit,
      'expiryTime': DateTime.now()
          .add(Duration(hours: _expiryHours))
          .toIso8601String(),
      'pickupAddress': _addressCtrl.text.trim(),
      'pickupLat': lat,
      'pickupLng': lng,
      'notes': _notesCtrl.text.trim(),
    };

    final err = await ref.read(donationProvider.notifier)
        .createDonation(payload, photoFile: _photo);

    if (mounted) {
      setState(() { _loading = false; _error = err; });
      if (err == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Donation posted successfully!'),
            backgroundColor: Colors.green));
        context.go('/donor');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      appBar: AppBar(title: const Text('Donate Food')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (_error != null) ...[
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: scheme.errorContainer,
                    borderRadius: BorderRadius.circular(12)),
                  child: Text(_error!,
                    style: TextStyle(color: scheme.onErrorContainer)),
                ),
                const SizedBox(height: 16),
              ],

              // Photo
              GestureDetector(
                onTap: _pickImage,
                child: Container(
                  height: 150,
                  decoration: BoxDecoration(
                    color: scheme.surfaceContainerHighest,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: scheme.outlineVariant)),
                  child: _photo != null
                      ? ClipRRect(
                          borderRadius: BorderRadius.circular(16),
                          child: Image.file(_photo!, fit: BoxFit.cover))
                      : Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(
                              PlatformUtils.isDesktop
                                  ? Icons.folder_open_outlined
                                  : Icons.add_a_photo_outlined,
                              size: 36,
                              color: scheme.onSurfaceVariant,
                            ),
                            const SizedBox(height: 8),
                            Text(
                              PlatformUtils.isDesktop
                                  ? 'Choose image file (optional)'
                                  : 'Add photo (optional)',
                              style: TextStyle(color: scheme.onSurfaceVariant),
                            ),
                          ],
                        ),
                ),
              ),
              const SizedBox(height: 16),

              TextFormField(
                controller: _nameCtrl,
                decoration: const InputDecoration(
                  labelText: 'Food Name *',
                  prefixIcon: Icon(Icons.restaurant_outlined)),
                validator: (v) =>
                    (v == null || v.isEmpty) ? 'Required' : null,
              ),
              const SizedBox(height: 14),

              DropdownButtonFormField<String>(
                value: _category,
                decoration: const InputDecoration(
                  labelText: 'Category *',
                  prefixIcon: Icon(Icons.category_outlined)),
                items: _categories.map((c) => DropdownMenuItem(
                  value: c['value'], child: Text(c['label']!))).toList(),
                onChanged: (v) => setState(() => _category = v!),
              ),
              const SizedBox(height: 14),

              DropdownButtonFormField<String>(
                value: _foodType,
                decoration: const InputDecoration(
                  labelText: 'Food Type *',
                  prefixIcon: Icon(Icons.eco_outlined)),
                items: _foodTypes.map((t) => DropdownMenuItem(
                  value: t['value'], child: Text(t['label']!))).toList(),
                onChanged: (v) => setState(() => _foodType = v!),
              ),
              const SizedBox(height: 14),

              Row(children: [
                Expanded(
                  flex: 2,
                  child: TextFormField(
                    controller: _qtyCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: 'Quantity *'),
                    validator: (v) {
                      if (v == null || v.isEmpty) return 'Required';
                      if (double.tryParse(v) == null || double.parse(v) <= 0) {
                        return 'Must be > 0';
                      }
                      return null;
                    },
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: DropdownButtonFormField<String>(
                    value: _qtyUnit,
                    decoration: const InputDecoration(labelText: 'Unit'),
                    items: _units.map((u) => DropdownMenuItem(
                      value: u, child: Text(u))).toList(),
                    onChanged: (v) => setState(() => _qtyUnit = v!),
                  ),
                ),
              ]),
              const SizedBox(height: 14),

              // Expiry slider
              Row(children: [
                Icon(Icons.schedule, size: 18, color: scheme.onSurfaceVariant),
                const SizedBox(width: 8),
                Text('Expires in $_expiryHours hour${_expiryHours > 1 ? 's' : ''}',
                  style: TextStyle(color: scheme.onSurfaceVariant)),
              ]),
              Slider(
                value: _expiryHours.toDouble(),
                min: 1, max: 48, divisions: 47,
                label: '$_expiryHours h',
                onChanged: (v) => setState(() => _expiryHours = v.round()),
              ),

              TextFormField(
                controller: _addressCtrl,
                maxLines: 2,
                decoration: const InputDecoration(
                  labelText: 'Pickup Address *',
                  prefixIcon: Icon(Icons.location_on_outlined),
                  alignLabelWithHint: true),
                validator: (v) =>
                    (v == null || v.isEmpty) ? 'Required' : null,
              ),
              const SizedBox(height: 14),

              TextFormField(
                controller: _notesCtrl,
                maxLines: 3,
                decoration: const InputDecoration(
                  labelText: 'Additional Notes',
                  prefixIcon: Icon(Icons.notes_outlined),
                  alignLabelWithHint: true),
              ),
              const SizedBox(height: 28),

              SizedBox(
                height: 52,
                child: FilledButton.icon(
                  onPressed: _loading ? null : _submit,
                  icon: _loading
                      ? const SizedBox(
                          width: 18, height: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2, color: Colors.white))
                      : const Icon(Icons.volunteer_activism),
                  label: const Text('Post Donation',
                    style: TextStyle(fontSize: 16,
                      fontWeight: FontWeight.w700)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
