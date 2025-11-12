/**
 * Performance Monitoring
 *
 * Utilities for monitoring dashboard and widget performance
 */

// ============================================================================
// Types
// ============================================================================

export interface PerformanceMetric {
  name: string;
  value: number;
  unit: 'ms' | 'bytes' | 'count';
  timestamp: number;
  tags?: Record<string, string>;
}

export interface WidgetPerformanceStats {
  widgetId: string;
  widgetType: string;
  renderTime: number;
  dataFetchTime: number;
  totalTime: number;
  cacheHit: boolean;
  dataSize: number;
  timestamp: number;
}

export interface DashboardPerformanceStats {
  dashboardId: string;
  totalWidgets: number;
  renderTime: number;
  avgWidgetRenderTime: number;
  cacheHitRate: number;
  totalDataSize: number;
  timestamp: number;
}

// ============================================================================
// Performance Monitor
// ============================================================================

/**
 * Performance Monitor
 *
 * Tracks and reports performance metrics for dashboards and widgets
 */
export class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private widgetStats = new Map<string, WidgetPerformanceStats>();
  private dashboardStats = new Map<string, DashboardPerformanceStats>();
  private maxMetrics = 1000; // Keep last 1000 metrics

  /**
   * Record a performance metric
   */
  record(metric: PerformanceMetric): void {
    this.metrics.push(metric);

    // Trim if exceeded max
    if (this.metrics.length > this.maxMetrics) {
      this.metrics = this.metrics.slice(-this.maxMetrics);
    }
  }

  /**
   * Record widget performance
   */
  recordWidgetPerformance(stats: WidgetPerformanceStats): void {
    this.widgetStats.set(stats.widgetId, stats);

    this.record({
      name: 'widget.render',
      value: stats.renderTime,
      unit: 'ms',
      timestamp: stats.timestamp,
      tags: {
        widgetId: stats.widgetId,
        widgetType: stats.widgetType,
        cacheHit: String(stats.cacheHit),
      },
    });

    this.record({
      name: 'widget.dataFetch',
      value: stats.dataFetchTime,
      unit: 'ms',
      timestamp: stats.timestamp,
      tags: {
        widgetId: stats.widgetId,
        cacheHit: String(stats.cacheHit),
      },
    });
  }

  /**
   * Record dashboard performance
   */
  recordDashboardPerformance(stats: DashboardPerformanceStats): void {
    this.dashboardStats.set(stats.dashboardId, stats);

    this.record({
      name: 'dashboard.render',
      value: stats.renderTime,
      unit: 'ms',
      timestamp: stats.timestamp,
      tags: {
        dashboardId: stats.dashboardId,
        widgetCount: String(stats.totalWidgets),
      },
    });
  }

  /**
   * Get widget stats
   */
  getWidgetStats(widgetId: string): WidgetPerformanceStats | null {
    return this.widgetStats.get(widgetId) || null;
  }

  /**
   * Get dashboard stats
   */
  getDashboardStats(dashboardId: string): DashboardPerformanceStats | null {
    return this.dashboardStats.get(dashboardId) || null;
  }

  /**
   * Get all metrics
   */
  getMetrics(filter?: {
    name?: string;
    since?: number;
    tags?: Record<string, string>;
  }): PerformanceMetric[] {
    let filtered = this.metrics;

    if (filter?.name) {
      filtered = filtered.filter((m) => m.name === filter.name);
    }

    if (filter?.since) {
      filtered = filtered.filter((m) => m.timestamp >= filter.since);
    }

    if (filter?.tags) {
      filtered = filtered.filter((m) => {
        if (!m.tags) return false;
        return Object.entries(filter.tags!).every(
          ([key, value]) => m.tags![key] === value
        );
      });
    }

    return filtered;
  }

  /**
   * Get performance summary
   */
  getSummary(timeWindow?: number): {
    avgRenderTime: number;
    p50RenderTime: number;
    p95RenderTime: number;
    p99RenderTime: number;
    cacheHitRate: number;
    totalRequests: number;
  } {
    const since = timeWindow ? Date.now() - timeWindow : 0;
    const renderMetrics = this.getMetrics({
      name: 'widget.render',
      since,
    });

    const dataFetchMetrics = this.getMetrics({
      name: 'widget.dataFetch',
      since,
    });

    // Calculate render time stats
    const renderTimes = renderMetrics.map((m) => m.value).sort((a, b) => a - b);
    const avgRenderTime =
      renderTimes.length > 0
        ? renderTimes.reduce((sum, t) => sum + t, 0) / renderTimes.length
        : 0;

    const p50 = percentile(renderTimes, 50);
    const p95 = percentile(renderTimes, 95);
    const p99 = percentile(renderTimes, 99);

    // Calculate cache hit rate
    const cacheHits = dataFetchMetrics.filter(
      (m) => m.tags?.cacheHit === 'true'
    ).length;
    const cacheHitRate =
      dataFetchMetrics.length > 0 ? cacheHits / dataFetchMetrics.length : 0;

    return {
      avgRenderTime,
      p50RenderTime: p50,
      p95RenderTime: p95,
      p99RenderTime: p99,
      cacheHitRate,
      totalRequests: dataFetchMetrics.length,
    };
  }

  /**
   * Clear all metrics
   */
  clear(): void {
    this.metrics = [];
    this.widgetStats.clear();
    this.dashboardStats.clear();
  }

  /**
   * Export metrics (for external monitoring systems)
   */
  export(): {
    metrics: PerformanceMetric[];
    widgetStats: WidgetPerformanceStats[];
    dashboardStats: DashboardPerformanceStats[];
  } {
    return {
      metrics: [...this.metrics],
      widgetStats: Array.from(this.widgetStats.values()),
      dashboardStats: Array.from(this.dashboardStats.values()),
    };
  }
}

/**
 * Calculate percentile
 */
function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;

  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.ceil((p / 100) * sorted.length) - 1;

  return sorted[Math.max(0, index)];
}

/**
 * Singleton instance
 */
export const performanceMonitor = new PerformanceMonitor();
