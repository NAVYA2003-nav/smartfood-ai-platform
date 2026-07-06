import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  createDonation as createDonationRequest,
  listMyDonations,
  getDonation,
  cancelDonation as cancelDonationRequest,
  getDonationStats,
} from '../../services/donationService';

const extractErrorMessage = (error, fallback) => {
  if (error?.code === 'ERR_NETWORK' || error?.message === 'Network Error')
    return 'Cannot reach the server. Check your connection and try again.';
  if (error?.code === 'ECONNABORTED' || error?.message?.includes('timeout'))
    return 'Request timed out. The server is taking too long — please try again.';
  return error?.response?.data?.message || error?.message || fallback;
};

export const createDonation = createAsyncThunk('donations/create', async (formData, { rejectWithValue }) => {
  try {
    return await createDonationRequest(formData);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not create donation'));
  }
});

export const fetchMyDonations = createAsyncThunk('donations/fetchMine', async (params, { rejectWithValue }) => {
  try {
    return await listMyDonations(params);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load donations'));
  }
});

export const fetchDonation = createAsyncThunk('donations/fetchOne', async (id, { rejectWithValue }) => {
  try {
    return await getDonation(id);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load donation'));
  }
});

export const cancelDonation = createAsyncThunk(
  'donations/cancel',
  async ({ id, reason }, { rejectWithValue }) => {
    try {
      return await cancelDonationRequest(id, reason);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Could not cancel donation'));
    }
  }
);

export const fetchDonationStats = createAsyncThunk('donations/fetchStats', async (_, { rejectWithValue }) => {
  try {
    return await getDonationStats();
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load donation stats'));
  }
});

const initialState = {
  items: [],
  pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
  current: null,
  stats: null,

  status: 'idle', // list-loading status
  currentStatus: 'idle',
  statsStatus: 'idle',

  actionStatus: {
    create: 'idle',
    cancel: 'idle',
  },
  actionMessage: null,
  actionError: null,
  error: null,
};

const donationSlice = createSlice({
  name: 'donations',
  initialState,
  reducers: {
    clearDonationFeedback: (state) => {
      state.actionMessage = null;
      state.actionError = null;
      state.actionStatus = { ...initialState.actionStatus };
    },
    clearCurrentDonation: (state) => {
      state.current = null;
      state.currentStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      // ---- create ----
      .addCase(createDonation.pending, (state) => {
        state.actionStatus.create = 'loading';
        state.actionError = null;
        state.actionMessage = null;
      })
      .addCase(createDonation.fulfilled, (state, action) => {
        state.actionStatus.create = 'succeeded';
        state.actionMessage = action.payload?.message || 'Donation created successfully';
        if (action.payload?.data?.donation) {
          state.items = [action.payload.data.donation, ...state.items];
        }
      })
      .addCase(createDonation.rejected, (state, action) => {
        state.actionStatus.create = 'failed';
        state.actionError = action.payload || 'Could not create donation';
      })

      // ---- list ----
      .addCase(fetchMyDonations.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchMyDonations.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload?.data?.donations || [];
        state.pagination = action.payload?.data?.pagination || initialState.pagination;
      })
      .addCase(fetchMyDonations.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Could not load donations';
      })

      // ---- single donation ----
      .addCase(fetchDonation.pending, (state) => {
        state.currentStatus = 'loading';
      })
      .addCase(fetchDonation.fulfilled, (state, action) => {
        state.currentStatus = 'succeeded';
        state.current = action.payload?.data?.donation || null;
      })
      .addCase(fetchDonation.rejected, (state, action) => {
        state.currentStatus = 'failed';
        state.current = null;
        state.error = action.payload || 'Could not load donation';
      })

      // ---- cancel ----
      .addCase(cancelDonation.pending, (state) => {
        state.actionStatus.cancel = 'loading';
        state.actionError = null;
        state.actionMessage = null;
      })
      .addCase(cancelDonation.fulfilled, (state, action) => {
        state.actionStatus.cancel = 'succeeded';
        state.actionMessage = action.payload?.message || 'Donation cancelled';
        const updated = action.payload?.data?.donation;
        if (updated) {
          state.items = state.items.map((item) => (item._id === updated._id ? updated : item));
          if (state.current?._id === updated._id) state.current = updated;
        }
      })
      .addCase(cancelDonation.rejected, (state, action) => {
        state.actionStatus.cancel = 'failed';
        state.actionError = action.payload || 'Could not cancel donation';
      })

      // ---- stats ----
      .addCase(fetchDonationStats.pending, (state) => {
        state.statsStatus = 'loading';
      })
      .addCase(fetchDonationStats.fulfilled, (state, action) => {
        state.statsStatus = 'succeeded';
        state.stats = action.payload?.data || null;
      })
      .addCase(fetchDonationStats.rejected, (state, action) => {
        state.statsStatus = 'failed';
        state.error = action.payload || 'Could not load donation stats';
      });
  },
});

export const { clearDonationFeedback, clearCurrentDonation } = donationSlice.actions;
export default donationSlice.reducer;
