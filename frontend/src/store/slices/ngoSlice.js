import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  getDashboard,
  listAvailableFood,
  listRecommendations,
  acceptDonation as acceptDonationRequest,
  listRequests,
  getRequest,
  listNearbyVolunteers,
  assignVolunteer as assignVolunteerRequest,
  getAnalytics,
  getHeatmap,
  rateDeliveryVolunteer,
} from '../../services/ngoService';

const extractErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export const fetchNgoDashboard = createAsyncThunk('ngo/fetchDashboard', async (_, { rejectWithValue }) => {
  try {
    return await getDashboard();
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load dashboard'));
  }
});

export const fetchAvailableFood = createAsyncThunk('ngo/fetchAvailableFood', async (params, { rejectWithValue }) => {
  try {
    return await listAvailableFood(params);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load available food'));
  }
});

export const fetchRecommendations = createAsyncThunk('ngo/fetchRecommendations', async (params, { rejectWithValue }) => {
  try {
    return await listRecommendations(params);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load recommendations'));
  }
});

export const acceptDonation = createAsyncThunk('ngo/acceptDonation', async (id, { rejectWithValue }) => {
  try {
    const data = await acceptDonationRequest(id);
    return { id, ...data };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not accept donation'));
  }
});

export const fetchRequests = createAsyncThunk('ngo/fetchRequests', async (params, { rejectWithValue }) => {
  try {
    return await listRequests(params);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load requests'));
  }
});

export const fetchRequestById = createAsyncThunk('ngo/fetchRequestById', async (id, { rejectWithValue }) => {
  try {
    return await getRequest(id);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load request'));
  }
});

export const fetchNearbyVolunteers = createAsyncThunk('ngo/fetchNearbyVolunteers', async (params, { rejectWithValue }) => {
  try {
    return await listNearbyVolunteers(params);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load nearby volunteers'));
  }
});

export const assignVolunteer = createAsyncThunk(
  'ngo/assignVolunteer',
  async ({ id, volunteerId }, { rejectWithValue }) => {
    try {
      return await assignVolunteerRequest(id, volunteerId);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Could not assign volunteer'));
    }
  }
);

export const fetchNgoAnalytics = createAsyncThunk('ngo/fetchAnalytics', async (_, { rejectWithValue }) => {
  try {
    return await getAnalytics();
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load analytics'));
  }
});

export const fetchNgoHeatmap = createAsyncThunk('ngo/fetchHeatmap', async (_, { rejectWithValue }) => {
  try {
    return await getHeatmap();
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load heatmap'));
  }
});

export const submitVolunteerRating = createAsyncThunk(
  'ngo/submitVolunteerRating',
  async ({ deliveryId, score, feedback }, { rejectWithValue }) => {
    try {
      return await rateDeliveryVolunteer(deliveryId, score, feedback);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Could not submit rating'));
    }
  }
);

const initialState = {
  dashboard: null,
  dashboardStatus: 'idle',

  availableFood: { items: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } },
  availableFoodStatus: 'idle',

  recommendations: [],
  recommendationsStatus: 'idle',

  requests: { items: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } },
  requestsStatus: 'idle',

  currentRequest: null,
  currentRequestStatus: 'idle',

  volunteers: [],
  volunteersStatus: 'idle',

  analytics: null,
  analyticsStatus: 'idle',

  heatmap: null,
  heatmapStatus: 'idle',

  actionStatus: {
    accept: 'idle',
    assignVolunteer: 'idle',
    rateVolunteer: 'idle',
  },
  actionMessage: null,
  actionError: null,
  error: null,
};

const removeFromAvailableFood = (state, donationId) => {
  state.availableFood.items = state.availableFood.items.filter((item) => item._id !== donationId);
};

const ngoSlice = createSlice({
  name: 'ngo',
  initialState,
  reducers: {
    clearNgoFeedback: (state) => {
      state.actionMessage = null;
      state.actionError = null;
      state.actionStatus = { ...initialState.actionStatus };
    },
    clearCurrentRequest: (state) => {
      state.currentRequest = null;
      state.currentRequestStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      // ---- dashboard ----
      .addCase(fetchNgoDashboard.pending, (state) => {
        state.dashboardStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchNgoDashboard.fulfilled, (state, action) => {
        state.dashboardStatus = 'succeeded';
        state.dashboard = action.payload?.data || null;
      })
      .addCase(fetchNgoDashboard.rejected, (state, action) => {
        state.dashboardStatus = 'failed';
        state.error = action.payload || 'Could not load dashboard';
      })

      // ---- available food ----
      .addCase(fetchAvailableFood.pending, (state) => {
        state.availableFoodStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchAvailableFood.fulfilled, (state, action) => {
        state.availableFoodStatus = 'succeeded';
        state.availableFood = {
          items: action.payload?.data?.donations || [],
          pagination: action.payload?.data?.pagination || initialState.availableFood.pagination,
        };
      })
      .addCase(fetchAvailableFood.rejected, (state, action) => {
        state.availableFoodStatus = 'failed';
        state.error = action.payload || 'Could not load available food';
      })

      // ---- recommendations ----
      .addCase(fetchRecommendations.pending, (state) => {
        state.recommendationsStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchRecommendations.fulfilled, (state, action) => {
        state.recommendationsStatus = 'succeeded';
        state.recommendations = action.payload?.data?.recommendations || [];
      })
      .addCase(fetchRecommendations.rejected, (state, action) => {
        state.recommendationsStatus = 'failed';
        state.error = action.payload || 'Could not load recommendations';
      })

      // ---- accept donation ----
      .addCase(acceptDonation.pending, (state) => {
        state.actionStatus.accept = 'loading';
        state.actionError = null;
        state.actionMessage = null;
      })
      .addCase(acceptDonation.fulfilled, (state, action) => {
        state.actionStatus.accept = 'succeeded';
        state.actionMessage = action.payload?.message || 'Donation accepted';
        removeFromAvailableFood(state, action.payload.id);
        state.recommendations = state.recommendations.filter((r) => r.donation?._id !== action.payload.id);
      })
      .addCase(acceptDonation.rejected, (state, action) => {
        state.actionStatus.accept = 'failed';
        state.actionError = action.payload || 'Could not accept donation';
      })

      // ---- requests list ----
      .addCase(fetchRequests.pending, (state) => {
        state.requestsStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchRequests.fulfilled, (state, action) => {
        state.requestsStatus = 'succeeded';
        state.requests = {
          items: action.payload?.data?.requests || [],
          pagination: action.payload?.data?.pagination || initialState.requests.pagination,
        };
      })
      .addCase(fetchRequests.rejected, (state, action) => {
        state.requestsStatus = 'failed';
        state.error = action.payload || 'Could not load requests';
      })

      // ---- single request ----
      .addCase(fetchRequestById.pending, (state) => {
        state.currentRequestStatus = 'loading';
      })
      .addCase(fetchRequestById.fulfilled, (state, action) => {
        state.currentRequestStatus = 'succeeded';
        state.currentRequest = action.payload?.data || null;
      })
      .addCase(fetchRequestById.rejected, (state, action) => {
        state.currentRequestStatus = 'failed';
        state.currentRequest = null;
        state.error = action.payload || 'Could not load request';
      })

      // ---- nearby volunteers ----
      .addCase(fetchNearbyVolunteers.pending, (state) => {
        state.volunteersStatus = 'loading';
        state.error = null;
      })
      .addCase(fetchNearbyVolunteers.fulfilled, (state, action) => {
        state.volunteersStatus = 'succeeded';
        state.volunteers = action.payload?.data?.volunteers || [];
      })
      .addCase(fetchNearbyVolunteers.rejected, (state, action) => {
        state.volunteersStatus = 'failed';
        state.error = action.payload || 'Could not load nearby volunteers';
      })

      // ---- assign volunteer ----
      .addCase(assignVolunteer.pending, (state) => {
        state.actionStatus.assignVolunteer = 'loading';
        state.actionError = null;
        state.actionMessage = null;
      })
      .addCase(assignVolunteer.fulfilled, (state, action) => {
        state.actionStatus.assignVolunteer = 'succeeded';
        state.actionMessage = action.payload?.message || 'Volunteer assigned';
        const updated = action.payload?.data?.donation;
        if (updated) {
          state.requests.items = state.requests.items.map((item) => (item._id === updated._id ? updated : item));
          if (state.currentRequest?.donation?._id === updated._id) {
            state.currentRequest = {
              ...state.currentRequest,
              donation: updated,
              delivery: action.payload?.data?.delivery || state.currentRequest.delivery,
            };
          }
        }
      })
      .addCase(assignVolunteer.rejected, (state, action) => {
        state.actionStatus.assignVolunteer = 'failed';
        state.actionError = action.payload || 'Could not assign volunteer';
      })

      // ---- analytics ----
      .addCase(fetchNgoAnalytics.pending, (state) => {
        state.analyticsStatus = 'loading';
      })
      .addCase(fetchNgoAnalytics.fulfilled, (state, action) => {
        state.analyticsStatus = 'succeeded';
        state.analytics = action.payload?.data || null;
      })
      .addCase(fetchNgoAnalytics.rejected, (state, action) => {
        state.analyticsStatus = 'failed';
        state.error = action.payload || 'Could not load analytics';
      })

      // ---- heatmap ----
      .addCase(fetchNgoHeatmap.pending, (state) => {
        state.heatmapStatus = 'loading';
      })
      .addCase(fetchNgoHeatmap.fulfilled, (state, action) => {
        state.heatmapStatus = 'succeeded';
        state.heatmap = action.payload?.data || null;
      })
      .addCase(fetchNgoHeatmap.rejected, (state, action) => {
        state.heatmapStatus = 'failed';
        state.error = action.payload || 'Could not load heatmap';
      })

      // ---- rate volunteer ----
      .addCase(submitVolunteerRating.pending, (state) => {
        state.actionStatus.rateVolunteer = 'loading';
        state.actionError = null;
        state.actionMessage = null;
      })
      .addCase(submitVolunteerRating.fulfilled, (state, action) => {
        state.actionStatus.rateVolunteer = 'succeeded';
        state.actionMessage = action.payload?.message || 'Rating submitted';
        if (state.currentRequest?.delivery) {
          state.currentRequest.delivery.ngoRatingOfVolunteer = action.payload?.data?.rating || null;
        }
      })
      .addCase(submitVolunteerRating.rejected, (state, action) => {
        state.actionStatus.rateVolunteer = 'failed';
        state.actionError = action.payload || 'Could not submit rating';
      });
  },
});

export const { clearNgoFeedback, clearCurrentRequest } = ngoSlice.actions;
export default ngoSlice.reducer;
