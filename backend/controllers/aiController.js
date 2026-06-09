// Module 7 — AI Intelligence Platform controller
// All routes require admin role (enforced in aiRoutes.js).

const AIModel = require('../models/AIModel');
const HungerPrediction = require('../models/HungerPrediction');
const hungerService = require('../services/hungerPredictionService');
const demandService = require('../services/demandForecastService');
const wasteService = require('../services/wasteRiskService');
const etaService = require('../services/deliveryEtaService');
const routeService = require('../services/routeOptimizationService');

const VALID_MODEL_IDS = [
  'hunger_prediction',
  'demand_forecast',
  'waste_risk',
  'delivery_eta',
  'route_optimization',
];

const MODEL_DEFAULTS = [
  {
    modelId: 'hunger_prediction',
    displayName: 'Hunger Prediction Engine',
    description: 'Predicts food shortage risk and future meal demand per NGO region.',
  },
  {
    modelId: 'demand_forecast',
    displayName: 'Demand Forecasting Engine',
    description: 'Generates daily / weekly / monthly meal-demand forecasts per food category.',
  },
  {
    modelId: 'waste_risk',
    displayName: 'Food Waste Prediction Engine',
    description: 'Scores active donations for waste risk based on expiry and category perishability.',
  },
  {
    modelId: 'delivery_eta',
    displayName: 'Delivery ETA Prediction Engine',
    description: 'Predicts pickup and delivery times using historical volunteer speed analysis.',
  },
  {
    modelId: 'route_optimization',
    displayName: 'Smart Route Optimization Engine',
    description: 'Finds optimal multi-stop volunteer routes using nearest-neighbour TSP.',
  },
];

// Ensure all 5 model records exist in DB (idempotent).
const seedModels = async () => {
  for (const m of MODEL_DEFAULTS) {
    await AIModel.findOneAndUpdate(
      { modelId: m.modelId },
      { $setOnInsert: { ...m, status: 'untrained' } },
      { upsert: true }
    );
  }
};

// ── GET /api/ai/models ────────────────────────────────────────────────────────
const getModels = async (req, res, next) => {
  try {
    await seedModels();
    const models = await AIModel.find({ modelId: { $in: VALID_MODEL_IDS } })
      .sort({ modelId: 1 })
      .lean();
    res.json({ success: true, data: { items: models } });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/ai/models/:modelId/train ────────────────────────────────────────
const trainModel = async (req, res, next) => {
  try {
    const { modelId } = req.params;
    if (!VALID_MODEL_IDS.includes(modelId)) {
      return res.status(400).json({ success: false, message: `Invalid modelId. Must be one of: ${VALID_MODEL_IDS.join(', ')}` });
    }

    let result;
    switch (modelId) {
      case 'hunger_prediction': result = await hungerService.train(); break;
      case 'demand_forecast': result = await demandService.train(); break;
      case 'waste_risk': result = await wasteService.assess(); break;
      case 'delivery_eta': result = await etaService.train(); break;
      case 'route_optimization': result = await routeService.train(); break;
      default: break;
    }

    const model = await AIModel.findOne({ modelId }).lean();
    res.json({ success: true, message: `${model.displayName} trained successfully.`, data: { model, result } });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/ai/hunger-predictions ───────────────────────────────────────────
const getHungerPredictions = async (req, res, next) => {
  try {
    const { items, model } = await hungerService.getLatest();
    res.json({ success: true, data: { items, model } });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/ai/demand-forecast ───────────────────────────────────────────────
const getDemandForecast = async (req, res, next) => {
  try {
    const { model } = await demandService.getLatest();
    res.json({
      success: true,
      data: {
        model,
        forecast: model?.metrics?.forecastByCategory ?? {},
        overallDaily: model?.metrics?.overallDaily ?? [],
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/ai/waste-risk ────────────────────────────────────────────────────
const getWasteRisk = async (req, res, next) => {
  try {
    const { items, summary, model } = await wasteService.getLatest();
    res.json({ success: true, data: { items, summary, model } });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/ai/delivery-eta ──────────────────────────────────────────────────
const getDeliveryEta = async (req, res, next) => {
  try {
    const { model, activePredictions } = await etaService.getLatest();
    res.json({ success: true, data: { model, activePredictions } });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/ai/route-optimization ───────────────────────────────────────────
const getRouteOptimization = async (req, res, next) => {
  try {
    const { volunteerId, donationIds } = req.query;

    // If params provided, compute on-demand optimisation
    if (volunteerId && donationIds) {
      const ids = Array.isArray(donationIds) ? donationIds : String(donationIds).split(',');
      const result = await routeService.optimizeForVolunteer(volunteerId, ids);
      return res.json({ success: true, data: { optimized: result } });
    }

    // Otherwise return aggregate metrics
    const { model } = await routeService.getLatest();
    res.json({ success: true, data: { model } });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getModels,
  trainModel,
  getHungerPredictions,
  getDemandForecast,
  getWasteRisk,
  getDeliveryEta,
  getRouteOptimization,
};
