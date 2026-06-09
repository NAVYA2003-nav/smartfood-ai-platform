// Real-time "new donation nearby" alerts for approved NGOs.
//
// Implemented as a small, fully self-contained poller — it never touches the
// Donation model/schema/controller (Modules 1-3 stay untouched). Every few
// seconds it reads any pending, unassigned donations created since the last
// check, finds approved NGOs within real range of the donation's GeoJSON
// pickup point (via the existing 2dsphere index), and notifies them — both
// persisted (Notification) and live (Socket.io room targeted at the NGO's
// user id, joined in server.js's connection handler).

const Donation = require('../models/Donation');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { distanceKmBetween } = require('./recommendationService');

const ALERT_RADIUS_METERS = 25 * 1000;
const POLL_INTERVAL_MS = 20 * 1000;

let lastCheckedAt = new Date();
let timer = null;

const notifyForDonation = async (donation, io) => {
  const nearbyNgos = await User.find({
    role: 'ngo',
    approvalStatus: 'approved',
    location: { $near: { $geometry: donation.pickupLocation, $maxDistance: ALERT_RADIUS_METERS } },
  }).select('_id location');

  if (!nearbyNgos.length) return;

  await Notification.insertMany(
    nearbyNgos.map((ngo) => ({
      recipient: ngo._id,
      type: 'new_donation',
      title: 'New donation nearby',
      message: `"${donation.foodName}" (~${donation.estimatedMeals} meals) was just posted near your NGO. Check Available Food to claim it.`,
      relatedDonation: donation._id,
      priority: 'normal',
    }))
  );

  if (io) {
    nearbyNgos.forEach((ngo) => {
      io.to(String(ngo._id)).emit('donation:nearby', {
        donationId: donation._id,
        foodName: donation.foodName,
        estimatedMeals: donation.estimatedMeals,
        category: donation.category,
        distanceKm: Math.round(distanceKmBetween(donation.pickupLocation, ngo.location) * 10) / 10,
      });
    });
  }
};

const poll = async () => {
  const since = lastCheckedAt;
  const checkedAt = new Date();

  try {
    const freshDonations = await Donation.find({
      status: 'pending',
      assignedNgo: null,
      createdAt: { $gt: since },
    }).select('foodName estimatedMeals category pickupLocation createdAt');

    if (freshDonations.length) {
      // Lazily resolve `io` — by the time this poller is running, app.js has
      // fully loaded and cached its module.exports, so this is a cheap lookup
      // that avoids a circular require at module-load time.
      const io = require('../app').get('io');
      await Promise.all(freshDonations.map((donation) => notifyForDonation(donation, io)));
    }
  } catch (err) {
    console.error('nearbyDonationAlerts: poll failed —', err.message);
  } finally {
    lastCheckedAt = checkedAt;
  }
};

const start = () => {
  if (timer) return;
  timer = setInterval(poll, POLL_INTERVAL_MS);
  if (timer.unref) timer.unref();
};

const stop = () => {
  if (!timer) return;
  clearInterval(timer);
  timer = null;
};

module.exports = { start, stop };
