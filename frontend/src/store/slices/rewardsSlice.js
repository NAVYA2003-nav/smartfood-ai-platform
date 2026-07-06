import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as rewardsService from '../../services/rewardsService';

export const fetchMyRewards = createAsyncThunk(
  'rewards/fetchMyRewards',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await rewardsService.getMyRewards();
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load rewards');
    }
  }
);

export const fetchBadges = createAsyncThunk(
  'rewards/fetchBadges',
  async (category, { rejectWithValue }) => {
    try {
      const { data } = await rewardsService.getBadges(category);
      // Backend responds { data: { badges: [...] } } — unwrap to the array
      // the DonorRewards/VolunteerRewards pages actually call .find/.filter on.
      return data.data.badges;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load badges');
    }
  }
);

export const fetchLeaderboard = createAsyncThunk(
  'rewards/fetchLeaderboard',
  async ({ role = 'donor', period = 'all-time', page = 1 } = {}, { rejectWithValue }) => {
    try {
      const { data } = await rewardsService.getLeaderboard(role, period, page);
      return { role, data: data.data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load leaderboard');
    }
  }
);

const rewardsSlice = createSlice({
  name: 'rewards',
  initialState: {
    myRewards: null,
    badges: [],
    leaderboard: { donors: [], volunteers: [], ngos: [] },
    leaderboardPagination: { donors: null, volunteers: null, ngos: null },
    status: 'idle',
    badgesStatus: 'idle',
    leaderboardStatus: 'idle',
    error: null,
  },
  reducers: {
    clearRewards(state) {
      state.myRewards = null;
      state.status = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyRewards.pending, (state) => { state.status = 'loading'; state.error = null; })
      .addCase(fetchMyRewards.fulfilled, (state, action) => { state.status = 'succeeded'; state.myRewards = action.payload; })
      .addCase(fetchMyRewards.rejected, (state, action) => { state.status = 'failed'; state.error = action.payload; })

      .addCase(fetchBadges.pending, (state) => { state.badgesStatus = 'loading'; })
      .addCase(fetchBadges.fulfilled, (state, action) => { state.badgesStatus = 'succeeded'; state.badges = action.payload; })
      .addCase(fetchBadges.rejected, (state) => { state.badgesStatus = 'failed'; })

      .addCase(fetchLeaderboard.pending, (state) => { state.leaderboardStatus = 'loading'; })
      .addCase(fetchLeaderboard.fulfilled, (state, action) => {
        state.leaderboardStatus = 'succeeded';
        const { role, data } = action.payload;
        // backend returns { leaderboard: [...], pagination, role, period }
        state.leaderboard[role + 's'] = data.leaderboard || [];
        state.leaderboardPagination[role + 's'] = data.pagination || null;
      })
      .addCase(fetchLeaderboard.rejected, (state) => { state.leaderboardStatus = 'failed'; });
  },
});

export const { clearRewards } = rewardsSlice.actions;
export default rewardsSlice.reducer;
