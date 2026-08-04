# SmartFood AI — Project Summary

**Version:** 1.0 — Production Ready
**Tagline:** Intelligent Food Redistribution & Hunger Prediction Platform — Reduce Food Waste, Feed Lives.

---

## 1. What It Is

SmartFood AI is a full-stack platform that connects **food donors** (restaurants, individuals,
event organizers), **NGOs/shelters**, and **volunteers** to redistribute surplus food before it
goes to waste — backed by AI-driven demand forecasting, route optimization, and real-time
logistics tracking.

## 2. Problem It Solves

- Tons of edible surplus food are discarded daily by restaurants, caterers, and households while
  millions go hungry.
- NGOs lack visibility into *where* and *when* surplus food becomes available.
- Volunteers lack an efficient, optimized way to pick up and deliver donations.
- There is no unified system to track impact (meals saved, CO₂ avoided, people fed).

## 3. Who Uses It

| Role | Capabilities |
|---|---|
| **Donor** | Log surplus food donations (with photos), track pickup status, view impact analytics, download tax-deductible donation certificates, optionally donate money. |
| **NGO** | Browse/accept available donations, get AI-ranked recommendations, request volunteers, view a live heatmap of donation activity, manage their volunteer pool. |
| **Volunteer** | Accept delivery assignments, navigate via optimized routes, update delivery status in real time, build a ratings/rewards history. |
| **Admin** | Full operations center — user/NGO/volunteer management & approval, live GPS map, AI model management, system health & error-log dashboards, analytics, CSV import tools, audit logs, PDF reports. |

## 4. Core Modules (1–14, all complete)

1. Authentication & RBAC (JWT access/refresh, email verification, password reset)
2. Donor donation logging with image uploads (Cloudinary CDN)
3. NGO donation discovery, acceptance & request management
4. Volunteer delivery assignment & status tracking
5. Real-time updates via Socket.IO (donation/delivery lifecycle events)
6. AI Center — Gemini-powered chatbot, hunger prediction, waste-risk scoring, demand forecasting, delivery ETA & route optimization
7. Admin Operations Center — users, NGOs, volunteers, donations, deliveries, audit logs
8. GPS tracking & live map (Leaflet/OpenStreetMap)
9. Razorpay payments (money donations) with webhook verification
10. PDF certificates & impact reports (donor/volunteer/NGO)
11. Analytics dashboards (per-role, Recharts)
12. Email notifications (Gmail SMTP / Nodemailer)
13. PWA — installable, offline shell, lazy-loaded routes, code-split bundles
14. Mobile app (Expo/React Native) for Donor, NGO, Volunteer roles

## 5. Production-Hardening Completed (this finalization sprint)

- **Cloudinary CDN**: all donation images served via optimized WebP/AVIF responsive URLs, with
  automatic cleanup on donation deletion and local-disk fallback when Cloudinary is unconfigured.
- **Push Notifications**: Web Push (VAPID) + Expo push fully wired for all four roles, with
  foreground/background delivery and notification-tap routing on web and mobile.
- **Security audit**: JWT rotation with reuse detection, RBAC on every protected route, rate
  limiting, Helmet, CORS, Mongo/XSS sanitization — all verified.
- **Performance audit**: lazy-loaded routes, vendor code-splitting, Cloudinary image optimization,
  cache headers for static assets and uploads.
- **Monitoring**: Sentry wired on both backend and frontend with PII-stripped breadcrumbs, Winston
  structured JSON logs, admin error-log dashboard.
- **Deployment**: Render blueprint (backend + frontend) and Vercel config fully enumerate every
  required environment variable; MongoDB Atlas-compatible connection layer; Docker images for
  local/self-hosted use.

## 6. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 (Vite), Redux Toolkit, React Router, Tailwind-style utility CSS, Recharts, Leaflet/React-Leaflet, Framer Motion, Socket.IO client, Sentry |
| Backend | Node.js, Express, MongoDB/Mongoose, Socket.IO, JWT auth, Winston, Helmet, express-rate-limit, express-mongo-sanitize, xss-clean, Sentry |
| AI | Google Gemini API (chatbot, insights), heuristic models for hunger prediction / waste risk / route optimization |
| Media | Cloudinary (image CDN, WebP/AVIF, responsive transforms) |
| Payments | Razorpay (orders, webhook signature verification) |
| Email | Nodemailer over Gmail SMTP |
| Push | web-push (VAPID) for browser, Expo Push Service for mobile |
| Mobile | Expo / React Native, React Navigation |
| Infra | Render (web services), Vercel (static frontend), MongoDB Atlas, Docker/Docker Compose |

## 7. Status

**SmartFood AI v1.0 — Production Ready.** See `docs/internal/GO_LIVE_REPORT.md` for the full
readiness scorecard and launch recommendation.
