import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { forgotPassword, clearForgot } from '../../store/authSlice';

const BRAND = '#E23744';

export default function ForgotPasswordScreen({ navigation }) {
  const dispatch = useDispatch();
  const { forgotStatus, forgotError, forgotMessage } = useSelector((s) => s.auth);
  const [email, setEmail] = useState('');

  useEffect(() => () => dispatch(clearForgot()), [dispatch]);

  const handleSubmit = () => {
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return;
    }
    dispatch(forgotPassword(trimmed));
  };

  const loading = forgotStatus === 'loading';
  const done = forgotStatus === 'succeeded';

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.container}>
        <TouchableOpacity style={s.back} onPress={() => navigation.goBack()}>
          <Text style={s.backText}>← Back</Text>
        </TouchableOpacity>

        <View style={s.iconWrap}>
          <Text style={s.icon}>🔑</Text>
        </View>

        <Text style={s.title}>Forgot password?</Text>
        <Text style={s.sub}>Enter your email and we'll send you a reset link.</Text>

        {done ? (
          <View style={s.successBox}>
            <Text style={s.successTitle}>Check your inbox ✉️</Text>
            <Text style={s.successText}>
              {forgotMessage || "If an account with that email exists, a reset link has been sent."}
            </Text>
            <TouchableOpacity style={s.btn} onPress={() => navigation.navigate('Login')} activeOpacity={0.85}>
              <Text style={s.btnText}>Back to Login</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {forgotError && (
              <View style={s.errorBox}>
                <Text style={s.errorText}>{forgotError}</Text>
              </View>
            )}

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

            <TouchableOpacity
              style={[s.btn, loading && s.btnDisabled]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Send Reset Link</Text>}
            </TouchableOpacity>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen:       { flex: 1, backgroundColor: '#F8FAFC' },
  container:    { flex: 1, paddingHorizontal: 24, paddingTop: 60, paddingBottom: 40 },
  back:         { marginBottom: 32 },
  backText:     { fontSize: 15, color: '#64748B', fontWeight: '600' },
  iconWrap:     { alignItems: 'center', marginBottom: 20 },
  icon:         { fontSize: 52 },
  title:        { fontSize: 26, fontWeight: '800', color: '#0F172A', textAlign: 'center', marginBottom: 8 },
  sub:          { fontSize: 15, color: '#64748B', textAlign: 'center', marginBottom: 32, lineHeight: 22 },
  input: {
    borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 14, fontSize: 15,
    color: '#0F172A', backgroundColor: '#fff', marginBottom: 16,
  },
  btn: {
    backgroundColor: BRAND, borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', shadowColor: BRAND,
    shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6,
  },
  btnDisabled:  { opacity: 0.6 },
  btnText:      { color: '#fff', fontWeight: '700', fontSize: 16 },
  errorBox:     { backgroundColor: '#FFF1F2', borderLeftWidth: 4, borderLeftColor: BRAND, padding: 12, borderRadius: 10, marginBottom: 16 },
  errorText:    { color: BRAND, fontSize: 13 },
  successBox:   { backgroundColor: '#F0FDF4', borderRadius: 16, padding: 20, alignItems: 'center' },
  successTitle: { fontSize: 18, fontWeight: '700', color: '#166534', marginBottom: 10 },
  successText:  { fontSize: 14, color: '#166534', textAlign: 'center', lineHeight: 21, marginBottom: 20 },
});
