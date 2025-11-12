import type { EChartsOption } from 'echarts';
import type { QueryResult, VisualizationConfig } from '@dashboard/core';
import { BaseChartAdapter } from './BaseChartAdapter';

/**
 * BarChartAdapter - ECharts Bar Chart
 *
 * Renders vertical and horizontal bar charts
 * Supports:
 * - Vertical and horizontal orientation
 * - Stacked series
 * - Grouped series
 * - Custom colors and styling
 * - Multiple data series
 */
export class BarChartAdapter extends BaseChartAdapter {
  protected buildChartOption(
    data: QueryResult,
    config: VisualizationConfig
  ): EChartsOption {
    const transformedData = this.transformData(data, config.mapping);
    const options = config.options || {};
    const styling = config.styling || {};
    const isHorizontal = options.horizontal === true;

    // Build series configurations
    const series = transformedData.series.map((s) => ({
      name: s.name,
      type: 'bar' as const,
      data: s.data,
      stack: options.stack ? 'total' : undefined,
      emphasis: {
        focus: 'series',
      },
      barWidth: options.barWidth || undefined,
      barGap: options.barGap || undefined,
      barCategoryGap: options.barCategoryGap || undefined,
    }));

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow',
        },
      },
      legend: {
        show: options.showLegend !== false,
        data: transformedData.series.map((s) => s.name),
        top: 0,
      },
      grid: {
        left: options.gridLeft || '3%',
        right: options.gridRight || '4%',
        bottom: options.gridBottom || '3%',
        top: options.gridTop || '15%',
        containLabel: true,
      },
      xAxis: isHorizontal
        ? {
            type: 'value',
            name: config.mapping?.yAxis?.[0] || '',
            nameLocation: 'middle',
            nameGap: 30,
            axisLabel: {
              fontSize: styling.fontSize || 12,
            },
          }
        : {
            type: 'category',
            data: transformedData.categories,
            name: config.mapping?.xAxis || '',
            nameLocation: 'middle',
            nameGap: 30,
            axisLabel: {
              fontSize: styling.fontSize || 12,
              rotate: options.labelRotation || 0,
            },
          },
      yAxis: isHorizontal
        ? {
            type: 'category',
            data: transformedData.categories,
            name: config.mapping?.xAxis || '',
            axisLabel: {
              fontSize: styling.fontSize || 12,
            },
          }
        : {
            type: 'value',
            name: config.mapping?.yAxis?.[0] || '',
            nameLocation: 'middle',
            nameGap: 50,
            axisLabel: {
              fontSize: styling.fontSize || 12,
            },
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
      ...options.customOptions,
    };
  }
}
