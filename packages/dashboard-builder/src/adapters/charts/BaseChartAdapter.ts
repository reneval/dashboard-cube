import * as echarts from 'echarts';
import type { ECharts, EChartsOption } from 'echarts';
import type { QueryResult, VisualizationConfig } from '@dashboard/core';
import { ChartAdapter } from '../ChartAdapter';

/**
 * BaseChartAdapter - Base class for all ECharts adapters
 *
 * Provides common functionality for chart rendering:
 * - Chart initialization and disposal
 * - Resize handling
 * - Data transformation
 * - Interaction setup
 *
 * Derived classes should implement:
 * - buildChartOption(): Build chart-specific ECharts configuration
 */
export abstract class BaseChartAdapter extends ChartAdapter {
  readonly type = 'echarts';
  protected chart: ECharts | null = null;
  protected config: VisualizationConfig | null = null;
  protected currentData: QueryResult | null = null;
  protected resizeObserver: ResizeObserver | null = null;
  protected containerElement: HTMLDivElement | null = null;
  protected resizeTimeout: number | null = null;
  protected lastResizeTime: number = 0;
  protected readonly RESIZE_THROTTLE_MS = 100; // Throttle resize calls to max once per 100ms

  render(
    data: QueryResult,
    config: VisualizationConfig,
    containerRef: React.RefObject<HTMLDivElement>
  ): void {
    if (!containerRef.current) {
      console.warn('[BaseChartAdapter] Container ref not available');
      return;
    }

    this.currentData = data;
    this.config = config;
    this.containerElement = containerRef.current;

    // Clean up existing chart if it exists
    if (this.chart && !this.chart.isDisposed()) {
      this.chart.dispose();
      this.chart = null;
    }

    // Initialize chart with responsive sizing
    this.chart = echarts.init(containerRef.current, 'light', {
      renderer: 'canvas',
      useDirtyRect: false,
    });

    // Build and set options
    const option = this.buildChartOption(data, config);
    this.chart.setOption(option);

    // Handle window resize (only add once)
    if (!this.containerElement.dataset.resizeListenerAdded) {
      window.addEventListener('resize', this.handleResize);
      this.containerElement.dataset.resizeListenerAdded = 'true';
    }

    // Setup ResizeObserver to detect container size changes
    this.setupResizeObserver();

    // Setup interactions
    this.setupInteractions(config);
  }

  updateData(data: QueryResult): void {
    if (!this.chart || !this.config) {
      console.warn('[BaseChartAdapter] Chart not initialized');
      return;
    }

    this.currentData = data;
    const option = this.buildChartOption(data, this.config);
    this.chart.setOption(option);
  }

  updateConfig(config: VisualizationConfig): void {
    if (!this.chart || !this.currentData) {
      console.warn('[BaseChartAdapter] Chart not initialized');
      return;
    }

    this.config = config;
    const option = this.buildChartOption(this.currentData, config);
    this.chart.setOption(option, true); // true = not merge, replace all
  }

  resize(): void {
    if (this.chart) {
      this.chart.resize();
    }
  }

  dispose(): void {
    window.removeEventListener('resize', this.handleResize);

    // Cleanup resize timeout
    if (this.resizeTimeout) {
      window.clearTimeout(this.resizeTimeout);
      this.resizeTimeout = null;
    }

    // Cleanup ResizeObserver
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    if (this.chart) {
      this.chart.dispose();
      this.chart = null;
    }

    this.containerElement = null;
  }

  /**
   * Abstract method - must be implemented by derived classes
   * Build chart-specific ECharts configuration
   */
  protected abstract buildChartOption(
    data: QueryResult,
    config: VisualizationConfig
  ): EChartsOption;

  /**
   * Build base chart options common to all charts
   */
  protected buildBaseOption(
    config: VisualizationConfig,
    seriesNames: string[]
  ): Partial<EChartsOption> {
    return {
      title: {
        text: config.options?.title || '',
        left: 'center',
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow',
        },
      },
      legend: {
        data: seriesNames,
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
  }

  /**
   * Setup chart interactions
   */
  protected setupInteractions(config: VisualizationConfig): void {
    if (!this.chart) return;

    // Click event
    this.chart.on('click', (params) => {
      console.log('[Chart] Click event:', params);
      // Emit custom event for parent to handle
      if (config.options?.onClick) {
        config.options.onClick(params);
      }
    });

    // Hover event
    this.chart.on('mouseover', (params) => {
      if (config.options?.onHover) {
        config.options.onHover(params);
      }
    });
  }

  /**
   * Setup ResizeObserver to detect container size changes
   * This handles widget resizing in the grid layout
   * Uses throttling to prevent excessive resize calls during drag operations
   */
  protected setupResizeObserver(): void {
    if (!this.containerElement) return;

    // Disconnect existing observer if present
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }

    // Use ResizeObserver to detect when the widget container size changes
    this.resizeObserver = new ResizeObserver((entries) => {
      const now = Date.now();
      const timeSinceLastResize = now - this.lastResizeTime;

      // Clear any pending resize
      if (this.resizeTimeout) {
        window.clearTimeout(this.resizeTimeout);
        this.resizeTimeout = null;
      }

      // Throttle: Only resize if enough time has passed
      if (timeSinceLastResize >= this.RESIZE_THROTTLE_MS) {
        this.performResize();
      } else {
        // Schedule resize for later (debounce)
        this.resizeTimeout = window.setTimeout(() => {
          this.performResize();
          this.resizeTimeout = null;
        }, this.RESIZE_THROTTLE_MS - timeSinceLastResize);
      }
    });

    this.resizeObserver.observe(this.containerElement);
  }

  /**
   * Perform the actual chart resize with RAF optimization
   */
  private performResize(): void {
    requestAnimationFrame(() => {
      if (this.chart && !this.chart.isDisposed()) {
        this.chart.resize();
        this.lastResizeTime = Date.now();
      }
    });
  }

  private handleResize = (): void => {
    this.resize();
  };
}
