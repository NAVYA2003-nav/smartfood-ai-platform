import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/authSlice';
import client from '../../api/client';

const BRAND = '#FF6B35';

export default function NgoDashboard({ navigation }) {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const [dashboard, setDashboard] = useState(null);
  const [food, setFood] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [d, f] = await Promise.all([
        client.get('/ngo/dashboard'),
        client.get('/ngo/available-food?limit=5'),
      ]);
      setDashboard(d.data.data);
      setFood(f.data.data.donations || []);
    } catch {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  if (loading) {
    return <View style={s.center}><ActivityIndicator size="large" color={BRAND} /></View>;
  }

  return (
    <ScrollView
      style={s.screen}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor={BRAND} />}
    >
      <View style={[s.header, { backgroundColor: BRAND }]}>
        <View>
          <Text style={s.greeting}>{user?.ngoProfile?.organizationName || user?.name} 🏢</Text>
          <Text style={s.sub}>NGO Dashboard</Text>
        </View>
        <TouchableOpacity style={s.logoutBtn} onPress={() => dispatch(logout())}>
          <Text style={s.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {dashboard && (
        <View style={s.statsRow}>
          {[
            { label: 'Received', value: dashboard.stats?.totalReceived ?? 0, icon: '📦' },
            { label: 'Active', value: dashboard.stats?.active ?? 0, icon: '🔄' },
            { label: 'Meals', value: dashboard.stats?.mealsDistributed ?? 0, icon: '🍽️' },
          ].map((st) => (
            <View key={st.label} style={s.statCard}>
              <Text style={s.statIcon}>{st.icon}</Text>
              <Text style={[s.statValue, { color: BRAND }]}>{st.value}</Text>
              <Text style={s.statLabel}>{st.label}</Text>
            </View>
          ))}
        </View>
      )}

      <TouchableOpacity style={[s.actionBtn, { backgroundColor: BRAND }]} onPress={() => navigation.navigate('AvailableFood')}>
        <Text style={s.actionBtnText}>Browse Available Food →</Text>
      </TouchableOpacity>

      <Text style={s.sectionTitle}>Nearby Food Available</Text>
      {food.length === 0 ? (
        <View style={s.empty}><Text style={s.emptyText}>No food available near you right now.</Text></View>
      ) : food.map((d) => (
        <View key={d._id} style={s.card}>
          <Text style={s.cardTitle}>{d.foodName}</Text>
          <Text style={s.cardSub}>{d.quantity} {d.unit || 'servings'} · {d.category}</Text>
          {d.distanceKm && <Text style={s.cardDist}>{d.distanceKm.toFixed(1)} km away</Text>}
          <TouchableOpacity
            style={[s.acceptBtn, { backgroundColor: BRAND + '15', borderColor: BRAND + '30' }]}
            onPress={() => navigation.navigate('AvailableFood')}
          >
            <Text style={[s.acceptBtnText, { color: BRAND }]}>Browse All →</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen:      { flex: 1, backgroundColor: '#F8FAFC' },
  center:      { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 20, paddingTop: 60 },
  greeting:    { fontSize: 18, fontWeight: '800', color: '#fff' },
  sub:         { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  logoutBtn:   { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  logoutText:  { color: '#fff', fontWeight: '600', fontSize: 13 },
  statsRow:    { flexDirection: 'row', gap: 10, padding: 16, paddingTop: 20 },
  statCard:    { flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 14, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  statIcon:    { fontSize: 22, marginBottom: 4 },
  statValue:   { fontSize: 20, fontWeight: '800' },
  statLabel:   { fontSize: 11, color: '#64748B', marginTop: 2 },
  actionBtn:   { margin: 16, borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  actionBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  sectionTitle:{ fontSize: 16, fontWeight: '700', color: '#0F172A', paddingHorizontal: 16, marginBottom: 8 },
  empty:       { margin: 16, padding: 24, backgroundColor: '#fff', borderRadius: 16, alignItems: 'center' },
  emptyText:   { color: '#64748B', fontSize: 14, textAlign: 'center' },
  card:        { margin: 8, marginHorizontal: 16, backgroundColor: '#fff', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  cardTitle:   { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  cardSub:     { fontSize: 13, color: '#64748B' },
  cardDist:    { fontSize: 12, color: BRAND, marginTop: 4, fontWeight: '600' },
  acceptBtn:   { marginTop: 10, paddingVertical: 10, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  acceptBtnText: { fontWeight: '700', fontSize: 13 },
});
