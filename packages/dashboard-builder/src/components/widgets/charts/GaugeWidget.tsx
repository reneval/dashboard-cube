import React, { useRef, useEffect } from 'react';
import type { QueryResult } from '@dashboard/core';
import { BaseWidget, type BaseWidgetProps } from '../BaseWidget';
import { GaugeAdapter } from '../../../adapters/charts/GaugeAdapter';

/**
 * GaugeWidget - Gauge Chart Widget
 *
 * Renders gauge charts using ECharts to display progress or KPI values.
 *
 * Supported options:
 * - min: Minimum value (default 0)
 * - max: Maximum value (default 100)
 * - unit: Unit to display (e.g., "%", "°C")
 * - gaugeWidth: Width of gauge line (default 30)
 * - colorRanges: Array of [threshold, color] pairs
 * - startAngle: Starting angle in degrees (default 225)
 * - endAngle: Ending angle in degrees (default -45)
 * - splitNumber: Number of split segments (default 10)
 * - showTick: Display tick marks (default true)
 * - showSplitLine: Display split lines (default true)
 * - showLabels: Display axis labels (default true)
 * - showTitle: Display title (default true)
 * - showDetail: Display detail value (default true)
 * - showAnchor: Display pointer anchor (default true)
 * - pointerLength: Pointer length (default "60%")
 * - pointerWidth: Pointer width (default 6)
 * - labelFormat: Format string for labels
 * - detailFormat: Format string for detail value
 */
export class GaugeWidget extends BaseWidget<BaseWidgetProps> {
  private chartRef = React.createRef<HTMLDivElement>();
  private adapter: GaugeAdapter | null = null;

  protected renderContent(data: QueryResult): React.ReactNode {
    return (
      <GaugeRenderer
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
interface GaugeRendererProps {
  data: QueryResult;
  config: any;
  onMount: (adapter: GaugeAdapter) => void;
}

const GaugeRenderer = React.forwardRef<HTMLDivElement, GaugeRendererProps>(
  ({ data, config, onMount }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const adapterRef = useRef<GaugeAdapter | null>(null);

    useEffect(() => {
      if (!containerRef.current) return;

      // Initialize adapter
      if (!adapterRef.current) {
        adapterRef.current = new GaugeAdapter();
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

GaugeRenderer.displayName = 'GaugeRenderer';
