# Interview Explanation Guide — SmartFood AI

A set of prepared answers for common interview questions about this project.

---

## "Walk me through this project."

"SmartFood AI is a full-stack platform that connects food donors, NGOs, and volunteers to
redistribute surplus food before it's wasted. There are four roles — donors log surplus food
with photos, NGOs browse and accept nearby donations (ranked by an AI recommendation engine),
volunteers pick up and deliver them with live GPS tracking, and admins run the whole operation
from a dedicated ops center. It's built as a React PWA plus an Expo mobile app on top of a
Node/Express/MongoDB backend, with real-time updates via Socket.IO, an AI layer powered by
Google Gemini, and integrations for payments (Razorpay), media (Cloudinary), email, and push
notifications. I took it from feature development through a full production-readiness pass:
security audit, performance optimization, monitoring, and deployment configuration."

---

## "What was the most technically challenging part?"

"Probably the **push notification system**, because it spans three different platforms with
different delivery mechanisms. Mobile uses Expo's push service, which itself proxies through FCM
and APNs. Web uses the W3C Web Push API with VAPID keys, which Chromium browsers also route
through FCM under the hood. I had to build a single backend sender that branches by token
platform, handles delivery failures differently for each (Expo's `DeviceNotRegistered` vs. Web
Push's HTTP 404/410), and prunes dead tokens automatically. On the client side, I implemented a
service worker with `push` and `notificationclick` handlers for background web notifications,
and a shared navigation ref in the Expo app so a notification tap can navigate to a specific
screen even though the listener lives outside the React tree."

**Follow-up — "How did you test it?"**: "I generated a real VAPID keypair, registered both an
Expo token and a Web Push subscription against the live API, sent test payloads through
`sendPushNotification`, and verified the dead-token pruning logic with malformed tokens that
trigger 404/410-equivalent errors."

---

## "How did you handle authentication and security?"

"JWT access tokens are short-lived (15 minutes) and refresh tokens are long-lived (7 days), each
with a unique `jti`. Refresh tokens are hashed with SHA-256 before being stored, and every
refresh **rotates** the token pair — if a previously-used refresh token is presented again
(reuse), the whole token family is invalidated, which protects against stolen-token replay.
On top of that, every protected route goes through a `protect` middleware (verifies the JWT) and
an `authorize(...roles)` middleware for RBAC, plus a `requireApproved` gate for NGOs and
volunteers who need admin sign-off before they can use role-specific features. The whole API is
also behind Helmet, a CORS allow-list, global + auth-specific rate limiting, and
`express-mongo-sanitize`/`xss-clean` for input sanitization."

---

## "How does the AI integration work?"

"There are two layers. The first is a conversational layer using the Google Gemini API — a
chatbot for users and a natural-language 'insights' endpoint for admins that summarizes platform
data. Both have a rule-based fallback so the app still works fully if `GEMINI_API_KEY` isn't
configured — that was an important design decision so the AI features are 'progressive
enhancement' rather than a hard dependency. The second layer is a set of heuristic models —
hunger prediction, waste-risk scoring, demand forecasting, delivery ETA, and route optimization —
that run on the platform's own donation/delivery data and surface in the Admin AI Center."

---

## "How would you scale this?"

"A few things are already in place: Socket.IO supports a Redis adapter (`@socket.io/redis-adapter`)
for horizontal scaling across multiple backend instances, and MongoDB Atlas handles
read-replica/sharding at the data layer. The frontend is already code-split and CDN-cacheable
(Cloudinary for images, immutable cache headers for JS/CSS bundles). For further scale, I'd move
the AI heuristic computations into a background job queue rather than computing them on request,
add a caching layer (Redis) for the NGO 'available food' geo-queries, and split the monolith
backend into services if a specific domain (e.g., notifications) became a bottleneck."

---

## "What would you do differently / what's left to improve?"

"The push notification *delivery* infrastructure is complete and tested, but it isn't yet wired
into every business event — today, in-app notifications (Socket.IO) and email cover that, and
push is an additive channel. Wiring `sendPushNotification.toUsers()` into each notification
call-site (donation accepted, delivery assigned, etc.) is a quick follow-up. I also designed the
DB layer to support the demo accounts/seed data easily for local dev and testing, but a real
production launch would need to remove or rotate those before going live with real users."

---

## "Why did you choose [X] over [Y]?"

- **Cloudinary over self-hosted S3+CDN**: faster to integrate, built-in automatic format
  conversion (WebP/AVIF) and responsive transforms via URL parameters — no separate image
  processing pipeline needed. The app still has a local-disk fallback so it's not a hard
  dependency.
- **Expo over bare React Native**: faster iteration for a solo/small-team mobile app, built-in
  push notification APIs that abstract FCM/APNs, OTA updates.
- **Gemini over OpenAI**: generous free tier for a project at this stage, plus the app is
  designed so any LLM provider could be swapped in behind the same `geminiClient.js` interface
  — and it degrades gracefully to rule-based logic if no key is set at all.
- **Socket.IO over raw WebSockets**: built-in room support (per-user notification channels),
  automatic reconnection, and a Redis adapter for scaling — saved significant boilerplate.
