// One-off/rerunnable data-fix: award badges for existing users whose
// donation/delivery/beneficiary counts already qualify but who never
// passed through the award trigger (checkAndAwardBadges in
// rewardsController.js), which normally only fires on the real donation-
// created / delivery-completed code paths. Seed scripts insert history
// directly and bypass that trigger, so seeded demo accounts can show
// progress.percentage: 100 with earned: false until this runs.
//
// Idempotent — checkAndAwardBadges skips badges the user already holds,
// so rerunning is always safe.
//
// Usage: node utils/backfillBadges.js
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const { checkAndAwardBadges } = require('../controllers/rewardsController');

async function backfill() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB:', process.env.MONGO_URI);
  console.log('');

  const roles = ['donor', 'volunteer', 'ngo'];
  let usersChecked = 0;
  let badgesAwarded = 0;

  for (const role of roles) {
    const users = await User.find({ role }).select('_id name').lean();
    for (const user of users) {
      usersChecked++;
      const newBadges = await checkAndAwardBadges(user._id, role).catch((err) => {
        console.error(`  ERROR ${role} ${user.name} (${user._id}):`, err.message);
        return [];
      });
      if (newBadges.length) {
        badgesAwarded += newBadges.length;
        console.log(`  AWARDED ${newBadges.map((b) => b.name).join(', ')} -> ${role} ${user.name}`);
      }
    }
  }

  console.log('');
  console.log(`Backfill complete: ${usersChecked} users checked, ${badgesAwarded} badge(s) awarded.`);
  await mongoose.disconnect();
}

backfill().catch((err) => {
  console.error('Backfill failed:', err);
  process.exit(1);
});
