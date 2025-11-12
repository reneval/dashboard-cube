import React, { useRef, useEffect } from 'react';
import type { QueryResult } from '@dashboard/core';
import { BaseWidget, type BaseWidgetProps } from '../BaseWidget';
import { D3SunburstAdapter } from '../../../adapters/charts/D3SunburstAdapter';

/**
 * D3SunburstWidget - Zoomable sunburst chart visualization widget
 *
 * Extends BaseWidget to provide D3 sunburst chart rendering with:
 * - Hierarchical data visualization
 * - Click-to-zoom with smooth transitions
 * - Color coding by depth
 * - Tooltips and breadcrumb trail
 * - Responsive resizing
 *
 * Usage:
 * - Data should be hierarchical or flat (will be converted)
 * - Click on segments to zoom in
 * - Click center circle to zoom out
 */
export class D3SunburstWidget extends BaseWidget<BaseWidgetProps> {
  private chartRef = React.createRef<HTMLDivElement>();
  private adapter: D3SunburstAdapter | null = null;

  protected renderContent(data: QueryResult): React.ReactNode {
    return (
      <D3SunburstRenderer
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

  // Customize loading skeleton for sunburst
  protected renderSkeleton(): React.ReactNode {
    return (
      <div className="animate-pulse flex items-center justify-center h-full">
        <div className="relative">
          {/* Outer ring */}
          <div className="w-64 h-64 rounded-full border-8 border-muted"></div>
          {/* Middle ring */}
          <div className="absolute top-8 left-8 w-48 h-48 rounded-full border-8 border-muted"></div>
          {/* Inner ring */}
          <div className="absolute top-16 left-16 w-32 h-32 rounded-full border-8 border-muted"></div>
          {/* Center circle */}
          <div className="absolute top-24 left-24 w-16 h-16 rounded-full bg-muted"></div>
        </div>
      </div>
    );
  }
}

// Functional component for sunburst rendering
interface D3SunburstRendererProps {
  data: QueryResult;
  config: any;
  onMount: (adapter: D3SunburstAdapter) => void;
}

const D3SunburstRenderer = React.forwardRef<HTMLDivElement, D3SunburstRendererProps>(
  ({ data, config, onMount }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const adapterRef = useRef<D3SunburstAdapter | null>(null);

    useEffect(() => {
      if (!containerRef.current) return;

      // Initialize adapter on first render
      if (!adapterRef.current) {
        adapterRef.current = new D3SunburstAdapter();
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
          position: 'relative',
        }}
      />
    );
  }
);

D3SunburstRenderer.displayName = 'D3SunburstRenderer';