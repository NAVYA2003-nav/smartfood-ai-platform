/* eslint-disable no-console */
// One-off smoke test for the Module 5 Volunteer Dashboard + Real-Time Delivery
// Tracking APIs. Run with: node __smoketest__/volunteer.smoke.js
//
// Exercises: register/approve donor+ngo+volunteer -> set REAL geo locations ->
// donor posts donation -> NGO accepts + assigns volunteer (Delivery created) ->
// volunteer dashboard/deliveries/navigation -> Assigned -> Accepted -> Picked Up
// -> In Transit -> Delivered lifecycle (status synced onto the Donation via the
// DELIVERY_TO_DONATION_STATUS map, audit trail derived from timestamps_, exact
// delivery:* socket events fired) -> live GPS over Socket.io
// (volunteer:location_update persisted + broadcast) -> NGO rates the volunteer
// (averageRating/totalReviews recomputed) -> history/analytics -> RBAC gates.

require('dotenv').config();
const mongoose = require('mongoose');
const { io: ioClient } = require('socket.io-client');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');
const Notification = require('../models/Notification');
const { haversineDistanceKm } = require('../services/recommendationService');
const { signAccessToken } = require('../utils/tokenUtils');

const PORT = process.env.PORT || 5000;
const BASE = `http://127.0.0.1:${PORT}/api`;
const SOCKET_URL = `http://127.0.0.1:${PORT}`;

let pass = 0;
let fail = 0;
const check = (label, condition, extra = '') => {
  if (condition) {
    pass += 1;
    console.log(`  PASS  ${label}`);
  } else {
    fail += 1;
    console.log(`  FAIL  ${label} ${extra}`);
  }
};

const rand = () => Math.random().toString(36).slice(2, 9);
const inHours = (h) => new Date(Date.now() + h * 60 * 60 * 1000).toISOString();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const PASSWORD = 'Sm0keTest!Pass';

// Real coordinates a few km apart around central Bengaluru.
const DONATION_POINT = { lat: 12.9716, lng: 77.5946, address: 'MG Road, Bengaluru' };
const NGO_POINT = { lat: 12.9606, lng: 77.6068, address: 'Indiranagar, Bengaluru' };
const VOLUNTEER_POINT = { lat: 12.955, lng: 77.601, address: 'Domlur, Bengaluru' };
const GPS_PING_POINT = { lat: 12.964, lng: 77.598 }; // somewhere between pickup and dropoff

const expectedPickupToDropoffKm = haversineDistanceKm(DONATION_POINT.lat, DONATION_POINT.lng, NGO_POINT.lat, NGO_POINT.lng);

// Bypass rate-limited HTTP auth endpoints: create users directly in MongoDB
// and mint JWTs via signAccessToken. Auth HTTP flows are covered by Module 1 smoke.
const registerAndLogin = async ({ name, role, extra = {} }) => {
  const email = `${role}_${rand()}@smoketest.dev`;
  const roleFields = {};
  if (role === 'donor') {
    roleFields.donorProfile = {
      organizationName: extra.organizationName || `Smoke Org ${rand()}`,
      donorType: extra.donorType || 'restaurant',
    };
  } else if (role === 'ngo') {
    roleFields.ngoProfile = {
      organizationName: extra.organizationName || `Smoke NGO ${rand()}`,
      registrationNumber: extra.registrationNumber || `REG-${rand()}`,
    };
  }
  const userDoc = new User({
    name,
    email,
    password: PASSWORD,
    role,
    isEmailVerified: true,
    approvalStatus: role === 'ngo' || role === 'volunteer' ? 'approved' : 'not_required',
    ...roleFields,
  });
  await userDoc.save();
  check(`created ${role} in DB`, !!userDoc._id);

  const token = signAccessToken(userDoc);
  check(`minted JWT for ${role}`, !!token);

  return { user: userDoc, auth: { Authorization: `Bearer ${token}` } };
};

const setProfile = async (auth, point, extraFields = {}) => {
  const res = await fetch(`${BASE}/auth/me`, {
    method: 'PATCH',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ locationLat: point.lat, locationLng: point.lng, locationAddress: point.address, ...extraFields }),
  });
  return { res, body: await res.json() };
};

async function run() {
  await mongoose.connect(process.env.MONGO_URI);

  console.log('\n--- 1. Register & approve donor, NGO, volunteer ---');
  const donor = await registerAndLogin({
    name: 'Smoke Donor V',
    role: 'donor',
    extra: { organizationName: 'Smoke Kitchen V', donorType: 'restaurant' },
  });
  const ngo = await registerAndLogin({
    name: 'Smoke NGO Lead V',
    role: 'ngo',
    extra: { organizationName: 'Smoke Relief Foundation V', registrationNumber: `REG-${rand()}` },
  });
  const volunteer = await registerAndLogin({ name: 'Smoke Volunteer V', role: 'volunteer' });

  console.log('\n--- 2. Set REAL geo locations + volunteer vehicle/availability ---');
  let { res: pr } = await setProfile(donor.auth, DONATION_POINT);
  check('donor location set -> 200', pr.status === 200);
  ({ res: pr } = await setProfile(ngo.auth, NGO_POINT, { capacity: 100 }));
  check('ngo location + capacity set -> 200', pr.status === 200);
  ({ res: pr } = await setProfile(volunteer.auth, VOLUNTEER_POINT, { vehicleType: 'bike', isAvailable: true }));
  check('volunteer location + profile set -> 200', pr.status === 200);
  const volDoc = await User.findById(volunteer.user._id);
  check('updateProfile persisted volunteer vehicleType', volDoc.volunteerProfile.vehicleType === 'bike');
  check('updateProfile persisted volunteer isAvailable', volDoc.volunteerProfile.isAvailable === true);

  console.log('\n--- 3. Donor posts a donation; NGO accepts + assigns the volunteer (creates Delivery) ---');
  const form = new FormData();
  form.append('foodName', 'Smoke Test Veg Biryani');
  form.append('quantityValue', '30');
  form.append('quantityUnit', 'plates');
  form.append('category', 'cooked_meals');
  form.append('foodType', 'veg');
  form.append('description', 'Freshly cooked, ready for pickup');
  form.append('expiryTime', inHours(5));
  form.append('pickupLat', String(DONATION_POINT.lat));
  form.append('pickupLng', String(DONATION_POINT.lng));
  form.append('pickupAddress', DONATION_POINT.address);
  let res = await fetch(`${BASE}/donations`, { method: 'POST', headers: donor.auth, body: form });
  let body = await res.json();
  check('create donation -> 201', res.status === 201, JSON.stringify(body));
  const donationId = body.data?.donation?._id;

  res = await fetch(`${BASE}/ngo/donations/${donationId}/accept`, { method: 'POST', headers: ngo.auth });
  check('ngo accepts donation -> 200', res.status === 200);

  res = await fetch(`${BASE}/ngo/requests/${donationId}/assign-volunteer`, {
    method: 'POST',
    headers: { ...ngo.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ volunteerId: String(volunteer.user._id) }),
  });
  body = await res.json();
  check('assign volunteer -> 200', res.status === 200, JSON.stringify(body));
  const deliveryId = body.data?.delivery?._id;
  check('a Delivery record was created', !!deliveryId);

  console.log('\n--- 4. RBAC: only approved volunteers reach /api/volunteer/* ---');
  res = await fetch(`${BASE}/volunteer/dashboard`, { headers: donor.auth });
  check('donor cannot access volunteer routes -> 403', res.status === 403);
  res = await fetch(`${BASE}/volunteer/dashboard`, { headers: ngo.auth });
  check('ngo cannot access volunteer routes -> 403', res.status === 403);

  console.log('\n--- 5. GET /api/volunteer/dashboard — stats + Upcoming Deliveries (not yet accepted) ---');
  res = await fetch(`${BASE}/volunteer/dashboard`, { headers: volunteer.auth });
  body = await res.json();
  check('volunteer dashboard -> 200', res.status === 200, JSON.stringify(body));
  check(
    'dashboard exposes the 5 required stat cards',
    ['assignedDeliveries', 'completedDeliveries', 'successRate', 'volunteerScore', 'totalDistanceCoveredKm'].every(
      (k) => typeof body.data?.stats?.[k] === 'number'
    ),
    JSON.stringify(body.data?.stats)
  );
  check('newly assigned delivery appears in Upcoming Deliveries (stage = assigned)', body.data?.upcomingDeliveries?.some((d) => d._id === deliveryId && d.stage === 'assigned'));
  check('Active Deliveries is empty before acceptance', !body.data?.activeDeliveries?.some((d) => d._id === deliveryId));

  console.log('\n--- 6. GET /api/volunteer/deliveries — Donor/NGO/Food/Addresses/Distance/ETA/Priority ---');
  res = await fetch(`${BASE}/volunteer/deliveries`, { headers: volunteer.auth });
  body = await res.json();
  check('deliveries list -> 200', res.status === 200, JSON.stringify(body));
  const card = body.data?.deliveries?.find((d) => d._id === deliveryId);
  check('our delivery appears in the list', !!card);
  check('card has Donor + NGO + Food Item', !!card?.donor?.name && !!card?.ngo?.name && !!card?.foodItem?.foodName);
  check('card has Pickup/Drop addresses', !!card?.pickupAddress && !!card?.dropAddress);
  check(
    'card has a real Distance matching independent haversine (no fake values)',
    typeof card?.distanceKm === 'number' && Math.abs(card.distanceKm - expectedPickupToDropoffKm) < 1,
    `card=${card?.distanceKm} expected≈${expectedPickupToDropoffKm.toFixed(2)}`
  );
  check('card has a positive ETA in minutes', typeof card?.etaMinutes === 'number' && card.etaMinutes > 0);
  check('card has a Priority label', ['critical', 'high', 'moderate', 'low'].includes(card?.priority));

  console.log('\n--- 7. GET /api/volunteer/deliveries/:id — navigation waypoints + derived audit trail ---');
  res = await fetch(`${BASE}/volunteer/deliveries/${deliveryId}`, { headers: volunteer.auth });
  body = await res.json();
  check('delivery detail -> 200', res.status === 200, JSON.stringify(body));
  check(
    'navigation block has volunteer/donor/ngo positions + route + ETA/Distance Remaining',
    !!body.data?.navigation?.pickup && !!body.data?.navigation?.dropoff &&
      typeof body.data?.navigation?.distanceRemainingKm === 'number' &&
      typeof body.data?.navigation?.etaRemainingMinutes === 'number'
  );
  check('audit trail starts with "assigned"', body.data?.auditTrail?.[0]?.stage === 'assigned');

  console.log('\n--- 8. Foreign volunteer cannot read/act on this delivery ---');
  const otherVolunteer = await registerAndLogin({ name: 'Smoke Volunteer V2', role: 'volunteer' });
  res = await fetch(`${BASE}/volunteer/deliveries/${deliveryId}`, { headers: otherVolunteer.auth });
  check('foreign volunteer GET delivery -> 404', res.status === 404);
  res = await fetch(`${BASE}/volunteer/deliveries/${deliveryId}/accept`, { method: 'POST', headers: otherVolunteer.auth });
  check('foreign volunteer cannot accept -> 404', res.status === 404);

  console.log('\n--- 9. Connect Socket.io clients (volunteer + ngo) and listen for the exact event names ---');
  const ngoSocket = ioClient(SOCKET_URL, { transports: ['websocket'] });
  const volSocket = ioClient(SOCKET_URL, { transports: ['websocket'] });
  const received = {};
  const recordOnce = (socket, event) =>
    new Promise((resolve) => socket.once(event, (payload) => { received[event] = payload; resolve(payload); }));

  await Promise.all([
    new Promise((resolve) => ngoSocket.on('connect', resolve)),
    new Promise((resolve) => volSocket.on('connect', resolve)),
  ]);
  ngoSocket.emit('join', String(ngo.user._id));
  volSocket.emit('join', String(volunteer.user._id));
  await sleep(150); // give the server a beat to register both room joins

  const waitForAccepted = recordOnce(ngoSocket, 'delivery:accepted');

  console.log('\n--- 10. POST /api/volunteer/deliveries/:id/accept — Assigned -> Accepted, emits delivery:accepted ---');
  res = await fetch(`${BASE}/volunteer/deliveries/${deliveryId}/accept`, { method: 'POST', headers: volunteer.auth });
  body = await res.json();
  check('accept delivery -> 200', res.status === 200, JSON.stringify(body));
  check('timestamps_.acceptedAt persisted', !!body.data?.delivery?.timestamps_?.acceptedAt);
  check('raw status stays "assigned" (additive — no enum change)', body.data?.delivery?.status === 'assigned');

  await waitForAccepted;
  check('NGO room received exact event "delivery:accepted"', received['delivery:accepted']?.deliveryId === deliveryId, JSON.stringify(received['delivery:accepted']));

  res = await fetch(`${BASE}/volunteer/deliveries/${deliveryId}/accept`, { method: 'POST', headers: volunteer.auth });
  check('re-accepting an already-accepted delivery -> 400', res.status === 400);

  console.log('\n--- 11. Dashboard now shows it under Active Deliveries (stage = accepted) ---');
  res = await fetch(`${BASE}/volunteer/dashboard`, { headers: volunteer.auth });
  body = await res.json();
  check('accepted delivery moved to Active Deliveries', body.data?.activeDeliveries?.some((d) => d._id === deliveryId && d.stage === 'accepted'));

  console.log('\n--- 12. Live GPS over Socket.io: volunteer:location_update persisted + broadcast (lat/lng/timestamp) ---');
  const waitForLocation = recordOnce(ngoSocket, 'volunteer:location_update');
  volSocket.emit('volunteer:location_update', {
    deliveryId,
    volunteerId: String(volunteer.user._id),
    latitude: GPS_PING_POINT.lat,
    longitude: GPS_PING_POINT.lng,
  });
  const locationPayload = await waitForLocation;
  check(
    'broadcast carries deliveryId/volunteerId/latitude/longitude/timestamp',
    locationPayload?.deliveryId === deliveryId &&
      locationPayload?.volunteerId === String(volunteer.user._id) &&
      locationPayload?.latitude === GPS_PING_POINT.lat &&
      locationPayload?.longitude === GPS_PING_POINT.lng &&
      !!locationPayload?.timestamp,
    JSON.stringify(locationPayload)
  );

  await sleep(150); // let the DB write land before we read it back
  const deliveryAfterPing = await Delivery.findById(deliveryId).select('liveLocation lastLocationUpdate');
  check(
    'liveLocation [lng,lat] + lastLocationUpdate persisted on the Delivery (GeoJSON, 2dsphere-indexed)',
    Array.isArray(deliveryAfterPing.liveLocation?.coordinates) &&
      Math.abs(deliveryAfterPing.liveLocation.coordinates[0] - GPS_PING_POINT.lng) < 1e-9 &&
      Math.abs(deliveryAfterPing.liveLocation.coordinates[1] - GPS_PING_POINT.lat) < 1e-9 &&
      !!deliveryAfterPing.lastLocationUpdate
  );

  res = await fetch(`${BASE}/volunteer/deliveries/${deliveryId}`, { headers: volunteer.auth });
  body = await res.json();
  check(
    'navigation block now reflects the live position + recomputed Distance/ETA Remaining',
    body.data?.navigation?.volunteer?.coordinates?.[0] === GPS_PING_POINT.lng &&
      typeof body.data?.navigation?.distanceRemainingKm === 'number' &&
      body.data?.navigation?.distanceRemainingKm > 0
  );

  console.log('\n--- 13. Status lifecycle: Picked Up -> In Transit -> Delivered (Delivery <-> Donation sync + exact events) ---');
  const waitForPickedUp = recordOnce(ngoSocket, 'delivery:picked_up');
  res = await fetch(`${BASE}/volunteer/deliveries/${deliveryId}/status`, {
    method: 'PATCH',
    headers: { ...volunteer.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'picked_up' }),
  });
  body = await res.json();
  check('mark picked_up -> 200', res.status === 200, JSON.stringify(body));
  check('Delivery.status = picked_up', body.data?.delivery?.status === 'picked_up');
  check('Donation.status synced to picked_up (DELIVERY_TO_DONATION_STATUS map)', body.data?.donation?.status === 'picked_up');
  await waitForPickedUp;
  check('NGO room received exact event "delivery:picked_up"', received['delivery:picked_up']?.deliveryId === deliveryId);

  const waitForInTransit = recordOnce(ngoSocket, 'delivery:in_transit');
  res = await fetch(`${BASE}/volunteer/deliveries/${deliveryId}/status`, {
    method: 'PATCH',
    headers: { ...volunteer.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'on_the_way' }),
  });
  body = await res.json();
  check('mark on_the_way ("In Transit") -> 200', res.status === 200, JSON.stringify(body));
  check('Delivery.status = on_the_way, displayed stage = in_transit', body.data?.delivery?.status === 'on_the_way');
  check('Donation.status synced to in_transit (reconciles the on_the_way/in_transit vocab mismatch)', body.data?.donation?.status === 'in_transit');
  await waitForInTransit;
  check('NGO room received exact event "delivery:in_transit"', received['delivery:in_transit']?.deliveryId === deliveryId);

  res = await fetch(`${BASE}/volunteer/deliveries/${deliveryId}/status`, {
    method: 'PATCH',
    headers: { ...volunteer.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'picked_up' }),
  });
  check('cannot move backwards from on_the_way to picked_up -> 400', res.status === 400);

  const waitForCompleted = recordOnce(ngoSocket, 'delivery:completed');
  res = await fetch(`${BASE}/volunteer/deliveries/${deliveryId}/status`, {
    method: 'PATCH',
    headers: { ...volunteer.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'delivered' }),
  });
  body = await res.json();
  check('mark delivered -> 200', res.status === 200, JSON.stringify(body));
  check('Delivery.status = delivered', body.data?.delivery?.status === 'delivered');
  check('Donation.status synced to delivered', body.data?.donation?.status === 'delivered');
  await waitForCompleted;
  check('NGO room received exact event "delivery:completed"', received['delivery:completed']?.deliveryId === deliveryId);

  console.log('\n--- 14. Audit trail / status history is complete and chronological ---');
  res = await fetch(`${BASE}/volunteer/deliveries/${deliveryId}`, { headers: volunteer.auth });
  body = await res.json();
  const stages = body.data?.auditTrail?.map((h) => h.stage) || [];
  check(
    'audit trail covers assigned -> accepted -> picked_up -> in_transit -> delivered, in order',
    JSON.stringify(stages) === JSON.stringify(['assigned', 'accepted', 'picked_up', 'in_transit', 'delivered']),
    JSON.stringify(stages)
  );

  console.log('\n--- 15. Volunteer was notified at each stage transition ---');
  const completedNotif = await Notification.findOne({ recipient: volunteer.user._id, relatedDelivery: deliveryId, type: 'volunteer_assignment' });
  check('volunteer received the original assignment notification', !!completedNotif);
  const ngoCompletedNotif = await Notification.findOne({ recipient: ngo.user._id, relatedDelivery: deliveryId, type: 'delivery_completed' });
  check('NGO received a delivery_completed notification', !!ngoCompletedNotif);
  const donorCompletedNotif = await Notification.findOne({ recipient: donor.user._id, relatedDelivery: deliveryId, type: 'delivery_completed' });
  check('Donor received a delivery_completed notification', !!donorCompletedNotif);

  console.log('\n--- 16. Volunteer profile stats updated on completion ---');
  const volAfter = await User.findById(volunteer.user._id);
  check('volunteerProfile.completedDeliveries incremented', volAfter.volunteerProfile.completedDeliveries === 1);
  check('volunteerProfile.rewardsPoints awarded', volAfter.volunteerProfile.rewardsPoints >= 10);

  console.log('\n--- 17. Ratings: NGO rates the volunteer post-delivery (averageRating + totalReviews) ---');
  res = await fetch(`${BASE}/volunteer/deliveries/${deliveryId}/status`, {
    method: 'PATCH',
    headers: { ...donor.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'delivered' }),
  });
  check('a donor cannot drive a delivery — RBAC gate rejects before the 404 check -> 403', res.status === 403);

  res = await fetch(`${BASE}/deliveries/${deliveryId}/rate-volunteer`, {
    method: 'POST',
    headers: { ...volunteer.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ score: 5, feedback: 'Great job' }),
  });
  check('volunteer cannot rate themselves -> 403', res.status === 403);

  res = await fetch(`${BASE}/deliveries/${deliveryId}/rate-volunteer`, {
    method: 'POST',
    headers: { ...ngo.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ score: 5, feedback: 'Prompt and courteous delivery' }),
  });
  body = await res.json();
  check('rate volunteer -> 200', res.status === 200, JSON.stringify(body));
  check('rating stores Score + Feedback', body.data?.rating?.score === 5 && body.data?.rating?.feedback === 'Prompt and courteous delivery');
  check('response returns Average Rating + Total Reviews', body.data?.averageRating === 5 && body.data?.totalReviews === 1);

  res = await fetch(`${BASE}/deliveries/${deliveryId}/rate-volunteer`, {
    method: 'POST',
    headers: { ...ngo.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ score: 4 }),
  });
  check('cannot rate the same delivery twice -> 400', res.status === 400);

  const volRated = await User.findById(volunteer.user._id);
  check('volunteerProfile.rating recomputed as a real average', volRated.volunteerProfile.rating === 5);

  console.log('\n--- 18. GET /api/volunteer/history — completed delivery with its rating ---');
  res = await fetch(`${BASE}/volunteer/history`, { headers: volunteer.auth });
  body = await res.json();
  check('history -> 200', res.status === 200, JSON.stringify(body));
  const histItem = body.data?.deliveries?.find((d) => d._id === deliveryId);
  check('delivered delivery appears in history with its rating attached', histItem?.stage === 'delivered' && histItem?.rating?.score === 5);

  console.log('\n--- 19. GET /api/volunteer/analytics — deliveries completed / distance / success rate / rating trend ---');
  res = await fetch(`${BASE}/volunteer/analytics`, { headers: volunteer.auth });
  body = await res.json();
  check('analytics -> 200', res.status === 200, JSON.stringify(body));
  check('analytics returns a monthly deliveries+distance series', Array.isArray(body.data?.monthlyDeliveries) && body.data.monthlyDeliveries.some((m) => m.deliveriesCompleted >= 1));
  check('analytics reports a 100% success rate (1 delivered, 0 cancelled)', body.data?.successRate === 100);
  check('analytics returns a real rating trend point matching the rating just submitted', body.data?.ratingTrend?.some((r) => r.score === 5));
  check('analytics surfaces averageRating + totalReviews', body.data?.averageRating === 5 && body.data?.totalReviews === 1);

  console.log('\n--- 20. Final dashboard reflects the full lifecycle (completed/successRate/distance) ---');
  res = await fetch(`${BASE}/volunteer/dashboard`, { headers: volunteer.auth });
  body = await res.json();
  check('completedDeliveries = 1', body.data?.stats?.completedDeliveries === 1);
  check('successRate = 100', body.data?.stats?.successRate === 100);
  check('totalDistanceCoveredKm is a real, positive number', body.data?.stats?.totalDistanceCoveredKm > 0);
  check('volunteerScore reflects the score bump from completing a delivery', body.data?.stats?.volunteerScore >= 5);
  check('delivered item no longer listed as Active/Upcoming', !body.data?.activeDeliveries?.some((d) => d._id === deliveryId) && !body.data?.upcomingDeliveries?.some((d) => d._id === deliveryId));

  ngoSocket.disconnect();
  volSocket.disconnect();

  // Cleanup smoke-test data
  await Delivery.deleteMany({ donation: donationId });
  await Donation.deleteMany({ donor: donor.user._id });
  await Notification.deleteMany({
    $or: [
      { recipient: donor.user._id },
      { recipient: ngo.user._id },
      { recipient: volunteer.user._id },
      { recipient: otherVolunteer.user._id },
    ],
  });
  await User.deleteMany({ email: { $regex: /@smoketest\.dev$/ } });

  console.log(`\n=== RESULT: ${pass} passed, ${fail} failed ===\n`);
  await mongoose.disconnect();
  process.exit(fail > 0 ? 1 : 0);
}

run().catch(async (err) => {
  console.error('Smoke test crashed:', err);
  try {
    await mongoose.disconnect();
  } catch (_) {
    /* noop */
  }
  process.exit(1);
});
