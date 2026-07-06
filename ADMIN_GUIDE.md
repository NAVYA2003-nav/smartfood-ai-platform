# SmartFood AI — Admin Guide

**Demo admin account**: `admin@demo.com` / `Demo@1234`

The Admin Operations Center is a web-only dashboard (`/admin/*`) providing full platform
oversight, moderation, monitoring, and reporting tools.

---

## Dashboard (`/admin/dashboard`)
Platform-wide overview: total users, donations, deliveries, active NGOs/volunteers, and
high-level trend charts.

## User Management (`/admin/users`)
- Search/filter all users by role and name/email.
- View full user detail, edit profile fields.
- **Suspend** a user (with a reason — recorded in the audit log) or **reactivate** them.
- **Change a user's role** (e.g., promote to admin).
- **Delete** a user account.

## NGO Management (`/admin/ngos`)
- Filter NGOs by approval status: `pending`, `approved`, `rejected`, `suspended`.
- **Approve** or **reject** new NGO applications (with an optional note).
- **Suspend** an NGO (with a reason).
- **Verify** an NGO (badge shown to donors).
- New NGO registrations start as `pending` and cannot access NGO routes until approved.

## Volunteer Management (`/admin/volunteers`)
- Filter volunteers by approval status.
- Approve/reject/suspend volunteers (same workflow as NGOs).
- **Track Volunteer** — view a volunteer's live GPS location on the map.

## Donations & Deliveries Monitoring (`/admin/donations`, `/admin/deliveries`)
- Browse/search/filter all donations and deliveries platform-wide, by status.
- Deliveries view includes an `active` filter for in-progress deliveries.

## Live Map (`/admin/live-map`)
Real-time map showing active donations, deliveries, and volunteer positions
(`GET /api/admin/live-map`).

## Command Center (`/admin/command-center`)
Live "presence" snapshot — who's online, active sessions, real-time operational pulse
(`GET /api/admin/presence`).

## Analytics (`/admin/analytics`)
Platform-wide analytics charts: donation trends, delivery performance, AI model usage
(`GET /api/admin/analytics`).

## AI Center (`/admin/ai-center`)
- **Models** — view configured AI models (hunger prediction, waste-risk, demand forecast,
  delivery ETA, route optimization) and their status.
- **Train** — trigger a retraining run for a model (`POST /api/ai/models/:modelId/train`).
- **Hunger Predictions / Demand Forecast / Waste Risk / Delivery ETA / Route Optimization** —
  view the data each model produces.
- **Insights** — Gemini-powered natural-language summaries of platform data (falls back to
  rule-based summaries if `GEMINI_API_KEY` is not configured).

## Reports (`/admin/reports`)
Export PDF/CSV reports across donations, deliveries, users, and payments
(`GET /api/admin/reports/export`).

## Audit Logs (`/admin/audit-logs`)
Chronological record of every admin action (suspensions, approvals, role changes, deletions) —
each entry records the acting admin, the action, the target, and a timestamp.

## System Health (`/admin/system-health`)
Live snapshot of backend health: database connection status, uptime, memory, and integration
status (Cloudinary/Sentry/Email/etc.) — `GET /api/admin/system-health`.

## Error Logs (`/admin/error-logs`)
Paginated list of captured application errors (from the `ErrorLog` model + Sentry), with a
summary view (`/error-logs/summary`) for quick triage.

## Import Center (`/admin/import`)
Bulk-import NGOs or donors via CSV:
1. Upload a CSV file → **Preview** shows parsed rows and validation errors before committing.
2. **Import NGOs** / **Import Donors** — commits valid rows, creates accounts.
3. **Summary** — view import history and counts.

---

## Common Admin Workflows

### Approving a new NGO
1. Go to **NGO Management** → filter by `pending`.
2. Open the NGO's profile, review registration details.
3. Click **Approve** (or **Reject** with a note explaining why).
4. The NGO receives an email + in-app/push notification and can now access `/ngo/*` routes.

### Investigating a production error
1. Go to **Error Logs** → review the summary for spikes.
2. Open individual error entries for stack traces and request context.
3. Cross-reference with **Sentry** (linked via `SENTRY_DSN`) for full traces and breadcrumbs.
4. Check **System Health** to confirm all integrations (DB, email, Cloudinary) are up.

### Responding to a suspicious user
1. **User Management** → search for the user.
2. **Suspend** with a reason — this is logged in **Audit Logs** and the user is immediately
   blocked from authenticated routes.
3. Reactivate via **Activate** once resolved.

### Monitoring live operations
1. **Command Center** for a real-time presence/activity snapshot.
2. **Live Map** to see exactly where active donations/deliveries/volunteers are.
3. **Analytics** for trend-level visibility.
