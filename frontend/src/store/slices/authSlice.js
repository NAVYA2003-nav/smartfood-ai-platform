import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  registerUser,
  loginUser,
  logoutUser,
  fetchCurrentUser,
  verifyEmail as verifyEmailRequest,
  resendVerification as resendVerificationRequest,
  forgotPassword as forgotPasswordRequest,
  resetPassword as resetPasswordRequest,
  updateProfile as updateProfileRequest,
  changePassword as changePasswordRequest,
} from '../../services/authService';
import { setStoredAccessToken, cancelPendingRequests } from '../../services/api';
import { unsubscribePush } from '../../services/pushNotifications';
import { disconnectActiveSocket } from '../../contexts/socketCtx';

const extractErrorMessage = (error, fallback) => {
  if (error?.code === 'ERR_NETWORK' || error?.message === 'Network Error')
    return 'Cannot reach the server. Check your connection and try again.';
  if (error?.code === 'ECONNABORTED') return 'Request timed out. Please try again.';
  const serverMsg = error?.response?.data?.message;
  if (serverMsg) return serverMsg;
  const fieldErrors = error?.response?.data?.errors;
  if (Array.isArray(fieldErrors) && fieldErrors.length)
    return fieldErrors.map((e) => e.msg || e.message).join(' · ');
  return error?.message || fallback;
};

export const register = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    return await registerUser(payload);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Registration failed'));
  }
});

export const login = createAsyncThunk('auth/login', async (payload, { rejectWithValue }) => {
  try {
    const data = await loginUser(payload);
    setStoredAccessToken(data.accessToken);
    return data;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Login failed'));
  }
});

// Logout must never make the user wait on a network round trip: everything
// that determines "am I logged out" happens synchronously (before the first
// await, i.e. inside this same dispatch() call), so callers can navigate
// away immediately without awaiting the thunk. The server-side session
// revocation and push unsubscribe are best-effort cleanup that continue
// in the background — their outcome no longer matters to the UI, so
// failures are swallowed instead of retried or surfaced.
export const logout = createAsyncThunk('auth/logout', async () => {
  cancelPendingRequests();
  setStoredAccessToken(null);
  disconnectActiveSocket();

  logoutUser().catch(() => {});
  unsubscribePush().catch(() => {});

  return true;
});

export const loadCurrentUser = createAsyncThunk('auth/loadCurrentUser', async (_, { rejectWithValue }) => {
  try {
    const data = await fetchCurrentUser();
    return data.user;
  } catch (err) {
    setStoredAccessToken(null);
    return rejectWithValue(extractErrorMessage(err, 'Session expired'));
  }
});

export const verifyEmail = createAsyncThunk('auth/verifyEmail', async (token, { rejectWithValue }) => {
  try {
    return await verifyEmailRequest(token);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Verification failed'));
  }
});

export const resendVerification = createAsyncThunk('auth/resendVerification', async (email, { rejectWithValue }) => {
  try {
    return await resendVerificationRequest(email);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not resend verification email'));
  }
});

export const forgotPassword = createAsyncThunk('auth/forgotPassword', async (email, { rejectWithValue }) => {
  try {
    return await forgotPasswordRequest(email);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Request failed'));
  }
});

export const resetPassword = createAsyncThunk(
  'auth/resetPassword',
  async ({ token, password }, { rejectWithValue }) => {
    try {
      return await resetPasswordRequest(token, password);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Reset failed'));
    }
  }
);

export const updateProfile = createAsyncThunk('auth/updateProfile', async (payload, { rejectWithValue }) => {
  try {
    return await updateProfileRequest(payload);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not update profile'));
  }
});

export const changePassword = createAsyncThunk(
  'auth/changePassword',
  async ({ currentPassword, newPassword }, { rejectWithValue }) => {
    try {
      return await changePasswordRequest(currentPassword, newPassword);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Could not change password'));
    }
  }
);

const initialState = {
  user: null,
  status: 'idle', // idle | loading | succeeded | failed
  bootstrapped: false, // becomes true once we've checked for an existing session
  error: null,
  actionStatus: {
    register: 'idle',
    login: 'idle',
    verifyEmail: 'idle',
    resendVerification: 'idle',
    forgotPassword: 'idle',
    resetPassword: 'idle',
    updateProfile: 'idle',
    changePassword: 'idle',
  },
  actionMessage: null,
  actionError: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthFeedback: (state) => {
      state.actionMessage = null;
      state.actionError = null;
      state.actionStatus = { ...initialState.actionStatus };
    },
    markBootstrapped: (state) => {
      state.bootstrapped = true;
    },
  },
  extraReducers: (builder) => {
    builder
      // ---- register ----
      .addCase(register.pending, (state) => {
        state.actionStatus.register = 'loading';
        state.actionError = null;
        state.actionMessage = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.actionStatus.register = 'succeeded';
        state.actionMessage = action.payload?.message || 'Registration successful';
      })
      .addCase(register.rejected, (state, action) => {
        state.actionStatus.register = 'failed';
        state.actionError = action.payload || 'Registration failed';
      })

      // ---- login ----
      .addCase(login.pending, (state) => {
        state.actionStatus.login = 'loading';
        state.actionError = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.actionStatus.login = 'succeeded';
        state.user = action.payload.user;
        state.status = 'succeeded';
        state.bootstrapped = true;
      })
      .addCase(login.rejected, (state, action) => {
        state.actionStatus.login = 'failed';
        state.actionError = action.payload || 'Login failed';
      })

      // ---- logout ----
      // Cleared on `pending` (dispatched synchronously by redux-toolkit the
      // instant `dispatch(logout())` runs) rather than `fulfilled`, so
      // `state.auth.user` is already null — and ProtectedRoute/route guards
      // already reflect the logged-out state — before the calling component's
      // next line of code (its `navigate()` call) executes.
      .addCase(logout.pending, (state) => {
        state.user = null;
        state.status = 'idle';
        state.actionStatus = { ...initialState.actionStatus };
        state.error = null;
        state.actionMessage = null;
        state.actionError = null;
      })

      // ---- loadCurrentUser (session bootstrap) ----
      .addCase(loadCurrentUser.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(loadCurrentUser.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.user = action.payload;
        state.bootstrapped = true;
      })
      .addCase(loadCurrentUser.rejected, (state) => {
        state.status = 'idle';
        state.user = null;
        state.bootstrapped = true;
      })

      // ---- verifyEmail ----
      .addCase(verifyEmail.pending, (state) => {
        state.actionStatus.verifyEmail = 'loading';
        state.actionError = null;
        state.actionMessage = null;
      })
      .addCase(verifyEmail.fulfilled, (state, action) => {
        state.actionStatus.verifyEmail = 'succeeded';
        state.actionMessage = action.payload?.message || 'Email verified successfully';
      })
      .addCase(verifyEmail.rejected, (state, action) => {
        state.actionStatus.verifyEmail = 'failed';
        state.actionError = action.payload || 'Verification failed';
      })

      // ---- resendVerification ----
      .addCase(resendVerification.pending, (state) => {
        state.actionStatus.resendVerification = 'loading';
        state.actionError = null;
        state.actionMessage = null;
      })
      .addCase(resendVerification.fulfilled, (state, action) => {
        state.actionStatus.resendVerification = 'succeeded';
        state.actionMessage = action.payload?.message || 'If the email exists, a verification link has been sent.';
      })
      .addCase(resendVerification.rejected, (state, action) => {
        state.actionStatus.resendVerification = 'failed';
        state.actionError = action.payload || 'Could not resend verification email';
      })

      // ---- forgotPassword ----
      .addCase(forgotPassword.pending, (state) => {
        state.actionStatus.forgotPassword = 'loading';
        state.actionError = null;
        state.actionMessage = null;
      })
      .addCase(forgotPassword.fulfilled, (state, action) => {
        state.actionStatus.forgotPassword = 'succeeded';
        state.actionMessage = action.payload?.message || 'If the email exists, a reset link has been sent.';
      })
      .addCase(forgotPassword.rejected, (state, action) => {
        state.actionStatus.forgotPassword = 'failed';
        state.actionError = action.payload || 'Request failed';
      })

      // ---- resetPassword ----
      .addCase(resetPassword.pending, (state) => {
        state.actionStatus.resetPassword = 'loading';
        state.actionError = null;
        state.actionMessage = null;
      })
      .addCase(resetPassword.fulfilled, (state, action) => {
        state.actionStatus.resetPassword = 'succeeded';
        state.actionMessage = action.payload?.message || 'Password reset successful';
      })
      .addCase(resetPassword.rejected, (state, action) => {
        state.actionStatus.resetPassword = 'failed';
        state.actionError = action.payload || 'Reset failed';
      })

      // ---- updateProfile ----
      .addCase(updateProfile.pending, (state) => {
        state.actionStatus.updateProfile = 'loading';
        state.actionError = null;
        state.actionMessage = null;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.actionStatus.updateProfile = 'succeeded';
        state.actionMessage = action.payload?.message || 'Profile updated successfully';
        if (action.payload?.user) state.user = action.payload.user;
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.actionStatus.updateProfile = 'failed';
        state.actionError = action.payload || 'Could not update profile';
      })

      // ---- changePassword ----
      .addCase(changePassword.pending, (state) => {
        state.actionStatus.changePassword = 'loading';
        state.actionError = null;
        state.actionMessage = null;
      })
      .addCase(changePassword.fulfilled, (state, action) => {
        state.actionStatus.changePassword = 'succeeded';
        state.actionMessage = action.payload?.message || 'Password changed successfully';
      })
      .addCase(changePassword.rejected, (state, action) => {
        state.actionStatus.changePassword = 'failed';
        state.actionError = action.payload || 'Could not change password';
      });
  },
});

export const { clearAuthFeedback, markBootstrapped } = authSlice.actions;
export default authSlice.reducer;
