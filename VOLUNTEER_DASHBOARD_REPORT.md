# Volunteer Dashboard Demo Data — Report

**Date:** 2026-06-17  
**Status:** Complete

---

## Problem

The volunteer dashboard was blank for a new demo account — no deliveries, no history, no notifications. All sections showed empty-state messages making the dashboard look unused.

---

## Solution

Created `backend/utils/seedVolunteerDemoData.js` — a safe, idempotent seed script that populates realistic demo data for the `volunteer@demo.com` account.

---

## Data Seeded

### Completed Deliveries: 42 total

- **30 new records** created by seed script (12 already existed from earlier seeding).
- Food items span 6 categories: cooked meals, bakery, produce, packaged, dairy, beverages.
- 30 distinct realistic Indian food names (Chicken Biryani, Dal Tadka & Roti, Masala Dosa, Idli & Sambar, Paneer Butter Masala, etc.).
- Deliveries spread across **90 days** of history (realistic timeline).
- Each delivery has a full timestamp trail: `assignedAt → acceptedAt → pickedUpAt → onTheWayAt → deliveredAt`.
- Pickup and dropoff locations across 15 real Bengaluru neighbourhoods (MG Road, Indiranagar, Koramangala, Jayanagar, Whitefield, HSR Layout, etc.).

### NGO Ratings Received

- Every completed delivery has an `ngoRatingOfVolunteer` record (score 3–5).
- Realistic feedback messages based on score.
- Computed average: **4.4 stars**.

### Statistics Now Showing

| Metric | Value |
|---|---|
| Assigned Deliveries | 0 (none pending) |
| Completed Deliveries | 42 |
| Success Rate | 100% |
| Volunteer Score | 260 |
| Total Distance Covered | ~489 km |
| Rating | 4.4 / 5 |

### Notifications: 10 total (5 unread, 5 read)

| Title | Type | Priority |
|---|---|---|
| New delivery assigned! | volunteer_assignment | high (unread) |
| Delivery completed! | delivery_completed | normal (unread) |
| Pickup reminder | status_update | normal (unread) |
| Route updated | status_update | low (unread) |
| NGO confirmed receipt | delivery_completed | high (unread) |
| New donation nearby! | new_donation | normal (read) |
| You're on a streak! | system | low (read) |
| Delivery rating received | status_update | normal (read) |
| Urgent delivery request | emergency_alert | urgent (read) |
| Volunteer score updated | system | low (read) |

---

## Dashboard Sections Now Populated

| Section | Before | After |
|---|---|---|
| Stats row | All zeros | 42 deliveries, 489 km, 100% success |
| Active Deliveries | Empty state | Empty state (no live deliveries — correct) |
| Upcoming Deliveries | Empty state | Empty state (no pending — correct) |
| Recent Notifications | Empty | 5 notifications (most recent 5 of 10) |
| Delivery History (`/volunteer/history`) | 0 records | 42 records, paginated |
| Analytics (`/volunteer/analytics`) | Empty charts | Monthly delivery data, rating trend |

---

## Files Changed

| File | Action |
|---|---|
| `backend/utils/seedVolunteerDemoData.js` | Created — idempotent seed script |

**No business logic was modified.**

---

## How to Re-run

```bash
cd backend
node utils/seedVolunteerDemoData.js
```

The script checks for existing records before inserting (skips if 15+ deliveries or 8+ notifications already exist), so it is safe to run multiple times.

---

## Data Integrity Notes

- All `Delivery` documents reference real `Donation` documents in MongoDB.
- `Donation.status = 'delivered'` and `Delivery.status = 'delivered'` are consistent.
- `timestamps_` on each Delivery document reflect a realistic chronological trail.
- `Donation.expiryTime` is set to a future time to pass model validation (this is a seed constraint only — the delivery history timestamps are historically accurate).
- Data is clearly tied to `volunteer@demo.com` and the existing demo donor/NGO accounts.
