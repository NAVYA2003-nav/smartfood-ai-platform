# Resume Project Description

Use one of the following, scaled to the space available.

---

## Long Form (for a "Projects" section with bullet points)

**SmartFood AI — Intelligent Food Redistribution & Hunger Prediction Platform** | React, Node.js,
Express, MongoDB, Socket.IO, Gemini AI

- Architected and built a full-stack MERN platform connecting food donors, NGOs, and volunteers
  to redistribute surplus food in real time, supporting 4 user roles (Donor, NGO, Volunteer,
  Admin) with JWT-based RBAC and refresh-token rotation with reuse detection.
- Implemented an AI Center using the Google Gemini API for a conversational assistant and
  natural-language insights, plus heuristic models for hunger prediction, waste-risk scoring,
  demand forecasting, and delivery route optimization.
- Built real-time donation/delivery tracking with Socket.IO and a live GPS map (Leaflet/
  OpenStreetMap), reducing donor-to-NGO-to-volunteer coordination time.
- Integrated Cloudinary for CDN-hosted, auto-optimized (WebP/AVIF) responsive images with
  automatic cleanup on record deletion, and a transparent local-disk fallback for offline dev.
- Implemented dual-channel push notifications (Web Push/VAPID + Expo Push for mobile) with
  foreground/background delivery and notification-click routing across web and a React
  Native/Expo mobile app.
- Integrated Razorpay for monetary donations with HMAC webhook signature verification, and
  Gmail SMTP for transactional email (verification, password reset, lifecycle notifications).
- Built an Admin Operations Center: user/NGO/volunteer approval workflows, live command center,
  audit logging, system health & error-log dashboards, CSV bulk import, and PDF report/
  certificate generation (PDFKit).
- Hardened the platform for production: Helmet, CORS allow-lists, rate limiting,
  MongoDB-injection/XSS sanitization, Sentry error monitoring (frontend + backend), and
  structured Winston logging.
- Optimized frontend performance with route-level code-splitting (React.lazy across 50+ routes),
  manual vendor chunking, and a PWA service worker (offline shell, install prompt, push
  notification handling).
- Authored full deployment configuration (Render Blueprint, Vercel, Docker Compose) covering
  MongoDB Atlas, environment variables, and HTTPS-ready cookie/CORS settings.

---

## Short Form (1–2 lines, for a resume summary or LinkedIn headline)

> Built **SmartFood AI**, a production-ready full-stack (MERN + Expo) platform connecting food
> donors, NGOs, and volunteers via AI-driven matching, real-time GPS logistics, push
> notifications, and CDN-optimized media — covering auth, payments, AI insights, and a complete
> admin operations center.

---

## Single Bullet (for a condensed resume)

- Designed and shipped **SmartFood AI**, a full-stack food-redistribution platform (React,
  Node/Express, MongoDB, Socket.IO, Gemini AI, Cloudinary, Razorpay, Expo) with real-time
  logistics, AI-powered insights, and a full admin operations center — production-hardened with
  security audits, performance optimization, and CI/CD-ready deployment configs.
