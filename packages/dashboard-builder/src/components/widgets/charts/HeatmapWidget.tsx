import React, { useRef, useEffect } from 'react';
import type { QueryResult } from '@dashboard/core';
import { BaseWidget, type BaseWidgetProps } from '../BaseWidget';
import { HeatmapAdapter } from '../../../adapters/charts/HeatmapAdapter';

/**
 * HeatmapWidget - Heatmap Chart Widget
 *
 * Renders heatmap visualizations using ECharts to show data density or relationships.
 *
 * Supported options:
 * - min: Minimum value for color scale (auto-calculated if not provided)
 * - max: Maximum value for color scale (auto-calculated if not provided)
 * - showLabels: Display values in cells (default true)
 * - showVisualMap: Display color legend (default true)
 * - showSplitArea: Display grid split areas (default true)
 * - colorScheme: Array of colors for gradient
 * - visualMapOrientation: "vertical" or "horizontal" (default "vertical")
 * - visualMapPosition: "left" or "right" (default "right")
 * - visualMapText: Array of [high, low] text labels
 * - labelRotation: Rotate x-axis labels (degrees)
 * - gridLeft, gridRight, gridTop, gridBottom: Grid positioning
 */
export class HeatmapWidget extends BaseWidget<BaseWidgetProps> {
  private chartRef = React.createRef<HTMLDivElement>();
  private adapter: HeatmapAdapter | null = null;

  protected renderContent(data: QueryResult): React.ReactNode {
    return (
      <HeatmapRenderer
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
interface HeatmapRendererProps {
  data: QueryResult;
  config: any;
  onMount: (adapter: HeatmapAdapter) => void;
}

const HeatmapRenderer = React.forwardRef<HTMLDivElement, HeatmapRendererProps>(
  ({ data, config, onMount }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const adapterRef = useRef<HeatmapAdapter | null>(null);

    useEffect(() => {
      if (!containerRef.current) return;

      // Initialize adapter
      if (!adapterRef.current) {
        adapterRef.current = new HeatmapAdapter();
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

HeatmapRenderer.displayName = 'HeatmapRenderer';
