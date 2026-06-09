import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '../../services/notificationService';

const extractErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export const fetchNotifications = createAsyncThunk(
  'notifications/fetchAll',
  async (params, { rejectWithValue }) => {
    try {
      return await listNotifications(params);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, 'Could not load notifications'));
    }
  }
);

export const markRead = createAsyncThunk('notifications/markRead', async (id, { rejectWithValue }) => {
  try {
    return await markNotificationRead(id);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not update notification'));
  }
});

export const markAllRead = createAsyncThunk('notifications/markAllRead', async (_, { rejectWithValue }) => {
  try {
    return await markAllNotificationsRead();
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not update notifications'));
  }
});

const initialState = {
  items: [],
  pagination: { page: 1, limit: 15, total: 0, totalPages: 1 },
  unreadCount: 0,
  status: 'idle',
  error: null,
};

const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload?.data?.notifications || [];
        state.pagination = action.payload?.data?.pagination || initialState.pagination;
        state.unreadCount = action.payload?.data?.unreadCount ?? state.unreadCount;
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Could not load notifications';
      })

      .addCase(markRead.fulfilled, (state, action) => {
        const updated = action.payload?.data?.notification;
        if (updated) {
          const wasUnread = state.items.find((n) => n._id === updated._id && !n.isRead);
          state.items = state.items.map((n) => (n._id === updated._id ? updated : n));
          if (wasUnread) state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      })

      .addCase(markAllRead.fulfilled, (state) => {
        state.items = state.items.map((n) => ({ ...n, isRead: true, readAt: n.readAt || new Date().toISOString() }));
        state.unreadCount = 0;
      });
  },
});

export default notificationSlice.reducer;
