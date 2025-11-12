import React, { useEffect, useRef } from 'react';
import type { WidgetRendererProps } from './types';
import { registerDataProvider, registerVisualizationPlugin, registerWidgetPlugin } from './widgetRegistry';
import { cubeQueryProvider, sqlQueryProvider } from '../data/dataProviders';
import { DataTable } from '../../components/widgets/DataTable';
import { MetricCard } from '../../components/widgets/MetricCard';
import { extractMetricValue } from '../../utils/extractMetricValue';
import type { QueryResult } from '@dashboard/core';
import { LineChartAdapter, D3BarChartAdapter, D3SunburstAdapter } from '../../adapters/charts';

// Register data providers (order matters for priority)
export function registerDefaultDataProviders(): void {
  registerDataProvider(cubeQueryProvider);
  registerDataProvider(sqlQueryProvider);
}

// Table widget plugin
function TableRenderer({ data }: WidgetRendererProps) {
  const rows = data?.data || [];
  const columns = data?.columns || [];
  const totalRows = data?.rowCount || rows.length;
  return (
    <DataTable
      data={{ rows, columns, totalRows, page: 0, pageSize: 50 }}
    />
  );
}

// Metric widget plugin
function MetricRenderer({ widget, data }: WidgetRendererProps) {
  const row = data?.data?.[0];
  const measureField = widget.visualization?.mapping?.value;
  const value = row ? extractMetricValue(row, measureField) : undefined;
  return (
    <MetricCard
      data={{ value: value ?? 0, label: widget.title }}
    />
  );
}

// Generic helper to render adapters
function useAdapterRender<TAdapter extends { render: (data: QueryResult, config: any, ref: React.RefObject<HTMLDivElement>) => void; dispose: () => void }>(
  AdapterCtor: new () => TAdapter,
  data: QueryResult | null,
  config: any
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const adapterRef = useRef<TAdapter | null>(null);

  useEffect(() => {
    if (!containerRef.current || !data) return;
    if (!adapterRef.current) {
      adapterRef.current = new AdapterCtor();
    }
    adapterRef.current.render(data, config, containerRef);
    return () => {
      adapterRef.current?.dispose();
      adapterRef.current = null;
    };
  }, [AdapterCtor, data, config]);

  return containerRef;
}

function LineChartRenderer({ widget, data }: WidgetRendererProps) {
  const ref = useAdapterRender(LineChartAdapter, data!, widget.visualization);
  return <div ref={ref} style={{ width: '100%', height: '100%', minHeight: 300 }} />;
}

function D3BarChartRenderer({ widget, data }: WidgetRendererProps) {
  const ref = useAdapterRender(D3BarChartAdapter as any, data!, widget.visualization);
  return <div ref={ref} style={{ width: '100%', height: '100%', minHeight: 300 }} />;
}

function D3SunburstRenderer({ widget, data }: WidgetRendererProps) {
  const ref = useAdapterRender(D3SunburstAdapter as any, data!, widget.visualization);
  return <div ref={ref} style={{ width: '100%', height: '100%', minHeight: 400 }} />;
}

// Register core widget + visualization plugins
export function registerDefaultWidgetPlugins(): void {
  // Table
  registerWidgetPlugin({
    id: 'core.table',
    kind: 'table',
    label: 'Table',
    capabilities: { refresh: true },
    render: TableRenderer,
  });

  // Metric
  registerWidgetPlugin({
    id: 'core.metric',
    kind: 'metric',
    label: 'Metric',
    capabilities: { refresh: true },
    render: MetricRenderer,
  });

  // Chart kind + visualizations mapping
  registerWidgetPlugin({
    id: 'core.chart',
    kind: 'chart',
    label: 'Chart',
    capabilities: { refresh: true, resize: true, interactions: true },
    resolveRenderer: (widget) => widget.visualization?.chartType || null,
    // Fallback if no visualization registered
    render: () => <div className="text-muted-foreground">No chart type specified</div>,
  });

  // Visualizations
  registerVisualizationPlugin({ id: 'line', label: 'Line', kind: 'visualization', render: LineChartRenderer });
  registerVisualizationPlugin({ id: 'd3bar', label: 'Bar (D3)', kind: 'visualization', render: D3BarChartRenderer });
  registerVisualizationPlugin({ id: 'sunburst', label: 'Sunburst (D3)', kind: 'visualization', render: D3SunburstRenderer });
}

