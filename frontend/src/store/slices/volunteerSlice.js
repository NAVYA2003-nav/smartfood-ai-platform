import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  getDashboard,
  listDeliveries,
  getDelivery,
  acceptDelivery as acceptDeliveryRequest,
  updateDeliveryStatus as updateDeliveryStatusRequest,
  listHistory,
  getAnalytics,
} from '../../services/volunteerService';

const extractErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export const fetchVolunteerDashboard = createAsyncThunk('volunteer/fetchDashboard', async (_, { rejectWithValue }) => {
  try {
    return await getDashboard();
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load dashboard'));
  }
});

export const fetchDeliveries = createAsyncThunk('volunteer/fetchDeliveries', async (params, { rejectWithValue }) => {
  try {
    return await listDeliveries(params);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load deliveries'));
  }
});

export const fetchDeliveryById = createAsyncThunk('volunteer/fetchDeliveryById', async (id, { rejectWithValue }) => {
  try {
    return await getDelivery(id);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load delivery'));
  }
});

export const acceptDelivery = createAsyncThunk('volunteer/acceptDelivery', async (id, { rejectWithValue }) => {
  try {
    const data = await acceptDeliveryRequest(id);
    return { id, ...data };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not accept delivery'));
  }
});

export const updateDeliveryStatus = createAsyncThunk(
  'volunteer/updateDeliveryStatus',
  async ({ id, status }, { rejectWithValue }) => {
    try {
      return await updateDeliveryStatusRequest(id, status);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Could not update delivery status'));
    }
  }
);

export const fetchHistory = createAsyncThunk('volunteer/fetchHistory', async (params, { rejectWithValue }) => {
  try {
    return await listHistory(params);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load delivery history'));
  }
});

export const fetchVolunteerAnalytics = createAsyncThunk('volunteer/fetchAnalytics', async (_, { rejectWithValue }) => {
  try {
    return await getAnalytics();
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load analytics'));
  }
});

const initialState = {
  dashboard: null,
  dashboardStatus: 'idle',

  deliveries: { items: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } },
  deliveriesStatus: 'idle',

  currentDelivery: null,
  currentDeliveryStatus: 'idle',

  history: { items: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } },
  historyStatus: 'idle',

  analytics: null,
  analyticsStatus: 'idle',

  actionStatus: {
    accept: 'idle',
    updateStatus: 'idle',
  },
  actionMessage: null,
  actionError: null,
  error: null,
};

const replaceDelivery = (state, updated) => {
  if (!updated?._id) return;
  state.deliveries.items = state.deliveries.items.map((item) => (item._id === updated._id ? { ...item, ...updated } : item));
  if (state.currentDelivery?._id === updated._id) {
    state.currentDelivery = { ...state.currentDelivery, ...updated };
  }
};

const volunteerSlice = createSlice({
  name: 'volunteer',
  initialState,
  reducers: {
    clearVolunteerFeedback: (state) => {
      state.actionMessage = null;
      state.actionError = null;
      state.actionStatus = { ...initialState.actionStatus };
    },
    clearCurrentDelivery: (state) => {
      state.currentDelivery = null;
      state.currentDeliveryStatus = 'idle';
    },
    setLiveDeliveryLocation: (state, action) => {
      const { deliveryId, latitude, longitude, timestamp } = action.payload || {};
      const liveLocation = { type: 'Point', coordinates: [longitude, latitude] };
      if (state.currentDelivery?._id === deliveryId) {
        state.currentDelivery = { ...state.currentDelivery, liveLocation, lastLocationUpdate: timestamp };
      }
      state.deliveries.items = state.deliveries.items.map((item) =>
        item._id === deliveryId ? { ...item, liveLocation, lastLocationUpdate: timestamp } : item
      );
    },
  },
  extraReducers: (builder) => {
    builder
      // ---- dashboard ----
      .addCase(fetchVolunteerDashboard.pending, (state) => {
        state.dashboardStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchVolunteerDashboard.fulfilled, (state, action) => {
        state.dashboardStatus = 'succeeded';
        state.dashboard = action.payload?.data || null;
      })
      .addCase(fetchVolunteerDashboard.rejected, (state, action) => {
        state.dashboardStatus = 'failed';
        state.error = action.payload || 'Could not load dashboard';
      })

      // ---- deliveries list ----
      .addCase(fetchDeliveries.pending, (state) => {
        state.deliveriesStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchDeliveries.fulfilled, (state, action) => {
        state.deliveriesStatus = 'succeeded';
        state.deliveries = {
          items: action.payload?.data?.deliveries || [],
          pagination: action.payload?.data?.pagination || initialState.deliveries.pagination,
        };
      })
      .addCase(fetchDeliveries.rejected, (state, action) => {
        state.deliveriesStatus = 'failed';
        state.error = action.payload || 'Could not load deliveries';
      })

      // ---- single delivery (navigation / detail) ----
      .addCase(fetchDeliveryById.pending, (state) => {
        state.currentDeliveryStatus = 'loading';
      })
      .addCase(fetchDeliveryById.fulfilled, (state, action) => {
        state.currentDeliveryStatus = 'succeeded';
        const data = action.payload?.data;
        state.currentDelivery = data ? { ...data.delivery, navigation: data.navigation, auditTrail: data.auditTrail } : null;
      })
      .addCase(fetchDeliveryById.rejected, (state, action) => {
        state.currentDeliveryStatus = 'failed';
        state.currentDelivery = null;
        state.error = action.payload || 'Could not load delivery';
      })

      // ---- accept delivery ----
      .addCase(acceptDelivery.pending, (state) => {
        state.actionStatus.accept = 'loading';
        state.actionError = null;
        state.actionMessage = null;
      })
      .addCase(acceptDelivery.fulfilled, (state, action) => {
        state.actionStatus.accept = 'succeeded';
        state.actionMessage = action.payload?.message || 'Delivery accepted';
        state.deliveries.items = state.deliveries.items.map((item) =>
          item._id === action.payload.id ? { ...item, stage: 'accepted', stageLabel: 'Accepted' } : item
        );
        if (state.currentDelivery?._id === action.payload.id) {
          state.currentDelivery = { ...state.currentDelivery, stage: 'accepted', stageLabel: 'Accepted' };
        }
      })
      .addCase(acceptDelivery.rejected, (state, action) => {
        state.actionStatus.accept = 'failed';
        state.actionError = action.payload || 'Could not accept delivery';
      })

      // ---- update delivery status ----
      .addCase(updateDeliveryStatus.pending, (state) => {
        state.actionStatus.updateStatus = 'loading';
        state.actionError = null;
        state.actionMessage = null;
      })
      .addCase(updateDeliveryStatus.fulfilled, (state, action) => {
        state.actionStatus.updateStatus = 'succeeded';
        state.actionMessage = action.payload?.message || 'Delivery status updated';
        const updated = action.payload?.data?.delivery;
        if (updated) replaceDelivery(state, updated);
      })
      .addCase(updateDeliveryStatus.rejected, (state, action) => {
        state.actionStatus.updateStatus = 'failed';
        state.actionError = action.payload || 'Could not update delivery status';
      })

      // ---- history ----
      .addCase(fetchHistory.pending, (state) => {
        state.historyStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchHistory.fulfilled, (state, action) => {
        state.historyStatus = 'succeeded';
        state.history = {
          items: action.payload?.data?.deliveries || [],
          pagination: action.payload?.data?.pagination || initialState.history.pagination,
        };
      })
      .addCase(fetchHistory.rejected, (state, action) => {
        state.historyStatus = 'failed';
        state.error = action.payload || 'Could not load delivery history';
      })

      // ---- analytics ----
      .addCase(fetchVolunteerAnalytics.pending, (state) => {
        state.analyticsStatus = 'loading';
      })
      .addCase(fetchVolunteerAnalytics.fulfilled, (state, action) => {
        state.analyticsStatus = 'succeeded';
        state.analytics = action.payload?.data || null;
      })
      .addCase(fetchVolunteerAnalytics.rejected, (state, action) => {
        state.analyticsStatus = 'failed';
        state.error = action.payload || 'Could not load analytics';
      });
  },
});

export const { clearVolunteerFeedback, clearCurrentDelivery, setLiveDeliveryLocation } = volunteerSlice.actions;
export default volunteerSlice.reducer;
