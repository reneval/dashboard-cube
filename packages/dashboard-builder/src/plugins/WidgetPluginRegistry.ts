/**
 * Widget Plugin Registry
 *
 * Central registry for widget renderers and metadata
 */

import type { Widget, ChartType, WidgetType } from '../types/widgets';
import type { WidgetRendererProps } from '../engine';

// ============================================================================
// Types
// ============================================================================

/**
 * Widget renderer component
 */
export type WidgetRenderer = React.ComponentType<WidgetRendererProps>;

/**
 * Widget plugin metadata
 */
export interface WidgetPluginMetadata {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  category?: string;
  tags?: string[];
}

/**
 * Widget plugin definition
 */
export interface WidgetPlugin {
  /** Unique plugin ID */
  id: string;

  /** Widget type this plugin handles */
  widgetType: WidgetType;

  /** Chart type (for chart widgets) */
  chartType?: ChartType;

  /** Plugin metadata */
  metadata: WidgetPluginMetadata;

  /** Renderer component */
  renderer: WidgetRenderer;

  /** Can this plugin handle the widget? */
  canHandle?: (widget: Widget) => boolean;

  /** Priority (higher = preferred when multiple plugins match) */
  priority?: number;
}

// ============================================================================
// Widget Plugin Registry
// ============================================================================

/**
 * Widget Plugin Registry
 *
 * Manages widget renderers and provides automatic resolution
 *
 * @example
 * ```typescript
 * // Register a plugin
 * widgetPluginRegistry.register({
 *   id: 'line-chart',
 *   widgetType: 'chart',
 *   chartType: 'line',
 *   metadata: { name: 'Line Chart', category: 'Charts' },
 *   renderer: LineChartRenderer
 * });
 *
 * // Resolve renderer for widget
 * const renderer = widgetPluginRegistry.resolve(widget);
 * ```
 */
export class WidgetPluginRegistry {
  private plugins = new Map<string, WidgetPlugin>();

  /**
   * Register a widget plugin
   */
  register(plugin: WidgetPlugin): void {
    if (this.plugins.has(plugin.id)) {
      console.warn(`[WidgetPluginRegistry] Plugin "${plugin.id}" already registered. Overwriting.`);
    }

    this.plugins.set(plugin.id, plugin);
  }

  /**
   * Unregister a widget plugin
   */
  unregister(pluginId: string): boolean {
    return this.plugins.delete(pluginId);
  }

  /**
   * Resolve renderer for a widget
   */
  resolve(widget: Widget): WidgetRenderer | null {
    // Find all matching plugins
    const matches: Array<{ plugin: WidgetPlugin; priority: number }> = [];

    for (const plugin of this.plugins.values()) {
      // Check widget type
      if (plugin.widgetType !== widget.type) {
        continue;
      }

      // For chart widgets, check chart type
      if (widget.type === 'chart' && plugin.chartType) {
        if (widget.visualization.chartType !== plugin.chartType) {
          continue;
        }
      }

      // Check custom canHandle function
      if (plugin.canHandle && !plugin.canHandle(widget)) {
        continue;
      }

      matches.push({
        plugin,
        priority: plugin.priority || 0,
      });
    }

    // No matches
    if (matches.length === 0) {
      return null;
    }

    // Sort by priority (descending)
    matches.sort((a, b) => b.priority - a.priority);

    // Return highest priority renderer
    return matches[0].plugin.renderer;
  }

  /**
   * Get plugin by ID
   */
  getById(pluginId: string): WidgetPlugin | null {
    return this.plugins.get(pluginId) || null;
  }

  /**
   * Get all plugins
   */
  getAll(): WidgetPlugin[] {
    return Array.from(this.plugins.values());
  }

  /**
   * Get plugins by widget type
   */
  getByWidgetType(widgetType: WidgetType): WidgetPlugin[] {
    return Array.from(this.plugins.values()).filter(
      (p) => p.widgetType === widgetType
    );
  }

  /**
   * Get plugins by category
   */
  getByCategory(category: string): WidgetPlugin[] {
    return Array.from(this.plugins.values()).filter(
      (p) => p.metadata.category === category
    );
  }

  /**
   * Search plugins by name or tags
   */
  search(query: string): WidgetPlugin[] {
    const lowerQuery = query.toLowerCase();

    return Array.from(this.plugins.values()).filter((plugin) => {
      // Search in name
      if (plugin.metadata.name.toLowerCase().includes(lowerQuery)) {
        return true;
      }

      // Search in description
      if (plugin.metadata.description?.toLowerCase().includes(lowerQuery)) {
        return true;
      }

      // Search in tags
      if (plugin.metadata.tags?.some((tag) => tag.toLowerCase().includes(lowerQuery))) {
        return true;
      }

      return false;
    });
  }

  /**
   * Clear all plugins
   */
  clear(): void {
    this.plugins.clear();
  }

  /**
   * Get registry statistics
   */
  getStats() {
    const byType: Record<string, number> = {};
    const byCategory: Record<string, number> = {};

    for (const plugin of this.plugins.values()) {
      byType[plugin.widgetType] = (byType[plugin.widgetType] || 0) + 1;

      if (plugin.metadata.category) {
        byCategory[plugin.metadata.category] =
          (byCategory[plugin.metadata.category] || 0) + 1;
      }
    }

    return {
      totalPlugins: this.plugins.size,
      byType,
      byCategory,
    };
  }
}

/**
 * Singleton instance
 */
export const widgetPluginRegistry = new WidgetPluginRegistry();
