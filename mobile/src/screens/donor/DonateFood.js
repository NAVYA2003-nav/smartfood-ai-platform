import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import * as Location from 'expo-location';
import client from '../../api/client';

const BRAND = '#E23744';
const ORANGE = '#FF6B35';

const CATEGORIES = [
  'Cooked Food', 'Raw Vegetables', 'Packaged Food', 'Bakery Items',
  'Fruits', 'Dairy Products', 'Beverages', 'Other',
];

const UNITS = ['kg', 'plates', 'boxes', 'litres', 'packs', 'items'];

export default function DonateFood({ navigation }) {
  const [form, setForm] = useState({
    foodName: '',
    category: CATEGORIES[0],
    quantity: '',
    unit: UNITS[0],
    description: '',
    expiresAt: '',
    address: '',
  });
  const [locationLoading, setLocationLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [coords, setCoords] = useState(null);

  const set = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const detectLocation = async () => {
    setLocationLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { Alert.alert('Permission denied', 'Enable location to auto-fill your address'); return; }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setCoords({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      const [geo] = await Location.reverseGeocodeAsync(loc.coords);
      if (geo) {
        const addr = [geo.name, geo.street, geo.city, geo.region].filter(Boolean).join(', ');
        set('address', addr);
      }
    } catch {
      Alert.alert('Location error', 'Could not detect your location. Please enter it manually.');
    } finally {
      setLocationLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.foodName.trim()) { Alert.alert('Required', 'Enter the food name'); return; }
    if (!form.quantity || isNaN(Number(form.quantity)) || Number(form.quantity) <= 0) {
      Alert.alert('Invalid quantity', 'Enter a valid quantity greater than 0'); return;
    }
    setSubmitting(true);
    try {
      const payload = {
        foodName: form.foodName.trim(),
        category: form.category,
        quantity: Number(form.quantity),
        unit: form.unit,
        description: form.description.trim(),
        expiresAt: form.expiresAt || undefined,
        location: coords ? {
          type: 'Point',
          coordinates: [coords.longitude, coords.latitude],
          address: form.address,
        } : undefined,
      };
      await client.post('/donations', payload);
      Alert.alert('Donation posted! 🎉', 'Your food donation has been listed. NGOs near you will be notified.', [
        { text: 'View Dashboard', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to post donation. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.back}>
            <Text style={s.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={s.title}>Donate Food</Text>
          <Text style={s.sub}>List your surplus food and help someone in need</Text>
        </View>

        {/* Food Details Card */}
        <View style={s.card}>
          <Text style={s.cardTitle}>Food Details</Text>
          <Text style={s.label}>Food Name *</Text>
          <TextInput style={s.input} placeholder="e.g. Dal Rice, Idli Sambhar, Bread"
            placeholderTextColor="#94A3B8" value={form.foodName} onChangeText={(v) => set('foodName', v)} />

          <Text style={s.label}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chipScroll}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity key={c} style={[s.chip, form.category === c && s.chipActive]}
                onPress={() => set('category', c)}>
                <Text style={[s.chipText, form.category === c && s.chipTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>Quantity *</Text>
              <TextInput style={s.input} placeholder="0" placeholderTextColor="#94A3B8"
                value={form.quantity} onChangeText={(v) => set('quantity', v)} keyboardType="numeric" />
            </View>
            <View style={{ width: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={s.label}>Unit</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {UNITS.map((u) => (
                  <TouchableOpacity key={u} style={[s.unitChip, form.unit === u && s.chipActive]}
                    onPress={() => set('unit', u)}>
                    <Text style={[s.chipText, form.unit === u && s.chipTextActive]}>{u}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>

          <Text style={s.label}>Description (optional)</Text>
          <TextInput style={[s.input, s.textarea]} placeholder="Describe the food, serving size, special notes…"
            placeholderTextColor="#94A3B8" value={form.description}
            onChangeText={(v) => set('description', v)} multiline numberOfLines={3} />

          <Text style={s.label}>Expiry date/time (optional)</Text>
          <TextInput style={s.input} placeholder="e.g. 2025-06-10T20:00"
            placeholderTextColor="#94A3B8" value={form.expiresAt} onChangeText={(v) => set('expiresAt', v)} />
        </View>

        {/* Location Card */}
        <View style={s.card}>
          <Text style={s.cardTitle}>Pickup Location</Text>
          <TouchableOpacity style={s.locBtn} onPress={detectLocation} disabled={locationLoading}>
            {locationLoading ? <ActivityIndicator color={BRAND} size="small" /> : <Text style={s.locBtnText}>📍 Detect my location</Text>}
          </TouchableOpacity>
          <TextInput style={[s.input, { marginTop: 12 }]} placeholder="Or enter address manually"
            placeholderTextColor="#94A3B8" value={form.address} onChangeText={(v) => set('address', v)} multiline />
          {coords && <Text style={s.coordsText}>GPS: {coords.latitude.toFixed(4)}, {coords.longitude.toFixed(4)}</Text>}
        </View>

        {/* Submit */}
        <TouchableOpacity style={[s.submitBtn, submitting && s.btnDisabled]}
          onPress={handleSubmit} disabled={submitting} activeOpacity={0.85}>
          {submitting ? <ActivityIndicator color="#fff" /> : <Text style={s.submitText}>🍱 Post Donation</Text>}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen:      { flex: 1, backgroundColor: '#F8FAFC' },
  scroll:      { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 40 },
  header:      { marginBottom: 20 },
  back:        { marginBottom: 16 },
  backText:    { fontSize: 15, color: '#64748B', fontWeight: '600' },
  title:       { fontSize: 26, fontWeight: '800', color: '#0F172A', marginBottom: 4 },
  sub:         { fontSize: 14, color: '#64748B' },
  card:        { backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  cardTitle:   { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 14 },
  label:       { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 6, marginTop: 10 },
  input: {
    borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 14,
    color: '#0F172A', backgroundColor: '#FAFAFA',
  },
  textarea:    { height: 80, textAlignVertical: 'top' },
  chipScroll:  { marginBottom: 4 },
  chip:        { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 100, borderWidth: 1.5, borderColor: '#E2E8F0', marginRight: 8, backgroundColor: '#FAFAFA' },
  chipActive:  { borderColor: BRAND, backgroundColor: `${BRAND}12` },
  chipText:    { fontSize: 13, color: '#64748B', fontWeight: '600' },
  chipTextActive: { color: BRAND },
  unitChip:    { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 100, borderWidth: 1.5, borderColor: '#E2E8F0', marginRight: 6, backgroundColor: '#FAFAFA' },
  row:         { flexDirection: 'row', alignItems: 'flex-start', marginTop: 4 },
  locBtn:      { backgroundColor: `${BRAND}10`, borderRadius: 12, paddingVertical: 12, alignItems: 'center', borderWidth: 1.5, borderColor: `${BRAND}30` },
  locBtnText:  { color: BRAND, fontWeight: '700', fontSize: 14 },
  coordsText:  { fontSize: 11, color: '#06D6A0', marginTop: 8, textAlign: 'center' },
  submitBtn:   { backgroundColor: BRAND, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 8, shadowColor: BRAND, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 },
  btnDisabled: { opacity: 0.6 },
  submitText:  { color: '#fff', fontWeight: '700', fontSize: 17 },
});
