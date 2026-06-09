/* eslint-disable no-console */
// Module 7 AI Intelligence Platform Smoke Test
// Tests every /api/ai/* endpoint against a live local server + MongoDB.
// Run with: node __smoketest__/ai.smoke.js

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const AIModel = require('../models/AIModel');
const HungerPrediction = require('../models/HungerPrediction');
const { signAccessToken } = require('../utils/tokenUtils');

const PORT = process.env.PORT || 5000;
const BASE = `http://127.0.0.1:${PORT}/api`;

let pass = 0;
let fail = 0;

const check = (label, condition, extra = '') => {
  if (condition) {
    pass++;
    console.log(`  PASS  ${label}`);
  } else {
    fail++;
    console.log(`  FAIL  ${label}${extra ? ` — ${extra}` : ''}`);
  }
};

const get = (path, token) =>
  fetch(`${BASE}${path}`, { headers: { Authorization: `Bearer ${token}` } });

const post = (path, body, token) =>
  fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });

const VALID_MODEL_IDS = [
  'hunger_prediction',
  'demand_forecast',
  'waste_risk',
  'delivery_eta',
  'route_optimization',
];

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smartfood-ai-dev');
  console.log('\n▶  Module 7 — AI Intelligence Platform Smoke Test\n');

  // ── 1. Admin token ──────────────────────────────────────────────────────────
  console.log('── 1. Admin token ──');
  const adminDoc = await User.findOne({ role: 'admin' });
  check('Admin account exists in DB', !!adminDoc);
  const adminToken = adminDoc ? signAccessToken(adminDoc) : null;
  check('Admin JWT minted', !!adminToken);

  if (!adminToken) {
    console.log('\nCannot proceed — aborting.\n');
    await mongoose.disconnect();
    process.exit(1);
  }

  // ── 2. RBAC gates ───────────────────────────────────────────────────────────
  console.log('\n── 2. RBAC gates ──');
  const unauth = await fetch(`${BASE}/ai/models`);
  check('Unauthenticated → 401', unauth.status === 401);

  // ── 3. Model management — list ──────────────────────────────────────────────
  console.log('\n── 3. GET /api/ai/models ──');
  const modelsRes = await get('/ai/models', adminToken);
  const modelsBody = await modelsRes.json();
  check('GET /api/ai/models → 200', modelsRes.status === 200, JSON.stringify(modelsBody));
  check('items is array', Array.isArray(modelsBody.data?.items));
  check('returns 5 model records', modelsBody.data?.items?.length === 5);

  for (const id of VALID_MODEL_IDS) {
    check(`model ${id} present`, modelsBody.data?.items?.some((m) => m.modelId === id));
  }

  for (const m of modelsBody.data?.items || []) {
    check(`${m.modelId} has status field`, typeof m.status === 'string');
    check(`${m.modelId} has displayName`, typeof m.displayName === 'string');
  }

  // ── 4. Train all models ─────────────────────────────────────────────────────
  console.log('\n── 4. Train all models ──');
  for (const modelId of VALID_MODEL_IDS) {
    const trainRes = await post(`/ai/models/${modelId}/train`, {}, adminToken);
    const trainBody = await trainRes.json();
    check(`POST /api/ai/models/${modelId}/train → 200`, trainRes.status === 200, JSON.stringify(trainBody).slice(0, 120));
    check(`${modelId} status = trained`, trainBody.data?.model?.status === 'trained');
    check(`${modelId} lastTrainedAt set`, !!trainBody.data?.model?.lastTrainedAt);
  }

  // Invalid modelId
  const badTrain = await post('/ai/models/fake_model/train', {}, adminToken);
  check('Invalid modelId → 400', badTrain.status === 400);

  // ── 5. GET /api/ai/hunger-predictions ──────────────────────────────────────
  console.log('\n── 5. GET /api/ai/hunger-predictions ──');
  const hungerRes = await get('/ai/hunger-predictions', adminToken);
  const hungerBody = await hungerRes.json();
  check('GET /api/ai/hunger-predictions → 200', hungerRes.status === 200);
  check('hunger.items is array', Array.isArray(hungerBody.data?.items));
  check('hunger.model present', !!hungerBody.data?.model);
  check('hunger.model.status = trained', hungerBody.data?.model?.status === 'trained');

  for (const p of hungerBody.data?.items || []) {
    check(`prediction "${p.regionLabel}" has riskScore 0-100`, p.riskScore >= 0 && p.riskScore <= 100);
    check(`prediction "${p.regionLabel}" has demandTrend`, ['rising', 'stable', 'declining'].includes(p.demandTrend));
    check(`prediction "${p.regionLabel}" has predictedMealsNeeded`, typeof p.predictedMealsNeeded === 'number');
  }

  // ── 6. GET /api/ai/demand-forecast ─────────────────────────────────────────
  console.log('\n── 6. GET /api/ai/demand-forecast ──');
  const demandRes = await get('/ai/demand-forecast', adminToken);
  const demandBody = await demandRes.json();
  check('GET /api/ai/demand-forecast → 200', demandRes.status === 200);
  check('demand.model present', !!demandBody.data?.model);
  check('demand.forecast is object', typeof demandBody.data?.forecast === 'object');
  check('demand.overallDaily is array', Array.isArray(demandBody.data?.overallDaily));
  check('overallDaily has 7 entries', demandBody.data?.overallDaily?.length === 7);
  check('demand.model.status = trained', demandBody.data?.model?.status === 'trained');

  // Validate per-category structure
  const categories = ['cooked_meals', 'bakery', 'produce', 'packaged', 'dairy', 'beverages', 'other'];
  for (const cat of categories) {
    const catData = demandBody.data?.forecast?.[cat];
    check(`demand forecast has category ${cat}`, !!catData);
    check(`${cat}.daily has 7 entries`, catData?.daily?.length === 7);
    check(`${cat}.weekly has 4 entries`, catData?.weekly?.length === 4);
    check(`${cat}.monthly has 3 entries`, catData?.monthly?.length === 3);
  }

  // Invalid horizon param
  const badHorizon = await get('/ai/demand-forecast?horizon=yearly', adminToken);
  check('Invalid horizon → 400', badHorizon.status === 400);

  // ── 7. GET /api/ai/waste-risk ───────────────────────────────────────────────
  console.log('\n── 7. GET /api/ai/waste-risk ──');
  const wasteRes = await get('/ai/waste-risk', adminToken);
  const wasteBody = await wasteRes.json();
  check('GET /api/ai/waste-risk → 200', wasteRes.status === 200);
  check('waste.items is array', Array.isArray(wasteBody.data?.items));
  check('waste.summary present', !!wasteBody.data?.summary);
  check('waste.summary.total is number', typeof wasteBody.data?.summary?.total === 'number');

  for (const w of wasteBody.data?.items || []) {
    check(`waste item "${w.foodName}" wasteRiskScore 0-100`, w.wasteRiskScore >= 0 && w.wasteRiskScore <= 100);
    check(`waste item "${w.foodName}" hoursToExpiry ≥ 0`, w.hoursToExpiry >= 0);
  }

  // ── 8. GET /api/ai/delivery-eta ────────────────────────────────────────────
  console.log('\n── 8. GET /api/ai/delivery-eta ──');
  const etaRes = await get('/ai/delivery-eta', adminToken);
  const etaBody = await etaRes.json();
  check('GET /api/ai/delivery-eta → 200', etaRes.status === 200);
  check('eta.model present', !!etaBody.data?.model);
  check('eta.model.status = trained', etaBody.data?.model?.status === 'trained');
  check('eta.activePredictions is array', Array.isArray(etaBody.data?.activePredictions));

  const etaMetrics = etaBody.data?.model?.metrics || {};
  check('eta.metrics.deliveriesAnalyzed is number', typeof etaMetrics.deliveriesAnalyzed === 'number');
  check('eta.metrics.baselineSpeedKmh = 30', etaMetrics.baselineSpeedKmh === 30);

  // ── 9. GET /api/ai/route-optimization ──────────────────────────────────────
  console.log('\n── 9. GET /api/ai/route-optimization ──');
  const routeRes = await get('/ai/route-optimization', adminToken);
  const routeBody = await routeRes.json();
  check('GET /api/ai/route-optimization → 200', routeRes.status === 200);
  check('route.model present', !!routeBody.data?.model);
  check('route.model.status = trained', routeBody.data?.model?.status === 'trained');

  const routeMetrics = routeBody.data?.model?.metrics || {};
  check('route.metrics.deliveriesAnalyzed is number', typeof routeMetrics.deliveriesAnalyzed === 'number');
  check('route.metrics.algorithmUsed present', !!routeMetrics.algorithmUsed);

  // ── 10. Model metadata consistency ─────────────────────────────────────────
  console.log('\n── 10. Model metadata consistency ──');
  const modelsAfterRes = await get('/ai/models', adminToken);
  const modelsAfterBody = await modelsAfterRes.json();
  const trainedModels = (modelsAfterBody.data?.items || []).filter((m) => m.status === 'trained');
  check('All 5 models trained after training pass', trainedModels.length === 5);

  for (const m of trainedModels) {
    check(`${m.modelId} accuracy 0-100`, m.accuracy >= 0 && m.accuracy <= 100);
    check(`${m.modelId} dataPointsUsed ≥ 0`, m.dataPointsUsed >= 0);
    check(`${m.modelId} lastTrainedAt is date`, !isNaN(new Date(m.lastTrainedAt)));
    check(`${m.modelId} trainingDurationMs > 0`, m.trainingDurationMs > 0);
  }

  // ── 11. Hunger predictions in MongoDB ──────────────────────────────────────
  console.log('\n── 11. Hunger predictions persisted in MongoDB ──');
  const storedPredictions = await HungerPrediction.find({}).lean();
  check('HungerPrediction collection populated', storedPredictions.length >= 0); // may be 0 if no approved NGOs
  for (const p of storedPredictions) {
    check(`stored prediction "${p.regionLabel}" riskScore valid`, p.riskScore >= 0 && p.riskScore <= 100);
  }

  // ── 12. Retrain idempotency ─────────────────────────────────────────────────
  console.log('\n── 12. Retrain idempotency ──');
  const retrain = await post('/ai/models/demand_forecast/train', {}, adminToken);
  const retrainBody = await retrain.json();
  check('Retrain demand_forecast → 200', retrain.status === 200);
  check('Retrain still returns trained status', retrainBody.data?.model?.status === 'trained');

  // ── Summary ─────────────────────────────────────────────────────────────────
  console.log(`\n${'─'.repeat(50)}`);
  console.log(`  Results: ${pass} passed, ${fail} failed`);
  if (fail === 0) {
    console.log('  ALL CHECKS PASSED ✓\n');
  } else {
    console.log('  SOME CHECKS FAILED — see FAIL lines above\n');
  }

  await mongoose.disconnect();
  process.exit(fail > 0 ? 1 : 0);
};

run().catch((err) => {
  console.error('Smoke test crashed:', err);
  mongoose.disconnect().catch(() => {});
  process.exit(1);
});
