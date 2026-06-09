import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/authSlice';
import client from '../../api/client';

const BRAND = '#E23744';

export default function DonorDashboard({ navigation }) {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const [stats, setStats] = useState(null);
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [s, d] = await Promise.all([
        client.get('/donations/stats'),
        client.get('/donations?limit=5'),
      ]);
      setStats(s.data.data);
      setDonations(d.data.data.donations || []);
    } catch {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const STATUS_COLOR = {
    pending: '#F59E0B', ngo_assigned: '#3B82F6',
    volunteer_assigned: '#8B5CF6', picked_up: '#06B6D4',
    in_transit: '#FF6B35', delivered: '#06D6A0', cancelled: '#EF4444',
  };

  if (loading) {
    return <View style={s.center}><ActivityIndicator size="large" color={BRAND} /></View>;
  }

  return (
    <ScrollView
      style={s.screen}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor={BRAND} />}
    >
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>Hello, {user?.name?.split(' ')[0]} 👋</Text>
          <Text style={s.sub}>Ready to make an impact?</Text>
        </View>
        <TouchableOpacity style={s.logoutBtn} onPress={() => dispatch(logout())}>
          <Text style={s.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Stats */}
      {stats && (
        <View style={s.statsRow}>
          {[
            { label: 'Total', value: stats.total ?? 0, icon: '🍱' },
            { label: 'Delivered', value: stats.delivered ?? 0, icon: '✅' },
            { label: 'Pending', value: stats.pending ?? 0, icon: '⏳' },
          ].map((st) => (
            <View key={st.label} style={s.statCard}>
              <Text style={s.statIcon}>{st.icon}</Text>
              <Text style={s.statValue}>{st.value}</Text>
              <Text style={s.statLabel}>{st.label}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Donate button */}
      <TouchableOpacity style={s.donateBtn} onPress={() => navigation.navigate('DonateFood')}>
        <Text style={s.donateBtnText}>+ Donate Food</Text>
      </TouchableOpacity>

      {/* Recent donations */}
      <Text style={s.sectionTitle}>Recent Donations</Text>
      {donations.length === 0 ? (
        <View style={s.empty}><Text style={s.emptyText}>No donations yet. Start by donating food!</Text></View>
      ) : donations.map((d) => (
        <View key={d._id} style={s.card}>
          <View style={s.cardTop}>
            <Text style={s.cardTitle} numberOfLines={1}>{d.foodName}</Text>
            <View style={[s.statusBadge, { backgroundColor: STATUS_COLOR[d.status] + '20' }]}>
              <Text style={[s.statusText, { color: STATUS_COLOR[d.status] }]}>
                {d.status.replace(/_/g, ' ')}
              </Text>
            </View>
          </View>
          <Text style={s.cardSub}>{d.quantity} {d.unit || 'servings'} · {d.category}</Text>
          <Text style={s.cardDate}>{new Date(d.createdAt).toLocaleDateString('en-IN')}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen:      { flex: 1, backgroundColor: '#F8FAFC' },
  center:      { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 20, paddingTop: 60, backgroundColor: BRAND },
  greeting:    { fontSize: 22, fontWeight: '800', color: '#fff' },
  sub:         { fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  logoutBtn:   { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  logoutText:  { color: '#fff', fontWeight: '600', fontSize: 13 },
  statsRow:    { flexDirection: 'row', gap: 10, padding: 16, paddingTop: 20 },
  statCard:    { flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 14, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  statIcon:    { fontSize: 24, marginBottom: 4 },
  statValue:   { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  statLabel:   { fontSize: 11, color: '#64748B', marginTop: 2 },
  donateBtn:   { margin: 16, backgroundColor: BRAND, borderRadius: 16, paddingVertical: 16, alignItems: 'center', shadowColor: BRAND, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 },
  donateBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  sectionTitle:{ fontSize: 16, fontWeight: '700', color: '#0F172A', paddingHorizontal: 16, marginTop: 4, marginBottom: 8 },
  empty:       { margin: 16, padding: 24, backgroundColor: '#fff', borderRadius: 16, alignItems: 'center' },
  emptyText:   { color: '#64748B', fontSize: 14, textAlign: 'center' },
  card:        { margin: 8, marginHorizontal: 16, backgroundColor: '#fff', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  cardTop:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  cardTitle:   { flex: 1, fontSize: 15, fontWeight: '700', color: '#0F172A', marginRight: 8 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText:  { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  cardSub:     { fontSize: 13, color: '#64748B' },
  cardDate:    { fontSize: 11, color: '#94A3B8', marginTop: 4 },
});
