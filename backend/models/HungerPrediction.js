const mongoose = require('mongoose');

const { Schema } = mongoose;

const HungerPredictionSchema = new Schema(
  {
    regionLabel: { type: String, required: true },
    ngoRef: { type: Schema.Types.ObjectId, ref: 'User' },
    coordinates: { type: [Number] }, // [lng, lat] GeoJSON
    riskScore: { type: Number, min: 0, max: 100, default: 0 },
    predictedMealsNeeded: { type: Number, min: 0, default: 0 },
    demandTrend: { type: String, enum: ['rising', 'stable', 'declining'], default: 'stable' },
    historicalDailyAvg: { type: Number, default: 0 },
    currentSupply: { type: Number, default: 0 },
    supplyGap: { type: Number, default: 0 },
    trendSlope: { type: Number, default: 0 },
    forecastHorizonDays: { type: Number, default: 7 },
    predictedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

HungerPredictionSchema.index({ riskScore: -1 });
HungerPredictionSchema.index({ ngoRef: 1 });

module.exports = mongoose.model('HungerPrediction', HungerPredictionSchema);
