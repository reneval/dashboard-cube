import React, { useRef, useEffect } from 'react';
import type { QueryResult } from '@dashboard/core';
import { BaseWidget, type BaseWidgetProps } from '../BaseWidget';
import { LineChartAdapter } from '../../../adapters/charts';

/**
 * LineChartWidget - Line chart visualization widget
 *
 * Extends BaseWidget to provide line chart rendering with:
 * - Single and multiple series
 * - Smooth curves
 * - Area fill
 * - Custom line styles
 */
export class LineChartWidget extends BaseWidget<BaseWidgetProps> {
  private chartRef = React.createRef<HTMLDivElement>();
  private adapter: LineChartAdapter | null = null;

  protected renderContent(data: QueryResult): React.ReactNode {
    return <LineChartRenderer
      ref={this.chartRef}
      data={data}
      config={this.props.widget.visualization}
      onMount={(adapter) => {
        this.adapter = adapter;
      }}
    />;
  }

  protected onCleanup(): void {
    if (this.adapter) {
      this.adapter.dispose();
      this.adapter = null;
    }
  }
}

// Functional component for chart rendering
interface LineChartRendererProps {
  data: QueryResult;
  config: any;
  onMount: (adapter: LineChartAdapter) => void;
}

const LineChartRenderer = React.forwardRef<HTMLDivElement, LineChartRendererProps>(
  ({ data, config, onMount }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const adapterRef = useRef<LineChartAdapter | null>(null);

    useEffect(() => {
      if (!containerRef.current) return;

      // Initialize adapter
      if (!adapterRef.current) {
        adapterRef.current = new LineChartAdapter();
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
    }, [data, config]);

    return <div ref={containerRef} style={{ width: '100%', height: '100%', minHeight: '300px' }} />;
  }
);

LineChartRenderer.displayName = 'LineChartRenderer';
