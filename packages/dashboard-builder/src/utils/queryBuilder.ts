import type { Widget, VisualizationConfig } from '@dashboard/core';

/**
 * Cube.js Query Structure
 */
export interface CubeQuery {
  measures?: string[];
  dimensions?: string[];
  timeDimensions?: Array<{
    dimension: string;
    granularity?: 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year';
    dateRange?: string | string[];
  }>;
  segments?: string[];
  filters?: Array<{
    member: string;
    operator: string;
    values: string[];
  }>;
  order?: Record<string, 'asc' | 'desc'>;
  limit?: number;
  offset?: number;
}

/**
 * Build a Cube.js query from widget configuration
 *
 * Converts widget visualization config to a proper Cube.js query structure
 * by mapping field selections to measures/dimensions/timeDimensions.
 *
 * @param widget - Widget configuration
 * @returns Cube.js query object
 *
 * @example
 * const query = buildCubeQuery(widget);
 * // Returns: {
 * //   measures: ['Orders.count'],
 * //   dimensions: ['Orders.status'],
 * //   timeDimensions: [{
 * //     dimension: 'Orders.createdAt',
 * //     granularity: 'day'
 * //   }]
 * // }
 */
export function buildCubeQuery(widget: Widget): CubeQuery {
  const query: CubeQuery = {};
  const config = widget.visualization;
  const mapping = config.mapping || {};
  const chartType = config.chartType;

  // Extract cube name from query (assuming query has cube info)
  const cubeName = widget.query?.cube || extractCubeFromQuery(widget.query?.baseQuery);

  // Build measures array
  const measures: string[] = [];
  if (mapping.yAxis) {
    // Y-axis typically contains measures
    if (Array.isArray(mapping.yAxis)) {
      measures.push(...mapping.yAxis.map(field => prefixWithCube(field, cubeName)));
    } else {
      measures.push(prefixWithCube(mapping.yAxis, cubeName));
    }
  }
  if (mapping.value) {
    // For metric widgets
    measures.push(prefixWithCube(mapping.value, cubeName));
  }
  if (mapping.size) {
    // For bubble/scatter charts
    measures.push(prefixWithCube(mapping.size, cubeName));
  }
  if (mapping.metrics && Array.isArray(mapping.metrics)) {
    // For table widgets - metrics array
    measures.push(...mapping.metrics.map(field => prefixWithCube(field, cubeName)));
  }

  // Build dimensions array
  const dimensions: string[] = [];
  if (mapping.xAxis) {
    // For bubble charts, xAxis is a measure, not a dimension
    if (chartType === 'bubble' || chartType === 'scatter') {
      // X-axis is a measure for scatter plots and bubble charts
      if (Array.isArray(mapping.xAxis)) {
        measures.push(...mapping.xAxis.map(field => prefixWithCube(field, cubeName)));
      } else {
        measures.push(prefixWithCube(mapping.xAxis, cubeName));
      }
    } else {
      // X-axis typically contains dimensions for other chart types
      if (Array.isArray(mapping.xAxis)) {
        dimensions.push(...mapping.xAxis.map(field => prefixWithCube(field, cubeName)));
      } else {
        // Check if it's a time dimension
        if (isTimeDimension(mapping.xAxis)) {
          query.timeDimensions = [{
            dimension: prefixWithCube(mapping.xAxis, cubeName),
            granularity: config.options?.timeGranularity || 'day',
          }];
        } else {
          dimensions.push(prefixWithCube(mapping.xAxis, cubeName));
        }
      }
    }
  }

  if (measures.length > 0) {
    query.measures = measures;
  }
  if (mapping.series) {
    // Series grouping
    dimensions.push(prefixWithCube(mapping.series, cubeName));
  }
  if (mapping.category) {
    // For pie charts
    dimensions.push(prefixWithCube(mapping.category, cubeName));
  }
  if (mapping.dimensions && Array.isArray(mapping.dimensions)) {
    // For table widgets - dimensions array
    dimensions.push(...mapping.dimensions.map(field => prefixWithCube(field, cubeName)));
  }

  if (dimensions.length > 0) {
    query.dimensions = dimensions;
  }

  // Add filters from widget configuration
  if (widget.filters && widget.filters.length > 0) {
    query.filters = widget.filters.map(filter => ({
      member: prefixWithCube(filter.field, cubeName),
      operator: mapFilterOperator(filter.operator),
      values: Array.isArray(filter.value) ? filter.value : [filter.value],
    }));
  }

  // Add sorting if configured
  if (config.options?.sort) {
    query.order = {
      [prefixWithCube(config.options.sort.field, cubeName)]: config.options.sort.direction || 'asc',
    };
  }

  // Add limit for performance
  if (config.options?.limit) {
    query.limit = config.options.limit;
  } else {
    // Default limit to prevent large result sets
    query.limit = 1000;
  }

  return query;
}

/**
 * Extract cube name from SQL query
 * Looks for FROM clause to identify cube
 */
function extractCubeFromQuery(query?: string): string | undefined {
  if (!query) return undefined;

  const fromMatch = query.match(/FROM\s+(\w+)/i);
  return fromMatch ? fromMatch[1] : undefined;
}

/**
 * Prefix field with cube name if not already prefixed
 */
function prefixWithCube(field: string, cubeName?: string): string {
  if (!cubeName) return field;
  if (field.includes('.')) return field; // Already prefixed
  return `${cubeName}.${field}`;
}

/**
 * Check if a field is a time dimension based on common patterns
 */
function isTimeDimension(field: string): boolean {
  const timePatterns = [
    /date$/i,
    /time$/i,
    /_at$/i,
    /created/i,
    /updated/i,
    /timestamp/i,
  ];

  return timePatterns.some(pattern => pattern.test(field));
}

/**
 * Map widget filter operators to Cube.js operators
 */
function mapFilterOperator(operator: string): string {
  const operatorMap: Record<string, string> = {
    '=': 'equals',
    '!=': 'notEquals',
    '>': 'gt',
    '>=': 'gte',
    '<': 'lt',
    '<=': 'lte',
    'contains': 'contains',
    'notContains': 'notContains',
    'startsWith': 'startsWith',
    'endsWith': 'endsWith',
    'in': 'equals',
    'notIn': 'notEquals',
  };

  return operatorMap[operator] || operator;
}

/**
 * Validate if a query has required fields
 */
export function validateQuery(query: CubeQuery): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // At least one measure or dimension is required
  if (!query.measures?.length && !query.dimensions?.length && !query.timeDimensions?.length) {
    errors.push('Query must have at least one measure, dimension, or time dimension');
  }

  // Validate time dimensions
  if (query.timeDimensions) {
    for (const td of query.timeDimensions) {
      if (!td.dimension) {
        errors.push('Time dimension must have a dimension field');
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Get API base URL from environment or use default
 */
const getApiBaseUrl = (): string => {
  // @ts-ignore - Vite env variables
  return import.meta.env?.VITE_API_URL || 'http://localhost:3000';
};

/**
 * Execute a Cube.js query through the API
 *
 * @param query - Cube.js query object
 * @param userId - User ID for authentication (optional for preview)
 * @returns Query result data
 */
export async function executeCubeQuery(
  query: CubeQuery,
  userId?: string
): Promise<any> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (userId) {
    headers['Authorization'] = `Bearer ${userId}`;
  }

  const url = `${getApiBaseUrl()}/api/cubes/query`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage: string;
      try {
        const error = JSON.parse(errorText);
        errorMessage = error.message || error.error || 'Failed to execute query';
      } catch {
        errorMessage = errorText || 'Failed to execute query';
      }
      throw new Error(errorMessage);
    }

    const result = await response.json();
    return result;
  } catch (err) {
    console.error('[executeCubeQuery] Query execution failed:', err);
    throw err;
  }
}
