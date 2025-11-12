// Core Constants

export const DEFAULT_WIDGET_SIZE = {
  chart: { w: 6, h: 4 },
  table: { w: 12, h: 6 },
  metric: { w: 3, h: 2 },
  filter: { w: 4, h: 2 },
} as const;

export const GRID_CONFIG = {
  cols: { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 },
  breakpoints: { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 },
  rowHeight: 60,
  margin: [10, 10] as [number, number],
} as const;

export const CACHE_TTL = {
  short: 60, // 1 minute
  medium: 300, // 5 minutes
  long: 900, // 15 minutes
  dashboard: 3600, // 1 hour
} as const;

export const QUERY_LIMITS = {
  maxRows: 10000,
  defaultPageSize: 50,
  maxTimeout: 30000, // 30 seconds
} as const;

export const WIDGET_TYPES = ['chart', 'table', 'metric', 'filter'] as const;

export const CHART_TYPES = [
  'line',
  'bar',
  'pie',
  'scatter',
  'heatmap',
  'gauge',
] as const;

export const AGGREGATION_FUNCTIONS = [
  'sum',
  'avg',
  'count',
  'min',
  'max',
  'distinct',
] as const;

export const FILTER_OPERATORS = [
  'equals',
  'not_equals',
  'greater_than',
  'less_than',
  'greater_than_or_equal',
  'less_than_or_equal',
  'contains',
  'not_contains',
  'in',
  'not_in',
  'is_null',
  'is_not_null',
  'between',
  'starts_with',
  'ends_with',
] as const;

export const DATA_TYPES = ['string', 'number', 'date', 'boolean'] as const;

export const PERMISSIONS = {
  DASHBOARD_CREATE: 'dashboard:create',
  DASHBOARD_READ: 'dashboard:read',
  DASHBOARD_UPDATE: 'dashboard:update',
  DASHBOARD_DELETE: 'dashboard:delete',
  DASHBOARD_SHARE: 'dashboard:share',
  DASHBOARD_EMBED: 'dashboard:embed',
  WIDGET_CREATE: 'widget:create',
  WIDGET_UPDATE: 'widget:update',
  WIDGET_DELETE: 'widget:delete',
  DATA_QUERY: 'data:query',
  DATA_EXPORT: 'data:export',
} as const;
