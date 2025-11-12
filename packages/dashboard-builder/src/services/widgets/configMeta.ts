import type { Widget } from '@dashboard/core';
import type { DatasetSchema } from './types';

// UI control types for auto-generated config
export type UIControl = 'field' | 'multifield' | 'string' | 'number' | 'boolean' | 'select';

export type FieldSource = 'dimension' | 'measure' | 'time' | 'any';

export interface UIOptionItem {
  label: string;
  value: string | number | boolean;
}

export interface UIFieldSpecBase {
  key: string; // nested path under visualization.{mapping|options}
  label: string;
  helpText?: string;
  required?: boolean;
  when?: (widget: Widget) => boolean; // conditional
}

export interface UIMappingFieldSpec extends UIFieldSpecBase {
  control: 'field' | 'multifield';
  from: FieldSource | FieldSource[];
}

export interface UIPrimitiveFieldSpec extends UIFieldSpecBase {
  control: 'string' | 'number' | 'boolean' | 'select';
  min?: number;
  max?: number;
  step?: number;
  options?: UIOptionItem[] | ((schema: DatasetSchema | null, widget: Widget) => UIOptionItem[]);
}

export type UIFieldSpec = UIMappingFieldSpec | UIPrimitiveFieldSpec;

export interface UISectionSpec {
  id: string;
  label: string;
  fields: UIFieldSpec[];
}

export interface WidgetUIMeta {
  id: string; // meta id, usually visualization id
  label: string;
  sections: UISectionSpec[];
}

// Registry for per-visualization UI metadata
const visualizationMeta = new Map<string, WidgetUIMeta>();

export function registerVisualizationMeta(meta: WidgetUIMeta): void {
  visualizationMeta.set(meta.id, meta);
}

export function getVisualizationMeta(id: string | undefined | null): WidgetUIMeta | null {
  if (!id) return null;
  return visualizationMeta.get(id) || null;
}

// Helper to get UI meta for a widget instance (uses visualization.chartType)
export function getMetaForWidget(widget: Widget): WidgetUIMeta | null {
  const vis = widget.visualization?.chartType || null;
  return getVisualizationMeta(vis);
}

// ---- Default meta registrations for core visualizations ----
// Line chart
registerVisualizationMeta({
  id: 'line',
  label: 'Line Chart',
  sections: [
    {
      id: 'mapping',
      label: 'Field Mapping',
      fields: [
        { key: 'mapping.xAxis', label: 'X Axis', control: 'field', from: ['dimension', 'time'], required: true },
        { key: 'mapping.yAxis', label: 'Y Axis', control: 'multifield', from: ['measure'], required: true },
        { key: 'mapping.series', label: 'Series (optional)', control: 'field', from: ['dimension'] },
      ],
    },
    {
      id: 'options',
      label: 'Options',
      fields: [
        { key: 'options.showLegend', label: 'Show Legend', control: 'boolean' },
        { key: 'options.smooth', label: 'Smooth Lines', control: 'boolean' },
        { key: 'options.area', label: 'Area Fill', control: 'boolean' },
        {
          key: 'options.colorPalette',
          label: 'Color Palette',
          control: 'select',
          options: [
            { label: 'Default', value: 'default' },
            { label: 'Category10', value: 'category10' },
            { label: 'Pastel', value: 'pastel' },
          ],
        },
      ],
    },
  ],
});

// D3 Bar chart
registerVisualizationMeta({
  id: 'd3bar',
  label: 'Bar Chart (D3)',
  sections: [
    {
      id: 'mapping',
      label: 'Field Mapping',
      fields: [
        { key: 'mapping.xAxis', label: 'X Axis', control: 'field', from: ['dimension', 'time'], required: true },
        { key: 'mapping.yAxis', label: 'Y Axis', control: 'multifield', from: ['measure'], required: true },
      ],
    },
    {
      id: 'options',
      label: 'Options',
      fields: [
        { key: 'options.stacked', label: 'Stacked', control: 'boolean' },
        { key: 'options.horizontal', label: 'Horizontal', control: 'boolean' },
      ],
    },
  ],
});

// Sunburst chart
registerVisualizationMeta({
  id: 'sunburst',
  label: 'Sunburst (D3)',
  sections: [
    {
      id: 'mapping',
      label: 'Field Mapping',
      fields: [
        { key: 'mapping.dimensions', label: 'Hierarchy (dimensions)', control: 'multifield', from: ['dimension'], required: true },
        { key: 'mapping.value', label: 'Value', control: 'field', from: ['measure'], required: true },
      ],
    },
    {
      id: 'options',
      label: 'Options',
      fields: [
        {
          key: 'options.colorScheme',
          label: 'Color Scheme',
          control: 'select',
          options: [
            { label: 'Category10', value: 'category10' },
            { label: 'Viridis', value: 'viridis' },
            { label: 'Warm', value: 'warm' },
          ],
        },
      ],
    },
  ],
});

// Note: Table/Metric could have minimal meta if desired

