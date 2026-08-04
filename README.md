# 🍱 SmartFood AI

**Intelligent Food Redistribution & Hunger Prediction Platform**
Reduce food waste. Feed lives. Connect donors, NGOs, and volunteers with AI-powered logistics.

[![Status](https://img.shields.io/badge/status-production--ready-brightgreen)]()
[![Version](https://img.shields.io/badge/version-1.0-blue)]()
[![License](https://img.shields.io/badge/license-MIT-lightgrey)]()

**🔗 Live Demo:** [smartfood-ai-frontend.vercel.app](https://smartfood-ai-frontend.vercel.app)
**⚙️ Backend API:** [smartfood-ai-backend.onrender.com/api](https://smartfood-ai-backend.onrender.com/api) ([health check](https://smartfood-ai-backend.onrender.com/api/health))

> The backend runs on Render's free tier, which spins down after inactivity — the first request
> after a period of idleness can take up to ~50s to wake it up. Subsequent requests are fast.

---

## 📖 Overview

SmartFood AI connects three groups of users to eliminate food waste:

- **Donors** (restaurants, individuals, event organizers) log surplus food with photos and pickup details.
- **NGOs/Shelters** discover nearby donations (with AI-ranked recommendations) and accept them.
- **Volunteers** pick up and deliver donations, guided by optimized routes and real-time tracking.

An **Admin Operations Center** provides full platform oversight: user/NGO/volunteer approval,
live GPS tracking, AI model management, analytics, audit logs, and system health monitoring.

---

## ✨ Features

- 🔐 **Secure Auth** — JWT access/refresh tokens with rotation & reuse detection, email
  verification, password reset, RBAC for Donor/NGO/Volunteer/Admin
- 📦 **Donation Management** — log donations with photos (Cloudinary CDN, WebP/AVIF, responsive
  images), track full lifecycle (pending → accepted → picked up → delivered)
- 🤝 **NGO Matching** — geo-aware donation discovery + AI-ranked recommendations
- 🚴 **Volunteer Logistics** — delivery assignment, optimized routes, live GPS tracking, ratings
- 🤖 **AI Center** — Gemini-powered chatbot & insights, hunger prediction, waste-risk scoring,
  demand forecasting, delivery ETA, route optimization
- 🛠️ **Admin Operations Center** — user/NGO/volunteer management, live map, command center,
  analytics, audit logs, error-log dashboard, CSV bulk import, PDF report export
- 💳 **Payments** — Razorpay integration for monetary donations, with webhook verification
- 📜 **Certificates & Reports** — PDF donation/volunteer/NGO certificates and impact reports
- 📧 **Email Notifications** — Gmail SMTP for verification, password reset, and lifecycle events
- 🔔 **Push Notifications** — Web Push (VAPID) + Expo push for mobile, with click-through routing
  and foreground/background delivery for all roles
- 📊 **Analytics Dashboards** — per-role charts (Recharts) for impact, deliveries, and trends
- 📱 **PWA + Mobile App** — installable, offline-capable web app and an Expo/React Native mobile
  app for Donor/NGO/Volunteer
- ⚡ **Performance** — lazy-loaded routes, code-split bundles, CDN-optimized images, cache headers
- 🛡️ **Security** — Helmet, CORS allow-lists, MongoDB/XSS sanitization, rate limiting
- 📈 **Monitoring** — Sentry (frontend + backend) and structured Winston logs

---

## 🏗️ Architecture

```
React (Vite SPA + PWA) ──HTTPS/WebSocket──► Express API (Node.js) ──► MongoDB Atlas
        │                                         │
        │                                         ├─► Cloudinary (image CDN)
   Expo Mobile App ──HTTPS + Expo Push────────────┤
                                                   ├─► Razorpay (payments)
                                                   ├─► Google Gemini (AI)
                                                   ├─► Gmail SMTP (email)
                                                   ├─► Web Push / Expo (notifications)
                                                   └─► Sentry (error monitoring)
```

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for the full system design, repository layout, and data
model.

---

## 📁 Folder Structure

```
SmartFoodAI/
├── backend/                 # Node.js + Express API
│   ├── config/               # DB connection, env, third-party client setup
│   ├── controllers/          # Route handlers (auth, donations, deliveries, admin, AI...)
│   ├── middleware/           # Auth guards, RBAC, rate limiting, error handling
│   ├── models/                # Mongoose schemas (User, Donation, Delivery, ...)
│   ├── routes/                # Express routers, mounted per feature
│   ├── services/              # Business logic (AI, ETA, route optimization, notifications)
│   ├── utils/                  # Helpers, seed scripts
│   └── server.js               # App entry point
│
├── frontend/                # React (Vite) SPA + PWA
│   └── src/
│       ├── components/         # Reusable UI components, by role/feature
│       ├── pages/               # Route-level pages (donor/ngo/volunteer/admin)
│       ├── store/                # Redux Toolkit slices
│       ├── services/             # API client wrappers
│       ├── hooks/, contexts/      # Custom hooks and React context providers
│       └── i18n/                   # Localization (en/hi/kn/te)
│
├── mobile_flutter/          # Flutter app (Android/Windows) — primary mobile client
│   └── lib/
│       ├── core/, models/, providers/, screens/, widgets/
│
├── mobile/                  # Earlier Expo/React Native prototype
├── docs/internal/           # Dev-session audit reports & working notes (not user docs)
├── render.yaml               # Render deployment blueprint
├── docker-compose.yml         # Local multi-container setup
└── README.md
```

---

## 📸 Screenshots

All screenshots below are captured from the live app running against seeded demo data — nothing
staged or mocked.

### Landing Page

The public marketing page — live platform stats, role-based CTAs, and a real-time donation ticker.

<img src="docs/screenshots/landing.png" alt="SmartFood AI landing page" width="800">

### Authentication

One-click demo-account sign-in for reviewers, plus a role-aware registration flow (Donor / NGO / Volunteer).

<table>
<tr>
<td><img src="docs/screenshots/login.png" alt="Login page with demo account picker" width="420"></td>
<td><img src="docs/screenshots/register.png" alt="Role-based registration form" width="420"></td>
</tr>
</table>

### Role Dashboards

Every role — Donor, NGO, Volunteer, Admin — gets a purpose-built dashboard with live stats, recent
activity, and role-specific quick actions.

<img src="docs/screenshots/dashboards.png" alt="Donor, NGO, Volunteer, and Admin dashboards" width="900">

### Create a Donation

Donors log surplus food in seconds — quantity, category, expiry window, and pickup details, matched
to an NGO automatically.

<img src="docs/screenshots/create-donation.png" alt="Create donation form" width="800">

### AI-Ranked NGO Recommendations

Every available donation is scored live (0–100) against an NGO's real location, capacity, expiry
urgency, and volunteer availability — no placeholders, no static ranking.

<img src="docs/screenshots/ai-recommendations.png" alt="AI-ranked donation recommendations for NGOs" width="800">

### Live Delivery Tracking

The Admin Live Map plots every donor, NGO, volunteer, and active delivery on real OpenStreetMap
tiles via Leaflet, refreshing every 10 seconds.

<img src="docs/screenshots/live-tracking.png" alt="Admin live map with real-time GPS tracking" width="800">

### QR Pickup Verification

Every donation gets a signed, single-use QR code that a volunteer scans to confirm pickup —
preventing delivery fraud without any manual approval step.

<img src="docs/screenshots/qr-verification.png" alt="Donation QR code for pickup verification" width="500">

### Impact Analytics

Per-role analytics — donations over time, meals saved, CO₂ and water saved, category and status
breakdowns — powered by Recharts.

<img src="docs/screenshots/analytics.png" alt="Donor impact analytics dashboard" width="800">

### AI Operations Centre

Five independently trained ML models — Delivery ETA, Demand Forecasting, Hunger Prediction, Smart
Route Optimization, and Food Waste Prediction — monitored and retrained from one admin screen.

<img src="docs/screenshots/ai-operations-center.png" alt="Admin AI Operations Centre with five ML models" width="800">

### Light & Dark Mode

Every screen — not just the marketing pages — fully supports dark mode.

<img src="docs/screenshots/theme-modes.png" alt="Light mode and dark mode side by side" width="900">

### Mobile App (Flutter)

The Flutter app (Android + Windows, `mobile_flutter/`) mirrors all four role dashboards natively —
see [`DOWNLOAD_APP`](frontend/src/pages/DownloadApp.jsx) in-app or build from source. Screenshot
coming soon — add one at `docs/screenshots/mobile-app.png` and it'll slot in here.

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Redux Toolkit, React Router, Recharts, Leaflet, Framer Motion, Socket.IO client |
| Backend | Node.js, Express, MongoDB/Mongoose, Socket.IO, JWT, Winston, Helmet |
| AI | Google Gemini API + heuristic models |
| Media | Cloudinary (CDN, WebP/AVIF, responsive images) |
| Payments | Razorpay |
| Email | Nodemailer (Gmail SMTP) |
| Push | web-push (VAPID) + Expo Push Service |
| Mobile | Expo / React Native |
| Infra | Render, Vercel, MongoDB Atlas, Docker |
| Monitoring | Sentry, Winston |

---

## 🚀 Installation (Local Development)

### Prerequisites
- Node.js ≥ 18
- MongoDB (local instance or Atlas)
- npm

### 1. Clone & install

```bash
git clone <repo-url>
cd SmartFoodAI

# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install

# Mobile (optional)
cd ../mobile && npm install
```

### 2. Configure environment variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Fill in `backend/.env` with at minimum a `MONGO_URI`, `JWT_SECRET`, and `JWT_REFRESH_SECRET`.
All third-party integrations (Cloudinary, Razorpay, Gemini, Sentry, Gmail SMTP, VAPID push) are
**optional** — the app gracefully falls back (local image storage, demo payment mode,
rule-based chatbot, etc.) when their keys are absent.

### 3. Run

```bash
# Terminal 1 — backend (http://localhost:5000)
cd backend && node server.js

# Terminal 2 — frontend (http://localhost:5173)
cd frontend && npm run dev
```

### 4. (Optional) Seed demo data

```bash
cd backend && node utils/seedData.js
```

This creates demo accounts for all four roles — see [`USER_GUIDE.md`](USER_GUIDE.md) for
credentials.

### 5. (Optional) Run with Docker Compose

```bash
docker compose up --build
```

---

## ☁️ Deployment

**Live architecture:**

| Service | Platform | URL |
|---|---|---|
| Frontend (React/Vite SPA) | Vercel | https://smartfood-ai-frontend.vercel.app |
| Backend (Node/Express API + Socket.IO) | Render (free web service) | https://smartfood-ai-backend.onrender.com |
| Database | MongoDB Atlas (free M0 cluster) | — |
| Image storage | Cloudinary | — |

The backend is deployed straight from this repo's `backend/` directory (Node runtime, `npm ci
--only=production` build, `node server.js` start, health check at `/api/health`, auto-deploy on
push to `main`). The frontend is deployed from `frontend/` (Vite build, `dist/` output, SPA
rewrites for React Router). `CLIENT_URL` on the backend and `VITE_API_URL`/`VITE_SOCKET_URL` on
the frontend point at each other's live URLs so CORS and Socket.IO both work in production.

Config used for this deployment:

- **`render.yaml`** — Render Blueprint reference for the backend service.
- **`frontend/vercel.json`** — Vercel config for the frontend Vite SPA.
- **`docker-compose.yml`** + per-app `Dockerfile`s — self-hosted/local deployment alternative.

Full step-by-step instructions to redeploy your own copy: [`DEPLOYMENT_GUIDE.md`](DEPLOYMENT_GUIDE.md).

---

## 🔑 Demo Credentials

| Role | Email | Password |
|---|---|---|
| Admin | `admin@smartfoodai.com` | `Admin@123` |
| Donor | `donor@demo.com` | `Demo@1234` |
| NGO | `ngo@demo.com` | `Demo@1234` |
| Volunteer | `volunteer@demo.com` | `Demo@1234` |

> The admin account is created automatically on server startup (see
> `backend/utils/ensureAdmin.js`); donor/NGO/volunteer demo accounts are seeded via
> `node backend/utils/seedDemoData.js`. **Never use these credentials in a production deployment
> with real user data** — change or remove demo accounts before going live with real users.

---

## 📚 Documentation

| Document | Description |
|---|---|
| [`PROJECT_SUMMARY.md`](PROJECT_SUMMARY.md) | What the project is, who it's for, and its status |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | System design, repo layout, data model |
| [`API_DOCUMENTATION.md`](API_DOCUMENTATION.md) | Full REST API + Socket.IO event reference |
| [`DEPLOYMENT_GUIDE.md`](DEPLOYMENT_GUIDE.md) | Render / Vercel / Docker deployment steps |
| [`ADMIN_GUIDE.md`](ADMIN_GUIDE.md) | Admin Operations Center walkthrough |
| [`USER_GUIDE.md`](USER_GUIDE.md) | Donor / NGO / Volunteer guide |

`docs/internal/` also contains dated audit and verification reports written during development —
useful history, not required reading.

---

## 🔮 Future Enhancements

- [ ] Multi-language voice input for the AI chatbot
- [ ] SMS/WhatsApp notifications alongside push and email
- [ ] Predictive donation matching using historical acceptance patterns
- [ ] Public NGO impact pages (shareable, no login required)
- [ ] Native iOS app (Flutter target already scaffolded for Android/Windows)
- [ ] Offline-first donation logging for low-connectivity areas, synced on reconnect
- [ ] Carbon-footprint / waste-diverted reporting for corporate donors

---

## 👤 Author Information

**Navya Gangadhar**
- GitHub: [@NAVYA2003-nav](https://github.com/NAVYA2003-nav)
- Email: [navya.gangadhar4@gmail.com](mailto:navya.gangadhar4@gmail.com)

---

## 🔒 Security

- JWT access/refresh tokens with rotation & reuse detection
- Role-based access control (RBAC) on every protected route
- Rate limiting (global + auth-specific)
- Helmet security headers, CORS allow-lists
- MongoDB injection & XSS sanitization on all input
- Secrets never committed — see `.gitignore` and `*.env.example` files

If you discover a security vulnerability, please report it privately rather than opening a
public issue.

---

## 📄 License

MIT
