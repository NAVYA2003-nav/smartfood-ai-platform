/* eslint-disable no-console */
// Volunteer demo data seeder — run via: node utils/seedVolunteerDemoData.js
// Seeds 30 completed deliveries + notifications for the demo volunteer account.
// Safe to run multiple times — checks for existing demo deliveries before inserting.

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');
const Notification = require('../models/Notification');

// ---------------------------------------------------------------------------
// Realistic demo data pools
// ---------------------------------------------------------------------------

const FOOD_ITEMS = [
  { name: 'Chicken Biryani', category: 'cooked_meals', foodType: 'non_veg', meals: 40, qty: { value: 20, unit: 'kg' } },
  { name: 'Vegetable Rice', category: 'cooked_meals', foodType: 'veg', meals: 30, qty: { value: 15, unit: 'kg' } },
  { name: 'Dal Tadka & Roti', category: 'cooked_meals', foodType: 'veg', meals: 50, qty: { value: 25, unit: 'kg' } },
  { name: 'Idli & Sambar', category: 'cooked_meals', foodType: 'veg', meals: 60, qty: { value: 12, unit: 'kg' } },
  { name: 'Masala Dosa', category: 'cooked_meals', foodType: 'veg', meals: 35, qty: { value: 10, unit: 'kg' } },
  { name: 'Paneer Butter Masala', category: 'cooked_meals', foodType: 'veg', meals: 25, qty: { value: 8, unit: 'kg' } },
  { name: 'Mixed Veg Curry', category: 'cooked_meals', foodType: 'veg', meals: 45, qty: { value: 18, unit: 'kg' } },
  { name: 'Chapati & Sabzi', category: 'cooked_meals', foodType: 'veg', meals: 55, qty: { value: 22, unit: 'kg' } },
  { name: 'Mutton Curry', category: 'cooked_meals', foodType: 'non_veg', meals: 20, qty: { value: 8, unit: 'kg' } },
  { name: 'Poha & Chutney', category: 'cooked_meals', foodType: 'veg', meals: 40, qty: { value: 10, unit: 'kg' } },
  { name: 'Bread & Jam Packets', category: 'bakery', foodType: 'veg', meals: 80, qty: { value: 40, unit: 'packets' } },
  { name: 'Assorted Cakes', category: 'bakery', foodType: 'veg', meals: 30, qty: { value: 15, unit: 'kg' } },
  { name: 'Whole Wheat Bread Loaves', category: 'bakery', foodType: 'veg', meals: 50, qty: { value: 20, unit: 'packets' } },
  { name: 'Banana Bunch', category: 'produce', foodType: 'vegan', meals: 70, qty: { value: 30, unit: 'kg' } },
  { name: 'Mixed Fruit Box', category: 'produce', foodType: 'vegan', meals: 40, qty: { value: 20, unit: 'kg' } },
  { name: 'Spinach & Tomatoes', category: 'produce', foodType: 'vegan', meals: 30, qty: { value: 15, unit: 'kg' } },
  { name: 'Biscuit Packets (Assorted)', category: 'packaged', foodType: 'veg', meals: 100, qty: { value: 50, unit: 'packets' } },
  { name: 'Instant Noodles Box', category: 'packaged', foodType: 'veg', meals: 60, qty: { value: 30, unit: 'packets' } },
  { name: 'Milk Packets', category: 'dairy', foodType: 'veg', meals: 40, qty: { value: 20, unit: 'liters' } },
  { name: 'Curd Containers', category: 'dairy', foodType: 'veg', meals: 30, qty: { value: 15, unit: 'kg' } },
  { name: 'Upma & Coconut Chutney', category: 'cooked_meals', foodType: 'veg', meals: 35, qty: { value: 12, unit: 'kg' } },
  { name: 'Khichdi', category: 'cooked_meals', foodType: 'veg', meals: 45, qty: { value: 18, unit: 'kg' } },
  { name: 'Puri & Aloo Sabzi', category: 'cooked_meals', foodType: 'veg', meals: 50, qty: { value: 20, unit: 'kg' } },
  { name: 'Egg Curry & Rice', category: 'cooked_meals', foodType: 'non_veg', meals: 30, qty: { value: 12, unit: 'kg' } },
  { name: 'Lemon Rice', category: 'cooked_meals', foodType: 'veg', meals: 40, qty: { value: 16, unit: 'kg' } },
  { name: 'Tomato Soup', category: 'cooked_meals', foodType: 'vegan', meals: 60, qty: { value: 20, unit: 'liters' } },
  { name: 'Aloo Paratha & Curd', category: 'cooked_meals', foodType: 'veg', meals: 30, qty: { value: 10, unit: 'kg' } },
  { name: 'Mixed Salad Boxes', category: 'produce', foodType: 'vegan', meals: 25, qty: { value: 10, unit: 'kg' } },
  { name: 'Cupcakes & Muffins', category: 'bakery', foodType: 'veg', meals: 48, qty: { value: 48, unit: 'servings' } },
  { name: 'Orange Juice Cartons', category: 'beverages', foodType: 'vegan', meals: 50, qty: { value: 50, unit: 'liters' } },
];

const BENGALURU_LOCATIONS = [
  { address: 'MG Road, Bengaluru', coordinates: [77.6065, 12.9757] },
  { address: 'Indiranagar 100 Ft Road, Bengaluru', coordinates: [77.6408, 12.9783] },
  { address: 'Koramangala 5th Block, Bengaluru', coordinates: [77.6245, 12.9352] },
  { address: 'Jayanagar 4th Block, Bengaluru', coordinates: [77.5854, 12.9246] },
  { address: 'Whitefield Main Road, Bengaluru', coordinates: [77.7480, 12.9698] },
  { address: 'Hebbal Ring Road, Bengaluru', coordinates: [77.5944, 13.0359] },
  { address: 'HSR Layout Sector 2, Bengaluru', coordinates: [77.6476, 12.9116] },
  { address: 'BTM Layout 2nd Stage, Bengaluru', coordinates: [77.6101, 12.9166] },
  { address: 'Marathahalli Bridge, Bengaluru', coordinates: [77.7014, 12.9591] },
  { address: 'Rajajinagar 4th Block, Bengaluru', coordinates: [77.5526, 12.9955] },
  { address: 'JP Nagar 6th Phase, Bengaluru', coordinates: [77.5856, 12.9082] },
  { address: 'Yelahanka New Town, Bengaluru', coordinates: [77.5963, 13.1007] },
  { address: 'Electronic City Phase 1, Bengaluru', coordinates: [77.6622, 12.8459] },
  { address: 'Bannerghatta Road, Bengaluru', coordinates: [77.5931, 12.8952] },
  { address: 'Domlur 2nd Stage, Bengaluru', coordinates: [77.6403, 12.9611] },
];

const NGO_NAMES = [
  'Akshaya Patra Foundation',
  'Feeding India',
  'Robin Hood Army',
  'No Food Waste',
  'Annadaata Trust',
  'Sparsh Foundation',
  'Sewa Bharati',
  'Humanity Foundation',
];

const NOTIFICATIONS = [
  { title: 'New delivery assigned!', message: 'You have been assigned a new food delivery. Please accept it soon.', type: 'volunteer_assignment', priority: 'high' },
  { title: 'Delivery completed!', message: 'Great job! Your delivery was completed successfully. +10 reward points added.', type: 'delivery_completed', priority: 'normal' },
  { title: 'Pickup reminder', message: 'Don\'t forget to pick up the food donation from the donor location.', type: 'status_update', priority: 'normal' },
  { title: 'Route updated', message: 'The delivery route has been optimised for faster delivery.', type: 'status_update', priority: 'low' },
  { title: 'NGO confirmed receipt', message: 'The NGO has confirmed food receipt. Thank you for your service!', type: 'delivery_completed', priority: 'high' },
  { title: 'New donation nearby!', message: 'A new food donation is available near your area. Check the deliveries list.', type: 'new_donation', priority: 'normal' },
  { title: 'You\'re on a streak!', message: '5 deliveries this week — you\'re making a real difference!', type: 'system', priority: 'low' },
  { title: 'Delivery rating received', message: 'The NGO rated your delivery 5 stars. Excellent work!', type: 'status_update', priority: 'normal' },
  { title: 'Urgent delivery request', message: 'A high-priority food donation is expiring soon. Act fast!', type: 'emergency_alert', priority: 'urgent' },
  { title: 'Volunteer score updated', message: 'Your volunteer score increased to reflect your recent deliveries.', type: 'system', priority: 'low' },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const pickTwo = (arr) => {
  const i = Math.floor(Math.random() * arr.length);
  let j = Math.floor(Math.random() * arr.length);
  while (j === i) j = Math.floor(Math.random() * arr.length);
  return [arr[i], arr[j]];
};

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};

const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000);

const ratings = [4, 4, 4, 5, 5, 5, 5, 3, 4, 5];
const pickRating = () => ratings[Math.floor(Math.random() * ratings.length)];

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

  // Check existing demo deliveries (avoid duplicates)
  const existingCount = await Delivery.countDocuments({
    volunteer: volunteer._id,
    status: 'delivered',
    'cancelReason': { $exists: false },
  });

  if (existingCount >= 15) {
    console.log(`Demo volunteer already has ${existingCount} completed deliveries. Skipping delivery seed.`);
  } else {
    console.log('Seeding completed deliveries...');

    let createdDeliveries = 0;
    for (let i = 0; i < 30; i++) {
      const food = FOOD_ITEMS[i % FOOD_ITEMS.length];
      const [pickupLoc, dropLoc] = pickTwo(BENGALURU_LOCATIONS);
      const ngoName = NGO_NAMES[i % NGO_NAMES.length];
      const daysBack = Math.floor(Math.random() * 90) + 1; // up to 90 days ago
      const deliveredAt = daysAgo(daysBack);
      const pickedUpAt = new Date(deliveredAt.getTime() - (20 + Math.random() * 40) * 60000);
      const acceptedAt = new Date(pickedUpAt.getTime() - (5 + Math.random() * 15) * 60000);
      const assignedAt = new Date(acceptedAt.getTime() - (10 + Math.random() * 20) * 60000);
      const createdAt = new Date(assignedAt.getTime() - (30 + Math.random() * 60) * 60000);
      // Expiry must be in the future on create — delivery timestamps capture the real history
      const expiryTime = new Date(Date.now() + (2 + Math.random() * 22) * 60 * 60 * 1000);

      // Create Donation
      const donation = await Donation.create({
        donor: donor._id,
        foodName: food.name,
        quantity: food.qty,
        estimatedMeals: food.meals,
        category: food.category,
        foodType: food.foodType,
        description: `Demo donation — ${food.name} prepared fresh for distribution.`,
        expiryTime,
        pickupLocation: {
          type: 'Point',
          coordinates: pickupLoc.coordinates,
          address: pickupLoc.address,
          city: 'Bengaluru',
          state: 'Karnataka',
          country: 'India',
          pincode: '560001',
        },
        status: 'delivered',
        assignedNgo: ngo._id,
        statusHistory: [
          { status: 'pending', changedAt: createdAt, changedBy: donor._id },
          { status: 'ngo_assigned', changedAt: assignedAt, changedBy: ngo._id },
          { status: 'volunteer_assigned', changedAt: assignedAt, changedBy: ngo._id },
          { status: 'picked_up', changedAt: pickedUpAt, changedBy: volunteer._id },
          { status: 'in_transit', changedAt: new Date(pickedUpAt.getTime() + 5 * 60000), changedBy: volunteer._id },
          { status: 'delivered', changedAt: deliveredAt, changedBy: volunteer._id },
        ],
        createdAt,
        updatedAt: deliveredAt,
      });

      // Create Delivery
      const ngoRating = pickRating();
      await Delivery.create({
        donation: donation._id,
        donor: donor._id,
        ngo: ngo._id,
        volunteer: volunteer._id,
        pickupLocation: {
          type: 'Point',
          coordinates: pickupLoc.coordinates,
          address: pickupLoc.address,
          city: 'Bengaluru',
          state: 'Karnataka',
          country: 'India',
          pincode: '560001',
        },
        dropoffLocation: {
          type: 'Point',
          coordinates: dropLoc.coordinates,
          address: dropLoc.address,
          city: 'Bengaluru',
          state: 'Karnataka',
          country: 'India',
          pincode: '560001',
        },
        status: 'delivered',
        timestamps_: {
          assignedAt,
          acceptedAt,
          pickedUpAt,
          onTheWayAt: new Date(pickedUpAt.getTime() + 5 * 60000),
          deliveredAt,
        },
        ngoRatingOfVolunteer: {
          score: ngoRating,
          feedback: ngoRating >= 5
            ? 'Excellent volunteer! Very punctual and professional.'
            : ngoRating >= 4
            ? 'Good delivery, arrived on time.'
            : 'Delivery completed, a bit late but overall okay.',
          ratedAt: new Date(deliveredAt.getTime() + 30 * 60000),
        },
        createdAt,
        updatedAt: deliveredAt,
      });

      createdDeliveries++;
    }

    console.log(`  Created ${createdDeliveries} completed deliveries.`);

    // Update volunteer profile stats
    const allDelivered = await Delivery.countDocuments({ volunteer: volunteer._id, status: 'delivered' });
    const allRated = await Delivery.find({ volunteer: volunteer._id, 'ngoRatingOfVolunteer.score': { $exists: true } }).select('ngoRatingOfVolunteer').lean();
    const avgRating = allRated.length
      ? Math.round((allRated.reduce((s, d) => s + d.ngoRatingOfVolunteer.score, 0) / allRated.length) * 10) / 10
      : 4.5;

    await User.findByIdAndUpdate(volunteer._id, {
      $set: {
        'volunteerProfile.completedDeliveries': allDelivered,
        'volunteerProfile.rating': avgRating,
        'volunteerProfile.score': Math.min(500, allDelivered * 5 + 50),
        'volunteerProfile.rewardsPoints': Math.min(1000, allDelivered * 10 + 100),
      },
    });
    console.log(`  Updated volunteer stats: ${allDelivered} deliveries, rating ${avgRating}.`);
  }

  // Seed notifications
  const existingNotifs = await Notification.countDocuments({ recipient: volunteer._id });
  if (existingNotifs >= 8) {
    console.log(`Demo volunteer already has ${existingNotifs} notifications. Skipping notification seed.`);
  } else {
    console.log('Seeding notifications...');
    const notifDocs = NOTIFICATIONS.map((n, i) => ({
      recipient: volunteer._id,
      type: n.type,
      title: n.title,
      message: n.message,
      priority: n.priority,
      isRead: i > 4,
      createdAt: hoursAgo(i * 3 + Math.random() * 5),
      updatedAt: hoursAgo(i * 3),
    }));
    await Notification.insertMany(notifDocs);
    console.log(`  Created ${notifDocs.length} notifications.`);
  }

  console.log('');
  console.log('Volunteer demo data seeding complete.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
