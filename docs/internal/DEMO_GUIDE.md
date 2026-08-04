# SmartFood AI — Guide Demonstration Checklist

## Database State (seeded 2026-06-27)

| Entity | Count | Target |
|---|---|---|
| Donors | 50 | 50+ ✅ |
| NGOs | 23 | 20+ ✅ |
| Volunteers | 82 | 80+ ✅ |
| Donations | 328 | 300+ ✅ |
| Active deliveries | 27 | live data ✅ |
| Notifications | 500 | quality ✅ |
| AI Models | 5 trained | trained ✅ |
| Audit logs | 300 | history ✅ |

---

## Quick Login Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@demo.com | Demo@1234 |
| Donor | donor@demo.com | Demo@1234 |
| NGO | ngo@demo.com | Demo@1234 |
| Volunteer | volunteer@demo.com | Demo@1234 |

All seed accounts use password: `Seed@1234`

---

## 1. Admin Workflow

**Login:** admin@demo.com / Demo@1234

### Dashboard
- [ ] Open `/admin/dashboard` — shows 157 users, 328 donations, 141 deliveries
- [ ] Live stats cards update in real-time via WebSocket
- [ ] Chart: "Meals saved over 6 months" — continuous bar chart with realistic upward trend

### User Management
- [ ] Go to `/admin/users` — paginated table of all 157 users
- [ ] Filter by role (donor / NGO / volunteer) — each list is populated
- [ ] Approve a pending account — status badge changes instantly
- [ ] Click a user row — view full profile with stats

### NGO Management
- [ ] Go to `/admin/ngos` — lists 23 NGOs, all with `approved` status
- [ ] Verify icon shows green checkmark on verified NGOs
- [ ] Reject flow: shows confirmation modal with `btn-danger` styling

### Donations Overview
- [ ] Go to `/admin/donations` — shows all 328 donations with status filters
- [ ] Filter by `in_transit` or `picked_up` — shows 15–20 active donations
- [ ] Click a donation — full detail with map, status timeline

### Deliveries & Live Map
- [ ] Go to `/admin/deliveries` — 141 total, 27 in active stages
- [ ] Filter by `on_the_way` — 5 live deliveries with coordinates
- [ ] Map shows markers for pickup and dropoff locations across Bengaluru

### AI Models
- [ ] Go to `/admin/ai-models` — 5 models all showing `trained` status
- [ ] Accuracy: Route Optimizer 93.1%, Food Demand Predictor 91.3%
- [ ] Last trained: within the last 14 days
- [ ] Click a model — shows precision/recall/F1/MSE metrics

### Audit Logs
- [ ] Go to `/admin/audit-logs` — 300 logs of admin actions
- [ ] Logs show: approve_user, reject_user, deliver_donation, update_ai_model, system_alert

### Analytics
- [ ] Go to `/admin/analytics` — charts populated with 6 months of data
- [ ] Bar charts, line graphs, pie charts all display correctly with dark tooltips
- [ ] No empty states visible anywhere

---

## 2. Donor Workflow

**Login:** donor@demo.com / Demo@1234  
*(This account has 52 donations in the seed data)*

### Dashboard
- [ ] Open donor dashboard — shows totalDonations, mealsSaved, impactScore cards
- [ ] Recent donations list is non-empty with various statuses

### Browse My Donations
- [ ] Go to `/donor/donations` — paginated list of 52 donations
- [ ] Filter by `delivered` — shows completed donations
- [ ] Filter by `pending` — shows donations awaiting NGO assignment
- [ ] Click any donation — full detail page with:
  - Status timeline (StatusTimeline component)
  - Map with pickup location pin
  - Food details (name, qty, category, type, expiry)
  - Notes and description

### Donate Food
- [ ] Go to `/donor/donate`
- [ ] Form has 3 sections: Food Details / Timing & Instructions / Location & Photos
- [ ] Fill in a test donation:
  - Food name: "Fresh Vegetable Biryani"
  - Quantity: 50 servings
  - Category: Cooked Meals / Veg
  - Expiry: +6 hours
  - Notes: "Ring bell at gate, mention SmartFood AI"
  - Location: pick from map
- [ ] Submit — toast notification appears, redirects to donations list
- [ ] New donation appears at top of list with `pending` status

### Analytics
- [ ] Go to `/donor/analytics` — charts show personal donation trends
- [ ] Meals saved over time bar chart, category breakdown, monthly totals

### Cancel Flow
- [ ] Click a `pending` donation
- [ ] "Cancel this donation" button uses `btn-secondary !text-danger` styling
- [ ] Click → confirm dialog with `btn-danger` "Yes, cancel donation"

---

## 3. NGO Workflow

**Login:** ngo@demo.com / Demo@1234

### Dashboard
- [ ] Shows capacity, beneficiariesServed, foodReceived, mealsDistributed, rating
- [ ] Recent deliveries panel populated with completed and active deliveries

### Available Donations
- [ ] Go to `/ngo/available` — shows pending donations near NGO location
- [ ] Map view: markers across Bengaluru area, clustered by proximity
- [ ] List view: cards with food name, qty, distance, expiry countdown
- [ ] Click "Accept" on a donation — status changes to `ngo_assigned`

### Active Deliveries
- [ ] Go to `/ngo/deliveries` — shows deliveries in all active stages
- [ ] Filter: assigned / picked_up / on_the_way / delivered
- [ ] Live map with volunteer location marker for `on_the_way` deliveries
- [ ] Click a delivery — full detail with volunteer info, timestamps

### Rate a Volunteer
- [ ] On a completed delivery, scroll to rating section
- [ ] 5-star rating widget + text feedback field
- [ ] Submit rating — appears in volunteer's profile

### Analytics
- [ ] `/ngo/analytics` — meals received trends, top donor categories, monthly breakdown

---

## 4. Volunteer Workflow

**Login:** volunteer@demo.com / Demo@1234

### Dashboard
- [ ] Shows completedDeliveries, rating, rewardsPoints, score
- [ ] "Available" toggle is prominent — switch on/off

### Available Pickups
- [ ] Go to `/volunteer/available` — shows donations with `volunteer_assigned` status
- [ ] Map shows pins near volunteer's location
- [ ] Accept a delivery → status moves to `picked_up`

### Active Delivery
- [ ] Go to `/volunteer/deliveries` — shows assigned/active deliveries
- [ ] Click "Start Delivery" → status becomes `on_the_way`
  - Live location begins updating
- [ ] Click "Mark Delivered" → status becomes `delivered`
  - Donor and NGO receive notifications

### Rate the NGO
- [ ] After completing delivery, rate the NGO (1–5 stars)

### Rewards & Certificates
- [ ] Go to `/volunteer/rewards` — points balance, leaderboard position
- [ ] Go to `/certificates` — generate volunteer appreciation certificate
  - Certificate shows name, delivery count, impact, date, QR verification

### Analytics
- [ ] `/volunteer/analytics` — deliveries per month, earnings, average rating

---

## 5. Flutter Mobile App & Download Flow

> A native Flutter Android app exists at `mobile_flutter/` with full source code and a pre-built 58 MB APK. The web app is also a PWA installable on any platform.

### Flutter App — What It Is

| Detail | Value |
|---|---|
| Framework | Flutter (Dart) + Riverpod state management |
| Navigation | go_router with role-based routing |
| Maps | Google Maps Flutter |
| Real-time | Socket.io client |
| APK size | 58 MB |
| Min Android | Android 8.0 (API 26) |
| Source | `mobile_flutter/` |
| Built APK | `mobile_flutter/build/app/outputs/flutter-apk/app-release.apk` |
| Served from | `backend/uploads/app/SmartFoodAI.apk` via `/api/download/apk` |

### Flutter App — Screens Available

| Role | Screens |
|---|---|
| Donor | Dashboard, Donate Food, My Donations, Notifications, Profile |
| NGO | Dashboard, Available Food, Requests, Notifications, Profile |
| Volunteer | Dashboard, My Deliveries, Live Delivery Map, Notifications, Profile |
| Admin | Dashboard, Notifications, Profile |

### APK Download Demo

- [ ] Go to `/download-app` in the web app
- [ ] The page calls `/api/download/info` — detects APK available (58 MB, v1.0.0)
- [ ] "Download APK · 58 MB" button appears (green Smartphone card)
- [ ] Click button → browser downloads `SmartFoodAI.apk` directly from the backend
- [ ] On Android device:
  1. Settings → Security → Enable **"Install from unknown sources"**
  2. Open the downloaded APK
  3. Tap **Install**
  4. Open SmartFood AI → Splash screen → Login
  5. Login with demo credentials → lands on role-appropriate dashboard

### Flutter App Workflow (on device)

**Donor flow:**
- [ ] Login as donor → Donor Dashboard shows donation count and meals saved
- [ ] Tap "Donate Food" → form with food name, qty, category, pickup location
- [ ] Submit → "My Donations" list updates with new `pending` entry

**Volunteer flow:**
- [ ] Login as volunteer → Dashboard shows completed deliveries, rating, points
- [ ] Tap "Deliveries" → list of assigned/active deliveries
- [ ] Tap "Map" → Google Maps with current location + pickup/dropoff markers
- [ ] Update delivery status from the map screen

**NGO flow:**
- [ ] Login as NGO → Dashboard with capacity, meals distributed
- [ ] Tap "Available Food" → list of pending donations nearby
- [ ] Accept a donation → moves to NGO's requests list

### PWA Demo (any platform)

- [ ] Open the app in Chrome on Android → address bar shows install icon (⊕)
- [ ] Tap install → SmartFood AI appears as standalone app on home screen
- [ ] On iPhone: Safari → Share → Add to Home Screen
- [ ] On Desktop: Chrome/Edge → ⊕ in address bar → Install
- [ ] Features offline browsing, push notifications, full-screen mode

---

## 6. Live Real-Time Demo

*Requires two browser windows open simultaneously*

1. Open Admin dashboard in Window 1
2. Open donor@demo.com in Window 2
3. **Window 2:** Submit a new food donation
4. **Window 1:** Stats counter increments live (WebSocket event)
5. **Window 2:** Donation shows `pending` status
6. **Window 1 (Admin):** Accept the donation → assign to an NGO
7. **Window 2:** Notification bell shows new notification → "NGO Accepted Your Donation"
8. Open volunteer@demo.com in Window 3 → "Accept Delivery" → status = `picked_up`
9. **Window 2 (Donor):** Status timeline shows "Volunteer Assigned"
10. Mark delivered → all dashboards update

---

## 7. Impact Page

- [ ] Go to `/impact` (public page, no login required)
- [ ] Shows live database stats: 328 donations, 82 volunteers, 23 NGOs
- [ ] Bar chart: Meals by Food Category — 7 categories with values
- [ ] NGO list sidebar: shows names of active partner NGOs
- [ ] "Live data from database" green indicator visible
- [ ] Bottom CTA: animated counter "328 donations and counting"

---

## 8. Verify All Charts Are Populated

| Dashboard | Chart | Status |
|---|---|---|
| Admin | Donations over 6 months | ✅ 180 days of data |
| Admin | Meals saved trend | ✅ aggregate from deliveries |
| Admin | Status distribution pie | ✅ all 8 statuses present |
| Donor | My donations over time | ✅ 52 donations for demo account |
| Donor | Category breakdown | ✅ all 7 categories |
| NGO | Food received monthly | ✅ updated from aggregation |
| NGO | Volunteer ratings | ✅ 50 rated deliveries |
| Volunteer | Deliveries completed | ✅ completedDeliveries updated |
| Impact | Meals by category | ✅ topCategories from API |

---

## Key URLs

| Page | URL |
|---|---|
| Home | http://localhost:5173 |
| Impact | http://localhost:5173/impact |
| Login | http://localhost:5173/login |
| Register | http://localhost:5173/register |
| Download App | http://localhost:5173/download-app |
| Donate Money | http://localhost:5173/donate-money |
| Certificates | http://localhost:5173/certificates |
| Admin Dashboard | http://localhost:5173/admin/dashboard |
| Donor Dashboard | http://localhost:5173/donor/dashboard |
| NGO Dashboard | http://localhost:5173/ngo/dashboard |
| Volunteer Dashboard | http://localhost:5173/volunteer/dashboard |

---

## Starting the Application

```bash
# Terminal 1 — Backend
cd SmartFoodAI/backend
npm run dev

# Terminal 2 — Frontend
cd SmartFoodAI/frontend
npm run dev
```

Both must be running. MongoDB must be running on port 27017.
