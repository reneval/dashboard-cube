import type { QueryResult, VisualizationConfig } from '@dashboard/core';
import { ChartAdapter } from '../ChartAdapter';
import * as d3 from 'd3';

interface BubbleDataPoint {
  x: number;
  y: number;
  size: number;
  category: string;
  label: string;
  originalData: Record<string, unknown>;
}

interface TransformedBubbleData {
  points: BubbleDataPoint[];
  categories: string[];
}

export class D3BubbleChartAdapter extends ChartAdapter {
  readonly type = 'd3';
  private svg: d3.Selection<SVGSVGElement, unknown, null, undefined> | null = null;
  private chartGroup: d3.Selection<SVGGElement, unknown, null, undefined> | null = null;
  private containerElement: HTMLDivElement | null = null;
  private config: VisualizationConfig | null = null;
  private currentData: QueryResult | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private zoomBehavior: d3.ZoomBehavior<SVGSVGElement, unknown> | null = null;
  private tooltip: d3.Selection<HTMLDivElement, unknown, null, undefined> | null = null;

  render(
    data: QueryResult,
    config: VisualizationConfig,
    containerRef: React.RefObject<HTMLDivElement>
  ): void {
    if (!containerRef.current) {
      console.warn('[D3BubbleChartAdapter] Container ref not available');
      return;
    }

    this.currentData = data;
    this.config = config;
    this.containerElement = containerRef.current;

    // Clear existing chart
    d3.select(containerRef.current).selectAll('*').remove();

    // Transform data to bubble format
    const transformedData = this.transformBubbleData(data, config.mapping);

    if (transformedData.points.length === 0) {
      console.warn('[D3BubbleChartAdapter] No data points to render');

      // Show helpful message
      const message = d3
        .select(containerRef.current)
        .append('div')
        .style('display', 'flex')
        .style('align-items', 'center')
        .style('justify-content', 'center')
        .style('height', '100%')
        .style('color', '#6b7280')
        .style('font-size', '14px')
        .style('text-align', 'center')
        .style('padding', '20px');

      message
        .append('div')
        .html(
          '<strong>Bubble Chart Configuration Required</strong><br/><br/>' +
          'Please configure the data mapping with:<br/>' +
          '• <strong>X Axis</strong>: Numeric field for horizontal position<br/>' +
          '• <strong>Y Axis</strong>: Numeric field for vertical position<br/>' +
          '• <strong>Size</strong>: Numeric field for bubble size<br/>' +
          '• <strong>Category</strong> (optional): Field for color-coding'
        );

      return;
    }

    // Get container dimensions
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight || 400;
    const margin = { top: 40, right: 120, bottom: 60, left: 80 };

    // Create SVG
    this.svg = d3
      .select(containerRef.current)
      .append('svg')
      .attr('width', width)
      .attr('height', height);

    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;

    // Create main chart group
    this.chartGroup = this.svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)
      .attr('class', 'chart-content');

    // Create scales
    const xExtent = d3.extent(transformedData.points, (d) => d.x) as [number, number];
    const yExtent = d3.extent(transformedData.points, (d) => d.y) as [number, number];
    const sizeExtent = d3.extent(transformedData.points, (d) => d.size) as [number, number];

    // Add padding to domains
    const xPadding = (xExtent[1] - xExtent[0]) * 0.1 || 1;
    const yPadding = (yExtent[1] - yExtent[0]) * 0.1 || 1;

    const xScale = d3
      .scaleLinear()
      .domain([xExtent[0] - xPadding, xExtent[1] + xPadding])
      .range([0, chartWidth]);

    const yScale = d3
      .scaleLinear()
      .domain([yExtent[0] - yPadding, yExtent[1] + yPadding])
      .range([chartHeight, 0]);

    // Use square root scale for bubble size (better visual perception)
    const minRadius = config.options?.minRadius ?? 5;
    const maxRadius = config.options?.maxRadius ?? 40;
    const sizeScale = d3
      .scaleSqrt()
      .domain([sizeExtent[0], sizeExtent[1]])
      .range([minRadius, maxRadius]);

    // Colors from config or defaults
    const colors = config.styling?.colors || [
      '#3b82f6',
      '#8b5cf6',
      '#ec4899',
      '#f59e0b',
      '#10b981',
      '#06b6d4',
      '#f43f5e',
      '#84cc16',
    ];

    const colorScale = d3
      .scaleOrdinal<string>()
      .domain(transformedData.categories)
      .range(colors);

    // Add grid lines (if enabled)
    if (config.options?.showGrid !== false) {
      this.chartGroup
        .append('g')
        .attr('class', 'grid grid-x')
        .attr('transform', `translate(0,${chartHeight})`)
        .call(
          d3
            .axisBottom(xScale)
            .tickSize(-chartHeight)
            .tickFormat(() => '')
        )
        .style('stroke-opacity', 0.1);

      this.chartGroup
        .append('g')
        .attr('class', 'grid grid-y')
        .call(
          d3
            .axisLeft(yScale)
            .tickSize(-chartWidth)
            .tickFormat(() => '')
        )
        .style('stroke-opacity', 0.1);
    }

    // Add axes
    const xAxisLabel = this.formatFieldName(config.mapping.xAxis as string);
    const yAxisLabel = this.formatFieldName(config.mapping.yAxis as string);

    this.chartGroup
      .append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${chartHeight})`)
      .call(d3.axisBottom(xScale))
      .selectAll('text')
      .style('font-size', '12px');

    this.chartGroup
      .append('g')
      .attr('class', 'y-axis')
      .call(d3.axisLeft(yScale))
      .selectAll('text')
      .style('font-size', '12px');

    // Add axis labels
    this.chartGroup
      .append('text')
      .attr('class', 'x-axis-label')
      .attr('x', chartWidth / 2)
      .attr('y', chartHeight + 45)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', 'currentColor')
      .text(xAxisLabel);

    this.chartGroup
      .append('text')
      .attr('class', 'y-axis-label')
      .attr('transform', 'rotate(-90)')
      .attr('x', -chartHeight / 2)
      .attr('y', -60)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', 'currentColor')
      .text(yAxisLabel);

    // Create tooltip
    this.tooltip = d3
      .select(containerRef.current)
      .append('div')
      .attr('class', 'bubble-chart-tooltip')
      .style('position', 'absolute')
      .style('visibility', 'hidden')
      .style('background-color', 'rgba(0, 0, 0, 0.8)')
      .style('color', 'white')
      .style('padding', '8px 12px')
      .style('border-radius', '6px')
      .style('font-size', '12px')
      .style('pointer-events', 'none')
      .style('z-index', '1000')
      .style('box-shadow', '0 4px 6px rgba(0,0,0,0.3)');

    // Render bubbles
    const bubbles = this.chartGroup
      .append('g')
      .attr('class', 'bubbles')
      .selectAll('.bubble')
      .data(transformedData.points)
      .enter()
      .append('g')
      .attr('class', 'bubble-group')
      .attr('transform', (d) => `translate(${xScale(d.x)},${yScale(d.y)})`);

    bubbles
      .append('circle')
      .attr('class', 'bubble')
      .attr('r', (d) => sizeScale(d.size))
      .attr('fill', (d) => colorScale(d.category))
      .attr('opacity', 0.7)
      .attr('stroke', (d) => d3.color(colorScale(d.category))?.darker(0.5)?.toString() || '#000')
      .attr('stroke-width', 2)
      .style('cursor', 'pointer')
      .on('mouseover', (event, d) => {
        // Highlight bubble
        d3.select(event.currentTarget).attr('opacity', 1).attr('stroke-width', 3);

        // Show tooltip
        const sizeField = this.formatFieldName(config.mapping.size as string);
        this.tooltip
          ?.style('visibility', 'visible')
          .html(
            `
            <div style="font-weight: 600; margin-bottom: 4px;">${d.label}</div>
            <div><strong>${xAxisLabel}:</strong> ${d.x.toFixed(2)}</div>
            <div><strong>${yAxisLabel}:</strong> ${d.y.toFixed(2)}</div>
            <div><strong>${sizeField}:</strong> ${d.size.toFixed(2)}</div>
            <div><strong>Category:</strong> ${d.category}</div>
          `
          );
      })
      .on('mousemove', (event) => {
        this.tooltip
          ?.style('top', `${event.pageY - 10}px`)
          .style('left', `${event.pageX + 10}px`);
      })
      .on('mouseout', (event) => {
        d3.select(event.currentTarget).attr('opacity', 0.7).attr('stroke-width', 2);
        this.tooltip?.style('visibility', 'hidden');
      })
      .on('click', (event, d) => {
        if (config.options?.onClick) {
          config.options.onClick({
            x: d.x,
            y: d.y,
            size: d.size,
            category: d.category,
            label: d.label,
            data: d.originalData,
          });
        }
      });

    // Add labels to larger bubbles (if enabled)
    if (config.options?.showLabels !== false) {
      const labelThreshold = (maxRadius - minRadius) * 0.5 + minRadius;
      bubbles
        .filter((d) => sizeScale(d.size) >= labelThreshold)
        .append('text')
        .attr('class', 'bubble-label')
        .attr('text-anchor', 'middle')
        .attr('dy', '0.3em')
        .style('font-size', '11px')
        .style('font-weight', '600')
        .style('fill', 'white')
        .style('pointer-events', 'none')
        .style('text-shadow', '0 1px 2px rgba(0,0,0,0.8)')
        .text((d) => {
          // Truncate long labels
          const maxLength = Math.floor(sizeScale(d.size) / 4);
          return d.label.length > maxLength ? d.label.slice(0, maxLength) + '...' : d.label;
        });
    }

    // Add legend (if enabled and categories exist)
    if (
      config.options?.showLegend !== false &&
      transformedData.categories.length > 1 &&
      transformedData.categories.length <= 10
    ) {
      const legend = this.svg
        .append('g')
        .attr('class', 'legend')
        .attr('transform', `translate(${width - margin.right + 20}, ${margin.top})`);

      legend
        .append('text')
        .attr('x', 0)
        .attr('y', -10)
        .style('font-size', '12px')
        .style('font-weight', '600')
        .style('fill', 'currentColor')
        .text('Categories');

      transformedData.categories.forEach((category, i) => {
        const legendItem = legend
          .append('g')
          .attr('transform', `translate(0, ${i * 25})`);

        legendItem
          .append('circle')
          .attr('r', 6)
          .attr('cx', 6)
          .attr('cy', 6)
          .attr('fill', colorScale(category))
          .attr('opacity', 0.7);

        legendItem
          .append('text')
          .attr('x', 20)
          .attr('y', 10)
          .text(category.length > 15 ? category.slice(0, 15) + '...' : category)
          .style('font-size', '11px')
          .style('fill', 'currentColor');
      });
    }

    // Setup zoom and pan (if enabled)
    if (config.options?.enableZoom !== false) {
      this.setupZoomBehavior(xScale, yScale, sizeScale, colorScale, transformedData);
    }

    // Setup resize observer
    this.setupResizeObserver();
  }

  private setupZoomBehavior(
    xScale: d3.ScaleLinear<number, number>,
    yScale: d3.ScaleLinear<number, number>,
    sizeScale: d3.ScalePower<number, number>,
    colorScale: d3.ScaleOrdinal<string, string>,
    transformedData: TransformedBubbleData
  ): void {
    if (!this.svg || !this.chartGroup) return;

    this.zoomBehavior = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.5, 10]) // Min and max zoom levels
      .on('zoom', (event) => {
        if (!this.chartGroup) return;

        // Apply zoom transform to chart content
        this.chartGroup.attr('transform', event.transform);
      });

    this.svg.call(this.zoomBehavior);
  }

  private transformBubbleData(data: QueryResult, mapping: any): TransformedBubbleData {
    if (!data.data.length) {
      return { points: [], categories: [] };
    }

    // Extract and validate fields first
    const xField = mapping?.xAxis as string;
    const yField = (Array.isArray(mapping?.yAxis) ? mapping.yAxis[0] : mapping?.yAxis) as string;
    const sizeField = mapping?.size as string;

    // Validate required fields
    if (!xField || !yField || !sizeField) {
      console.warn('[D3BubbleChartAdapter] Missing required fields. Need xAxis, yAxis, and size fields.');
      console.warn('[D3BubbleChartAdapter] Current mapping:', mapping);
      return { points: [], categories: [] };
    }

    // Only extract optional fields after validation
    const categoryField = (mapping.series || mapping.category) as string | undefined;
    const labelField = (mapping.label || xField) as string;

    const points: BubbleDataPoint[] = data.data
      .map((row) => {
        const x = this.getFieldValue(row, xField);
        const y = this.getFieldValue(row, yField);
        const size = this.getFieldValue(row, sizeField);
        const category = categoryField ? String(this.getFieldValue(row, categoryField)) : 'default';
        const label = String(this.getFieldValue(row, labelField) || '');

        // Convert to numbers
        const xNum = typeof x === 'number' ? x : parseFloat(String(x));
        const yNum = typeof y === 'number' ? y : parseFloat(String(y));
        const sizeNum = typeof size === 'number' ? size : parseFloat(String(size));

        // Validate data
        if (isNaN(xNum) || isNaN(yNum) || isNaN(sizeNum)) {
          console.warn('[D3BubbleChartAdapter] Invalid data point:', { x, y, size });
          return null;
        }

        return {
          x: xNum,
          y: yNum,
          size: sizeNum,
          category,
          label,
          originalData: row,
        };
      })
      .filter((point): point is BubbleDataPoint => point !== null);

    const categories = Array.from(new Set(points.map((p) => p.category)));

    return { points, categories };
  }

  updateData(data: QueryResult): void {
    if (!this.config || !this.containerElement) {
      console.warn('[D3BubbleChartAdapter] Not initialized');
      return;
    }
    this.currentData = data;
    this.render(data, this.config, { current: this.containerElement });
  }

  updateConfig(config: VisualizationConfig): void {
    if (!this.currentData || !this.containerElement) {
      console.warn('[D3BubbleChartAdapter] Not initialized');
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
    this.chartGroup = null;
    this.containerElement = null;
    this.config = null;
    this.currentData = null;
    this.zoomBehavior = null;
    this.tooltip = null;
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
