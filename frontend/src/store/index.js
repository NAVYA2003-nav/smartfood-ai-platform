import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import uiReducer from './slices/uiSlice';
import donationReducer from './slices/donationSlice';
import notificationReducer from './slices/notificationSlice';
import ngoReducer from './slices/ngoSlice';
import volunteerReducer from './slices/volunteerSlice';
import adminReducer from './slices/adminSlice';
import aiReducer from './slices/aiSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    ui: uiReducer,
    donations: donationReducer,
    notifications: notificationReducer,
    ngo: ngoReducer,
    volunteer: volunteerReducer,
    admin: adminReducer,
    ai: aiReducer,
  },
});

export default store;
