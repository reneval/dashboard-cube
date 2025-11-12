import type { EChartsOption } from 'echarts';
import type { QueryResult, VisualizationConfig } from '@dashboard/core';
import { BaseChartAdapter } from './BaseChartAdapter';

/**
 * GaugeAdapter - ECharts Gauge Chart
 *
 * Renders gauge charts to show progress or KPI values
 * Supports:
 * - Single or multiple gauges
 * - Custom ranges and colors
 * - Min/max values
 * - Custom formatting
 */
export class GaugeAdapter extends BaseChartAdapter {
  protected buildChartOption(
    data: QueryResult,
    config: VisualizationConfig
  ): EChartsOption {
    const transformedData = this.transformData(data, config.mapping);
    const options = config.options || {};
    const styling = config.styling || {};

    // Extract gauge value (first data point of first series)
    const value = transformedData.series[0]?.data[0] ?? 0;
    const name = transformedData.series[0]?.name || 'Value';

    // Define color ranges for gauge
    const axisLine = {
      lineStyle: {
        width: options.gaugeWidth || 30,
        color: options.colorRanges || [
          [0.2, '#91cc75'], // Green for 0-20%
          [0.4, '#fac858'], // Yellow for 20-40%
          [0.6, '#ee6666'], // Orange for 40-60%
          [0.8, '#73c0de'], // Blue for 60-80%
          [1, '#5470c6'],   // Purple for 80-100%
        ],
      },
    };

    return {
      tooltip: {
        formatter: '{a} <br/>{b} : {c}' + (options.unit || ''),
      },
      series: [
        {
          type: 'gauge',
          name: name,
          min: options.min || 0,
          max: options.max || 100,
          startAngle: options.startAngle || 225,
          endAngle: options.endAngle || -45,
          splitNumber: options.splitNumber || 10,
          axisLine,
          pointer: {
            length: options.pointerLength || '60%',
            width: options.pointerWidth || 6,
          },
          axisTick: {
            show: options.showTick !== false,
            distance: -30,
            length: 8,
            lineStyle: {
              color: '#fff',
              width: 2,
            },
          },
          splitLine: {
            show: options.showSplitLine !== false,
            distance: -30,
            length: 30,
            lineStyle: {
              color: '#fff',
              width: 4,
            },
          },
          axisLabel: {
            show: options.showLabels !== false,
            distance: 40,
            color: styling.colors?.[0] || '#464646',
            fontSize: styling.fontSize || 12,
            formatter: (value: number) => {
              if (options.labelFormat) {
                return options.labelFormat.replace('{value}', String(value));
              }
              return String(value);
            },
          },
          anchor: {
            show: options.showAnchor !== false,
            showAbove: true,
            size: 25,
            itemStyle: {
              borderWidth: 10,
            },
          },
          title: {
            show: options.showTitle !== false,
            offsetCenter: [0, '70%'],
            fontSize: styling.fontSize || 14,
            color: styling.colors?.[0] || '#464646',
          },
          detail: {
            show: options.showDetail !== false,
            valueAnimation: true,
            formatter: (value: number) => {
              const unit = options.unit || '';
              if (options.detailFormat) {
                return options.detailFormat.replace('{value}', String(value)) + unit;
              }
              return value + unit;
            },
            color: 'inherit',
            fontSize: (styling.fontSize || 14) * 2,
            offsetCenter: [0, '0%'],
          },
          data: [
            {
              value,
              name,
            },
          ],
        },
      ],
      ...options.customOptions,
    };
  }
}
