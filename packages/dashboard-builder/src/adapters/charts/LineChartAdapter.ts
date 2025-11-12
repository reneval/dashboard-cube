import type { EChartsOption } from 'echarts';
import type { QueryResult, VisualizationConfig } from '@dashboard/core';
import { BaseChartAdapter } from './BaseChartAdapter';

/**
 * LineChartAdapter - Line chart visualization adapter
 *
 * Supports:
 * - Single and multiple series
 * - Smooth curves
 * - Area fill
 * - Stacked series
 * - Custom line styles
 */
export class LineChartAdapter extends BaseChartAdapter {
  protected buildChartOption(
    data: QueryResult,
    config: VisualizationConfig
  ): EChartsOption {
    const transformedData = this.transformData(data, config.mapping);
    const seriesNames = transformedData.series.map((s) => s.name);

    const baseOption = this.buildBaseOption(config, seriesNames);

    return {
      ...baseOption,
      xAxis: {
        type: 'category',
        data: transformedData.categories,
        ...config.options?.xAxis,
      },
      yAxis: {
        type: 'value',
        ...config.options?.yAxis,
      },
      series: transformedData.series.map((series, index) => ({
        name: series.name,
        type: 'line' as const,
        data: series.data as any,
        smooth: config.options?.smooth || false,
        stack: config.options?.stack ? 'total' : undefined,
        areaStyle: config.options?.area ? {} : undefined,
        lineStyle: {
          width: config.options?.lineWidth || 2,
        },
        itemStyle: {
          color: config.styling?.colors?.[index],
        },
        emphasis: {
          focus: 'series' as const,
        },
      })),
    };
  }
}
