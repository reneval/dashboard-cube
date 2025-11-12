import type { EChartsOption } from 'echarts';
import type { QueryResult, VisualizationConfig } from '@dashboard/core';
import { BaseChartAdapter } from './BaseChartAdapter';

/**
 * HeatmapAdapter - ECharts Heatmap Chart
 *
 * Renders heatmap visualizations to show data density or relationships
 * Supports:
 * - Color gradients based on value
 * - Custom color schemes
 * - Visual map (legend)
 * - Multiple data series
 */
export class HeatmapAdapter extends BaseChartAdapter {
  protected buildChartOption(
    data: QueryResult,
    config: VisualizationConfig
  ): EChartsOption {
    const transformedData = this.transformData(data, config.mapping);
    const options = config.options || {};
    const styling = config.styling || {};

    // Transform data to heatmap format [x, y, value]
    const heatmapData: Array<[number, number, number]> = [];
    const xCategories = transformedData.categories || [];
    const yCategories = transformedData.series.map((s) => s.name);

    transformedData.series.forEach((series, yIndex) => {
      series.data.forEach((value, xIndex) => {
        heatmapData.push([xIndex, yIndex, value as number]);
      });
    });

    // Calculate min/max for visual map
    const values = heatmapData.map((item) => item[2]);
    const min = options.min ?? Math.min(...values);
    const max = options.max ?? Math.max(...values);

    return {
      tooltip: {
        position: 'top',
        formatter: (params: any) => {
          const [xIndex, yIndex, value] = params.data;
          const xLabel = xCategories[xIndex] || xIndex;
          const yLabel = yCategories[yIndex] || yIndex;
          return `${xLabel} - ${yLabel}<br/>Value: ${value}`;
        },
      },
      grid: {
        left: options.gridLeft || '10%',
        right: options.gridRight || '10%',
        bottom: options.gridBottom || '10%',
        top: options.gridTop || '5%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: xCategories,
        name: config.mapping?.xAxis || '',
        nameLocation: 'middle',
        nameGap: 30,
        splitArea: {
          show: options.showSplitArea !== false,
        },
        axisLabel: {
          fontSize: styling.fontSize || 12,
          rotate: options.labelRotation || 0,
        },
      },
      yAxis: {
        type: 'category',
        data: yCategories,
        name: config.mapping?.yAxis?.[0] || '',
        nameLocation: 'middle',
        nameGap: 50,
        splitArea: {
          show: options.showSplitArea !== false,
        },
        axisLabel: {
          fontSize: styling.fontSize || 12,
        },
      },
      visualMap: {
        show: options.showVisualMap !== false,
        min,
        max,
        calculable: true,
        orient: options.visualMapOrientation || 'vertical',
        left: options.visualMapPosition || 'right',
        top: 'center',
        inRange: {
          color: options.colorScheme || styling.colors || [
            '#313695',
            '#4575b4',
            '#74add1',
            '#abd9e9',
            '#e0f3f8',
            '#ffffbf',
            '#fee090',
            '#fdae61',
            '#f46d43',
            '#d73027',
            '#a50026',
          ],
        },
        text: options.visualMapText || ['High', 'Low'],
        textStyle: {
          fontSize: styling.fontSize || 12,
        },
      },
      series: [
        {
          type: 'heatmap',
          data: heatmapData,
          label: {
            show: options.showLabels !== false,
            fontSize: styling.fontSize || 12,
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: 'rgba(0, 0, 0, 0.5)',
            },
          },
        },
      ],
      ...options.customOptions,
    };
  }
}
