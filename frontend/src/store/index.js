import { combineReducers, configureStore } from '@reduxjs/toolkit';
import authReducer, { logout } from './slices/authSlice';
import uiReducer from './slices/uiSlice';
import donationReducer from './slices/donationSlice';
import notificationReducer from './slices/notificationSlice';
import ngoReducer from './slices/ngoSlice';
import volunteerReducer from './slices/volunteerSlice';
import adminReducer from './slices/adminSlice';
import aiReducer from './slices/aiSlice';
import rewardsReducer from './slices/rewardsSlice';
import favoriteReducer from './slices/favoriteSlice';
import scheduleReducer from './slices/scheduleSlice';

const appReducer = combineReducers({
  auth: authReducer,
  ui: uiReducer,
  donations: donationReducer,
  notifications: notificationReducer,
  ngo: ngoReducer,
  volunteer: volunteerReducer,
  admin: adminReducer,
  ai: aiReducer,
  rewards: rewardsReducer,
  favorites: favoriteReducer,
  schedules: scheduleReducer,
});

// On logout, reset every slice to its initial state (except `ui`, which holds
// device-level prefs like theme/language that must survive the session, and
// `auth`, whose own reducer already clears user/status/actionStatus on
// logout.pending while preserving `bootstrapped` — wiping it here instead
// would drop `bootstrapped` back to false with nothing left to set it back
// to true, trapping the app on the splash screen after every logout) so no
// stale data from the previous account lingers in memory for the next login.
const rootReducer = (state, action) => {
  if (action.type === logout.pending.type) {
    state = { ui: state.ui, auth: state.auth };
  }
  return appReducer(state, action);
};

export const store = configureStore({
  reducer: rootReducer,
});

export default store;
