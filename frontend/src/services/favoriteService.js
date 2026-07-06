import api from './api';

export const listFavoriteNgos = () => api.get('/donor/favorites').then((r) => r.data);

export const addFavoriteNgo = (ngoId) => api.post(`/donor/favorites/${ngoId}`).then((r) => r.data);

export const removeFavoriteNgo = (ngoId) => api.delete(`/donor/favorites/${ngoId}`).then((r) => r.data);
