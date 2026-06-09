import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator,
  ScrollView, Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { register, clearRegister } from '../../store/authSlice';

const BRAND = '#E23744';
const ORANGE = '#FF6B35';

const ROLES = [
  { value: 'donor',     label: 'Food Donor',  emoji: '🏪', desc: 'Restaurant, hotel, or caterer' },
  { value: 'ngo',       label: 'NGO Partner', emoji: '🏢', desc: 'Registered NGO or food bank' },
  { value: 'volunteer', label: 'Volunteer',   emoji: '🛵', desc: 'Help with pickups & delivery' },
];

export default function RegisterScreen({ navigation }) {
  const dispatch = useDispatch();
  const { registerStatus, registerError, registerMessage } = useSelector((s) => s.auth);

  const [step, setStep] = useState(1); // 1: basic info, 2: role, 3: role-specific
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    role: '', organizationName: '', registrationNumber: '',
  });

  useEffect(() => () => dispatch(clearRegister()), [dispatch]);

  useEffect(() => {
    if (registerStatus === 'succeeded') {
      Alert.alert(
        'Registration successful!',
        registerMessage || 'Please check your email to verify your account.',
        [{ text: 'Go to Login', onPress: () => navigation.replace('Login') }]
      );
    }
  }, [registerStatus, registerMessage, navigation]);

  const set = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const validateStep1 = () => {
    if (!form.name.trim()) { Alert.alert('Required', 'Please enter your full name'); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { Alert.alert('Invalid email', 'Enter a valid email address'); return false; }
    if (form.password.length < 6) { Alert.alert('Weak password', 'Password must be at least 6 characters'); return false; }
    if (form.password !== form.confirmPassword) { Alert.alert('Mismatch', 'Passwords do not match'); return false; }
    return true;
  };

  const validateStep2 = () => {
    if (!form.role) { Alert.alert('Required', 'Please select your role'); return false; }
    return true;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) setStep(2);
    else if (step === 2 && validateStep2()) {
      if (form.role === 'volunteer') handleSubmit();
      else setStep(3);
    }
  };

  const handleSubmit = () => {
    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
      role: form.role,
    };
    if (form.role === 'donor') payload.organizationName = form.organizationName;
    if (form.role === 'ngo') {
      payload.organizationName = form.organizationName;
      payload.registrationNumber = form.registrationNumber;
    }
    dispatch(register(payload));
  };

  const loading = registerStatus === 'loading';

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={s.header}>
          <Text style={s.logo}>🍱 SmartFood AI</Text>
          <Text style={s.title}>Create your account</Text>
          <View style={s.steps}>
            {[1, 2, 3].map((i) => (
              <View key={i} style={[s.dot, step >= i && s.dotActive]} />
            ))}
          </View>
        </View>

        {registerError && (
          <View style={s.errorBox}>
            <Text style={s.errorText}>{registerError}</Text>
          </View>
        )}

        {/* Step 1: Basic Info */}
        {step === 1 && (
          <View style={s.card}>
            <Text style={s.cardTitle}>Basic Information</Text>
            <TextInput style={s.input} placeholder="Full name" placeholderTextColor="#94A3B8"
              value={form.name} onChangeText={(v) => set('name', v)} autoCapitalize="words" />
            <TextInput style={s.input} placeholder="Email address" placeholderTextColor="#94A3B8"
              value={form.email} onChangeText={(v) => set('email', v)}
              keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
            <TextInput style={s.input} placeholder="Password (min. 6 characters)" placeholderTextColor="#94A3B8"
              value={form.password} onChangeText={(v) => set('password', v)} secureTextEntry />
            <TextInput style={s.input} placeholder="Confirm password" placeholderTextColor="#94A3B8"
              value={form.confirmPassword} onChangeText={(v) => set('confirmPassword', v)} secureTextEntry />
          </View>
        )}

        {/* Step 2: Role Selection */}
        {step === 2 && (
          <View style={s.card}>
            <Text style={s.cardTitle}>I am a…</Text>
            {ROLES.map((r) => (
              <TouchableOpacity key={r.value} style={[s.roleCard, form.role === r.value && s.roleCardActive]}
                onPress={() => set('role', r.value)} activeOpacity={0.8}>
                <Text style={s.roleEmoji}>{r.emoji}</Text>
                <View style={s.roleMeta}>
                  <Text style={[s.roleLabel, form.role === r.value && s.roleLabelActive]}>{r.label}</Text>
                  <Text style={s.roleDesc}>{r.desc}</Text>
                </View>
                {form.role === r.value && <Text style={s.check}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Step 3: Role-specific */}
        {step === 3 && (
          <View style={s.card}>
            <Text style={s.cardTitle}>{form.role === 'donor' ? 'Donor Details' : 'NGO Details'}</Text>
            <TextInput style={s.input}
              placeholder={form.role === 'donor' ? 'Restaurant / Organization name (optional)' : 'NGO / Organization name'}
              placeholderTextColor="#94A3B8"
              value={form.organizationName} onChangeText={(v) => set('organizationName', v)} />
            {form.role === 'ngo' && (
              <TextInput style={s.input} placeholder="Registration number (optional)"
                placeholderTextColor="#94A3B8"
                value={form.registrationNumber} onChangeText={(v) => set('registrationNumber', v)} />
            )}
            {form.role === 'ngo' && (
              <View style={s.infoBox}>
                <Text style={s.infoText}>📋 NGO accounts require admin approval after registration. You'll be notified by email.</Text>
              </View>
            )}
          </View>
        )}

        {/* Navigation buttons */}
        <View style={s.btnRow}>
          {step > 1 && (
            <TouchableOpacity style={s.btnBack} onPress={() => setStep((p) => p - 1)}>
              <Text style={s.btnBackText}>← Back</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[s.btn, loading && s.btnDisabled, step === 1 && s.btnFull]}
            onPress={step === 3 || (step === 2 && form.role === 'volunteer') ? handleSubmit : handleNext}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={s.btnText}>
                {step < 3 && !(step === 2 && form.role === 'volunteer') ? 'Continue →' : 'Create Account'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={s.loginRow}>
          <Text style={s.loginText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={s.loginLink}>Sign in</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen:       { flex: 1, backgroundColor: '#F8FAFC' },
  scroll:       { paddingHorizontal: 20, paddingTop: 60, paddingBottom: 40 },
  header:       { alignItems: 'center', marginBottom: 28 },
  logo:         { fontSize: 20, fontWeight: '800', color: BRAND, marginBottom: 12 },
  title:        { fontSize: 24, fontWeight: '800', color: '#0F172A', marginBottom: 14 },
  steps:        { flexDirection: 'row', gap: 6 },
  dot:          { width: 24, height: 4, borderRadius: 2, backgroundColor: '#E2E8F0' },
  dotActive:    { backgroundColor: BRAND },
  card:         { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  cardTitle:    { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 16 },
  input: {
    borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14, fontSize: 15,
    color: '#0F172A', backgroundColor: '#FAFAFA', marginBottom: 12,
  },
  roleCard:     { flexDirection: 'row', alignItems: 'center', borderWidth: 2, borderColor: '#E2E8F0', borderRadius: 14, padding: 14, marginBottom: 10, backgroundColor: '#FAFAFA' },
  roleCardActive: { borderColor: BRAND, backgroundColor: `${BRAND}08` },
  roleEmoji:    { fontSize: 28, marginRight: 12 },
  roleMeta:     { flex: 1 },
  roleLabel:    { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  roleLabelActive: { color: BRAND },
  roleDesc:     { fontSize: 12, color: '#64748B', marginTop: 2 },
  check:        { fontSize: 18, color: BRAND, fontWeight: '700' },
  infoBox:      { backgroundColor: '#FFF7ED', borderRadius: 10, padding: 12, marginTop: 8 },
  infoText:     { fontSize: 13, color: '#92400E', lineHeight: 19 },
  btnRow:       { flexDirection: 'row', gap: 10, marginBottom: 16 },
  btn: {
    flex: 1, backgroundColor: BRAND, borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', shadowColor: BRAND,
    shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6,
  },
  btnFull:      { flex: undefined, width: '100%' },
  btnDisabled:  { opacity: 0.6 },
  btnText:      { color: '#fff', fontWeight: '700', fontSize: 16 },
  btnBack:      { flex: 1, borderWidth: 2, borderColor: '#E2E8F0', borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  btnBackText:  { color: '#64748B', fontWeight: '600', fontSize: 15 },
  loginRow:     { flexDirection: 'row', justifyContent: 'center' },
  loginText:    { fontSize: 14, color: '#64748B' },
  loginLink:    { fontSize: 14, color: BRAND, fontWeight: '700' },
  errorBox:     { backgroundColor: '#FFF1F2', borderLeftWidth: 4, borderLeftColor: BRAND, padding: 12, borderRadius: 10, marginBottom: 16 },
  errorText:    { color: BRAND, fontSize: 13, lineHeight: 18 },
});
