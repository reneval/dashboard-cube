/**
 * Performance Monitoring Hooks
 *
 * React hooks for monitoring widget and dashboard performance
 */

import { useEffect, useRef, useState } from 'react';
import { performanceMonitor } from './PerformanceMonitor';
import type { WidgetPerformanceStats } from './PerformanceMonitor';

/**
 * Hook to monitor widget render performance
 *
 * @example
 * ```typescript
 * const MyWidget = ({ widget }) => {
 *   useWidgetPerformanceMonitoring(widget.id, widget.type);
 *
 *   return <div>Widget content</div>;
 * };
 * ```
 */
export function useWidgetPerformanceMonitoring(
  widgetId: string,
  widgetType: string
): void {
  const mountTime = useRef(Date.now());
  const renderTime = useRef(0);

  useEffect(() => {
    // Record mount time
    const mountDuration = Date.now() - mountTime.current;
    renderTime.current = mountDuration;

    return () => {
      // Record final stats on unmount
      const stats: Omit<WidgetPerformanceStats, 'dataFetchTime' | 'cacheHit' | 'dataSize'> & {
        dataFetchTime?: number;
        cacheHit?: boolean;
        dataSize?: number;
      } = {
        widgetId,
        widgetType,
        renderTime: renderTime.current,
        totalTime: Date.now() - mountTime.current,
        timestamp: Date.now(),
      };

      // These would be set by the WidgetEngine when data is fetched
      // For now, use defaults
      performanceMonitor.recordWidgetPerformance({
        ...stats,
        dataFetchTime: stats.dataFetchTime || 0,
        cacheHit: stats.cacheHit || false,
        dataSize: stats.dataSize || 0,
      });
    };
  }, [widgetId, widgetType]);
}

/**
 * Hook to get performance stats
 *
 * @example
 * ```typescript
 * const MyDashboard = () => {
 *   const stats = usePerformanceStats();
 *
 *   return (
 *     <div>
 *       <p>Avg Render Time: {stats.avgRenderTime}ms</p>
 *       <p>Cache Hit Rate: {(stats.cacheHitRate * 100).toFixed(1)}%</p>
 *     </div>
 *   );
 * };
 * ```
 */
export function usePerformanceStats(timeWindow?: number) {
  const [stats, setStats] = useState(() =>
    performanceMonitor.getSummary(timeWindow)
  );

  useEffect(() => {
    // Update stats every 5 seconds
    const interval = setInterval(() => {
      setStats(performanceMonitor.getSummary(timeWindow));
    }, 5000);

    return () => clearInterval(interval);
  }, [timeWindow]);

  return stats;
}

/**
 * Hook to measure component render time
 *
 * @example
 * ```typescript
 * const MyComponent = () => {
 *   const renderTime = useRenderTime('MyComponent');
 *
 *   console.log(`Rendered in ${renderTime}ms`);
 *
 *   return <div>Content</div>;
 * };
 * ```
 */
export function useRenderTime(componentName: string): number {
  const [renderTime, setRenderTime] = useState(0);
  const startTime = useRef(Date.now());

  useEffect(() => {
    const time = Date.now() - startTime.current;
    setRenderTime(time);

    performanceMonitor.record({
      name: `component.render.${componentName}`,
      value: time,
      unit: 'ms',
      timestamp: Date.now(),
    });

    // Reset for next render
    startTime.current = Date.now();
  });

  return renderTime;
}

/**
 * Hook to track data fetch performance
 *
 * @example
 * ```typescript
 * const MyWidget = () => {
 *   const trackFetch = useDataFetchTracking(widget.id);
 *
 *   const fetchData = async () => {
 *     const tracker = trackFetch.start();
 *     const data = await api.getData();
 *     tracker.end(data, cacheHit);
 *     return data;
 *   };
 * };
 * ```
 */
export function useDataFetchTracking(widgetId: string) {
  return {
    start: () => {
      const startTime = Date.now();

      return {
        end: (data: any, cacheHit: boolean) => {
          const duration = Date.now() - startTime;
          const dataSize = JSON.stringify(data).length;

          performanceMonitor.record({
            name: 'data.fetch',
            value: duration,
            unit: 'ms',
            timestamp: Date.now(),
            tags: {
              widgetId,
              cacheHit: String(cacheHit),
              dataSize: String(dataSize),
            },
          });

          return duration;
        },
      };
    },
  };
}
