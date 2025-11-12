import type { Widget, QueryResult } from '@dashboard/core';

/**
 * Mock Data Generator
 *
 * ⚠️ **PREVIEW FUNCTIONALITY ONLY** ⚠️
 *
 * This service generates fake data for widget preview purposes.
 * It is NOT intended for production use and should ONLY be used
 * in the configuration UI preview pane.
 *
 * **When to use:**
 * - Widget configuration modal preview
 * - Development/testing environments
 * - Demo purposes with clear indication
 *
 * **When NOT to use:**
 * - Production dashboards
 * - Real data visualization
 * - Analytics or reporting
 *
 * **Production Note:**
 * In production builds, this service logs warnings when used.
 * Consider disabling via build configuration if not needed.
 */

interface MockDataOptions {
  rowCount?: number;
  dateRange?: { start: Date; end: Date };
  includeNulls?: boolean;
}

const DEFAULT_ROW_COUNT = 12;

// Sample data generators
const sampleNames = [
  'Alice Johnson',
  'Bob Smith',
  'Carol Williams',
  'David Brown',
  'Eve Davis',
  'Frank Miller',
  'Grace Wilson',
  'Henry Moore',
  'Ivy Taylor',
  'Jack Anderson',
  'Karen Thomas',
  'Leo Jackson',
];

const sampleProducts = [
  'Widget Pro',
  'Dashboard Suite',
  'Analytics Plus',
  'Data Viz Pro',
  'Chart Master',
  'Table Expert',
];

const sampleCategories = ['Critical', 'High', 'Medium', 'Low', 'Info'];

const sampleRegions = ['North America', 'Europe', 'Asia Pacific', 'Latin America', 'Middle East'];

const sampleStatuses = ['Active', 'Pending', 'Completed', 'Failed', 'In Progress'];

/**
 * Generates random integer between min and max (inclusive)
 */
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Generates random float between min and max
 */
function randomFloat(min: number, max: number, decimals: number = 2): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

/**
 * Picks random item from array
 */
function randomPick<T>(array: T[]): T {
  return array[randomInt(0, array.length - 1)];
}

/**
 * Generates array of dates in range
 */
function generateDates(count: number, start?: Date, end?: Date): Date[] {
  const startDate = start || new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
  const endDate = end || new Date();
  const range = endDate.getTime() - startDate.getTime();
  const step = range / (count - 1);

  return Array.from({ length: count }, (_, i) => new Date(startDate.getTime() + i * step));
}

/**
 * Generates month labels
 */
function generateMonths(count: number = 12): string[] {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months.slice(0, count);
}

/**
 * Generates mock data based on widget configuration
 */
export class MockDataGenerator {
  /**
   * Main entry point - generates mock data for any widget type
   */
  static generate(widget: Partial<Widget>, options: MockDataOptions = {}): QueryResult {
    // Production safety check
    if (import.meta.env.MODE === 'production') {
      console.warn(
        '[MockDataGenerator] ⚠️  Mock data used in production! ' +
        'This should only be used in preview mode. ' +
        'Widget:', widget.id, widget.type
      );
    }

    const rowCount = options.rowCount || DEFAULT_ROW_COUNT;

    switch (widget.type) {
      case 'chart':
        return this.generateChartData(widget, rowCount, options);
      case 'table':
        return this.generateTableData(widget, rowCount, options);
      case 'metric':
        return this.generateMetricData(widget);
      default:
        return this.generateGenericData(rowCount);
    }
  }

  /**
   * Generates data for chart widgets
   */
  private static generateChartData(
    widget: Partial<Widget>,
    rowCount: number,
    options: MockDataOptions
  ): QueryResult {
    const chartType = widget.visualization?.chartType;
    const mapping = widget.visualization?.mapping;

    switch (chartType) {
      case 'line':
      case 'bar':
        return this.generateLineBarData(mapping, rowCount);
      case 'pie':
        return this.generatePieData(mapping, rowCount);
      case 'scatter':
        return this.generateScatterData(mapping, rowCount);
      case 'heatmap':
        return this.generateHeatmapData(mapping, rowCount);
      case 'gauge':
        return this.generateGaugeData(mapping);
      default:
        return this.generateGenericData(rowCount);
    }
  }

  /**
   * Generates line/bar chart data
   */
  private static generateLineBarData(mapping: any, rowCount: number): QueryResult {
    const xField = mapping?.xAxis || 'month';
    const yFields = Array.isArray(mapping?.yAxis)
      ? mapping.yAxis
      : mapping?.yAxis
      ? [mapping.yAxis]
      : ['value'];

    const months = generateMonths(rowCount);
    const rows = months.map((month, index) => {
      const row: any = { [xField]: month };

      yFields.forEach((field: string) => {
        // Generate realistic trends
        const trend = Math.sin(index * 0.5) * 20 + 50;
        const noise = randomInt(-10, 10);
        row[field] = Math.max(0, Math.floor(trend + noise + randomInt(0, 100)));
      });

      return row;
    });

    return {
      data: rows,
      rowCount: rows.length,
      columns: [xField, ...yFields],
      error: null,
    };
  }

  /**
   * Generates pie chart data
   */
  private static generatePieData(mapping: any, rowCount: number): QueryResult {
    const categoryField = mapping?.category || 'category';
    const valueField = mapping?.value || 'value';

    const categories = sampleCategories.slice(0, Math.min(rowCount, sampleCategories.length));
    const total = 1000;
    let remaining = total;

    const rows = categories.map((category, index) => {
      const isLast = index === categories.length - 1;
      const value = isLast ? remaining : randomInt(50, remaining - (categories.length - index - 1) * 50);
      remaining -= value;

      return {
        [categoryField]: category,
        [valueField]: value,
      };
    });

    return {
      data: rows,
      rowCount: rows.length,
      columns: [categoryField, valueField],
      error: null,
    };
  }

  /**
   * Generates scatter plot data
   */
  private static generateScatterData(mapping: any, rowCount: number): QueryResult {
    const xField = mapping?.xAxis || 'x';
    const yField = mapping?.yAxis || 'y';
    const seriesField = mapping?.series;

    const series = seriesField ? sampleCategories.slice(0, 3) : [null];
    const rows: any[] = [];

    series.forEach((seriesValue) => {
      for (let i = 0; i < rowCount / series.length; i++) {
        const row: any = {
          [xField]: randomFloat(0, 100, 1),
          [yField]: randomFloat(0, 100, 1),
        };

        if (seriesField && seriesValue) {
          row[seriesField] = seriesValue;
        }

        rows.push(row);
      }
    });

    const columns = seriesField ? [xField, yField, seriesField] : [xField, yField];

    return {
      data: rows,
      rowCount: rows.length,
      columns,
      error: null,
    };
  }

  /**
   * Generates heatmap data
   */
  private static generateHeatmapData(mapping: any, rowCount: number): QueryResult {
    const xField = mapping?.xAxis || 'x';
    const yField = mapping?.yAxis || 'y';
    const valueField = mapping?.value || 'value';

    const xValues = generateMonths(Math.ceil(Math.sqrt(rowCount)));
    const yValues = sampleCategories.slice(0, Math.ceil(rowCount / xValues.length));

    const rows: any[] = [];
    xValues.forEach((x) => {
      yValues.forEach((y) => {
        rows.push({
          [xField]: x,
          [yField]: y,
          [valueField]: randomInt(0, 100),
        });
      });
    });

    return {
      data: rows,
      rowCount: rows.length,
      columns: [xField, yField, valueField],
      error: null,
    };
  }

  /**
   * Generates gauge data (single value)
   */
  private static generateGaugeData(mapping: any): QueryResult {
    const valueField = mapping?.value || 'value';

    return {
      data: [{ [valueField]: randomInt(0, 100) }],
      rowCount: 1,
      columns: [valueField],
      error: null,
    };
  }

  /**
   * Generates data for table widgets
   */
  private static generateTableData(
    widget: Partial<Widget>,
    rowCount: number,
    options: MockDataOptions
  ): QueryResult {
    const mapping = widget.visualization?.mapping;
    const dimensions = mapping?.dimensions || ['name', 'status', 'region'];
    const metrics = mapping?.metrics || ['revenue', 'users', 'conversion'];

    const rows = Array.from({ length: rowCount }, (_, index) => {
      const row: any = { id: index + 1 };

      dimensions.forEach((dim: string) => {
        row[dim] = this.generateDimensionValue(dim);
      });

      metrics.forEach((metric: string) => {
        row[metric] = this.generateMetricValue(metric);
      });

      return row;
    });

    return {
      data: rows,
      rowCount: rows.length,
      columns: ['id', ...dimensions, ...metrics],
      error: null,
    };
  }

  /**
   * Generates data for metric widgets
   */
  private static generateMetricData(widget: Partial<Widget>): QueryResult {
    const valueField = widget.visualization?.mapping?.value || 'value';
    const value = randomInt(1000, 100000);
    const previousValue = value - randomInt(-5000, 5000);
    const change = ((value - previousValue) / previousValue) * 100;

    return {
      data: [
        {
          [valueField]: value,
          previousValue,
          change: parseFloat(change.toFixed(2)),
          changePercent: `${change > 0 ? '+' : ''}${change.toFixed(1)}%`,
        },
      ],
      rowCount: 1,
      columns: [valueField, 'previousValue', 'change', 'changePercent'],
      error: null,
    };
  }

  /**
   * Generates generic data when widget type is unknown
   */
  private static generateGenericData(rowCount: number): QueryResult {
    const rows = Array.from({ length: rowCount }, (_, index) => ({
      id: index + 1,
      name: randomPick(sampleNames),
      value: randomInt(10, 1000),
      category: randomPick(sampleCategories),
      date: new Date(Date.now() - randomInt(0, 365) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    }));

    return {
      data: rows,
      rowCount: rows.length,
      columns: ['id', 'name', 'value', 'category', 'date'],
      error: null,
    };
  }

  /**
   * Generates value for dimension field
   */
  private static generateDimensionValue(fieldName: string): any {
    const lowerName = fieldName.toLowerCase();

    if (lowerName.includes('name') || lowerName.includes('user')) {
      return randomPick(sampleNames);
    }
    if (lowerName.includes('product')) {
      return randomPick(sampleProducts);
    }
    if (lowerName.includes('category') || lowerName.includes('severity')) {
      return randomPick(sampleCategories);
    }
    if (lowerName.includes('region') || lowerName.includes('location')) {
      return randomPick(sampleRegions);
    }
    if (lowerName.includes('status') || lowerName.includes('state')) {
      return randomPick(sampleStatuses);
    }
    if (lowerName.includes('date') || lowerName.includes('time')) {
      return new Date(Date.now() - randomInt(0, 365) * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0];
    }

    // Default: return a random value from sample data
    return `${fieldName}-${randomInt(1, 100)}`;
  }

  /**
   * Generates value for metric field
   */
  private static generateMetricValue(fieldName: string): any {
    const lowerName = fieldName.toLowerCase();

    if (lowerName.includes('revenue') || lowerName.includes('sales')) {
      return randomInt(1000, 1000000);
    }
    if (lowerName.includes('user') || lowerName.includes('customer')) {
      return randomInt(10, 10000);
    }
    if (
      lowerName.includes('rate') ||
      lowerName.includes('percent') ||
      lowerName.includes('conversion')
    ) {
      return randomFloat(0, 100, 2);
    }
    if (lowerName.includes('count') || lowerName.includes('total')) {
      return randomInt(0, 10000);
    }
    if (lowerName.includes('score')) {
      return randomInt(0, 100);
    }

    // Default: random number
    return randomInt(0, 1000);
  }

  /**
   * Checks if widget has enough configuration to generate meaningful mock data
   */
  static canGenerateMockData(widget: Partial<Widget>): boolean {
    if (!widget.type) {
      return false;
    }

    // Metric widgets always have a simple structure
    if (widget.type === 'metric') {
      return true;
    }

    // Chart and table widgets need some mapping
    if (widget.type === 'chart' || widget.type === 'table') {
      const mapping = widget.visualization?.mapping;
      if (!mapping) {
        return false;
      }

      // Check if at least one field is mapped
      return !!(
        mapping.xAxis ||
        mapping.yAxis ||
        mapping.value ||
        mapping.category ||
        mapping.dimensions?.length ||
        mapping.metrics?.length
      );
    }

    return true;
  }
}
