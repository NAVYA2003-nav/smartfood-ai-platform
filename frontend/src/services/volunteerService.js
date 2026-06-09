import api from './api';

export const getDashboard = () => api.get('/volunteer/dashboard').then((r) => r.data);

export const listDeliveries = (params = {}) => api.get('/volunteer/deliveries', { params }).then((r) => r.data);

export const getDelivery = (id) => api.get(`/volunteer/deliveries/${id}`).then((r) => r.data);

export const acceptDelivery = (id) => api.post(`/volunteer/deliveries/${id}/accept`).then((r) => r.data);

export const updateDeliveryStatus = (id, status) =>
  api.patch(`/volunteer/deliveries/${id}/status`, { status }).then((r) => r.data);

export const listHistory = (params = {}) => api.get('/volunteer/history', { params }).then((r) => r.data);

export const getAnalytics = () => api.get('/volunteer/analytics').then((r) => r.data);

export const rateVolunteer = (deliveryId, payload) =>
  api.post(`/deliveries/${deliveryId}/rate-volunteer`, payload).then((r) => r.data);
