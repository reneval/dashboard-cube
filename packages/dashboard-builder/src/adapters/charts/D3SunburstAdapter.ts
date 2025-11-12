import type { QueryResult, VisualizationConfig } from '@dashboard/core';
import { ChartAdapter } from '../ChartAdapter';
import * as d3 from 'd3';

interface HierarchyNode {
  name: string;
  value?: number;
  children?: HierarchyNode[];
}

/**
 * D3SunburstAdapter - Zoomable sunburst chart visualization
 *
 * Features:
 * - Hierarchical data visualization
 * - Click-to-zoom functionality with smooth transitions
 * - Color coding by depth/category
 * - Tooltips on hover
 * - Breadcrumb trail
 * - Responsive resizing
 */
export class D3SunburstAdapter extends ChartAdapter {
  readonly type = 'd3';
  private svg: d3.Selection<SVGSVGElement, unknown, null, undefined> | null = null;
  private containerElement: HTMLDivElement | null = null;
  private config: VisualizationConfig | null = null;
  private currentData: QueryResult | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private currentRoot: d3.HierarchyRectangularNode<HierarchyNode> | null = null;

  render(
    data: QueryResult,
    config: VisualizationConfig,
    containerRef: React.RefObject<HTMLDivElement>
  ): void {
    if (!containerRef.current) {
      console.warn('[D3SunburstAdapter] Container ref not available');
      return;
    }

    this.currentData = data;
    this.config = config;
    this.containerElement = containerRef.current;

    // Clear existing chart
    d3.select(containerRef.current).selectAll('*').remove();

    // Transform data to hierarchical format
    const hierarchyData = this.transformToHierarchy(data, config);

    if (!hierarchyData) {
      console.warn('[D3SunburstAdapter] No hierarchy data available');
      return;
    }

    // Get container dimensions
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight || 500;
    const radius = Math.min(width, height) / 2;

    // Create SVG
    this.svg = d3
      .select(containerRef.current)
      .append('svg')
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', `${-width / 2} ${-height / 2} ${width} ${height}`)
      .style('font', '10px sans-serif');

    // Create hierarchy and partition layout
    const root = d3
      .hierarchy<HierarchyNode>(hierarchyData)
      .sum((d) => d.value || 0)
      .sort((a, b) => (b.value || 0) - (a.value || 0));

    const partition = d3
      .partition<HierarchyNode>()
      .size([2 * Math.PI, radius]);

    partition(root);

    // Color scale based on depth
    // Support color schemes: 'blue', 'purple', 'rainbow', 'warm', 'cool', or custom
    const colorSchemes: Record<string, string[]> = {
      blue: ['#dbeafe', '#93c5fd', '#3b82f6', '#1d4ed8', '#1e3a8a'],
      purple: ['#f3e8ff', '#c084fc', '#9333ea', '#7e22ce', '#581c87'],
      rainbow: ['#ef4444', '#f59e0b', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899'],
      warm: ['#fef3c7', '#fbbf24', '#f97316', '#dc2626', '#991b1b'],
      cool: ['#cffafe', '#22d3ee', '#06b6d4', '#0891b2', '#164e63'],
    };

    const colorScheme = config.options?.colorScheme as string;
    const colors = colorSchemes[colorScheme] || config.styling?.colors || colorSchemes.blue;

    const colorScale = (d: d3.HierarchyRectangularNode<HierarchyNode>) => {
      if (d.depth === 0) return '#f3f4f6';
      const colorIndex = (d.depth - 1) % colors.length;
      return colors[colorIndex];
    };

    // Arc generator
    // Support innerRadius option for donut-style visualization
    const innerRadiusOffset = config.options?.innerRadius ?? 0;
    const arc = d3
      .arc<d3.HierarchyRectangularNode<HierarchyNode>>()
      .startAngle((d) => d.x0)
      .endAngle((d) => d.x1)
      .padAngle((d) => Math.min((d.x1 - d.x0) / 2, 0.005))
      .padRadius(radius / 2)
      .innerRadius((d) => Math.max(d.y0, innerRadiusOffset))
      .outerRadius((d) => d.y1 - 1);

    // Create main group
    const g = this.svg.append('g');

    // Create tooltip
    const tooltip = d3
      .select(containerRef.current)
      .append('div')
      .attr('class', 'sunburst-tooltip')
      .style('position', 'absolute')
      .style('visibility', 'hidden')
      .style('background-color', 'rgba(0, 0, 0, 0.8)')
      .style('color', 'white')
      .style('padding', '8px 12px')
      .style('border-radius', '4px')
      .style('font-size', '12px')
      .style('pointer-events', 'none')
      .style('z-index', '1000');

    // Create breadcrumb trail container
    const breadcrumb = d3
      .select(containerRef.current)
      .append('div')
      .attr('class', 'sunburst-breadcrumb')
      .style('position', 'absolute')
      .style('top', '10px')
      .style('left', '10px')
      .style('font-size', '12px')
      .style('color', '#666')
      .style('pointer-events', 'none');

    // Store the current focused node
    this.currentRoot = root;

    // Create paths for each arc
    const paths = g
      .selectAll('path')
      .data(root.descendants().filter((d) => d.depth > 0))
      .join('path')
      .attr('fill', (d) => colorScale(d))
      .attr('fill-opacity', 0.9)
      .attr('d', arc)
      .style('cursor', 'pointer')
      .on('click', (event, d) => this.clicked(event, d, g, arc, root, breadcrumb, config))
      .on('mouseover', function (event, d) {
        d3.select(this).attr('fill-opacity', 1);
        const percentage = ((d.value || 0) / (root.value || 1)) * 100;
        tooltip
          .style('visibility', 'visible')
          .html(
            `<strong>${d.data.name}</strong><br/>` +
            `Value: ${d.value?.toLocaleString() || 0}<br/>` +
            `${percentage.toFixed(1)}% of total`
          );
      })
      .on('mousemove', (event) => {
        tooltip
          .style('top', `${event.layerY + 10}px`)
          .style('left', `${event.layerX + 10}px`);
      })
      .on('mouseout', function () {
        d3.select(this).attr('fill-opacity', 0.9);
        tooltip.style('visibility', 'hidden');
      });

    // Add text labels (if enabled)
    if (config.options?.showLabels !== false) {
      g.selectAll('text')
        .data(root.descendants().filter((d) => d.depth > 0 && (d.x1 - d.x0) > 0.03))
        .join('text')
        .attr('transform', (d) => {
          const x = (((d.x0 + d.x1) / 2) * 180) / Math.PI;
          const y = (d.y0 + d.y1) / 2;
          return `rotate(${x - 90}) translate(${y},0) rotate(${x < 180 ? 0 : 180})`;
        })
        .attr('dy', '0.35em')
        .attr('text-anchor', 'middle')
        .attr('pointer-events', 'none')
        .attr('fill', 'white')
        .attr('font-size', '10px')
        .text((d) => {
          const name = d.data.name;
          return name.length > 15 ? name.substring(0, 15) + '...' : name;
        });
    }

    // Initialize breadcrumb
    this.updateBreadcrumb(root, breadcrumb);

    // Add center circle for returning to parent
    g.append('circle')
      .attr('r', radius / 3)
      .attr('fill', '#fff')
      .attr('fill-opacity', 0.1)
      .attr('stroke', '#ddd')
      .attr('stroke-width', 2)
      .style('cursor', 'pointer')
      .on('click', () => {
        if (this.currentRoot && this.currentRoot.parent) {
          this.clicked(null, this.currentRoot.parent, g, arc, root, breadcrumb, config);
        }
      });

    // Setup resize observer
    this.setupResizeObserver();
  }

  /**
   * Handle click event for zooming
   */
  private clicked(
    event: any,
    p: d3.HierarchyRectangularNode<HierarchyNode>,
    g: d3.Selection<SVGGElement, unknown, null, undefined>,
    arc: d3.Arc<any, d3.HierarchyRectangularNode<HierarchyNode>>,
    root: d3.HierarchyRectangularNode<HierarchyNode>,
    breadcrumb: d3.Selection<HTMLDivElement, unknown, null, undefined>,
    config: VisualizationConfig
  ): void {
    if (event) event.stopPropagation();

    // Don't zoom on root
    if (!p.parent && p === root) return;

    this.currentRoot = p;

    // Update breadcrumb
    this.updateBreadcrumb(p, breadcrumb);

    // Transition all arcs (use configured duration or default to 750ms)
    const transitionDuration = config.options?.transitionDuration ?? 750;
    const t = g.transition().duration(transitionDuration);

    // Update arc visibility and position
    g.selectAll('path')
      .transition(t as any)
      .attrTween('d', (d: any) => {
        const i = d3.interpolate(
          { x0: d.x0, x1: d.x1, y0: d.y0, y1: d.y1 },
          {
            x0: Math.max(0, Math.min(1, (d.x0 - p.x0) / (p.x1 - p.x0))) * 2 * Math.PI,
            x1: Math.max(0, Math.min(1, (d.x1 - p.x0) / (p.x1 - p.x0))) * 2 * Math.PI,
            y0: Math.max(0, d.y0 - p.depth),
            y1: Math.max(0, d.y1 - p.depth),
          }
        );
        return (t: number) => arc(i(t) as any);
      })
      .attr('fill-opacity', (d: any) => (this.arcVisible(d, p) ? 0.9 : 0))
      .style('pointer-events', (d: any) => (this.arcVisible(d, p) ? 'auto' : 'none'));

    // Update text labels
    g.selectAll('text')
      .transition(t as any)
      .attr('fill-opacity', (d: any) => (this.labelVisible(d, p) ? 1 : 0))
      .attrTween('transform', (d: any) => {
        return () => {
          const x = (((d.x0 + d.x1) / 2) * 180) / Math.PI;
          const y = (d.y0 + d.y1) / 2;
          return `rotate(${x - 90}) translate(${y},0) rotate(${x < 180 ? 0 : 180})`;
        };
      });

    // Trigger onClick callback if configured
    if (config.options?.onClick) {
      config.options.onClick({
        name: p.data.name,
        value: p.value,
        depth: p.depth,
      });
    }
  }

  /**
   * Check if arc should be visible
   */
  private arcVisible(
    d: d3.HierarchyRectangularNode<HierarchyNode>,
    p: d3.HierarchyRectangularNode<HierarchyNode>
  ): boolean {
    return d.y1 <= 3 && d.y0 >= 1 && d.x1 > d.x0;
  }

  /**
   * Check if label should be visible
   */
  private labelVisible(
    d: d3.HierarchyRectangularNode<HierarchyNode>,
    p: d3.HierarchyRectangularNode<HierarchyNode>
  ): boolean {
    return d.y1 <= 3 && d.y0 >= 1 && (d.x1 - d.x0) * (d.y1 - d.y0) > 0.03;
  }

  /**
   * Update breadcrumb trail
   */
  private updateBreadcrumb(
    node: d3.HierarchyRectangularNode<HierarchyNode>,
    breadcrumb: d3.Selection<HTMLDivElement, unknown, null, undefined>
  ): void {
    const ancestors = node.ancestors().reverse().slice(1); // Remove root
    const trail = ancestors.map((d) => d.data.name).join(' › ');
    breadcrumb.text(trail || 'All Data');
  }

  /**
   * Transform flat data to hierarchical structure
   */
  private transformToHierarchy(data: QueryResult, config: VisualizationConfig): HierarchyNode | null {
    if (!data.data.length) return null;

    const mapping = config.mapping;

    // If hierarchical structure is provided in config
    if (config.options?.hierarchyField) {
      // Assume data is already hierarchical
      return data.data[0] as any;
    }

    // Otherwise, build hierarchy from flat data
    // Assume first column is category/name, second is value
    const nameField = mapping.xAxis || Object.keys(data.data[0])[0];
    const valueField = mapping.yAxis?.[0] || mapping.yAxis || Object.keys(data.data[0])[1];

    const root: HierarchyNode = {
      name: 'root',
      children: data.data.map((row) => ({
        name: String(this.getFieldValue(row, nameField as string) || 'Unknown'),
        value: Number(this.getFieldValue(row, valueField as string) || 0),
      })),
    };

    return root;
  }

  updateData(data: QueryResult): void {
    if (!this.config || !this.containerElement) {
      console.warn('[D3SunburstAdapter] Not initialized');
      return;
    }
    this.currentData = data;
    this.render(data, this.config, { current: this.containerElement });
  }

  updateConfig(config: VisualizationConfig): void {
    if (!this.currentData || !this.containerElement) {
      console.warn('[D3SunburstAdapter] Not initialized');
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
    this.currentRoot = null;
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
