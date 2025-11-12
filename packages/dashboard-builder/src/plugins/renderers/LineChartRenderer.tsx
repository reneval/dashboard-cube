/**
 * Line Chart Renderer
 *
 * Reference implementation of a chart renderer using the new architecture
 */

import React, { useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import type { ECharts, EChartsOption } from 'echarts';
import type { WidgetRendererProps } from '../../engine';
import type { LineChartConfig } from '../../types/widgets';
import { isLineChart } from '../../types/widgets';

/**
 * Line Chart Renderer Component
 *
 * Renders line charts using ECharts with full type safety
 */
export const LineChartRenderer: React.FC<WidgetRendererProps> = ({
  widget,
  data,
  context,
}) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<ECharts | null>(null);

  // Type guard to ensure we have a line chart
  if (!isLineChart(widget)) {
    return (
      <div className="flex items-center justify-center h-full text-destructive">
        Invalid widget type for LineChartRenderer
      </div>
    );
  }

  const config = widget.visualization;

  // Initialize chart
  useEffect(() => {
    if (!chartRef.current) return;

    // Create chart instance
    chartInstance.current = echarts.init(chartRef.current);

    // Cleanup
    return () => {
      if (chartInstance.current) {
        chartInstance.current.dispose();
        chartInstance.current = null;
      }
    };
  }, []);

  // Update chart when data or config changes
  useEffect(() => {
    if (!chartInstance.current || !data) return;

    const option = buildChartOption(data, config);
    chartInstance.current.setOption(option, true);
  }, [data, config]);

  // Handle resize
  useEffect(() => {
    if (!chartInstance.current) return;

    const handleResize = () => {
      chartInstance.current?.resize();
    };

    window.addEventListener('resize', handleResize);

    // Also use ResizeObserver for container resize
    const resizeObserver = new ResizeObserver(handleResize);
    if (chartRef.current) {
      resizeObserver.observe(chartRef.current);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
    };
  }, []);

  return <div ref={chartRef} style={{ width: '100%', height: '100%' }} />;
};

/**
 * Build ECharts option from data and config
 */
function buildChartOption(
  data: any,
  config: LineChartConfig
): EChartsOption {
  const { mapping, options, styling } = config;

  // Extract data
  const rows = data.data || [];

  // Get unique categories (x-axis values)
  const categories: string[] = [];
  const categoriesSet = new Set<string>();

  for (const row of rows) {
    const category = String(row[mapping.xAxis.name] || '');
    if (!categoriesSet.has(category)) {
      categoriesSet.add(category);
      categories.push(category);
    }
  }

  // Build series
  const series: any[] = [];

  for (const yField of mapping.yAxis) {
    const seriesData: number[] = [];

    for (const category of categories) {
      const row = rows.find(
        (r: any) => String(r[mapping.xAxis.name]) === category
      );
      const value = row ? Number(row[yField.name]) || 0 : 0;
      seriesData.push(value);
    }

    series.push({
      name: yField.title || yField.name,
      type: 'line',
      data: seriesData,
      smooth: options.smooth || false,
      areaStyle: options.area ? {} : undefined,
      stack: options.stack ? 'total' : undefined,
      lineStyle: {
        width: options.lineWidth || 2,
      },
      symbol: 'circle',
      symbolSize: options.symbolSize || 4,
    });
  }

  // Build option
  const option: EChartsOption = {
    color: styling.colors || [
      '#5470c6',
      '#91cc75',
      '#fac858',
      '#ee6666',
      '#73c0de',
      '#3ba272',
      '#fc8452',
      '#9a60b4',
    ],
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
      },
    },
    legend: {
      show: options.showLegend !== false,
      orient: 'horizontal',
      bottom: 0,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: options.showLegend !== false ? '15%' : '3%',
      top: '3%',
      containLabel: true,
      show: options.showGrid || false,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: categories,
      axisLabel: {
        rotate: categories.length > 10 ? 45 : 0,
      },
    },
    yAxis: {
      type: 'value',
      splitLine: {
        show: options.showGrid !== false,
      },
    },
    series,
    dataZoom: options.showDataZoom
      ? [
          {
            type: 'inside',
            start: 0,
            end: 100,
          },
          {
            type: 'slider',
            start: 0,
            end: 100,
            bottom: options.showLegend !== false ? '10%' : '0%',
          },
        ]
      : undefined,
  };

  // Apply area opacity if enabled
  if (options.area && options.areaOpacity !== undefined) {
    series.forEach((s: any) => {
      if (s.areaStyle) {
        s.areaStyle.opacity = options.areaOpacity;
      }
    });
  }

  return option;
}

LineChartRenderer.displayName = 'LineChartRenderer';
