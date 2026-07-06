/* eslint-disable no-console */
// Active & Upcoming Delivery seeder — run via: node utils/seedActiveDeliveries.js
// Seeds active deliveries (En Route, Picked Up, In Transit) and upcoming deliveries
// (Assigned) for the demo volunteer. Also seeds rich notifications and updates stats.
// Safe to re-run — skips if active deliveries already exist.

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');
const Notification = require('../models/Notification');

// ---------------------------------------------------------------------------
// Realistic data pools
// ---------------------------------------------------------------------------

const FOOD_ITEMS = [
  { name: 'Chicken Biryani', category: 'cooked_meals', foodType: 'non_veg', meals: 48, qty: { value: 24, unit: 'kg' } },
  { name: 'Dal Tadka & Roti', category: 'cooked_meals', foodType: 'veg', meals: 60, qty: { value: 25, unit: 'kg' } },
  { name: 'Idli & Sambar', category: 'cooked_meals', foodType: 'veg', meals: 75, qty: { value: 15, unit: 'kg' } },
  { name: 'Paneer Butter Masala', category: 'cooked_meals', foodType: 'veg', meals: 30, qty: { value: 10, unit: 'kg' } },
  { name: 'Mixed Veg Curry & Rice', category: 'cooked_meals', foodType: 'veg', meals: 55, qty: { value: 22, unit: 'kg' } },
  { name: 'Bread & Jam Packets', category: 'bakery', foodType: 'veg', meals: 80, qty: { value: 40, unit: 'packets' } },
  { name: 'Puri & Aloo Sabzi', category: 'cooked_meals', foodType: 'veg', meals: 50, qty: { value: 20, unit: 'kg' } },
  { name: 'Khichdi & Papad', category: 'cooked_meals', foodType: 'veg', meals: 45, qty: { value: 18, unit: 'kg' } },
  { name: 'Banana Bunch (Fresh)', category: 'produce', foodType: 'vegan', meals: 70, qty: { value: 30, unit: 'kg' } },
  { name: 'Biscuit Assortment Boxes', category: 'packaged', foodType: 'veg', meals: 100, qty: { value: 50, unit: 'packets' } },
];

const LOCATIONS = [
  { address: 'MG Road, Bengaluru', coordinates: [77.6065, 12.9757], city: 'Bengaluru' },
  { address: 'Indiranagar 100 Ft Road, Bengaluru', coordinates: [77.6408, 12.9783], city: 'Bengaluru' },
  { address: 'Koramangala 5th Block, Bengaluru', coordinates: [77.6245, 12.9352], city: 'Bengaluru' },
  { address: 'Jayanagar 4th Block, Bengaluru', coordinates: [77.5854, 12.9246], city: 'Bengaluru' },
  { address: 'Whitefield Main Road, Bengaluru', coordinates: [77.7480, 12.9698], city: 'Bengaluru' },
  { address: 'Hebbal Ring Road, Bengaluru', coordinates: [77.5944, 13.0359], city: 'Bengaluru' },
  { address: 'HSR Layout Sector 2, Bengaluru', coordinates: [77.6476, 12.9116], city: 'Bengaluru' },
  { address: 'BTM Layout 2nd Stage, Bengaluru', coordinates: [77.6101, 12.9166], city: 'Bengaluru' },
  { address: 'Marathahalli Bridge, Bengaluru', coordinates: [77.7014, 12.9591], city: 'Bengaluru' },
  { address: 'Rajajinagar 4th Block, Bengaluru', coordinates: [77.5526, 12.9955], city: 'Bengaluru' },
  { address: 'JP Nagar 6th Phase, Bengaluru', coordinates: [77.5856, 12.9082], city: 'Bengaluru' },
  { address: 'Electronic City Phase 1, Bengaluru', coordinates: [77.6622, 12.8459], city: 'Bengaluru' },
  { address: 'Domlur 2nd Stage, Bengaluru', coordinates: [77.6403, 12.9611], city: 'Bengaluru' },
  { address: 'Yelahanka New Town, Bengaluru', coordinates: [77.5963, 13.1007], city: 'Bengaluru' },
  { address: 'Bannerghatta Road, Bengaluru', coordinates: [77.5931, 12.8952], city: 'Bengaluru' },
];

// Active delivery configs — three different live stages
const ACTIVE_CONFIGS = [
  {
    deliveryStatus: 'assigned',
    acceptedAt: true,        // stage = 'accepted' (En Route to Pickup)
    foodIdx: 0,              // Chicken Biryani
    pickupIdx: 0,            // MG Road (donor pickup)
    dropIdx: 2,              // Koramangala (NGO)
    minutesAgoAssigned: 35,
    minutesAgoAccepted: 18,
    ngoName: 'Akshaya Patra Foundation',
    donorOrgName: 'The Grand Bangalore Hotel',
  },
  {
    deliveryStatus: 'picked_up',
    acceptedAt: true,        // stage = 'picked_up' (Food Picked Up)
    foodIdx: 2,              // Idli & Sambar
    pickupIdx: 1,            // Indiranagar
    dropIdx: 6,              // HSR Layout
    minutesAgoAssigned: 75,
    minutesAgoAccepted: 55,
    minutesAgoPickedUp: 20,
    ngoName: 'Robin Hood Army',
    donorOrgName: 'Annapoorna Catering Services',
  },
  {
    deliveryStatus: 'on_the_way',
    acceptedAt: true,        // stage = 'in_transit' (En Route to NGO)
    foodIdx: 1,              // Dal Tadka & Roti
    pickupIdx: 9,            // Rajajinagar
    dropIdx: 4,              // Whitefield
    minutesAgoAssigned: 120,
    minutesAgoAccepted: 100,
    minutesAgoPickedUp: 60,
    minutesAgoOnTheWay: 45,
    ngoName: 'Feeding India — Bengaluru Hub',
    donorOrgName: 'Spice Garden Restaurant',
  },
];

// Upcoming delivery configs — three assigned-but-not-accepted deliveries
const UPCOMING_CONFIGS = [
  {
    foodIdx: 5,              // Bread & Jam
    pickupIdx: 3,            // Jayanagar
    dropIdx: 11,             // Electronic City
    minutesFromNowPickup: 30,
    ngoName: 'Annadaata Trust',
    donorOrgName: 'Morning Bakehouse',
  },
  {
    foodIdx: 4,              // Mixed Veg Curry & Rice
    pickupIdx: 8,            // Marathahalli
    dropIdx: 10,             // JP Nagar
    minutesFromNowPickup: 75,
    ngoName: 'Sparsh Foundation',
    donorOrgName: 'Sai Catering & Events',
  },
  {
    foodIdx: 9,              // Biscuit Boxes
    pickupIdx: 5,            // Hebbal
    dropIdx: 7,              // BTM Layout
    minutesFromNowPickup: 150,
    ngoName: 'Sewa Bharati Bengaluru',
    donorOrgName: 'Fortune Hypermarket',
  },
];

const ACTIVE_NOTIFICATIONS = [
  {
    title: 'New delivery assigned!',
    message: 'You\'ve been assigned a new Chicken Biryani delivery from The Grand Bangalore Hotel. Please accept and head to pickup.',
    type: 'volunteer_assignment',
    priority: 'high',
    isRead: false,
    minutesAgo: 35,
  },
  {
    title: 'Pickup reminder — Idli & Sambar',
    message: 'Reminder: Pick up Idli & Sambar (75 meals) from Annapoorna Catering Services, Indiranagar. ETA to pickup: ~8 min.',
    type: 'status_update',
    priority: 'normal',
    isRead: false,
    minutesAgo: 22,
  },
  {
    title: 'Route updated for your delivery',
    message: 'A faster route via Outer Ring Road has been suggested for your Dal Tadka delivery to Whitefield. ETA improved by 7 min.',
    type: 'status_update',
    priority: 'low',
    isRead: false,
    minutesAgo: 40,
  },
  {
    title: 'Upcoming delivery in 30 minutes',
    message: 'You have a Bread & Jam delivery starting in 30 minutes from Morning Bakehouse, Jayanagar. Get ready!',
    type: 'volunteer_assignment',
    priority: 'normal',
    isRead: false,
    minutesAgo: 5,
  },
  {
    title: 'Delivery completed — Chapati & Sabzi',
    message: 'Excellent work! Your delivery of Chapati & Sabzi to Robin Hood Army was marked delivered. +10 reward points added.',
    type: 'delivery_completed',
    priority: 'high',
    isRead: true,
    minutesAgo: 180,
  },
  {
    title: 'NGO confirmed receipt — Banana Bunch',
    message: 'Sparsh Foundation confirmed receipt of Banana Bunch (70 meals). Thank you for your service — you made a difference today!',
    type: 'delivery_completed',
    priority: 'high',
    isRead: true,
    minutesAgo: 300,
  },
  {
    title: 'Delivery rating received — 5 stars!',
    message: 'Akshaya Patra Foundation rated your last delivery 5 ★. Feedback: "Punctual, careful, and friendly. Excellent volunteer!"',
    type: 'status_update',
    priority: 'normal',
    isRead: true,
    minutesAgo: 420,
  },
  {
    title: 'Urgent delivery request nearby!',
    message: 'A high-priority food donation (cooked meals, expiring in 2 hours) needs a volunteer near Hebbal. Act fast — tap to view.',
    type: 'emergency_alert',
    priority: 'urgent',
    isRead: true,
    minutesAgo: 600,
  },
  {
    title: 'Volunteer score updated',
    message: 'Your volunteer score increased to 205 based on your recent 5-delivery streak. You\'re in the Top 10% this week!',
    type: 'system',
    priority: 'low',
    isRead: true,
    minutesAgo: 720,
  },
  {
    title: 'New donation available nearby',
    message: 'A fresh Paneer Butter Masala donation (30 meals) is available 1.8 km from your current location. Check your deliveries list.',
    type: 'new_donation',
    priority: 'normal',
    isRead: true,
    minutesAgo: 900,
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const minutesAgo = (m) => new Date(Date.now() - m * 60_000);
const minutesFromNow = (m) => new Date(Date.now() + m * 60_000);

const makeLocation = (loc) => ({
  type: 'Point',
  coordinates: loc.coordinates,
  address: loc.address,
  city: loc.city || 'Bengaluru',
  state: 'Karnataka',
  country: 'India',
  pincode: '560001',
});

// ---------------------------------------------------------------------------
// Seed function
// ---------------------------------------------------------------------------

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');
  console.log('');

  // Find demo users
  const volunteer = await User.findOne({ email: 'volunteer@demo.com' });
  const donor = await User.findOne({ email: 'donor@demo.com' });
  const ngo = await User.findOne({ email: 'ngo@demo.com' });

  if (!volunteer) {
    console.error('Demo volunteer not found. Run: node utils/seedData.js first.');
    process.exit(1);
  }
  if (!donor || !ngo) {
    console.error('Demo donor/NGO not found. Run: node utils/seedData.js first.');
    process.exit(1);
  }

  console.log(`Volunteer: ${volunteer.name} (${volunteer._id})`);
  console.log(`Donor:     ${donor.name} (${donor._id})`);
  console.log(`NGO:       ${ngo.name} (${ngo._id})`);
  console.log('');

  // -------------------------------------------------------------------------
  // Phase 1: Active Deliveries
  // -------------------------------------------------------------------------
  const existingActive = await Delivery.countDocuments({
    volunteer: volunteer._id,
    status: { $in: ['assigned', 'picked_up', 'on_the_way'] },
  });

  if (existingActive >= 3) {
    console.log(`Demo volunteer already has ${existingActive} active deliveries. Skipping active delivery seed.`);
  } else {
    console.log('--- Phase 1: Seeding Active Deliveries ---');
    let activeCreated = 0;

    for (const cfg of ACTIVE_CONFIGS) {
      const food = FOOD_ITEMS[cfg.foodIdx];
      const pickup = LOCATIONS[cfg.pickupIdx];
      const drop = LOCATIONS[cfg.dropIdx];

      const assignedAt = minutesAgo(cfg.minutesAgoAssigned);
      const acceptedAt = cfg.acceptedAt ? minutesAgo(cfg.minutesAgoAccepted) : undefined;
      const pickedUpAt = cfg.minutesAgoPickedUp ? minutesAgo(cfg.minutesAgoPickedUp) : undefined;
      const onTheWayAt = cfg.minutesAgoOnTheWay ? minutesAgo(cfg.minutesAgoOnTheWay) : undefined;
      const expiryTime = minutesFromNow(60 + Math.random() * 120);

      const donationStatus =
        cfg.deliveryStatus === 'on_the_way' ? 'in_transit' :
        cfg.deliveryStatus === 'picked_up' ? 'picked_up' : 'volunteer_assigned';

      const statusHistory = [
        { status: 'pending', changedAt: minutesAgo(cfg.minutesAgoAssigned + 60), changedBy: donor._id },
        { status: 'ngo_assigned', changedAt: minutesAgo(cfg.minutesAgoAssigned + 30), changedBy: ngo._id },
        { status: 'volunteer_assigned', changedAt: assignedAt, changedBy: ngo._id },
      ];
      if (pickedUpAt) statusHistory.push({ status: 'picked_up', changedAt: pickedUpAt, changedBy: volunteer._id });
      if (onTheWayAt) statusHistory.push({ status: 'in_transit', changedAt: onTheWayAt, changedBy: volunteer._id });

      const donation = await Donation.create({
        donor: donor._id,
        foodName: food.name,
        quantity: food.qty,
        estimatedMeals: food.meals,
        category: food.category,
        foodType: food.foodType,
        description: `${food.name} freshly prepared by ${cfg.donorOrgName} for community distribution.`,
        expiryTime,
        pickupLocation: makeLocation(pickup),
        status: donationStatus,
        assignedNgo: ngo._id,
        assignedVolunteer: volunteer._id,
        statusHistory,
        createdAt: minutesAgo(cfg.minutesAgoAssigned + 60),
      });

      const timestamps_ = { assignedAt };
      if (acceptedAt) timestamps_.acceptedAt = acceptedAt;
      if (pickedUpAt) timestamps_.pickedUpAt = pickedUpAt;
      if (onTheWayAt) timestamps_.onTheWayAt = onTheWayAt;

      // Simulate volunteer near pickup for active deliveries
      const liveCoords = [
        pickup.coordinates[0] + (Math.random() - 0.5) * 0.01,
        pickup.coordinates[1] + (Math.random() - 0.5) * 0.01,
      ];

      await Delivery.create({
        donation: donation._id,
        donor: donor._id,
        ngo: ngo._id,
        volunteer: volunteer._id,
        pickupLocation: makeLocation(pickup),
        dropoffLocation: makeLocation(drop),
        status: cfg.deliveryStatus,
        liveLocation: {
          type: 'Point',
          coordinates: liveCoords,
          address: `Near ${pickup.address}`,
          city: 'Bengaluru',
          state: 'Karnataka',
          country: 'India',
          pincode: '560001',
        },
        lastLocationUpdate: minutesAgo(2),
        timestamps_,
        route: {
          distanceMeters: Math.round((4 + Math.random() * 10) * 1000),
          durationSeconds: Math.round((15 + Math.random() * 25) * 60),
          trafficFactor: 1.1 + Math.random() * 0.3,
        },
        createdAt: minutesAgo(cfg.minutesAgoAssigned + 60),
      });

      const stage =
        cfg.deliveryStatus === 'on_the_way' ? 'in_transit' :
        cfg.deliveryStatus === 'picked_up' ? 'picked_up' : 'accepted';

      console.log(`  CREATED active delivery: ${food.name} [stage=${stage}] → ${cfg.ngoName}`);
      activeCreated++;
    }

    console.log(`  Created ${activeCreated} active deliveries.`);
    console.log('');
  }

  // -------------------------------------------------------------------------
  // Phase 2: Upcoming Deliveries
  // -------------------------------------------------------------------------
  const existingUpcoming = await Delivery.countDocuments({
    volunteer: volunteer._id,
    status: 'assigned',
    'timestamps_.acceptedAt': { $exists: false },
  });

  if (existingUpcoming >= 3) {
    console.log(`Demo volunteer already has ${existingUpcoming} upcoming deliveries. Skipping upcoming delivery seed.`);
  } else {
    console.log('--- Phase 2: Seeding Upcoming Deliveries ---');
    let upcomingCreated = 0;

    for (const cfg of UPCOMING_CONFIGS) {
      const food = FOOD_ITEMS[cfg.foodIdx];
      const pickup = LOCATIONS[cfg.pickupIdx];
      const drop = LOCATIONS[cfg.dropIdx];

      const scheduledPickup = minutesFromNow(cfg.minutesFromNowPickup);
      const assignedAt = minutesAgo(10 + Math.random() * 20);
      const expiryTime = new Date(scheduledPickup.getTime() + 3 * 60 * 60 * 1000);

      const donation = await Donation.create({
        donor: donor._id,
        foodName: food.name,
        quantity: food.qty,
        estimatedMeals: food.meals,
        category: food.category,
        foodType: food.foodType,
        description: `${food.name} from ${cfg.donorOrgName} — scheduled pickup at ${scheduledPickup.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}.`,
        expiryTime,
        pickupLocation: makeLocation(pickup),
        status: 'volunteer_assigned',
        assignedNgo: ngo._id,
        assignedVolunteer: volunteer._id,
        statusHistory: [
          { status: 'pending', changedAt: minutesAgo(60 + Math.random() * 60), changedBy: donor._id },
          { status: 'ngo_assigned', changedAt: minutesAgo(40 + Math.random() * 30), changedBy: ngo._id },
          { status: 'volunteer_assigned', changedAt: assignedAt, changedBy: ngo._id },
        ],
        createdAt: minutesAgo(90 + Math.random() * 60),
      });

      await Delivery.create({
        donation: donation._id,
        donor: donor._id,
        ngo: ngo._id,
        volunteer: volunteer._id,
        pickupLocation: makeLocation(pickup),
        dropoffLocation: makeLocation(drop),
        status: 'assigned',
        timestamps_: { assignedAt },
        route: {
          distanceMeters: Math.round((5 + Math.random() * 12) * 1000),
          durationSeconds: Math.round((18 + Math.random() * 30) * 60),
          trafficFactor: 1.0 + Math.random() * 0.2,
        },
        createdAt: minutesAgo(60 + Math.random() * 30),
      });

      console.log(`  CREATED upcoming delivery: ${food.name} [pickup in ~${cfg.minutesFromNowPickup} min] → ${cfg.ngoName}`);
      upcomingCreated++;
    }

    console.log(`  Created ${upcomingCreated} upcoming deliveries.`);
    console.log('');
  }

  // -------------------------------------------------------------------------
  // Phase 4: Notifications
  // -------------------------------------------------------------------------
  const existingNotifs = await Notification.countDocuments({ recipient: volunteer._id });

  if (existingNotifs >= 8) {
    console.log(`Demo volunteer already has ${existingNotifs} notifications. Skipping notification seed.`);
  } else {
    console.log('--- Phase 4: Seeding Notifications ---');
    const notifDocs = ACTIVE_NOTIFICATIONS.map((n) => ({
      recipient: volunteer._id,
      type: n.type,
      title: n.title,
      message: n.message,
      priority: n.priority,
      isRead: n.isRead,
      createdAt: minutesAgo(n.minutesAgo),
      updatedAt: minutesAgo(n.minutesAgo),
    }));

    await Notification.insertMany(notifDocs);
    console.log(`  Created ${notifDocs.length} notifications.`);
    console.log('');
  }

  // -------------------------------------------------------------------------
  // Phase 3: Volunteer Statistics Update
  // -------------------------------------------------------------------------
  console.log('--- Phase 3: Updating Volunteer Statistics ---');

  const [deliveredCount, allRated] = await Promise.all([
    Delivery.countDocuments({ volunteer: volunteer._id, status: 'delivered' }),
    Delivery.find({ volunteer: volunteer._id, 'ngoRatingOfVolunteer.score': { $exists: true } })
      .select('ngoRatingOfVolunteer')
      .lean(),
  ]);

  const avgRating = allRated.length
    ? Math.round((allRated.reduce((s, d) => s + d.ngoRatingOfVolunteer.score, 0) / allRated.length) * 10) / 10
    : 4.5;

  const totalScore = Math.min(500, deliveredCount * 5 + 55);
  const rewardsPoints = Math.min(1000, deliveredCount * 10 + 110);

  await User.findByIdAndUpdate(volunteer._id, {
    $set: {
      'volunteerProfile.completedDeliveries': deliveredCount,
      'volunteerProfile.rating': avgRating,
      'volunteerProfile.score': totalScore,
      'volunteerProfile.rewardsPoints': rewardsPoints,
      'volunteerProfile.isAvailable': true,
    },
  });

  console.log(`  Completed deliveries : ${deliveredCount}`);
  console.log(`  Average rating       : ${avgRating} ★`);
  console.log(`  Volunteer score      : ${totalScore}`);
  console.log(`  Rewards points       : ${rewardsPoints}`);
  console.log('');

  // -------------------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------------------
  const [finalActive, finalUpcoming, finalNotifs] = await Promise.all([
    Delivery.countDocuments({ volunteer: volunteer._id, status: { $in: ['assigned', 'picked_up', 'on_the_way'] } }),
    Delivery.countDocuments({ volunteer: volunteer._id, status: 'assigned', 'timestamps_.acceptedAt': { $exists: false } }),
    Notification.countDocuments({ recipient: volunteer._id }),
  ]);

  console.log('=== Seed Summary ===');
  console.log(`Active deliveries (assigned/picked_up/on_the_way) : ${finalActive}`);
  console.log(`Upcoming deliveries (assigned, not accepted)       : ${finalUpcoming}`);
  console.log(`Total notifications                                : ${finalNotifs}`);
  console.log(`Completed deliveries (delivered)                   : ${deliveredCount}`);
  console.log('');
  console.log('Active delivery seed complete. Volunteer Dashboard is ready.');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  console.error(err.stack);
  process.exit(1);
});
