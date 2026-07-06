const asyncHandler = require('express-async-handler');

const Delivery = require('../models/Delivery');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { ApiError } = require('../middleware/errorHandler');

const round2 = (n) => Math.round((n || 0) * 100) / 100;

// Recomputes the volunteer's aggregate rating from every delivery they've ever
// been rated on, so `volunteerProfile.rating` stays an honest, real average —
// never a static or fabricated number — and "Total Reviews" is just a count.
const recomputeVolunteerRating = async (volunteerId) => {
  const [agg] = await Delivery.aggregate([
    { $match: { volunteer: volunteerId, 'ngoRatingOfVolunteer.score': { $exists: true } } },
    { $group: { _id: null, average: { $avg: '$ngoRatingOfVolunteer.score' }, total: { $sum: 1 } } },
  ]);
  const rating = round2(agg?.average || 0);
  const totalReviews = agg?.total || 0;
  await User.findByIdAndUpdate(volunteerId, { 'volunteerProfile.rating': rating });
  return { rating, totalReviews };
};

// @desc   NGO rates the volunteer who completed a delivery — feeds the
//         volunteer's "Average Rating" / "Total Reviews" stats on their dashboard
// @route  POST /api/deliveries/:id/rate-volunteer
// @access NGO (this lives outside ngoRoutes/ngoController so Module 4 stays untouched)
const rateVolunteer = asyncHandler(async (req, res) => {
  const { score, feedback } = req.body;

  const delivery = await Delivery.findOne({ _id: req.params.id, ngo: req.user._id });
  if (!delivery) throw new ApiError(404, 'Delivery not found');
  if (delivery.status !== 'delivered') {
    throw new ApiError(400, 'You can only rate a volunteer once the delivery is completed');
  }
  if (delivery.ngoRatingOfVolunteer?.score) {
    throw new ApiError(400, 'You have already rated this delivery');
  }

  delivery.ngoRatingOfVolunteer = { score, feedback, ratedAt: new Date() };
  await delivery.save();

  const { rating, totalReviews } = await recomputeVolunteerRating(delivery.volunteer);
  const ngoLabel = req.user.ngoProfile?.organizationName || req.user.name;

  await Notification.create({
    recipient: delivery.volunteer,
    type: 'system',
    title: 'You received a new rating',
    message: `${ngoLabel} rated your delivery ${score}/5${feedback ? `: "${feedback}"` : '.'}`,
    templateKey: feedback ? 'volunteerRatingReceivedWithFeedback' : 'volunteerRatingReceived',
    data: feedback ? { raterName: ngoLabel, score, feedback } : { raterName: ngoLabel, score },
    relatedDonation: delivery.donation,
    relatedDelivery: delivery._id,
    priority: 'normal',
  });

  const io = req.app.get('io');
  if (io) {
    io.to(String(delivery.volunteer)).emit('delivery:rated', {
      deliveryId: delivery._id,
      score,
      feedback,
      averageRating: rating,
      totalReviews,
    });
  }

  res.json({
    success: true,
    message: 'Rating submitted successfully',
    data: { rating: delivery.ngoRatingOfVolunteer, averageRating: rating, totalReviews },
  });
});

module.exports = { rateVolunteer };
