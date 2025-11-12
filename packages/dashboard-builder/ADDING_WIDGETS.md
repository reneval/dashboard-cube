# Adding Custom Widgets to Dashboard Builder

This guide explains how to add new widget types to the `@dashboard/dashboard-builder` package. We'll use a D3.js bar chart as a concrete example throughout.

## Table of Contents

1. [Introduction](#introduction)
2. [Architecture Overview](#architecture-overview)
3. [Quick Start](#quick-start)
4. [Detailed Tutorial: D3 Bar Chart](#detailed-tutorial-d3-bar-chart)
5. [API Reference](#api-reference)
6. [Best Practices](#best-practices)
7. [Testing](#testing)
8. [Common Pitfalls](#common-pitfalls)
9. [Examples](#examples)

---

## Introduction

### When to Create a New Widget

Create a new widget type when you need to:
- Use a different visualization library (D3, Plotly, Chart.js, etc.)
- Implement a unique chart type not supported by ECharts
- Create a specialized display format (calendars, networks, maps, etc.)
- Build a custom interactive component

### What You'll Need

- TypeScript knowledge
- Understanding of React lifecycle
- Familiarity with the visualization library you want to use
- ~30 minutes for basic widgets, ~2 hours for complex ones

---

## Architecture Overview

The dashboard-builder follows a **three-layer architecture**:

```
┌─────────────────────────────────────────────────────────┐
│                     Widget Layer                         │
│  (React components - data fetching & permissions)        │
│  • BaseWidget.tsx - Abstract base class                  │
│  • D3BarChartWidget.tsx - Your widget component          │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│                    Adapter Layer                         │
│  (Visualization adapters - data transformation)          │
│  • ChartAdapter.ts - Abstract adapter interface          │
│  • D3BarChartAdapter.ts - Your adapter implementation    │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│                  Rendering Layer                         │
│  (DOM/Canvas rendering via visualization library)        │
│  • D3.js, ECharts, Plotly, etc.                          │
└─────────────────────────────────────────────────────────┘
```

### Data Flow

```
API Request
    ↓
BaseWidget.fetchData()
    ↓
BaseWidget.renderContent(data)
    ↓
Widget Component
    ↓
Adapter.render(data, config, container)
    ↓
Adapter.transformData()
    ↓
Visualization Library
    ↓
DOM/Canvas
```

### Key Components

**1. BaseWidget** (`src/components/widgets/BaseWidget.tsx`)
- Handles data fetching with ABAC enforcement
- Manages permissions and field masking
- Provides auto-refresh functionality
- Renders widget container UI (header, actions)
- Abstract class - must implement `renderContent()`

**2. Adapter** (`src/adapters/ChartAdapter.ts`)
- Transforms data to library-specific format
- Handles rendering and updates
- Manages resize and disposal
- Interface - must implement 5 methods

**3. Registry** (`src/components/widgets/chartRegistry.tsx`)
- Maps chart type strings to widget classes
- Used by ChartWidgetFactory for dynamic selection
- Enables runtime type validation

---

## Quick Start

For experienced developers, here's the checklist:

### Files to Create/Modify (8 total)

- [ ] `src/adapters/charts/D3BarChartAdapter.ts` - Create adapter
- [ ] `src/components/widgets/charts/D3BarChartWidget.tsx` - Create widget
- [ ] `src/adapters/charts/index.ts` - Export adapter
- [ ] `src/components/widgets/charts/index.ts` - Export widget
- [ ] `src/components/widgets/chartRegistry.tsx` - Register chart type
- [ ] `packages/core/src/types/dashboard.types.ts` - Add TypeScript type
- [ ] `src/components/sidebar/WidgetPalette.tsx` - Add palette template
- [ ] `package.json` - Add dependencies

### Required Interfaces

```typescript
// Adapter must implement:
interface ChartAdapter {
  render(data: QueryResult, config: VisualizationConfig, containerRef: React.RefObject<HTMLDivElement>): void;
  updateData(data: QueryResult): void;
  updateConfig(config: VisualizationConfig): void;
  resize(): void;
  dispose(): void;
}

// Widget must implement:
abstract class BaseWidget {
  protected abstract renderContent(data: QueryResult): React.ReactNode;
  // Optional hooks:
  protected onBeforeFetch(): boolean;
  protected onAfterFetch(data: QueryResult): QueryResult;
  protected onCleanup(): void;
}
```

### Commands

```bash
# Install dependencies
npm install d3 @types/d3

# Test your widget
npm run test

# Build the package
npm run build
```

---

## Detailed Tutorial: D3 Bar Chart

Let's create a complete D3.js bar chart widget from scratch.

### Step 1: Install Dependencies

```bash
cd packages/dashboard-builder
npm install d3 @types/d3
```

Update `package.json`:

```json
{
  "dependencies": {
    "d3": "^7.9.0",
    // ... other dependencies
  },
  "devDependencies": {
    "@types/d3": "^7.4.3",
    // ... other devDependencies
  }
}
```

### Step 2: Create the Adapter

Create `src/adapters/charts/D3BarChartAdapter.ts`:

```typescript
import * as d3 from 'd3';
import type { QueryResult, VisualizationConfig } from '@dashboard/core';
import { ChartAdapter } from '../ChartAdapter';

/**
 * D3BarChartAdapter - D3.js bar chart visualization adapter
 *
 * Supports:
 * - Vertical and horizontal bars
 * - Stacked bars
 * - Grouped bars
 * - Custom styling and interactions
 */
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
```

### Step 3: Create the Widget Component

Create `src/components/widgets/charts/D3BarChartWidget.tsx`:

```typescript
import React, { useRef, useEffect } from 'react';
import type { QueryResult } from '@dashboard/core';
import { BaseWidget, type BaseWidgetProps } from '../BaseWidget';
import { D3BarChartAdapter } from '../../../adapters/charts/D3BarChartAdapter';

/**
 * D3BarChartWidget - D3.js bar chart visualization widget
 *
 * Extends BaseWidget to provide D3 bar chart rendering with:
 * - Vertical and horizontal bars
 * - Stacked and grouped layouts
 * - Custom styling and interactions
 * - Responsive resizing
 */
export class D3BarChartWidget extends BaseWidget<BaseWidgetProps> {
  private chartRef = React.createRef<HTMLDivElement>();
  private adapter: D3BarChartAdapter | null = null;

  protected renderContent(data: QueryResult): React.ReactNode {
    return (
      <D3BarChartRenderer
        ref={this.chartRef}
        data={data}
        config={this.props.widget.visualization}
        onMount={(adapter) => {
          this.adapter = adapter;
        }}
      />
    );
  }

  protected onCleanup(): void {
    if (this.adapter) {
      this.adapter.dispose();
      this.adapter = null;
    }
  }

  // Optional: Customize loading skeleton
  protected renderSkeleton(): React.ReactNode {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-muted rounded w-3/4"></div>
        <div className="h-64 bg-muted rounded"></div>
      </div>
    );
  }
}

// Functional component for chart rendering
interface D3BarChartRendererProps {
  data: QueryResult;
  config: any;
  onMount: (adapter: D3BarChartAdapter) => void;
}

const D3BarChartRenderer = React.forwardRef<HTMLDivElement, D3BarChartRendererProps>(
  ({ data, config, onMount }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const adapterRef = useRef<D3BarChartAdapter | null>(null);

    useEffect(() => {
      if (!containerRef.current) return;

      // Initialize adapter on first render
      if (!adapterRef.current) {
        adapterRef.current = new D3BarChartAdapter();
        onMount(adapterRef.current);
      }

      // Render chart
      adapterRef.current.render(
        data,
        config,
        containerRef as React.RefObject<HTMLDivElement>
      );

      // Cleanup on unmount
      return () => {
        if (adapterRef.current) {
          adapterRef.current.dispose();
          adapterRef.current = null;
        }
      };
    }, [data, config, onMount]);

    return (
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '100%',
          minHeight: '300px',
        }}
      />
    );
  }
);

D3BarChartRenderer.displayName = 'D3BarChartRenderer';
```

### Step 4: Register in Chart Registry

Update `src/components/widgets/chartRegistry.tsx`:

```typescript
import React from 'react';
import type { Widget, DataContext } from '@dashboard/core';
import { LineChartWidget } from './charts';
import { D3BarChartWidget } from './charts';  // ADD THIS IMPORT

/**
 * Chart Registry - Maps chart types to their component classes
 *
 * Currently supports: line, d3bar
 */

// UPDATE: Add 'd3bar' to the type union
export type ChartType = 'line' | 'd3bar';

export interface ChartWidgetClass {
  new (props: any): React.Component;
}

// ADD: Register the D3 bar chart
export const chartRegistry: Record<ChartType, ChartWidgetClass> = {
  line: LineChartWidget,
  d3bar: D3BarChartWidget,  // NEW LINE
};

// ... rest of the file remains the same
```

### Step 5: Export Components

**5a. Export the adapter** - Update `src/adapters/charts/index.ts`:

```typescript
/**
 * Chart Adapters - Individual adapters for each chart type
 */

export { BaseChartAdapter } from './BaseChartAdapter';
export { LineChartAdapter } from './LineChartAdapter';
export { BarChartAdapter } from './BarChartAdapter';
export { PieChartAdapter } from './PieChartAdapter';
export { ScatterChartAdapter } from './ScatterChartAdapter';
export { HeatmapAdapter } from './HeatmapAdapter';
export { GaugeAdapter } from './GaugeAdapter';
export { D3BarChartAdapter } from './D3BarChartAdapter';  // ADD THIS LINE
```

**5b. Export the widget** - Update `src/components/widgets/charts/index.ts`:

```typescript
/**
 * Chart Widgets - Visualization widgets that extend BaseWidget
 */

export { LineChartWidget } from './LineChartWidget';
export { D3BarChartWidget } from './D3BarChartWidget';  // ADD THIS LINE
```

### Step 6: Update TypeScript Types

Update `packages/core/src/types/dashboard.types.ts`:

```typescript
export interface VisualizationConfig {
  type: string;  // e.g., 'd3', 'echarts'
  chartType?: 'line' | 'bar' | 'pie' | 'scatter' | 'heatmap' | 'gauge' | 'd3bar';  // ADD 'd3bar'
  options: Record<string, any>;
  mapping: DataMapping;
  styling: VisualizationStyle;
}
```

### Step 7: Add to Widget Palette

Update `src/components/sidebar/WidgetPalette.tsx`:

```typescript
const WIDGET_TEMPLATES: WidgetTemplate[] = [
  {
    id: 'line-chart',
    type: 'chart',
    name: 'Line Chart',
    description: 'Display trends over time',
    icon: '📈',
    defaultConfig: {
      // ... existing config
    },
  },
  // ADD THIS NEW TEMPLATE:
  {
    id: 'd3-bar-chart',
    type: 'chart',
    name: 'D3 Bar Chart',
    description: 'Beautiful bar charts with D3.js',
    icon: '📊',
    defaultConfig: {
      type: 'chart',
      title: 'New D3 Bar Chart',
      visualization: {
        type: 'd3',
        chartType: 'd3bar',
        options: {
          orientation: 'vertical',
          grouped: true,
          showLegend: true,
        },
        mapping: {
          xAxis: '',  // To be configured by user
          yAxis: [],  // To be configured by user
        },
        styling: {
          colors: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b'],
          fontSize: 12,
        },
      },
    },
  },
  {
    id: 'data-table',
    type: 'table',
    // ... existing config
  },
  // ... other templates
];
```

### Step 8: Test Your Widget

1. **Build the package**:
```bash
npm run build
```

2. **Run the development server**:
```bash
npm run dev
```

3. **Test in the dashboard**:
   - Open the Dashboard Builder
   - Click "Add Widget"
   - Look for "D3 Bar Chart" in the palette
   - Drag it onto the canvas
   - Configure data source and fields
   - Verify the chart renders correctly

4. **Test resize functionality**:
   - Resize the widget by dragging corners
   - Verify the chart adapts to new dimensions

5. **Test data updates**:
   - Change the data source or filters
   - Verify the chart updates correctly

6. **Test interactions**:
   - Click on bars (if onClick is configured)
   - Hover over bars to see opacity change

---

## API Reference

### BaseWidget Class

All widgets must extend `BaseWidget` and implement the abstract methods.

#### Required Methods

```typescript
/**
 * Render the widget content with data
 * Called when data is loaded and available
 */
protected abstract renderContent(data: QueryResult): React.ReactNode;
```

#### Optional Lifecycle Hooks

```typescript
/**
 * Called before data fetch
 * Return false to cancel the fetch
 */
protected onBeforeFetch(): boolean {
  return true;
}

/**
 * Called after successful data fetch
 * Can transform or validate data
 */
protected onAfterFetch(data: QueryResult): QueryResult {
  return data;
}

/**
 * Called on component cleanup
 * Use for disposing resources (chart instances, listeners, etc.)
 */
protected onCleanup(): void {
  // Override in derived classes
}

/**
 * Customize loading skeleton for the widget type
 */
protected renderSkeleton(): React.ReactNode {
  return <WidgetSkeleton type={this.props.widget.type} />;
}
```

#### Available Props

```typescript
interface BaseWidgetProps {
  widget: Widget;              // Widget configuration
  dataContext: DataContext;    // User context for ABAC
  isEditing?: boolean;         // Edit mode flag
  onRemove?: () => void;       // Remove widget callback
  onEdit?: () => void;         // Edit widget callback
}
```

#### Available State

```typescript
interface BaseWidgetState {
  data: QueryResult | null;    // Fetched data
  loading: boolean;            // Loading flag
  error: string | null;        // Error message
  hasAccess: boolean;          // ABAC access flag
  maskedFields: string[];      // Fields to mask
}
```

### ChartAdapter Interface

All adapters must implement this interface:

```typescript
interface ChartAdapter {
  readonly type: string;

  /**
   * Render the chart with data and config
   */
  render(
    data: QueryResult,
    config: VisualizationConfig,
    containerRef: React.RefObject<HTMLDivElement>
  ): void;

  /**
   * Update chart with new data (keep config)
   */
  updateData(data: QueryResult): void;

  /**
   * Update chart with new config (keep data)
   */
  updateConfig(config: VisualizationConfig): void;

  /**
   * Resize chart to fit container
   */
  resize(): void;

  /**
   * Clean up resources (remove listeners, dispose instances)
   */
  dispose(): void;
}
```

### Configuration Schema

#### Widget Configuration

```typescript
interface Widget {
  id: string;                           // Unique widget ID
  type: 'chart' | 'table' | 'metric';   // Widget type
  title: string;                        // Widget title
  dataSource: DataSource;               // Data source configuration
  query: SecureQuery;                   // Query with ABAC
  visualization: VisualizationConfig;   // Visualization settings
  filters: WidgetFilter[];              // Widget-level filters
  refreshInterval?: number;             // Auto-refresh in seconds
  interactions: WidgetInteraction[];    // Click/hover actions
}
```

#### Visualization Configuration

```typescript
interface VisualizationConfig {
  type: string;                    // Adapter type: 'd3', 'echarts', etc.
  chartType?: string;              // Chart type: 'd3bar', 'line', etc.
  options: Record<string, any>;    // Chart-specific options
  mapping: DataMapping;            // Field mappings
  styling: VisualizationStyle;     // Colors, fonts, etc.
}
```

#### Data Mapping

```typescript
interface DataMapping {
  xAxis?: string;                  // Category field for X-axis
  yAxis?: string | string[];       // Measure field(s) for Y-axis
  series?: string;                 // Series grouping field
  value?: string;                  // Single value (for metrics)
  category?: string;               // Alternative category field
  dimensions?: string[];           // Multi-dimensional fields
  metrics?: string[];              // Multiple metrics
}
```

#### Visualization Styling

```typescript
interface VisualizationStyle {
  colors?: string[];               // Color palette
  fontSize?: number;               // Base font size
  fontFamily?: string;             // Font family
  customCSS?: string;              // Custom CSS
}
```

### Data Structures

#### QueryResult

Data returned from API calls:

```typescript
interface QueryResult {
  data: any[];                     // Array of data rows
  columns?: string[];              // Column names
  rowCount?: number;               // Total rows
  query?: {                        // Query metadata
    dimensions: string[];
    measures: string[];
    filters?: QueryFilter[];
  };
}
```

#### TransformedData

Data after adapter transformation:

```typescript
interface TransformedData {
  categories: string[];            // X-axis categories
  series: Array<{                  // Y-axis series
    name: string;
    data: (number | string)[];
  }>;
}
```

---

## Best Practices

### 1. Memory Management

**Always clean up resources** in `onCleanup()` and `dispose()`:

```typescript
protected onCleanup(): void {
  // Remove event listeners
  window.removeEventListener('resize', this.handleResize);

  // Dispose chart instances
  if (this.adapter) {
    this.adapter.dispose();
    this.adapter = null;
  }

  // Clear intervals/timeouts
  if (this.refreshTimer) {
    clearInterval(this.refreshTimer);
  }
}

dispose(): void {
  // Disconnect observers
  if (this.resizeObserver) {
    this.resizeObserver.disconnect();
    this.resizeObserver = null;
  }

  // Clear DOM references
  if (this.containerElement) {
    // Clean up DOM
    this.containerElement = null;
  }
}
```

### 2. Resize Handling

**Use ResizeObserver** for responsive charts:

```typescript
private setupResizeObserver(): void {
  if (!this.containerElement) return;

  this.resizeObserver = new ResizeObserver((entries) => {
    // Use requestAnimationFrame to debounce
    requestAnimationFrame(() => {
      if (!this.isDisposed) {
        this.resize();
      }
    });
  });

  this.resizeObserver.observe(this.containerElement);
}
```

### 3. Error Handling

**Handle errors gracefully**:

```typescript
render(data: QueryResult, config: VisualizationConfig, containerRef: React.RefObject<HTMLDivElement>): void {
  try {
    if (!containerRef.current) {
      console.warn('[Adapter] Container not available');
      return;
    }

    // Validate data
    if (!data || !data.data || data.data.length === 0) {
      this.renderEmptyState(containerRef.current);
      return;
    }

    // Validate config
    if (!config.mapping || !config.mapping.xAxis) {
      this.renderConfigError(containerRef.current);
      return;
    }

    // Render chart
    // ...
  } catch (error) {
    console.error('[Adapter] Render error:', error);
    this.renderErrorState(containerRef.current, error);
  }
}
```

### 4. Performance Optimization

**Optimize re-renders**:

```typescript
// In widget component
const MemoizedRenderer = React.memo(D3BarChartRenderer, (prev, next) => {
  // Only re-render if data or config actually changed
  return (
    prev.data === next.data &&
    JSON.stringify(prev.config) === JSON.stringify(next.config)
  );
});
```

**Debounce expensive operations**:

```typescript
private debouncedResize = debounce(() => {
  this.resize();
}, 150);
```

### 5. Accessibility

**Add ARIA attributes**:

```typescript
return (
  <div
    ref={containerRef}
    role="img"
    aria-label={`${config.chartType} chart showing ${data.data.length} data points`}
    style={{ width: '100%', height: '100%' }}
  />
);
```

### 6. TypeScript Best Practices

**Use strict types**:

```typescript
// Good: Strict types
interface ChartOptions {
  orientation: 'vertical' | 'horizontal';
  stacked: boolean;
  grouped: boolean;
}

// Bad: Any types
interface ChartOptions {
  orientation: any;
  stacked: any;
  grouped: any;
}
```

### 7. Code Organization

**Keep adapters focused**:

```typescript
// Good: Single responsibility
class D3BarChartAdapter {
  render() { /* ... */ }
  private transformData() { /* ... */ }
  private createScales() { /* ... */ }
  private renderBars() { /* ... */ }
  private renderAxes() { /* ... */ }
}

// Bad: Too much in one method
class D3BarChartAdapter {
  render() {
    // 500 lines of code...
  }
}
```

---

## Testing

### Unit Testing Widgets

Create `src/components/widgets/charts/D3BarChartWidget.test.tsx`:

```typescript
import { render, screen } from '@testing-library/react';
import { D3BarChartWidget } from './D3BarChartWidget';
import type { QueryResult, DataContext } from '@dashboard/core';

describe('D3BarChartWidget', () => {
  const mockWidget = {
    id: 'test-widget',
    type: 'chart' as const,
    title: 'Test Chart',
    visualization: {
      type: 'd3',
      chartType: 'd3bar',
      options: {},
      mapping: {
        xAxis: 'category',
        yAxis: ['value'],
      },
      styling: {
        colors: ['#3b82f6'],
      },
    },
    // ... other required fields
  };

  const mockData: QueryResult = {
    data: [
      { category: 'A', value: 10 },
      { category: 'B', value: 20 },
      { category: 'C', value: 15 },
    ],
    columns: ['category', 'value'],
    rowCount: 3,
  };

  const mockDataContext: DataContext = {
    userId: 'user-123',
    organizationId: 'org-456',
    attributes: {},
  };

  it('renders without crashing', () => {
    const widget = new D3BarChartWidget({
      widget: mockWidget,
      dataContext: mockDataContext,
    });

    // Widget should initialize
    expect(widget).toBeDefined();
  });

  it('cleans up on unmount', () => {
    const widget = new D3BarChartWidget({
      widget: mockWidget,
      dataContext: mockDataContext,
    });

    const disposeSpy = jest.fn();
    (widget as any).adapter = { dispose: disposeSpy };

    widget.componentWillUnmount();

    expect(disposeSpy).toHaveBeenCalled();
  });
});
```

### Integration Testing

Test the complete widget in a dashboard context:

```typescript
import { render, screen, waitFor } from '@testing-library/react';
import { DashboardCanvas } from '../../canvas/DashboardCanvas';
import { useDashboardStore } from '../../../stores/dashboardStore';

describe('D3BarChart Integration', () => {
  it('renders in dashboard canvas', async () => {
    // Setup dashboard with D3 bar chart widget
    const { setCurrentDashboard } = useDashboardStore.getState();
    setCurrentDashboard({
      id: 'test-dashboard',
      name: 'Test Dashboard',
      widgets: [
        {
          id: 'widget-1',
          type: 'chart',
          visualization: {
            chartType: 'd3bar',
            // ... config
          },
        },
      ],
      // ... other fields
    });

    render(<DashboardCanvas />);

    // Wait for widget to render
    await waitFor(() => {
      expect(screen.getByText('Test Chart')).toBeInTheDocument();
    });
  });
});
```

### Testing Checklist

Use this checklist to verify your widget works correctly:

#### Basic Functionality
- [ ] Widget renders without errors
- [ ] Data fetching works correctly
- [ ] Chart displays with mock data
- [ ] Loading state displays correctly
- [ ] Error state displays correctly
- [ ] Empty state displays correctly

#### ABAC & Security
- [ ] Permissions are enforced
- [ ] Sensitive fields are masked
- [ ] Unauthorized access shows proper error

#### Edit Mode
- [ ] Edit button appears in edit mode
- [ ] Remove button appears in edit mode
- [ ] Drag handle appears in edit mode
- [ ] Widget cannot be modified in view mode

#### Resize & Responsiveness
- [ ] Chart resizes when widget is resized
- [ ] Chart resizes when window is resized
- [ ] Chart maintains aspect ratio
- [ ] Chart doesn't overflow container

#### Data Updates
- [ ] Chart updates when data changes
- [ ] Chart updates when config changes
- [ ] Chart handles data errors gracefully
- [ ] Chart handles missing data gracefully

#### Interactions
- [ ] Click handlers work (if configured)
- [ ] Hover effects work (if configured)
- [ ] Tooltips display correctly (if applicable)

#### Memory & Performance
- [ ] No memory leaks on unmount
- [ ] Event listeners are removed
- [ ] Observers are disconnected
- [ ] Chart instances are disposed

#### Integration
- [ ] Widget appears in palette
- [ ] Widget can be added to dashboard
- [ ] Widget can be configured via modal
- [ ] Widget can be saved/loaded

---

## Common Pitfalls

### 1. Forgetting to Dispose Resources

**Problem**: Memory leaks from undisposed chart instances.

**Solution**: Always implement cleanup:

```typescript
protected onCleanup(): void {
  if (this.adapter) {
    this.adapter.dispose();  // Don't forget this!
    this.adapter = null;
  }
}
```

### 2. Not Handling Container Resize

**Problem**: Chart doesn't adjust when widget is resized.

**Solution**: Use ResizeObserver:

```typescript
private resizeObserver: ResizeObserver | null = null;

private setupResizeObserver(): void {
  this.resizeObserver = new ResizeObserver(() => {
    requestAnimationFrame(() => this.resize());
  });
  this.resizeObserver.observe(this.containerElement!);
}

dispose(): void {
  this.resizeObserver?.disconnect();
}
```

### 3. Incorrect Ref Handling

**Problem**: `containerRef.current` is null or undefined.

**Solution**: Check before use and handle timing:

```typescript
useEffect(() => {
  if (!containerRef.current) return;  // Guard clause

  // Now safe to use
  adapter.render(data, config, containerRef);
}, [data, config]);
```

### 4. Missing Type Exports

**Problem**: TypeScript errors about missing types.

**Solution**: Export from index files:

```typescript
// src/adapters/charts/index.ts
export { D3BarChartAdapter } from './D3BarChartAdapter';

// src/components/widgets/charts/index.ts
export { D3BarChartWidget } from './D3BarChartWidget';
```

### 5. Registry Not Updated

**Problem**: Widget not found at runtime.

**Solution**: Add to chartRegistry:

```typescript
export const chartRegistry: Record<ChartType, ChartWidgetClass> = {
  line: LineChartWidget,
  d3bar: D3BarChartWidget,  // Don't forget!
};
```

### 6. Missing Palette Entry

**Problem**: Widget doesn't appear in "Add Widget" palette.

**Solution**: Add template to WIDGET_TEMPLATES array in WidgetPalette.tsx.

### 7. Data Transformation Errors

**Problem**: Chart fails with certain data shapes.

**Solution**: Validate and handle edge cases:

```typescript
private transformData(data: QueryResult, mapping: DataMapping): TransformedData {
  if (!data || !data.data || data.data.length === 0) {
    return { categories: [], series: [] };
  }

  if (!mapping.xAxis || !mapping.yAxis) {
    throw new Error('Missing required field mappings');
  }

  // Transform data...
}
```

### 8. Re-render Loops

**Problem**: Infinite re-renders causing performance issues.

**Solution**: Memoize and check for actual changes:

```typescript
useEffect(() => {
  adapter.render(data, config, containerRef);
}, [data, config]);  // Only re-render when these change
```

### 9. Missing Dependencies

**Problem**: Import errors for visualization library.

**Solution**: Install and add to package.json:

```bash
npm install d3 @types/d3
```

### 10. Incorrect Base Class Usage

**Problem**: Not extending BaseWidget correctly.

**Solution**: Follow the pattern:

```typescript
export class MyWidget extends BaseWidget<BaseWidgetProps> {
  protected renderContent(data: QueryResult): React.ReactNode {
    // Your implementation
  }
}
```

---

## Examples

### Example 1: Simple Line Chart Widget

Minimal example showing the core pattern:

```typescript
// Adapter
export class SimpleLineAdapter extends ChartAdapter {
  readonly type = 'simple';

  render(data: QueryResult, config: VisualizationConfig, containerRef: React.RefObject<HTMLDivElement>): void {
    if (!containerRef.current) return;

    const transformed = this.transformData(data, config.mapping);
    // Render logic...
  }

  dispose(): void {
    // Cleanup...
  }

  // Implement other methods...
}

// Widget
export class SimpleLineWidget extends BaseWidget<BaseWidgetProps> {
  private adapter: SimpleLineAdapter | null = null;

  protected renderContent(data: QueryResult): React.ReactNode {
    return <SimpleLineRenderer data={data} config={this.props.widget.visualization} />;
  }

  protected onCleanup(): void {
    this.adapter?.dispose();
  }
}
```

### Example 2: Widget with Custom Configuration

Widget with chart-specific configuration options:

```typescript
interface HeatmapOptions {
  colorScheme: 'blues' | 'reds' | 'greens';
  showLabels: boolean;
  cellSize: number;
}

export class HeatmapAdapter extends ChartAdapter {
  render(data: QueryResult, config: VisualizationConfig, containerRef: React.RefObject<HTMLDivElement>): void {
    const options = config.options as HeatmapOptions;

    // Use typed options
    const colors = this.getColorScheme(options.colorScheme);
    const cellSize = options.cellSize || 20;

    // Render heatmap...
  }

  private getColorScheme(scheme: HeatmapOptions['colorScheme']): string[] {
    const schemes = {
      blues: ['#f0f9ff', '#0284c7', '#0c4a6e'],
      reds: ['#fef2f2', '#dc2626', '#7f1d1d'],
      greens: ['#f0fdf4', '#16a34a', '#14532d'],
    };
    return schemes[scheme];
  }
}
```

### Example 3: Widget with Interactions

Widget that handles click events and triggers filters:

```typescript
export class InteractiveBarAdapter extends ChartAdapter {
  render(data: QueryResult, config: VisualizationConfig, containerRef: React.RefObject<HTMLDivElement>): void {
    // ... rendering logic

    // Add click handlers
    bars.on('click', (event, d) => {
      if (config.options?.onClick) {
        config.options.onClick({
          category: d.category,
          value: d.value,
          // Trigger dashboard filter
          filter: {
            field: config.mapping.xAxis,
            value: d.category,
          },
        });
      }
    });

    // Add hover effects
    bars.on('mouseover', function(event, d) {
      d3.select(this).attr('opacity', 0.7);
      showTooltip(event, d);
    });
  }
}
```

---

## Troubleshooting

### Widget Not Appearing in Palette

**Check**:
1. Did you add the template to `WIDGET_TEMPLATES` in `WidgetPalette.tsx`?
2. Is the `id` unique?
3. Is the `type` correct ('chart', 'table', or 'metric')?

### Chart Not Rendering

**Check**:
1. Is `containerRef.current` available?
2. Does the container have dimensions (width/height)?
3. Are there console errors?
4. Is data being passed correctly?

### TypeScript Errors

**Check**:
1. Did you export from index files?
2. Did you update the `ChartType` union?
3. Did you add to `chartRegistry`?
4. Are all imports correct?

### Chart Not Resizing

**Check**:
1. Is ResizeObserver set up?
2. Is the observer disconnected on dispose?
3. Is the resize() method implemented?
4. Does the container have `width: 100%; height: 100%`?

### Memory Leaks

**Check**:
1. Is dispose() being called?
2. Are event listeners removed?
3. Are observers disconnected?
4. Are chart instances cleaned up?

---

## Next Steps

After adding your widget:

1. **Test thoroughly** using the testing checklist
2. **Document your widget** in the codebase
3. **Add unit tests** for adapter and widget
4. **Update this guide** with lessons learned
5. **Share with team** for review

## Getting Help

- Check existing widgets for examples
- Review BaseWidget and ChartAdapter source
- Look at similar visualization libraries
- Ask in team chat or create a GitHub issue

---

## Appendix: File Structure

Complete file structure for reference:

```
packages/dashboard-builder/
├── src/
│   ├── adapters/
│   │   ├── ChartAdapter.ts                    # Abstract adapter interface
│   │   ├── EChartsAdapter.ts                  # ECharts base adapter
│   │   └── charts/
│   │       ├── BaseChartAdapter.ts            # ECharts base
│   │       ├── LineChartAdapter.ts            # Line chart
│   │       ├── BarChartAdapter.ts             # Bar chart
│   │       ├── PieChartAdapter.ts             # Pie chart
│   │       ├── D3BarChartAdapter.ts          # YOUR ADAPTER
│   │       └── index.ts                       # Exports
│   │
│   ├── components/
│   │   ├── widgets/
│   │   │   ├── BaseWidget.tsx                 # Base widget class
│   │   │   ├── SecureWidget.tsx               # Widget router
│   │   │   ├── chartRegistry.tsx              # Chart registry
│   │   │   ├── DataTable.tsx                  # Table widget
│   │   │   ├── MetricCard.tsx                 # Metric widget
│   │   │   └── charts/
│   │   │       ├── LineChartWidget.tsx        # Line chart
│   │   │       ├── BarChartWidget.tsx         # Bar chart
│   │   │       ├── PieChartWidget.tsx         # Pie chart
│   │   │       ├── D3BarChartWidget.tsx      # YOUR WIDGET
│   │   │       └── index.ts                   # Exports
│   │   │
│   │   ├── sidebar/
│   │   │   └── WidgetPalette.tsx              # Widget selection UI
│   │   │
│   │   └── canvas/
│   │       └── DashboardCanvas.tsx            # Dashboard layout
│   │
│   └── index.ts                               # Package exports
│
└── package.json                               # Dependencies
```

---

## Version History

- **v1.0.0** (2025-01-10) - Initial documentation
- Added D3 bar chart example
- Added testing guide
- Added troubleshooting section

---

**Happy widget building! 🎨📊**
