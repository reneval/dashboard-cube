/**
 * Query Cache Service
 *
 * Centralized query caching with TTL, deduplication, and eviction policies
 */

import type {
  CachedQueryResult,
  CacheKeyConfig,
  CacheOptions,
  CacheStats,
} from '../types/data';
import type { QueryResult } from '@dashboard/core';

/**
 * Default cache configuration
 */
const DEFAULT_CONFIG: Required<CacheOptions> = {
  defaultTTL: 60000, // 60 seconds
  maxSize: 100, // 100 MB
  maxEntries: 1000,
  evictionPolicy: 'lru',
  enablePersistence: false,
};

/**
 * Query Cache Service
 *
 * Features:
 * - TTL-based expiration
 * - Size-based eviction
 * - LRU/LFU/FIFO eviction policies
 * - Query deduplication
 * - Cache statistics
 * - Optional persistence to localStorage
 *
 * @example
 * ```typescript
 * const cache = new QueryCache();
 *
 * // Fetch with cache
 * const result = await cache.fetchOrCache(
 *   cacheKey,
 *   () => fetch('/api/query').then(r => r.json()),
 *   { ttl: 30000 }
 * );
 * ```
 */
export class QueryCache {
  private cache = new Map<string, CachedQueryResult>();
  private config: Required<CacheOptions>;
  private stats = {
    hits: 0,
    misses: 0,
    evictions: 0,
  };
  private accessTimes = new Map<string, number>();
  private accessCounts = new Map<string, number>();
  private pendingQueries = new Map<string, Promise<QueryResult>>();

  constructor(options: CacheOptions = {}) {
    this.config = { ...DEFAULT_CONFIG, ...options };

    if (this.config.enablePersistence) {
      this.loadFromStorage();
    }
  }

  // ============================================================================
  // Public API
  // ============================================================================

  /**
   * Fetch data or return from cache
   */
  async fetchOrCache(
    keyConfig: CacheKeyConfig,
    fetcher: () => Promise<QueryResult>,
    options?: { ttl?: number }
  ): Promise<QueryResult> {
    const key = this.generateKey(keyConfig);
    const ttl = options?.ttl ?? this.config.defaultTTL;

    // Check cache first
    const cached = this.get(key);
    if (cached) {
      this.stats.hits++;
      this.recordAccess(key);
      return cached.result;
    }

    // Check if query is already in flight (deduplication)
    const pending = this.pendingQueries.get(key);
    if (pending) {
      return pending;
    }

    // Execute query
    this.stats.misses++;
    const promise = this.executeWithDedup(key, fetcher, ttl);

    return promise;
  }

  /**
   * Get cached result
   */
  get(key: string): CachedQueryResult | null {
    const cached = this.cache.get(key);

    if (!cached) {
      return null;
    }

    // Check if expired
    if (this.isExpired(cached)) {
      this.delete(key);
      return null;
    }

    // Update hit count
    cached.hitCount++;

    return cached;
  }

  /**
   * Set cached result
   */
  set(key: string, result: QueryResult, ttl: number, dataSourceId: string): void {
    const size = this.estimateSize(result);

    const cached: CachedQueryResult = {
      key,
      result,
      timestamp: Date.now(),
      ttl,
      hitCount: 0,
      dataSourceId,
      size,
    };

    // Check size limits before adding
    if (this.shouldEvict(size)) {
      this.evict(size);
    }

    this.cache.set(key, cached);
    this.recordAccess(key);

    if (this.config.enablePersistence) {
      this.saveToStorage();
    }
  }

  /**
   * Delete cached result
   */
  delete(key: string): boolean {
    const deleted = this.cache.delete(key);
    this.accessTimes.delete(key);
    this.accessCounts.delete(key);

    if (deleted && this.config.enablePersistence) {
      this.saveToStorage();
    }

    return deleted;
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear();
    this.accessTimes.clear();
    this.accessCounts.clear();
    this.pendingQueries.clear();
    this.stats = { hits: 0, misses: 0, evictions: 0 };

    if (this.config.enablePersistence) {
      localStorage.removeItem('dashboard-query-cache');
    }
  }

  /**
   * Invalidate cache entries by data source
   */
  invalidateByDataSource(dataSourceId: string): number {
    let count = 0;

    for (const [key, cached] of this.cache.entries()) {
      if (cached.dataSourceId === dataSourceId) {
        this.delete(key);
        count++;
      }
    }

    return count;
  }

  /**
   * Invalidate cache entries matching a pattern
   */
  invalidateByPattern(pattern: RegExp): number {
    let count = 0;

    for (const key of this.cache.keys()) {
      if (pattern.test(key)) {
        this.delete(key);
        count++;
      }
    }

    return count;
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats {
    const totalRequests = this.stats.hits + this.stats.misses;
    const hitRate = totalRequests > 0 ? this.stats.hits / totalRequests : 0;
    const missRate = totalRequests > 0 ? this.stats.misses / totalRequests : 0;

    let totalSize = 0;
    let oldestEntry: number | undefined;
    let newestEntry: number | undefined;

    for (const cached of this.cache.values()) {
      totalSize += cached.size;

      if (!oldestEntry || cached.timestamp < oldestEntry) {
        oldestEntry = cached.timestamp;
      }
      if (!newestEntry || cached.timestamp > newestEntry) {
        newestEntry = cached.timestamp;
      }
    }

    return {
      totalEntries: this.cache.size,
      totalSize,
      hitRate,
      missRate,
      evictions: this.stats.evictions,
      oldestEntry,
      newestEntry,
    };
  }

  /**
   * Prune expired entries
   */
  pruneExpired(): number {
    let count = 0;

    for (const [key, cached] of this.cache.entries()) {
      if (this.isExpired(cached)) {
        this.delete(key);
        count++;
      }
    }

    return count;
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * Generate cache key from configuration
   */
  private generateKey(config: CacheKeyConfig): string {
    const parts = [
      config.dataSourceId,
      config.query,
      JSON.stringify(config.filters || []),
      JSON.stringify(config.parameters || {}),
    ];

    // Use a simple hash for shorter keys
    return this.hashString(parts.join('::'));
  }

  /**
   * Simple hash function for strings
   */
  private hashString(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Check if entry is expired
   */
  private isExpired(cached: CachedQueryResult): boolean {
    const age = Date.now() - cached.timestamp;
    return age > cached.ttl;
  }

  /**
   * Estimate size of query result in bytes
   */
  private estimateSize(result: QueryResult): number {
    // Rough estimation based on JSON string length
    const json = JSON.stringify(result);
    return json.length * 2; // Assume 2 bytes per character (UTF-16)
  }

  /**
   * Check if eviction is needed
   */
  private shouldEvict(incomingSize: number): boolean {
    const stats = this.getStats();
    const totalSizeMB = (stats.totalSize + incomingSize) / (1024 * 1024);

    return (
      this.cache.size >= this.config.maxEntries ||
      totalSizeMB > this.config.maxSize
    );
  }

  /**
   * Evict entries based on policy
   */
  private evict(requiredSpace: number): void {
    const { evictionPolicy } = this.config;

    let entries: Array<[string, number]>;

    switch (evictionPolicy) {
      case 'lru':
        // Evict least recently used
        entries = Array.from(this.accessTimes.entries()).sort((a, b) => a[1] - b[1]);
        break;

      case 'lfu':
        // Evict least frequently used
        entries = Array.from(this.accessCounts.entries()).sort((a, b) => a[1] - b[1]);
        break;

      case 'fifo':
        // Evict oldest entry
        entries = Array.from(this.cache.entries())
          .map(([key, cached]) => [key, cached.timestamp] as [string, number])
          .sort((a, b) => a[1] - b[1]);
        break;

      default:
        entries = [];
    }

    // Evict entries until we have enough space
    let freedSpace = 0;
    const targetSpace = requiredSpace * 1.2; // Evict 20% more for headroom

    for (const [key] of entries) {
      if (freedSpace >= targetSpace) break;

      const cached = this.cache.get(key);
      if (cached) {
        freedSpace += cached.size;
        this.delete(key);
        this.stats.evictions++;
      }
    }
  }

  /**
   * Record access for LRU/LFU tracking
   */
  private recordAccess(key: string): void {
    this.accessTimes.set(key, Date.now());
    this.accessCounts.set(key, (this.accessCounts.get(key) || 0) + 1);
  }

  /**
   * Execute query with deduplication
   */
  private async executeWithDedup(
    key: string,
    fetcher: () => Promise<QueryResult>,
    ttl: number
  ): Promise<QueryResult> {
    // Create promise and store it
    const promise = fetcher();
    this.pendingQueries.set(key, promise);

    try {
      const result = await promise;

      // Extract data source ID from result metadata or use default
      const dataSourceId = result.metadata?.source || 'default';

      // Cache the result
      this.set(key, result, ttl, dataSourceId);

      return result;
    } catch (error) {
      // Don't cache errors, let them propagate
      throw error;
    } finally {
      // Remove from pending queries
      this.pendingQueries.delete(key);
    }
  }

  /**
   * Save cache to localStorage
   */
  private saveToStorage(): void {
    try {
      const serialized = Array.from(this.cache.entries());
      localStorage.setItem('dashboard-query-cache', JSON.stringify(serialized));
    } catch (error) {
      console.warn('[QueryCache] Failed to save to storage:', error);
    }
  }

  /**
   * Load cache from localStorage
   */
  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem('dashboard-query-cache');
      if (!stored) return;

      const serialized = JSON.parse(stored) as Array<[string, CachedQueryResult]>;

      // Restore entries that are not expired
      for (const [key, cached] of serialized) {
        if (!this.isExpired(cached)) {
          this.cache.set(key, cached);
        }
      }
    } catch (error) {
      console.warn('[QueryCache] Failed to load from storage:', error);
    }
  }
}

/**
 * Singleton instance
 */
export const queryCache = new QueryCache();
