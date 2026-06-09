import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import client, { setToken, clearToken } from '../api/client';

const extractMsg = (err) =>
  err?.response?.data?.message || err?.message || 'Something went wrong';

export const login = createAsyncThunk('auth/login', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await client.post('/auth/login', payload);
    if (data.accessToken) await setToken(data.accessToken);
    return data;
  } catch (err) {
    return rejectWithValue(extractMsg(err));
  }
});

export const logout = createAsyncThunk('auth/logout', async () => {
  try { await client.post('/auth/logout'); } catch {}
  await clearToken();
  return true;
});

export const loadMe = createAsyncThunk('auth/loadMe', async (_, { rejectWithValue }) => {
  try {
    const { data } = await client.get('/auth/me');
    return data.user;
  } catch (err) {
    await clearToken();
    return rejectWithValue(extractMsg(err));
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: { user: null, bootstrapped: false, status: 'idle', error: null },
  reducers: {
    clearError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending,  (state) => { state.status = 'loading'; state.error = null; })
      .addCase(login.fulfilled, (state, { payload }) => {
        state.status = 'succeeded';
        state.user = payload.user;
        state.bootstrapped = true;
      })
      .addCase(login.rejected, (state, { payload }) => {
        state.status = 'failed';
        state.error = payload;
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.status = 'idle';
        state.bootstrapped = true;
      })
      .addCase(loadMe.pending,  (state) => { state.status = 'loading'; })
      .addCase(loadMe.fulfilled, (state, { payload }) => {
        state.user = payload;
        state.status = 'succeeded';
        state.bootstrapped = true;
      })
      .addCase(loadMe.rejected, (state) => {
        state.user = null;
        state.status = 'idle';
        state.bootstrapped = true;
      });
  },
});

export const { clearError } = authSlice.actions;
export default authSlice.reducer;
