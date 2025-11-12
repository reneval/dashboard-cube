import * as echarts from 'echarts';
import type { ECharts, EChartsOption } from 'echarts';
import type { QueryResult, VisualizationConfig } from '@dashboard/core';
import { ChartAdapter } from './ChartAdapter';

export class EChartsAdapter extends ChartAdapter {
  readonly type = 'echarts';
  private chart: ECharts | null = null;
  private config: VisualizationConfig | null = null;
  private currentData: QueryResult | null = null;

  render(
    data: QueryResult,
    config: VisualizationConfig,
    containerRef: React.RefObject<HTMLDivElement>
  ): void {
    console.log('[EChartsAdapter] render() called');
    console.log('[EChartsAdapter] - data:', data);
    console.log('[EChartsAdapter] - config:', config);
    console.log('[EChartsAdapter] - containerRef.current:', containerRef.current);

    if (!containerRef.current) {
      console.warn('[EChartsAdapter] Container ref not available');
      return;
    }

    this.currentData = data;
    this.config = config;

    console.log('[EChartsAdapter] Initializing ECharts instance');
    // Initialize chart (use light theme by default)
    this.chart = echarts.init(containerRef.current, 'light');
    console.log('[EChartsAdapter] ECharts instance created:', this.chart);

    // Build and set options
    console.log('[EChartsAdapter] Building chart options');
    const option = this.buildOption(data, config);
    console.log('[EChartsAdapter] Chart option built:', option);

    console.log('[EChartsAdapter] Setting chart option');
    this.chart.setOption(option);
    console.log('[EChartsAdapter] Chart option set successfully');

    // Handle resize
    window.addEventListener('resize', this.handleResize);

    // Handle interactions
    this.setupInteractions(config);

    console.log('[EChartsAdapter] render() completed');
  }

  updateData(data: QueryResult): void {
    if (!this.chart || !this.config) {
      console.warn('Chart not initialized');
      return;
    }

    this.currentData = data;
    const transformedData = this.transformData(data, this.config.mapping);

    // Update only the series data for better performance
    this.chart.setOption({
      series: this.buildSeries(transformedData, this.config),
      xAxis: {
        data: transformedData.categories,
      },
    });
  }

  updateConfig(config: VisualizationConfig): void {
    if (!this.chart || !this.currentData) {
      console.warn('Chart not initialized');
      return;
    }

    this.config = config;
    const option = this.buildOption(this.currentData, config);
    this.chart.setOption(option, true); // true = not merge, replace all
  }

  resize(): void {
    if (this.chart) {
      this.chart.resize();
    }
  }

  dispose(): void {
    window.removeEventListener('resize', this.handleResize);
    if (this.chart) {
      this.chart.dispose();
      this.chart = null;
    }
  }

  private handleResize = () => {
    this.resize();
  };

  private buildOption(data: QueryResult, config: VisualizationConfig): EChartsOption {
    console.log('[EChartsAdapter] buildOption() called');
    console.log('[EChartsAdapter] - data.data:', data.data);
    console.log('[EChartsAdapter] - config.mapping:', config.mapping);

    const transformedData = this.transformData(data, config.mapping);
    console.log('[EChartsAdapter] - transformedData:', transformedData);
    console.log('[EChartsAdapter] - transformedData.categories:', transformedData.categories);
    console.log('[EChartsAdapter] - transformedData.series:', transformedData.series);

    const chartType = config.chartType || 'line';
    console.log('[EChartsAdapter] - chartType:', chartType);

    const baseOption: EChartsOption = {
      title: {
        text: config.options?.title || '',
        left: 'center',
      },
      tooltip: {
        trigger: chartType === 'pie' ? 'item' : 'axis',
        axisPointer: {
          type: 'shadow',
        },
      },
      legend: {
        data: transformedData.series.map((s: any) => s.name),
        top: 'bottom',
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '10%',
        containLabel: true,
      },
      ...config.options?.customOptions,
    };

    // Chart-specific configurations
    switch (chartType) {
      case 'line':
      case 'bar':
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
          series: this.buildSeries(transformedData, config),
        };

      case 'pie':
        return {
          ...baseOption,
          series: [
            {
              type: 'pie',
              radius: config.options?.radius || '50%',
              data: transformedData.categories.map((category: string, index: number) => ({
                name: category,
                value: Number(transformedData.series[0]?.data[index]) || 0,
              })),
              emphasis: {
                itemStyle: {
                  shadowBlur: 10,
                  shadowOffsetX: 0,
                  shadowColor: 'rgba(0, 0, 0, 0.5)',
                },
              },
            },
          ],
        };

      case 'scatter':
        return {
          ...baseOption,
          xAxis: {
            type: 'value',
            ...config.options?.xAxis,
          },
          yAxis: {
            type: 'value',
            ...config.options?.yAxis,
          },
          series: transformedData.series.map((s: any) => ({
            name: s.name,
            type: 'scatter',
            data: s.data,
            symbolSize: config.options?.symbolSize || 10,
          })),
        };

      case 'heatmap':
        return {
          ...baseOption,
          xAxis: {
            type: 'category',
            data: transformedData.categories,
          },
          yAxis: {
            type: 'category',
            data: Array.isArray(config.mapping.yAxis) ? config.mapping.yAxis : [config.mapping.yAxis || ''],
          },
          visualMap: {
            min: 0,
            max: Math.max(...(transformedData.series[0]?.data.map(d => Number(d)) || [0])),
            calculable: true,
            orient: 'horizontal',
            left: 'center',
            bottom: '15%',
          },
          series: [
            {
              type: 'heatmap',
              data: (transformedData.series[0]?.data || []) as number[][],
              label: {
                show: config.options?.showLabel || false,
              },
            },
          ],
        };

      case 'gauge':
        return {
          ...baseOption,
          series: [
            {
              type: 'gauge',
              detail: {
                formatter: '{value}%',
              },
              data: [
                {
                  value: Number(transformedData.series[0]?.data[0]) || 0,
                  name: config.options?.gaugeName || 'Progress',
                },
              ],
            },
          ],
        };

      default:
        return baseOption;
    }
  }

  private buildSeries(transformedData: any, config: VisualizationConfig): any[] {
    const chartType = config.chartType || 'line';

    return transformedData.series.map((series: any, index: number) => ({
      name: series.name,
      type: chartType,
      data: series.data,
      smooth: config.options?.smooth || false,
      stack: config.options?.stack || undefined,
      areaStyle: config.options?.area ? {} : undefined,
      color: config.styling?.colors?.[index],
      ...config.options?.seriesOptions,
    }));
  }

  private setupInteractions(config: VisualizationConfig): void {
    if (!this.chart || !config.options?.interactions) {
      return;
    }

    const interactions = config.options.interactions;

    if (interactions.onClick) {
      this.chart.on('click', (params) => {
        interactions.onClick(params);
      });
    }

    if (interactions.onHover) {
      this.chart.on('mouseover', (params) => {
        interactions.onHover(params);
      });
    }
  }
}
