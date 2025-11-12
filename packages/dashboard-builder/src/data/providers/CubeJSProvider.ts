/**
 * Cube.js Data Provider
 *
 * Fetches data from Cube.js semantic layer
 */

import type { DataProvider, DataFetchOptions, DatasetSchema, ValidationResult } from '../../types/data';
import type { Widget } from '../../types/widgets';
import type { QueryResult, DataContext, Filter } from '@dashboard/core';

/**
 * Get API base URL from environment
 */
const getApiBaseUrl = (): string => {
  return import.meta.env?.VITE_API_URL || 'http://localhost:3000';
};

/**
 * Build Cube.js query from widget configuration
 */
function buildCubeQuery(widget: Widget, options?: DataFetchOptions) {
  const { query, filters: widgetFilters } = widget;

  // Combine widget filters with runtime filters
  const allFilters = [
    ...(widgetFilters || []),
    ...(options?.filters || []),
  ];

  // Build dimensions
  const dimensions: string[] = [];
  if ('mapping' in widget.visualization) {
    const mapping = widget.visualization.mapping;

    // Extract dimensions from mapping
    if ('xAxis' in mapping && mapping.xAxis) {
      dimensions.push((mapping.xAxis as any).name || mapping.xAxis);
    }
    if ('series' in mapping && mapping.series) {
      dimensions.push((mapping.series as any).name || mapping.series);
    }
    if ('category' in mapping && mapping.category) {
      dimensions.push((mapping.category as any).name || mapping.category);
    }
    if ('dimensions' in mapping && Array.isArray(mapping.dimensions)) {
      dimensions.push(...mapping.dimensions.map((d: any) => d.name || d));
    }
  }

  // Build measures
  const measures: string[] = [];
  if ('mapping' in widget.visualization) {
    const mapping = widget.visualization.mapping;

    // Extract measures from mapping
    if ('yAxis' in mapping && mapping.yAxis) {
      const yAxis = mapping.yAxis;
      if (Array.isArray(yAxis)) {
        measures.push(...yAxis.map((y: any) => y.name || y));
      } else {
        measures.push((yAxis as any).name || yAxis);
      }
    }
    if ('value' in mapping && mapping.value) {
      measures.push((mapping.value as any).name || mapping.value);
    }
    if ('metrics' in mapping && Array.isArray(mapping.metrics)) {
      measures.push(...mapping.metrics.map((m: any) => m.name || m));
    }
  }

  // Build filters
  const cubeFilters = allFilters.map((filter: Filter) => ({
    member: filter.field,
    operator: mapFilterOperator(filter.operator),
    values: Array.isArray(filter.value) ? filter.value : [filter.value],
  }));

  // Build time range
  const timeDimensions = query.timeRange
    ? [
        {
          dimension: query.timeRange.start, // Assuming timeRange.start is dimension name
          dateRange: [query.timeRange.start, query.timeRange.end],
          granularity: query.timeRange.granularity,
        },
      ]
    : [];

  return {
    measures: measures.filter(Boolean),
    dimensions: dimensions.filter(Boolean),
    filters: cubeFilters,
    timeDimensions,
    limit: options?.maxRows || 10000,
  };
}

/**
 * Map dashboard filter operators to Cube.js operators
 */
function mapFilterOperator(operator: string): string {
  const operatorMap: Record<string, string> = {
    equals: 'equals',
    not_equals: 'notEquals',
    contains: 'contains',
    not_contains: 'notContains',
    in: 'equals', // Cube.js uses equals with array
    not_in: 'notEquals',
    greater_than: 'gt',
    less_than: 'lt',
    greater_than_or_equal: 'gte',
    less_than_or_equal: 'lte',
  };

  return operatorMap[operator] || 'equals';
}

/**
 * Cube.js Data Provider
 */
export class CubeJSProvider implements DataProvider {
  id = 'cubejs';
  name = 'Cube.js';
  type = 'cubejs' as const;

  /**
   * Check if this provider can handle the widget
   */
  canHandle(widget: Widget): boolean {
    return Boolean(widget.query.cube);
  }

  /**
   * Fetch data from Cube.js
   */
  async fetch(
    widget: Widget,
    context: DataContext,
    options?: DataFetchOptions
  ): Promise<QueryResult> {
    const apiUrl = `${getApiBaseUrl()}/api/cubes/query`;
    const cubeQuery = buildCubeQuery(widget, options);

    try {
      const controller = new AbortController();
      const timeoutId = options?.timeout
        ? setTimeout(() => controller.abort(), options.timeout)
        : null;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${context.userId}`,
        },
        body: JSON.stringify({ query: cubeQuery }),
        signal: options?.signal || controller.signal,
      });

      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Cube.js query failed: ${response.statusText} - ${errorText}`);
      }

      const result: QueryResult = await response.json();

      // Add metadata
      result.metadata = {
        ...result.metadata,
        query: JSON.stringify(cubeQuery),
        timestamp: new Date(),
        source: widget.dataSource.id,
      };

      return result;
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error('Query timeout exceeded');
        }
        throw error;
      }
      throw new Error('Unknown error occurred during Cube.js query');
    }
  }

  /**
   * Get schema from Cube.js metadata endpoint
   */
  async getSchema(dataSourceId: string): Promise<DatasetSchema | null> {
    try {
      const apiUrl = `${getApiBaseUrl()}/api/cubes/meta`;

      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        return null;
      }

      const meta = await response.json();

      // Transform Cube.js meta to DatasetSchema
      const dimensions: DatasetSchema['dimensions'] = [];
      const metrics: DatasetSchema['metrics'] = [];
      const timeFields: DatasetSchema['timeFields'] = [];

      // Parse cube metadata
      for (const cube of meta.cubes || []) {
        for (const dim of cube.dimensions || []) {
          const field = {
            name: `${cube.name}.${dim.name}`,
            title: dim.title || dim.name,
            type: 'dimension' as const,
            dataType: mapCubeType(dim.type),
          };

          if (dim.type === 'time') {
            timeFields.push(field);
          } else {
            dimensions.push(field);
          }
        }

        for (const measure of cube.measures || []) {
          metrics.push({
            name: `${cube.name}.${measure.name}`,
            title: measure.title || measure.name,
            type: 'metric' as const,
            dataType: 'number' as const,
            aggType: measure.aggType || 'sum',
          });
        }
      }

      return {
        id: dataSourceId,
        name: meta.name || 'Cube.js Dataset',
        dataSourceId,
        dimensions,
        metrics,
        timeFields,
      };
    } catch (error) {
      console.error('[CubeJSProvider] Failed to fetch schema:', error);
      return null;
    }
  }

  /**
   * Validate Cube.js query
   */
  async validateQuery(widget: Widget): Promise<ValidationResult> {
    const errors: ValidationResult['errors'] = [];
    const warnings: ValidationResult['warnings'] = [];

    // Check if cube is specified
    if (!widget.query.cube) {
      errors.push({
        field: 'query.cube',
        message: 'Cube name is required',
        code: 'MISSING_CUBE',
      });
    }

    // Check if mappings are valid
    if ('mapping' in widget.visualization) {
      const mapping = widget.visualization.mapping;

      // For chart widgets, check if measures exist
      if (widget.type === 'chart') {
        const hasMeasures =
          ('yAxis' in mapping && mapping.yAxis) ||
          ('value' in mapping && mapping.value) ||
          ('metrics' in mapping && Array.isArray(mapping.metrics) && mapping.metrics.length > 0);

        if (!hasMeasures) {
          warnings.push({
            field: 'visualization.mapping',
            message: 'No measures mapped - chart may be empty',
            code: 'NO_MEASURES',
          });
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }
}

/**
 * Map Cube.js types to data types
 */
function mapCubeType(cubeType: string): 'string' | 'number' | 'date' | 'boolean' {
  switch (cubeType) {
    case 'number':
      return 'number';
    case 'time':
      return 'date';
    case 'boolean':
      return 'boolean';
    default:
      return 'string';
  }
}

/**
 * Singleton instance
 */
export const cubeJSProvider = new CubeJSProvider();
