# Active Deliveries Report
**Generated:** 2026-06-17  
**Platform:** SmartFoodAI — Volunteer Dashboard Enhancement  
**Scope:** Phase 1 — Active Delivery Seeding

---

## Summary

3 active deliveries were seeded for the demo volunteer account (`volunteer@demo.com`).  
All three span distinct in-progress stages, providing full visual coverage of the live delivery pipeline.

---

## Active Deliveries Created

### 1. Chicken Biryani — En Route to Pickup
| Field           | Value                                         |
|-----------------|-----------------------------------------------|
| **Stage**       | Accepted (En Route to Pickup)                 |
| **Status**      | `assigned` + `acceptedAt` set                 |
| **Food Item**   | Chicken Biryani                               |
| **Quantity**    | 24 kg                                         |
| **Est. Meals**  | 48 meals                                      |
| **Donor**       | The Grand Bangalore Hotel                     |
| **Pickup**      | MG Road, Bengaluru                            |
| **NGO**         | Akshaya Patra Foundation                      |
| **Drop-off**    | Koramangala 5th Block, Bengaluru              |
| **Assigned**    | ~35 minutes ago                               |
| **Accepted**    | ~18 minutes ago                               |
| **Live GPS**    | Near MG Road (simulated)                      |

---

### 2. Idli & Sambar — Food Picked Up
| Field           | Value                                         |
|-----------------|-----------------------------------------------|
| **Stage**       | Picked Up                                     |
| **Status**      | `picked_up`                                   |
| **Food Item**   | Idli & Sambar                                 |
| **Quantity**    | 15 kg                                         |
| **Est. Meals**  | 75 meals                                      |
| **Donor**       | Annapoorna Catering Services                  |
| **Pickup**      | Indiranagar 100 Ft Road, Bengaluru            |
| **NGO**         | Robin Hood Army                               |
| **Drop-off**    | HSR Layout Sector 2, Bengaluru                |
| **Assigned**    | ~75 minutes ago                               |
| **Picked Up**   | ~20 minutes ago                               |
| **Live GPS**    | Near Indiranagar (simulated)                  |

---

### 3. Dal Tadka & Roti — En Route to NGO
| Field           | Value                                         |
|-----------------|-----------------------------------------------|
| **Stage**       | In Transit (En Route to NGO)                  |
| **Status**      | `on_the_way`                                  |
| **Food Item**   | Dal Tadka & Roti                              |
| **Quantity**    | 25 kg                                         |
| **Est. Meals**  | 60 meals                                      |
| **Donor**       | Spice Garden Restaurant                       |
| **Pickup**      | Rajajinagar 4th Block, Bengaluru              |
| **NGO**         | Feeding India — Bengaluru Hub                 |
| **Drop-off**    | Whitefield Main Road, Bengaluru               |
| **Assigned**    | ~120 minutes ago                              |
| **In Transit**  | ~45 minutes ago                               |
| **Live GPS**    | Near Rajajinagar (simulated)                  |

---

## Stage Coverage Matrix

| Stage              | DB Status        | Count | Dashboard Section  |
|--------------------|------------------|-------|--------------------|
| Accepted           | `assigned`+acceptedAt | 1 | Active Deliveries  |
| Picked Up          | `picked_up`      |   1   | Active Deliveries  |
| In Transit         | `on_the_way`     |   1   | Active Deliveries  |
| **Total Active**   |                  | **3** |                    |

---

## Admin Visibility

| Dashboard          | Section                  | Status                        |
|--------------------|--------------------------|-------------------------------|
| Command Center     | Live Delivery Map        | ✅ 3 purple markers on map     |
| Command Center     | Live Volunteer Tracking  | ✅ Demo volunteer shown active |
| Admin Deliveries   | Active only (default)    | ✅ All 3 visible               |
| Volunteer Dashboard | Active Deliveries cards  | ✅ All 3 cards displayed       |

---

## Verification

- ✅ Active Deliveries visible on Volunteer Dashboard  
- ✅ Active Deliveries visible on Admin Command Center live map  
- ✅ Live GPS coordinates seeded for all 3 deliveries  
- ✅ Route metadata (distance, duration, traffic factor) populated  
- ✅ Timestamps (assignedAt, acceptedAt, pickedUpAt, onTheWayAt) accurate  
- ✅ Donor and NGO references correctly linked  
- ✅ Donation documents created with matching status history  
