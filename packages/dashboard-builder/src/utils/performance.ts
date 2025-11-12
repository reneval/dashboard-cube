/**
 * Performance Utilities
 *
 * Collection of utilities for optimizing application performance:
 * - Debouncing and throttling
 * - Memoization
 * - Lazy loading
 * - Virtual scrolling helpers
 */

/**
 * Debounce function calls to reduce frequency
 * Useful for search inputs, window resize handlers, etc.
 *
 * @param func - Function to debounce
 * @param wait - Milliseconds to wait
 * @returns Debounced function
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      func(...args);
    };

    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(later, wait);
  };
}

/**
 * Throttle function calls to limit execution frequency
 * Useful for scroll handlers, animation callbacks, etc.
 *
 * @param func - Function to throttle
 * @param limit - Minimum time between executions (ms)
 * @returns Throttled function
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;

  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

/**
 * Memoize expensive function results
 * Caches results based on argument serialization
 *
 * @param func - Function to memoize
 * @param keyFn - Optional custom key function
 * @returns Memoized function
 */
export function memoize<T extends (...args: any[]) => any>(
  func: T,
  keyFn?: (...args: Parameters<T>) => string
): T {
  const cache = new Map<string, ReturnType<T>>();

  return ((...args: Parameters<T>) => {
    const key = keyFn ? keyFn(...args) : JSON.stringify(args);

    if (cache.has(key)) {
      return cache.get(key)!;
    }

    const result = func(...args);
    cache.set(key, result);
    return result;
  }) as T;
}

/**
 * Create a cache with TTL (Time To Live)
 * Automatically expires cache entries after specified duration
 *
 * @param ttl - Time to live in milliseconds
 * @returns Cache instance
 */
export function createTTLCache<K, V>(ttl: number) {
  const cache = new Map<K, { value: V; expires: number }>();

  return {
    get(key: K): V | undefined {
      const entry = cache.get(key);
      if (!entry) return undefined;

      if (Date.now() > entry.expires) {
        cache.delete(key);
        return undefined;
      }

      return entry.value;
    },

    set(key: K, value: V): void {
      cache.set(key, {
        value,
        expires: Date.now() + ttl,
      });
    },

    has(key: K): boolean {
      return this.get(key) !== undefined;
    },

    delete(key: K): boolean {
      return cache.delete(key);
    },

    clear(): void {
      cache.clear();
    },

    size(): number {
      // Clean up expired entries
      for (const [key, entry] of cache.entries()) {
        if (Date.now() > entry.expires) {
          cache.delete(key);
        }
      }
      return cache.size;
    },
  };
}

/**
 * Lazy load a module dynamically
 * Useful for code splitting and reducing initial bundle size
 *
 * @param importFn - Dynamic import function
 * @returns Promise that resolves to module
 */
export async function lazyLoad<T>(importFn: () => Promise<T>): Promise<T> {
  try {
    return await importFn();
  } catch (error) {
    console.error('Failed to lazy load module:', error);
    throw error;
  }
}

/**
 * Batch multiple function calls into a single execution
 * Useful for reducing render cycles and API calls
 *
 * @param func - Function to batch
 * @param wait - Time to wait for batching (ms)
 * @returns Batched function
 */
export function batchCalls<T>(
  func: (items: T[]) => void,
  wait: number = 100
): (item: T) => void {
  let batch: T[] = [];
  let timeout: ReturnType<typeof setTimeout> | null = null;

  return (item: T) => {
    batch.push(item);

    if (timeout) {
      clearTimeout(timeout);
    }

    timeout = setTimeout(() => {
      func([...batch]);
      batch = [];
      timeout = null;
    }, wait);
  };
}

/**
 * Request Idle Callback wrapper with fallback
 * Schedules work during browser idle time
 *
 * @param callback - Function to execute during idle time
 * @param options - Idle options
 */
export function scheduleIdleTask(
  callback: () => void,
  options?: { timeout?: number }
): void {
  if ('requestIdleCallback' in window) {
    requestIdleCallback(callback, options);
  } else {
    // Fallback for browsers without requestIdleCallback
    setTimeout(callback, 1);
  }
}

/**
 * Measure and log performance metrics
 * Useful for identifying performance bottlenecks
 *
 * @param name - Metric name
 * @param fn - Function to measure
 * @returns Result of function
 */
export async function measurePerformance<T>(
  name: string,
  fn: () => T | Promise<T>
): Promise<T> {
  const startTime = performance.now();

  try {
    const result = await fn();
    const endTime = performance.now();
    const duration = endTime - startTime;

    if (process.env.NODE_ENV === 'development') {
      console.log(`[Performance] ${name}: ${duration.toFixed(2)}ms`);
    }

    // Send to analytics in production
    if (process.env.NODE_ENV === 'production') {
      // analytics.track('performance', { name, duration });
    }

    return result;
  } catch (error) {
    const endTime = performance.now();
    const duration = endTime - startTime;

    console.error(`[Performance] ${name} failed after ${duration.toFixed(2)}ms`, error);
    throw error;
  }
}

/**
 * Optimize array operations for large datasets
 * Uses binary search for sorted arrays
 *
 * @param arr - Sorted array
 * @param target - Value to find
 * @param compareFn - Compare function
 * @returns Index of target or -1
 */
export function binarySearch<T>(
  arr: T[],
  target: T,
  compareFn: (a: T, b: T) => number
): number {
  let left = 0;
  let right = arr.length - 1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const comparison = compareFn(arr[mid], target);

    if (comparison === 0) {
      return mid;
    } else if (comparison < 0) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }

  return -1;
}

/**
 * Chunk large array into smaller chunks for processing
 * Prevents blocking the main thread
 *
 * @param array - Array to chunk
 * @param chunkSize - Size of each chunk
 * @returns Array of chunks
 */
export function chunkArray<T>(array: T[], chunkSize: number): T[][] {
  const chunks: T[][] = [];

  for (let i = 0; i < array.length; i += chunkSize) {
    chunks.push(array.slice(i, i + chunkSize));
  }

  return chunks;
}

/**
 * Process large dataset in chunks to avoid blocking
 * Uses requestAnimationFrame for smooth processing
 *
 * @param items - Items to process
 * @param processItem - Function to process each item
 * @param chunkSize - Items per chunk
 * @returns Promise that resolves when complete
 */
export async function processInChunks<T>(
  items: T[],
  processItem: (item: T, index: number) => void,
  chunkSize: number = 100
): Promise<void> {
  const chunks = chunkArray(items, chunkSize);

  for (let i = 0; i < chunks.length; i++) {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        const chunk = chunks[i];
        const startIndex = i * chunkSize;

        chunk.forEach((item, idx) => {
          processItem(item, startIndex + idx);
        });

        resolve();
      });
    });
  }
}

/**
 * Deep clone object efficiently
 * Uses structuredClone when available
 *
 * @param obj - Object to clone
 * @returns Cloned object
 */
export function deepClone<T>(obj: T): T {
  if (typeof structuredClone !== 'undefined') {
    return structuredClone(obj);
  }

  // Fallback for older browsers
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Virtual scrolling helper
 * Calculates visible items for large lists
 *
 * @param scrollTop - Current scroll position
 * @param itemHeight - Height of each item
 * @param containerHeight - Height of container
 * @param totalItems - Total number of items
 * @returns Visible range and padding
 */
export function calculateVirtualScrolling(
  scrollTop: number,
  itemHeight: number,
  containerHeight: number,
  totalItems: number
): {
  startIndex: number;
  endIndex: number;
  offsetY: number;
  visibleItems: number;
} {
  const startIndex = Math.floor(scrollTop / itemHeight);
  const visibleItems = Math.ceil(containerHeight / itemHeight);
  const endIndex = Math.min(startIndex + visibleItems + 1, totalItems);
  const offsetY = startIndex * itemHeight;

  return {
    startIndex,
    endIndex,
    offsetY,
    visibleItems,
  };
}

/**
 * Image lazy loading utility
 * Loads images only when they enter viewport
 *
 * @param src - Image source URL
 * @param placeholder - Placeholder image URL
 * @returns Object with loading state and image URL
 */
export function useLazyImage(src: string, placeholder?: string) {
  let isLoaded = false;
  let currentSrc = placeholder || src;

  const load = () => {
    if (isLoaded) return;

    const img = new Image();
    img.src = src;

    img.onload = () => {
      isLoaded = true;
      currentSrc = src;
    };

    img.onerror = () => {
      console.error(`Failed to load image: ${src}`);
    };
  };

  return { src: currentSrc, load, isLoaded };
}

/**
 * Performance monitor for React components
 * Tracks render count and duration
 */
export class PerformanceMonitor {
  private metrics = new Map<string, { count: number; totalTime: number }>();

  track(componentName: string, renderTime: number): void {
    const existing = this.metrics.get(componentName) || { count: 0, totalTime: 0 };

    this.metrics.set(componentName, {
      count: existing.count + 1,
      totalTime: existing.totalTime + renderTime,
    });
  }

  getReport(): Record<string, { count: number; avgTime: number }> {
    const report: Record<string, { count: number; avgTime: number }> = {};

    for (const [name, metrics] of this.metrics.entries()) {
      report[name] = {
        count: metrics.count,
        avgTime: metrics.totalTime / metrics.count,
      };
    }

    return report;
  }

  reset(): void {
    this.metrics.clear();
  }
}

export const performanceMonitor = new PerformanceMonitor();
