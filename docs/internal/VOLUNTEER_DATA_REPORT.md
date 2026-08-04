# SmartFood AI — Volunteer Data Report

**Date:** 2026-06-12
**Scope:** Phase 1 of the "Real Location, English Address & Volunteer Data Fix" task — realistic volunteer seed data.

No placeholder volunteers ("Test Volunteer 1, 2, 3") were added. All changes are additive (new seed script + `package.json` entry) — no existing business logic was modified.

---

## 1. What was added

**New file:** `backend/utils/seedVolunteers.js` (idempotent — safe to re-run, skips existing emails)
**New script:** `npm run seed:volunteers` (added to `backend/package.json`)

30 new volunteer accounts were created with:

| Field | Detail |
|---|---|
| Name | Real Indian (Karnataka-region) names — e.g. Arjun Reddy, Sneha Kulkarni, Vikram Hegde, Anjali Desai, Rohan Gowda, Pooja Bhat, Karthik Acharya, Lakshmi Iyengar, Meghana Joshi, Shilpa Bhandary, Ananya Prabhu, Yogesh Kulkarni, Abhishek Hegde, Sowmya Gowda, etc. (30 total, no numbered placeholders) |
| Email | `<first.last>.<city>@seed.smartfoodai.com` |
| Password | `Seed@1234` |
| Phone | Real-format Indian mobile numbers `+9198765000XX` |
| Location | Real locality-level coordinates + full address string `"<Locality>, <City>, Karnataka, <Pincode>, India"`, plus structured `city/state/pincode/country` |
| Vehicle type | Randomly assigned from `bike / car / van / on_foot / other` |
| Availability | `volunteerProfile.isAvailable` — ~80% `true` |
| Rating | `volunteerProfile.rating` — 3.5–5.0 |
| Completed deliveries | `volunteerProfile.completedDeliveries` — 5–200 |
| Profile image | `avatar.url = https://i.pravatar.cc/300?img=N` (placeholder photo service) |
| Approval / activity | `approvalStatus: 'approved'`, `isActive: true`, `isEmailVerified: true` |

## 2. Geographic distribution

| City | Localities used | Volunteers |
|---|---|---|
| Bengaluru | MG Road, Indiranagar, Koramangala, Whitefield, Jayanagar, Yelahanka | 6 |
| Mysuru | Saraswathipuram, Vijayanagar, Gokulam, Jayalakshmipuram, Kuvempunagar, Hebbal | 6 |
| Mangaluru | Hampankatta, Kadri, Surathkal, Bejai, Kankanady, Mangaladevi | 6 |
| Hubballi | Vidyanagar, Gokul Road, Keshwapur, Old Hubli, Navanagar, Unkal | 6 |
| Belagavi | Tilakwadi, Camp, Shahapur, Vadgaon, Khasbag, Angol | 6 |

Each city/locality pairing uses real-world coordinates (verified against OpenStreetMap).

## 3. Verification results

Ran `node __smoketest__/locationVerification.smoke.js` (44/44 checks passed) plus direct MongoDB queries:

| Requirement | Status | Evidence |
|---|---|---|
| **GPS Detection** | N/A for seed data (server-side records) | Seeded volunteers carry valid, real `location.coordinates` — none are `(0,0)`; verified via `GET /api/admin/live-map`. |
| **Address Language** | ✅ PASS | All 30 seeded addresses (e.g. `"MG Road, Bengaluru, Karnataka, 560001, India"`) are plain English/ASCII — scanned with the same non-Latin-script detector used by the frontend; 0 matches. |
| **MongoDB Storage** | ✅ PASS | `User.aggregate` by `location.city` confirms all 5 target cities present (6 volunteers each); 0 blank `location.address` records. Total volunteers in DB: **51** (30 newly seeded + 21 pre-existing from `seedRichData.js`). |
| **Admin Live Map** | ✅ PASS | `GET /api/admin/live-map` → `volunteers[]` includes all 30 new volunteers with real coordinates, `vehicleType`, `isAvailable`. |
| **Volunteer Matching** | ✅ PASS | `GET /api/ngo/volunteers` (NGO at Indiranagar, Bengaluru) returns nearby volunteers via `$geoNear` with `distanceKm`, `rating`, `completedDeliveries`, `currentWorkload`. The 6 new Bengaluru volunteers (MG Road/Indiranagar/Koramangala/Whitefield/Jayanagar/Yelahanka) fall within the matching radius and appear in results alongside pre-existing Bengaluru volunteers. |
| **Dashboard Display** | ✅ PASS | `GET /api/admin/volunteers?limit=100` returns all 30 new volunteers (filtered by `*.{city}@seed.smartfoodai.com` email pattern) each with `phone`, `volunteerProfile.vehicleType`, `volunteerProfile.rating`, `volunteerProfile.completedDeliveries`, `avatar.url`, `approvalStatus: 'approved'`, `isActive: true` — i.e. ready for Admin Volunteer Management, and (via the same `location`/`volunteerProfile` fields) the Volunteer Dashboard and NGO matching UI. |

## 4. Geographic coverage note

NGO accounts seeded by `seedRichData.js` are concentrated in **Bengaluru** (`BLR_LOCATIONS`). As a result, the NGO volunteer-matching endpoint (`$geoNear` within a configurable radius of the NGO's location) will primarily surface Bengaluru-based volunteers — including the 6 new Bengaluru volunteers from this seed plus the pre-existing Bengaluru volunteers. The 24 volunteers in Mysuru, Mangaluru, Hubballi and Belagavi are correctly stored, geolocated, and visible on the Admin Live Map / Volunteer Dashboard / Admin Volunteer Management, but won't currently surface in NGO matching unless an NGO is also located in those cities. This is expected given the existing NGO seed distribution and is **out of scope** for this task (which explicitly covers volunteer data, not NGO seed data) — flagged here for awareness if multi-city NGO coverage is desired later.

## 5. Re-running the seeder

```bash
cd backend
npm run seed:volunteers
```

Idempotent: existing `@seed.smartfoodai.com` emails are skipped (logged as `SKIP`), so it's safe to run again after future schema changes.
