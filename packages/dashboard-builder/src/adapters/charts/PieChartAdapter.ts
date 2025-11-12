import type { EChartsOption } from 'echarts';
import type { QueryResult, VisualizationConfig, DataMapping } from '@dashboard/core';
import { BaseChartAdapter } from './BaseChartAdapter';

/**
 * PieChartAdapter - ECharts Pie/Donut Chart
 *
 * Renders pie and donut charts (donut is pie with innerRadius > 0)
 * Supports:
 * - Standard pie and donut variants
 * - Labels and legends
 * - Multiple data series
 * - Custom colors
 */
export class PieChartAdapter extends BaseChartAdapter {
  /**
   * Override transformData to handle pie chart specific data structure
   * Pie charts need category names paired with their values
   */
  protected transformData(data: QueryResult, mapping: DataMapping): {
    categories: string[];
    series: Array<{ name: string; data: unknown[]; type: string }>;
    total: number;
  } {
    console.log('[PieChartAdapter] transformData - Input data:', {
      rowCount: data.rowCount,
      dataLength: data.data.length,
      firstRow: data.data[0],
      mapping,
    });

    // Validate input data
    if (!data.data || data.data.length === 0) {
      console.warn('[PieChartAdapter] No data to transform');
      return { categories: [], series: [], total: 0 };
    }

    if (!mapping.xAxis || !mapping.yAxis) {
      console.error('[PieChartAdapter] Missing xAxis or yAxis in mapping:', mapping);
      return { categories: [], series: [], total: 0 };
    }

    // Use base transformation
    const transformed = super.transformData(data, mapping);

    console.log('[PieChartAdapter] transformData - Output:', {
      categoriesCount: transformed.categories.length,
      seriesCount: transformed.series.length,
      firstCategory: transformed.categories[0],
      firstSeriesData: transformed.series[0]?.data.slice(0, 3),
    });

    return transformed;
  }

  /**
   * Validate that pie chart data is ready to render
   */
  private validatePieData(transformedData: {
    categories: string[];
    series: Array<{ name: string; data: unknown[]; type: string }>;
  }): { isValid: boolean; error?: string } {
    // Check if we have any series
    if (!transformedData.series || transformedData.series.length === 0) {
      return { isValid: false, error: 'No series data available. Check your yAxis mapping.' };
    }

    // Check if first series has data
    const firstSeries = transformedData.series[0];
    if (!firstSeries || !firstSeries.data || firstSeries.data.length === 0) {
      return { isValid: false, error: 'Series data is empty. Check your query results.' };
    }

    // Check if we have categories
    if (!transformedData.categories || transformedData.categories.length === 0) {
      return { isValid: false, error: 'No categories available. Check your xAxis mapping.' };
    }

    // Check if categories and data have same length
    if (transformedData.categories.length !== firstSeries.data.length) {
      console.warn('[PieChartAdapter] Category count does not match data count:', {
        categories: transformedData.categories.length,
        data: firstSeries.data.length,
      });
      // This is a warning but not fatal - we'll handle it
    }

    // Check if data contains valid numeric values
    const hasInvalidData = firstSeries.data.some(
      (value) => value === null || value === undefined || (typeof value !== 'number' && isNaN(Number(value)))
    );
    if (hasInvalidData) {
      return { isValid: false, error: 'Data contains non-numeric values. Pie charts require numeric data.' };
    }

    return { isValid: true };
  }

  /**
   * Build chart option with enhanced error handling and validation
   */
  protected buildChartOption(
    data: QueryResult,
    config: VisualizationConfig
  ): EChartsOption {
    console.log('[PieChartAdapter] buildChartOption - Starting with config:', {
      chartType: config.chartType,
      mapping: config.mapping,
      hasOptions: !!config.options,
    });

    const transformedData = this.transformData(data, config.mapping);
    const options = config.options || {};
    const styling = config.styling || {};

    // Validate data before building chart
    const validation = this.validatePieData(transformedData);
    if (!validation.isValid) {
      console.error('[PieChartAdapter] Data validation failed:', validation.error);

      // Return empty chart with title showing error
      return {
        title: {
          text: 'No Data Available',
          subtext: validation.error || 'Please check your data source and configuration',
          left: 'center',
          top: 'center',
          textStyle: {
            fontSize: 16,
            color: '#666',
          },
          subtextStyle: {
            fontSize: 12,
            color: '#999',
          },
        },
        series: [],
      };
    }

    // Build series data from transformed data
    const firstSeries = transformedData.series[0];
    const seriesData = firstSeries.data.map((value, index) => {
      const categoryName = transformedData.categories[index] || `Item ${index + 1}`;
      const numericValue = typeof value === 'number' ? value : Number(value);

      return {
        name: categoryName,
        value: numericValue,
      };
    }).filter((item) => !isNaN(item.value) && item.value > 0); // Filter out invalid or zero values

    console.log('[PieChartAdapter] buildChartOption - Built series data:', {
      itemCount: seriesData.length,
      sample: seriesData.slice(0, 3),
      totalValue: seriesData.reduce((sum, item) => sum + item.value, 0),
    });

    // If no valid data after filtering, show empty state
    if (seriesData.length === 0) {
      console.warn('[PieChartAdapter] No valid data items after filtering');
      return {
        title: {
          text: 'No Valid Data',
          subtext: 'All values are zero or invalid',
          left: 'center',
          top: 'center',
          textStyle: {
            fontSize: 16,
            color: '#666',
          },
        },
        series: [],
      };
    }

    const chartOption: EChartsOption = {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)',
      },
      legend: {
        show: options.showLegend !== false,
        orient: options.legendOrientation || 'horizontal',
        left: options.legendPosition || 'center',
        bottom: 0,
      },
      series: [
        {
          type: 'pie',
          radius: options.innerRadius
            ? [options.innerRadius, options.outerRadius || '70%']
            : options.outerRadius || '70%',
          center: ['50%', '50%'],
          data: seriesData,
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)',
            },
          },
          label: {
            show: options.showLabels !== false,
            formatter: options.labelFormat || '{b}: {d}%',
            fontSize: styling.fontSize || 12,
          },
          labelLine: {
            show: options.showLabelLines !== false,
          },
          itemStyle: {
            borderRadius: options.borderRadius || 0,
            borderColor: '#fff',
            borderWidth: 2,
          },
        },
      ],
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

    console.log('[PieChartAdapter] buildChartOption - Chart built successfully');
    return chartOption;
  }
}
