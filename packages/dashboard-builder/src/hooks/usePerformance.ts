/**
 * Performance-related React hooks
 * Provides optimized ways to handle common performance scenarios
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { debounce, throttle, createTTLCache } from '../utils/performance';

/**
 * Hook for debounced values
 * Updates value only after specified delay
 *
 * @param value - Value to debounce
 * @param delay - Debounce delay in ms
 * @returns Debounced value
 */
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

/**
 * Hook for debounced callbacks
 * Returns a memoized debounced function
 *
 * @param callback - Function to debounce
 * @param delay - Debounce delay in ms
 * @returns Debounced callback
 */
export function useDebouncedCallback<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): (...args: Parameters<T>) => void {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  return useMemo(
    () =>
      debounce((...args: Parameters<T>) => {
        callbackRef.current(...args);
      }, delay),
    [delay]
  );
}

/**
 * Hook for throttled callbacks
 * Limits callback execution frequency
 *
 * @param callback - Function to throttle
 * @param limit - Minimum time between executions
 * @returns Throttled callback
 */
export function useThrottledCallback<T extends (...args: any[]) => any>(
  callback: T,
  limit: number
): (...args: Parameters<T>) => void {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  return useMemo(
    () =>
      throttle((...args: Parameters<T>) => {
        callbackRef.current(...args);
      }, limit),
    [limit]
  );
}

/**
 * Hook for lazy loading modules
 * Loads module only when needed
 *
 * @param importFn - Dynamic import function
 * @returns Module, loading state, and error
 */
export function useLazyLoad<T>(importFn: () => Promise<T>) {
  const [module, setModule] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    if (module) return; // Already loaded

    setLoading(true);
    setError(null);

    try {
      const loadedModule = await importFn();
      setModule(loadedModule);
    } catch (err) {
      setError(err as Error);
      console.error('Failed to load module:', err);
    } finally {
      setLoading(false);
    }
  }, [importFn, module]);

  return { module, loading, error, load };
}

/**
 * Hook for intersection observer
 * Detects when element enters/exits viewport
 *
 * @param options - IntersectionObserver options
 * @returns Ref and isIntersecting state
 */
export function useIntersectionObserver(
  options?: IntersectionObserverInit
): [React.RefObject<HTMLElement | null>, boolean] {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsIntersecting(entry.isIntersecting);
      },
      options
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [options]);

  return [ref, isIntersecting];
}

/**
 * Hook for lazy loading images
 * Loads image only when it enters viewport
 *
 * @param src - Image source URL
 * @param placeholder - Placeholder image URL
 * @returns Image source and loading state
 */
export function useLazyImage(src: string, placeholder?: string) {
  const [imageSrc, setImageSrc] = useState(placeholder || '');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [ref, isIntersecting] = useIntersectionObserver({
    rootMargin: '50px',
  });

  useEffect(() => {
    if (!isIntersecting) return;

    setIsLoading(true);
    const img = new Image();
    img.src = src;

    img.onload = () => {
      setImageSrc(src);
      setIsLoading(false);
    };

    img.onerror = () => {
      setError(new Error(`Failed to load image: ${src}`));
      setIsLoading(false);
    };
  }, [src, isIntersecting]);

  return { ref, src: imageSrc, isLoading, error };
}

/**
 * Hook for virtual scrolling
 * Optimizes rendering of large lists
 *
 * @param itemCount - Total number of items
 * @param itemHeight - Height of each item
 * @param containerHeight - Height of container
 * @returns Visible range and scroll handler
 */
export function useVirtualScroll(
  itemCount: number,
  itemHeight: number,
  containerHeight: number
) {
  const [scrollTop, setScrollTop] = useState(0);

  const startIndex = Math.floor(scrollTop / itemHeight);
  const endIndex = Math.min(
    startIndex + Math.ceil(containerHeight / itemHeight) + 1,
    itemCount
  );

  const offsetY = startIndex * itemHeight;
  const totalHeight = itemCount * itemHeight;

  const handleScroll = useThrottledCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, 50);

  return {
    visibleRange: { start: startIndex, end: endIndex },
    offsetY,
    totalHeight,
    handleScroll,
  };
}

/**
 * Hook for measuring component render performance
 * Logs render count and duration
 *
 * @param componentName - Name of component
 */
export function useRenderPerformance(componentName: string): void {
  const renderCount = useRef(0);
  const renderStart = useRef(performance.now());

  useEffect(() => {
    renderCount.current += 1;
    const duration = performance.now() - renderStart.current;

    if (process.env.NODE_ENV === 'development') {
      console.log(
        `[Render] ${componentName} #${renderCount.current}: ${duration.toFixed(2)}ms`
      );
    }

    renderStart.current = performance.now();
  });
}

/**
 * Hook for caching expensive computations with TTL
 * Automatically invalidates cache after specified time
 *
 * @param key - Cache key
 * @param computeFn - Function to compute value
 * @param ttl - Time to live in ms
 * @returns Cached value
 */
export function useCachedValue<T>(
  key: string,
  computeFn: () => T,
  ttl: number = 5000
): T {
  const cache = useMemo(() => createTTLCache<string, T>(ttl), [ttl]);

  return useMemo(() => {
    const cached = cache.get(key);
    if (cached !== undefined) {
      return cached;
    }

    const value = computeFn();
    cache.set(key, value);
    return value;
  }, [key, computeFn, cache]);
}

/**
 * Hook for batching state updates
 * Collects multiple updates and applies them together
 *
 * @param initialState - Initial state
 * @param batchDelay - Delay before applying batch (ms)
 * @returns State, setState, and flush function
 */
export function useBatchedState<T>(
  initialState: T,
  batchDelay: number = 100
): [T, (updater: Partial<T>) => void, () => void] {
  const [state, setState] = useState<T>(initialState);
  const batchRef = useRef<Partial<T>>({});
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(() => {
    if (Object.keys(batchRef.current).length > 0) {
      setState((prev) => ({ ...prev, ...batchRef.current }));
      batchRef.current = {};
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const setBatchedState = useCallback(
    (updater: Partial<T>) => {
      batchRef.current = { ...batchRef.current, ...updater };

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(flush, batchDelay);
    },
    [batchDelay, flush]
  );

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return [state, setBatchedState, flush];
}

/**
 * Hook for monitoring component lifecycle performance
 * Tracks mount, update, and unmount times
 *
 * @param componentName - Name of component
 * @returns Lifecycle metrics
 */
export function useLifecyclePerformance(componentName: string) {
  const mountTime = useRef<number>(0);
  const updateCount = useRef<number>(0);
  const lastUpdateTime = useRef<number>(0);

  useEffect(() => {
    // Component mounted
    mountTime.current = performance.now();

    if (process.env.NODE_ENV === 'development') {
      console.log(`[Lifecycle] ${componentName} mounted`);
    }

    return () => {
      // Component unmounted
      const lifetime = performance.now() - mountTime.current;

      if (process.env.NODE_ENV === 'development') {
        console.log(
          `[Lifecycle] ${componentName} unmounted after ${lifetime.toFixed(2)}ms ` +
            `(${updateCount.current} updates)`
        );
      }
    };
  }, [componentName]);

  useEffect(() => {
    // Component updated
    updateCount.current += 1;
    const timeSinceLastUpdate = performance.now() - lastUpdateTime.current;
    lastUpdateTime.current = performance.now();

    if (process.env.NODE_ENV === 'development' && updateCount.current > 1) {
      console.log(
        `[Lifecycle] ${componentName} update #${updateCount.current} ` +
          `(${timeSinceLastUpdate.toFixed(2)}ms since last)`
      );
    }
  });

  return {
    updateCount: updateCount.current,
    mountTime: mountTime.current,
  };
}

/**
 * Hook for prefetching data on hover
 * Loads data before user clicks
 *
 * @param fetchFn - Function to fetch data
 * @returns Hover handlers and data
 */
export function usePrefetch<T>(fetchFn: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [isPrefetching, setIsPrefetching] = useState(false);
  const prefetchedRef = useRef(false);

  const handleMouseEnter = useCallback(async () => {
    if (prefetchedRef.current || isPrefetching) return;

    setIsPrefetching(true);
    prefetchedRef.current = true;

    try {
      const result = await fetchFn();
      setData(result);
    } catch (error) {
      console.error('Prefetch failed:', error);
    } finally {
      setIsPrefetching(false);
    }
  }, [fetchFn, isPrefetching]);

  return {
    data,
    isPrefetching,
    onMouseEnter: handleMouseEnter,
  };
}
