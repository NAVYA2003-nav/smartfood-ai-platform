import api from './api';

export const getDashboard = () => api.get('/ngo/dashboard').then((r) => r.data);

export const listAvailableFood = (params = {}) => api.get('/ngo/available-food', { params }).then((r) => r.data);

export const listRecommendations = (params = {}) => api.get('/ngo/recommendations', { params }).then((r) => r.data);

export const acceptDonation = (id) => api.post(`/ngo/donations/${id}/accept`).then((r) => r.data);

export const listRequests = (params = {}) => api.get('/ngo/requests', { params }).then((r) => r.data);

export const getRequest = (id) => api.get(`/ngo/requests/${id}`).then((r) => r.data);

export const listNearbyVolunteers = (params = {}) => api.get('/ngo/volunteers', { params }).then((r) => r.data);

export const assignVolunteer = (id, volunteerId) =>
  api.post(`/ngo/requests/${id}/assign-volunteer`, { volunteerId }).then((r) => r.data);

export const getAnalytics = () => api.get('/ngo/analytics').then((r) => r.data);

export const rateDeliveryVolunteer = (deliveryId, score, feedback) =>
  api.post(`/deliveries/${deliveryId}/rate-volunteer`, { score, feedback }).then((r) => r.data);

export const getHeatmap = () => api.get('/ngo/heatmap').then((r) => r.data);
