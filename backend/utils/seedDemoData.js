/* eslint-disable no-console */
/**
 * Demo data seeder — tops up the database to demo-ready levels.
 * Targets: 50+ donors, 20+ NGOs, 80+ volunteers, 300+ donations, active deliveries.
 * Safe to re-run (idempotent — skips existing records).
 * Run: node utils/seedDemoData.js
 */

require('dotenv').config();
const mongoose = require('mongoose');

const User = require('../models/User');
const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');
const Notification = require('../models/Notification');
const AIModel = require('../models/AIModel');
const AuditLog = require('../models/AuditLog');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smartfood-ai-dev';

// ── helpers ──────────────────────────────────────────────────────────────────
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[rand(0, arr.length - 1)];
const randF = (min, max, dp = 1) => parseFloat((Math.random() * (max - min) + min).toFixed(dp));
const daysAgo = (n) => new Date(Date.now() - n * 86400_000);
const hoursAgo = (n) => new Date(Date.now() - n * 3_600_000);
const minsAgo = (n) => new Date(Date.now() - n * 60_000);

const BLR_LOCATIONS = [
  { coordinates: [77.5946, 12.9716], address: 'MG Road, Bengaluru' },
  { coordinates: [77.6068, 12.9606], address: 'Indiranagar, Bengaluru' },
  { coordinates: [77.6010, 12.9550], address: 'Domlur, Bengaluru' },
  { coordinates: [77.5775, 12.9698], address: 'Cubbon Park, Bengaluru' },
  { coordinates: [77.6400, 12.9352], address: 'Koramangala, Bengaluru' },
  { coordinates: [77.6246, 12.9121], address: 'HSR Layout, Bengaluru' },
  { coordinates: [77.5519, 12.9719], address: 'Rajajinagar, Bengaluru' },
  { coordinates: [77.5741, 13.0297], address: 'Hebbal, Bengaluru' },
  { coordinates: [77.6466, 12.9082], address: 'Bellandur, Bengaluru' },
  { coordinates: [77.6094, 12.9352], address: 'BTM Layout, Bengaluru' },
  { coordinates: [77.5538, 12.9350], address: 'Jayanagar, Bengaluru' },
  { coordinates: [77.6209, 13.0100], address: 'Ulsoor, Bengaluru' },
  { coordinates: [77.5870, 12.9259], address: 'Banashankari, Bengaluru' },
  { coordinates: [77.6414, 12.9770], address: 'CV Raman Nagar, Bengaluru' },
  { coordinates: [77.5677, 13.0100], address: 'Malleswaram, Bengaluru' },
  { coordinates: [77.5897, 13.0358], address: 'Yeshwanthpur, Bengaluru' },
  { coordinates: [77.6230, 12.9005], address: 'Electronic City, Bengaluru' },
  { coordinates: [77.7056, 12.9716], address: 'Whitefield, Bengaluru' },
  { coordinates: [77.5480, 12.9010], address: 'JP Nagar, Bengaluru' },
  { coordinates: [77.6762, 13.0100], address: 'KR Puram, Bengaluru' },
];

const EXTRA_DONOR_ORGS = [
  'Kamath Lunch Home', 'Taj Vivanta Catering', 'MTR Foods Kitchen',
  'Barbeque Nation BLR', 'Empire Restaurant', 'Meghana Foods',
  'Brahmin\'s Coffee Bar', 'Vidyarthi Bhavan', 'Airlines Hotel',
  'Hotel Darshini', 'Shanti Sagar Restaurant', 'Sukh Sagar Hotel',
  'Udupi Palace', 'Halli Mane Restaurant', 'Chutney Chang',
  'Toit Brewpub', 'Truffles BLR', 'Corner House Ice Cream',
  'Juice Junction', 'Cooker Bar and Kitchen', 'Café Coffee Day HQ',
  'Maplai Restaurant', 'Onesta Pizza', 'Thindi Beedi Kitchen',
  'Flying Saucer Café', 'Chinita Mexican', 'Fava Restaurant',
  'Glen\'s Bakehouse', 'Bangalore Food Events', 'City Corp Canteen',
];

const EXTRA_NGO_NAMES = [
  'Bangalore City Mission', 'Seva Bharathi Karnataka', 'Parikrama Foundation',
  'Catalysts for Social Action', 'BOSCO Mane NGO', 'Samarthanam Trust',
  'Ashraya Initiative', 'Snehadeep Society', 'Prayas India Bengaluru',
  'Stree Jagruti Samiti',
];

const EXTRA_VOL_NAMES = [
  'Aditya Kumar', 'Bhavana Shetty', 'Chirag Jain', 'Deepa Menon', 'Esha Pillai',
  'Faisal Khan', 'Geetha Nair', 'Harsha Vardhan', 'Ishaan Reddy', 'Jaya Lakshmi',
  'Kiran Rao', 'Lalitha Prasad', 'Mithun Gowda', 'Nandita Sharma', 'Omkar Patil',
  'Pavithra Bhat', 'Quresh Ali', 'Rekha Deshpande', 'Sagar Hegde', 'Tanya Singh',
  'Uma Devi', 'Varun Nambiar', 'Waqar Iqbal', 'Yamini Raju', 'Zara Thomas',
  'Abhijit More', 'Bindu Krishnan', 'Chandrashekhar', 'Divyashree Rao', 'Eknath Patil',
];

const FOOD_NAMES = [
  'Biryani (Chicken)', 'Dal Makhani', 'Veg Pulao', 'Chole Bhature',
  'Paneer Butter Masala', 'Fried Rice', 'Mixed Vegetables', 'Sambar Rice',
  'Idli Sambar', 'Masala Dosa', 'Bread Pudding', 'Rajma Chawal',
  'Pasta with Tomato Sauce', 'Vegetable Soup', 'Chapati with Sabzi',
  'Lemon Rice', 'Curd Rice', 'Poha', 'Upma', 'Pav Bhaji',
  'Misal Pav', 'Sabudana Khichdi', 'Khichdi', 'Fruit Salad',
  'Sandwiches (Assorted)', 'Fresh Milk', 'Assorted Sweets',
  'Leftover Wedding Food', 'Bakery Items', 'Cooked Rice',
  'Veg Burger Patties', 'Gulab Jamun', 'Jalebi', 'Aloo Paratha',
  'Mutton Curry', 'Fish Curry', 'Egg Rice', 'Bread Omelette',
  'Fresh Juice (Mixed)', 'Salad Bowl', 'Pakoda Mix', 'Dosa Batter',
];

const FOOD_CATEGORIES = ['cooked_meals', 'bakery', 'produce', 'packaged', 'dairy', 'beverages', 'other'];
const FOOD_TYPES = ['veg', 'non_veg', 'vegan', 'mixed'];
const VEHICLE_TYPES = ['bike', 'car', 'van', 'on_foot', 'other'];

const NOTIF_MESSAGES = {
  new_donation: (food) => ({ title: 'New Donation Available', message: `A new donation of ${food} is available near you. Claim it before it expires!` }),
  ngo_acceptance: (ngo) => ({ title: 'NGO Accepted Your Donation', message: `${ngo} has accepted your donation and will coordinate pickup shortly.` }),
  volunteer_assignment: (vol) => ({ title: 'Volunteer Assigned', message: `${vol} will be picking up your donation. They're on their way!` }),
  status_update: (status) => ({ title: 'Delivery Status Updated', message: `Your donation status has been updated to: ${status.replace(/_/g, ' ')}.` }),
  delivery_completed: (food) => ({ title: 'Delivery Completed!', message: `${food} has been successfully delivered. Thank you for your contribution!` }),
  emergency_alert: () => ({ title: 'Emergency Food Needed', message: 'High demand alert in your area. Please consider donating if you have surplus food.' }),
  account_approval: () => ({ title: 'Account Approved', message: 'Your SmartFood AI account has been approved! You can now start using all features.' }),
  system: () => ({ title: 'System Update', message: 'SmartFood AI has been updated with new features. Check your dashboard for more details.' }),
};

// ── Step 1: Add more users ────────────────────────────────────────────────────
async function topUpUsers() {
  console.log('\n[1/6] Topping up users to targets…');

  const allDonors = await User.find({ role: 'donor' }).lean();
  const allNgos = await User.find({ role: 'ngo' }).lean();
  const allVols = await User.find({ role: 'volunteer' }).lean();

  const newDonors = [];
  const newNgos = [];
  const newVols = [];

  // Add donors to reach 50 total
  let donorIdx = 21;
  while (allDonors.length + newDonors.length < 50) {
    const email = `donor${donorIdx}@seed.smartfoodai.com`;
    const exists = await User.findOne({ email }).lean();
    if (!exists) {
      const orgName = EXTRA_DONOR_ORGS[(donorIdx - 21) % EXTRA_DONOR_ORGS.length];
      const user = new User({
        name: orgName,
        email,
        password: 'Seed@1234',
        role: 'donor',
        isEmailVerified: true,
        approvalStatus: 'not_required',
        isActive: true,
        location: { ...pick(BLR_LOCATIONS), type: 'Point' },
        donorProfile: {
          organizationName: orgName,
          donorType: pick(['restaurant', 'hotel', 'catering', 'individual', 'other']),
          totalDonations: rand(1, 40),
          mealsSaved: rand(20, 800),
          impactScore: rand(5, 200),
        },
        lastSeen: daysAgo(rand(0, 5)),
      });
      await user.save();
      newDonors.push(user);
    }
    donorIdx++;
  }
  console.log(`  ✓ Added ${newDonors.length} donors (total: ${allDonors.length + newDonors.length})`);

  // Add NGOs to reach 23 total
  let ngoIdx = 16;
  while (allNgos.length + newNgos.length < 23) {
    const email = `ngo${ngoIdx}@seed.smartfoodai.com`;
    const exists = await User.findOne({ email }).lean();
    if (!exists) {
      const orgName = EXTRA_NGO_NAMES[(ngoIdx - 16) % EXTRA_NGO_NAMES.length];
      const user = new User({
        name: orgName,
        email,
        password: 'Seed@1234',
        role: 'ngo',
        isEmailVerified: true,
        approvalStatus: 'approved',
        isActive: true,
        location: { ...pick(BLR_LOCATIONS), type: 'Point' },
        ngoProfile: {
          organizationName: orgName,
          registrationNumber: `NGO-BLR-${2000 + ngoIdx}`,
          capacity: rand(80, 600),
          beneficiariesServed: rand(200, 8000),
          foodReceived: rand(100, 3000),
          mealsDistributed: rand(500, 20000),
          rating: randF(3.8, 5.0),
          isVerified: true,
        },
        lastSeen: daysAgo(rand(0, 2)),
      });
      await user.save();
      newNgos.push(user);
    }
    ngoIdx++;
  }
  console.log(`  ✓ Added ${newNgos.length} NGOs (total: ${allNgos.length + newNgos.length})`);

  // Add volunteers to reach 82 total
  let volIdx = 21;
  while (allVols.length + newVols.length < 82) {
    const email = `volunteer${volIdx}@seed.smartfoodai.com`;
    const exists = await User.findOne({ email }).lean();
    if (!exists) {
      const volName = EXTRA_VOL_NAMES[(volIdx - 21) % EXTRA_VOL_NAMES.length];
      const completedDeliveries = rand(0, 120);
      const user = new User({
        name: volName,
        email,
        password: 'Seed@1234',
        role: 'volunteer',
        isEmailVerified: true,
        approvalStatus: 'approved',
        isActive: true,
        location: { ...pick(BLR_LOCATIONS), type: 'Point' },
        volunteerProfile: {
          vehicleType: pick(VEHICLE_TYPES),
          isAvailable: rand(0, 3) > 0, // 75% available
          completedDeliveries,
          rating: randF(3.2, 5.0),
          score: completedDeliveries * rand(3, 8),
          rewardsPoints: completedDeliveries * rand(5, 15),
        },
        lastSeen: daysAgo(rand(0, 2)),
      });
      await user.save();
      newVols.push(user);
    }
    volIdx++;
  }
  console.log(`  ✓ Added ${newVols.length} volunteers (total: ${allVols.length + newVols.length})`);
}

// ── Step 2: Top up donations ──────────────────────────────────────────────────
async function topUpDonations() {
  console.log('\n[2/6] Creating donations to reach 300+ total…');

  const currentCount = await Donation.countDocuments();
  if (currentCount >= 300) {
    console.log(`  ✓ Already have ${currentCount} donations — skipping`);
    return;
  }

  const donors = await User.find({ role: 'donor' }).lean();
  const ngos = await User.find({ role: 'ngo', approvalStatus: 'approved' }).lean();
  const volunteers = await User.find({ role: 'volunteer', approvalStatus: 'approved' }).lean();

  const needed = 300 - currentCount + 20; // add 20 buffer
  let created = 0;

  // Status distribution for historical data
  const STATUS_POOL = [
    ...Array(55).fill('delivered'),
    ...Array(10).fill('in_transit'),
    ...Array(8).fill('picked_up'),
    ...Array(8).fill('volunteer_assigned'),
    ...Array(6).fill('ngo_assigned'),
    ...Array(8).fill('pending'),
    ...Array(3).fill('cancelled'),
    ...Array(2).fill('expired'),
  ];

  for (let i = 0; i < needed; i++) {
    const daysBack = rand(0, 180);
    const createdAt = daysAgo(daysBack);
    const expiryAt = new Date(createdAt.getTime() + rand(3, 20) * 3_600_000);
    const donor = pick(donors);
    const status = pick(STATUS_POOL);
    const loc = pick(BLR_LOCATIONS);
    const qty = rand(2, 80);
    const unit = pick(['kg', 'plates', 'packets', 'servings']);
    const meals = unit === 'kg' ? qty * 4 : unit === 'plates' ? qty : qty * 2;
    const category = pick(FOOD_CATEGORIES);
    const foodType = pick(FOOD_TYPES);
    const foodName = pick(FOOD_NAMES);
    const ngo = pick(ngos);
    const volunteer = pick(volunteers);

    const isDelivered = status === 'delivered';
    const hasNgo = ['ngo_assigned', 'volunteer_assigned', 'picked_up', 'in_transit', 'delivered'].includes(status);
    const hasVol = ['volunteer_assigned', 'picked_up', 'in_transit', 'delivered'].includes(status);

    const statusHistory = [{ status: 'pending', timestamp: createdAt, note: 'Donation submitted' }];
    if (hasNgo) statusHistory.push({ status: 'ngo_assigned', timestamp: new Date(createdAt.getTime() + rand(30, 90) * 60_000), note: 'NGO accepted' });
    if (hasVol) statusHistory.push({ status: 'volunteer_assigned', timestamp: new Date(createdAt.getTime() + rand(90, 180) * 60_000), note: 'Volunteer assigned' });
    if (['picked_up', 'in_transit', 'delivered'].includes(status)) statusHistory.push({ status: 'picked_up', timestamp: new Date(createdAt.getTime() + rand(120, 240) * 60_000), note: 'Food picked up' });
    if (['in_transit', 'delivered'].includes(status)) statusHistory.push({ status: 'in_transit', timestamp: new Date(createdAt.getTime() + rand(150, 300) * 60_000), note: 'En route to NGO' });
    if (isDelivered) statusHistory.push({ status: 'delivered', timestamp: new Date(createdAt.getTime() + rand(200, 400) * 60_000), note: 'Delivered successfully' });
    if (status === 'cancelled') statusHistory.push({ status: 'cancelled', timestamp: new Date(createdAt.getTime() + rand(30, 120) * 60_000), note: 'Cancelled by donor' });
    if (status === 'expired') statusHistory.push({ status: 'expired', timestamp: expiryAt, note: 'No NGO claimed before expiry' });

    await Donation.collection.insertOne({
      donor: donor._id,
      foodName,
      quantity: { value: qty, unit },
      estimatedMeals: meals,
      category,
      foodType,
      description: `${foodName} — prepared fresh, available for immediate pickup`,
      notes: 'Please ring bell on arrival',
      expiryTime: expiryAt,
      pickupLocation: { type: 'Point', coordinates: loc.coordinates, address: loc.address },
      status,
      statusHistory,
      assignedNgo: hasNgo ? ngo._id : undefined,
      assignedVolunteer: hasVol ? volunteer._id : undefined,
      priorityScore: rand(10, 95),
      deliveredAt: isDelivered ? statusHistory[statusHistory.length - 1].timestamp : undefined,
      images: [],
      createdAt,
      updatedAt: statusHistory[statusHistory.length - 1].timestamp,
    });
    created++;
  }

  const total = await Donation.countDocuments();
  console.log(`  ✓ Created ${created} donations (total: ${total})`);
}

// ── Step 3: Ensure active deliveries in all stages ────────────────────────────
async function ensureActiveDeliveries() {
  console.log('\n[3/6] Ensuring active deliveries for live-demo map…');

  const stages = [
    { deliveryStatus: 'assigned', donationStatus: 'volunteer_assigned' },
    { deliveryStatus: 'picked_up', donationStatus: 'picked_up' },
    { deliveryStatus: 'on_the_way', donationStatus: 'in_transit' },
  ];

  const ngos = await User.find({ role: 'ngo', approvalStatus: 'approved' }).lean();
  const volunteers = await User.find({ role: 'volunteer', approvalStatus: 'approved' }).lean();
  const donors = await User.find({ role: 'donor' }).lean();

  for (const { deliveryStatus, donationStatus } of stages) {
    const existingCount = await Delivery.countDocuments({ status: deliveryStatus });
    const needed = Math.max(0, 5 - existingCount);

    for (let i = 0; i < needed; i++) {
      const donor = pick(donors);
      const ngo = pick(ngos);
      const volunteer = pick(volunteers);
      const pickup = pick(BLR_LOCATIONS);
      const dropoff = pick(BLR_LOCATIONS);
      const createdAt = minsAgo(rand(15, 90));

      // Create a matching donation first
      const donResult = await Donation.collection.insertOne({
        donor: donor._id,
        foodName: pick(FOOD_NAMES),
        quantity: { value: rand(10, 50), unit: pick(['kg', 'plates', 'packets']) },
        estimatedMeals: rand(20, 200),
        category: pick(FOOD_CATEGORIES),
        foodType: pick(FOOD_TYPES),
        description: 'Ready for immediate pickup — live delivery demo',
        expiryTime: new Date(Date.now() + 4 * 3_600_000),
        pickupLocation: { type: 'Point', coordinates: pickup.coordinates, address: pickup.address },
        status: donationStatus,
        statusHistory: [
          { status: 'pending', timestamp: minsAgo(rand(60, 180)), note: 'Donation submitted' },
          { status: 'ngo_assigned', timestamp: minsAgo(rand(40, 60)), note: 'NGO accepted' },
          { status: 'volunteer_assigned', timestamp: minsAgo(rand(20, 40)), note: 'Volunteer assigned' },
        ],
        assignedNgo: ngo._id,
        assignedVolunteer: volunteer._id,
        priorityScore: rand(60, 99),
        images: [],
        createdAt: minsAgo(rand(60, 180)),
        updatedAt: createdAt,
      });

      // Live location between pickup and dropoff
      const liveLng = (pickup.coordinates[0] + dropoff.coordinates[0]) / 2 + (Math.random() - 0.5) * 0.01;
      const liveLat = (pickup.coordinates[1] + dropoff.coordinates[1]) / 2 + (Math.random() - 0.5) * 0.01;

      const timestamps = { assignedAt: minsAgo(rand(40, 60)) };
      if (['picked_up', 'on_the_way'].includes(deliveryStatus)) timestamps.pickedUpAt = minsAgo(rand(10, 30));
      if (deliveryStatus === 'on_the_way') timestamps.onTheWayAt = minsAgo(rand(5, 15));

      await Delivery.collection.insertOne({
        donation: donResult.insertedId,
        donor: donor._id,
        ngo: ngo._id,
        volunteer: volunteer._id,
        pickupLocation: { type: 'Point', coordinates: pickup.coordinates, address: pickup.address },
        dropoffLocation: { type: 'Point', coordinates: dropoff.coordinates, address: dropoff.address },
        status: deliveryStatus,
        liveLocation: { type: 'Point', coordinates: [liveLng, liveLat], updatedAt: minsAgo(rand(1, 5)) },
        route: {
          distance: randF(1.5, 12.0),
          duration: rand(10, 45),
          polyline: null,
        },
        timestamps_: timestamps,
        createdAt,
        updatedAt: minsAgo(rand(1, 10)),
      });
    }

    const total = await Delivery.countDocuments({ status: deliveryStatus });
    console.log(`  ✓ ${deliveryStatus}: ${total} deliveries`);
  }

  // Also seed ratings on completed deliveries that lack them
  const deliveredWithoutRating = await Delivery.find({
    status: 'delivered',
    'ngoRatingOfVolunteer.score': { $exists: false },
  }).limit(50).lean();

  for (const delivery of deliveredWithoutRating) {
    await Delivery.updateOne(
      { _id: delivery._id },
      {
        $set: {
          ngoRatingOfVolunteer: {
            score: randF(3.5, 5.0),
            feedback: pick([
              'Excellent timing and very professional!',
              'Handled the food with care, great job.',
              'Very prompt and polite.',
              'Good communication throughout.',
              'Arrived on time and was helpful.',
            ]),
            ratedAt: daysAgo(rand(0, 30)),
          },
          volunteerFeedbackOnNgo: {
            score: randF(3.5, 5.0),
            feedback: pick([
              'NGO staff was welcoming and organized.',
              'Great coordination and clear instructions.',
              'Very professional and quick handover.',
              'Smooth process, well-managed.',
              'Friendly team, made delivery easy.',
            ]),
            ratedAt: daysAgo(rand(0, 30)),
          },
        },
      }
    );
  }
  console.log(`  ✓ Added ratings to ${deliveredWithoutRating.length} completed deliveries`);
}

// ── Step 4: Seed quality notifications ───────────────────────────────────────
async function seedNotifications() {
  console.log('\n[4/6] Seeding notifications for all roles…');

  const existing = await Notification.countDocuments();
  if (existing >= 500) {
    console.log(`  ✓ Already have ${existing} notifications — skipping`);
    return;
  }

  const users = await User.find({ role: { $in: ['donor', 'ngo', 'volunteer'] }, isActive: true }).lean();
  const donations = await Donation.find().limit(50).lean();
  const deliveries = await Delivery.find().limit(30).lean();

  let created = 0;
  const needed = 500 - existing;
  const perUser = Math.ceil(needed / users.length);

  const NOTIF_TYPES = ['new_donation', 'ngo_acceptance', 'volunteer_assignment', 'status_update', 'delivery_completed', 'system'];

  for (const user of users) {
    const count = Math.min(perUser, rand(3, 8));
    for (let i = 0; i < count && created < needed; i++) {
      const type = pick(NOTIF_TYPES);
      const donation = pick(donations);
      const delivery = pick(deliveries);
      const msg = NOTIF_MESSAGES[type] || NOTIF_MESSAGES.system;
      const { title, message } = typeof msg === 'function'
        ? msg(donation?.foodName || 'food', 'SmartFood NGO', 'a volunteer', 'delivered')
        : msg;

      const isRead = rand(0, 2) > 0; // 66% read
      const createdAt = daysAgo(rand(0, 30));

      await Notification.collection.insertOne({
        recipient: user._id,
        type,
        title,
        message,
        relatedDonation: donation?._id,
        relatedDelivery: delivery?._id,
        isRead,
        readAt: isRead ? new Date(createdAt.getTime() + rand(1, 60) * 60_000) : undefined,
        priority: pick(['low', 'medium', 'high']),
        createdAt,
        updatedAt: createdAt,
      });
      created++;
    }
  }

  const total = await Notification.countDocuments();
  console.log(`  ✓ Created ${created} notifications (total: ${total})`);
}

// ── Step 5: Update AI models to trained status ────────────────────────────────
async function updateAIModels() {
  console.log('\n[5/6] Updating AI models to trained status…');

  const AI_MODEL_CONFIGS = [
    {
      modelId: 'food-demand-predictor',
      displayName: 'Food Demand Predictor',
      description: 'Predicts food demand by area and time to optimize matching',
      accuracy: 91.3,
      version: 3,
      metrics: { precision: 0.913, recall: 0.887, f1Score: 0.900, mse: 0.023 },
    },
    {
      modelId: 'spoilage-risk-classifier',
      displayName: 'Spoilage Risk Classifier',
      description: 'Classifies donation urgency based on food type and time remaining',
      accuracy: 88.7,
      version: 2,
      metrics: { precision: 0.887, recall: 0.912, f1Score: 0.899, mse: 0.031 },
    },
    {
      modelId: 'route-optimizer',
      displayName: 'Route Optimizer',
      description: 'Optimizes volunteer delivery routes to minimize travel time',
      accuracy: 93.1,
      version: 4,
      metrics: { precision: 0.931, recall: 0.918, f1Score: 0.924, mse: 0.018 },
    },
    {
      modelId: 'ngo-matcher',
      displayName: 'NGO Matching Engine',
      description: 'Matches donations to NGOs based on capacity, location, and preference',
      accuracy: 89.5,
      version: 3,
      metrics: { precision: 0.895, recall: 0.903, f1Score: 0.899, mse: 0.027 },
    },
    {
      modelId: 'impact-scorer',
      displayName: 'Impact Score Calculator',
      description: 'Computes donor and volunteer impact scores using multi-factor analysis',
      accuracy: 85.2,
      version: 2,
      metrics: { precision: 0.852, recall: 0.871, f1Score: 0.861, mse: 0.042 },
    },
  ];

  for (const config of AI_MODEL_CONFIGS) {
    await AIModel.findOneAndUpdate(
      { modelId: config.modelId },
      {
        $set: {
          displayName: config.displayName,
          description: config.description,
          status: 'trained',
          accuracy: config.accuracy,
          lastTrainedAt: daysAgo(rand(1, 14)),
          trainingDurationMs: rand(45_000, 180_000),
          dataPointsUsed: rand(8_000, 25_000),
          version: config.version,
          metrics: config.metrics,
        },
      },
      { upsert: true, new: true }
    );
  }
  console.log(`  ✓ Updated ${AI_MODEL_CONFIGS.length} AI models to trained status`);
}

// ── Step 6: Update user profile stats ────────────────────────────────────────
async function updateProfileStats() {
  console.log('\n[6/6] Recalculating user profile stats from delivery history…');

  // Donors: count delivered donations and sum estimatedMeals
  const donorStats = await Donation.aggregate([
    { $match: { status: 'delivered' } },
    { $group: { _id: '$donor', totalDonations: { $sum: 1 }, mealsSaved: { $sum: '$estimatedMeals' } } },
  ]);
  for (const s of donorStats) {
    await User.updateOne(
      { _id: s._id, role: 'donor' },
      { $set: { 'donorProfile.totalDonations': s.totalDonations, 'donorProfile.mealsSaved': s.mealsSaved, 'donorProfile.impactScore': Math.round(s.totalDonations * 5 + s.mealsSaved * 0.1) } }
    );
  }
  console.log(`  ✓ Updated stats for ${donorStats.length} donors`);

  // NGOs: count donations received and meals distributed
  const ngoStats = await Donation.aggregate([
    { $match: { status: 'delivered', assignedNgo: { $ne: null } } },
    { $group: { _id: '$assignedNgo', foodReceived: { $sum: 1 }, mealsDistributed: { $sum: '$estimatedMeals' }, beneficiariesServed: { $sum: { $multiply: ['$estimatedMeals', 1] } } } },
  ]);
  for (const s of ngoStats) {
    await User.updateOne(
      { _id: s._id, role: 'ngo' },
      { $set: { 'ngoProfile.foodReceived': s.foodReceived, 'ngoProfile.mealsDistributed': s.mealsDistributed, 'ngoProfile.beneficiariesServed': Math.round(s.beneficiariesServed / 2) } }
    );
  }
  console.log(`  ✓ Updated stats for ${ngoStats.length} NGOs`);

  // Volunteers: count completed deliveries
  const volStats = await Delivery.aggregate([
    { $match: { status: 'delivered' } },
    { $group: { _id: '$volunteer', completedDeliveries: { $sum: 1 }, avgRating: { $avg: '$ngoRatingOfVolunteer.score' } } },
  ]);
  for (const s of volStats) {
    const points = s.completedDeliveries * rand(8, 15);
    await User.updateOne(
      { _id: s._id, role: 'volunteer' },
      {
        $set: {
          'volunteerProfile.completedDeliveries': s.completedDeliveries,
          'volunteerProfile.rating': s.avgRating ? parseFloat(s.avgRating.toFixed(1)) : 4.2,
          'volunteerProfile.score': points,
          'volunteerProfile.rewardsPoints': points,
        },
      }
    );
  }
  console.log(`  ✓ Updated stats for ${volStats.length} volunteers`);
}

// ── Step 7: Seed audit logs ────────────────────────────────────────────────────
async function seedAuditLogs() {
  const existing = await AuditLog.countDocuments();
  if (existing >= 300) return;

  const admin = await User.findOne({ role: 'admin' }).lean();
  if (!admin) return;

  const users = await User.find({ role: { $in: ['donor', 'ngo', 'volunteer'] } }).limit(30).lean();
  const donations = await Donation.find({ status: 'delivered' }).limit(20).lean();

  const ACTIONS = [
    { action: 'approve_user', entityType: 'User', msg: (u) => `Approved ${u.role} account for ${u.name}` },
    { action: 'reject_user', entityType: 'User', msg: (u) => `Rejected account application for ${u.name}` },
    { action: 'deliver_donation', entityType: 'Donation', msg: (d) => `Marked donation "${d.foodName}" as delivered` },
    { action: 'update_ai_model', entityType: 'AIModel', msg: () => 'Triggered AI model retraining' },
    { action: 'system_alert', entityType: 'System', msg: () => 'System health check passed — all services nominal' },
  ];

  const needed = 300 - existing;
  for (let i = 0; i < needed; i++) {
    const act = pick(ACTIONS);
    const user = pick(users);
    const donation = pick(donations);
    await AuditLog.collection.insertOne({
      actor: admin._id,
      actorName: admin.name,
      actorRole: 'admin',
      action: act.action,
      entityType: act.entityType,
      entityId: act.entityType === 'Donation' ? donation?._id : user?._id,
      entityLabel: act.entityType === 'Donation' ? donation?.foodName : user?.name,
      message: act.msg(user, donation),
      ip: `192.168.1.${rand(1, 254)}`,
      createdAt: daysAgo(rand(0, 60)),
      updatedAt: daysAgo(rand(0, 60)),
    });
  }
  console.log(`  ✓ Seeded audit logs (total: ${await AuditLog.countDocuments()})`);
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log('🌱 SmartFood AI Demo Data Seeder');
  console.log('================================');

  await mongoose.connect(MONGO_URI);
  console.log('✓ Connected to MongoDB:', MONGO_URI);

  await topUpUsers();
  await topUpDonations();
  await ensureActiveDeliveries();
  await seedNotifications();
  await updateAIModels();
  await updateProfileStats();
  await seedAuditLogs();

  // Final tally
  console.log('\n📊 Final database counts:');
  console.log('  Users (total):  ', await User.countDocuments());
  console.log('  Donors:         ', await User.countDocuments({ role: 'donor' }));
  console.log('  NGOs:           ', await User.countDocuments({ role: 'ngo' }));
  console.log('  Volunteers:     ', await User.countDocuments({ role: 'volunteer' }));
  console.log('  Donations:      ', await Donation.countDocuments());
  console.log('  Deliveries:     ', await Delivery.countDocuments());
  console.log('  Active (assigned):', await Delivery.countDocuments({ status: 'assigned' }));
  console.log('  Active (picked_up):', await Delivery.countDocuments({ status: 'picked_up' }));
  console.log('  Active (on_the_way):', await Delivery.countDocuments({ status: 'on_the_way' }));
  console.log('  Notifications:  ', await Notification.countDocuments());
  console.log('  AI Models:      ', await AIModel.countDocuments());
  console.log('  Audit Logs:     ', await AuditLog.countDocuments());

  await mongoose.disconnect();
  console.log('\n✅ Demo data seeding complete!');
}

main().catch((err) => {
  console.error('❌ Seeder failed:', err.message);
  process.exit(1);
});
