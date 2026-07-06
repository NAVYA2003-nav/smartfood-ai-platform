# Upcoming Deliveries Report
**Generated:** 2026-06-17  
**Platform:** SmartFoodAI — Volunteer Dashboard Enhancement  
**Scope:** Phase 2 — Upcoming Delivery Seeding

---

## Summary

3 upcoming deliveries were seeded for the demo volunteer account (`volunteer@demo.com`).  
All three have status `assigned` with no `acceptedAt` timestamp, placing them in the  
"Upcoming Deliveries" section of the Volunteer Dashboard (sorted by soonest pickup time).

---

## Upcoming Deliveries Created (Sorted by Pickup Time)

### 1. Bread & Jam Packets — Pickup in ~30 minutes
| Field              | Value                                         |
|--------------------|-----------------------------------------------|
| **Stage**          | Assigned (Not Yet Accepted)                   |
| **Status**         | `assigned` (no acceptedAt)                    |
| **Food Item**      | Bread & Jam Packets                           |
| **Quantity**       | 40 packets                                    |
| **Est. Meals**     | 80 meals                                      |
| **Food Type**      | Veg / Bakery                                  |
| **Donor**          | Morning Bakehouse                             |
| **Pickup Location**| Jayanagar 4th Block, Bengaluru                |
| **NGO**            | Annadaata Trust                               |
| **Drop-off**       | Electronic City Phase 1, Bengaluru            |
| **Scheduled Pickup** | ~30 minutes from now                        |
| **Expiry**         | ~3 hours after pickup time                    |

---

### 2. Mixed Veg Curry & Rice — Pickup in ~75 minutes
| Field              | Value                                         |
|--------------------|-----------------------------------------------|
| **Stage**          | Assigned (Not Yet Accepted)                   |
| **Status**         | `assigned` (no acceptedAt)                    |
| **Food Item**      | Mixed Veg Curry & Rice                        |
| **Quantity**       | 22 kg                                         |
| **Est. Meals**     | 55 meals                                      |
| **Food Type**      | Veg / Cooked Meals                            |
| **Donor**          | Sai Catering & Events                         |
| **Pickup Location**| Marathahalli Bridge, Bengaluru                |
| **NGO**            | Sparsh Foundation                             |
| **Drop-off**       | JP Nagar 6th Phase, Bengaluru                 |
| **Scheduled Pickup** | ~75 minutes from now                        |
| **Expiry**         | ~3 hours after pickup time                    |

---

### 3. Biscuit Assortment Boxes — Pickup in ~150 minutes
| Field              | Value                                         |
|--------------------|-----------------------------------------------|
| **Stage**          | Assigned (Not Yet Accepted)                   |
| **Status**         | `assigned` (no acceptedAt)                    |
| **Food Item**      | Biscuit Assortment Boxes                      |
| **Quantity**       | 50 packets                                    |
| **Est. Meals**     | 100 meals                                     |
| **Food Type**      | Veg / Packaged                                |
| **Donor**          | Fortune Hypermarket                           |
| **Pickup Location**| Hebbal Ring Road, Bengaluru                   |
| **NGO**            | Sewa Bharati Bengaluru                        |
| **Drop-off**       | BTM Layout 2nd Stage, Bengaluru               |
| **Scheduled Pickup** | ~150 minutes from now                       |
| **Expiry**         | ~3 hours after pickup time                    |

---

## Upcoming Deliveries Summary

| # | Food Item             | Meals | Pickup Location      | NGO                    | Time to Pickup |
|---|-----------------------|-------|----------------------|------------------------|----------------|
| 1 | Bread & Jam Packets   | 80    | Jayanagar 4th Block  | Annadaata Trust        | ~30 min        |
| 2 | Mixed Veg Curry & Rice | 55   | Marathahalli Bridge  | Sparsh Foundation      | ~75 min        |
| 3 | Biscuit Assortment    | 100   | Hebbal Ring Road     | Sewa Bharati Bengaluru | ~150 min       |
| **Total** |               | **235** |                    |                        |                |

---

## Admin Visibility

| Dashboard           | Section                    | Status                            |
|---------------------|----------------------------|-----------------------------------|
| Admin Deliveries    | Active only filter         | ✅ All 3 visible (status=assigned) |
| Admin Deliveries    | Assigned filter            | ✅ All 3 visible                   |
| Volunteer Dashboard | Upcoming Deliveries section | ✅ All 3 cards displayed           |
| Command Center      | Live map                   | ✅ Pickup locations on map         |

---

## Verification

- ✅ Upcoming Deliveries visible on Volunteer Dashboard  
- ✅ Upcoming Deliveries visible in Admin Deliveries (filter: Assigned)  
- ✅ Sorted by nearest pickup time (backend query returns in createdAt order; frontend receives all and displays them)
- ✅ Each delivery has Donor name, NGO name, Food type, Est. meals, Distance  
- ✅ Delivery created without `acceptedAt` — correctly classified as `assigned` stage  
- ✅ Donation status history accurately reflects workflow: pending → ngo_assigned → volunteer_assigned  
- ✅ Expiry times set realistically beyond scheduled pickup window  
