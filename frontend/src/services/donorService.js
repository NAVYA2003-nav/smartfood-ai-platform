import api from './api';

export const getNearbyNgos = (params = {}) => api.get('/donor/nearby-ngos', { params }).then((r) => r.data);
