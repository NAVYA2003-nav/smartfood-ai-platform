import api from './api';

// --- Overview ---
export const getOverview = () => api.get('/admin/overview').then((r) => r.data);

// --- User Management ---
export const listUsers = (params = {}) => api.get('/admin/users', { params }).then((r) => r.data);
export const getUser = (id) => api.get(`/admin/users/${id}`).then((r) => r.data);
export const updateUser = (id, payload) => api.put(`/admin/users/${id}`, payload).then((r) => r.data);
export const suspendUser = (id, reason) => api.patch(`/admin/users/${id}/suspend`, { reason }).then((r) => r.data);
export const activateUser = (id) => api.patch(`/admin/users/${id}/activate`).then((r) => r.data);
export const changeUserRole = (id, role) => api.patch(`/admin/users/${id}/role`, { role }).then((r) => r.data);
export const deleteUser = (id) => api.delete(`/admin/users/${id}`).then((r) => r.data);

// --- NGO Management ---
export const listNgos = (params = {}) => api.get('/admin/ngos', { params }).then((r) => r.data);
export const approveNgo = (id, note) => api.patch(`/admin/ngos/${id}/approve`, { note }).then((r) => r.data);
export const rejectNgo = (id, note) => api.patch(`/admin/ngos/${id}/reject`, { note }).then((r) => r.data);
export const suspendNgo = (id, reason) => api.patch(`/admin/ngos/${id}/suspend`, { reason }).then((r) => r.data);
export const verifyNgo = (id) => api.patch(`/admin/ngos/${id}/verify`).then((r) => r.data);

// --- Volunteer Management ---
export const listVolunteers = (params = {}) => api.get('/admin/volunteers', { params }).then((r) => r.data);
export const trackVolunteer = (id) => api.get(`/admin/volunteers/${id}/track`).then((r) => r.data);

// --- Donation & Delivery Monitoring ---
export const listDonationsMonitor = (params = {}) => api.get('/admin/donations', { params }).then((r) => r.data);
export const listDeliveriesMonitor = (params = {}) => api.get('/admin/deliveries', { params }).then((r) => r.data);

// --- Live Map ---
export const getLiveMap = () => api.get('/admin/live-map').then((r) => r.data);

// --- AI Analytics ---
export const getAnalytics = () => api.get('/admin/analytics').then((r) => r.data);

// --- Audit Logs ---
export const listAuditLogs = (params = {}) => api.get('/admin/audit-logs', { params }).then((r) => r.data);

// --- System Health ---
export const getSystemHealth = () => api.get('/admin/system-health').then((r) => r.data);

// --- Reports — triggers a browser download of the generated CSV/PDF ---
export const exportReport = async (type, format) => {
  const response = await api.get('/admin/reports/export', { params: { type, format }, responseType: 'blob' });
  const blob = new Blob([response.data], { type: format === 'csv' ? 'text/csv' : 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${type}-report-${new Date().toISOString().slice(0, 10)}.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
