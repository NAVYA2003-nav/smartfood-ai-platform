import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../providers/auth_provider.dart';

class RegisterScreen extends ConsumerStatefulWidget {
  const RegisterScreen({super.key});

  @override
  ConsumerState<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends ConsumerState<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl  = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passCtrl  = TextEditingController();
  final _orgCtrl   = TextEditingController();
  final _regNoCtrl = TextEditingController();

  String _role = 'donor';
  String _donorType = 'restaurant';
  bool _obscure = true;
  bool _loading = false;
  String? _error;

  static const _roles = [
    {'value': 'donor',     'label': 'Food Donor',  'icon': Icons.restaurant_outlined},
    {'value': 'ngo',       'label': 'NGO',          'icon': Icons.business_outlined},
    {'value': 'volunteer', 'label': 'Volunteer',    'icon': Icons.directions_bike_outlined},
  ];

  static const _donorTypes = ['restaurant', 'hotel', 'individual', 'corporate', 'farm', 'other'];

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passCtrl.dispose();
    _orgCtrl.dispose();
    _regNoCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() { _loading = true; _error = null; });
    final err = await ref.read(authProvider.notifier).register(
      name: _nameCtrl.text.trim(),
      email: _emailCtrl.text.trim(),
      password: _passCtrl.text,
      role: _role,
      organizationName: (_role == 'donor' || _role == 'ngo') ? _orgCtrl.text.trim() : null,
      donorType: _role == 'donor' ? _donorType : null,
      registrationNumber: _role == 'ngo' ? _regNoCtrl.text.trim() : null,
    );
    if (mounted) {
      setState(() { _loading = false; _error = err; });
      if (err == null && mounted) {
        await showDialog(
          context: context,
          barrierDismissible: false,
          builder: (ctx) => AlertDialog(
            icon: const Icon(Icons.mark_email_read_outlined,
              size: 48, color: Colors.green),
            title: const Text('Account Created!'),
            content: const Text(
              'Please check your email to verify your account, then sign in.'),
            actions: [
              FilledButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Go to Login'),
              ),
            ],
          ),
        );
        if (mounted) context.go('/login');
      }
    }
  }

  String? _validatePassword(String? v) {
    if (v == null || v.isEmpty) return 'Password is required';
    if (v.length < 8) return 'Must be at least 8 characters';
    if (!v.contains(RegExp(r'[A-Z]'))) return 'Must contain an uppercase letter';
    if (!v.contains(RegExp(r'[a-z]'))) return 'Must contain a lowercase letter';
    if (!v.contains(RegExp(r'[0-9]'))) return 'Must contain a number';
    return null;
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SizedBox(height: 24),
              Text('Create Account',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                  fontWeight: FontWeight.w800)),
              const SizedBox(height: 6),
              Text('Join the food rescue movement',
                textAlign: TextAlign.center,
                style: TextStyle(color: scheme.onSurfaceVariant)),
              const SizedBox(height: 28),
              if (_error != null) ...[
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: scheme.errorContainer,
                    borderRadius: BorderRadius.circular(12)),
                  child: Text(_error!,
                    style: TextStyle(color: scheme.onErrorContainer, fontSize: 13)),
                ),
                const SizedBox(height: 16),
              ],
              // Role selector
              Text('I am a…',
                style: Theme.of(context).textTheme.labelLarge?.copyWith(
                  color: scheme.onSurfaceVariant)),
              const SizedBox(height: 10),
              Row(
                children: _roles.map((r) {
                  final selected = _role == r['value'];
                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(12),
                        onTap: () => setState(() => _role = r['value'] as String),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          decoration: BoxDecoration(
                            color: selected
                                ? scheme.primaryContainer
                                : scheme.surfaceContainerHighest,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: selected ? scheme.primary : Colors.transparent,
                              width: 2),
                          ),
                          child: Column(
                            children: [
                              Icon(r['icon'] as IconData, size: 24,
                                color: selected ? scheme.primary : scheme.onSurfaceVariant),
                              const SizedBox(height: 4),
                              Text(r['label'] as String,
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: selected ? FontWeight.w700 : FontWeight.w400,
                                  color: selected ? scheme.primary : scheme.onSurfaceVariant)),
                            ],
                          ),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 24),
              Form(
                key: _formKey,
                child: Column(
                  children: [
                    TextFormField(
                      controller: _nameCtrl,
                      textInputAction: TextInputAction.next,
                      decoration: const InputDecoration(
                        labelText: 'Full Name *',
                        prefixIcon: Icon(Icons.person_outlined)),
                      validator: (v) => (v == null || v.length < 2)
                          ? 'Enter your full name' : null,
                    ),
                    const SizedBox(height: 14),
                    TextFormField(
                      controller: _emailCtrl,
                      keyboardType: TextInputType.emailAddress,
                      textInputAction: TextInputAction.next,
                      decoration: const InputDecoration(
                        labelText: 'Email *',
                        prefixIcon: Icon(Icons.email_outlined)),
                      validator: (v) => (v == null || !v.contains('@'))
                          ? 'Enter a valid email' : null,
                    ),
                    const SizedBox(height: 14),
                    TextFormField(
                      controller: _passCtrl,
                      obscureText: _obscure,
                      textInputAction: TextInputAction.next,
                      decoration: InputDecoration(
                        labelText: 'Password *',
                        helperText: 'Min 8 chars, upper, lower & number',
                        prefixIcon: const Icon(Icons.lock_outlined),
                        suffixIcon: IconButton(
                          icon: Icon(_obscure
                              ? Icons.visibility_outlined
                              : Icons.visibility_off_outlined),
                          onPressed: () => setState(() => _obscure = !_obscure),
                        )),
                      validator: _validatePassword,
                    ),
                    // Extra fields for donor/NGO
                    if (_role == 'donor' || _role == 'ngo') ...[
                      const SizedBox(height: 14),
                      TextFormField(
                        controller: _orgCtrl,
                        textInputAction: TextInputAction.next,
                        decoration: InputDecoration(
                          labelText: _role == 'ngo'
                              ? 'Organization Name *' : 'Business/Kitchen Name *',
                          prefixIcon: const Icon(Icons.business_outlined)),
                        validator: (v) => (v == null || v.trim().isEmpty)
                            ? 'Organization name is required' : null,
                      ),
                    ],
                    if (_role == 'donor') ...[
                      const SizedBox(height: 14),
                      DropdownButtonFormField<String>(
                        value: _donorType,
                        decoration: const InputDecoration(
                          labelText: 'Donor Type *',
                          prefixIcon: Icon(Icons.category_outlined)),
                        items: _donorTypes.map((t) => DropdownMenuItem(
                          value: t,
                          child: Text(t[0].toUpperCase() + t.substring(1)))).toList(),
                        onChanged: (v) => setState(() => _donorType = v!),
                      ),
                    ],
                    if (_role == 'ngo') ...[
                      const SizedBox(height: 14),
                      TextFormField(
                        controller: _regNoCtrl,
                        textInputAction: TextInputAction.done,
                        decoration: const InputDecoration(
                          labelText: 'NGO Registration Number *',
                          prefixIcon: Icon(Icons.badge_outlined)),
                        validator: (v) => (v == null || v.trim().isEmpty)
                            ? 'Registration number is required' : null,
                      ),
                    ],
                    const SizedBox(height: 28),
                    SizedBox(
                      width: double.infinity, height: 52,
                      child: FilledButton(
                        onPressed: _loading ? null : _submit,
                        child: _loading
                            ? const SizedBox(
                                width: 20, height: 20,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2, color: Colors.white))
                            : const Text('Create Account',
                                style: TextStyle(fontSize: 16,
                                  fontWeight: FontWeight.w700)),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text('Already have an account? ',
                    style: TextStyle(color: scheme.onSurfaceVariant)),
                  GestureDetector(
                    onTap: () => context.go('/login'),
                    child: Text('Sign In',
                      style: TextStyle(
                        color: scheme.primary, fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
