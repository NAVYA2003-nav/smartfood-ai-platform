import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  listSchedules,
  createSchedule as createScheduleRequest,
  updateSchedule as updateScheduleRequest,
  pauseSchedule as pauseScheduleRequest,
  resumeSchedule as resumeScheduleRequest,
  deleteSchedule as deleteScheduleRequest,
} from '../../services/scheduleService';

const extractErrorMessage = (error, fallback) => {
  if (error?.code === 'ERR_NETWORK' || error?.message === 'Network Error')
    return 'Cannot reach the server. Check your connection and try again.';
  if (error?.code === 'ECONNABORTED' || error?.message?.includes('timeout'))
    return 'Request timed out. The server is taking too long — please try again.';
  return error?.response?.data?.message || error?.message || fallback;
};

export const fetchSchedules = createAsyncThunk('schedules/fetch', async (params, { rejectWithValue }) => {
  try {
    return await listSchedules(params);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not load schedules'));
  }
});

export const createSchedule = createAsyncThunk('schedules/create', async (payload, { rejectWithValue }) => {
  try {
    return await createScheduleRequest(payload);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not create schedule'));
  }
});

export const updateSchedule = createAsyncThunk('schedules/update', async ({ id, payload }, { rejectWithValue }) => {
  try {
    return await updateScheduleRequest(id, payload);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not update schedule'));
  }
});

export const pauseSchedule = createAsyncThunk('schedules/pause', async (id, { rejectWithValue }) => {
  try {
    return await pauseScheduleRequest(id);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not pause schedule'));
  }
});

export const resumeSchedule = createAsyncThunk('schedules/resume', async (id, { rejectWithValue }) => {
  try {
    return await resumeScheduleRequest(id);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not resume schedule'));
  }
});

export const deleteSchedule = createAsyncThunk('schedules/delete', async (id, { rejectWithValue }) => {
  try {
    await deleteScheduleRequest(id);
    return id;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not delete schedule'));
  }
});

const initialState = {
  items: [],
  status: 'idle',
  actionStatus: 'idle',
  error: null,
  actionError: null,
  actionMessage: null,
};

const upsert = (state, schedule) => {
  const idx = state.items.findIndex((s) => s._id === schedule._id);
  if (idx >= 0) state.items[idx] = schedule;
  else state.items.unshift(schedule);
};

const scheduleSlice = createSlice({
  name: 'schedules',
  initialState,
  reducers: {
    clearScheduleFeedback: (state) => { state.actionError = null; state.actionMessage = null; state.actionStatus = 'idle'; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSchedules.pending, (state) => { state.status = 'loading'; state.error = null; })
      .addCase(fetchSchedules.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload?.data?.schedules || [];
      })
      .addCase(fetchSchedules.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Could not load schedules';
      })
      .addCase(createSchedule.pending, (state) => { state.actionStatus = 'loading'; state.actionError = null; })
      .addCase(createSchedule.fulfilled, (state, action) => {
        state.actionStatus = 'succeeded';
        state.actionMessage = action.payload?.message || 'Recurring donation scheduled successfully';
        if (action.payload?.data?.schedule) upsert(state, action.payload.data.schedule);
      })
      .addCase(createSchedule.rejected, (state, action) => {
        state.actionStatus = 'failed';
        state.actionError = action.payload || 'Could not create schedule';
      })
      .addCase(updateSchedule.fulfilled, (state, action) => {
        if (action.payload?.data?.schedule) upsert(state, action.payload.data.schedule);
      })
      .addCase(pauseSchedule.fulfilled, (state, action) => {
        if (action.payload?.data?.schedule) upsert(state, action.payload.data.schedule);
      })
      .addCase(resumeSchedule.fulfilled, (state, action) => {
        if (action.payload?.data?.schedule) upsert(state, action.payload.data.schedule);
      })
      .addCase(deleteSchedule.fulfilled, (state, action) => {
        state.items = state.items.filter((s) => s._id !== action.payload);
      });
  },
});

export const { clearScheduleFeedback } = scheduleSlice.actions;
export default scheduleSlice.reducer;
