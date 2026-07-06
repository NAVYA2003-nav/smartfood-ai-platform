import api from './api';

export const getMyRewards = () => api.get('/rewards/me');
export const getBadges = (category) =>
  api.get('/rewards/badges', { params: category ? { category } : {} });
export const getLeaderboard = (role = 'donor', period = 'all-time', page = 1) =>
  api.get('/leaderboard', { params: { role, period, page, limit: 20 } });
