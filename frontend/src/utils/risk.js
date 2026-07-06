// Shared risk-score → color scale used by AiCenter's hunger/waste charts and
// the hunger-hotspot map layers (LiveMap, Command Center).
export function riskColor(score) {
  if (score >= 70) return '#ef4444';
  if (score >= 40) return '#f59e0b';
  return '#22c55e';
}
