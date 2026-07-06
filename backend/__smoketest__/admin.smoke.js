/* eslint-disable no-console */
// Module 6 Admin Smoke Test
// Exercises every /api/admin/* endpoint against a live local server + MongoDB.
// Run with: node __smoketest__/admin.smoke.js
//
// Note: test users are created directly in MongoDB (bypassing the rate-limited
// auth endpoints). The auth flow itself was tested thoroughly in Module 1.
//
// Sequence:
//   1. Admin token mint (direct DB + JWT)
//   2. Provision test accounts (direct DB insert)
//   3. RBAC gates (donor/ngo/volunteer cannot access /admin/*)
//   4. Overview dashboard
//   5. User management (list / get / edit / suspend / activate / role / delete)
//   6. NGO management (list / approve / reject / verify / suspend)
//   7. Volunteer management (list / track)
//   8. Donation monitoring
//   9. Delivery monitoring
//  10. Live map
//  11. AI analytics
//  12. Audit logs
//  13. System health
//  14. Report exports (CSV + PDF for all 4 types)
//  15. Audit log side-effects (verify actions were recorded)
//  16. Cleanup

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { signAccessToken } = require('../utils/tokenUtils');

const PORT = process.env.PORT || 5000;
const BASE = `http://127.0.0.1:${PORT}/api`;

let pass = 0;
let fail = 0;

const check = (label, condition, extra = '') => {
  if (condition) {
    pass += 1;
    console.log(`  PASS  ${label}`);
  } else {
    fail += 1;
    console.log(`  FAIL  ${label} ${extra ? `— ${extra}` : ''}`);
  }
};

const rand = () => Math.random().toString(36).slice(2, 8);

const get = (path, token) =>
  fetch(`${BASE}${path}`, { headers: { Authorization: `Bearer ${token}` } });

const put = (path, body, token) =>
  fetch(`${BASE}${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });

const patch = (path, body, token) =>
  fetch(`${BASE}${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });

const del = (path, token) =>
  fetch(`${BASE}${path}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });

// Create a user directly in MongoDB and mint a JWT — avoids the rate-limited
// /auth/register + /auth/login endpoints (auth flow tested in Module 1).
const makeUser = async (role, overrides = {}) => {
  const email = `admin_smoke_${role}_${rand()}@smoketest.dev`;
  const passwordHash = await bcrypt.hash('Sm0keTest!Pass', 10);
  const userDoc = await User.create({
    name: `SmokeTest ${role}`,
    email,
    password: passwordHash,
    role,
    isEmailVerified: true,
    approvalStatus: ['ngo', 'volunteer'].includes(role) ? 'approved' : 'not_required',
    ...overrides,
  });
  return { email, id: String(userDoc._id), token: signAccessToken(userDoc) };
};

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smartfood-ai-dev');
  console.log('\n▶  Module 6 — Admin Operations Center Smoke Test\n');

  // -------------------------------------------------------------------------
  // 1. Admin token mint
  // -------------------------------------------------------------------------
  console.log('── 1. Admin token ──');
  const adminDoc = await User.findOne({ role: 'admin' });
  check('Admin account exists in DB', !!adminDoc);
  const adminToken = adminDoc ? signAccessToken(adminDoc) : null;
  check('Admin JWT minted successfully', !!adminToken);

  if (!adminToken) {
    console.log('\nCannot proceed without admin token — aborting.\n');
    await mongoose.disconnect();
    process.exit(1);
  }

  // -------------------------------------------------------------------------
  // 2. Provision test accounts
  // -------------------------------------------------------------------------
  console.log('\n── 2. Provision test accounts ──');
  const donor = await makeUser('donor', { donorProfile: { donorType: 'restaurant', organizationName: 'SmokeRestaurant' } });
  const ngo = await makeUser('ngo', { ngoProfile: { organizationName: 'SmokeNGO', registrationNumber: `NGO${rand()}` } });
  const volunteer = await makeUser('volunteer', { volunteerProfile: { vehicleType: 'bike' } });
  const pendingNgo = await makeUser('ngo', {
    ngoProfile: { organizationName: 'PendingNGO', registrationNumber: `NGO${rand()}` },
    approvalStatus: 'pending',
  });
  check('Test accounts created (donor, ngo, volunteer, pendingNgo)', !!(donor.id && ngo.id && volunteer.id && pendingNgo.id));

  // -------------------------------------------------------------------------
  // 3. RBAC gates
  // -------------------------------------------------------------------------
  console.log('\n── 3. RBAC gates ──');
  for (const [label, token] of [['donor', donor.token], ['ngo', ngo.token], ['volunteer', volunteer.token]]) {
    const res = await get('/admin/overview', token);
    check(`${label} blocked from /admin/overview -> 403`, res.status === 403);
  }
  const unauth = await fetch(`${BASE}/admin/overview`);
  check('Unauthenticated blocked -> 401', unauth.status === 401);

  // -------------------------------------------------------------------------
  // 4. Overview dashboard
  // -------------------------------------------------------------------------
  console.log('\n── 4. Overview dashboard ──');
  const ovRes = await get('/admin/overview', adminToken);
  const ovBody = await ovRes.json();
  check('GET /admin/overview -> 200', ovRes.status === 200, JSON.stringify(ovBody));
  check('overview.totalUsers is number', typeof ovBody.data?.totalUsers === 'number');
  check('overview.activeNgos is number', typeof ovBody.data?.activeNgos === 'number');
  check('overview.activeVolunteers is number', typeof ovBody.data?.activeVolunteers === 'number');
  check('overview.activeDonations is number', typeof ovBody.data?.activeDonations === 'number');
  check('overview.deliveriesToday is number', typeof ovBody.data?.deliveriesToday === 'number');
  check('overview.mealsSaved is number', typeof ovBody.data?.mealsSaved === 'number');
  check('overview.wasteReducedKg is number', typeof ovBody.data?.wasteReducedKg === 'number');
  check('overview.successRate is 0–100', ovBody.data?.successRate >= 0 && ovBody.data?.successRate <= 100);

  // -------------------------------------------------------------------------
  // 5. User management
  // -------------------------------------------------------------------------
  console.log('\n── 5. User management ──');

  const usersRes = await get('/admin/users', adminToken);
  const usersBody = await usersRes.json();
  check('GET /admin/users -> 200', usersRes.status === 200);
  check('users.items is array', Array.isArray(usersBody.data?.items));
  check('users list excludes admin role', (usersBody.data?.items || []).every((u) => u.role !== 'admin'));

  const donorListRes = await get('/admin/users?role=donor', adminToken);
  const donorListBody = await donorListRes.json();
  check('GET /admin/users?role=donor -> 200', donorListRes.status === 200);
  check('role=donor filter shows only donors', (donorListBody.data?.items || []).every((u) => u.role === 'donor'));

  const searchRes = await get('/admin/users?search=SmokeTest', adminToken);
  const searchBody = await searchRes.json();
  check('GET /admin/users?search=SmokeTest -> 200', searchRes.status === 200);
  check('search returns ≥3 test accounts', (searchBody.data?.pagination?.total || 0) >= 3);

  const userByIdRes = await get(`/admin/users/${donor.id}`, adminToken);
  const userByIdBody = await userByIdRes.json();
  check('GET /admin/users/:id -> 200', userByIdRes.status === 200);
  check('GET /admin/users/:id returns correct user', userByIdBody.data?._id === donor.id);

  const updatedName = `Renamed_${rand()}`;
  const editRes = await put(`/admin/users/${donor.id}`, { name: updatedName }, adminToken);
  const editBody = await editRes.json();
  check('PUT /admin/users/:id -> 200', editRes.status === 200, JSON.stringify(editBody));
  check('edit updated name', editBody.data?.name === updatedName);

  const suspendRes = await patch(`/admin/users/${donor.id}/suspend`, { reason: 'Smoke test suspension' }, adminToken);
  const suspendBody = await suspendRes.json();
  check('PATCH /admin/users/:id/suspend -> 200', suspendRes.status === 200, JSON.stringify(suspendBody));
  check('user.isSuspended is true after suspend', suspendBody.data?.isSuspended === true);

  const selfSuspendRes = await patch(`/admin/users/${adminDoc._id}/suspend`, { reason: 'Self-test' }, adminToken);
  check('Self-suspend blocked -> 400', selfSuspendRes.status === 400);

  const activateRes = await patch(`/admin/users/${donor.id}/activate`, {}, adminToken);
  const activateBody = await activateRes.json();
  check('PATCH /admin/users/:id/activate -> 200', activateRes.status === 200);
  check('user.isSuspended is false after activate', activateBody.data?.isSuspended === false);

  const roleRes = await patch(`/admin/users/${donor.id}/role`, { role: 'volunteer' }, adminToken);
  const roleBody = await roleRes.json();
  check('PATCH /admin/users/:id/role -> 200', roleRes.status === 200, JSON.stringify(roleBody));
  check('role changed to volunteer', roleBody.data?.role === 'volunteer');

  const throwaway = await makeUser('donor', { donorProfile: { donorType: 'other', organizationName: 'ThrowawayOrg' } });
  const deleteRes = await del(`/admin/users/${throwaway.id}`, adminToken);
  check('DELETE /admin/users/:id -> 200', deleteRes.status === 200);
  check('deleted user absent from DB', !(await User.findById(throwaway.id)));

  const deleteAdminRes = await del(`/admin/users/${adminDoc._id}`, adminToken);
  check('Deleting admin account blocked -> 400', deleteAdminRes.status === 400);

  // -------------------------------------------------------------------------
  // 6. NGO management
  // -------------------------------------------------------------------------
  console.log('\n── 6. NGO management ──');

  const ngosRes = await get('/admin/ngos', adminToken);
  const ngosBody = await ngosRes.json();
  check('GET /admin/ngos -> 200', ngosRes.status === 200);
  check('ngos.items is array', Array.isArray(ngosBody.data?.items));
  check('each NGO item has capacity field', (ngosBody.data?.items || []).every((n) => n.capacity !== undefined));

  const approveRes = await patch(`/admin/ngos/${pendingNgo.id}/approve`, { note: 'Smoke approval' }, adminToken);
  const approveBody = await approveRes.json();
  check('PATCH /admin/ngos/:id/approve -> 200', approveRes.status === 200, JSON.stringify(approveBody));
  check('NGO approvalStatus is approved', approveBody.data?.approvalStatus === 'approved');

  const rejectTarget = await makeUser('ngo', {
    ngoProfile: { organizationName: 'RejectNGO', registrationNumber: `NGO${rand()}` },
    approvalStatus: 'pending',
  });
  const rejectRes = await patch(`/admin/ngos/${rejectTarget.id}/reject`, { note: 'Smoke rejection' }, adminToken);
  const rejectBody = await rejectRes.json();
  check('PATCH /admin/ngos/:id/reject -> 200', rejectRes.status === 200, JSON.stringify(rejectBody));
  check('NGO approvalStatus is rejected', rejectBody.data?.approvalStatus === 'rejected');

  // Reset ngoProfile.isVerified so the verify endpoint has something to do
  // (verifyNgo marks organisation/registration identity as verified via
  // ngoProfile.isVerified — isEmailVerified is a separate, unrelated flag
  // for the email-confirmation-link flow.)
  await User.findByIdAndUpdate(ngo.id, { 'ngoProfile.isVerified': false });
  const verifyRes = await patch(`/admin/ngos/${ngo.id}/verify`, {}, adminToken);
  const verifyBody = await verifyRes.json();
  check('PATCH /admin/ngos/:id/verify -> 200', verifyRes.status === 200, JSON.stringify(verifyBody));
  check('NGO ngoProfile.isVerified is true', verifyBody.data?.ngoProfile?.isVerified === true);

  const reVerifyRes = await patch(`/admin/ngos/${ngo.id}/verify`, {}, adminToken);
  check('Re-verifying already-verified NGO -> 400', reVerifyRes.status === 400);

  const suspendNgoRes = await patch(`/admin/ngos/${ngo.id}/suspend`, { reason: 'Smoke NGO suspend' }, adminToken);
  check('PATCH /admin/ngos/:id/suspend -> 200', suspendNgoRes.status === 200);

  // -------------------------------------------------------------------------
  // 7. Volunteer management
  // -------------------------------------------------------------------------
  console.log('\n── 7. Volunteer management ──');

  const volsRes = await get('/admin/volunteers', adminToken);
  const volsBody = await volsRes.json();
  check('GET /admin/volunteers -> 200', volsRes.status === 200);
  check('volunteers.items is array', Array.isArray(volsBody.data?.items));
  check('each volunteer has rating field', (volsBody.data?.items || []).every((v) => v.rating !== undefined));
  check('each volunteer has completedDeliveries field', (volsBody.data?.items || []).every((v) => v.completedDeliveries !== undefined));

  const trackRes = await get(`/admin/volunteers/${volunteer.id}/track`, adminToken);
  const trackBody = await trackRes.json();
  check('GET /admin/volunteers/:id/track -> 200', trackRes.status === 200, JSON.stringify(trackBody));
  check('track response has volunteer.id', !!trackBody.data?.volunteer?.id);
  check('track activeDelivery is null (no delivery yet)', trackBody.data?.activeDelivery === null);

  // -------------------------------------------------------------------------
  // 8. Donation monitoring
  // -------------------------------------------------------------------------
  console.log('\n── 8. Donation monitoring ──');

  const donMonRes = await get('/admin/donations', adminToken);
  const donMonBody = await donMonRes.json();
  check('GET /admin/donations -> 200', donMonRes.status === 200);
  check('donations.items is array', Array.isArray(donMonBody.data?.items));
  check('donations has pagination', !!donMonBody.data?.pagination);

  check('GET /admin/donations?status=pending -> 200', (await get('/admin/donations?status=pending', adminToken)).status === 200);
  check('Invalid donation status -> 400', (await get('/admin/donations?status=BADSTATUS', adminToken)).status === 400);

  // -------------------------------------------------------------------------
  // 9. Delivery monitoring
  // -------------------------------------------------------------------------
  console.log('\n── 9. Delivery monitoring ──');

  const delMonRes = await get('/admin/deliveries', adminToken);
  const delMonBody = await delMonRes.json();
  check('GET /admin/deliveries -> 200', delMonRes.status === 200);
  check('deliveries.items is array', Array.isArray(delMonBody.data?.items));
  check('GET /admin/deliveries?status=active -> 200', (await get('/admin/deliveries?status=active', adminToken)).status === 200);

  // -------------------------------------------------------------------------
  // 10. Live map
  // -------------------------------------------------------------------------
  console.log('\n── 10. Live map ──');

  const mapRes = await get('/admin/live-map', adminToken);
  const mapBody = await mapRes.json();
  check('GET /admin/live-map -> 200', mapRes.status === 200);
  check('live-map.donors is array', Array.isArray(mapBody.data?.donors));
  check('live-map.ngos is array', Array.isArray(mapBody.data?.ngos));
  check('live-map.volunteers is array', Array.isArray(mapBody.data?.volunteers));
  check('live-map.activeDeliveries is array', Array.isArray(mapBody.data?.activeDeliveries));
  check('live-map.generatedAt is present', !!mapBody.data?.generatedAt);

  // -------------------------------------------------------------------------
  // 11. AI analytics
  // -------------------------------------------------------------------------
  console.log('\n── 11. AI analytics ──');

  const analyticsRes = await get('/admin/analytics', adminToken);
  const analyticsBody = await analyticsRes.json();
  check('GET /admin/analytics -> 200', analyticsRes.status === 200);
  check('analytics.donationTrends has 6 months', (analyticsBody.data?.donationTrends || []).length === 6);
  check('analytics.demandForecasting present', !!analyticsBody.data?.demandForecasting);
  check('analytics.hungerPrediction present', !!analyticsBody.data?.hungerPrediction);
  check('analytics.deliveryEfficiency present', !!analyticsBody.data?.deliveryEfficiency);
  check('analytics.volunteerPerformance present', !!analyticsBody.data?.volunteerPerformance);
  check('projectedNextMonthMeals >= 0', (analyticsBody.data?.demandForecasting?.projectedNextMonthMeals ?? 0) >= 0);

  // -------------------------------------------------------------------------
  // 12. Audit logs
  // -------------------------------------------------------------------------
  console.log('\n── 12. Audit logs ──');

  const auditRes = await get('/admin/audit-logs', adminToken);
  const auditBody = await auditRes.json();
  check('GET /admin/audit-logs -> 200', auditRes.status === 200);
  check('auditLogs.items is array', Array.isArray(auditBody.data?.items));
  check('auditLogs.pagination present', !!auditBody.data?.pagination);
  check('At least 1 audit log entry exists', (auditBody.data?.pagination?.total || 0) > 0);

  const auditByActionRes = await get('/admin/audit-logs?action=user_suspended', adminToken);
  const auditByActionBody = await auditByActionRes.json();
  check('audit-logs?action=user_suspended -> 200', auditByActionRes.status === 200);
  check('all returned entries match action filter', (auditByActionBody.data?.items || []).every((e) => e.action === 'user_suspended'));

  check('audit-logs?entityType=ngo -> 200', (await get('/admin/audit-logs?entityType=ngo', adminToken)).status === 200);
  check('audit-logs?search=Smoke -> 200', (await get('/admin/audit-logs?search=Smoke', adminToken)).status === 200);

  // -------------------------------------------------------------------------
  // 13. System health
  // -------------------------------------------------------------------------
  console.log('\n── 13. System health ──');

  const healthRes = await get('/admin/system-health', adminToken);
  const healthBody = await healthRes.json();
  check('GET /admin/system-health -> 200', healthRes.status === 200);
  check('mongo.status is connected', healthBody.data?.mongo?.status === 'connected');
  check('api.status is operational', healthBody.data?.api?.status === 'operational');
  check('memory.rssMB > 0', (healthBody.data?.memory?.rssMB || 0) > 0);
  check('cpu.cores >= 1', (healthBody.data?.cpu?.cores || 0) >= 1);
  check('uptimeSeconds > 0', (healthBody.data?.uptimeSeconds || 0) > 0);
  check('systemUsedPercent is 0–100', healthBody.data?.memory?.systemUsedPercent >= 0 && healthBody.data?.memory?.systemUsedPercent <= 100);

  // -------------------------------------------------------------------------
  // 14. Report exports (CSV + PDF for all 4 report types)
  // -------------------------------------------------------------------------
  console.log('\n── 14. Report exports ──');

  for (const type of ['donations', 'deliveries', 'ngos', 'volunteers']) {
    const csvRes = await get(`/admin/reports/export?type=${type}&format=csv`, adminToken);
    check(`${type} CSV -> 200`, csvRes.status === 200);
    check(`${type} CSV Content-Type`, csvRes.headers.get('content-type')?.includes('text/csv'));
    const csvText = await csvRes.text();
    check(`${type} CSV header row present`, csvText.split('\r\n')[0].length > 0);

    const pdfRes = await get(`/admin/reports/export?type=${type}&format=pdf`, adminToken);
    check(`${type} PDF -> 200`, pdfRes.status === 200);
    check(`${type} PDF Content-Type`, pdfRes.headers.get('content-type')?.includes('application/pdf'));
    await pdfRes.arrayBuffer(); // drain the body
  }

  check('Invalid report type -> 400', (await get('/admin/reports/export?type=INVALID&format=csv', adminToken)).status === 400);
  check('Invalid report format -> 400', (await get('/admin/reports/export?type=donations&format=docx', adminToken)).status === 400);

  // -------------------------------------------------------------------------
  // 15. Audit log side-effects — verify key actions were recorded
  // -------------------------------------------------------------------------
  console.log('\n── 15. Audit log side-effects ──');

  const allAuditRes = await get('/admin/audit-logs?limit=100', adminToken);
  const allAuditBody = await allAuditRes.json();
  const recordedActions = new Set((allAuditBody.data?.items || []).map((e) => e.action));

  for (const action of ['user_updated', 'user_suspended', 'user_activated', 'user_deleted', 'user_role_changed', 'ngo_approved', 'ngo_rejected', 'ngo_verified', 'report_exported']) {
    check(`audit log records "${action}"`, recordedActions.has(action));
  }

  // -------------------------------------------------------------------------
  // 16. Cleanup
  // -------------------------------------------------------------------------
  console.log('\n── 16. Cleanup ──');
  const smokeUsers = await User.find({ email: /@smoketest\.dev$/ });
  await User.deleteMany({ email: /@smoketest\.dev$/ });
  await AuditLog.deleteMany({ message: /Smoke/i });
  check(`Removed ${smokeUsers.length} smoke-test accounts`, smokeUsers.length > 0);

  // -------------------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------------------
  console.log(`\n${'─'.repeat(50)}`);
  console.log(`  Results: ${pass} passed, ${fail} failed`);
  if (fail === 0) {
    console.log('  ALL CHECKS PASSED ✓\n');
  } else {
    console.log('  SOME CHECKS FAILED — see FAIL lines above\n');
  }

  await mongoose.disconnect();
  process.exit(fail > 0 ? 1 : 0);
};

run().catch((err) => {
  console.error('Smoke test crashed:', err);
  mongoose.disconnect().catch(() => {});
  process.exit(1);
});
