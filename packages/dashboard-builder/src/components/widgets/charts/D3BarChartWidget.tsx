import React, { useRef, useEffect } from 'react';
import type { QueryResult } from '@dashboard/core';
import { BaseWidget, type BaseWidgetProps } from '../BaseWidget';
import { D3BarChartAdapter } from '../../../adapters/charts/D3BarChartAdapter';

/**
 * D3BarChartWidget - D3.js bar chart visualization widget
 *
 * Extends BaseWidget to provide D3 bar chart rendering with:
 * - Vertical and horizontal bars
 * - Stacked and grouped layouts
 * - Custom styling and interactions
 * - Responsive resizing
 */
export class D3BarChartWidget extends BaseWidget<BaseWidgetProps> {
  private chartRef = React.createRef<HTMLDivElement>();
  private adapter: D3BarChartAdapter | null = null;

  protected renderContent(data: QueryResult): React.ReactNode {
    return (
      <D3BarChartRenderer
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

  // Optional: Customize loading skeleton
  protected renderSkeleton(): React.ReactNode {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-muted rounded w-3/4"></div>
        <div className="h-64 bg-muted rounded"></div>
      </div>
    );
  }
}

// Functional component for chart rendering
interface D3BarChartRendererProps {
  data: QueryResult;
  config: any;
  onMount: (adapter: D3BarChartAdapter) => void;
}

const D3BarChartRenderer = React.forwardRef<HTMLDivElement, D3BarChartRendererProps>(
  ({ data, config, onMount }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const adapterRef = useRef<D3BarChartAdapter | null>(null);

    useEffect(() => {
      if (!containerRef.current) return;

      // Initialize adapter on first render
      if (!adapterRef.current) {
        adapterRef.current = new D3BarChartAdapter();
        onMount(adapterRef.current);
      }

      // Render chart
      adapterRef.current.render(
        data,
        config,
        containerRef as React.RefObject<HTMLDivElement>
      );

      // Cleanup on unmount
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

D3BarChartRenderer.displayName = 'D3BarChartRenderer';
