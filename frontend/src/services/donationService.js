import api from './api';

export const createDonation = (formData) =>
  api.post('/donations', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 45000,
  }).then((r) => r.data);

export const listMyDonations = (params = {}) => api.get('/donations', { params }).then((r) => r.data);

export const getDonation = (id) => api.get(`/donations/${id}`).then((r) => r.data);

export const cancelDonation = (id, reason) =>
  api.patch(`/donations/${id}/cancel`, { reason }).then((r) => r.data);

export const getDonationStats = () => api.get('/donations/stats').then((r) => r.data);
