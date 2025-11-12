import type { ReactNode } from 'react';
import type { Widget, QueryResult, DataContext, Filter } from '@dashboard/core';

// Widget kinds supported by the engine (extensible)
export type WidgetKind = 'chart' | 'table' | 'metric' | string;

// Runtime context available to widget renderers
export interface WidgetRuntimeContext {
  dataContext: DataContext;
  isEditing?: boolean;
  publish?: (event: WidgetEvent) => void;
  subscribe?: (handler: (event: WidgetEvent) => void) => () => void;
  // Optional dataset schema (dimensions/metrics) for this widget's source
  schema?: DatasetSchema | null;
}

// Interaction events between widgets
export type WidgetEvent =
  | {
      sourceWidgetId: string;
      type: 'filter';
      payload: {
        dataSourceId: string;
        filters: Filter[];
        mode?: 'replace' | 'merge' | 'remove';
      };
    }
  | {
      sourceWidgetId: string;
      type: 'navigate' | 'highlight' | 'drill-down' | string;
      payload?: unknown;
    };

// Minimal renderer props used by all widget plugins
export interface WidgetRendererProps {
  widget: Widget;
  data: QueryResult | null;
  error?: string | null;
  loading?: boolean;
  context: WidgetRuntimeContext;
  onReload?: () => void;
}

// React component signature for a widget renderer
export type WidgetRenderer = (props: WidgetRendererProps) => ReactNode;

// Widget capabilities for feature gating in UI/UX
export interface WidgetCapabilities {
  refresh?: boolean; // supports auto/manual refresh
  interactions?: boolean; // supports emitting/handling events
  export?: boolean; // supports CSV/PNG export
  resize?: boolean; // reacts to container resize
  theming?: boolean; // respects theme tokens
}

// Optional schema hooks (kept as unknown to avoid zod coupling here)
export interface WidgetSchemas {
  configSchema?: unknown;
  mappingSchema?: unknown;
  stylingSchema?: unknown;
  settingsSchema?: unknown;
}

// A widget plugin describes how a widget kind is rendered and configured
export interface WidgetPlugin {
  id: string; // unique, e.g. "core.chart"
  kind: WidgetKind; // e.g. 'chart'
  label: string; // human-friendly label
  capabilities?: WidgetCapabilities;
  schemas?: WidgetSchemas;
  // Optional visualization sub-type resolver (e.g., line, bar, sunburst)
  resolveRenderer?: (widget: Widget) => string | null;
  // Main renderer component for the widget kind
  render: WidgetRenderer;
}

// Visualization plugin for specific chart types; used by the 'chart' kind
export interface VisualizationPlugin {
  id: string; // e.g. 'line', 'd3bar', 'sunburst'
  label: string;
  kind: 'visualization';
  render: WidgetRenderer; // receives QueryResult mapped for charts
}

// Data providers fetch data for widgets (decoupled from rendering)
export interface DataProvider {
  id: string;
  canHandle: (widget: Widget) => boolean;
  fetch: (
    widget: Widget,
    ctx: DataContext,
    runtime?: { filters?: Filter[] }
  ) => Promise<QueryResult>;
}

// Lightweight dataset schema for renderers/config UIs
export interface DatasetSchema {
  name?: string;
  dimensions: Array<{ name: string; title?: string; type?: string }>;
  measures: Array<{ name: string; title?: string; type?: string; aggType?: string }>;
}
