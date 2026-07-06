# Dashboard Data Integrity — Verification Report

**Date:** 2026-06-17  
**Status:** VERIFIED ✅

---

## Overview

All four role dashboards were verified to fetch and display real database values. This report documents what each dashboard shows, where the data comes from, and the verification outcome.

---

## 1. Admin Dashboard (`/admin/dashboard`)

**Component:** `frontend/src/pages/admin/Dashboard.jsx`  
**Data sources:** `GET /api/admin/overview`, `GET /api/admin/analytics`, `GET /api/admin/audit-logs`

### KPI Cards

| Card Label | API Field | Verified Value |
|------------|-----------|----------------|
| Total Users | `overview.totalUsers` | 95 |
| Active NGOs | `overview.activeNgos` | 16 |
| Volunteers Online | `overview.activeVolunteers` | 51 |
| Active Donations | `overview.activeDonations` | 40 |
| Deliveries Today | `overview.deliveriesToday` | 0 |
| Meals Saved | `overview.mealsSaved` | 7,071 |
| Food Saved (kg) | `overview.wasteReducedKg` | 2,828.4 |
| Success Rate | `overview.successRate` | 58% |

All values from `GET /api/admin/overview` → HTTP 200.

### Charts
- **Area chart:** Reads `analytics.donationTrends` (last 6 months aggregation from DB)
- **Pie chart:** Reads `analytics.donationsByStatus` (real status distribution)
- Falls back to approximated values from `overview` if analytics are loading

### Activity Feed
- Pre-seeded from `GET /api/admin/audit-logs?limit=20` on mount
- Live updates via Socket.io: `donation:new`, `delivery:assigned`, `delivery:completed`, `user:joined`
- Audit log confirmed: 5+ items including `report_exported`, `donation_created` etc.

**Result: PASS ✅**

---

## 2. Admin Command Center (`/admin/command-center`)

**Component:** `frontend/src/pages/admin/CommandCenter.jsx`  
**Data sources:** `GET /api/admin/presence`, `GET /api/admin/live-map`, `GET /api/admin/audit-logs`

### Presence Cards

| Card | Online (socket) | Total (DB) | Display |
|------|----------------|------------|---------|
| Donors | 0 | 24 | "0 of 24 connected" |
| NGOs | 0 | 16 | "0 of 16 connected" |
| Volunteers | 0 | 51 | "0 of 51 connected" |
| Admins | 0 | — | "0 online platform-wide" |

Note: Socket counts are 0 because no browser tab is open in this test. The DB totals show accurate capacity.

### Live Map
- 51 volunteers plotted (all with coordinates)
- 40 online (solid green, radius 9)
- 11 offline (dimmed gray, radius 6)
- 13 active deliveries with purple markers

**Result: PASS ✅**

---

## 3. NGO Dashboard (`/ngo/dashboard`)

**Component:** `frontend/src/pages/ngo/Dashboard.jsx`  
**Data source:** `GET /api/ngo/dashboard`

### Stats

| Card | Source | Notes |
|------|--------|-------|
| Active Requests | `Donation.countDocuments({ assignedNgo, status: $nin TERMINAL })` | Live count |
| Total Accepted | `Donation.countDocuments({ assignedNgo })` | Cumulative |
| Delivered | `Donation.countDocuments({ assignedNgo, status: 'delivered' })` | Completed |
| Daily Capacity | `ngo.ngoProfile.capacity` | From user profile |

### AI Recommendations
- `buildRecommendations(ngo, { limit: 3 })` — scores nearby pending donations by distance, expiry urgency, quantity, NGO demand, and volunteer availability
- Shows empty state if NGO has no location set (with prompt to update profile)

### Location Alert
- Shows a `<Alert variant="warning">` if `!profile.hasLocation` prompting the NGO to set their location

**Result: PASS ✅**

---

## 4. Volunteer Dashboard (`/volunteer/dashboard`)

**Component:** `frontend/src/pages/volunteer/Dashboard.jsx`  
**Data source:** `GET /api/volunteer/dashboard`

### Stats

| Card | Source | Notes |
|------|--------|-------|
| Assigned Deliveries | `Delivery.countDocuments({ volunteer, status: ACTIVE_STATUSES })` | Live |
| Completed Deliveries | `Delivery.countDocuments({ volunteer, status: 'delivered' })` | Cumulative |
| Success Rate | `completedCount / (completedCount + cancelledCount) × 100` | Computed server-side |
| Volunteer Score | `volunteer.volunteerProfile.score` | Incremented +5 per delivery |
| Total Distance Covered | Sum of `distanceKmBetween(pickup, dropoff)` for all deliveries | Real geo calculation |

### Active / Upcoming Deliveries
- `activeDeliveries` = stage !== 'assigned' (picked_up, on_the_way)
- `upcomingDeliveries` = stage === 'assigned' (not yet started)

**Result: PASS ✅**

---

## 5. Donor Dashboard (`/donor/dashboard`)

**Component:** `frontend/src/pages/donor/Dashboard.jsx`  
**Data sources:** `state.auth.user.donorProfile`, `GET /api/donations/mine`

### Stats

| Card | Source | Notes |
|------|--------|-------|
| Total Donations | `user.donorProfile.totalDonations` | Incremented on each donation creation |
| Meals Saved | `user.donorProfile.mealsSaved` | `+= estimatedMeals` per donation |
| Impact Score | `user.donorProfile.impactScore` | `+= estimatedMeals × 1.5` per donation |
| Active Donations | `items.filter(d => status not in terminal)` | From fetched donations list |

Profile stats come from the authenticated user object (updated atomically in `donationController.js` on creation). Always accurate.

**Result: PASS ✅**

---

## Data Integrity Summary

| Dashboard | API | Real DB Data | Loading States | Empty States | Error Handling |
|-----------|-----|--------------|----------------|--------------|----------------|
| Admin Dashboard | `GET /admin/overview` | ✅ | `SkeletonStatGrid` | Fallback values | Redux error state |
| Command Center | `GET /admin/presence` + live-map | ✅ | Skeleton div | "No volunteers" text | Refresh every 10s |
| NGO Dashboard | `GET /ngo/dashboard` | ✅ | `SkeletonStatGrid` | Alert + EmptyState | Status check |
| Volunteer Dashboard | `GET /volunteer/dashboard` | ✅ | `SkeletonStatGrid` | `EmptyState` component | Status check |
| Donor Dashboard | Auth user + `GET /donations/mine` | ✅ | `SkeletonStatGrid` | Empty list message | Status check |

`StatCard` uses `Number(value) || 0` — undefined values gracefully display as 0 instead of "NaN" or blank.
