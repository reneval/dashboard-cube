/**
 * Dashboard Builder Package Exports
 *
 * Main entry point for @dashboard/dashboard-builder package
 */

// ============================================================================
// Modern Architecture (v2) - Recommended for new code
// ============================================================================

// Types - Type-safe widget definitions with discriminated unions
export * from './types';

// Data Layer - Query cache and data providers
export * from './data';

// Widget Engine - Modern functional component-based widget rendering
export * from './engine';

// Interactions - Scoped event bus and interaction handlers
export * from './interactions';

// Plugins - Widget plugin registry and metadata
export * from './plugins';

// Monitoring - Performance monitoring and metrics
export * from './monitoring';

// Configuration - Environment validation and configuration
export * from './config/environment';

// ============================================================================
// Legacy Components (v1) - Maintained for backward compatibility
// ============================================================================

// Components
export { DashboardCanvas } from './components/canvas/DashboardCanvas';
export { WidgetPalette } from './components/sidebar/WidgetPalette';
export { DashboardToolbar } from './components/toolbar/DashboardToolbar';
export { FilterBuilder } from './components/filters/FilterBuilder';
export { TemplateBrowser } from './components/templates/TemplateBrowser';

// Dashboard Management
export { DashboardList, DashboardPicker, CreateDashboardModal } from './components/dashboard';

// Widget Configuration
export { WidgetConfigModal, WidgetPreview } from './components/config';
export * from './components/config/sections';
export * from './components/config/shared';
export { GeneratedConfigFields } from './components/config/auto/GeneratedConfigFields';

// Legacy Widgets (use WidgetEngine from './engine' instead)
export { SecureWidget } from './components/widgets/SecureWidget';
export { MetricCard, MetricGrid } from './components/widgets/MetricCard';
export { DataTable } from './components/widgets/DataTable';
export { WidgetEngine as LegacyWidgetEngine } from './components/widgets/WidgetEngine'; // Aliased to avoid conflict

// Error Boundaries
export { ErrorBoundary, WidgetErrorBoundary } from './components/error/ErrorBoundary';

// Stores
export { useDashboardStore } from './stores/dashboardStore';
export { useDataContextStore } from './stores/dataContextStore';

// Services
export { TemplateService } from './services/templateService';
export * from './services/dashboardService';
export { widgetEventBus as legacyWidgetEventBus } from './services/widgets/eventBus'; // Aliased - use eventBusManager instead
export { registerDefaultDataProviders, registerDefaultWidgetPlugins } from './services/widgets/defaultRegistry';
export * from './services/widgets/types';
export * from './services/widgets/configMeta';

// Adapters
export { ChartAdapter } from './adapters/ChartAdapter';
export { EChartsAdapter } from './adapters/EChartsAdapter';

// Hooks
export {
  useDebounce,
  useDebouncedCallback,
  useThrottledCallback,
  useLazyLoad,
  useIntersectionObserver,
  useLazyImage,
  useVirtualScroll,
  useRenderPerformance,
  useCachedValue,
  useBatchedState,
  useLifecyclePerformance,
  usePrefetch
} from './hooks/usePerformance';

// Utils
export {
  debounce,
  throttle,
  memoize,
  createTTLCache,
  batchCalls,
  scheduleIdleTask,
  binarySearch,
  chunkArray,
  deepClone,
  calculateVirtualScrolling,
  performanceMonitor
} from './utils/performance';
