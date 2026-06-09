import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { login } from '../../store/authSlice';

const BRAND = '#E23744';

export default function LoginScreen({ navigation }) {
  const dispatch = useDispatch();
  const { status, error } = useSelector((s) => s.auth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Required', 'Enter your email and password');
      return;
    }
    const result = await dispatch(login({ email: email.trim().toLowerCase(), password }));
    if (login.rejected.match(result)) {
      Alert.alert('Login failed', result.payload || 'Please try again');
    }
  };

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.container}>
        {/* Logo */}
        <View style={s.logoWrap}>
          <Text style={s.logoEmoji}>🍱</Text>
          <Text style={s.logoText}>SmartFood AI</Text>
          <Text style={s.tagline}>Reducing waste · Feeding lives</Text>
        </View>

        <Text style={s.title}>Welcome back</Text>
        <Text style={s.sub}>Sign in to continue your impact</Text>

        {error ? <Text style={s.errorBanner}>{error}</Text> : null}

        <TextInput
          style={s.input}
          placeholder="Email address"
          placeholderTextColor="#94A3B8"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <TextInput
          style={s.input}
          placeholder="Password"
          placeholderTextColor="#94A3B8"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity
          style={[s.btn, status === 'loading' && s.btnDisabled]}
          onPress={handleLogin}
          disabled={status === 'loading'}
          activeOpacity={0.85}
        >
          {status === 'loading' ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.btnText}>Sign in</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
          <Text style={s.link}>Forgot password?</Text>
        </TouchableOpacity>

        <View style={s.row}>
          <Text style={s.rowText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={[s.rowText, s.linkBold]}>Register</Text>
          </TouchableOpacity>
        </View>

        {/* Demo accounts */}
        <View style={s.demoBox}>
          <Text style={s.demoTitle}>Demo accounts</Text>
          {[
            ['donor@demo.com', 'Donor'],
            ['ngo@demo.com', 'NGO'],
            ['volunteer@demo.com', 'Volunteer'],
          ].map(([em, label]) => (
            <TouchableOpacity key={em} onPress={() => { setEmail(em); setPassword('Demo@1234'); }}>
              <Text style={s.demoItem}>{label}: {em}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen:      { flex: 1, backgroundColor: '#F8FAFC' },
  container:   { flex: 1, justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 40 },
  logoWrap:    { alignItems: 'center', marginBottom: 32 },
  logoEmoji:   { fontSize: 52 },
  logoText:    { fontSize: 26, fontWeight: '800', color: BRAND, marginTop: 6 },
  tagline:     { fontSize: 13, color: '#64748B', marginTop: 4 },
  title:       { fontSize: 24, fontWeight: '800', color: '#0F172A', marginBottom: 4 },
  sub:         { fontSize: 14, color: '#64748B', marginBottom: 24 },
  errorBanner: { backgroundColor: '#FFF1F2', borderLeftWidth: 4, borderLeftColor: BRAND, color: BRAND, padding: 12, borderRadius: 10, marginBottom: 16, fontSize: 13 },
  input: {
    borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14, fontSize: 15,
    color: '#0F172A', backgroundColor: '#fff', marginBottom: 14,
  },
  btn: {
    backgroundColor: BRAND, borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', marginTop: 8, shadowColor: BRAND,
    shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6,
  },
  btnDisabled: { opacity: 0.6 },
  btnText:     { color: '#fff', fontWeight: '700', fontSize: 16 },
  link:        { textAlign: 'center', color: BRAND, fontWeight: '600', fontSize: 14, marginTop: 16 },
  row:         { flexDirection: 'row', justifyContent: 'center', marginTop: 10 },
  rowText:     { fontSize: 14, color: '#64748B' },
  linkBold:    { color: BRAND, fontWeight: '700' },
  demoBox:     { marginTop: 28, backgroundColor: '#FFF7ED', borderRadius: 12, padding: 14 },
  demoTitle:   { fontSize: 12, fontWeight: '700', color: '#FF6B35', marginBottom: 6, textTransform: 'uppercase' },
  demoItem:    { fontSize: 12, color: '#0F172A', paddingVertical: 3 },
});
