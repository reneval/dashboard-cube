import type {QueryResult, VisualizationConfig} from "@dashboard/core";
import {ChartAdapter} from "../ChartAdapter";
import * as d3 from "d3";

export class D3BarChartAdapter extends ChartAdapter {
  readonly type = 'd3';
  private svg: d3.Selection<SVGSVGElement, unknown, null, undefined> | null = null;
  private containerElement: HTMLDivElement | null = null;
  private config: VisualizationConfig | null = null;
  private currentData: QueryResult | null = null;
  private resizeObserver: ResizeObserver | null = null;

  render(
    data: QueryResult,
    config: VisualizationConfig,
    containerRef: React.RefObject<HTMLDivElement>
  ): void {
    if (!containerRef.current) {
      console.warn('[D3BarChartAdapter] Container ref not available');
      return;
    }

    this.currentData = data;
    this.config = config;
    this.containerElement = containerRef.current;

    // Clear existing chart
    d3.select(containerRef.current).selectAll('*').remove();

    // Transform data to chart format
    const transformedData = this.transformData(data, config.mapping);

    // Get container dimensions
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight || 300;
    const margin = { top: 20, right: 20, bottom: 50, left: 60 };

    // Create SVG
    this.svg = d3
      .select(containerRef.current)
      .append('svg')
      .attr('width', width)
      .attr('height', height);

    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;

    const g = this.svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Create scales
    const x = d3
      .scaleBand()
      .domain(transformedData.categories)
      .range([0, chartWidth])
      .padding(0.2);

    const maxValue = d3.max(
      transformedData.series.flatMap((s) => s.data as number[])
    ) || 0;

    const y = d3
      .scaleLinear()
      .domain([0, maxValue * 1.1]) // Add 10% padding
      .range([chartHeight, 0]);

    // Add axes
    g.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${chartHeight})`)
      .call(d3.axisBottom(x))
      .selectAll('text')
      .attr('transform', 'rotate(-45)')
      .style('text-anchor', 'end')
      .style('font-size', '12px');

    g.append('g')
      .attr('class', 'y-axis')
      .call(d3.axisLeft(y))
      .selectAll('text')
      .style('font-size', '12px');

    // Colors from config or defaults
    const colors = config.styling?.colors || [
      '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b',
    ];

    // Render bars (grouped by default)
    const groupWidth = x.bandwidth();
    const barWidth = groupWidth / transformedData.series.length;

    transformedData.series.forEach((series, seriesIndex) => {
      g.selectAll(`.bar-${seriesIndex}`)
        .data(transformedData.categories)
        .enter()
        .append('rect')
        .attr('class', `bar bar-${seriesIndex}`)
        .attr('x', (d) => (x(d) || 0) + barWidth * seriesIndex)
        .attr('y', (d, i) => y((series.data[i] as number) || 0))
        .attr('width', barWidth - 2)
        .attr('height', (d, i) => chartHeight - y((series.data[i] as number) || 0))
        .attr('fill', colors[seriesIndex % colors.length])
        .attr('rx', 4) // Rounded corners
        .style('cursor', 'pointer')
        .on('click', (event, d) => {
          if (config.options?.onClick) {
            const dataIndex = transformedData.categories.indexOf(d);
            config.options.onClick({
              category: d,
              series: series.name,
              value: series.data[dataIndex],
            });
          }
        })
        .on('mouseover', function() {
          d3.select(this).attr('opacity', 0.7);
        })
        .on('mouseout', function() {
          d3.select(this).attr('opacity', 1);
        });
    });

    // Add legend if multiple series
    if (transformedData.series.length > 1) {
      const legend = this.svg
        .append('g')
        .attr('class', 'legend')
        .attr('transform', `translate(${margin.left}, 5)`);

      transformedData.series.forEach((series, i) => {
        const legendItem = legend
          .append('g')
          .attr('transform', `translate(${i * 120}, 0)`);

        legendItem
          .append('rect')
          .attr('width', 15)
          .attr('height', 15)
          .attr('fill', colors[i % colors.length])
          .attr('rx', 2);

        legendItem
          .append('text')
          .attr('x', 20)
          .attr('y', 12)
          .text(series.name)
          .style('font-size', '12px')
          .style('fill', 'currentColor');
      });
    }

    // Setup resize observer
    this.setupResizeObserver();
  }

  updateData(data: QueryResult): void {
    if (!this.config || !this.containerElement) {
      console.warn('[D3BarChartAdapter] Not initialized');
      return;
    }
    this.currentData = data;
    this.render(data, this.config, { current: this.containerElement });
  }

  updateConfig(config: VisualizationConfig): void {
    if (!this.currentData || !this.containerElement) {
      console.warn('[D3BarChartAdapter] Not initialized');
      return;
    }
    this.config = config;
    this.render(this.currentData, config, { current: this.containerElement });
  }

  resize(): void {
    if (this.currentData && this.config && this.containerElement) {
      this.render(this.currentData, this.config, { current: this.containerElement });
    }
  }

  dispose(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    if (this.containerElement) {
      d3.select(this.containerElement).selectAll('*').remove();
    }

    this.svg = null;
    this.containerElement = null;
    this.config = null;
    this.currentData = null;
  }

  private setupResizeObserver(): void {
    if (!this.containerElement) return;

    // Disconnect existing observer
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }

    // Create new observer
    this.resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        this.resize();
      });
    });

    this.resizeObserver.observe(this.containerElement);
  }

}
