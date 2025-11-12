/**
 * Data Layer Types
 *
 * Types for data fetching, caching, and schema management
 */

import type { QueryResult, DataContext, Filter } from '@dashboard/core';
import type { Widget } from './widgets';

// ============================================================================
// Dataset Schema Types
// ============================================================================

/**
 * Field definition in a dataset schema
 */
export interface SchemaField {
  name: string;
  title?: string;
  type: 'dimension' | 'metric' | 'time';
  dataType: 'string' | 'number' | 'date' | 'boolean';
  aggType?: 'sum' | 'avg' | 'count' | 'min' | 'max' | 'distinct';
  format?: string;
  description?: string;
  nullable?: boolean;
}

/**
 * Dataset schema defining available fields
 */
export interface DatasetSchema {
  id: string;
  name: string;
  description?: string;
  dataSourceId: string;
  dimensions: SchemaField[];
  metrics: SchemaField[];
  timeFields: SchemaField[];
  relationships?: DatasetRelationship[];
  metadata?: Record<string, any>;
}

/**
 * Relationship between datasets (for joins)
 */
export interface DatasetRelationship {
  targetDatasetId: string;
  type: 'one-to-one' | 'one-to-many' | 'many-to-many';
  joinFields: Array<{
    source: string;
    target: string;
  }>;
}

// ============================================================================
// Query Cache Types
// ============================================================================

/**
 * Cache key configuration
 */
export interface CacheKeyConfig {
  widgetId: string;
  dataSourceId: string;
  query: string;
  filters: Filter[];
  parameters: Record<string, any>;
}

/**
 * Cached query result
 */
export interface CachedQueryResult {
  key: string;
  result: QueryResult;
  timestamp: number;
  ttl: number;
  hitCount: number;
  dataSourceId: string;
  size: number; // approximate size in bytes
}

/**
 * Cache statistics
 */
export interface CacheStats {
  totalEntries: number;
  totalSize: number;
  hitRate: number;
  missRate: number;
  evictions: number;
  oldestEntry?: number;
  newestEntry?: number;
}

/**
 * Cache configuration options
 */
export interface CacheOptions {
  defaultTTL?: number; // in milliseconds
  maxSize?: number; // maximum cache size in MB
  maxEntries?: number; // maximum number of cached queries
  evictionPolicy?: 'lru' | 'lfu' | 'fifo';
  enablePersistence?: boolean;
}

// ============================================================================
// Data Provider Types
// ============================================================================

/**
 * Data provider interface
 */
export interface DataProvider {
  id: string;
  name: string;
  type: 'cubejs' | 'sql' | 'rest' | 'graphql' | 'custom';

  /**
   * Check if this provider can handle the widget
   */
  canHandle(widget: Widget): boolean;

  /**
   * Fetch data for the widget
   */
  fetch(
    widget: Widget,
    context: DataContext,
    options?: DataFetchOptions
  ): Promise<QueryResult>;

  /**
   * Get schema for the widget's data source
   */
  getSchema?(dataSourceId: string): Promise<DatasetSchema | null>;

  /**
   * Validate query before execution
   */
  validateQuery?(widget: Widget): Promise<ValidationResult>;
}

/**
 * Options for data fetching
 */
export interface DataFetchOptions {
  filters?: Filter[];
  runtimeParameters?: Record<string, any>;
  useCache?: boolean;
  cacheTTL?: number;
  timeout?: number;
  maxRows?: number;
  signal?: AbortSignal;
}

/**
 * Query validation result
 */
export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

/**
 * Validation error
 */
export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

/**
 * Validation warning
 */
export interface ValidationWarning {
  field: string;
  message: string;
  code: string;
}

// ============================================================================
// Query Building Types
// ============================================================================

/**
 * Query builder interface for constructing queries
 */
export interface QueryBuilder {
  /**
   * Build a query from widget configuration
   */
  build(widget: Widget, context: DataContext, options?: DataFetchOptions): CompiledQuery;

  /**
   * Apply filters to a query
   */
  applyFilters(query: CompiledQuery, filters: Filter[]): CompiledQuery;

  /**
   * Apply ABAC security rules
   */
  applySecurityRules(query: CompiledQuery, context: DataContext): CompiledQuery;
}

/**
 * Compiled query ready for execution
 */
export interface CompiledQuery {
  queryString: string;
  parameters: Record<string, any>;
  metadata: {
    widgetId: string;
    dataSourceId: string;
    hasFilters: boolean;
    hasABAC: boolean;
    estimatedRows?: number;
  };
}

// ============================================================================
// Data Transformation Types
// ============================================================================

/**
 * Data transformer for converting query results to widget-specific formats
 */
export interface DataTransformer<TInput = QueryResult, TOutput = any> {
  /**
   * Transform data from query result to widget format
   */
  transform(input: TInput, widget: Widget): TOutput;

  /**
   * Validate that data matches expected structure
   */
  validate?(data: TInput): boolean;
}

/**
 * Transform pipeline for chaining transformations
 */
export interface TransformPipeline {
  /**
   * Add a transformation step
   */
  pipe<TIn, TOut>(transformer: DataTransformer<TIn, TOut>): TransformPipeline;

  /**
   * Execute the pipeline
   */
  execute(input: QueryResult, widget: Widget): any;
}

// ============================================================================
// Real-time Data Types
// ============================================================================

/**
 * Subscription for real-time data updates
 */
export interface DataSubscription {
  id: string;
  widgetId: string;
  dataSourceId: string;
  query: CompiledQuery;
  interval?: number;
  callback: (result: QueryResult) => void;
  errorCallback?: (error: Error) => void;
}

/**
 * Real-time data manager
 */
export interface RealtimeDataManager {
  /**
   * Subscribe to data updates
   */
  subscribe(subscription: DataSubscription): () => void;

  /**
   * Unsubscribe from data updates
   */
  unsubscribe(subscriptionId: string): void;

  /**
   * Get active subscriptions
   */
  getSubscriptions(): DataSubscription[];
}

// ============================================================================
// Batch Query Types
// ============================================================================

/**
 * Batch query request
 */
export interface BatchQueryRequest {
  queries: Array<{
    id: string;
    widget: Widget;
    context: DataContext;
    options?: DataFetchOptions;
  }>;
  parallel?: boolean;
  stopOnError?: boolean;
}

/**
 * Batch query response
 */
export interface BatchQueryResponse {
  results: Array<{
    id: string;
    result?: QueryResult;
    error?: Error;
    executionTime: number;
  }>;
  totalTime: number;
  successCount: number;
  errorCount: number;
}

/**
 * Batch query executor
 */
export interface BatchQueryExecutor {
  /**
   * Execute multiple queries
   */
  execute(request: BatchQueryRequest): Promise<BatchQueryResponse>;

  /**
   * Execute queries with automatic deduplication
   */
  executeDeduplicated(request: BatchQueryRequest): Promise<BatchQueryResponse>;
}
