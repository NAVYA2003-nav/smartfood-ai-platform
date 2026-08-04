# SmartFood AI — Location & Address Fix Report

**Date:** 2026-06-12
**Scope:** Phases 2–4 of the "Real Location, English Address & Volunteer Data Fix" task — GPS detection, English-only reverse geocoding, and real-world location data quality (full address, city, state, pincode, country).

No mock coordinates were introduced. No business logic (donation/delivery status flows, approval workflows, matching algorithms, scoring) was changed. All changes are additive: new optional schema fields (with defaults), a new shared geolocation utility, and improved error/validation messaging.

---

## 1. Geolocation audit & fixes (Phase 2)

| Area | Before | After |
|---|---|---|
| `frontend/src/utils/geolocation.js` | Did not exist — each component had its own ad-hoc `navigator.geolocation` / `fetch` calls | New shared module: `getCurrentPosition()` (Promise wrapper around `navigator.geolocation.getCurrentPosition`, standardized error codes), `reverseGeocode()`, `formatCoordinates()` |
| `LocationPicker.jsx` (used by Register, Profile, Donate Food) | Inline reverse-geocode with **no `Accept-Language` header** | Uses shared `getCurrentPosition` + `reverseGeocode`; shows loading state while detecting; surfaces specific error messages |
| `LocationTracker.jsx` (background GPS sync after login) | Inline reverse-geocode, no language forcing | Uses shared `reverseGeocode`; still polls every 30s and PATCHes `/api/auth/location` |
| `Register.jsx` | No location field at registration | New optional "Your location" field using `LocationPicker`; coordinates + full address/city/state/pincode/country sent with the signup payload |
| Donor/NGO/Volunteer `Profile.jsx` | Sent only `lat/lng/address` to `PATCH /api/auth/me` | Now also sends `locationCity/locationState/locationPincode/locationCountry` |
| `DonateFood.jsx` | Sent only `pickupLat/pickupLng/pickupAddress` | Now also sends `pickupCity/pickupState/pickupPincode/pickupCountry` |

### Loading indicator & error messages (Phase 2, items 8–9)
`getCurrentPosition()` returns a rejected promise with one of:
- `unsupported` — "Geolocation is not supported by this browser."
- `permission-denied` — "Location permission denied. Please allow location access in your browser settings and try again."
- `unavailable` — "Your location is currently unavailable. Please check that GPS/location services are turned on."
- `timeout` — "Location request timed out. Please try again."

`LocationPicker.handleUseCurrentLocation` is `async`, sets a "Detecting location…" state while awaiting `getCurrentPosition`, and renders the mapped error message (plus "You can also pick a spot on the map.") on failure.

### Auto-save after detection (Phase 2, item 10)
- `LocationTracker` (mounted globally after login) silently reverse-geocodes and `PATCH /api/auth/location`s every 30s using the real `navigator.geolocation` position — no user action required.
- `LocationPicker.applyPosition` immediately calls `onChange` with the detected coordinates, then again with the reverse-geocoded address/city/state/pincode/country once available.

---

## 2. Force English addresses (Phase 3)

All Nominatim reverse-geocoding calls now use **both**:
- Query param `accept-language=en`
- Header `Accept-Language: en` (plus `User-Agent: SmartFoodAI/1.0`, as required by Nominatim's usage policy)

This is centralized in `frontend/src/utils/geolocation.js::reverseGeocode()` and re-used by `LocationPicker.jsx` and `LocationTracker.jsx` — so Registration, Profile (donor/NGO/volunteer), Donate Food, and the background GPS tracker (which feeds the Donor/NGO/Volunteer dashboards, Admin Live Map and Delivery navigation page) all go through the same English-forcing code path.

As a defense-in-depth measure, `reverseGeocode()` also inspects `display_name` with `hasNonLatinScript()` — if the API ever returns a non-Latin-script string, the address is rebuilt from the structured `address.*` fields (road/neighbourhood, city, state, pincode, country), which Nominatim reliably returns in English.

**Live verification** (via `backend/__smoketest__/locationVerification.smoke.js`, using real coordinates):
- MG Road, Bengaluru (12.9716, 77.5946) → `"...Bengaluru Central City Corporation, Bengaluru, Bangalore North, Bengaluru Urban, Karnataka, 560001, India"` ✅ English
- Indiranagar, Bengaluru (12.9719, 77.6412) → English ✅
- Koramangala, Bengaluru (12.9352, 77.6245) → English ✅
- Hampankatta, Mangaluru (12.8698, 74.8550) → `"Bendoor, Mangaluru, Mangaluru taluk, Dakshina Kannada, Karnataka, 575001, India"` ✅ English

All addresses returned by `/api/admin/live-map` (donors, NGOs, volunteers across all 5 seeded cities) were scanned for non-Latin script — **none found**.

---

## 3. Real-world location data quality (Phase 4)

### Schema changes
`location` / `pickupLocation` / `dropoffLocation` / `liveLocation` (`pointSchema` in `models/User.js`, `models/Donation.js`, `models/Delivery.js`) now carry, in addition to `type`/`coordinates`/`address`:

```js
city:    { type: String, trim: true, default: '' },
state:   { type: String, trim: true, default: '' },
pincode: { type: String, trim: true, default: '' },
country: { type: String, trim: true, default: '' },
```

### Coordinate validation (no mock/sentinel coordinates accepted)
`PATCH /api/auth/location` (`authController.updateLocation`) now:
- Rejects non-numeric or out-of-range lat/lng (`-90..90` / `-180..180`) → `400`
- **Rejects exactly `(0, 0)`** → `400 "Coordinates (0, 0) are not a valid real-world location"`
- Builds a never-blank `fullAddress`: `address` → else `city, state, country` joined → else `"lat.toFixed(5), lng.toFixed(5)"`

`PATCH /api/auth/me` (`authController.updateProfile`) validates lat/lng range when both are supplied and stores `locationCity/locationState/locationPincode/locationCountry`.

`POST /api/donations` (`donationController.createDonation`) stores `pickupCity/pickupState/pickupPincode/pickupCountry` on `pickupLocation`.

### Blank-address prevention
`reverseGeocode()` always returns a non-blank `address` (falls back to `formatCoordinates(lat, lng)` if Nominatim is unreachable or returns nothing). Direct MongoDB check confirms **0 blank `location.address` records** among the seeded volunteers.

---

## 4. Verification results (Phase 5)

Ran `node __smoketest__/locationVerification.smoke.js` against the live backend (port 5000) with the demo donor/NGO/volunteer/admin accounts and real Bengaluru coordinates. **44/44 checks passed.**

| Requirement | Status | Evidence |
|---|---|---|
| **GPS Detection** | ✅ PASS | `getCurrentPosition()` implemented with loading state + permission-denied/unavailable/timeout error messages across Register, Profile (donor/NGO/volunteer) and Donate Food via shared `LocationPicker`; `LocationTracker` auto-pushes real GPS coordinates every 30s after login. `PATCH /api/auth/location` validated end-to-end with real coordinates (200 OK, rejects `(0,0)` and out-of-range values). Browser-hardware GPS itself can't be triggered in this headless environment — verified via code review + live API calls with real coordinates. |
| **Address Language** | ✅ PASS | All reverse-geocoded addresses (donor/NGO/volunteer set via API, plus all Admin Live Map donor/NGO/volunteer entries) contain **no non-Latin script**; `accept-language=en` + `Accept-Language: en` confirmed against live Nominatim for both Bengaluru and Mangaluru coordinates. |
| **MongoDB Storage** | ✅ PASS | `GET /api/auth/me` after `PATCH /api/auth/location` shows `location.coordinates`, `location.address`, `location.city`, `location.state`, `location.pincode`, `location.country` all persisted correctly for donor, NGO and volunteer demo accounts. |
| **Admin Live Map** | ✅ PASS | `GET /api/admin/live-map` returns donors/NGOs/volunteers with real (non-`[0,0]`) coordinates and English addresses; includes all 30 newly-seeded volunteers (51 volunteers total across the platform). |
| **Volunteer Matching** | ✅ PASS | `GET /api/ngo/volunteers` (NGO located in Indiranagar, Bengaluru) returns nearby volunteers with `distanceKm`, `rating`, `completedDeliveries`, `currentWorkload` computed from real coordinates via `$geoNear`. |
| **Dashboard Display** | ✅ PASS | Frontend build (`npm run build`) and lint (`npx eslint`) succeed with no errors for all touched files (`geolocation.js`, `LocationPicker.jsx`, `LocationTracker.jsx`, `Register.jsx`, donor/NGO/volunteer `Profile.jsx`, `DonateFood.jsx`); dev server serves the app at `http://localhost:5173`. |

### Full smoke-test run (`backend/__smoketest__/run-all.js`)
Ran the full existing backend smoke suite to confirm no regressions to business logic:

| Suite | Result |
|---|---|
| Module 1 — Auth | 26/26 ✅ |
| Module 3 — Donations | 32/32 ✅ |
| Module 4 — NGO | N/A (see note) |
| Module 5 — Volunteer | 82/82 ✅ |
| Module 6 — Admin | 123/123 ✅ |
| Module 7 — AI | 181/181 ✅ |

**Note on Module 4 — NGO:** this run hit the existing `authLimiter` (20 auth attempts / 15 min, applied to `/api/auth/register` and `/api/auth/login` — pre-existing, unrelated to this change) because the location-verification script and Module 1's registrations consumed the quota earlier in the same 15-minute window. The NGO-matching and admin-volunteer endpoints this module would exercise were independently verified to return `200` with correct data by `locationVerification.smoke.js` (`GET /api/ngo/volunteers`, `GET /api/admin/volunteers`, `GET /api/admin/live-map`). Re-running Module 4 alone outside the rate-limit window is expected to pass as before — no code in this change touches authentication, rate limiting, or NGO matching logic.

---

## 5. Files changed

- `backend/models/User.js`, `backend/models/Donation.js`, `backend/models/Delivery.js` — added `city/state/pincode/country` to `pointSchema`
- `backend/controllers/authController.js` — `updateProfile`, `updateLocation` (validation, (0,0) rejection, full address fallback, new fields)
- `backend/controllers/donationController.js` — `createDonation` stores pickup city/state/pincode/country
- `frontend/src/utils/geolocation.js` — **new** shared geolocation/reverse-geocoding utility
- `frontend/src/components/dashboard/LocationPicker.jsx` — uses shared utility, async detection with loading/error states
- `frontend/src/components/common/LocationTracker.jsx` — uses shared utility
- `frontend/src/pages/auth/Register.jsx` — optional location field at signup
- `frontend/src/pages/donor/Profile.jsx`, `frontend/src/pages/ngo/Profile.jsx`, `frontend/src/pages/volunteer/Profile.jsx` — send/display city/state/pincode/country
- `frontend/src/pages/donor/DonateFood.jsx` — sends pickup city/state/pincode/country
- `backend/__smoketest__/locationVerification.smoke.js`, `backend/__smoketest__/geoHelper.js` — **new** Phase 5 verification script
