# 🍱 SmartFood AI

**Intelligent Food Redistribution & Hunger Prediction Platform**
Reduce food waste. Feed lives. Connect donors, NGOs, and volunteers with AI-powered logistics.

[![Status](https://img.shields.io/badge/status-production--ready-brightgreen)]()
[![Version](https://img.shields.io/badge/version-1.0-blue)]()
[![License](https://img.shields.io/badge/license-MIT-lightgrey)]()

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

> _Add screenshots/GIFs here before publishing — recommended captures:_
> - Landing page
> - Donor dashboard + "Donate Food" form
> - NGO "Available Food" + AI recommendations
> - Volunteer delivery navigation/map
> - Admin Live Map / Command Center
> - AI Center
> - Mobile app (Donor/NGO/Volunteer screens)

```
docs/screenshots/
├── landing.png
├── donor-dashboard.png
├── ngo-available-food.png
├── volunteer-navigation.png
├── admin-live-map.png
├── ai-center.png
└── mobile-app.png
```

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

SmartFood AI ships with ready-to-use deployment configs:

- **`render.yaml`** — Render Blueprint deploying both backend (Node web service) and frontend
  (static site) with every required environment variable enumerated.
- **`frontend/vercel.json`** — Vercel config for deploying the frontend as a Vite SPA.
- **`docker-compose.yml`** + per-app `Dockerfile`s — self-hosted/local deployment.

Full step-by-step instructions: [`DEPLOYMENT_GUIDE.md`](DEPLOYMENT_GUIDE.md).

---

## 🔑 Demo Credentials

| Role | Email | Password |
|---|---|---|
| Admin | `admin@demo.com` | `Demo@1234` |
| Donor | `donor@demo.com` | `Demo@1234` |
| NGO | `ngo@demo.com` | `Demo@1234` |
| Volunteer | `volunteer@demo.com` | `Demo@1234` |

> Seed these via `node backend/utils/seedData.js`. **Never use these credentials in a production
> deployment with real user data** — change or remove demo accounts before going live with real
> users.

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
