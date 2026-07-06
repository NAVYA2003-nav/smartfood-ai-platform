# SmartFood AI — API Documentation

**Base URL (dev):** `http://localhost:5000/api`
**Base URL (prod):** `https://<your-render-backend>.onrender.com/api`

All authenticated endpoints accept the access token either as an `httpOnly` cookie (set
automatically on login) or as `Authorization: Bearer <accessToken>`. All request/response bodies
are JSON unless noted (file uploads use `multipart/form-data`).

Standard response envelope:
```json
{ "success": true, "message": "...", "data": { } }
```
Errors:
```json
{ "success": false, "message": "...", "errors": [ ] }
```

---

## Health

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | none | Liveness check — `{ success, message, timestamp }` |

---

## Auth — `/api/auth`

| Method | Path | Auth | Rate-limited | Description |
|---|---|---|---|---|
| POST | `/register` | none | ✅ (auth limiter) | Create account (`name, email, password, role, ...`) |
| GET | `/verify-email/:token` | none | — | Verify email via 64-char hex token |
| POST | `/resend-verification` | none | ✅ | Resend verification email |
| POST | `/login` | none | ✅ | Returns `{ user, accessToken, refreshToken }` + sets auth cookies |
| POST | `/refresh` | refresh cookie/body | — | Rotates access+refresh tokens (reuse-detection enforced) |
| POST | `/logout` | required | — | Revokes refresh token, clears cookies |
| GET | `/me` | required | — | Current user profile |
| PATCH | `/location` | required | — | Update GPS coordinates (used by `LocationTracker`, every 30s) |
| PATCH | `/me` | required | — | Update profile fields |
| POST | `/forgot-password` | none | ✅ | Sends password-reset email |
| POST | `/reset-password/:token` | none | ✅ | Sets new password |
| PUT | `/change-password` | required | — | Change password (requires current password) |

**Roles**: `donor`, `ngo`, `volunteer`, `admin`. NGO and Volunteer accounts require admin
approval (`approvalStatus`) before accessing role-specific routes (`requireApproved`).

---

## Donations — `/api/donations` (role: `donor`)

| Method | Path | Description |
|---|---|---|
| POST | `/` | Create a donation. `multipart/form-data` with up to 5 images (Cloudinary or local fallback) |
| GET | `/` | List the donor's donations (paginated, filterable by status) |
| GET | `/stats` | Donor's donation statistics (totals, meals saved, impact score) |
| GET | `/:id` | Donation detail |
| PATCH | `/:id/cancel` | Cancel a pending donation |

---

## NGO — `/api/ngo` (role: `ngo`, requires approval)

| Method | Path | Description |
|---|---|---|
| GET | `/dashboard` | NGO dashboard summary |
| GET | `/available-food` | Browse nearby available donations (geo-filtered, paginated) |
| GET | `/recommendations` | AI-ranked donation recommendations (`limit` 1–20) |
| POST | `/donations/:id/accept` | Accept a donation |
| GET | `/requests` | List the NGO's accepted donation "requests" |
| GET | `/requests/:id` | Request detail |
| GET | `/volunteers` | List volunteers available to the NGO |
| POST | `/requests/:id/assign-volunteer` | Assign a volunteer to a delivery |
| GET | `/analytics` | NGO analytics (received food, beneficiaries, etc.) |
| GET | `/heatmap` | Geo heatmap data of donation activity |

---

## Volunteer — `/api/volunteer` (role: `volunteer`, requires approval)

| Method | Path | Description |
|---|---|---|
| GET | `/dashboard` | Volunteer dashboard summary |
| GET | `/deliveries` | List assigned deliveries (paginated, filterable) |
| GET | `/deliveries/:id` | Delivery detail |
| POST | `/deliveries/:id/accept` | Accept a delivery assignment |
| PATCH | `/deliveries/:id/status` | Update status — `picked_up` \| `on_the_way` \| `delivered` |
| GET | `/history` | Completed delivery history |
| GET | `/analytics` | Volunteer analytics (completed deliveries, rating, rewards) |

---

## Deliveries — `/api/deliveries`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/:id/rate-volunteer` | NGO | NGO rates the volunteer for a completed delivery (`score`, `feedback`) |

---

## Admin — `/api/admin` (role: `admin`)

| Method | Path | Description |
|---|---|---|
| GET | `/overview` | Platform-wide overview metrics |
| GET | `/users` | List/search/filter all users (paginated) |
| GET | `/users/:id` | User detail |
| PUT | `/users/:id` | Update a user |
| PATCH | `/users/:id/suspend` | Suspend a user (`reason`) |
| PATCH | `/users/:id/activate` | Reactivate a suspended user |
| PATCH | `/users/:id/role` | Change a user's role |
| DELETE | `/users/:id` | Delete a user |
| GET | `/ngos` | List/filter NGOs (by approval status) |
| PATCH | `/ngos/:id/approve` | Approve an NGO application |
| PATCH | `/ngos/:id/reject` | Reject an NGO application (`note`) |
| PATCH | `/ngos/:id/suspend` | Suspend an NGO (`reason`) |
| PATCH | `/ngos/:id/verify` | Mark an NGO as verified |
| GET | `/volunteers` | List/filter volunteers |
| GET | `/volunteers/:id/track` | Live GPS track for a volunteer |
| GET | `/donations` | List/filter all donations |
| GET | `/deliveries` | List/filter all deliveries (incl. `active`) |
| GET | `/live-map` | Combined live-map data (donations, deliveries, volunteer positions) |
| GET | `/presence` | Live presence snapshot (Command Center) |
| GET | `/analytics` | Platform AI/usage analytics |
| GET | `/audit-logs` | Paginated admin audit trail |
| GET | `/system-health` | DB/queue/uptime health snapshot |
| GET | `/error-logs` | Paginated captured error logs |
| GET | `/error-logs/summary` | Error-log summary stats |
| GET | `/reports/export` | Export PDF/CSV reports |

---

## AI Center — `/api/ai` (role: `admin`)

| Method | Path | Description |
|---|---|---|
| GET | `/models` | List configured AI models and their status |
| POST | `/models/:modelId/train` | Trigger a (simulated) retraining run |
| GET | `/hunger-predictions` | Stored hunger-prediction results |
| GET | `/demand-forecast` | Demand forecast data |
| GET | `/waste-risk` | Waste-risk scoring per donation/region |
| GET | `/delivery-eta` | Predicted delivery ETAs |
| GET | `/route-optimization` | Optimized volunteer routes |
| POST | `/insights` | Gemini-powered natural-language insights (rule-based fallback if no API key) |

---

## Stats — `/api/stats`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | none (public) | Platform-wide public stats (landing page counters) |

---

## Payments — `/api/payments`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/create-order` | required | Create a Razorpay order for a money donation |
| POST | `/verify` | required | Verify Razorpay payment signature, record `Payment` |
| GET | `/history` | required | User's payment history |
| GET | `/receipt/:paymentId` | required | Download PDF receipt |
| GET | `/admin-stats` | admin | Platform payment statistics |
| POST | `/api/payments/webhook` | Razorpay signature | Webhook (raw body, registered before JSON parser) |

---

## Chat — `/api/chat`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/` | optional | AI chatbot — works for guests and authenticated users |

---

## Certificates & Reports — `/api/certificates`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/donation/:id` | required | PDF donation certificate |
| GET | `/volunteer/:userId` | required | PDF volunteer service certificate |
| GET | `/ngo/:ngoId` | required | PDF NGO impact certificate |
| GET | `/impact-report` | required | Personalized PDF impact report |

---

## Notifications — `/api/notifications`

| Method | Path | Description |
|---|---|---|
| GET | `/` | Paginated notification list (`?unreadOnly=true` filter) |
| PATCH | `/read-all` | Mark all notifications as read |
| PATCH | `/:id/read` | Mark a single notification as read |

---

## Push Notifications — `/api/push`

| Method | Path | Body | Description |
|---|---|---|---|
| POST | `/register` | `{ token, platform: 'expo' \| 'web' }` | Register a device/browser for push (max 10/user) |
| DELETE | `/unregister` | `{ token }` | Remove a push token |

---

## Admin Import — `/api/admin/import` (role: `admin`)

| Method | Path | Description |
|---|---|---|
| GET | `/summary` | Import history summary |
| POST | `/preview` | Upload CSV (`multipart/form-data`) and preview parsed rows |
| POST | `/ngos` | Bulk-import NGO accounts from CSV |
| POST | `/donors` | Bulk-import donor accounts from CSV |

---

## Real-Time Events (Socket.IO)

Clients connect to the backend's Socket.IO server and emit `join(userId, role)` on connect. The
server then emits the following events to the relevant user's room:

| Event | Trigger |
|---|---|
| `donation:new` | A new donation is posted near an NGO |
| `donation:accepted` | A donor's donation is accepted by an NGO |
| `donation:status` | Donation status changes |
| `delivery:assigned` | A volunteer is assigned a delivery |
| `delivery:status` / `delivery:accepted` / `delivery:picked_up` / `delivery:in_transit` / `delivery:completed` | Delivery lifecycle updates |
| `delivery:rated` | NGO rates a volunteer's delivery |

Push notifications (web/mobile) and in-app notification badges both react to these events.
