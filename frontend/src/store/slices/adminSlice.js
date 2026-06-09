import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import * as adminService from '../../services/adminService';

const extractErrorMessage = (error, fallback) => error?.response?.data?.message || error?.message || fallback;

const PAGINATION_DEFAULT = { page: 1, limit: 10, total: 0, totalPages: 1 };
const listState = () => ({ items: [], pagination: { ...PAGINATION_DEFAULT } });

const thunk = (type, fn, fallback) =>
  createAsyncThunk(type, async (arg, { rejectWithValue }) => {
    try {
      return await fn(arg);
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err, fallback));
    }
  });

// --- Reads ---
export const fetchOverview = thunk('admin/fetchOverview', () => adminService.getOverview(), 'Could not load overview');
export const fetchUsers = thunk('admin/fetchUsers', (params) => adminService.listUsers(params), 'Could not load users');
export const fetchUserById = thunk('admin/fetchUserById', (id) => adminService.getUser(id), 'Could not load user');
export const fetchNgos = thunk('admin/fetchNgos', (params) => adminService.listNgos(params), 'Could not load NGOs');
export const fetchVolunteers = thunk('admin/fetchVolunteers', (params) => adminService.listVolunteers(params), 'Could not load volunteers');
export const fetchTrackedVolunteer = thunk('admin/fetchTrackedVolunteer', (id) => adminService.trackVolunteer(id), 'Could not load volunteer location');
export const fetchDonationsMonitor = thunk('admin/fetchDonationsMonitor', (params) => adminService.listDonationsMonitor(params), 'Could not load donations');
export const fetchDeliveriesMonitor = thunk('admin/fetchDeliveriesMonitor', (params) => adminService.listDeliveriesMonitor(params), 'Could not load deliveries');
export const fetchLiveMap = thunk('admin/fetchLiveMap', () => adminService.getLiveMap(), 'Could not load live map data');
export const fetchAnalytics = thunk('admin/fetchAnalytics', () => adminService.getAnalytics(), 'Could not load analytics');
export const fetchAuditLogs = thunk('admin/fetchAuditLogs', (params) => adminService.listAuditLogs(params), 'Could not load audit logs');
export const fetchSystemHealth = thunk('admin/fetchSystemHealth', () => adminService.getSystemHealth(), 'Could not load system health');

// --- User management actions ---
export const updateUser = createAsyncThunk('admin/updateUser', async ({ id, payload }, { rejectWithValue }) => {
  try {
    return await adminService.updateUser(id, payload);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not update user'));
  }
});
export const suspendUser = createAsyncThunk('admin/suspendUser', async ({ id, reason }, { rejectWithValue }) => {
  try {
    return await adminService.suspendUser(id, reason);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not suspend user'));
  }
});
export const activateUser = createAsyncThunk('admin/activateUser', async (id, { rejectWithValue }) => {
  try {
    return await adminService.activateUser(id);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not activate user'));
  }
});
export const changeUserRole = createAsyncThunk('admin/changeUserRole', async ({ id, role }, { rejectWithValue }) => {
  try {
    return await adminService.changeUserRole(id, role);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not change user role'));
  }
});
export const deleteUser = createAsyncThunk('admin/deleteUser', async (id, { rejectWithValue }) => {
  try {
    const data = await adminService.deleteUser(id);
    return { id, ...data };
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not delete user'));
  }
});

// --- NGO management actions ---
export const approveNgo = createAsyncThunk('admin/approveNgo', async ({ id, note }, { rejectWithValue }) => {
  try {
    return await adminService.approveNgo(id, note);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not approve NGO'));
  }
});
export const rejectNgo = createAsyncThunk('admin/rejectNgo', async ({ id, note }, { rejectWithValue }) => {
  try {
    return await adminService.rejectNgo(id, note);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not reject NGO'));
  }
});
export const suspendNgo = createAsyncThunk('admin/suspendNgo', async ({ id, reason }, { rejectWithValue }) => {
  try {
    return await adminService.suspendNgo(id, reason);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not suspend NGO'));
  }
});
export const verifyNgo = createAsyncThunk('admin/verifyNgo', async (id, { rejectWithValue }) => {
  try {
    return await adminService.verifyNgo(id);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err, 'Could not verify NGO'));
  }
});

const initialState = {
  overview: null,
  overviewStatus: 'idle',

  users: listState(),
  usersStatus: 'idle',
  currentUser: null,
  currentUserStatus: 'idle',

  ngos: listState(),
  ngosStatus: 'idle',

  volunteers: listState(),
  volunteersStatus: 'idle',
  trackedVolunteer: null,
  trackedVolunteerStatus: 'idle',

  donations: listState(),
  donationsStatus: 'idle',

  deliveries: listState(),
  deliveriesStatus: 'idle',

  liveMap: null,
  liveMapStatus: 'idle',

  analytics: null,
  analyticsStatus: 'idle',

  auditLogs: listState(),
  auditLogsStatus: 'idle',

  systemHealth: null,
  systemHealthStatus: 'idle',

  actionStatus: 'idle',
  actionMessage: null,
  actionError: null,
  error: null,
};

const replaceUserInLists = (state, updated) => {
  if (!updated?._id) return;
  const merge = (item) => (item._id === updated._id ? { ...item, ...updated } : item);
  state.users.items = state.users.items.map(merge);
  state.ngos.items = state.ngos.items.map((item) => (item._id === updated._id ? { ...item, ...updated } : item));
  state.volunteers.items = state.volunteers.items.map((item) => (item._id === updated._id ? { ...item, ...updated } : item));
  if (state.currentUser?._id === updated._id) state.currentUser = { ...state.currentUser, ...updated };
};

const reads = [
  ['overview', fetchOverview, (s, d) => { s.overview = d?.data || null; }],
  ['users', fetchUsers, (s, d) => { s.users = { items: d?.data?.items || [], pagination: d?.data?.pagination || PAGINATION_DEFAULT }; }],
  ['currentUser', fetchUserById, (s, d) => { s.currentUser = d?.data || null; }],
  ['ngos', fetchNgos, (s, d) => { s.ngos = { items: d?.data?.items || [], pagination: d?.data?.pagination || PAGINATION_DEFAULT }; }],
  ['volunteers', fetchVolunteers, (s, d) => { s.volunteers = { items: d?.data?.items || [], pagination: d?.data?.pagination || PAGINATION_DEFAULT }; }],
  ['trackedVolunteer', fetchTrackedVolunteer, (s, d) => { s.trackedVolunteer = d?.data || null; }],
  ['donations', fetchDonationsMonitor, (s, d) => { s.donations = { items: d?.data?.items || [], pagination: d?.data?.pagination || PAGINATION_DEFAULT }; }],
  ['deliveries', fetchDeliveriesMonitor, (s, d) => { s.deliveries = { items: d?.data?.items || [], pagination: d?.data?.pagination || PAGINATION_DEFAULT }; }],
  ['liveMap', fetchLiveMap, (s, d) => { s.liveMap = d?.data || null; }],
  ['analytics', fetchAnalytics, (s, d) => { s.analytics = d?.data || null; }],
  ['auditLogs', fetchAuditLogs, (s, d) => { s.auditLogs = { items: d?.data?.items || [], pagination: d?.data?.pagination || PAGINATION_DEFAULT }; }],
  ['systemHealth', fetchSystemHealth, (s, d) => { s.systemHealth = d?.data || null; }],
];

const actions = [
  [updateUser, 'updateUser'],
  [suspendUser, 'suspendUser'],
  [activateUser, 'activateUser'],
  [changeUserRole, 'changeUserRole'],
  [deleteUser, 'deleteUser'],
  [approveNgo, 'approveNgo'],
  [rejectNgo, 'rejectNgo'],
  [suspendNgo, 'suspendNgo'],
  [verifyNgo, 'verifyNgo'],
];

const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {
    clearAdminFeedback: (state) => {
      state.actionStatus = 'idle';
      state.actionMessage = null;
      state.actionError = null;
    },
    clearTrackedVolunteer: (state) => {
      state.trackedVolunteer = null;
      state.trackedVolunteerStatus = 'idle';
    },
    applyLiveDeliveryLocation: (state, action) => {
      const { deliveryId, latitude, longitude, timestamp } = action.payload || {};
      if (!deliveryId) return;
      const liveLocation = { type: 'Point', coordinates: [longitude, latitude] };
      state.deliveries.items = state.deliveries.items.map((item) =>
        item.id === deliveryId ? { ...item, liveLocation, lastLocationUpdate: timestamp } : item
      );
      if (state.liveMap?.activeDeliveries) {
        state.liveMap = {
          ...state.liveMap,
          activeDeliveries: state.liveMap.activeDeliveries.map((d) =>
            d.id === deliveryId ? { ...d, liveLocation, lastLocationUpdate: timestamp } : d
          ),
        };
      }
    },
  },
  extraReducers: (builder) => {
    reads.forEach(([key, thunkAction, applyFulfilled]) => {
      const statusKey = `${key}Status`;
      builder
        .addCase(thunkAction.pending, (state) => {
          state[statusKey] = 'loading';
          state.error = null;
        })
        .addCase(thunkAction.fulfilled, (state, action) => {
          state[statusKey] = 'succeeded';
          applyFulfilled(state, action.payload);
        })
        .addCase(thunkAction.rejected, (state, action) => {
          state[statusKey] = 'failed';
          state.error = action.payload || `Could not load ${key}`;
        });
    });

    actions.forEach(([thunkAction, label]) => {
      builder
        .addCase(thunkAction.pending, (state) => {
          state.actionStatus = 'loading';
          state.actionMessage = null;
          state.actionError = null;
        })
        .addCase(thunkAction.fulfilled, (state, action) => {
          state.actionStatus = 'succeeded';
          state.actionMessage = action.payload?.message || 'Action completed successfully';
          if (label === 'deleteUser') {
            const { id } = action.payload || {};
            state.users.items = state.users.items.filter((u) => u._id !== id);
            state.ngos.items = state.ngos.items.filter((u) => u._id !== id);
            state.volunteers.items = state.volunteers.items.filter((u) => u._id !== id);
          } else {
            replaceUserInLists(state, action.payload?.data);
          }
        })
        .addCase(thunkAction.rejected, (state, action) => {
          state.actionStatus = 'failed';
          state.actionError = action.payload || `Could not complete ${label}`;
        });
    });
  },
});

export const { clearAdminFeedback, clearTrackedVolunteer, applyLiveDeliveryLocation } = adminSlice.actions;
export default adminSlice.reducer;
