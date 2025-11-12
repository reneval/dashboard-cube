// Query and Data Types

export interface QueryResult {
  data: any[];
  columns: Column[];
  rowCount: number;
  executionTime: number;
  cached: boolean;
  metadata?: QueryMetadata;
}

export interface Column {
  name: string;
  type: 'string' | 'number' | 'date' | 'boolean' | 'object' | 'array';
  format?: string;
  nullable?: boolean;
  description?: string;
}

export interface QueryMetadata {
  query: string;
  parameters?: Record<string, any>;
  timestamp: Date;
  source: string;
}

export interface QueryRequest {
  query: string;
  parameters?: Record<string, any>;
  dataContext: import('./security.types').DataContext;
  options?: QueryOptions;
}

export interface QueryOptions {
  timeout?: number;
  maxRows?: number;
  useCache?: boolean;
  cacheTTL?: number;
}

export interface ChartData {
  categories: string[];
  series: Series[];
  total?: number;
}

export interface Series {
  name: string;
  data: number[];
  type?: string;
  color?: string;
}

export interface TableData {
  rows: any[];
  columns: Column[];
  totalRows: number;
  page: number;
  pageSize: number;
}

export interface MetricData {
  value: number | string;
  label: string;
  trend?: TrendData;
  comparisonValue?: number | string;
  unit?: string;
}

export interface TrendData {
  direction: 'up' | 'down' | 'neutral';
  percentage: number;
  period: string;
}
