import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { listFavoriteNgos, addFavoriteNgo, removeFavoriteNgo } from '../../services/favoriteService';

const extractErrorMessage = (error, fallback) => {
  if (error?.code === 'ERR_NETWORK' || error?.message === 'Network Error')
    return 'Cannot reach the server. Check your connection and try again.';
  if (error?.code === 'ECONNABORTED' || error?.message?.includes('timeout'))
    return 'Request timed out. The server is taking too long — please try again.';
  return error?.response?.data?.message || error?.message || fallback;
};

export const fetchFavoriteNgos = createAsyncThunk('favorites/fetch', async (_, { rejectWithValue }) => {
  try {
    return await listFavoriteNgos();
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load favorite NGOs'));
  }
});

export const addFavorite = createAsyncThunk('favorites/add', async (ngoId, { rejectWithValue }) => {
  try {
    await addFavoriteNgo(ngoId);
    return ngoId;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not add favorite'));
  }
});

export const removeFavorite = createAsyncThunk('favorites/remove', async (ngoId, { rejectWithValue }) => {
  try {
    await removeFavoriteNgo(ngoId);
    return ngoId;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not remove favorite'));
  }
});

const initialState = {
  items: [],
  status: 'idle',
  error: null,
};

const favoriteSlice = createSlice({
  name: 'favorites',
  initialState,
  reducers: {
    clearFavoriteError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFavoriteNgos.pending, (state) => { state.status = 'loading'; state.error = null; })
      .addCase(fetchFavoriteNgos.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload?.data?.ngos || [];
      })
      .addCase(fetchFavoriteNgos.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Could not load favorite NGOs';
      })
      .addCase(addFavorite.rejected, (state, action) => { state.error = action.payload || 'Could not add favorite'; })
      .addCase(removeFavorite.fulfilled, (state, action) => {
        state.items = state.items.filter((ngo) => ngo._id !== action.payload);
      })
      .addCase(removeFavorite.rejected, (state, action) => { state.error = action.payload || 'Could not remove favorite'; });
  },
});

export const { clearFavoriteError } = favoriteSlice.actions;
export default favoriteSlice.reducer;
