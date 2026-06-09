// AI Recommendation Engine — rule-based scoring that ranks pending donations
// for a given NGO. Every input is a real, measurable signal pulled from MongoDB
// (geo coordinates, timestamps, NGO/volunteer counts) — nothing is randomised.
//
//   priorityScore = w1·distanceScore + w2·expiryUrgency + w3·foodQuantityScore
//                 + w4·ngoDemandScore + w5·volunteerAvailabilityScore
//
// Each sub-score is normalised to a 0-100 scale so the weighted sum is also
// 0-100 and easy to read on the dashboard. Weights favour urgency (food spoils)
// and proximity (shorter, fresher deliveries) slightly over the other factors.

const EARTH_RADIUS_KM = 6371;

const WEIGHTS = {
  distance: 0.25,
  expiryUrgency: 0.3,
  foodQuantity: 0.15,
  ngoDemand: 0.15,
  volunteerAvailability: 0.15,
};

const toRad = (deg) => (deg * Math.PI) / 180;

/**
 * Great-circle distance between two [lat, lng] points, in kilometres.
 * This is the *real* distance used everywhere in Module 4 — no fake values.
 */
const haversineDistanceKm = (lat1, lng1, lat2, lng2) => {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const distanceKmBetween = (pointA, pointB) => {
  const [lngA, latA] = pointA.coordinates;
  const [lngB, latB] = pointB.coordinates;
  return haversineDistanceKm(latA, lngA, latB, lngB);
};

// 0km -> 100, fades to 0 by ~40km away (a realistic "still worth picking up" radius)
const scoreDistance = (distanceKm) => clamp(100 - distanceKm * 2.5, 0, 100);

// Hours left until expiry -> urgency. <1h left = max urgency; >=24h = low urgency.
const scoreExpiryUrgency = (expiryTime, now = new Date()) => {
  const hoursLeft = (new Date(expiryTime).getTime() - now.getTime()) / (1000 * 60 * 60);
  if (hoursLeft <= 1) return 100;
  if (hoursLeft >= 24) return 10;
  return Math.round(110 - (hoursLeft / 24) * 100);
};

// More meals at stake -> higher score. 200 meals saturates the scale.
const scoreFoodQuantity = (estimatedMeals) => clamp(Math.round(((estimatedMeals || 0) / 200) * 100), 0, 100);

// An NGO running below its stated daily capacity has more room (and reason) to
// take on a new donation; one already at/over capacity scores lower.
const scoreNgoDemand = (capacity, activeAssignments) => {
  if (!capacity || capacity <= 0) return 50; // unknown capacity -> neutral
  const utilisation = activeAssignments / capacity;
  return clamp(Math.round(100 - utilisation * 100), 0, 100);
};

// More available volunteers nearby -> higher confidence the pickup can be fulfilled.
// 5+ available volunteers within range saturates the scale.
const scoreVolunteerAvailability = (nearbyVolunteerCount) =>
  clamp(Math.round((nearbyVolunteerCount / 5) * 100), 0, 100);

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const expiryRiskLabel = (expiryUrgency) => {
  if (expiryUrgency >= 75) return 'critical';
  if (expiryUrgency >= 45) return 'high';
  if (expiryUrgency >= 20) return 'moderate';
  return 'low';
};

const formatHoursLeft = (expiryTime, now = new Date()) => {
  const hours = (new Date(expiryTime).getTime() - now.getTime()) / (1000 * 60 * 60);
  if (hours <= 0) return 'expiring now';
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min left`;
  if (hours < 48) return `${Math.round(hours)}h left`;
  return `${Math.round(hours / 24)} days left`;
};

/**
 * Builds a short, human-readable explanation of why a donation was recommended,
 * citing the strongest real signals that drove the score.
 */
const buildReason = ({ distanceKm, expiryUrgency, foodQuantityScore, ngoDemandScore, volunteerAvailabilityScore, donation }) => {
  const reasons = [];

  if (distanceKm <= 5) reasons.push(`only ${distanceKm.toFixed(1)} km from your NGO`);
  else if (distanceKm <= 15) reasons.push(`a reasonable ${distanceKm.toFixed(1)} km away`);

  if (expiryUrgency >= 75) reasons.push(`spoils soon (${formatHoursLeft(donation.expiryTime)})`);
  else if (expiryUrgency >= 45) reasons.push(`should be picked up before long (${formatHoursLeft(donation.expiryTime)})`);

  if (foodQuantityScore >= 50) reasons.push(`could provide ~${donation.estimatedMeals} meals`);

  if (ngoDemandScore >= 60) reasons.push("fits well within your NGO's current capacity");

  if (volunteerAvailabilityScore >= 60) reasons.push('volunteers are available nearby for pickup');
  else if (volunteerAvailabilityScore <= 20) reasons.push('few volunteers are currently free nearby');

  if (reasons.length === 0) return 'A solid all-round match based on distance, freshness and your capacity.';

  const [first, ...rest] = reasons;
  const capitalised = first.charAt(0).toUpperCase() + first.slice(1);
  return rest.length ? `${capitalised}, and ${rest.join(', ')}.` : `${capitalised}.`;
};

/**
 * Computes the full AI match between one donation and one NGO.
 *
 * @param {object} params
 * @param {import('../models/Donation')} params.donation - donation document (needs pickupLocation, expiryTime, estimatedMeals)
 * @param {import('../models/User')} params.ngo - NGO user document (needs location, ngoProfile.capacity)
 * @param {number} params.activeAssignments - donations currently assigned to this NGO and not yet delivered
 * @param {number} params.nearbyVolunteerCount - approved, available volunteers within range of the pickup point
 * @returns {{ priorityScore: number, distanceKm: number, expiryUrgency: number, foodQuantityScore: number,
 *             ngoDemandScore: number, volunteerAvailabilityScore: number, expiryRisk: string, reason: string }}
 */
const computeMatchScore = ({ donation, ngo, activeAssignments = 0, nearbyVolunteerCount = 0 }) => {
  const distanceKm = distanceKmBetween(donation.pickupLocation, ngo.location);

  const distanceScore = scoreDistance(distanceKm);
  const expiryUrgency = scoreExpiryUrgency(donation.expiryTime);
  const foodQuantityScore = scoreFoodQuantity(donation.estimatedMeals);
  const ngoDemandScore = scoreNgoDemand(ngo.ngoProfile?.capacity, activeAssignments);
  const volunteerAvailabilityScore = scoreVolunteerAvailability(nearbyVolunteerCount);

  const priorityScore = Math.round(
    distanceScore * WEIGHTS.distance +
      expiryUrgency * WEIGHTS.expiryUrgency +
      foodQuantityScore * WEIGHTS.foodQuantity +
      ngoDemandScore * WEIGHTS.ngoDemand +
      volunteerAvailabilityScore * WEIGHTS.volunteerAvailability
  );

  const roundedDistance = Math.round(distanceKm * 10) / 10;

  return {
    priorityScore,
    distanceKm: roundedDistance,
    expiryUrgency,
    foodQuantityScore,
    ngoDemandScore,
    volunteerAvailabilityScore,
    expiryRisk: expiryRiskLabel(expiryUrgency),
    expiresIn: formatHoursLeft(donation.expiryTime),
    reason: buildReason({
      distanceKm: roundedDistance,
      expiryUrgency,
      foodQuantityScore,
      ngoDemandScore,
      volunteerAvailabilityScore,
      donation,
    }),
  };
};

module.exports = {
  WEIGHTS,
  haversineDistanceKm,
  distanceKmBetween,
  scoreDistance,
  scoreExpiryUrgency,
  scoreFoodQuantity,
  scoreNgoDemand,
  scoreVolunteerAvailability,
  expiryRiskLabel,
  computeMatchScore,
};
