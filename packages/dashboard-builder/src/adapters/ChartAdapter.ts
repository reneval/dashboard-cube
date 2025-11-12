import type { QueryResult, VisualizationConfig, DataMapping } from '@dashboard/core';

// Type definitions for adapter internals
type FilterConfig = Array<{
  field: string;
  operator: string;
  value: unknown;
}>;

type InteractionConfig = {
  type: string;
  action: string;
  [key: string]: unknown;
};

type SeriesData = {
  name: string;
  data: unknown[];
  type: string;
};

/**
 * Abstract base class for all chart adapters
 * Each visualization library (ECharts, etc.) should extend this
 */
export abstract class ChartAdapter {
  abstract readonly type: string;

  /**
   * Initialize and render the chart
   */
  abstract render(
    data: QueryResult,
    config: VisualizationConfig,
    containerRef: React.RefObject<HTMLDivElement>
  ): void;

  /**
   * Update chart with new data without full re-render
   */
  abstract updateData(data: QueryResult): void;

  /**
   * Update chart configuration
   */
  abstract updateConfig(config: VisualizationConfig): void;

  /**
   * Clean up resources and event listeners
   */
  abstract dispose(): void;

  /**
   * Resize chart to fit container
   */
  abstract resize(): void;

  /**
   * Transform query result data to chart-specific format
   */
  protected transformData(data: QueryResult, mapping: DataMapping): {
    categories: string[];
    series: SeriesData[];
    total: number;
  } {
    // Base transformation logic that can be overridden
    return {
      categories: this.extractCategories(data, mapping),
      series: this.extractSeries(data, mapping),
      total: data.rowCount,
    };
  }

  protected extractCategories(data: QueryResult, mapping: DataMapping): string[] {
    if (!mapping.xAxis || !data.data.length) {
      console.log('[ChartAdapter] No xAxis or no data');
      return [];
    }

    console.log('[ChartAdapter] extractCategories - mapping.xAxis:', mapping.xAxis);
    console.log('[ChartAdapter] extractCategories - first row keys:', Object.keys(data.data[0] || {}));
    console.log('[ChartAdapter] extractCategories - first row:', data.data[0]);

    return data.data.map((row) => {
      const value = this.getFieldValue(row, mapping.xAxis as string);
      console.log('[ChartAdapter] extractCategories - value for', mapping.xAxis, ':', value);
      return this.formatCategoryValue(value);
    });
  }

  protected extractSeries(data: QueryResult, mapping: DataMapping): SeriesData[] {
    if (!mapping.yAxis) {
      console.log('[ChartAdapter] No yAxis');
      return [];
    }

    const yFields = Array.isArray(mapping.yAxis) ? mapping.yAxis : [mapping.yAxis];
    console.log('[ChartAdapter] extractSeries - yFields:', yFields);

    return yFields.map((field: string) => {
      const seriesData = data.data.map((row) => this.getFieldValue(row, field));
      console.log('[ChartAdapter] extractSeries - field:', field, 'data:', seriesData.slice(0, 3));
      return {
        name: this.formatFieldName(field),
        data: seriesData,
        type: 'line', // Default type, can be overridden by specific adapters
      };
    });
  }

  /**
   * Get field value from row, handling cube-prefixed field names
   * Tries multiple strategies to find the field value
   */
  protected getFieldValue(row: Record<string, unknown>, field: string): unknown {
    // Guard: Check if field is undefined or null
    if (!field) {
      console.warn('[ChartAdapter] getFieldValue called with undefined/null field');
      return undefined;
    }

    // Strategy 1: Exact match
    if (field in row) {
      return row[field];
    }

    // Strategy 2: Find key ending with .field (for cube.field format)
    const dotField = `.${field}`;
    for (const key of Object.keys(row)) {
      if (key.endsWith(dotField) || key === field) {
        return row[key];
      }
    }

    // Strategy 3: Find key where field ends with the last part (after last dot)
    const fieldParts = field.split('.');
    const fieldName = fieldParts[fieldParts.length - 1];
    for (const key of Object.keys(row)) {
      const keyParts = key.split('.');
      const keyName = keyParts[keyParts.length - 1];
      if (keyName === fieldName) {
        return row[key];
      }
    }

    // No match found
    console.warn(`[ChartAdapter] Field "${field}" not found in row. Available keys:`, Object.keys(row));
    return undefined;
  }

  protected formatCategoryValue(value: unknown): string {
    if (value instanceof Date) {
      return value.toLocaleDateString();
    }
    return String(value);
  }

  protected formatFieldName(field: string): string {
    // Guard: Check if field is undefined or null
    if (!field) {
      return '';
    }

    // Convert snake_case or camelCase to Title Case
    return field
      .replace(/([A-Z])/g, ' $1')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase())
      .trim();
  }

  /**
   * Apply filters to data before rendering
   */
  protected applyFilters(data: QueryResult, filters: FilterConfig): QueryResult {
    if (!filters || filters.length === 0) {
      return data;
    }

    const filteredData = data.data.filter((row) => {
      return filters.every((filter) => {
        const value = row[filter.field];
        return this.evaluateFilter(value, filter.operator, filter.value);
      });
    });

    return {
      ...data,
      data: filteredData,
      rowCount: filteredData.length,
    };
  }

  private evaluateFilter(value: unknown, operator: string, filterValue: unknown): boolean {
    switch (operator) {
      case 'equals':
        return value === filterValue;
      case 'not_equals':
        return value !== filterValue;
      case 'greater_than':
        return (value as number) > (filterValue as number);
      case 'less_than':
        return (value as number) < (filterValue as number);
      case 'contains':
        return String(value).includes(String(filterValue));
      case 'in':
        return Array.isArray(filterValue) && filterValue.includes(value);
      default:
        return true;
    }
  }

  /**
   * Handle chart interactions (click, hover, etc.)
   */
  protected handleInteraction(
    event: unknown,
    interactionConfig: InteractionConfig,
    onInteraction?: (data: unknown) => void
  ): void {
    if (onInteraction) {
      onInteraction({
        type: interactionConfig.type,
        action: interactionConfig.action,
        data: event,
      });
    }
  }
}
