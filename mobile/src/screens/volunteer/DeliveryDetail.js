import { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, Alert, Linking, Platform,
} from 'react-native';
import * as Location from 'expo-location';
import client from '../../api/client';

const BRAND = '#E23744';
const ORANGE = '#FF6B35';
const SUCCESS = '#06D6A0';

const STATUS_CONFIG = {
  assigned:   { label: 'Assigned',    color: '#3B82F6', next: 'accepted',    nextLabel: '✅ Accept Delivery',    icon: '📋' },
  accepted:   { label: 'Accepted',    color: '#8B5CF6', next: 'picked_up',   nextLabel: '📦 Mark as Picked Up', icon: '✅' },
  picked_up:  { label: 'Picked Up',   color: ORANGE,    next: 'in_transit',  nextLabel: '🛵 Start Transit',     icon: '📦' },
  in_transit: { label: 'In Transit',  color: ORANGE,    next: 'completed',   nextLabel: '🏁 Mark as Delivered', icon: '🛵' },
  completed:  { label: 'Completed',   color: SUCCESS,   next: null,          nextLabel: null,                   icon: '🎉' },
  cancelled:  { label: 'Cancelled',   color: '#EF4444', next: null,          nextLabel: null,                   icon: '❌' },
};

const InfoRow = ({ label, value, onPress, linkStyle }) => (
  <View style={s.infoRow}>
    <Text style={s.infoLabel}>{label}</Text>
    {onPress ? (
      <TouchableOpacity onPress={onPress}><Text style={[s.infoValue, linkStyle]}>{value}</Text></TouchableOpacity>
    ) : (
      <Text style={s.infoValue}>{value}</Text>
    )}
  </View>
);

export default function DeliveryDetail({ route, navigation }) {
  const { deliveryId } = route.params;
  const [delivery, setDelivery] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [sharingLocation, setSharingLocation] = useState(false);
  const locationInterval = useRef(null);

  const fetchDelivery = async () => {
    try {
      const { data } = await client.get(`/deliveries/${deliveryId}`);
      setDelivery(data.delivery || data.data);
    } catch {
      Alert.alert('Error', 'Could not load delivery details');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDelivery();
    return () => { if (locationInterval.current) clearInterval(locationInterval.current); };
  }, [deliveryId]);

  const startLocationSharing = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission required', 'Enable location to share your live position'); return; }

    setSharingLocation(true);
    const pushLocation = async () => {
      try {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        await client.patch('/auth/location', { latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      } catch {}
    };
    pushLocation();
    locationInterval.current = setInterval(pushLocation, 30000);
  };

  const stopLocationSharing = () => {
    setSharingLocation(false);
    if (locationInterval.current) { clearInterval(locationInterval.current); locationInterval.current = null; }
  };

  const handleStatusUpdate = async () => {
    const cfg = STATUS_CONFIG[delivery.status];
    if (!cfg?.next) return;
    setUpdating(true);
    try {
      await client.patch(`/deliveries/${deliveryId}/status`, { status: cfg.next });
      setDelivery((prev) => ({ ...prev, status: cfg.next }));
      if (cfg.next === 'in_transit' && !sharingLocation) startLocationSharing();
      if (cfg.next === 'completed') { stopLocationSharing(); Alert.alert('Delivery completed! 🎉', 'Great job! Your impact has been recorded.'); }
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.message || 'Could not update status');
    } finally {
      setUpdating(false);
    }
  };

  const openMaps = (address) => {
    const encoded = encodeURIComponent(address);
    const url = Platform.OS === 'ios' ? `maps://?q=${encoded}` : `geo:0,0?q=${encoded}`;
    Linking.openURL(url).catch(() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encoded}`));
  };

  if (loading) {
    return <View style={s.center}><ActivityIndicator size="large" color={BRAND} /></View>;
  }

  if (!delivery) return null;

  const cfg = STATUS_CONFIG[delivery.status] || STATUS_CONFIG.assigned;
  const donation = delivery.donation;
  const ngo = delivery.ngo;
  const donor = delivery.donor;

  return (
    <View style={s.screen}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => { stopLocationSharing(); navigation.goBack(); }}>
          <Text style={s.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={s.title}>Delivery #{delivery._id?.slice(-6).toUpperCase()}</Text>
        <View style={[s.statusBadge, { backgroundColor: `${cfg.color}15`, borderColor: `${cfg.color}30` }]}>
          <Text style={s.statusIcon}>{cfg.icon}</Text>
          <Text style={[s.statusText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.scroll}>
        {/* Live Location Indicator */}
        {sharingLocation && (
          <View style={s.liveBar}>
            <View style={s.liveDot} />
            <Text style={s.liveText}>Sharing live location</Text>
            <TouchableOpacity onPress={stopLocationSharing}>
              <Text style={s.liveStop}>Stop</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Donation Info */}
        {donation && (
          <View style={s.card}>
            <Text style={s.cardTitle}>📦 Food Details</Text>
            <InfoRow label="Item" value={donation.foodName || 'N/A'} />
            <InfoRow label="Quantity" value={`${donation.quantity || '-'} ${donation.unit || ''}`} />
            <InfoRow label="Category" value={donation.category || 'N/A'} />
            {donation.description && <InfoRow label="Notes" value={donation.description} />}
          </View>
        )}

        {/* Pickup Location */}
        {donor && (
          <View style={s.card}>
            <Text style={s.cardTitle}>🏪 Pickup — {donor.name || 'Donor'}</Text>
            {donor.phone && (
              <InfoRow label="Phone" value={donor.phone} linkStyle={s.link}
                onPress={() => Linking.openURL(`tel:${donor.phone}`)} />
            )}
            {donation?.location?.address && (
              <InfoRow label="Address" value={donation.location.address} linkStyle={s.link}
                onPress={() => openMaps(donation.location.address)} />
            )}
          </View>
        )}

        {/* Dropoff Location */}
        {ngo && (
          <View style={s.card}>
            <Text style={s.cardTitle}>🏢 Dropoff — {ngo.name || 'NGO'}</Text>
            {ngo.phone && (
              <InfoRow label="Phone" value={ngo.phone} linkStyle={s.link}
                onPress={() => Linking.openURL(`tel:${ngo.phone}`)} />
            )}
            {ngo.location?.address && (
              <InfoRow label="Address" value={ngo.location.address} linkStyle={s.link}
                onPress={() => openMaps(ngo.location.address)} />
            )}
          </View>
        )}

        {/* Timeline */}
        {delivery.timeline && delivery.timeline.length > 0 && (
          <View style={s.card}>
            <Text style={s.cardTitle}>📅 Timeline</Text>
            {delivery.timeline.map((event, i) => (
              <View key={i} style={s.timelineRow}>
                <View style={s.timelineDot} />
                <View style={s.timelineMeta}>
                  <Text style={s.timelineLabel}>{event.status?.replace(/_/g, ' ')}</Text>
                  <Text style={s.timelineTime}>{new Date(event.time).toLocaleString()}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Action Button */}
        {cfg.next && (
          <TouchableOpacity style={[s.actionBtn, updating && s.btnDisabled]}
            onPress={handleStatusUpdate} disabled={updating} activeOpacity={0.85}>
            {updating ? <ActivityIndicator color="#fff" /> : <Text style={s.actionText}>{cfg.nextLabel}</Text>}
          </TouchableOpacity>
        )}

        {delivery.status === 'completed' && (
          <View style={s.completedBox}>
            <Text style={s.completedTitle}>🎉 Delivery Completed!</Text>
            <Text style={s.completedText}>Thank you for making a difference. Your delivery has been recorded.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen:        { flex: 1, backgroundColor: '#F8FAFC' },
  center:        { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header:        { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  backText:      { fontSize: 15, color: '#64748B', fontWeight: '600', marginBottom: 10 },
  title:         { fontSize: 20, fontWeight: '800', color: '#0F172A', marginBottom: 10 },
  statusBadge:   { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100, borderWidth: 1, alignSelf: 'flex-start' },
  statusIcon:    { fontSize: 14 },
  statusText:    { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  scroll:        { padding: 16, paddingBottom: 40 },
  liveBar:       { flexDirection: 'row', alignItems: 'center', backgroundColor: `${SUCCESS}15`, borderRadius: 12, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: `${SUCCESS}30`, gap: 8 },
  liveDot:       { width: 8, height: 8, borderRadius: 4, backgroundColor: SUCCESS },
  liveText:      { flex: 1, fontSize: 13, color: SUCCESS, fontWeight: '600' },
  liveStop:      { fontSize: 13, color: BRAND, fontWeight: '700' },
  card:          { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  cardTitle:     { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', paddingBottom: 10 },
  infoRow:       { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  infoLabel:     { fontSize: 13, color: '#94A3B8', flex: 1 },
  infoValue:     { fontSize: 13, color: '#0F172A', fontWeight: '600', flex: 2, textAlign: 'right' },
  link:          { color: BRAND, textDecorationLine: 'underline' },
  timelineRow:   { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 6, gap: 10 },
  timelineDot:   { width: 8, height: 8, borderRadius: 4, backgroundColor: BRAND, marginTop: 5 },
  timelineMeta:  { flex: 1 },
  timelineLabel: { fontSize: 13, fontWeight: '600', color: '#0F172A', textTransform: 'capitalize' },
  timelineTime:  { fontSize: 11, color: '#94A3B8', marginTop: 2 },
  actionBtn:     { backgroundColor: BRAND, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 8, shadowColor: BRAND, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 },
  btnDisabled:   { opacity: 0.6 },
  actionText:    { color: '#fff', fontWeight: '700', fontSize: 16 },
  completedBox:  { backgroundColor: '#F0FDF4', borderRadius: 14, padding: 20, alignItems: 'center', marginTop: 8 },
  completedTitle:{ fontSize: 18, fontWeight: '700', color: '#166534', marginBottom: 8 },
  completedText: { fontSize: 14, color: '#166534', textAlign: 'center', lineHeight: 21 },
});
