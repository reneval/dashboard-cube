import type { Widget, QueryResult } from '@dashboard/core';
import type {
  WidgetPlugin,
  VisualizationPlugin,
  DataProvider,
  WidgetRenderer,
} from './types';

// Internal registries
const widgetPlugins = new Map<string, WidgetPlugin>();
const visualizationPlugins = new Map<string, VisualizationPlugin>();
const dataProviders: DataProvider[] = [];

// ---- Widget Plugins ----
export function registerWidgetPlugin(plugin: WidgetPlugin): void {
  widgetPlugins.set(plugin.id, plugin);
}

export function getWidgetPluginByKind(kind: string): WidgetPlugin | undefined {
  for (const plugin of widgetPlugins.values()) {
    if (plugin.kind === kind) return plugin;
  }
  return undefined;
}

export function listWidgetPlugins(): WidgetPlugin[] {
  return Array.from(widgetPlugins.values());
}

// ---- Visualization Plugins ----
export function registerVisualizationPlugin(plugin: VisualizationPlugin): void {
  visualizationPlugins.set(plugin.id, plugin);
}

export function getVisualizationPlugin(id: string): VisualizationPlugin | undefined {
  return visualizationPlugins.get(id);
}

export function listVisualizationPlugins(): VisualizationPlugin[] {
  return Array.from(visualizationPlugins.values());
}

// ---- Data Providers ----
export function registerDataProvider(provider: DataProvider): void {
  // push highest priority providers first if needed; for now append
  dataProviders.push(provider);
}

export function resolveDataProvider(widget: Widget): DataProvider | undefined {
  return dataProviders.find((p) => p.canHandle(widget));
}

