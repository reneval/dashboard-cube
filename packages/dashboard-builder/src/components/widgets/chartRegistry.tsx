import React from 'react';
import type { Widget, DataContext } from '@dashboard/core';
import { LineChartWidget } from './charts';
import { D3BarChartWidget } from './charts/D3BarChartWidget';
import { D3SunburstWidget } from './charts/D3SunburstWidget';
import { D3BubbleChartWidget } from './charts/D3BubbleChartWidget';
import { PieChartWidget } from './charts/PieChartWidget';
import { BarChartWidget } from './charts/BarChartWidget';
import { ScatterChartWidget } from './charts/ScatterChartWidget';
import { GaugeWidget } from './charts/GaugeWidget';
import { HeatmapWidget } from './charts/HeatmapWidget';

/**
 * Chart Registry - Maps chart types to their component classes
 *
 * Supported chart types:
 * - line: ECharts line chart
 * - bar: ECharts bar chart (vertical/horizontal)
 * - pie: ECharts pie/donut chart
 * - scatter: ECharts scatter plot
 * - gauge: ECharts gauge chart
 * - heatmap: ECharts heatmap
 * - d3bar: D3 bar chart
 * - sunburst: D3 zoomable sunburst chart
 * - bubble: D3 bubble chart with zoom/pan
 */

export type ChartType = 'line' | 'bar' | 'pie' | 'scatter' | 'gauge' | 'heatmap' | 'd3bar' | 'sunburst' | 'bubble';

export interface ChartWidgetClass {
  new (props: any): React.Component;
}

export const chartRegistry: Record<ChartType, ChartWidgetClass> = {
  line: LineChartWidget,
  bar: BarChartWidget,
  pie: PieChartWidget,
  scatter: ScatterChartWidget,
  gauge: GaugeWidget,
  heatmap: HeatmapWidget,
  d3bar: D3BarChartWidget,
  sunburst: D3SunburstWidget,
  bubble: D3BubbleChartWidget,
};

/**
 * Get the appropriate chart widget component for a given chart type
 */
export function getChartWidget(chartType: string): ChartWidgetClass | null {
  return chartRegistry[chartType as ChartType] || null;
}

/**
 * Check if a chart type is supported
 */
export function isChartTypeSupported(chartType: string): boolean {
  return chartType in chartRegistry;
}

/**
 * Get all supported chart types
 */
export function getSupportedChartTypes(): ChartType[] {
  return Object.keys(chartRegistry) as ChartType[];
}

/**
 * ChartWidgetFactory - Factory component for rendering charts dynamically
 *
 * Usage:
 * <ChartWidgetFactory
 *   widget={widget}
 *   dataContext={dataContext}
 *   isEditing={isEditing}
 *   onRemove={onRemove}
 *   onEdit={onEdit}
 * />
 */
export interface ChartWidgetFactoryProps {
  widget: Widget;
  dataContext: DataContext;
  isEditing?: boolean;
  onRemove?: () => void;
  onEdit?: () => void;
}

export const ChartWidgetFactory: React.FC<ChartWidgetFactoryProps> = (props) => {
  const chartType = props.widget.visualization.chartType;

  if (!chartType) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">No chart type specified</p>
      </div>
    );
  }

  const ChartWidgetClass = getChartWidget(chartType);

  if (!ChartWidgetClass) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-destructive">
          Unsupported chart type: {chartType}
        </p>
      </div>
    );
  }

  return <ChartWidgetClass {...props} />;
};
