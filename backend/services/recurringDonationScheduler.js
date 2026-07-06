// Recurring donation scheduler — a small, self-contained poller (same shape as
// nearbyDonationAlerts.js) that:
//   1. Sends a reminder (in-app + email + push) shortly before a schedule's next run.
//   2. Materializes a real Donation from the template once nextRunAt is reached,
//      then advances the schedule to its following occurrence.
// It never touches the Donation controller/routes — donors created this way go
// through the exact same Donation model/flow as a manually-submitted donation.

const crypto = require('crypto');
const qrcode = require('qrcode');

const RecurringDonationSchedule = require('../models/RecurringDonationSchedule');
const Donation = require('../models/Donation');
const User = require('../models/User');
const Notification = require('../models/Notification');
const sendEmail = require('../utils/sendEmail');
const emailTemplates = require('../utils/emailTemplates');
const sendPushNotification = require('../utils/sendPushNotification');

const POLL_INTERVAL_MS = 60 * 1000;
const BASE_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const PICKUP_WINDOW_HOURS = 6;

let timer = null;

const sendReminder = async (schedule, io) => {
  const donor = await User.findById(schedule.donor).select('name email pushTokens');
  if (!donor) return;

  const whenText = new Date(schedule.nextRunAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

  await Notification.create({
    recipient: donor._id,
    type: 'donation_reminder',
    title: 'Upcoming recurring donation',
    message: `Your recurring donation "${schedule.foodName}" is scheduled for ${whenText}.`,
    templateKey: 'donationReminder',
    data: { foodName: schedule.foodName, whenText },
    priority: 'normal',
  });

  if (io) {
    io.to(String(donor._id)).emit('notification:new', {
      type: 'donation_reminder',
      title: 'Upcoming recurring donation',
      message: `"${schedule.foodName}" is scheduled for ${whenText}.`,
    });
  }

  const { subject, html, text } = emailTemplates.donationReminder({
    name: donor.name,
    foodName: schedule.foodName,
    whenText,
    scheduleUrl: `${BASE_URL}/donor/schedule`,
  });
  sendEmail({ to: donor.email, subject, html, text, type: 'donation_reminder' }).catch(() => {});

  if (donor.pushTokens?.length) {
    sendPushNotification(donor.pushTokens, {
      title: 'Upcoming recurring donation',
      body: `"${schedule.foodName}" is scheduled for ${whenText}.`,
      data: { type: 'donation_reminder' },
    }).catch(() => {});
  }
};

const materializeOccurrence = async (schedule, io) => {
  const donor = await User.findById(schedule.donor);
  if (!donor) return;

  const expiryTime = new Date(schedule.nextRunAt.getTime() + PICKUP_WINDOW_HOURS * 60 * 60 * 1000);

  const donation = await Donation.create({
    donor: donor._id,
    foodName: schedule.foodName,
    quantity: schedule.quantity,
    estimatedMeals: schedule.estimatedMeals,
    category: schedule.category,
    foodType: schedule.foodType,
    notes: schedule.notes,
    expiryTime,
    pickupLocation: schedule.pickupLocation,
  });

  try {
    const qrToken = crypto.randomBytes(20).toString('hex');
    const qrDataUrl = await qrcode.toDataURL(
      JSON.stringify({ donationId: donation._id.toString(), token: qrToken, foodName: donation.foodName, createdAt: new Date().toISOString() }),
      { width: 300, margin: 2, color: { dark: '#000000', light: '#ffffff' } }
    );
    donation.qrCode = { token: qrToken, dataUrl: qrDataUrl, generatedAt: new Date() };
    await donation.save();
  } catch (err) {
    console.error('recurringDonationScheduler: QR generation failed —', err.message);
  }

  donor.donorProfile.totalDonations += 1;
  donor.donorProfile.mealsSaved += donation.estimatedMeals;
  donor.donorProfile.impactScore += Math.round(donation.estimatedMeals * 1.5);
  await donor.save({ validateBeforeSave: false });

  await Notification.create({
    recipient: donor._id,
    type: 'recurring_donation_created',
    title: 'Recurring donation created',
    message: `Your recurring donation "${donation.foodName}" is live and waiting to be matched with an NGO.`,
    templateKey: 'recurringDonationCreated',
    data: { foodName: donation.foodName },
    relatedDonation: donation._id,
    priority: 'normal',
  });

  if (io) {
    io.to(String(donor._id)).emit('notification:new', {
      type: 'recurring_donation_created',
      title: 'Recurring donation created',
      message: `"${donation.foodName}" was posted from your recurring schedule.`,
    });
    io.emit('donation:new', { donationId: donation._id, donor: donor._id });
    io.emit('stats:update', { reason: 'donation:new' });
    io.emit('leaderboard:update', { reason: 'donation:new' });
  }

  try {
    const { checkAndAwardBadges } = require('../controllers/rewardsController');
    await checkAndAwardBadges(donor._id, 'donor', io);
  } catch (_) { /* non-critical */ }

  schedule.lastRunAt = schedule.nextRunAt;
  schedule.occurrencesCreated += 1;
  schedule.createdDonationIds.push(donation._id);
  schedule.lastReminderSentFor = null;
  schedule.nextRunAt = schedule.computeNextRunAt(new Date());
  await schedule.save();
};

const poll = async () => {
  try {
    const io = require('../app').get('io');
    const now = new Date();

    // 1. Reminders due (nextRunAt within the reminder window, not yet sent for this occurrence)
    const dueForReminder = await RecurringDonationSchedule.find({
      isActive: true,
      reminderEnabled: true,
      nextRunAt: { $gt: now },
    });
    for (const schedule of dueForReminder) {
      const minutesUntilRun = (schedule.nextRunAt.getTime() - now.getTime()) / 60000;
      const alreadySent = schedule.lastReminderSentFor && schedule.lastReminderSentFor.getTime() === schedule.nextRunAt.getTime();
      if (!alreadySent && minutesUntilRun <= schedule.reminderMinutesBefore) {
        await sendReminder(schedule, io);
        schedule.lastReminderSentFor = schedule.nextRunAt;
        await schedule.save();
      }
    }

    // 2. Occurrences due
    const dueForRun = await RecurringDonationSchedule.find({ isActive: true, nextRunAt: { $lte: now } });
    for (const schedule of dueForRun) {
      await materializeOccurrence(schedule, io);
    }
  } catch (err) {
    console.error('recurringDonationScheduler: poll failed —', err.message);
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
