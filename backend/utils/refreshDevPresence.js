const User = require('../models/User');

/**
 * Development-only: refreshes lastSeen for approved volunteers and NGOs so the
 * live map and Command Center show realistic "online" indicators without needing
 * real browser sessions. Distributes lastSeen values randomly across the past
 * 25 minutes so only a subset appears "online" (threshold = 30 min).
 * No-ops silently in production.
 */
const refreshDevPresence = async () => {
  if (process.env.NODE_ENV === 'production') return;

  const now = Date.now();
  const volunteers = await User.find({
    role: 'volunteer',
    approvalStatus: 'approved',
    isSuspended: false,
    isActive: true,
  }).select('_id').lean();

  const ngos = await User.find({
    role: 'ngo',
    approvalStatus: 'approved',
    isSuspended: false,
    isActive: true,
  }).select('_id').lean();

  const donors = await User.find({
    role: 'donor',
    isSuspended: false,
    isActive: true,
  }).select('_id').lean();

  const bulkOps = [];

  // ~60% of approved volunteers appear online (lastSeen within 25 min)
  volunteers.forEach((v, i) => {
    const minutesAgo = i % 5 === 0 ? 45 + (i % 20) : (i % 25); // ~80% online
    bulkOps.push({
      updateOne: {
        filter: { _id: v._id },
        update: { $set: { lastSeen: new Date(now - minutesAgo * 60_000) } },
      },
    });
  });

  // ~70% of NGOs appear online
  ngos.forEach((n, i) => {
    const minutesAgo = i % 4 === 0 ? 40 + (i % 20) : (i % 28);
    bulkOps.push({
      updateOne: {
        filter: { _id: n._id },
        update: { $set: { lastSeen: new Date(now - minutesAgo * 60_000) } },
      },
    });
  });

  // ~50% of donors appear online
  donors.forEach((d, i) => {
    const minutesAgo = i % 3 === 0 ? 35 + (i % 25) : (i % 29);
    bulkOps.push({
      updateOne: {
        filter: { _id: d._id },
        update: { $set: { lastSeen: new Date(now - minutesAgo * 60_000) } },
      },
    });
  });

  if (bulkOps.length) {
    await User.bulkWrite(bulkOps, { ordered: false });
    console.log(`[dev] Refreshed lastSeen for ${volunteers.length} volunteers, ${ngos.length} NGOs, ${donors.length} donors`);
  }
};

module.exports = refreshDevPresence;
