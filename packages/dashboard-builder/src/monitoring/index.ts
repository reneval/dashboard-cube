/**
 * Performance Monitoring - Central exports
 */

export { PerformanceMonitor, performanceMonitor } from './PerformanceMonitor';
export type {
  PerformanceMetric,
  WidgetPerformanceStats,
  DashboardPerformanceStats,
} from './PerformanceMonitor';

export {
  useWidgetPerformanceMonitoring,
  usePerformanceStats,
  useRenderTime,
  useDataFetchTracking,
} from './usePerformanceMonitoring';
