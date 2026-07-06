const express = require('express');
const { param, query } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  getModels,
  trainModel,
  getHungerPredictions,
  getDemandForecast,
  getWasteRisk,
  getDeliveryEta,
  getRouteOptimization,
  getInsights,
} = require('../controllers/aiController');

const router = express.Router();

// All AI endpoints require an authenticated admin.
router.use(protect, authorize('admin'));

// ── Model management ──────────────────────────────────────────────────────────
router.get('/models', getModels);

router.post(
  '/models/:modelId/train',
  validate([
    param('modelId')
      .isIn(['hunger_prediction', 'demand_forecast', 'waste_risk', 'delivery_eta', 'route_optimization'])
      .withMessage('Invalid modelId'),
  ]),
  trainModel
);

// ── AI data endpoints ─────────────────────────────────────────────────────────
router.get('/hunger-predictions', getHungerPredictions);

router.get(
  '/demand-forecast',
  validate([
    query('horizon')
      .optional()
      .isIn(['daily', 'weekly', 'monthly'])
      .withMessage('horizon must be daily, weekly, or monthly'),
  ]),
  getDemandForecast
);

router.get('/waste-risk', getWasteRisk);
router.get('/delivery-eta', getDeliveryEta);
router.get('/route-optimization', getRouteOptimization);

// ── Strategic AI recommendations (Gemini-powered, with rule-based fallback) ──
router.post('/insights', getInsights);

module.exports = router;
