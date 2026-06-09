// Shared math / geo utilities used by all AI services.

const EARTH_RADIUS_KM = 6371;
const toRad = (deg) => (deg * Math.PI) / 180;

/**
 * Great-circle distance.
 * @param {number} lat1
 * @param {number} lng1
 * @param {number} lat2
 * @param {number} lng2
 * @returns {number} distance in km
 */
const haversineKm = (lat1, lng1, lat2, lng2) => {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/**
 * Ordinary least-squares linear regression on a 1-D time series.
 * Assumes x = 0, 1, 2, ..., n-1.
 * @returns {{ slope: number, intercept: number, r2: number }}
 */
const linearRegression = (values) => {
  const n = values.length;
  if (n === 0) return { slope: 0, intercept: 0, r2: 0 };
  if (n === 1) return { slope: 0, intercept: values[0], r2: 1 };

  const xMean = (n - 1) / 2;
  const yMean = values.reduce((a, b) => a + b, 0) / n;

  let ssxy = 0;
  let ssxx = 0;
  let ssyy = 0;
  for (let i = 0; i < n; i++) {
    ssxy += (i - xMean) * (values[i] - yMean);
    ssxx += (i - xMean) ** 2;
    ssyy += (values[i] - yMean) ** 2;
  }

  const slope = ssxx === 0 ? 0 : ssxy / ssxx;
  const intercept = yMean - slope * xMean;
  const r2 = ssyy === 0 ? 1 : Math.max(0, (ssxy ** 2) / (ssxx * ssyy));

  return { slope, intercept, r2 };
};

/**
 * Single exponential smoothing (Holt's simple method).
 * @param {number[]} values
 * @param {number} alpha  smoothing factor 0 < alpha ≤ 1
 * @returns {number[]} smoothed series (same length as values)
 */
const exponentialSmoothing = (values, alpha = 0.3) => {
  if (values.length === 0) return [];
  const s = [values[0]];
  for (let i = 1; i < values.length; i++) {
    s.push(alpha * values[i] + (1 - alpha) * s[i - 1]);
  }
  return s;
};

/**
 * Build a daily time series of `estimatedMeals` sums for the last N days.
 * Fills zero for days with no donations.
 * @param {Array<{estimatedMeals: number, createdAt: Date}>} donations
 * @param {number} days
 * @returns {number[]}
 */
const buildDailyTimeSeries = (donations, days) => {
  const now = new Date();
  const byDay = {};
  for (const d of donations) {
    const key = new Date(d.createdAt).toISOString().slice(0, 10);
    byDay[key] = (byDay[key] || 0) + (d.estimatedMeals || 1);
  }
  const series = [];
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(now - i * 86400000);
    series.push(byDay[dt.toISOString().slice(0, 10)] || 0);
  }
  return series;
};

/**
 * Total distance of an ordered route.
 * @param {Array<{lat: number, lng: number}>} points
 * @returns {number} km
 */
const routeDistance = (points) => {
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    total += haversineKm(points[i].lat, points[i].lng, points[i + 1].lat, points[i + 1].lng);
  }
  return total;
};

/**
 * Nearest-neighbour greedy TSP approximation.
 * @param {Array<{lat: number, lng: number, [key: string]: unknown}>} points
 *   First element is the start; last should be the fixed endpoint if desired.
 * @returns {{ route: typeof points, totalDistanceKm: number }}
 */
const nearestNeighborTSP = (points) => {
  if (points.length <= 2) return { route: [...points], totalDistanceKm: routeDistance(points) };

  const start = points[0];
  const end = points[points.length - 1];
  const middle = points.slice(1, -1);

  const visited = new Set();
  const route = [start];
  let current = start;

  while (visited.size < middle.length) {
    let nearest = null;
    let nearestDist = Infinity;
    let nearestIdx = -1;

    for (let i = 0; i < middle.length; i++) {
      if (visited.has(i)) continue;
      const dist = haversineKm(current.lat, current.lng, middle[i].lat, middle[i].lng);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = middle[i];
        nearestIdx = i;
      }
    }

    if (nearest) {
      route.push(nearest);
      visited.add(nearestIdx);
      current = nearest;
    }
  }

  route.push(end);
  return { route, totalDistanceKm: routeDistance(route) };
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round1 = (v) => Math.round(v * 10) / 10;
const round2 = (v) => Math.round(v * 100) / 100;

module.exports = {
  haversineKm,
  linearRegression,
  exponentialSmoothing,
  buildDailyTimeSeries,
  routeDistance,
  nearestNeighborTSP,
  clamp,
  round1,
  round2,
};
