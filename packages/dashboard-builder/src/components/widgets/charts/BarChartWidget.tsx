import React, { useRef, useEffect } from 'react';
import type { QueryResult } from '@dashboard/core';
import { BaseWidget, type BaseWidgetProps } from '../BaseWidget';
import { BarChartAdapter } from '../../../adapters/charts/BarChartAdapter';

/**
 * BarChartWidget - Vertical and Horizontal Bar Chart Widget
 *
 * Renders bar charts using ECharts.
 * Supports both vertical and horizontal orientations.
 *
 * Supported options:
 * - horizontal: Display bars horizontally (default false)
 * - stack: Stack multiple series (default false)
 * - showLegend: Display legend (default true)
 * - barWidth: Width of bars (e.g., "60%")
 * - barGap: Gap between bars in same category (e.g., "30%")
 * - barCategoryGap: Gap between categories (e.g., "20%")
 * - labelRotation: Rotate x-axis labels (degrees)
 * - gridLeft, gridRight, gridTop, gridBottom: Grid positioning
 */
export class BarChartWidget extends BaseWidget<BaseWidgetProps> {
  private chartRef = React.createRef<HTMLDivElement>();
  private adapter: BarChartAdapter | null = null;

  protected renderContent(data: QueryResult): React.ReactNode {
    return (
      <BarChartRenderer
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
interface BarChartRendererProps {
  data: QueryResult;
  config: any;
  onMount: (adapter: BarChartAdapter) => void;
}

const BarChartRenderer = React.forwardRef<HTMLDivElement, BarChartRendererProps>(
  ({ data, config, onMount }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const adapterRef = useRef<BarChartAdapter | null>(null);

    useEffect(() => {
      if (!containerRef.current) return;

      // Initialize adapter
      if (!adapterRef.current) {
        adapterRef.current = new BarChartAdapter();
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

BarChartRenderer.displayName = 'BarChartRenderer';
