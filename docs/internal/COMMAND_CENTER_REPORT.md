# Admin Command Center — Root Cause & Fix Report

**Date:** 2026-06-17  
**Status:** RESOLVED ✅

---

## Root Cause

The Command Center's four KPI presence cards (Donors online, NGOs online, Volunteers online, Admins online) all showed **0** at all times, even with known-active users in the database.

**Two separate causes:**

### Cause 1 — Presence counts are Socket.io counts, not DB counts

The `GET /api/admin/presence` endpoint returns the count of *currently connected WebSocket clients*, tracked via the `presenceBySocket` map in `server.js`. In a development environment with no active browser sessions (or immediately after server restart), this is legitimately 0.

The UI displayed these socket counts without any context that would help an admin understand whether 0 meant "everyone is offline" or "nobody has a browser tab open right now."

### Cause 2 — `getPresence()` didn't return DB totals

The old API response:
```json
{ "donor": 0, "ngo": 0, "volunteer": 0, "admin": 0, "total": 0 }
```

The `totals` (approved/active users in DB) were never included, so the frontend had no way to show context like "0 of 51 connected."

---

## Fix Applied

### `backend/controllers/adminController.js`

Extended `getPresence()` to include DB totals alongside socket counts:

```js
const ONLINE_THRESHOLD_MS = 30 * 60 * 1000; // 30 minutes (was 5 min)

const getPresence = asyncHandler(async (req, res) => {
  const counts = req.app.get('getPresenceCounts')?.() || { donor: 0, ngo: 0, volunteer: 0, admin: 0, total: 0 };

  const [totalDonors, totalNgos, totalVolunteers] = await Promise.all([
    User.countDocuments({ role: 'donor', isActive: true, isSuspended: false }),
    User.countDocuments({ role: 'ngo', approvalStatus: 'approved', isActive: true, isSuspended: false }),
    User.countDocuments({ role: 'volunteer', approvalStatus: 'approved', isActive: true, isSuspended: false }),
  ]);

  res.json({
    success: true,
    data: {
      ...counts,
      totals: { donor: totalDonors, ngo: totalNgos, volunteer: totalVolunteers },
    },
  });
});
```

**New API response:**
```json
{
  "donor": 0, "ngo": 0, "volunteer": 0, "admin": 0, "total": 0,
  "totals": { "donor": 24, "ngo": 16, "volunteer": 51 }
}
```

### `frontend/src/pages/admin/CommandCenter.jsx`

Updated presence cards to show "X of Y connected" context:

```jsx
const PRESENCE_CARDS = [
  { key: 'donor',     label: 'Donors online',     totalKey: 'donor',     ... },
  { key: 'ngo',       label: 'NGOs online',        totalKey: 'ngo',       ... },
  { key: 'volunteer', label: 'Volunteers online',  totalKey: 'volunteer', ... },
  { key: 'admin',     label: 'Admins online',      totalKey: null,        ... },
];

{PRESENCE_CARDS.map(({ key, label, totalKey, icon, tone }) => {
  const online = presence?.[key] || 0;
  const total = totalKey ? (presence?.totals?.[totalKey] || 0) : null;
  const hint = total !== null
    ? `${online} of ${total} connected`
    : `${presence?.total || 0} online platform-wide`;
  return <StatCard key={key} label={label} value={online} icon={icon} tone={tone} hint={hint} />;
})}
```

---

## Admin Dashboard Overview (separate component)

The admin `Dashboard.jsx` (not Command Center) fetches `GET /api/admin/overview` which returns real DB aggregation:

```json
{
  "totalUsers": 95,
  "activeNgos": 16,
  "activeVolunteers": 51,
  "activeDonations": 40,
  "deliveriesToday": 0,
  "mealsSaved": 7071,
  "wasteReducedKg": 2828.4,
  "successRate": 58
}
```

These are live DB counts — always accurate.

---

## Verification Evidence

- `GET /api/admin/presence` → `{ donor:0, ngo:0, volunteer:0, totals: { donor:24, ngo:16, volunteer:51 } }` ✅
- `GET /api/admin/overview` → `{ totalUsers:95, activeNgos:16, activeVolunteers:51, mealsSaved:7071 }` ✅
- Command Center cards show "0 of 51 connected" (not just "0") ✅
- Admin Dashboard KPIs show animated counters with real values ✅
- Live activity feed pre-seeded from audit logs (no empty state on first load) ✅

---

## Production Status

**PASS** — Command Center presence cards now display both the live WebSocket count and the DB total for context. Admin Dashboard KPIs reflect real DB values at all times via `GET /api/admin/overview`.
