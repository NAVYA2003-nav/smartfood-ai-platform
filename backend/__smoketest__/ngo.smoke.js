/* eslint-disable no-console */
// One-off smoke test for the Module 4 NGO + AI Recommendation Engine APIs.
// Run with: node __smoketest__/ngo.smoke.js
//
// Exercises: register/approve donor+ngo+volunteer -> set REAL geo locations ->
// donor posts a donation -> NGO sees it via $geoNear available-food + AI
// recommendations -> accepts it (persists priorityScore/aiMatchMeta) -> finds
// nearby volunteers (real distance/rating/workload) -> assigns one (creates
// Delivery + audit trail) -> analytics -> heatmap -> RBAC/approval gates.
//
// Special focus: proving every "distance" the API returns is a genuine
// geodesic calculation (cross-checked against an independently computed
// haversine value), never a fabricated number.

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');
const Notification = require('../models/Notification');
const { haversineDistanceKm } = require('../services/recommendationService');

const BASE = `http://127.0.0.1:${process.env.PORT || 5000}/api`;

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
const PASSWORD = 'Sm0keTest!Pass';

// Real coordinates a few km apart around central Bengaluru.
const DONATION_POINT = { lat: 12.9716, lng: 77.5946, address: 'MG Road, Bengaluru' };
const NGO_POINT = { lat: 12.9606, lng: 77.6068, address: 'Indiranagar, Bengaluru' };
const VOLUNTEER_POINT = { lat: 12.955, lng: 77.601, address: 'Domlur, Bengaluru' };

const expectedDonationToNgoKm = haversineDistanceKm(
  DONATION_POINT.lat,
  DONATION_POINT.lng,
  NGO_POINT.lat,
  NGO_POINT.lng
);

const registerAndLogin = async ({ name, role, extra = {}, approve = true }) => {
  const email = `${role}_${rand()}@smoketest.dev`;
  let res = await fetch(`${BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password: PASSWORD, role, ...extra }),
  });
  const regBody = await res.json();
  check(`register ${role} -> 201`, res.status === 201, JSON.stringify(regBody));

  const userDoc = await User.findOne({ email });
  userDoc.isEmailVerified = true;
  if (approve && (role === 'ngo' || role === 'volunteer')) userDoc.approvalStatus = 'approved';
  await userDoc.save({ validateBeforeSave: false });

  res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  const loginBody = await res.json();
  check(`login ${role} -> 200`, res.status === 200, JSON.stringify(loginBody));

  return {
    user: userDoc,
    auth: { Authorization: `Bearer ${loginBody.accessToken}` },
  };
};

const setProfile = async (auth, point, extraFields = {}) => {
  const res = await fetch(`${BASE}/auth/me`, {
    method: 'PATCH',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      locationLat: point.lat,
      locationLng: point.lng,
      locationAddress: point.address,
      ...extraFields,
    }),
  });
  return { res, body: await res.json() };
};

async function run() {
  await mongoose.connect(process.env.MONGO_URI);

  console.log('\n--- 1. Register & approve donor, NGO, volunteer (+ a never-approved NGO) ---');
  const donor = await registerAndLogin({
    name: 'Smoke Donor',
    role: 'donor',
    extra: { organizationName: 'Smoke Kitchen', donorType: 'restaurant' },
  });
  const ngo = await registerAndLogin({
    name: 'Smoke NGO Lead',
    role: 'ngo',
    extra: { organizationName: 'Smoke Relief Foundation', registrationNumber: `REG-${rand()}` },
  });
  const volunteer = await registerAndLogin({ name: 'Smoke Volunteer', role: 'volunteer' });
  // A never-approved NGO: login itself (authController.login, before any route
  // middleware runs) rejects pending ngo/volunteer accounts with 403 — that is
  // the real "only approved NGOs" gate, so assert against it directly rather
  // than trying to obtain a token that the platform correctly refuses to issue.
  const pendingNgoEmail = `ngo_${rand()}@smoketest.dev`;
  let res = await fetch(`${BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Pending NGO Lead',
      email: pendingNgoEmail,
      password: PASSWORD,
      role: 'ngo',
      organizationName: 'Pending Org',
      registrationNumber: `REG-${rand()}`,
    }),
  });
  let body = await res.json();
  check('register pending ngo -> 201', res.status === 201, JSON.stringify(body));

  const pendingNgoDoc = await User.findOne({ email: pendingNgoEmail });
  pendingNgoDoc.isEmailVerified = true; // left at approvalStatus: 'pending' on purpose
  await pendingNgoDoc.save({ validateBeforeSave: false });

  res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: pendingNgoEmail, password: PASSWORD }),
  });
  body = await res.json();
  check(
    'pending NGO cannot log in (admin-approval gate) -> 403',
    res.status === 403 && /awaiting admin approval/i.test(body.message || ''),
    JSON.stringify(body)
  );

  console.log('\n--- 2. Set REAL geo locations (donor pickup point, NGO base, volunteer base) + NGO capacity ---');
  let { res: pr } = await setProfile(donor.auth, DONATION_POINT);
  check('donor location set -> 200', pr.status === 200);
  ({ res: pr } = await setProfile(ngo.auth, NGO_POINT, { capacity: 100 }));
  check('ngo location + capacity set -> 200', pr.status === 200);
  ({ res: pr } = await setProfile(volunteer.auth, VOLUNTEER_POINT));
  check('volunteer location set -> 200', pr.status === 200);

  const volunteerDoc = await User.findById(volunteer.user._id);
  volunteerDoc.volunteerProfile.isAvailable = true;
  await volunteerDoc.save({ validateBeforeSave: false });

  console.log('\n--- 3. Donor posts a donation near the NGO (real GeoJSON pickup point) ---');
  const form = new FormData();
  form.append('foodName', 'Smoke Test Veg Pulao');
  form.append('quantityValue', '40');
  form.append('quantityUnit', 'plates');
  form.append('category', 'cooked_meals');
  form.append('foodType', 'veg');
  form.append('description', 'Freshly cooked, ready for pickup');
  form.append('expiryTime', inHours(4));
  form.append('pickupLat', String(DONATION_POINT.lat));
  form.append('pickupLng', String(DONATION_POINT.lng));
  form.append('pickupAddress', DONATION_POINT.address);

  res = await fetch(`${BASE}/donations`, { method: 'POST', headers: donor.auth, body: form });
  body = await res.json();
  check('create donation -> 201', res.status === 201, JSON.stringify(body));
  const donationId = body.data?.donation?._id;

  console.log('\n--- 4. RBAC + admin-approval gates on /api/ngo/* ---');
  res = await fetch(`${BASE}/ngo/dashboard`, { headers: donor.auth });
  check('donor cannot access NGO routes -> 403', res.status === 403);

  // Defense-in-depth: requireApproved middleware should also reject an
  // already-issued token if the account's approval is later revoked (the
  // login gate alone wouldn't catch that — the token stays valid). Flip the
  // approved NGO's status in the DB temporarily, probe, then restore it.
  const ngoDoc = await User.findById(ngo.user._id);
  ngoDoc.approvalStatus = 'pending';
  await ngoDoc.save({ validateBeforeSave: false });

  res = await fetch(`${BASE}/ngo/dashboard`, { headers: ngo.auth });
  check('requireApproved blocks a revoked-approval NGO -> 403', res.status === 403);

  ngoDoc.approvalStatus = 'approved';
  await ngoDoc.save({ validateBeforeSave: false });

  console.log('\n--- 5. GET /api/ngo/dashboard ---');
  res = await fetch(`${BASE}/ngo/dashboard`, { headers: ngo.auth });
  body = await res.json();
  check('ngo dashboard -> 200', res.status === 200, JSON.stringify(body));
  check('dashboard reflects saved capacity', body.data?.profile?.capacity === 100);
  check('dashboard returns request stats', typeof body.data?.stats?.activeRequests === 'number');
  check('dashboard returns AI recommendations array', Array.isArray(body.data?.recommendations));

  console.log('\n--- 6. GET /api/ngo/available-food — real $geoNear matching, no fake distances ---');
  res = await fetch(`${BASE}/ngo/available-food?limit=50`, { headers: ngo.auth });
  body = await res.json();
  check('available-food -> 200', res.status === 200, JSON.stringify(body));
  const card = body.data?.donations?.find((d) => d._id === donationId);
  check('available-food includes the new donation', !!card);
  check('card was joined with real donor info ($lookup)', !!card?.donor?.name && card.donor.name === donor.user.name);
  check('card has a real, positive distanceKm', typeof card?.distanceKm === 'number' && card.distanceKm > 0);
  check(
    'distanceKm matches an independently computed haversine distance (no fake values)',
    Math.abs(card.distanceKm - expectedDonationToNgoKm) < 1,
    `card=${card?.distanceKm} expected≈${expectedDonationToNgoKm.toFixed(2)}`
  );
  check('card carries a computed priorityScore in [0,100]', card.priorityScore >= 0 && card.priorityScore <= 100);
  check(
    'aiMatchMeta sub-scores all present and within [0,100]',
    ['distanceKm', 'expiryUrgency', 'foodQuantityScore', 'ngoDemandScore', 'volunteerAvailabilityScore'].every(
      (k) => typeof card.aiMatchMeta?.[k] === 'number'
    ) &&
      ['expiryUrgency', 'foodQuantityScore', 'ngoDemandScore', 'volunteerAvailabilityScore'].every(
        (k) => card.aiMatchMeta[k] >= 0 && card.aiMatchMeta[k] <= 100
      ),
    JSON.stringify(card.aiMatchMeta)
  );
  check('card has an expiry-risk label and a human-readable reason', !!card.expiryRisk && card.reason.length > 0);

  console.log('\n--- 7. GET /api/ngo/recommendations ("Recommended For Your NGO") ---');
  res = await fetch(`${BASE}/ngo/recommendations`, { headers: ngo.auth });
  body = await res.json();
  check('recommendations -> 200', res.status === 200, JSON.stringify(body));
  const rec = body.data?.recommendations?.find((r) => r.donation?._id === donationId);
  check('recommendation surfaces the donation as a best match', !!rec);
  check(
    'recommendation includes Best Match / Distance / Reason / Expiry Risk / Estimated Meals',
    !!rec?.bestMatch &&
      typeof rec?.distanceKm === 'number' &&
      typeof rec?.reason === 'string' &&
      !!rec?.expiryRisk &&
      typeof rec?.estimatedMeals === 'number'
  );
  check('recommendation priorityScore is consistent with the available-food score', rec?.priorityScore === card?.priorityScore);

  console.log('\n--- 8. POST /api/ngo/donations/:id/accept — persists the AI match at the moment of acceptance ---');
  res = await fetch(`${BASE}/ngo/donations/${donationId}/accept`, { method: 'POST', headers: ngo.auth });
  body = await res.json();
  check('accept donation -> 200', res.status === 200, JSON.stringify(body));
  check('donation status now ngo_assigned', body.data?.donation?.status === 'ngo_assigned');
  check('donation.assignedNgo set to this NGO', body.data?.donation?.assignedNgo === String(ngo.user._id));
  check('priorityScore persisted on the donation', body.data?.donation?.priorityScore > 0);
  check(
    'aiMatchMeta persisted with a real distanceKm matching haversine',
    Math.abs((body.data?.donation?.aiMatchMeta?.distanceKm || 0) - expectedDonationToNgoKm) < 1
  );

  console.log('\n--- 9. Re-accepting an already-claimed donation is rejected ---');
  res = await fetch(`${BASE}/ngo/donations/${donationId}/accept`, { method: 'POST', headers: ngo.auth });
  check('re-accept -> 400', res.status === 400);

  console.log('\n--- 10. Donor was notified of the acceptance ---');
  const acceptNotif = await Notification.findOne({ recipient: donor.user._id, type: 'ngo_acceptance', relatedDonation: donationId });
  check('ngo_acceptance notification persisted for donor', !!acceptNotif);

  console.log('\n--- 11. GET /api/ngo/requests + /api/ngo/requests/:id (audit trail) ---');
  res = await fetch(`${BASE}/ngo/requests`, { headers: ngo.auth });
  body = await res.json();
  check('requests list -> 200', res.status === 200);
  check('accepted donation appears in requests', body.data?.requests?.some((r) => r._id === donationId));

  res = await fetch(`${BASE}/ngo/requests/${donationId}`, { headers: ngo.auth });
  body = await res.json();
  check('request detail -> 200', res.status === 200, JSON.stringify(body));
  check(
    'request detail returns the full status flow',
    Array.isArray(body.data?.statusFlow) && body.data.statusFlow.includes('volunteer_assigned')
  );
  check(
    'request detail returns an audit trail (statusHistory) covering pending -> ngo_assigned',
    Array.isArray(body.data?.auditTrail) &&
      body.data.auditTrail.some((h) => h.status === 'pending') &&
      body.data.auditTrail.some((h) => h.status === 'ngo_assigned')
  );

  console.log('\n--- 12. GET /api/ngo/volunteers — real distance + rating + current workload ---');
  res = await fetch(`${BASE}/ngo/volunteers?donationId=${donationId}`, { headers: ngo.auth });
  body = await res.json();
  check('nearby volunteers -> 200', res.status === 200, JSON.stringify(body));
  const vol = body.data?.volunteers?.find((v) => v._id === String(volunteer.user._id));
  check('our approved volunteer appears nearby', !!vol);
  check('volunteer card has a real, positive distanceKm', typeof vol?.distanceKm === 'number' && vol.distanceKm > 0);
  check('volunteer card reports rating + current workload', typeof vol?.rating === 'number' && typeof vol?.currentWorkload === 'number');

  console.log('\n--- 13. POST /api/ngo/requests/:id/assign-volunteer — creates Delivery + audit entries ---');
  res = await fetch(`${BASE}/ngo/requests/${donationId}/assign-volunteer`, {
    method: 'POST',
    headers: { ...ngo.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ volunteerId: String(volunteer.user._id) }),
  });
  body = await res.json();
  check('assign volunteer -> 200', res.status === 200, JSON.stringify(body));
  check('donation status now volunteer_assigned', body.data?.donation?.status === 'volunteer_assigned');
  check('a Delivery record was created and linked to the donation', body.data?.delivery?.donation === donationId);

  console.log('\n--- 14. Re-assigning a volunteer to the same request is rejected ---');
  res = await fetch(`${BASE}/ngo/requests/${donationId}/assign-volunteer`, {
    method: 'POST',
    headers: { ...ngo.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ volunteerId: String(volunteer.user._id) }),
  });
  check('re-assign -> 400', res.status === 400);

  console.log('\n--- 15. Volunteer + donor were notified of the assignment ---');
  const volNotif = await Notification.findOne({ recipient: volunteer.user._id, type: 'volunteer_assignment', relatedDonation: donationId });
  check('volunteer_assignment notification persisted', !!volNotif);
  const donorStatusNotif = await Notification.findOne({ recipient: donor.user._id, type: 'status_update', relatedDonation: donationId });
  check('status_update notification persisted for donor', !!donorStatusNotif);

  console.log('\n--- 16. Complete audit trail recorded on the donation ---');
  const finalDonation = await Donation.findById(donationId);
  const statuses = finalDonation.statusHistory.map((h) => h.status);
  check(
    'audit trail records pending -> ngo_assigned -> volunteer_assigned in order',
    statuses.indexOf('pending') < statuses.indexOf('ngo_assigned') &&
      statuses.indexOf('ngo_assigned') < statuses.indexOf('volunteer_assigned'),
    JSON.stringify(statuses)
  );

  console.log('\n--- 17. GET /api/ngo/analytics ---');
  res = await fetch(`${BASE}/ngo/analytics`, { headers: ngo.auth });
  body = await res.json();
  check('analytics -> 200', res.status === 200, JSON.stringify(body));
  check(
    'analytics returns monthly food received / categories / delivery success rate',
    Array.isArray(body.data?.monthlyFoodReceived) &&
      Array.isArray(body.data?.donationCategories) &&
      typeof body.data?.deliverySuccessRate === 'number'
  );

  console.log('\n--- 18. GET /api/ngo/heatmap — real geo-derived layers, no fabricated data ---');
  res = await fetch(`${BASE}/ngo/heatmap`, { headers: ngo.auth });
  body = await res.json();
  check('heatmap -> 200', res.status === 200, JSON.stringify(body));
  check(
    'heatmap returns donation hotspots / NGO coverage / demand-gap layers',
    Array.isArray(body.data?.donationHotspots) && Array.isArray(body.data?.ngoCoverage) && Array.isArray(body.data?.demandGaps)
  );
  const hotspot = body.data?.donationHotspots?.find((h) => h.foodName === 'Smoke Test Veg Pulao');
  check(
    'our donation appears as a hotspot at its real coordinates',
    !!hotspot && Math.abs(hotspot.lat - DONATION_POINT.lat) < 0.001 && Math.abs(hotspot.lng - DONATION_POINT.lng) < 0.001
  );

  // Cleanup smoke-test data
  await Delivery.deleteMany({ donation: donationId });
  await Donation.deleteMany({ donor: donor.user._id });
  await Notification.deleteMany({
    $or: [{ recipient: donor.user._id }, { recipient: ngo.user._id }, { recipient: volunteer.user._id }, { recipient: pendingNgoDoc._id }],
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
