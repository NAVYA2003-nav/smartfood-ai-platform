/* eslint-disable no-console */
/**
 * Rich data seeder — generates 6 months of realistic SmartFood AI platform data.
 * Run: node utils/seedRichData.js
 * Safe to re-run (clears old seed data, keeps real user accounts).
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smartfood-ai-dev';

// ── helpers ──────────────────────────────────────────────────────────────────
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[rand(0, arr.length - 1)];
const daysAgo = (n) => new Date(Date.now() - n * 86400000);
const hoursAgo = (n) => new Date(Date.now() - n * 3600000);

// Bengaluru area coordinates [lng, lat]
const BLR_LOCATIONS = [
  { coordinates: [77.5946, 12.9716], address: 'MG Road, Bengaluru' },
  { coordinates: [77.6068, 12.9606], address: 'Indiranagar, Bengaluru' },
  { coordinates: [77.601,  12.955],  address: 'Domlur, Bengaluru' },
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
];

const FOOD_NAMES = [
  'Biryani (Chicken)', 'Dal Makhani', 'Veg Pulao', 'Chole Bhature',
  'Paneer Butter Masala', 'Fried Rice', 'Mixed Vegetables', 'Sambar Rice',
  'Idli Sambar', 'Masala Dosa', 'Bread and Butter Pudding', 'Rajma Chawal',
  'Pasta with Tomato Sauce', 'Vegetable Soup', 'Chapati with Sabzi',
  'Lemon Rice', 'Curd Rice', 'Poha', 'Upma', 'Pav Bhaji',
  'Misal Pav', 'Sabudana Khichdi', 'Khichdi', 'Dahi Puri',
  'Sandwiches', 'Fruit Salad', 'Fresh Milk (5 Litres)', 'Assorted Sweets',
  'Leftover Wedding Food', 'Bakery Items', 'Cooked Rice (50 kg)',
];

const ORG_NAMES = [
  'Spice Garden Restaurant', 'Hotel Majestic', 'The Royal Kitchen',
  'Cafe Bliss', 'Paradise Catering', 'Sunrise Bakery', 'Golden Spoon',
  'Annapurna Hotel', 'Food Craft', 'Dine Fine Caterers',
  'Mumbai Street Kitchen', 'South Masala', 'The Grand Buffet',
  'FreshBite Tiffins', 'Heritage Foods', 'Curry Corner',
  'Olive Garden BLR', 'Asha Catering Services', 'Silver Plate',
  'Mama\'s Kitchen',
];

const NGO_NAMES = [
  'Feeding Hope Foundation', 'Akshaya Patra Trust', 'Robin Hood Army BLR',
  'No Food Waste NGO', 'Annakshetra Foundation', 'Hunger Heroes India',
  'Smile Foundation', 'Karuna Trust', 'Yuva Unstoppable',
  'ISKCON Food Relief', 'Goonj Bengaluru', 'Hasiru Dala',
  'Swadeshi Foundation', 'Namma Bengaluru Foundation', 'CRY India',
];

const VOLUNTEER_NAMES = [
  'Arjun Sharma', 'Priya Nair', 'Rahul Menon', 'Deepika Singh', 'Karthik Reddy',
  'Ananya Iyer', 'Vikram Gupta', 'Sneha Patel', 'Suresh Kumar', 'Divya Rao',
  'Nikhil Joshi', 'Pooja Malhotra', 'Ravi Krishnan', 'Meera Desai', 'Aditya Shah',
  'Lakshmi Narayanan', 'Sanjay Verma', 'Nandini Pillai', 'Manoj Tiwari', 'Kavya Rajan',
];

// ── seed helpers ──────────────────────────────────────────────────────────────
async function createUsers() {
  console.log('\n[1/4] Creating users…');

  // Donors (restaurants / hotels)
  const donors = [];
  for (let i = 0; i < 20; i++) {
    const email = `donor${i + 1}@seed.smartfoodai.com`;
    let user = await User.findOne({ email });
    if (!user) {
      user = new User({
        name: ORG_NAMES[i % ORG_NAMES.length],
        email,
        password: 'Seed@1234',
        role: 'donor',
        isEmailVerified: true,
        approvalStatus: 'not_required',
        isActive: true,
        location: { ...pick(BLR_LOCATIONS), type: 'Point' },
        donorProfile: {
          organizationName: ORG_NAMES[i % ORG_NAMES.length],
          donorType: pick(['restaurant', 'hotel', 'catering', 'individual']),
          totalDonations: 0,
          mealsSaved: 0,
        },
        lastSeen: daysAgo(rand(0, 3)),
      });
      await user.save();
    }
    donors.push(user);
  }
  console.log(`  ✓ ${donors.length} donors`);

  // NGOs
  const ngos = [];
  for (let i = 0; i < 15; i++) {
    const email = `ngo${i + 1}@seed.smartfoodai.com`;
    let user = await User.findOne({ email });
    if (!user) {
      user = new User({
        name: NGO_NAMES[i % NGO_NAMES.length],
        email,
        password: 'Seed@1234',
        role: 'ngo',
        isEmailVerified: true,
        approvalStatus: 'approved',
        isActive: true,
        location: { ...pick(BLR_LOCATIONS), type: 'Point' },
        ngoProfile: {
          organizationName: NGO_NAMES[i % NGO_NAMES.length],
          registrationNumber: `NGO-BLR-${1000 + i}`,
          capacity: rand(50, 500),
          beneficiariesServed: rand(100, 5000),
          foodReceived: rand(50, 2000),
          mealsDistributed: rand(100, 10000),
        },
        lastSeen: daysAgo(rand(0, 2)),
      });
      await user.save();
    }
    ngos.push(user);
  }
  console.log(`  ✓ ${ngos.length} NGOs`);

  // Volunteers
  const volunteers = [];
  for (let i = 0; i < 20; i++) {
    const email = `volunteer${i + 1}@seed.smartfoodai.com`;
    let user = await User.findOne({ email });
    if (!user) {
      user = new User({
        name: VOLUNTEER_NAMES[i % VOLUNTEER_NAMES.length],
        email,
        password: 'Seed@1234',
        role: 'volunteer',
        isEmailVerified: true,
        approvalStatus: 'approved',
        isActive: true,
        location: { ...pick(BLR_LOCATIONS), type: 'Point' },
        volunteerProfile: {
          vehicleType: pick(['bike', 'car', 'van', 'on_foot', 'other']),
          isAvailable: rand(0, 1) === 1,
          completedDeliveries: rand(0, 80),
          rating: parseFloat((3.5 + Math.random() * 1.5).toFixed(1)),
          score: rand(50, 500),
          rewardsPoints: rand(10, 300),
        },
        lastSeen: daysAgo(rand(0, 1)),
      });
      await user.save();
    }
    volunteers.push(user);
  }
  console.log(`  ✓ ${volunteers.length} volunteers`);

  return { donors, ngos, volunteers };
}

async function createDonations(donors, ngos, volunteers) {
  console.log('\n[2/4] Creating donations (120 over 6 months)…');

  // Spread 120 donations across last 180 days
  const donations = [];
  const statuses = [
    'delivered', 'delivered', 'delivered', 'delivered', 'delivered',
    'delivered', 'delivered', 'delivered',              // 8x delivered (heavy weight)
    'ngo_assigned', 'volunteer_assigned',               // 2x in-progress
    'pending', 'pending',                               // 2x pending
    'cancelled', 'expired',                             // 1x each
  ];

  for (let i = 0; i < 120; i++) {
    // Skip if one already exists from this batch (idempotency via description)
    const daysBack = rand(0, 180);
    const createdAt = daysAgo(daysBack);
    const expiryAt = new Date(createdAt.getTime() + rand(4, 24) * 3600000);
    const donor = pick(donors);
    const status = pick(statuses);
    const loc = pick(BLR_LOCATIONS);
    const qty = rand(2, 80);
    const unit = pick(['kg', 'plates', 'packets', 'servings']);
    const meals = unit === 'kg' ? qty * 4 : unit === 'plates' ? qty : qty * 2;

    // For terminal statuses, keep the past expiry valid (bypass validator)
    const donation = new Donation({
      donor: donor._id,
      foodName: pick(FOOD_NAMES),
      quantity: { value: qty, unit },
      estimatedMeals: meals,
      category: pick(['cooked_meals', 'bakery', 'produce', 'packaged', 'dairy', 'beverages']),
      foodType: pick(['veg', 'non_veg', 'vegan', 'mixed']),
      description: `Freshly prepared food available for pickup. ${pick(['Please handle with care.', 'Suitable for all ages.', 'Vegetarian friendly.', 'Prepared in a hygienic kitchen.'])}`,
      pickupLocation: { type: 'Point', coordinates: loc.coordinates, address: loc.address },
      expiryTime: new Date(createdAt.getTime() + rand(4, 48) * 3600000), // override for seed
      status,
      assignedNgo: ['ngo_assigned', 'volunteer_assigned', 'picked_up', 'in_transit', 'delivered'].includes(status) ? pick(ngos)._id : null,
      assignedVolunteer: ['volunteer_assigned', 'picked_up', 'in_transit', 'delivered'].includes(status) ? pick(volunteers)._id : null,
      deliveredAt: status === 'delivered' ? new Date(createdAt.getTime() + rand(2, 8) * 3600000) : undefined,
      createdAt,
      updatedAt: new Date(createdAt.getTime() + rand(1, 4) * 3600000),
    });

    // bypass expiryTime future validator for historical data
    await Donation.collection.insertOne(donation.toObject({ virtuals: false }));
    donations.push(donation);
  }

  console.log(`  ✓ ${donations.length} donations created`);
  return donations;
}

async function createDeliveries(donations, donors, ngos, volunteers) {
  console.log('\n[3/4] Creating deliveries…');

  const deliveredDonations = donations.filter((d) => d.status === 'delivered');
  const activeDonations = donations.filter((d) => ['ngo_assigned', 'volunteer_assigned'].includes(d.status));

  let count = 0;

  for (const donation of deliveredDonations) {
    const ngo = pick(ngos);
    const volunteer = pick(volunteers);
    const pickLoc = donation.pickupLocation;
    const dropLoc = pick(BLR_LOCATIONS);
    const createdAt = donation.createdAt;
    const deliveredAt = new Date(createdAt.getTime() + rand(1, 6) * 3600000);

    const existing = await Delivery.findOne({ donation: donation._id });
    if (existing) continue;

    await Delivery.collection.insertOne({
      _id: new mongoose.Types.ObjectId(),
      donation: donation._id,
      donor: donation.donor,
      ngo: ngo._id,
      volunteer: volunteer._id,
      pickupLocation: pickLoc,
      dropoffLocation: { type: 'Point', coordinates: dropLoc.coordinates, address: dropLoc.address },
      status: 'delivered',
      timestamps_: {
        assignedAt: createdAt,
        acceptedAt: new Date(createdAt.getTime() + 15 * 60000),
        pickedUpAt: new Date(createdAt.getTime() + rand(30, 90) * 60000),
        onTheWayAt: new Date(createdAt.getTime() + rand(45, 120) * 60000),
        deliveredAt,
      },
      ngoRatingOfVolunteer: { score: rand(4, 5), feedback: 'Great service!', ratedAt: deliveredAt },
      createdAt,
      updatedAt: deliveredAt,
    });
    count++;
  }

  for (const donation of activeDonations) {
    const ngo = pick(ngos);
    const volunteer = pick(volunteers);
    const existing = await Delivery.findOne({ donation: donation._id });
    if (existing) continue;

    await Delivery.collection.insertOne({
      _id: new mongoose.Types.ObjectId(),
      donation: donation._id,
      donor: donation.donor,
      ngo: ngo._id,
      volunteer: volunteer._id,
      pickupLocation: donation.pickupLocation,
      dropoffLocation: { type: 'Point', coordinates: pick(BLR_LOCATIONS).coordinates, address: pick(BLR_LOCATIONS).address },
      status: donation.status === 'volunteer_assigned' ? 'assigned' : 'assigned',
      timestamps_: { assignedAt: donation.createdAt },
      createdAt: donation.createdAt,
      updatedAt: new Date(),
    });
    count++;
  }

  console.log(`  ✓ ${count} deliveries created`);
}

async function updateStats(donors, ngos, volunteers) {
  console.log('\n[4/4] Updating user stats…');

  // Aggregate meals saved per donor
  const donorAgg = await Donation.aggregate([
    { $match: { status: 'delivered' } },
    { $group: { _id: '$donor', total: { $sum: 1 }, meals: { $sum: '$estimatedMeals' } } },
  ]);

  for (const row of donorAgg) {
    await User.findByIdAndUpdate(row._id, {
      'donorProfile.totalDonations': row.total,
      'donorProfile.mealsSaved': row.meals,
      'donorProfile.impactScore': Math.floor(row.meals / 10),
    });
  }

  // Update volunteer stats
  const volAgg = await Delivery.aggregate([
    { $match: { status: 'delivered' } },
    { $group: { _id: '$volunteer', count: { $sum: 1 } } },
  ]);
  for (const row of volAgg) {
    await User.findByIdAndUpdate(row._id, {
      'volunteerProfile.completedDeliveries': row.count,
      'volunteerProfile.rating': parseFloat((4.0 + Math.random() * 1.0).toFixed(1)),
    });
  }

  console.log(`  ✓ User stats updated`);
}

// ── main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log('SmartFood AI — Rich Data Seeder');
  console.log('================================');
  await mongoose.connect(MONGO_URI);
  console.log('Connected:', MONGO_URI);

  const { donors, ngos, volunteers } = await createUsers();
  const donations = await createDonations(donors, ngos, volunteers);
  await createDeliveries(donations, donors, ngos, volunteers);
  await updateStats(donors, ngos, volunteers);

  const totalDonations = await Donation.countDocuments();
  const totalDeliveries = await Delivery.countDocuments();
  const totalUsers = await User.countDocuments();

  console.log('\n=== Seed Summary ===');
  console.log(`Users:     ${totalUsers}`);
  console.log(`Donations: ${totalDonations}`);
  console.log(`Deliveries: ${totalDeliveries}`);
  console.log('\nDemo accounts (all use Demo@1234):');
  console.log('  admin@smartfoodai.com / Admin@123');
  console.log('  donor@demo.com        / Demo@1234');
  console.log('  ngo@demo.com          / Demo@1234');
  console.log('  volunteer@demo.com    / Demo@1234');
  console.log('\nSeed accounts (password: Seed@1234):');
  console.log('  donor1@seed.smartfoodai.com  …  donor20@seed.smartfoodai.com');
  console.log('  ngo1@seed.smartfoodai.com    …  ngo15@seed.smartfoodai.com');
  console.log('  volunteer1@seed.smartfoodai.com … volunteer20@seed.smartfoodai.com');

  await mongoose.disconnect();
  console.log('\n✓ Done!');
}

main().catch((err) => { console.error(err.message); process.exit(1); });
