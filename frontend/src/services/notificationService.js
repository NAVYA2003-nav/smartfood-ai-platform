import api from './api';

export const listNotifications = (params = {}) => api.get('/notifications', { params }).then((r) => r.data);

export const markNotificationRead = (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data);

export const markAllNotificationsRead = () => api.patch('/notifications/read-all').then((r) => r.data);

export const deleteNotificationById = (id) => api.delete(`/notifications/${id}`).then((r) => r.data);

export const deleteAllNotifications = () => api.delete('/notifications').then((r) => r.data);
