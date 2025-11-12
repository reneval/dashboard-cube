import React, { useRef, useEffect } from 'react';
import type { QueryResult } from '@dashboard/core';
import { BaseWidget, type BaseWidgetProps } from '../BaseWidget';
import { D3BubbleChartAdapter } from '../../../adapters/charts/D3BubbleChartAdapter';

/**
 * D3BubbleChartWidget - D3.js bubble chart visualization widget
 *
 * Extends BaseWidget to provide D3 bubble chart rendering with:
 * - 3-dimensional data mapping (x, y, size)
 * - Multiple series/categories with color-coding
 * - Interactive tooltips on hover
 * - Click actions for cross-widget filtering
 * - Zoom and pan capabilities
 * - Text labels on larger bubbles
 * - Responsive resizing
 */
export class D3BubbleChartWidget extends BaseWidget<BaseWidgetProps> {
  private chartRef = React.createRef<HTMLDivElement>();
  private adapter: D3BubbleChartAdapter | null = null;

  protected renderContent(data: QueryResult): React.ReactNode {
    return (
      <D3BubbleChartRenderer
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
        <div className="h-96 bg-muted rounded flex items-center justify-center">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 bg-muted-foreground/20 rounded-full"></div>
              <div className="h-16 w-16 bg-muted-foreground/20 rounded-full"></div>
              <div className="h-24 w-24 bg-muted-foreground/20 rounded-full"></div>
            </div>
            <div className="flex items-center gap-4 justify-center">
              <div className="h-12 w-12 bg-muted-foreground/20 rounded-full"></div>
              <div className="h-28 w-28 bg-muted-foreground/20 rounded-full"></div>
              <div className="h-14 w-14 bg-muted-foreground/20 rounded-full"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

// Functional component for chart rendering
interface D3BubbleChartRendererProps {
  data: QueryResult;
  config: any;
  onMount: (adapter: D3BubbleChartAdapter) => void;
}

const D3BubbleChartRenderer = React.forwardRef<HTMLDivElement, D3BubbleChartRendererProps>(
  ({ data, config, onMount }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const adapterRef = useRef<D3BubbleChartAdapter | null>(null);

    useEffect(() => {
      if (!containerRef.current) return;

      // Initialize adapter on first render
      if (!adapterRef.current) {
        adapterRef.current = new D3BubbleChartAdapter();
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
          minHeight: '400px',
        }}
      />
    );
  }
);

D3BubbleChartRenderer.displayName = 'D3BubbleChartRenderer';
