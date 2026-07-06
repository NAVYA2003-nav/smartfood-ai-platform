// Module 7 — AI Intelligence Platform controller
// All routes require admin role (enforced in aiRoutes.js).

const AIModel = require('../models/AIModel');
const HungerPrediction = require('../models/HungerPrediction');
const hungerService = require('../services/hungerPredictionService');
const demandService = require('../services/demandForecastService');
const wasteService = require('../services/wasteRiskService');
const etaService = require('../services/deliveryEtaService');
const routeService = require('../services/routeOptimizationService');
const geminiClient = require('../utils/geminiClient');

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

// ── Strategic AI Recommendations ──────────────────────────────────────────────

const INSIGHTS_SYSTEM_PROMPT = `You are a strategic operations analyst for SmartFood AI, a food redistribution
platform. You will be given a JSON snapshot of the platform's AI model outputs
(hunger risk by region, demand forecast, food waste risk, route optimization
efficiency). Produce 3-5 prioritized, actionable recommendations for the
operations team for TODAY.

Rules:
- Output a markdown bulleted list ONLY — one recommendation per line, each starting with "- ".
- Each line must start with a bolded action verb (e.g. "**Dispatch**", "**Prioritize**", "**Reassign**").
- Each recommendation must be 1-2 sentences and reference specific numbers from the data provided.
- Do not include any preamble, headings, or closing remarks — just the bullet list.`;

// Rule-based fallback — mirrors the structure Gemini is asked to produce so
// the frontend can render either source identically.
function buildRuleBasedInsights(summary) {
  const { hunger, demand, waste, route } = summary;
  const lines = [];

  if (hunger.highRiskRegions > 0) {
    const top = hunger.topRegions[0];
    lines.push(
      `- **Prioritize** food allocation to **${top?.region || 'high-risk regions'}** — risk score ${top?.riskScore}%, projected to need ~${top?.predictedMealsNeeded} meals over the next 7 days (${hunger.highRiskRegions} region${hunger.highRiskRegions === 1 ? '' : 's'} currently at high risk).`
    );
  } else {
    lines.push(`- **Maintain** current supply distribution — none of the ${hunger.regionsAnalyzed} analyzed NGO regions are currently flagged as high hunger risk.`);
  }

  if (waste.critical > 0) {
    const top = waste.topAtRisk[0];
    lines.push(
      `- **Dispatch immediately** for "${top?.foodName || 'the top item'}" (expires in ~${top?.hoursToExpiry ?? 0}h) and ${Math.max(0, waste.critical - 1)} other critical-risk donation${waste.critical - 1 === 1 ? '' : 's'} before they spoil.`
    );
  } else if (waste.high > 0) {
    lines.push(`- **Schedule pickups soon** for ${waste.high} donation${waste.high === 1 ? '' : 's'} flagged as high waste risk to avoid them becoming critical.`);
  } else {
    lines.push(`- **Waste risk is currently low** — ${waste.totalAssessed} active donation${waste.totalAssessed === 1 ? '' : 's'} assessed, none in critical condition.`);
  }

  const peakDay = (demand.overallDaily || []).reduce((a, b) => (b.total > (a?.total || 0) ? b : a), null);
  if (peakDay && peakDay.total > 0) {
    lines.push(`- **Plan ahead for ${peakDay.date}** — demand forecast peaks at ${peakDay.total} meals across ${demand.categoriesModeled} food categor${demand.categoriesModeled === 1 ? 'y' : 'ies'}.`);
  }

  if (route.efficiency != null) {
    lines.push(
      `- **Keep volunteer assignments geographically clustered** — route optimization is running at ${route.efficiency}% efficiency, saving an average of ${route.avgDistanceSavedKm ?? 0} km and ${route.avgTimeSavedMin ?? 0} min per delivery.`
    );
  }

  return lines.slice(0, 5).join('\n');
}

// ── POST /api/ai/insights ───────────────────────────────────────────────────
const getInsights = async (req, res, next) => {
  try {
    const [{ items: hungerItems }, { model: demandModel }, { items: wasteItems, summary: wasteSummary }, { model: routeModel }] = await Promise.all([
      hungerService.getLatest(),
      demandService.getLatest(),
      wasteService.getLatest(),
      routeService.getLatest(),
    ]);

    const highRiskRegions = hungerItems.filter((p) => p.riskScore >= 70);

    const summary = {
      hunger: {
        regionsAnalyzed: hungerItems.length,
        highRiskRegions: highRiskRegions.length,
        topRegions: highRiskRegions.slice(0, 3).map((p) => ({
          region: p.regionLabel,
          riskScore: p.riskScore,
          predictedMealsNeeded: p.predictedMealsNeeded,
          trend: p.demandTrend,
        })),
      },
      demand: {
        categoriesModeled: demandModel?.metrics?.categoriesModeled || 0,
        overallDaily: demandModel?.metrics?.overallDaily || [],
      },
      waste: {
        totalAssessed: wasteSummary?.totalAssessed ?? wasteItems.length,
        critical: wasteSummary?.critical || 0,
        high: wasteSummary?.high || 0,
        topAtRisk: wasteItems.slice(0, 3).map((w) => ({
          foodName: w.foodName,
          riskScore: w.wasteRiskScore,
          hoursToExpiry: w.hoursToExpiry,
          recommendation: w.recommendation,
        })),
      },
      route: {
        efficiency: routeModel?.accuracy ?? null,
        avgDistanceSavedKm: routeModel?.metrics?.avgDistanceSavedKm ?? null,
        avgTimeSavedMin: routeModel?.metrics?.avgTimeSavedMin ?? null,
      },
    };

    const geminiText = await geminiClient.generateText({
      contents: [{ role: 'user', parts: [{ text: `Platform snapshot (JSON):\n${JSON.stringify(summary)}` }] }],
      systemInstruction: INSIGHTS_SYSTEM_PROMPT,
      generationConfig: { maxOutputTokens: 500 },
    });

    if (geminiText) {
      return res.json({ success: true, data: { source: 'gemini', recommendations: geminiText, summary } });
    }

    res.json({ success: true, data: { source: 'rule', recommendations: buildRuleBasedInsights(summary), summary } });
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
  getInsights,
};
