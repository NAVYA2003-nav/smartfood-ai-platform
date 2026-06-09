/* eslint-disable no-console */
// One-off smoke test for the auth foundation module — run with: node __smoketest__/auth.smoke.js
// Exercises register -> verify -> login -> /me -> refresh -> RBAC -> logout against a running server.

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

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

async function run() {
  await mongoose.connect(process.env.MONGO_URI);

  const donorEmail = `donor_${rand()}@smoketest.dev`;
  const ngoEmail = `ngo_${rand()}@smoketest.dev`;
  const password = 'Sm0keTest!Pass';

  console.log('\n--- 1. Register donor ---');
  let res = await fetch(`${BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Smoke Donor',
      email: donorEmail,
      password,
      role: 'donor',
      organizationName: 'Smoke Test Restaurant',
      donorType: 'restaurant',
      phone: '+919876543210',
    }),
  });
  let body = await res.json();
  check('register donor -> 201', res.status === 201, JSON.stringify(body));
  check('donor approvalStatus = not_required', body.user?.approvalStatus === 'not_required');

  console.log('\n--- 2. Register NGO (requires verification + approval) ---');
  res = await fetch(`${BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Smoke NGO',
      email: ngoEmail,
      password,
      role: 'ngo',
      organizationName: 'Smoke Test NGO',
      registrationNumber: 'NGO-SMOKE-001',
    }),
  });
  body = await res.json();
  check('register ngo -> 201', res.status === 201, JSON.stringify(body));
  check('ngo approvalStatus = pending', body.user?.approvalStatus === 'pending');

  console.log('\n--- 3. Login before email verification should fail ---');
  res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: donorEmail, password }),
  });
  body = await res.json();
  check('login unverified -> 403', res.status === 403, JSON.stringify(body));

  console.log('\n--- 4. Verify donor email directly via stored hashed token ---');
  // Simulate clicking the emailed link by reading the raw token equivalent from DB.
  // We can't recover the raw token (only its hash is stored), so instead mark verified directly
  // and separately validate the verify-email ROUTE behaviour with a manufactured token below.
  const donorDoc = await User.findOne({ email: donorEmail });
  donorDoc.isEmailVerified = true;
  await donorDoc.save({ validateBeforeSave: false });
  check('donor marked verified in DB', donorDoc.isEmailVerified === true);

  console.log('\n--- 5. Verify-email route rejects bad token ---');
  res = await fetch(`${BASE}/auth/verify-email/${'a'.repeat(64)}`);
  body = await res.json();
  check('verify-email bad token -> 400', res.status === 400, JSON.stringify(body));

  console.log('\n--- 6. Login as donor (verified) ---');
  res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: donorEmail, password }),
  });
  body = await res.json();
  const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : (res.headers.raw?.()['set-cookie'] || []);
  check('login verified donor -> 200', res.status === 200, JSON.stringify(body));
  check('login returns accessToken', typeof body.accessToken === 'string' && body.accessToken.length > 10);
  check('login returns refreshToken', typeof body.refreshToken === 'string' && body.refreshToken.length > 10);
  check('login sets httpOnly cookies', setCookies.some((c) => /sf_access_token/.test(c)) && setCookies.some((c) => /sf_refresh_token/.test(c)), JSON.stringify(setCookies));

  const accessToken = body.accessToken;
  const refreshToken = body.refreshToken;
  const cookieHeader = setCookies.map((c) => c.split(';')[0]).join('; ');

  console.log('\n--- 7. GET /me with Bearer token ---');
  res = await fetch(`${BASE}/auth/me`, { headers: { Authorization: `Bearer ${accessToken}` } });
  body = await res.json();
  check('/me with bearer -> 200', res.status === 200, JSON.stringify(body));
  check('/me returns correct email', body.user?.email === donorEmail);
  check('/me does not leak password hash', body.user?.password === undefined);

  console.log('\n--- 8. GET /me with no token should fail ---');
  res = await fetch(`${BASE}/auth/me`);
  body = await res.json();
  check('/me no token -> 401', res.status === 401, JSON.stringify(body));

  console.log('\n--- 9. GET /me with cookie auth ---');
  res = await fetch(`${BASE}/auth/me`, { headers: { Cookie: cookieHeader } });
  body = await res.json();
  check('/me with cookie -> 200', res.status === 200, JSON.stringify(body));

  console.log('\n--- 10. Refresh token rotation ---');
  res = await fetch(`${BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
    body: JSON.stringify({}),
  });
  body = await res.json();
  check('refresh -> 200', res.status === 200, JSON.stringify(body));
  check('refresh issues new accessToken', typeof body.accessToken === 'string' && body.accessToken !== accessToken);

  console.log('\n--- 11. Old refresh token must now be rejected (rotation) ---');
  res = await fetch(`${BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  body = await res.json();
  check('old refresh token rejected -> 401', res.status === 401, JSON.stringify(body));

  console.log('\n--- 12. RBAC: donor cannot act as admin (authorize middleware logic check) ---');
  const { authorize } = require('../middleware/auth');
  let rbacBlocked = false;
  try {
    authorize('admin')({ user: donorDoc }, {}, () => {});
  } catch (err) {
    rbacBlocked = err.statusCode === 403;
  }
  check('authorize("admin") rejects donor role', rbacBlocked === true);

  let rbacAllowed = false;
  authorize('donor', 'admin')({ user: donorDoc }, {}, () => {
    rbacAllowed = true;
  });
  check('authorize("donor","admin") allows donor role', rbacAllowed === true);

  console.log('\n--- 13. NGO login blocked pending approval ---');
  const ngoDoc = await User.findOne({ email: ngoEmail });
  ngoDoc.isEmailVerified = true;
  await ngoDoc.save({ validateBeforeSave: false });
  res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ngoEmail, password }),
  });
  body = await res.json();
  check('pending ngo login -> 403', res.status === 403, JSON.stringify(body));

  console.log('\n--- 14. Forgot password always returns 200 (no user enumeration) ---');
  res = await fetch(`${BASE}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'doesnotexist@smoketest.dev' }),
  });
  check('forgot-password unknown email -> 200', res.status === 200);

  console.log('\n--- 15. Logout clears session ---');
  res = await fetch(`${BASE}/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${body.accessToken || accessToken}`, Cookie: cookieHeader },
  });
  body = await res.json();
  check('logout -> 200', res.status === 200, JSON.stringify(body));

  console.log('\n--- 16. Duplicate registration is rejected ---');
  res = await fetch(`${BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Dup Donor',
      email: donorEmail,
      password,
      role: 'donor',
      organizationName: 'Dup',
      donorType: 'restaurant',
    }),
  });
  body = await res.json();
  check('duplicate email register -> 409', res.status === 409, JSON.stringify(body));

  console.log('\n--- 17. Weak password rejected by validation ---');
  res = await fetch(`${BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Weak Pw',
      email: `weak_${rand()}@smoketest.dev`,
      password: 'weak',
      role: 'donor',
      organizationName: 'Weak',
      donorType: 'restaurant',
    }),
  });
  body = await res.json();
  check('weak password -> 400', res.status === 400, JSON.stringify(body));

  // Cleanup smoke-test users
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
