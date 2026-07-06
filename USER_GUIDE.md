# SmartFood AI — User Guide

This guide covers the three end-user roles: **Donor**, **NGO**, and **Volunteer**. (For
administrators, see `ADMIN_GUIDE.md`.)

## Demo Accounts

| Role | Email | Password |
|---|---|---|
| Donor | `donor@demo.com` | `Demo@1234` |
| NGO | `ngo@demo.com` | `Demo@1234` |
| Volunteer | `volunteer@demo.com` | `Demo@1234` |
| Admin | `admin@demo.com` | `Demo@1234` |

These accounts are pre-approved (NGO/Volunteer `approvalStatus: approved`) and ready to use
immediately after seeding the database.

---

## Getting Started

1. Visit the SmartFood AI homepage and click **Register** (or **Login** if you already have an
   account).
2. Choose your role: **Donor**, **NGO**, or **Volunteer**.
3. Check your email for a verification link (Gmail SMTP). Click it to activate your account.
4. **NGO and Volunteer accounts require admin approval** before you can access role-specific
   features — you'll see a "pending approval" message until an admin approves your account.
5. On first login, your browser may ask for **notification permission** — allow it to receive
   real-time updates about donations and deliveries, even when the tab is in the background.
6. Look for the **install icon** in your browser's address bar to install SmartFood AI as a PWA
   (works offline for cached pages, launches like a native app).

---

## Donor Guide

| Page | What you can do |
|---|---|
| **Dashboard** | Overview of your donation activity, impact stats |
| **Donate Food** | Log a new surplus-food donation: item details, quantity, pickup window, location, and up to 5 photos (uploaded to Cloudinary CDN) |
| **My Donations** | Track all your donations and their status (pending → accepted → picked up → delivered) |
| **Donation Detail** | Full detail view of a single donation, including photos and delivery tracking |
| **Analytics** | Charts of your donation history, meals saved, and impact score over time |
| **Notifications** | Real-time updates when an NGO accepts your donation or a volunteer picks it up |
| **Certificates** | Download PDF donation certificates for tax/record purposes |
| **Profile** | Update your organization details, contact info, and location |
| **Donate Money** | Make a monetary donation via Razorpay (card/UPI/netbanking) |

**Typical flow**: Donate Food → wait for an NGO to accept → a volunteer is assigned → track
status in My Donations / Notifications → once delivered, download a certificate from
Certificates.

---

## NGO Guide

> NGO accounts must be **approved by an admin** before these features unlock.

| Page | What you can do |
|---|---|
| **Dashboard** | Overview of incoming donations, active requests, volunteer pool |
| **Available Food** | Browse nearby donations posted by donors, with **AI-ranked recommendations** |
| **Requests** | Donations your NGO has accepted ("requests") and their fulfillment status |
| **Request Detail** | Full detail of an accepted request, including assigned volunteer and delivery progress |
| **Volunteers** | View volunteers available to your NGO and their ratings |
| **Heatmap** | Geo-heatmap of donation activity in your area |
| **Analytics** | Charts of food received, meals distributed, beneficiaries served |
| **Notifications** | Real-time alerts for new nearby donations and delivery updates |
| **Certificates** | Download PDF impact certificates/reports |
| **Profile** | Update organization details, capacity, and location |

**Typical flow**: Available Food → Accept a donation → it appears in Requests → Assign a
volunteer (from Requests/Request Detail) → track delivery progress in real time.

---

## Volunteer Guide

> Volunteer accounts must be **approved by an admin** before these features unlock.

| Page | What you can do |
|---|---|
| **Dashboard** | Overview of assigned/available deliveries |
| **Deliveries** | List of deliveries assigned to you; accept new assignments |
| **Navigation** | Map-based navigation/route to the pickup and drop-off points |
| **History** | Completed deliveries and your rating history |
| **Analytics** | Charts of completed deliveries, average rating, rewards points |
| **Notifications** | Real-time delivery assignment alerts (web push + in-app) |
| **Certificates** | Download PDF volunteer service certificates |
| **Profile** | Update vehicle type, availability, and location |

**Typical flow**: Receive a push notification for a new delivery assignment → open Deliveries →
Accept → use Navigation to reach the donor, then the NGO → update status (`picked_up` →
`on_the_way` → `delivered`) → NGO rates you → see the rating reflected in History/Analytics.

---

## Mobile App (Expo)

The mobile app supports **Donor**, **NGO**, and **Volunteer** roles (Admin uses the web app).
Login uses the same account/credentials as the web app. Push notifications are registered
automatically on login and removed on logout. Tapping a push notification (e.g., a new delivery
assignment) opens the relevant screen directly.

---

## Notifications

SmartFood AI delivers updates through three channels simultaneously:
1. **In-app** — bell icon badge, updated in real time via Socket.IO
2. **Email** — sent for key lifecycle events (verification, password reset, etc.)
3. **Push** — browser/OS notifications, even when the app is in the background or closed
   (requires granting notification permission)

---

## Troubleshooting

| Issue | Fix |
|---|---|
| "Pending approval" message after registering as NGO/Volunteer | Wait for an admin to approve your account, or contact support |
| Not receiving push notifications | Check that you allowed the browser's notification permission prompt; re-login to re-register |
| Images not uploading | Check your connection; the platform falls back to local storage if Cloudinary is unavailable |
| Can't log in after a long time | Your session may have expired — log in again |
