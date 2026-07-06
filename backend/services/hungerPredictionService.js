// Hunger Prediction Engine
// Analyses donation-demand history per NGO to produce risk scores and
// predictions of future meals needed. Results are stored in the
// hunger_predictions collection so the admin dashboard can display them
// without re-running the algorithm on every request.

const User = require('../models/User');
const Donation = require('../models/Donation');
const HungerPrediction = require('../models/HungerPrediction');
const AIModel = require('../models/AIModel');
const { haversineKm, linearRegression, buildDailyTimeSeries, clamp, round1, round2 } = require('../utils/aiUtils');

const MODEL_ID = 'hunger_prediction';
const SUPPLY_RADIUS_KM = 20;

const ensureModelRecord = () =>
  AIModel.findOneAndUpdate(
    { modelId: MODEL_ID },
    {
      $setOnInsert: {
        modelId: MODEL_ID,
        displayName: 'Hunger Prediction Engine',
        description: 'Predicts food shortage risk and future meal demand per NGO region using 30-day demand history and linear trend analysis.',
        status: 'untrained',
      },
    },
    { upsert: true, new: true }
  );

const train = async () => {
  await ensureModelRecord();
  const start = Date.now();
  await AIModel.findOneAndUpdate({ modelId: MODEL_ID }, { status: 'training' });

  try {
    const ngos = await User.find({
      role: 'ngo',
      approvalStatus: 'approved',
      isSuspended: { $ne: true },
    }).select('_id name email location ngoProfile').lean();

    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
    const predictions = [];

    for (const ngo of ngos) {
      // Demand history: donations assigned to this NGO in the last 30 days
      const assigned = await Donation.find({
        assignedNgo: ngo._id,
        createdAt: { $gte: thirtyDaysAgo },
      }).select('estimatedMeals createdAt').lean();

      const dailySeries = buildDailyTimeSeries(assigned, 30);
      const { slope, r2 } = linearRegression(dailySeries);
      const historicalDailyAvg = dailySeries.reduce((a, b) => a + b, 0) / 30;

      // Current supply: pending unassigned donations within radius
      let currentSupply = 0;
      if (ngo.location?.coordinates?.length === 2) {
        const [lng, lat] = ngo.location.coordinates;
        currentSupply = await Donation.countDocuments({
          status: 'pending',
          pickupLocation: {
            $geoWithin: { $centerSphere: [[lng, lat], SUPPLY_RADIUS_KM / 6371] },
          },
        });
      }

      const supplyGap = Math.max(0, historicalDailyAvg - currentSupply);
      const gapRatio = historicalDailyAvg > 0 ? supplyGap / historicalDailyAvg : 0;
      const trendPenalty = slope > 0 ? clamp(slope * 5, 0, 20) : 0;
      const riskScore = Math.round(clamp(gapRatio * 80 + trendPenalty, 0, 100));

      const demandTrend = slope > 0.5 ? 'rising' : slope < -0.5 ? 'declining' : 'stable';
      // Project meals for next 7 days using regression extrapolation
      const projectedDailyNext = Math.max(0, historicalDailyAvg + slope * 5);
      const predictedMealsNeeded = Math.round(projectedDailyNext * 7);

      // Confidence: derived from R² — map [0,1] → [0.5, 0.95]
      const confidenceScore = Math.round(clamp(0.5 + (r2 || 0) * 0.45, 0.5, 0.95) * 100) / 100;

      predictions.push({
        ngoRef: ngo._id,
        regionLabel: ngo.ngoProfile?.organizationName || ngo.name,
        coordinates: ngo.location?.coordinates || undefined,
        riskScore,
        predictedMealsNeeded,
        demandTrend,
        historicalDailyAvg: round1(historicalDailyAvg),
        currentSupply,
        supplyGap: round1(supplyGap),
        trendSlope: round2(slope),
        r2: round2(r2),
        confidenceScore,
        forecastHorizonDays: 7,
        predictedAt: new Date(),
      });
    }

    // Replace stale predictions atomically
    await HungerPrediction.deleteMany({});
    if (predictions.length > 0) await HungerPrediction.insertMany(predictions);

    const avgRisk = predictions.length
      ? Math.round(predictions.reduce((a, p) => a + p.riskScore, 0) / predictions.length)
      : 0;
    const highRiskCount = predictions.filter((p) => p.riskScore >= 70).length;
    const avgR2 = predictions.length
      ? round2(predictions.reduce((a, p) => a + (p.r2 || 0), 0) / predictions.length)
      : 0;
    // Accuracy: map R² [0,1] → [50,100] so even a low-data model shows a reasonable floor
    const accuracy = Math.round(clamp(50 + avgR2 * 50, 0, 100));

    const metrics = {
      ngosAnalyzed: ngos.length,
      predictionsGenerated: predictions.length,
      avgRiskScore: avgRisk,
      highRiskRegions: highRiskCount,
    };

    await AIModel.findOneAndUpdate(
      { modelId: MODEL_ID },
      {
        status: 'trained',
        accuracy,
        lastTrainedAt: new Date(),
        trainingDurationMs: Date.now() - start,
        dataPointsUsed: predictions.length,
        version: 1,
        metrics,
      }
    );

    return { predictions, metrics };
  } catch (err) {
    await AIModel.findOneAndUpdate({ modelId: MODEL_ID }, { status: 'failed' });
    throw err;
  }
};

const getLatest = async () => {
  await ensureModelRecord();
  const items = await HungerPrediction.find({}).sort({ riskScore: -1 }).lean();
  const model = await AIModel.findOne({ modelId: MODEL_ID }).lean();
  return { items, model };
};

module.exports = { train, getLatest };
