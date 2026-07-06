import api from './api';

export const fetchModels = () => api.get('/ai/models').then((r) => r.data);

export const trainModel = (modelId) => api.post(`/ai/models/${modelId}/train`).then((r) => r.data);

export const fetchHungerPredictions = () => api.get('/ai/hunger-predictions').then((r) => r.data);

export const fetchDemandForecast = (params = {}) =>
  api.get('/ai/demand-forecast', { params }).then((r) => r.data);

export const fetchWasteRisk = () => api.get('/ai/waste-risk').then((r) => r.data);

export const fetchDeliveryEta = () => api.get('/ai/delivery-eta').then((r) => r.data);

export const fetchRouteOptimization = (params = {}) =>
  api.get('/ai/route-optimization', { params }).then((r) => r.data);

export const fetchInsights = () => api.post('/ai/insights').then((r) => r.data);
