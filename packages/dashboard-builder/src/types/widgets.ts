/**
 * Modern Widget Type System with Discriminated Unions
 *
 * This file defines a type-safe widget system where each widget type
 * has its own specific configuration structure, eliminating the use
 * of `Record<string, any>` for widget options.
 *
 * Key principles:
 * - Discriminated unions for type safety
 * - Schema-aware field definitions (dimensions, metrics, time)
 * - Compile-time validation
 * - Full TypeScript autocomplete support
 */

import type {
  DataSource,
  SecureQuery,
  WidgetFilter,
  WidgetInteraction,
  VisualizationStyle,
} from '@dashboard/core';

// ============================================================================
// Base Widget Types
// ============================================================================

/**
 * Base properties shared by all widgets
 */
export interface BaseWidgetConfig {
  id: string;
  title: string;
  dataSource: DataSource;
  query: SecureQuery;
  filters: WidgetFilter[];
  refreshInterval?: number;
  interactions: WidgetInteraction[];
}

/**
 * Field types from data schema
 */
export type FieldType = 'dimension' | 'metric' | 'time' | 'any';

/**
 * Schema-aware field reference
 */
export interface FieldReference {
  name: string;
  type: FieldType;
  title?: string;
  dataType?: 'string' | 'number' | 'date' | 'boolean';
  aggType?: 'sum' | 'avg' | 'count' | 'min' | 'max' | 'distinct';
}

// ============================================================================
// Chart Widget Types
// ============================================================================

/**
 * Common properties for all chart widgets
 */
interface BaseChartConfig {
  library: 'echarts' | 'd3' | 'custom';
  styling: VisualizationStyle;
}

/**
 * Line Chart specific configuration
 */
export interface LineChartConfig extends BaseChartConfig {
  chartType: 'line';
  library: 'echarts';
  mapping: {
    xAxis: FieldReference;
    yAxis: FieldReference[];
    series?: FieldReference;
  };
  options: {
    smooth?: boolean;
    area?: boolean;
    stack?: boolean;
    showLegend?: boolean;
    showDataZoom?: boolean;
    showGrid?: boolean;
    lineWidth?: number;
    symbolSize?: number;
    areaOpacity?: number;
  };
}

/**
 * Bar Chart specific configuration
 */
export interface BarChartConfig extends BaseChartConfig {
  chartType: 'bar';
  library: 'echarts';
  mapping: {
    xAxis: FieldReference;
    yAxis: FieldReference[];
    series?: FieldReference;
  };
  options: {
    horizontal?: boolean;
    stack?: boolean;
    showLegend?: boolean;
    showDataZoom?: boolean;
    showGrid?: boolean;
    barWidth?: number;
    barGap?: string;
    barCategoryGap?: string;
  };
}

/**
 * Pie Chart specific configuration
 */
export interface PieChartConfig extends BaseChartConfig {
  chartType: 'pie';
  library: 'echarts';
  mapping: {
    category: FieldReference;
    value: FieldReference;
  };
  options: {
    donut?: boolean;
    innerRadius?: number;
    outerRadius?: number;
    showLegend?: boolean;
    showLabels?: boolean;
    labelPosition?: 'inside' | 'outside' | 'center';
    roseType?: false | 'radius' | 'area';
  };
}

/**
 * Scatter Chart specific configuration
 */
export interface ScatterChartConfig extends BaseChartConfig {
  chartType: 'scatter';
  library: 'echarts';
  mapping: {
    xAxis: FieldReference;
    yAxis: FieldReference;
    size?: FieldReference;
    category?: FieldReference;
  };
  options: {
    showLegend?: boolean;
    showGrid?: boolean;
    symbolSize?: number | [number, number];
    symbolSizeRange?: [number, number];
    showRegression?: boolean;
  };
}

/**
 * Heatmap specific configuration
 */
export interface HeatmapConfig extends BaseChartConfig {
  chartType: 'heatmap';
  library: 'echarts';
  mapping: {
    xAxis: FieldReference;
    yAxis: FieldReference;
    value: FieldReference;
  };
  options: {
    showLegend?: boolean;
    showGrid?: boolean;
    colorScheme?: 'sequential' | 'diverging' | 'categorical';
    colorRange?: [string, string];
    showLabels?: boolean;
  };
}

/**
 * Gauge Chart specific configuration
 */
export interface GaugeConfig extends BaseChartConfig {
  chartType: 'gauge';
  library: 'echarts';
  mapping: {
    value: FieldReference;
  };
  options: {
    min?: number;
    max?: number;
    showTitle?: boolean;
    showProgress?: boolean;
    startAngle?: number;
    endAngle?: number;
    radius?: string;
    splitNumber?: number;
    axisLineWidth?: number;
  };
}

/**
 * D3 Bar Chart specific configuration
 */
export interface D3BarChartConfig extends BaseChartConfig {
  chartType: 'd3bar';
  library: 'd3';
  mapping: {
    xAxis: FieldReference;
    yAxis: FieldReference;
  };
  options: {
    horizontal?: boolean;
    showAxis?: boolean;
    showGrid?: boolean;
    barPadding?: number;
    transitionDuration?: number;
    colorScheme?: string;
  };
}

/**
 * D3 Bubble Chart specific configuration
 */
export interface BubbleChartConfig extends BaseChartConfig {
  chartType: 'bubble';
  library: 'd3';
  mapping: {
    xAxis: FieldReference;
    yAxis: FieldReference;
    size: FieldReference;
    category?: FieldReference;
    label?: FieldReference;
  };
  options: {
    minRadius?: number;
    maxRadius?: number;
    showLegend?: boolean;
    showGrid?: boolean;
    showLabels?: boolean;
    enableZoom?: boolean;
    transitionDuration?: number;
    colorScheme?: string;
  };
}

/**
 * D3 Sunburst specific configuration
 */
export interface D3SunburstConfig extends BaseChartConfig {
  chartType: 'sunburst';
  library: 'd3';
  mapping: {
    dimensions: FieldReference[];
    value: FieldReference;
  };
  options: {
    colorScheme?: 'viridis' | 'warm' | 'cool' | 'rainbow' | 'spectral';
    innerRadius?: number;
    padAngle?: number;
    transitionDuration?: number;
    showLabels?: boolean;
  };
}

/**
 * Union of all chart configurations
 */
export type ChartVisualizationConfig =
  | LineChartConfig
  | BarChartConfig
  | PieChartConfig
  | ScatterChartConfig
  | HeatmapConfig
  | GaugeConfig
  | D3BarChartConfig
  | BubbleChartConfig
  | D3SunburstConfig;

/**
 * Chart Widget type
 */
export interface ChartWidget extends BaseWidgetConfig {
  type: 'chart';
  visualization: ChartVisualizationConfig;
}

// ============================================================================
// Table Widget Types
// ============================================================================

/**
 * Table column configuration
 */
export interface TableColumn {
  field: FieldReference;
  header?: string;
  width?: number;
  sortable?: boolean;
  filterable?: boolean;
  formatter?: 'number' | 'currency' | 'date' | 'percentage' | 'custom';
  formatPattern?: string;
  alignment?: 'left' | 'center' | 'right';
  visible?: boolean;
}

/**
 * Table specific configuration
 */
export interface TableVisualizationConfig {
  type: 'table';
  columns: TableColumn[];
  options: {
    pagination?: boolean;
    pageSize?: number;
    pageSizeOptions?: number[];
    sortable?: boolean;
    filterable?: boolean;
    resizable?: boolean;
    striped?: boolean;
    bordered?: boolean;
    hover?: boolean;
    compact?: boolean;
    showRowNumbers?: boolean;
    exportable?: boolean;
  };
  styling: VisualizationStyle;
}

/**
 * Table Widget type
 */
export interface TableWidget extends BaseWidgetConfig {
  type: 'table';
  visualization: TableVisualizationConfig;
}

// ============================================================================
// Metric Widget Types
// ============================================================================

/**
 * Metric comparison configuration
 */
export interface MetricComparison {
  enabled: boolean;
  field?: FieldReference;
  period?: 'previous' | 'year_ago' | 'custom';
  showTrend?: boolean;
  showPercentage?: boolean;
}

/**
 * Metric specific configuration
 */
export interface MetricVisualizationConfig {
  type: 'metric';
  mapping: {
    value: FieldReference;
    label?: FieldReference;
    comparisonValue?: FieldReference;
  };
  options: {
    format?: 'number' | 'currency' | 'percentage' | 'duration' | 'custom';
    formatPattern?: string;
    prefix?: string;
    suffix?: string;
    decimals?: number;
    comparison?: MetricComparison;
    showIcon?: boolean;
    icon?: string;
    iconPosition?: 'left' | 'right' | 'top';
    size?: 'small' | 'medium' | 'large';
    alignment?: 'left' | 'center' | 'right';
  };
  styling: VisualizationStyle;
}

/**
 * Metric Widget type
 */
export interface MetricWidget extends BaseWidgetConfig {
  type: 'metric';
  visualization: MetricVisualizationConfig;
}

// ============================================================================
// Filter Widget Types
// ============================================================================

/**
 * Filter control types
 */
export type FilterControlType =
  | 'dropdown'
  | 'multiselect'
  | 'daterange'
  | 'slider'
  | 'search'
  | 'toggle'
  | 'radio'
  | 'checkbox';

/**
 * Filter specific configuration
 */
export interface FilterVisualizationConfig {
  type: 'filter';
  mapping: {
    field: FieldReference;
  };
  options: {
    controlType: FilterControlType;
    defaultValue?: any;
    allowMultiple?: boolean;
    allowSearch?: boolean;
    allowClear?: boolean;
    placeholder?: string;
    options?: Array<{ label: string; value: any }>;
    min?: number;
    max?: number;
    step?: number;
    dateFormat?: string;
    targetWidgets?: string[]; // Widget IDs to apply filter to
  };
  styling: VisualizationStyle;
}

/**
 * Filter Widget type
 */
export interface FilterWidget extends BaseWidgetConfig {
  type: 'filter';
  visualization: FilterVisualizationConfig;
}

// ============================================================================
// Union Type for All Widgets
// ============================================================================

/**
 * Discriminated union of all widget types
 *
 * TypeScript can narrow the type based on the `type` and `visualization.chartType` fields
 *
 * @example
 * ```typescript
 * function configureWidget(widget: Widget) {
 *   if (widget.type === 'chart' && widget.visualization.chartType === 'line') {
 *     // TypeScript knows widget.visualization.options has LineChart options
 *     widget.visualization.options.smooth = true; // ✅ Type-safe!
 *   }
 * }
 * ```
 */
export type Widget = ChartWidget | TableWidget | MetricWidget | FilterWidget;

// ============================================================================
// Type Guards
// ============================================================================

/**
 * Type guard for ChartWidget
 */
export function isChartWidget(widget: Widget): widget is ChartWidget {
  return widget.type === 'chart';
}

/**
 * Type guard for TableWidget
 */
export function isTableWidget(widget: Widget): widget is TableWidget {
  return widget.type === 'table';
}

/**
 * Type guard for MetricWidget
 */
export function isMetricWidget(widget: Widget): widget is MetricWidget {
  return widget.type === 'metric';
}

/**
 * Type guard for FilterWidget
 */
export function isFilterWidget(widget: Widget): widget is FilterWidget {
  return widget.type === 'filter';
}

/**
 * Type guard for specific chart types
 */
export function isLineChart(widget: Widget): widget is ChartWidget & { visualization: LineChartConfig } {
  return isChartWidget(widget) && widget.visualization.chartType === 'line';
}

export function isBarChart(widget: Widget): widget is ChartWidget & { visualization: BarChartConfig } {
  return isChartWidget(widget) && widget.visualization.chartType === 'bar';
}

export function isPieChart(widget: Widget): widget is ChartWidget & { visualization: PieChartConfig } {
  return isChartWidget(widget) && widget.visualization.chartType === 'pie';
}

export function isD3Sunburst(widget: Widget): widget is ChartWidget & { visualization: D3SunburstConfig } {
  return isChartWidget(widget) && widget.visualization.chartType === 'sunburst';
}

// ============================================================================
// Helper Types
// ============================================================================

/**
 * Extract visualization config type from widget type
 */
export type VisualizationConfigOf<W extends Widget> = W['visualization'];

/**
 * Extract options type from widget type
 */
export type OptionsOf<W extends Widget> = W['visualization'] extends { options: infer O } ? O : never;

/**
 * Extract mapping type from widget type
 */
export type MappingOf<W extends Widget> = W['visualization'] extends { mapping: infer M } ? M : never;

/**
 * Widget type string union
 */
export type WidgetType = Widget['type'];

/**
 * Chart type string union
 */
export type ChartType = ChartVisualizationConfig['chartType'];
