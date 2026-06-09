import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator, Switch,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import * as Location from 'expo-location';
import { logout } from '../../store/authSlice';
import client from '../../api/client';

const BRAND = '#06D6A0';

export default function VolunteerDashboard({ navigation }) {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const [data, setData] = useState(null);
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [available, setAvailable] = useState(user?.volunteerProfile?.isAvailable ?? false);
  const [toggling, setToggling] = useState(false);

  const fetchData = async () => {
    try {
      const [d, del] = await Promise.all([
        client.get('/volunteer/dashboard'),
        client.get('/volunteer/deliveries?limit=3'),
      ]);
      setData(d.data.data);
      setDeliveries(del.data.data.deliveries || []);
    } catch {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const toggleAvailability = async () => {
    setToggling(true);
    try {
      const { data: res } = await client.patch('/volunteer/profile', { isAvailable: !available });
      setAvailable(res.data.volunteerProfile?.isAvailable ?? !available);
    } catch {} finally {
      setToggling(false);
    }
  };

  const shareLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    await client.patch('/volunteer/profile', {
      locationLat: loc.coords.latitude,
      locationLng: loc.coords.longitude,
    });
  };

  if (loading) {
    return <View style={s.center}><ActivityIndicator size="large" color={BRAND} /></View>;
  }

  return (
    <ScrollView
      style={s.screen}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor={BRAND} />}
    >
      <View style={[s.header, { backgroundColor: '#0F172A' }]}>
        <View>
          <Text style={s.greeting}>Hey, {user?.name?.split(' ')[0]} 🚴</Text>
          <Text style={s.sub}>Volunteer Dashboard</Text>
        </View>
        <TouchableOpacity style={s.logoutBtn} onPress={() => dispatch(logout())}>
          <Text style={s.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Availability toggle */}
      <View style={s.toggleCard}>
        <View>
          <Text style={s.toggleTitle}>Available for deliveries</Text>
          <Text style={s.toggleSub}>{available ? 'You\'re online and accepting deliveries' : 'You\'re currently offline'}</Text>
        </View>
        <Switch
          value={available}
          onValueChange={toggleAvailability}
          disabled={toggling}
          trackColor={{ false: '#E2E8F0', true: BRAND + '40' }}
          thumbColor={available ? BRAND : '#94A3B8'}
        />
      </View>

      <TouchableOpacity style={[s.locationBtn]} onPress={shareLocation}>
        <Text style={s.locationBtnText}>📍 Share My Location</Text>
      </TouchableOpacity>

      {data && (
        <View style={s.statsRow}>
          {[
            { label: 'Completed', value: data.stats?.completed ?? 0, icon: '✅', color: BRAND },
            { label: 'Active', value: data.stats?.active ?? 0, icon: '🔄', color: '#FF6B35' },
            { label: 'Rating', value: (data.stats?.rating ?? 0).toFixed(1), icon: '⭐', color: '#FFD166' },
          ].map((st) => (
            <View key={st.label} style={s.statCard}>
              <Text style={s.statIcon}>{st.icon}</Text>
              <Text style={[s.statValue, { color: st.color }]}>{st.value}</Text>
              <Text style={s.statLabel}>{st.label}</Text>
            </View>
          ))}
        </View>
      )}

      <Text style={s.sectionTitle}>Active Deliveries</Text>
      {deliveries.length === 0 ? (
        <View style={s.empty}><Text style={s.emptyText}>No active deliveries. Toggle availability to get assigned.</Text></View>
      ) : deliveries.map((d) => (
        <TouchableOpacity
          key={d._id}
          style={s.card}
          onPress={() => navigation.navigate('DeliveryDetail', { deliveryId: d._id })}
          activeOpacity={0.8}
        >
          <View style={s.cardTop}>
            <Text style={s.cardTitle} numberOfLines={1}>Delivery #{d._id.slice(-6).toUpperCase()}</Text>
            <View style={[s.badge, { backgroundColor: BRAND + '20' }]}>
              <Text style={[s.badgeText, { color: BRAND }]}>{d.status.replace(/_/g, ' ')}</Text>
            </View>
          </View>
          <Text style={s.cardSub}>Assigned {new Date(d.createdAt).toLocaleDateString('en-IN')} → Tap to view</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen:       { flex: 1, backgroundColor: '#F8FAFC' },
  center:       { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 20, paddingTop: 60 },
  greeting:     { fontSize: 20, fontWeight: '800', color: '#fff' },
  sub:          { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  logoutBtn:    { backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  logoutText:   { color: '#fff', fontWeight: '600', fontSize: 13 },
  toggleCard:   { margin: 16, backgroundColor: '#fff', borderRadius: 16, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  toggleTitle:  { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  toggleSub:    { fontSize: 12, color: '#64748B', marginTop: 2, maxWidth: 220 },
  locationBtn:  { marginHorizontal: 16, marginBottom: 4, backgroundColor: '#F0FDFA', borderWidth: 1, borderColor: BRAND + '30', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  locationBtnText: { color: BRAND, fontWeight: '700', fontSize: 14 },
  statsRow:     { flexDirection: 'row', gap: 10, padding: 16, paddingTop: 12 },
  statCard:     { flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 14, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  statIcon:     { fontSize: 22, marginBottom: 4 },
  statValue:    { fontSize: 20, fontWeight: '800' },
  statLabel:    { fontSize: 11, color: '#64748B', marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', paddingHorizontal: 16, marginBottom: 8 },
  empty:        { margin: 16, padding: 24, backgroundColor: '#fff', borderRadius: 16, alignItems: 'center' },
  emptyText:    { color: '#64748B', fontSize: 14, textAlign: 'center' },
  card:         { margin: 8, marginHorizontal: 16, backgroundColor: '#fff', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  cardTop:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  cardTitle:    { flex: 1, fontSize: 14, fontWeight: '700', color: '#0F172A', marginRight: 8 },
  cardSub:      { fontSize: 12, color: '#64748B' },
  badge:        { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText:    { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
});
