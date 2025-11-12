// Core Dashboard Types

export interface Dashboard {
  id: string;
  name: string;
  description?: string;
  organizationId: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  templateId?: string;
  widgets: Widget[];
  layout: LayoutConfig[];
  globalFilters: GlobalFilter[];
  shareSettings: ShareSettings;
  embedSettings: EmbedSettings;
  metadata: DashboardMetadata;
}

export interface Widget {
  id: string;
  type: 'chart' | 'table' | 'metric' | 'filter';
  title: string;
  dataSource: DataSource;
  query: SecureQuery;
  visualization: VisualizationConfig;
  filters: WidgetFilter[];
  refreshInterval?: number;
  interactions: WidgetInteraction[];
}

export interface SecureQuery {
  baseQuery: string;
  cube?: string; // Cube.js cube name for semantic layer queries
  requiredAttributes: string[];
  organizationField: string;
  teamFields?: string[];
  parameters: QueryParameter[];
  aggregations?: Aggregation[];
  timeRange?: TimeRange;
}

export interface VisualizationConfig {
  type: string;
  chartType?: 'line' | 'bar' | 'pie' | 'scatter' | 'heatmap' | 'gauge' | 'd3bar' | 'bubble' | 'sunburst';
  options: Record<string, any>;
  mapping: DataMapping;
  styling: VisualizationStyle;
}

export interface Filter {
  id: string;
  field: string;
  operator: FilterOperator;
  value: any;
  dataType: 'string' | 'number' | 'date' | 'boolean';
  isLocked?: boolean;
}

export interface DashboardTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  thumbnail?: string;
  widgets: TemplateWidget[];
  defaultFilters: Filter[];
  requiredDataSources: string[];
  tags: string[];
  version?: string;
}

// Supporting Types

export interface LayoutConfig {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
  maxW?: number;
  maxH?: number;
  static?: boolean;
}

export interface GlobalFilter extends Filter {
  appliedToWidgets: string[];
}

export interface WidgetFilter extends Filter {
  source: 'user' | 'global' | 'widget';
}

export interface ShareSettings {
  isPublic: boolean;
  sharedWith: ShareRecipient[];
  allowExport: boolean;
  allowClone: boolean;
  expiresAt?: Date;
}

export interface ShareRecipient {
  id: string;
  type: 'user' | 'team' | 'organization';
  permissions: string[];
}

export interface EmbedSettings {
  enabled: boolean;
  allowedOrigins: string[];
  theme?: 'light' | 'dark' | 'auto';
  hideControls: boolean;
  autoRefresh: boolean;
}

export interface DashboardMetadata {
  source?: string;
  templateVersion?: string;
  tags?: string[];
  customProperties?: Record<string, any>;
}

export interface DataSource {
  id: string;
  name: string;
  type: 'clickhouse' | 'postgres' | 'api';
  connection: ConnectionConfig;
}

export interface ConnectionConfig {
  host?: string;
  port?: number;
  database?: string;
  table?: string;
  endpoint?: string;
}

export interface QueryParameter {
  name: string;
  type: 'string' | 'number' | 'date' | 'boolean' | 'array';
  value: any;
  required: boolean;
  defaultValue?: any;
}

export interface Aggregation {
  field: string;
  function: 'sum' | 'avg' | 'count' | 'min' | 'max' | 'distinct';
  alias?: string;
}

export interface TimeRange {
  start: Date | string;
  end: Date | string;
  granularity?: 'hour' | 'day' | 'week' | 'month' | 'year';
}

export interface DataMapping {
  xAxis?: string;
  yAxis?: string | string[];
  series?: string;
  value?: string;
  category?: string;
  size?: string;
  label?: string;
  dimensions?: string[];
  metrics?: string[];
}

export interface VisualizationStyle {
  colors?: string[];
  fontSize?: number;
  fontFamily?: string;
  backgroundColor?: string;
  borderRadius?: number;
  customCSS?: string;
}

export interface WidgetInteraction {
  type: 'click' | 'hover' | 'select';
  action: 'filter' | 'navigate' | 'highlight' | 'drill-down';
  target?: string;
  parameters?: Record<string, any>;
}

export interface TemplateWidget {
  id: string;
  type: 'chart' | 'table' | 'metric' | 'filter';
  title: string;
  dataSourceRef: string;
  queryTemplate: string;
  visualization: VisualizationConfig;
  interactions?: WidgetInteraction[];
  defaultPosition?: { x: number; y: number; w: number; h: number };
}

export enum FilterOperator {
  EQUALS = 'equals',
  NOT_EQUALS = 'not_equals',
  GREATER_THAN = 'greater_than',
  LESS_THAN = 'less_than',
  GREATER_THAN_OR_EQUAL = 'greater_than_or_equal',
  LESS_THAN_OR_EQUAL = 'less_than_or_equal',
  CONTAINS = 'contains',
  NOT_CONTAINS = 'not_contains',
  IN = 'in',
  NOT_IN = 'not_in',
  IS_NULL = 'is_null',
  IS_NOT_NULL = 'is_not_null',
  BETWEEN = 'between',
  STARTS_WITH = 'starts_with',
  ENDS_WITH = 'ends_with',
}
