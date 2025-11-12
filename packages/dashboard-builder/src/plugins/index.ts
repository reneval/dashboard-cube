/**
 * Widget Plugins - Central exports
 */

// Plugin registry
export { WidgetPluginRegistry, widgetPluginRegistry } from './WidgetPluginRegistry';
export type { WidgetPlugin, WidgetPluginMetadata, WidgetRenderer } from './WidgetPluginRegistry';

// Metadata registry
export { WidgetMetadataRegistry, widgetMetadataRegistry } from './WidgetMetadata';
export type {
  WidgetConfigMetadata,
  SectionMetadata,
  FieldMetadata,
  FieldControlType,
  FieldSourceType,
} from './WidgetMetadata';

// Built-in renderers
export { LineChartRenderer } from './renderers/LineChartRenderer';

// Default plugins
export { registerDefaultWidgets } from './defaultPlugins';

// Auto-register default widgets
import { registerDefaultWidgets } from './defaultPlugins';
registerDefaultWidgets();
