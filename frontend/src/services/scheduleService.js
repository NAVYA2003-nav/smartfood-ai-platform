import api from './api';

export const listSchedules = (params = {}) => api.get('/donation-schedules', { params }).then((r) => r.data);

export const getSchedule = (id) => api.get(`/donation-schedules/${id}`).then((r) => r.data);

export const createSchedule = (payload) => api.post('/donation-schedules', payload).then((r) => r.data);

export const updateSchedule = (id, payload) => api.patch(`/donation-schedules/${id}`, payload).then((r) => r.data);

export const pauseSchedule = (id) => api.patch(`/donation-schedules/${id}/pause`).then((r) => r.data);

export const resumeSchedule = (id) => api.patch(`/donation-schedules/${id}/resume`).then((r) => r.data);

export const deleteSchedule = (id) => api.delete(`/donation-schedules/${id}`).then((r) => r.data);
