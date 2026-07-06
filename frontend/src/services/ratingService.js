import api from './api';

export const getMyGivenRatings = () => api.get('/ratings/given').then((r) => r.data);
