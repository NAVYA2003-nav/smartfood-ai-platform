# Portfolio Project Description

## SmartFood AI
### Intelligent Food Redistribution & Hunger Prediction Platform

**Live Demo:** _add deployed URL_  |  **Repo:** _add GitHub link_  |  **Status:** v1.0 — Production Ready

---

### The Problem

Every day, restaurants, event venues, and households throw away edible surplus food — while
nearby NGOs and shelters struggle to find reliable, timely sources of donations, and volunteers
have no efficient way to connect the two. SmartFood AI closes that loop.

### The Solution

A full-stack platform (web PWA + mobile app) where:
- **Donors** log surplus food in seconds, with photo uploads and pickup scheduling.
- **NGOs** see nearby donations ranked by an AI recommendation engine and accept them with one
  click.
- **Volunteers** receive optimized delivery assignments, navigate via live maps, and update
  status in real time.
- **Admins** get a full operations center: approvals, live GPS tracking, AI model management,
  analytics, audit logs, and system health monitoring.

### My Role

End-to-end: product design, full-stack implementation (frontend, backend, mobile), AI
integration, third-party service integration, security hardening, performance optimization, and
production deployment configuration.

### Key Engineering Highlights

| Area | What I built |
|---|---|
| **Real-time systems** | Socket.IO-based live notifications and a live GPS map for donations, deliveries, and volunteer positions |
| **AI integration** | Google Gemini-powered chatbot/insights + custom heuristic models for hunger prediction, waste-risk scoring, demand forecasting, and route optimization |
| **Media pipeline** | Cloudinary CDN integration — automatic WebP/AVIF conversion, responsive `srcSet` generation, and lifecycle-based cleanup, with a graceful local-storage fallback |
| **Push notifications** | Cross-platform push (Web Push/VAPID + Expo) with background delivery and deep-link click routing on both web and mobile |
| **Payments** | Razorpay integration with cryptographic webhook verification for monetary donations |
| **Security** | JWT rotation with reuse detection, RBAC across every route, rate limiting, Helmet, CORS, input sanitization — independently audited |
| **Performance** | Route-based code-splitting (50+ lazy routes), vendor chunk optimization, PWA service worker with offline support |
| **DevOps** | Render Blueprint + Vercel + Docker Compose configs, MongoDB Atlas-ready, full environment variable documentation |

### Tech Stack

**Frontend**: React 18, Vite, Redux Toolkit, React Router, Recharts, Leaflet, Framer Motion,
Socket.IO client
**Backend**: Node.js, Express, MongoDB/Mongoose, Socket.IO, JWT, Winston, Helmet
**Mobile**: Expo / React Native, React Navigation
**AI/Integrations**: Google Gemini, Cloudinary, Razorpay, Nodemailer (Gmail SMTP), web-push,
Sentry

### Outcome

A feature-complete, security-audited, performance-optimized platform with full documentation
(architecture, API reference, deployment guide, user/admin guides) and a verified go-live
readiness report — ready for real-world deployment.
