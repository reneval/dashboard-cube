import React, { useRef, useEffect } from 'react';
import type { QueryResult } from '@dashboard/core';
import { BaseWidget, type BaseWidgetProps } from '../BaseWidget';
import { ScatterChartAdapter } from '../../../adapters/charts/ScatterChartAdapter';

/**
 * ScatterChartWidget - Scatter Plot Widget
 *
 * Renders scatter plots using ECharts to show relationships between two variables.
 *
 * Supported options:
 * - symbolSize: Size of scatter points (default 10)
 * - showLegend: Display legend (default true)
 * - showLabels: Display labels on points (default false)
 * - enableZoom: Enable zoom and pan interactions (default false)
 */
export class ScatterChartWidget extends BaseWidget<BaseWidgetProps> {
  private chartRef = React.createRef<HTMLDivElement>();
  private adapter: ScatterChartAdapter | null = null;

  protected renderContent(data: QueryResult): React.ReactNode {
    return (
      <ScatterChartRenderer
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
interface ScatterChartRendererProps {
  data: QueryResult;
  config: any;
  onMount: (adapter: ScatterChartAdapter) => void;
}

const ScatterChartRenderer = React.forwardRef<HTMLDivElement, ScatterChartRendererProps>(
  ({ data, config, onMount }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const adapterRef = useRef<ScatterChartAdapter | null>(null);

    useEffect(() => {
      if (!containerRef.current) return;

      // Initialize adapter
      if (!adapterRef.current) {
        adapterRef.current = new ScatterChartAdapter();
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

ScatterChartRenderer.displayName = 'ScatterChartRenderer';
