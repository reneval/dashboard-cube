import type { EChartsOption } from 'echarts';
import type { QueryResult, VisualizationConfig } from '@dashboard/core';
import { BaseChartAdapter } from './BaseChartAdapter';

/**
 * ScatterChartAdapter - ECharts Scatter Plot
 *
 * Renders scatter plots to show relationships between two variables
 * Supports:
 * - Multiple series with different colors
 * - Symbol size and shape customization
 * - Regression lines (optional)
 * - Zoom and pan interactions
 */
export class ScatterChartAdapter extends BaseChartAdapter {
  protected buildChartOption(
    data: QueryResult,
    config: VisualizationConfig
  ): EChartsOption {
    const transformedData = this.transformData(data, config.mapping);
    const options = config.options || {};
    const styling = config.styling || {};

    // Build series configurations
    const series = transformedData.series.map((s) => ({
      name: s.name,
      type: 'scatter' as const,
      data: s.data,
      symbolSize: options.symbolSize || 10,
      emphasis: {
        focus: 'series',
        label: {
          show: options.showLabels || false,
          formatter: (params: any) => params.name || '',
          position: 'top',
        },
      },
    }));

    return {
      tooltip: {
        trigger: 'item',
        formatter: (params: any) => {
          const { seriesName, data } = params;
          if (Array.isArray(data)) {
            return `${seriesName}<br/>X: ${data[0]}<br/>Y: ${data[1]}`;
          }
          return `${seriesName}<br/>Value: ${data}`;
        },
      },
      legend: {
        show: options.showLegend !== false,
        data: transformedData.series.map((s) => s.name),
        top: 0,
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '15%',
        containLabel: true,
      },
      xAxis: {
        type: 'value',
        name: config.mapping?.xAxis || '',
        nameLocation: 'middle',
        nameGap: 30,
        axisLabel: {
          fontSize: styling.fontSize || 12,
        },
        scale: true,
      },
      yAxis: {
        type: 'value',
        name: config.mapping?.yAxis?.[0] || '',
        nameLocation: 'middle',
        nameGap: 50,
        axisLabel: {
          fontSize: styling.fontSize || 12,
        },
        scale: true,
      },
      series,
      color: styling.colors || [
        '#5470c6',
        '#91cc75',
        '#fac858',
        '#ee6666',
        '#73c0de',
        '#3ba272',
        '#fc8452',
        '#9a60b4',
        '#ea7ccc',
      ],
      dataZoom: options.enableZoom
        ? [
            {
              type: 'inside',
              xAxisIndex: 0,
              yAxisIndex: 0,
            },
            {
              type: 'slider',
              xAxisIndex: 0,
              bottom: 10,
            },
          ]
        : undefined,
      ...options.customOptions,
    };
  }
}
