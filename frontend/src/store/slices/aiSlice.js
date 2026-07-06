import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as aiService from '../../services/aiService';

// ── Thunks ────────────────────────────────────────────────────────────────────

export const fetchAiModels = createAsyncThunk('ai/fetchModels', async (_, { rejectWithValue }) => {
  try {
    const data = await aiService.fetchModels();
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to load models');
  }
});

export const trainAiModel = createAsyncThunk('ai/trainModel', async (modelId, { rejectWithValue }) => {
  try {
    const data = await aiService.trainModel(modelId);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Training failed');
  }
});

export const fetchHungerPredictions = createAsyncThunk('ai/fetchHunger', async (_, { rejectWithValue }) => {
  try {
    const data = await aiService.fetchHungerPredictions();
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to load hunger predictions');
  }
});

export const fetchDemandForecast = createAsyncThunk('ai/fetchDemand', async (params, { rejectWithValue }) => {
  try {
    const data = await aiService.fetchDemandForecast(params);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to load demand forecast');
  }
});

export const fetchWasteRisk = createAsyncThunk('ai/fetchWaste', async (_, { rejectWithValue }) => {
  try {
    const data = await aiService.fetchWasteRisk();
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to load waste risk');
  }
});

export const fetchDeliveryEta = createAsyncThunk('ai/fetchEta', async (_, { rejectWithValue }) => {
  try {
    const data = await aiService.fetchDeliveryEta();
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to load delivery ETA');
  }
});

export const fetchRouteOptimization = createAsyncThunk('ai/fetchRoute', async (params, { rejectWithValue }) => {
  try {
    const data = await aiService.fetchRouteOptimization(params);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to load route optimization');
  }
});

export const fetchAiInsights = createAsyncThunk('ai/fetchInsights', async (_, { rejectWithValue }) => {
  try {
    const data = await aiService.fetchInsights();
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to load AI recommendations');
  }
});

// ── Slice ─────────────────────────────────────────────────────────────────────

const initialState = {
  // Model management
  models: [],
  modelsStatus: 'idle',
  modelsError: null,

  // Training
  trainingModelId: null,
  trainStatus: 'idle',
  trainMessage: null,
  trainError: null,

  // Hunger predictions
  hungerPredictions: [],
  hungerModel: null,
  hungerStatus: 'idle',
  hungerError: null,

  // Demand forecast
  demandForecast: {},
  demandOverallDaily: [],
  demandModel: null,
  demandStatus: 'idle',
  demandError: null,

  // Waste risk
  wasteRisk: [],
  wasteRiskSummary: null,
  wasteModel: null,
  wasteStatus: 'idle',
  wasteError: null,

  // Delivery ETA
  etaModel: null,
  etaActivePredictions: [],
  etaStatus: 'idle',
  etaError: null,

  // Route optimization
  routeModel: null,
  routeStatus: 'idle',
  routeError: null,

  // Strategic AI insights/recommendations
  insights: null,
  insightsSource: null,
  insightsSummary: null,
  insightsStatus: 'idle',
  insightsError: null,
};

const aiSlice = createSlice({
  name: 'ai',
  initialState,
  reducers: {
    clearTrainFeedback(state) {
      state.trainStatus = 'idle';
      state.trainMessage = null;
      state.trainError = null;
      state.trainingModelId = null;
    },
  },
  extraReducers: (builder) => {
    // ── fetchAiModels ───────────────────────────────────────────────────────
    builder
      .addCase(fetchAiModels.pending, (state) => { state.modelsStatus = 'loading'; state.modelsError = null; })
      .addCase(fetchAiModels.fulfilled, (state, action) => {
        state.modelsStatus = 'succeeded';
        state.models = action.payload.items || [];
      })
      .addCase(fetchAiModels.rejected, (state, action) => {
        state.modelsStatus = 'failed';
        state.modelsError = action.payload;
      });

    // ── trainAiModel ────────────────────────────────────────────────────────
    builder
      .addCase(trainAiModel.pending, (state, action) => {
        state.trainStatus = 'loading';
        state.trainingModelId = action.meta.arg;
        state.trainError = null;
        state.trainMessage = null;
        // Optimistically update model status in list
        const idx = state.models.findIndex((m) => m.modelId === action.meta.arg);
        if (idx !== -1) state.models[idx].status = 'training';
      })
      .addCase(trainAiModel.fulfilled, (state, action) => {
        state.trainStatus = 'succeeded';
        state.trainMessage = `Training complete.`;
        // Update the model record in list
        if (action.payload?.model) {
          const idx = state.models.findIndex((m) => m.modelId === action.payload.model.modelId);
          if (idx !== -1) state.models[idx] = action.payload.model;
          else state.models.push(action.payload.model);
        }
      })
      .addCase(trainAiModel.rejected, (state, action) => {
        state.trainStatus = 'failed';
        state.trainError = action.payload;
        // Revert optimistic status
        const idx = state.models.findIndex((m) => m.modelId === state.trainingModelId);
        if (idx !== -1) state.models[idx].status = 'failed';
      });

    // ── fetchHungerPredictions ──────────────────────────────────────────────
    builder
      .addCase(fetchHungerPredictions.pending, (state) => { state.hungerStatus = 'loading'; })
      .addCase(fetchHungerPredictions.fulfilled, (state, action) => {
        state.hungerStatus = 'succeeded';
        state.hungerPredictions = action.payload.items || [];
        state.hungerModel = action.payload.model || null;
      })
      .addCase(fetchHungerPredictions.rejected, (state, action) => {
        state.hungerStatus = 'failed';
        state.hungerError = action.payload;
      });

    // ── fetchDemandForecast ─────────────────────────────────────────────────
    builder
      .addCase(fetchDemandForecast.pending, (state) => { state.demandStatus = 'loading'; })
      .addCase(fetchDemandForecast.fulfilled, (state, action) => {
        state.demandStatus = 'succeeded';
        state.demandForecast = action.payload.forecast || {};
        state.demandOverallDaily = action.payload.overallDaily || [];
        state.demandModel = action.payload.model || null;
      })
      .addCase(fetchDemandForecast.rejected, (state, action) => {
        state.demandStatus = 'failed';
        state.demandError = action.payload;
      });

    // ── fetchWasteRisk ──────────────────────────────────────────────────────
    builder
      .addCase(fetchWasteRisk.pending, (state) => { state.wasteStatus = 'loading'; })
      .addCase(fetchWasteRisk.fulfilled, (state, action) => {
        state.wasteStatus = 'succeeded';
        state.wasteRisk = action.payload.items || [];
        state.wasteRiskSummary = action.payload.summary || null;
        state.wasteModel = action.payload.model || null;
      })
      .addCase(fetchWasteRisk.rejected, (state, action) => {
        state.wasteStatus = 'failed';
        state.wasteError = action.payload;
      });

    // ── fetchDeliveryEta ────────────────────────────────────────────────────
    builder
      .addCase(fetchDeliveryEta.pending, (state) => { state.etaStatus = 'loading'; })
      .addCase(fetchDeliveryEta.fulfilled, (state, action) => {
        state.etaStatus = 'succeeded';
        state.etaModel = action.payload.model || null;
        state.etaActivePredictions = action.payload.activePredictions || [];
      })
      .addCase(fetchDeliveryEta.rejected, (state, action) => {
        state.etaStatus = 'failed';
        state.etaError = action.payload;
      });

    // ── fetchRouteOptimization ──────────────────────────────────────────────
    builder
      .addCase(fetchRouteOptimization.pending, (state) => { state.routeStatus = 'loading'; })
      .addCase(fetchRouteOptimization.fulfilled, (state, action) => {
        state.routeStatus = 'succeeded';
        state.routeModel = action.payload.model || null;
      })
      .addCase(fetchRouteOptimization.rejected, (state, action) => {
        state.routeStatus = 'failed';
        state.routeError = action.payload;
      });

    // ── fetchAiInsights ─────────────────────────────────────────────────────
    builder
      .addCase(fetchAiInsights.pending, (state) => { state.insightsStatus = 'loading'; state.insightsError = null; })
      .addCase(fetchAiInsights.fulfilled, (state, action) => {
        state.insightsStatus = 'succeeded';
        state.insights = action.payload.recommendations || null;
        state.insightsSource = action.payload.source || null;
        state.insightsSummary = action.payload.summary || null;
      })
      .addCase(fetchAiInsights.rejected, (state, action) => {
        state.insightsStatus = 'failed';
        state.insightsError = action.payload;
      });
  },
});

export const { clearTrainFeedback } = aiSlice.actions;
export default aiSlice.reducer;
