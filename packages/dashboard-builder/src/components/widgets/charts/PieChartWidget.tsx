import React, { useRef, useEffect } from 'react';
import type { QueryResult } from '@dashboard/core';
import { BaseWidget, type BaseWidgetProps } from '../BaseWidget';
import { PieChartAdapter } from '../../../adapters/charts/PieChartAdapter';

/**
 * PieChartWidget - Pie and Donut Chart Widget
 *
 * Renders pie charts and donut charts using ECharts.
 * Donut charts are pie charts with innerRadius > 0.
 *
 * Supported options:
 * - innerRadius: Inner radius for donut effect (e.g., "40%")
 * - outerRadius: Outer radius (default "70%")
 * - showLegend: Display legend (default true)
 * - showLabels: Display labels on segments (default true)
 * - showLabelLines: Display lines connecting labels (default true)
 * - labelFormat: Label format string (default "{b}: {d}%")
 * - borderRadius: Rounded corners for segments
 * - legendOrientation: "horizontal" or "vertical"
 * - legendPosition: "left", "center", "right"
 */
export class PieChartWidget extends BaseWidget<BaseWidgetProps> {
  private chartRef = React.createRef<HTMLDivElement>();
  private adapter: PieChartAdapter | null = null;

  protected renderContent(data: QueryResult): React.ReactNode {
    return (
      <PieChartRenderer
        ref={this.chartRef}
        data={data}
        config={this.props.widget.visualization}
        onMount={(adapter) => {
          this.adapter = adapter;
        }}
      />
    );
  }

  protected onCleanup(): void {
    if (this.adapter) {
      this.adapter.dispose();
      this.adapter = null;
    }
  }
}

// Functional component for chart rendering
interface PieChartRendererProps {
  data: QueryResult;
  config: any;
  onMount: (adapter: PieChartAdapter) => void;
}

const PieChartRenderer = React.forwardRef<HTMLDivElement, PieChartRendererProps>(
  ({ data, config, onMount }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const adapterRef = useRef<PieChartAdapter | null>(null);

    useEffect(() => {
      if (!containerRef.current) return;

      // Initialize adapter
      if (!adapterRef.current) {
        adapterRef.current = new PieChartAdapter();
        onMount(adapterRef.current);
      }

      // Render chart
      adapterRef.current.render(
        data,
        config,
        containerRef as React.RefObject<HTMLDivElement>
      );

      return () => {
        if (adapterRef.current) {
          adapterRef.current.dispose();
          adapterRef.current = null;
        }
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data, config]);

    return (
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '100%',
          minHeight: '300px',
        }}
      />
    );
  }
);

PieChartRenderer.displayName = 'PieChartRenderer';
