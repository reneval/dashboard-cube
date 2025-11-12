/**
 * Data Provider Registry
 *
 * Central registry for data providers with automatic provider resolution
 */

import type { DataProvider, DataFetchOptions, DatasetSchema } from '../types/data';
import type { Widget } from '../types/widgets';
import type { QueryResult, DataContext } from '@dashboard/core';
import { queryCache } from './QueryCache';

/**
 * Data Provider Registry
 *
 * Manages registration and resolution of data providers
 */
export class DataProviderRegistry {
  private providers: DataProvider[] = [];

  /**
   * Register a data provider
   */
  register(provider: DataProvider): void {
    // Check for duplicate IDs
    if (this.providers.some((p) => p.id === provider.id)) {
      console.warn(`[DataProviderRegistry] Provider with ID "${provider.id}" already registered`);
      return;
    }

    this.providers.push(provider);
  }

  /**
   * Unregister a data provider
   */
  unregister(providerId: string): boolean {
    const index = this.providers.findIndex((p) => p.id === providerId);

    if (index === -1) {
      return false;
    }

    this.providers.splice(index, 1);
    return true;
  }

  /**
   * Resolve data provider for a widget
   */
  resolve(widget: Widget): DataProvider | null {
    for (const provider of this.providers) {
      if (provider.canHandle(widget)) {
        return provider;
      }
    }

    return null;
  }

  /**
   * Fetch data using the appropriate provider with caching
   */
  async fetch(
    widget: Widget,
    context: DataContext,
    options?: DataFetchOptions
  ): Promise<QueryResult> {
    const provider = this.resolve(widget);

    if (!provider) {
      throw new Error(`No data provider found for widget type: ${widget.type}`);
    }

    // Use cache if enabled (default: true)
    const useCache = options?.useCache !== false;

    if (!useCache) {
      return provider.fetch(widget, context, options);
    }

    // Generate cache key
    const cacheKeyConfig = {
      widgetId: widget.id,
      dataSourceId: widget.dataSource.id,
      query: widget.query.baseQuery || widget.query.cube || '',
      filters: [...(widget.filters || []), ...(options?.filters || [])],
      parameters: options?.runtimeParameters || {},
    };

    // Fetch with cache
    return queryCache.fetchOrCache(
      cacheKeyConfig,
      () => provider.fetch(widget, context, options),
      {
        ttl: options?.cacheTTL || widget.refreshInterval ? widget.refreshInterval * 1000 : undefined,
      }
    );
  }

  /**
   * Get schema for a data source
   */
  async getSchema(widget: Widget): Promise<DatasetSchema | null> {
    const provider = this.resolve(widget);

    if (!provider || !provider.getSchema) {
      return null;
    }

    return provider.getSchema(widget.dataSource.id);
  }

  /**
   * Validate widget query
   */
  async validateQuery(widget: Widget) {
    const provider = this.resolve(widget);

    if (!provider || !provider.validateQuery) {
      return { valid: true, errors: [], warnings: [] };
    }

    return provider.validateQuery(widget);
  }

  /**
   * Get all registered providers
   */
  getAll(): DataProvider[] {
    return [...this.providers];
  }

  /**
   * Get provider by ID
   */
  getById(providerId: string): DataProvider | null {
    return this.providers.find((p) => p.id === providerId) || null;
  }

  /**
   * Clear all providers
   */
  clear(): void {
    this.providers = [];
  }
}

/**
 * Singleton instance
 */
export const dataProviderRegistry = new DataProviderRegistry();
