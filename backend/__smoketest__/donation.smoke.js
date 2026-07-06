/* eslint-disable no-console */
// One-off smoke test for the Module 3 donor APIs — run with: node __smoketest__/donation.smoke.js
// Exercises register -> verify -> login -> donations CRUD -> stats -> notifications -> profile against a running server.

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Notification = require('../models/Notification');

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

async function run() {
  await mongoose.connect(process.env.MONGO_URI);

  const donorEmail = `donor_${rand()}@smoketest.dev`;
  const password = 'Sm0keTest!Pass';

  console.log('\n--- 1. Register + verify + login donor ---');
  let res = await fetch(`${BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Smoke Donor',
      email: donorEmail,
      password,
      role: 'donor',
      organizationName: 'Smoke Kitchen',
      donorType: 'restaurant',
    }),
  });
  check('register donor -> 201', res.status === 201);

  const donorDoc = await User.findOne({ email: donorEmail });
  donorDoc.isEmailVerified = true;
  await donorDoc.save({ validateBeforeSave: false });

  res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: donorEmail, password }),
  });
  let body = await res.json();
  check('login -> 200', res.status === 200, JSON.stringify(body));
  const accessToken = body.accessToken;
  const auth = { Authorization: `Bearer ${accessToken}` };

  console.log('\n--- 2. POST /api/donations (multipart, with image) ---');
  const form = new FormData();
  form.append('foodName', 'Smoke Test Biryani');
  form.append('quantityValue', '20');
  form.append('quantityUnit', 'plates');
  form.append('category', 'cooked_meals');
  form.append('foodType', 'veg');
  form.append('description', 'Freshly cooked, packed an hour ago');
  form.append('expiryTime', inHours(5));
  form.append('pickupLat', '12.9716');
  form.append('pickupLng', '77.5946');
  form.append('pickupAddress', 'MG Road, Bengaluru');
  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgAAAAAgABc3UBGAAAAABJRU5ErkJggg==',
    'base64'
  );
  form.append('images', new Blob([pngBytes], { type: 'image/png' }), 'smoke.png');

  res = await fetch(`${BASE}/donations`, { method: 'POST', headers: auth, body: form });
  body = await res.json();
  check('create donation -> 201', res.status === 201, JSON.stringify(body));
  check('donation has GeoJSON pickupLocation', body.data?.donation?.pickupLocation?.type === 'Point', JSON.stringify(body.data?.donation?.pickupLocation));
  const imageUrl = body.data?.donation?.images?.[0]?.url || '';
  const isCloudinaryUrl = /^https:\/\/res\.cloudinary\.com\//.test(imageUrl);
  const isLocalUrl = /^\/uploads\/donations\//.test(imageUrl);
  check('donation has uploaded image url', isCloudinaryUrl || isLocalUrl, JSON.stringify(body.data?.donation?.images));
  check('donation status defaults to pending', body.data?.donation?.status === 'pending');
  const donationId = body.data?.donation?._id;

  console.log('\n--- 3. Uploaded image is statically served ---');
  // Cloudinary URLs are already absolute (served from the CDN); local-fallback
  // URLs are relative paths served by this API instance.
  res = await fetch(isCloudinaryUrl ? imageUrl : `http://127.0.0.1:${process.env.PORT || 5000}${imageUrl}`);
  check('uploaded image served -> 200', res.status === 200);

  console.log('\n--- 4. Validation rejects a bad payload (missing required fields) ---');
  const badForm = new FormData();
  badForm.append('foodName', 'Bad');
  res = await fetch(`${BASE}/donations`, { method: 'POST', headers: auth, body: badForm });
  check('create donation missing fields -> 400', res.status === 400);

  console.log('\n--- 5. GET /api/donations (paginated list) ---');
  res = await fetch(`${BASE}/donations?page=1&limit=5`, { headers: auth });
  body = await res.json();
  check('list donations -> 200', res.status === 200);
  check('list returns the created donation', body.data?.donations?.some((d) => d._id === donationId));
  check('list returns pagination', typeof body.data?.pagination?.total === 'number');

  console.log('\n--- 6. GET /api/donations/:id ---');
  res = await fetch(`${BASE}/donations/${donationId}`, { headers: auth });
  body = await res.json();
  check('get donation by id -> 200', res.status === 200);
  check('get donation returns statusHistory', Array.isArray(body.data?.donation?.statusHistory) && body.data.donation.statusHistory.length >= 1);

  console.log('\n--- 7. GET /api/donations/stats ---');
  res = await fetch(`${BASE}/donations/stats`, { headers: auth });
  body = await res.json();
  check('get stats -> 200', res.status === 200, JSON.stringify(body));
  check('stats returns totals.totalDonations >= 1', (body.data?.totals?.totalDonations || 0) >= 1);
  check('stats returns byStatus/byCategory/monthly arrays', Array.isArray(body.data?.byStatus) && Array.isArray(body.data?.byCategory) && Array.isArray(body.data?.monthly));

  console.log('\n--- 8. Donor stats were incremented on the user profile ---');
  const refreshedDonor = await User.findById(donorDoc._id);
  check('donorProfile.totalDonations incremented', refreshedDonor.donorProfile.totalDonations >= 1, String(refreshedDonor.donorProfile.totalDonations));

  console.log('\n--- 9. A notification was created for the new donation ---');
  const notif = await Notification.findOne({ recipient: donorDoc._id, relatedDonation: donationId });
  check('notification persisted for donation', !!notif, 'no notification found');

  console.log('\n--- 10. GET /api/notifications ---');
  res = await fetch(`${BASE}/notifications?page=1&limit=10`, { headers: auth });
  body = await res.json();
  check('list notifications -> 200', res.status === 200, JSON.stringify(body));
  check('notifications include unreadCount', typeof body.data?.unreadCount === 'number');
  const notificationId = body.data?.notifications?.[0]?._id;

  if (notificationId) {
    console.log('\n--- 11. PATCH /api/notifications/:id/read ---');
    res = await fetch(`${BASE}/notifications/${notificationId}/read`, { method: 'PATCH', headers: auth });
    body = await res.json();
    check('mark notification read -> 200', res.status === 200, JSON.stringify(body));
    check('notification now marked isRead', body.data?.notification?.isRead === true);
  }

  console.log('\n--- 12. PATCH /api/notifications/read-all ---');
  res = await fetch(`${BASE}/notifications/read-all`, { method: 'PATCH', headers: auth });
  check('mark all notifications read -> 200', res.status === 200);

  console.log('\n--- 13. PATCH /api/auth/me (profile update) ---');
  res = await fetch(`${BASE}/auth/me`, {
    method: 'PATCH',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Updated Smoke Donor',
      phone: '+919876543210',
      organizationName: 'Smoke Kitchen Updated',
      donorType: 'catering',
      locationLat: 12.9716,
      locationLng: 77.5946,
      locationAddress: 'Updated address, Bengaluru',
    }),
  });
  body = await res.json();
  check('update profile -> 200', res.status === 200, JSON.stringify(body));
  check('profile reflects new name', body.user?.name === 'Updated Smoke Donor');
  check('profile reflects new donorType', body.user?.donorProfile?.donorType === 'catering');
  check('profile reflects new location', body.user?.location?.coordinates?.length === 2);

  console.log('\n--- 14. PATCH /api/donations/:id/cancel ---');
  res = await fetch(`${BASE}/donations/${donationId}/cancel`, {
    method: 'PATCH',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason: 'Smoke test cleanup' }),
  });
  body = await res.json();
  check('cancel donation -> 200', res.status === 200, JSON.stringify(body));
  check('donation status now cancelled', body.data?.donation?.status === 'cancelled');
  check('statusHistory recorded the cancellation', body.data?.donation?.statusHistory?.some((h) => h.status === 'cancelled'));

  console.log('\n--- 15. Cancelling a non-pending donation is rejected ---');
  res = await fetch(`${BASE}/donations/${donationId}/cancel`, { method: 'PATCH', headers: auth });
  check('re-cancel already-cancelled donation -> 400', res.status === 400);

  console.log('\n--- 16. RBAC: donation routes require donor role ---');
  res = await fetch(`${BASE}/donations`, { headers: { Authorization: `Bearer invalid.token.here` } });
  check('donations route rejects invalid token -> 401', res.status === 401);

  // Cleanup smoke-test data
  await Donation.deleteMany({ donor: donorDoc._id });
  await Notification.deleteMany({ recipient: donorDoc._id });
  await User.deleteMany({ email: { $regex: /@smoketest\.dev$/ } });

  console.log(`\n=== RESULT: ${pass} passed, ${fail} failed ===\n`);
  await mongoose.disconnect();
  process.exit(fail > 0 ? 1 : 0);
}

run().catch(async (err) => {
  console.error('Smoke test crashed:', err);
  try { await mongoose.disconnect(); } catch (_) { /* noop */ }
  process.exit(1);
});
