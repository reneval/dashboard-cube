/**
 * Extract metric value from Cube.js query result
 *
 * Cube.js returns data with fully-qualified field names like "cubeName.measureName".
 * This utility extracts the numeric metric value from such data.
 *
 * @param data - Row data from Cube.js query result
 * @param configuredField - Optional field name from widget configuration
 * @returns Numeric value or 0 if not found
 */
export function extractMetricValue(
  data: Record<string, any>,
  configuredField?: string
): number {
  let metricValue: number | string = 0;

  // Try to use the configured measure field first
  if (configuredField && data[configuredField] !== undefined) {
    metricValue = data[configuredField];
  } else {
    // Fallback: find the first numeric field (likely a measure)
    for (const [, value] of Object.entries(data)) {
      if (typeof value === 'number' || !isNaN(Number(value))) {
        metricValue = value;
        break;
      }
    }
  }

  // Convert string numbers to actual numbers
  return typeof metricValue === 'string' ? parseFloat(metricValue) : metricValue;
}
