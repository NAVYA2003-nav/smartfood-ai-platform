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

export const register = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await client.post('/auth/register', payload);
    return data;
  } catch (err) {
    return rejectWithValue(extractMsg(err));
  }
});

export const forgotPassword = createAsyncThunk('auth/forgotPassword', async (email, { rejectWithValue }) => {
  try {
    const { data } = await client.post('/auth/forgot-password', { email });
    return data;
  } catch (err) {
    return rejectWithValue(extractMsg(err));
  }
});

export const logout = createAsyncThunk('auth/logout', async (_, { getState }) => {
  const pushToken = getState().auth.pushToken;
  if (pushToken) {
    await client.delete('/push/unregister', { data: { token: pushToken } }).catch(() => {});
  }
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
  initialState: {
    user: null,
    bootstrapped: false,
    status: 'idle',
    error: null,
    pushToken: null,
    registerStatus: 'idle',
    registerError: null,
    registerMessage: null,
    forgotStatus: 'idle',
    forgotError: null,
    forgotMessage: null,
  },
  reducers: {
    clearError: (state) => { state.error = null; },
    setPushToken: (state, { payload }) => { state.pushToken = payload; },
    clearRegister: (state) => { state.registerStatus = 'idle'; state.registerError = null; state.registerMessage = null; },
    clearForgot: (state) => { state.forgotStatus = 'idle'; state.forgotError = null; state.forgotMessage = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending,    (state) => { state.status = 'loading'; state.error = null; })
      .addCase(login.fulfilled,  (state, { payload }) => { state.status = 'succeeded'; state.user = payload.user; state.bootstrapped = true; })
      .addCase(login.rejected,   (state, { payload }) => { state.status = 'failed'; state.error = payload; })

      .addCase(register.pending,   (state) => { state.registerStatus = 'loading'; state.registerError = null; })
      .addCase(register.fulfilled, (state, { payload }) => { state.registerStatus = 'succeeded'; state.registerMessage = payload.message; })
      .addCase(register.rejected,  (state, { payload }) => { state.registerStatus = 'failed'; state.registerError = payload; })

      .addCase(forgotPassword.pending,   (state) => { state.forgotStatus = 'loading'; state.forgotError = null; })
      .addCase(forgotPassword.fulfilled, (state, { payload }) => { state.forgotStatus = 'succeeded'; state.forgotMessage = payload.message; })
      .addCase(forgotPassword.rejected,  (state, { payload }) => { state.forgotStatus = 'failed'; state.forgotError = payload; })

      .addCase(logout.fulfilled, (state) => { state.user = null; state.status = 'idle'; state.bootstrapped = true; state.pushToken = null; })

      .addCase(loadMe.pending,   (state) => { state.status = 'loading'; })
      .addCase(loadMe.fulfilled, (state, { payload }) => { state.user = payload; state.status = 'succeeded'; state.bootstrapped = true; })
      .addCase(loadMe.rejected,  (state) => { state.user = null; state.status = 'idle'; state.bootstrapped = true; });
  },
});

export const { clearError, setPushToken, clearRegister, clearForgot } = authSlice.actions;
export default authSlice.reducer;
