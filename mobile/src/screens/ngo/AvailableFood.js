import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import client from '../../api/client';

const BRAND = '#E23744';
const ORANGE = '#FF6B35';

const STATUS_COLOR = { available: '#06D6A0', pending: '#FFD166', matched: '#3B82F6' };

function DonationCard({ item, onAccept }) {
  const expiresAt = item.expiresAt ? new Date(item.expiresAt) : null;
  const isExpiringSoon = expiresAt && (expiresAt - Date.now()) < 2 * 60 * 60 * 1000;

  return (
    <View style={s.card}>
      <View style={s.cardHeader}>
        <View style={s.categoryBadge}>
          <Text style={s.categoryText}>{item.category || 'Food'}</Text>
        </View>
        {isExpiringSoon && (
          <View style={s.urgentBadge}>
            <Text style={s.urgentText}>⚡ Expiring soon</Text>
          </View>
        )}
      </View>

      <Text style={s.foodName}>{item.foodName}</Text>
      <Text style={s.quantity}>📦 {item.quantity} {item.unit}</Text>

      {item.description ? <Text style={s.desc}>{item.description}</Text> : null}

      {item.donor?.name && (
        <View style={s.donorRow}>
          <Text style={s.donorLabel}>From: </Text>
          <Text style={s.donorName}>{item.donor.name}</Text>
        </View>
      )}

      {item.location?.address && (
        <Text style={s.address}>📍 {item.location.address}</Text>
      )}

      {expiresAt && (
        <Text style={[s.expiry, isExpiringSoon && s.expiryUrgent]}>
          Expires: {expiresAt.toLocaleString()}
        </Text>
      )}

      <TouchableOpacity style={s.acceptBtn} onPress={() => onAccept(item)} activeOpacity={0.85}>
        <Text style={s.acceptText}>✅ Accept Donation</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function AvailableFood({ navigation }) {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [accepting, setAccepting] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const fetchDonations = useCallback(async (p = 1, refresh = false) => {
    try {
      const { data } = await client.get(`/ngo/available-food?page=${p}&limit=10`);
      const items = data.donations || data.data || [];
      setDonations((prev) => (p === 1 || refresh ? items : [...prev, ...items]));
      setHasMore(items.length === 10);
      setPage(p);
    } catch {
      Alert.alert('Error', 'Could not load available donations');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchDonations(1); }, [fetchDonations]);

  const handleRefresh = () => { setRefreshing(true); fetchDonations(1, true); };

  const handleLoadMore = () => { if (hasMore && !loading) fetchDonations(page + 1); };

  const handleAccept = async (item) => {
    Alert.alert(
      'Accept Donation',
      `Accept ${item.quantity} ${item.unit} of ${item.foodName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            setAccepting(item._id);
            try {
              await client.post(`/ngo/donations/${item._id}/accept`);
              Alert.alert('Accepted! 🎉', 'Donation accepted. A volunteer will be assigned for pickup.');
              fetchDonations(1, true);
            } catch (err) {
              Alert.alert('Error', err?.response?.data?.message || 'Could not accept donation');
            } finally {
              setAccepting(null);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={BRAND} />
        <Text style={s.loadingText}>Finding donations near you…</Text>
      </View>
    );
  }

  return (
    <View style={s.screen}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={s.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={s.title}>Available Food</Text>
        <Text style={s.sub}>{donations.length} donation{donations.length !== 1 ? 's' : ''} near you</Text>
      </View>

      {donations.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyEmoji}>🍽️</Text>
          <Text style={s.emptyTitle}>No donations available</Text>
          <Text style={s.emptyText}>Check back soon — new food donations are posted daily.</Text>
          <TouchableOpacity style={s.refreshBtn} onPress={handleRefresh}>
            <Text style={s.refreshBtnText}>Refresh</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={donations}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <View style={{ opacity: accepting === item._id ? 0.5 : 1 }}>
              <DonationCard item={item} onAccept={handleAccept} />
            </View>
          )}
          contentContainerStyle={s.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[BRAND]} />}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={hasMore && !refreshing ? <ActivityIndicator color={BRAND} style={s.footer} /> : null}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  screen:       { flex: 1, backgroundColor: '#F8FAFC' },
  header:       { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  backText:     { fontSize: 15, color: '#64748B', fontWeight: '600', marginBottom: 10 },
  title:        { fontSize: 24, fontWeight: '800', color: '#0F172A' },
  sub:          { fontSize: 13, color: '#64748B', marginTop: 2 },
  list:         { padding: 16, paddingBottom: 32 },
  card:         { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  cardHeader:   { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  categoryBadge:{ backgroundColor: `${BRAND}12`, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 100 },
  categoryText: { fontSize: 11, fontWeight: '700', color: BRAND, textTransform: 'uppercase', letterSpacing: 0.5 },
  urgentBadge:  { backgroundColor: '#FFF7ED', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 100, borderWidth: 1, borderColor: `${ORANGE}50` },
  urgentText:   { fontSize: 11, fontWeight: '700', color: ORANGE },
  foodName:     { fontSize: 17, fontWeight: '800', color: '#0F172A', marginBottom: 4 },
  quantity:     { fontSize: 14, color: '#475569', fontWeight: '600', marginBottom: 6 },
  desc:         { fontSize: 13, color: '#64748B', lineHeight: 18, marginBottom: 6 },
  donorRow:     { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  donorLabel:   { fontSize: 13, color: '#94A3B8' },
  donorName:    { fontSize: 13, color: '#0F172A', fontWeight: '600' },
  address:      { fontSize: 13, color: '#64748B', marginBottom: 4 },
  expiry:       { fontSize: 12, color: '#94A3B8', marginBottom: 12 },
  expiryUrgent: { color: ORANGE, fontWeight: '600' },
  acceptBtn:    { backgroundColor: BRAND, borderRadius: 12, paddingVertical: 12, alignItems: 'center', shadowColor: BRAND, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 8, elevation: 4 },
  acceptText:   { color: '#fff', fontWeight: '700', fontSize: 15 },
  center:       { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText:  { fontSize: 14, color: '#64748B' },
  empty:        { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyEmoji:   { fontSize: 56, marginBottom: 16 },
  emptyTitle:   { fontSize: 20, fontWeight: '700', color: '#0F172A', marginBottom: 8 },
  emptyText:    { fontSize: 14, color: '#64748B', textAlign: 'center', lineHeight: 21 },
  refreshBtn:   { marginTop: 20, backgroundColor: BRAND, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 28 },
  refreshBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  footer:       { marginVertical: 16 },
});
