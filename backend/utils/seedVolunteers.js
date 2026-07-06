/* eslint-disable no-console */
/**
 * Volunteer seeder — creates a realistic pool of approved, active volunteers
 * spread across Bengaluru, Mysuru, Mangaluru, Hubballi and Belagavi (Karnataka).
 *
 * Each volunteer gets a real Indian name, a real locality-level address
 * (with English city/state/pincode/country), a phone number, vehicle type,
 * availability status, rating, completed-deliveries count and a profile
 * image placeholder — so they show up correctly in NGO volunteer matching,
 * admin volunteer management, live maps and the volunteer dashboard.
 *
 * Run: node utils/seedVolunteers.js
 * Safe to re-run — skips volunteers whose email already exists.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smartfood-ai-dev';
const SEED_PASSWORD = 'Seed@1234';

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[rand(0, arr.length - 1)];
const daysAgo = (n) => new Date(Date.now() - n * 86400000);

// Real localities (with pincodes + approximate real-world coordinates) across
// five Karnataka cities — used to give each volunteer a genuine, English address.
const CITIES = [
  {
    name: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    localities: [
      { name: 'MG Road', pincode: '560001', coordinates: [77.6033, 12.9756] },
      { name: 'Indiranagar', pincode: '560038', coordinates: [77.6408, 12.9719] },
      { name: 'Koramangala', pincode: '560034', coordinates: [77.6245, 12.9352] },
      { name: 'Whitefield', pincode: '560066', coordinates: [77.7500, 12.9698] },
      { name: 'Jayanagar', pincode: '560011', coordinates: [77.5830, 12.9308] },
      { name: 'Yelahanka', pincode: '560064', coordinates: [77.5960, 13.1007] },
    ],
  },
  {
    name: 'Mysuru',
    state: 'Karnataka',
    country: 'India',
    localities: [
      { name: 'Saraswathipuram', pincode: '570009', coordinates: [76.6294, 12.3072] },
      { name: 'Vijayanagar', pincode: '570017', coordinates: [76.6155, 12.3268] },
      { name: 'Gokulam', pincode: '570002', coordinates: [76.6361, 12.3260] },
      { name: 'Jayalakshmipuram', pincode: '570012', coordinates: [76.6204, 12.3148] },
      { name: 'Kuvempunagar', pincode: '570023', coordinates: [76.6157, 12.2935] },
      { name: 'Hebbal', pincode: '570016', coordinates: [76.6450, 12.3340] },
    ],
  },
  {
    name: 'Mangaluru',
    state: 'Karnataka',
    country: 'India',
    localities: [
      { name: 'Hampankatta', pincode: '575001', coordinates: [74.8550, 12.8698] },
      { name: 'Kadri', pincode: '575004', coordinates: [74.8540, 12.8820] },
      { name: 'Surathkal', pincode: '575014', coordinates: [74.7929, 13.0096] },
      { name: 'Bejai', pincode: '575004', coordinates: [74.8480, 12.8800] },
      { name: 'Kankanady', pincode: '575002', coordinates: [74.8470, 12.8650] },
      { name: 'Mangaladevi', pincode: '575002', coordinates: [74.8430, 12.8630] },
    ],
  },
  {
    name: 'Hubballi',
    state: 'Karnataka',
    country: 'India',
    localities: [
      { name: 'Vidyanagar', pincode: '580021', coordinates: [75.1167, 15.3450] },
      { name: 'Gokul Road', pincode: '580030', coordinates: [75.1280, 15.3680] },
      { name: 'Keshwapur', pincode: '580023', coordinates: [75.1340, 15.3580] },
      { name: 'Old Hubli', pincode: '580024', coordinates: [75.1450, 15.3520] },
      { name: 'Navanagar', pincode: '580025', coordinates: [75.1390, 15.3460] },
      { name: 'Unkal', pincode: '580031', coordinates: [75.0980, 15.3700] },
    ],
  },
  {
    name: 'Belagavi',
    state: 'Karnataka',
    country: 'India',
    localities: [
      { name: 'Tilakwadi', pincode: '590006', coordinates: [74.5040, 15.8650] },
      { name: 'Camp', pincode: '590001', coordinates: [74.5070, 15.8520] },
      { name: 'Shahapur', pincode: '590003', coordinates: [74.4880, 15.8430] },
      { name: 'Vadgaon', pincode: '590005', coordinates: [74.5460, 15.8390] },
      { name: 'Khasbag', pincode: '590002', coordinates: [74.4990, 15.8590] },
      { name: 'Angol', pincode: '590018', coordinates: [74.5180, 15.8710] },
    ],
  },
];

// 30 real Indian (Karnataka-region) names — no "Test Volunteer N" placeholders.
const VOLUNTEERS = [
  'Arjun Reddy', 'Sneha Kulkarni', 'Vikram Hegde', 'Anjali Desai', 'Rohan Gowda',
  'Pooja Bhat', 'Suresh Patil', 'Kavitha Rao', 'Manoj Naik', 'Divya Shetty',
  'Karthik Acharya', 'Nisha Pai', 'Praveen Kumar', 'Lakshmi Iyengar', 'Ramesh Achar',
  'Swathi Hegde', 'Deepak Salian', 'Meghana Joshi', 'Naveen Gowda', 'Shilpa Bhandary',
  'Harish Kamath', 'Ananya Prabhu', 'Sandeep Naik', 'Tejaswini Rao', 'Yogesh Kulkarni',
  'Radhika Shetty', 'Abhishek Hegde', 'Pallavi Nayak', 'Girish Patil', 'Sowmya Gowda',
];

const VEHICLE_TYPES = ['bike', 'car', 'van', 'on_foot', 'other'];

const slugify = (name) => name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '');

async function seedVolunteers() {
  console.log('SmartFood AI — Volunteer Seeder');
  console.log('================================');
  await mongoose.connect(MONGO_URI);
  console.log('Connected:', MONGO_URI);

  let created = 0;
  let skipped = 0;

  for (let i = 0; i < VOLUNTEERS.length; i++) {
    const name = VOLUNTEERS[i];
    const city = CITIES[i % CITIES.length];
    const locality = city.localities[Math.floor(i / CITIES.length) % city.localities.length];
    const email = `${slugify(name)}.${city.name.toLowerCase()}@seed.smartfoodai.com`;

    const existing = await User.findOne({ email });
    if (existing) {
      console.log(`  SKIP    ${email} (already exists)`);
      skipped++;
      continue;
    }

    const phone = `+91${9876500000 + i + 1}`;
    const address = `${locality.name}, ${city.name}, ${city.state}, ${locality.pincode}, ${city.country}`;

    const user = new User({
      name,
      email,
      password: SEED_PASSWORD,
      role: 'volunteer',
      phone,
      isEmailVerified: true,
      approvalStatus: 'approved',
      isActive: true,
      avatar: {
        url: `https://i.pravatar.cc/300?img=${(i % 70) + 1}`,
        publicId: '',
      },
      location: {
        type: 'Point',
        coordinates: locality.coordinates,
        address,
        city: city.name,
        state: city.state,
        pincode: locality.pincode,
        country: city.country,
      },
      volunteerProfile: {
        vehicleType: pick(VEHICLE_TYPES),
        isAvailable: rand(0, 9) > 1, // ~80% available
        completedDeliveries: rand(5, 200),
        rating: parseFloat((3.5 + Math.random() * 1.5).toFixed(1)),
        score: rand(50, 500),
        rewardsPoints: rand(10, 300),
      },
      lastSeen: daysAgo(rand(0, 2)),
    });

    await user.save();
    console.log(`  CREATED ${email} | ${name} | ${city.name} (${locality.name}) | ${phone}`);
    created++;
  }

  console.log('');
  console.log(`Seed complete: ${created} created, ${skipped} skipped.`);

  const totalVolunteers = await User.countDocuments({ role: 'volunteer' });
  const byCity = await User.aggregate([
    { $match: { role: 'volunteer' } },
    { $group: { _id: '$location.city', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  console.log(`\nTotal volunteers in DB: ${totalVolunteers}`);
  console.log('By city:');
  byCity.forEach((row) => console.log(`  ${row._id || '(no city)'}: ${row.count}`));

  await mongoose.disconnect();
  console.log('\n✓ Done!');
}

seedVolunteers().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
