/* eslint-disable no-console */
// Demo account seeder — run via: node utils/seedData.js
// Creates 4 demo accounts if they don't already exist.
// Safe to run multiple times (upsert behaviour: skips existing accounts).

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const DEMO_PASSWORD = 'Demo@1234';

const DEMO_USERS = [
  {
    name: 'Demo Admin',
    email: 'admin@demo.com',
    password: DEMO_PASSWORD,
    role: 'admin',
    isEmailVerified: true,
    approvalStatus: 'not_required',
  },
  {
    name: 'Demo Donor',
    email: 'donor@demo.com',
    password: DEMO_PASSWORD,
    role: 'donor',
    isEmailVerified: true,
    approvalStatus: 'not_required',
    donorProfile: {
      organizationName: 'Demo Kitchen',
      donorType: 'restaurant',
      totalDonations: 0,
      mealsSaved: 0,
    },
    location: {
      type: 'Point',
      coordinates: [77.5946, 12.9716], // MG Road, Bengaluru [lng, lat]
      address: 'MG Road, Bengaluru',
    },
  },
  {
    name: 'Demo NGO',
    email: 'ngo@demo.com',
    password: DEMO_PASSWORD,
    role: 'ngo',
    isEmailVerified: true,
    approvalStatus: 'approved',
    ngoProfile: {
      organizationName: 'Demo Relief Foundation',
      registrationNumber: 'NGO-DEMO-001',
      capacity: 200,
    },
    location: {
      type: 'Point',
      coordinates: [77.6068, 12.9606], // Indiranagar, Bengaluru [lng, lat]
      address: 'Indiranagar, Bengaluru',
    },
  },
  {
    name: 'Demo Volunteer',
    email: 'volunteer@demo.com',
    password: DEMO_PASSWORD,
    role: 'volunteer',
    isEmailVerified: true,
    approvalStatus: 'approved',
    volunteerProfile: {
      vehicleType: 'bike',
      isAvailable: true,
      completedDeliveries: 0,
    },
    location: {
      type: 'Point',
      coordinates: [77.601, 12.955], // Domlur, Bengaluru [lng, lat]
      address: 'Domlur, Bengaluru',
    },
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB:', process.env.MONGO_URI);
  console.log('');

  let created = 0;
  let skipped = 0;

  for (const userData of DEMO_USERS) {
    const existing = await User.findOne({ email: userData.email });
    if (existing) {
      console.log(`  SKIP    ${userData.email} (already exists, role=${existing.role})`);
      skipped++;
      continue;
    }

    const user = new User(userData);
    await user.save();
    console.log(`  CREATED ${userData.email} | role=${userData.role} | approved=${userData.approvalStatus}`);
    created++;
  }

  console.log('');
  console.log(`Seed complete: ${created} created, ${skipped} skipped.`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
