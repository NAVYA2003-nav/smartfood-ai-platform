# SmartFood AI — Architecture

## 1. High-Level Architecture

```
                    ┌─────────────────────┐
                    │   Browsers / PWA     │
                    │  (React + Vite SPA)  │
                    └──────────┬───────────┘
                               │ HTTPS (REST + Socket.IO)
                               │
                    ┌──────────▼───────────┐        ┌──────────────────┐
                    │   Express API Server  │◄──────►│  MongoDB Atlas    │
                    │  (Node.js, Socket.IO)│        │  (Mongoose ODM)   │
                    └──────────┬───────────┘        └──────────────────┘
                               │
        ┌──────────┬───────────┼───────────┬──────────────┬─────────────┐
        │          │           │           │              │             │
   ┌────▼───┐ ┌────▼────┐ ┌────▼─────┐ ┌────▼─────┐ ┌──────▼──────┐ ┌────▼────┐
   │Cloudinary│ │ Razorpay │ │  Gemini  │ │ Gmail SMTP│ │ Web Push /  │ │ Sentry  │
   │  (CDN)   │ │(Payments)│ │   (AI)   │ │ (Email)  │ │ Expo (Push) │ │(Errors) │
   └─────────┘ └─────────┘ └──────────┘ └──────────┘ └─────────────┘ └─────────┘

                    ┌──────────────────────┐
                    │  Mobile App (Expo)    │
                    │  Donor / NGO / Volunteer│
                    └──────────┬────────────┘
                               │ HTTPS (REST) + Expo Push
                               └──────────────► Express API Server
```

## 2. Repository Layout

```
SmartFoodAI/
├── backend/                  Node/Express API
│   ├── app.js                Express app: middleware, routes, security
│   ├── server.js             HTTP + Socket.IO server bootstrap
│   ├── config/                DB connection, Sentry, etc.
│   ├── controllers/           Route handler logic (one file per domain)
│   ├── middleware/            auth, upload, error handling, validation
│   ├── models/                Mongoose schemas (User, Donation, Delivery, ...)
│   ├── routes/                Express routers (one per domain)
│   ├── services/              Background/async services (e.g. nearby alerts)
│   ├── utils/                 Shared helpers (email, push, logger, AI client, PDF reports)
│   ├── uploads/               Local-fallback image storage (when Cloudinary absent)
│   └── Dockerfile
├── frontend/                  React (Vite) SPA
│   ├── src/
│   │   ├── pages/              Route-level pages, grouped by role (donor/ngo/volunteer/admin)
│   │   ├── components/         Shared + role-specific UI components
│   │   ├── store/               Redux Toolkit slices
│   │   ├── services/            Axios API clients, push notifications, etc.
│   │   ├── contexts/             React contexts (Socket.IO, Toast)
│   │   ├── config/                Sentry init
│   │   └── utils/                  Image URL helpers, formatters
│   ├── public/                 manifest.json, sw.js (service worker), favicon
│   ├── vercel.json
│   └── Dockerfile
├── mobile/                    Expo / React Native app
│   ├── App.js                  Push notification setup + navigation root
│   └── src/                     screens, navigation, store, api client
├── render.yaml                Render blueprint (backend + frontend)
├── docker-compose.yml         Local dev stack (Mongo + backend + frontend)
└── *.md                        Reports & documentation (this file and others)
```

## 3. Backend Architecture

### Request pipeline (`backend/app.js`)
1. Razorpay webhook (raw body, registered before JSON parser — required for HMAC verification)
2. `compression()` — gzip
3. `morgan` → Winston structured logging
4. `helmet()` — security headers
5. `cors()` — origin allow-list (dev: localhost regex; prod: `CLIENT_URL`)
6. `express.json` / `urlencoded` / `cookieParser`
7. `express-mongo-sanitize` + `xss-clean` — input sanitization
8. `/uploads` static (local-fallback images, 7-day cache)
9. Global rate limiter (300 req / 15 min)
10. `/api/health` health check
11. Domain routers (`/api/auth`, `/api/donations`, `/api/ngo`, `/api/volunteer`,
    `/api/deliveries`, `/api/admin`, `/api/ai`, `/api/stats`, `/api/payments`, `/api/chat`,
    `/api/certificates`, `/api/admin/import`, `/api/push`, `/api/notifications`)
12. Sentry error handler
13. 404 + global error handler

### Authentication & Authorization
- **JWT access tokens** (short-lived, `JWT_EXPIRES_IN`) + **refresh tokens** (long-lived,
  `JWT_REFRESH_EXPIRES_IN`), each with a unique `jti`. Refresh tokens are hashed (SHA-256) before
  storage and rotated on every use, with reuse-detection (a reused/revoked token invalidates the
  whole token family).
- `middleware/auth.js` exposes:
  - `protect` — verifies the access token (cookie or `Authorization: Bearer`)
  - `authorize(...roles)` — RBAC role gate
  - `requireApproved` — blocks NGOs pending admin approval from protected NGO routes

### Real-Time Layer
- Socket.IO server in `server.js`. Clients `join` a room keyed by `userId` after connecting.
- Domain controllers emit events (`donation:new`, `delivery:assigned`, `delivery:status`,
  `delivery:rated`, etc.) to the relevant user's room.
- Optional Redis adapter (`@socket.io/redis-adapter` + `ioredis`) for horizontal scaling across
  multiple backend instances (`REDIS_URL`).

### AI Layer (`utils/geminiClient.js`, `utils/aiUtils.js`, `controllers/aiController.js`)
- Google Gemini API for the conversational assistant (`/api/chat`) and natural-language insights
  (`/api/ai/insights`), with a rule-based fallback when `GEMINI_API_KEY` is absent.
- Heuristic models (stored as `AIModel` documents) for hunger prediction, waste-risk scoring,
  demand forecasting, delivery ETA, and route optimization — exposed under `/api/ai/*`.

### Media Layer (Cloudinary)
- `middleware/upload.js` — when `CLOUDINARY_*` env vars are present, donation images are streamed
  directly to Cloudinary (`uploader.upload_stream`), generating CDN URLs with `f_auto,q_auto`
  (automatic WebP/AVIF) and responsive width variants. When absent, images fall back to local disk
  under `/uploads`, served with long-lived cache headers.
- `models/Donation.js` hooks (`pre('deleteOne')`, `post('findOneAndDelete')`) call
  `deleteCloudinaryImages()` to clean up CDN assets when a donation is removed.

### Push Notification Layer
- `utils/sendPushNotification.js` — dual-channel sender:
  - **Expo Push API** for mobile (`platform: 'expo'` tokens)
  - **Web Push (VAPID)** via the `web-push` library for browsers (`platform: 'web'` tokens)
  - Auto-prunes dead tokens (`DeviceNotRegistered` / HTTP 404-410) via `toUsers()`.
- `routes/pushRoutes.js` + `controllers/pushController.js` — token register/unregister, capped at
  10 tokens/user.

### Monitoring
- **Sentry** (`@sentry/node`) — captures unhandled errors and performance traces; PII scrubbed.
- **Winston** (`utils/logger.js`) — structured JSON logs (`info`, `warn`, `error`, `http` levels).
- **AuditLog** model — records admin actions (suspend/approve/role changes, etc.).
- **ErrorLog** model — surfaced in the Admin "Error Logs" dashboard.

## 4. Frontend Architecture

- **Vite + React 18**, single-page app with `react-router-dom` v6.
- **Code-splitting**: every route component is `React.lazy`-loaded; manual vendor chunks
  (react, charts, maps, icons, motion, axios, socket) keep initial bundle small.
- **State**: Redux Toolkit slices per domain (`auth`, `notifications`, etc.); Axios client with
  access-token refresh interceptor.
- **Real-time**: `SocketContext` connects Socket.IO once per session, joins the user's room, and
  refreshes notifications on domain events; also drives background push notifications via the
  Notification API when the tab is hidden.
- **PWA**: `public/manifest.json` + `public/sw.js` — install prompt, offline app-shell caching
  (network-first for HTML, stale-while-revalidate for static assets, network-only for `/api/*`),
  and `push`/`notificationclick` listeners for background push.
- **Image handling**: `utils/cloudinaryImage.js` resolves both absolute Cloudinary CDN URLs and
  relative local-fallback paths (`resolveImageUrl`), and builds responsive `srcSet`/`sizes` props.

## 5. Mobile Architecture (Expo)

- React Navigation stack per role (Donor / NGO / Volunteer); Admin uses the web app only.
- `App.js` registers the device for Expo push notifications on login, stores the token via
  `POST /api/push/register`, and removes it on logout (`DELETE /api/push/unregister`).
- A shared `navigationRef` (exported from `AppNavigator.js`) lets the push notification tap
  handler navigate to the relevant screen (e.g., `DeliveryDetail`) outside the React tree.
- Redux Toolkit store mirrors the web app's auth/session pattern; `expo-secure-store` persists
  tokens.

## 6. Data Model Overview (`backend/models/`)

| Model | Purpose |
|---|---|
| `User` | All roles (donor/NGO/volunteer/admin), profile sub-documents per role, `pushTokens[]`, refresh-token hash |
| `Donation` | Food donation listing — items, quantity, images (Cloudinary or local), status lifecycle, geolocation |
| `Delivery` | Volunteer delivery assignment — status timeline, ratings, route data |
| `Notification` | In-app notification feed per user (type, related donation/delivery, read state) |
| `Payment` | Razorpay order/payment records for money donations |
| `AIModel` | Configuration/state for the heuristic AI models (hunger prediction, waste risk, etc.) |
| `HungerPrediction` | Stored AI predictions for regions/time windows |
| `AuditLog` | Admin action audit trail |
| `ErrorLog` | Captured application errors for the admin dashboard |

## 7. Deployment Topology

- **Backend** → Render web service (Node runtime), health-checked at `/api/health`.
- **Frontend** → Render static site *or* Vercel (Vite SPA, both configs provided).
- **Database** → MongoDB Atlas (connection string is environment-driven; no code changes needed).
- **Media** → Cloudinary (CDN, global edge delivery).
- **Local dev** → `docker-compose.yml` spins up MongoDB + backend + frontend together.

See `DEPLOYMENT_GUIDE.md` for step-by-step instructions and `docs/internal/DEPLOYMENT_READINESS_REPORT.md`
for the verification checklist.
