# Dashboard Builder - Usage Examples

Complete examples showing how to use the new architecture.

## Table of Contents

1. [Basic Usage](#basic-usage)
2. [Creating Type-Safe Widgets](#creating-type-safe-widgets)
3. [Custom Widget Renderers](#custom-widget-renderers)
4. [Widget Interactions](#widget-interactions)
5. [Performance Monitoring](#performance-monitoring)
6. [Custom Data Providers](#custom-data-providers)

---

## Basic Usage

### Simple Dashboard with Line Chart

```typescript
import React from 'react';
import {
  WidgetEngine,
  eventBusManager,
  type ChartWidget,
} from '@dashboard/dashboard-builder';

function SimpleDashboard() {
  const dataContext = {
    userId: 'user-123',
    organizationId: 'org-456',
    attributes: {
      viewSales: true,
      viewRevenue: true,
    },
  };

  const lineChartWidget: ChartWidget = {
    id: 'sales-trend',
    type: 'chart',
    title: 'Sales Trend',
    dataSource: {
      id: 'prod-db',
      name: 'Production Database',
      type: 'clickhouse',
      connection: {
        host: 'localhost',
        port: 8123,
        database: 'analytics',
      },
    },
    query: {
      baseQuery: 'SELECT date, revenue FROM sales WHERE org_id = {{orgId}}',
      requiredAttributes: ['viewSales'],
      organizationField: 'org_id',
      parameters: [
        {
          name: 'orgId',
          type: 'string',
          value: 'org-456',
          required: true,
        },
      ],
    },
    visualization: {
      chartType: 'line',
      library: 'echarts',
      mapping: {
        xAxis: { name: 'date', type: 'time', dataType: 'date' },
        yAxis: [{ name: 'revenue', type: 'metric', dataType: 'number', aggType: 'sum' }],
      },
      options: {
        smooth: true,
        area: false,
        stack: false,
        showLegend: true,
        showDataZoom: true,
        showGrid: true,
      },
      styling: {
        colors: ['#3b82f6'],
      },
    },
    filters: [],
    refreshInterval: 60,
    interactions: [],
  };

  const eventBus = eventBusManager.getBus('dashboard-1');

  return (
    <div className="h-screen p-4">
      <h1 className="text-2xl font-bold mb-4">Sales Dashboard</h1>
      <div className="h-96">
        <WidgetEngine
          widget={lineChartWidget}
          dataContext={dataContext}
          eventBus={eventBus}
          dashboardId="dashboard-1"
        />
      </div>
    </div>
  );
}
```

---

## Creating Type-Safe Widgets

### Using Type Guards for Type Safety

```typescript
import {
  type Widget,
  type ChartWidget,
  type LineChartConfig,
  isLineChart,
  isBarChart,
} from '@dashboard/dashboard-builder';

function configureWidget(widget: Widget) {
  // Type narrowing with type guards
  if (isLineChart(widget)) {
    // TypeScript knows widget.visualization is LineChartConfig
    widget.visualization.options.smooth = true; // ✅ Type-safe!
    widget.visualization.options.area = false;
    widget.visualization.options.showDataZoom = true;
  }

  if (isBarChart(widget)) {
    // TypeScript knows widget.visualization is BarChartConfig
    widget.visualization.options.horizontal = false; // ✅ Type-safe!
    widget.visualization.options.stack = true;
  }
}
```

### Creating Widgets with Full Type Safety

```typescript
import { type ChartWidget } from '@dashboard/dashboard-builder';

// TypeScript validates the entire structure
const salesWidget: ChartWidget = {
  id: 'widget-1',
  type: 'chart',
  title: 'Monthly Sales',
  dataSource: {
    id: 'db-1',
    name: 'Analytics DB',
    type: 'clickhouse',
    connection: {},
  },
  query: {
    baseQuery: 'SELECT * FROM sales',
    requiredAttributes: ['viewSales'],
    organizationField: 'org_id',
    parameters: [],
  },
  visualization: {
    chartType: 'line',
    library: 'echarts',
    mapping: {
      xAxis: { name: 'month', type: 'time', dataType: 'date' },
      yAxis: [
        { name: 'total', type: 'metric', dataType: 'number', aggType: 'sum' },
      ],
    },
    options: {
      smooth: true,      // ✅ Only valid LineChartConfig options
      area: false,
      stack: false,
      showLegend: true,
      // horizontal: true, // ❌ TypeScript error - not a LineChartConfig option
    },
    styling: {
      colors: ['#3b82f6', '#22c55e'],
    },
  },
  filters: [],
  refreshInterval: 60,
  interactions: [],
};
```

---

## Custom Widget Renderers

### Creating a Custom Renderer

```typescript
import React from 'react';
import {
  type WidgetRendererProps,
  widgetPluginRegistry,
} from '@dashboard/dashboard-builder';

// 1. Create custom renderer component
function CustomGaugeRenderer({ widget, data, context }: WidgetRendererProps) {
  if (widget.type !== 'chart' || widget.visualization.chartType !== 'gauge') {
    return <div>Invalid widget type</div>;
  }

  const value = data.data[0]?.value || 0;
  const max = widget.visualization.options.max || 100;
  const percentage = (value / max) * 100;

  return (
    <div className="flex flex-col items-center justify-center h-full">
      <div className="text-6xl font-bold">{value}</div>
      <div className="text-sm text-muted-foreground">
        {percentage.toFixed(1)}% of {max}
      </div>
      <div className="w-full h-4 bg-muted rounded mt-4">
        <div
          className="h-full bg-primary rounded transition-all"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

// 2. Register the renderer
widgetPluginRegistry.register({
  id: 'custom.gauge',
  widgetType: 'chart',
  chartType: 'gauge',
  metadata: {
    id: 'custom.gauge',
    name: 'Custom Gauge',
    description: 'A custom gauge renderer',
    category: 'Charts',
  },
  renderer: CustomGaugeRenderer,
  priority: 200, // Higher priority than default
});

// 3. Use it - WidgetEngine will automatically use your renderer!
<WidgetEngine widget={gaugeWidget} dataContext={dataContext} />
```

### Inline Custom Renderer

```typescript
import { WidgetEngine } from '@dashboard/dashboard-builder';

function CustomRendererExample({ widget, dataContext }: Props) {
  // Provide custom renderer directly
  const CustomRenderer = ({ widget, data }: WidgetRendererProps) => (
    <div className="custom-visualization">
      <h3>{widget.title}</h3>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </div>
  );

  return (
    <WidgetEngine
      widget={widget}
      dataContext={dataContext}
      renderer={CustomRenderer} // Override plugin system
    />
  );
}
```

---

## Widget Interactions

### Click to Filter Other Widgets

```typescript
import { type ChartWidget, type TableWidget } from '@dashboard/dashboard-builder';

// Source widget: Category chart
const categoryChart: ChartWidget = {
  id: 'category-chart',
  type: 'chart',
  title: 'Sales by Category',
  // ... other config ...
  interactions: [
    {
      id: 'filter-on-click',
      trigger: 'click',
      action: 'filter',
      filterField: 'category',
      mode: 'replace',
      targetWidgets: ['detail-table', 'category-metrics'], // Target specific widgets
    },
  ],
};

// Target widget 1: Detail table (same data source)
const detailTable: TableWidget = {
  id: 'detail-table',
  type: 'table',
  title: 'Category Details',
  dataSource: categoryChart.dataSource, // ✅ Same data source = receives filters
  // ... other config ...
};

// Target widget 2: Metrics (same data source)
const categoryMetrics: MetricWidget = {
  id: 'category-metrics',
  type: 'metric',
  title: 'Category Metrics',
  dataSource: categoryChart.dataSource, // ✅ Same data source = receives filters
  // ... other config ...
};

// Render all widgets with shared event bus
function InteractiveDashboard() {
  const eventBus = eventBusManager.getBus('dashboard-1');

  return (
    <div className="grid grid-cols-2 gap-4">
      <WidgetEngine widget={categoryChart} eventBus={eventBus} {...props} />
      <WidgetEngine widget={detailTable} eventBus={eventBus} {...props} />
      <WidgetEngine widget={categoryMetrics} eventBus={eventBus} {...props} />
    </div>
  );
}

// When user clicks a category in categoryChart:
// 1. Filter event published to event bus
// 2. detailTable and categoryMetrics receive event (same data source)
// 3. Both widgets refetch data with category filter
// 4. UI updates automatically!
```

### Navigate on Click

```typescript
const drillDownWidget: ChartWidget = {
  id: 'summary-chart',
  title: 'Sales Summary',
  // ... config ...
  interactions: [
    {
      id: 'navigate-to-details',
      trigger: 'click',
      action: 'navigate',
      targetType: 'dashboard',
      target: '/dashboards/sales-details',
      openInNewTab: false,
      parameterMapping: {
        categoryId: 'id',
        categoryName: 'name',
      },
    },
  ],
};
```

### Custom Interaction Handler

```typescript
import {
  interactionRegistry,
  type InteractionHandler,
  type InteractionContext,
} from '@dashboard/dashboard-builder';

// Register custom handler
const exportHandler: InteractionHandler = (interaction, context) => {
  const { data } = context;

  // Export to CSV
  const csv = convertToCSV(data);
  downloadFile(csv, 'export.csv');
};

interactionRegistry.register({
  id: 'custom.export',
  action: 'export',
  handler: exportHandler,
  priority: 100,
});
```

---

## Performance Monitoring

### Basic Performance Monitoring

```typescript
import {
  usePerformanceStats,
  performanceMonitor,
} from '@dashboard/dashboard-builder';

function PerformanceDashboard() {
  // Get real-time performance stats
  const stats = usePerformanceStats(60000); // Last 60 seconds

  return (
    <div className="p-4 bg-card border rounded">
      <h3 className="font-semibold mb-2">Performance Metrics</h3>
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <span className="text-muted-foreground">Avg Render:</span>
          <span className="ml-2 font-mono">{stats.avgRenderTime.toFixed(2)}ms</span>
        </div>
        <div>
          <span className="text-muted-foreground">P95 Render:</span>
          <span className="ml-2 font-mono">{stats.p95RenderTime.toFixed(2)}ms</span>
        </div>
        <div>
          <span className="text-muted-foreground">Cache Hit Rate:</span>
          <span className="ml-2 font-mono">{(stats.cacheHitRate * 100).toFixed(1)}%</span>
        </div>
        <div>
          <span className="text-muted-foreground">Total Requests:</span>
          <span className="ml-2 font-mono">{stats.totalRequests}</span>
        </div>
      </div>
    </div>
  );
}
```

### Export Metrics for External Systems

```typescript
import { performanceMonitor } from '@dashboard/dashboard-builder';

// Export to monitoring system
function exportMetrics() {
  const metrics = performanceMonitor.export();

  // Send to DataDog, NewRelic, etc.
  fetch('/api/metrics', {
    method: 'POST',
    body: JSON.stringify(metrics),
  });
}

// Run every 5 minutes
setInterval(exportMetrics, 5 * 60 * 1000);
```

---

## Custom Data Providers

### GraphQL Data Provider

```typescript
import {
  dataProviderRegistry,
  type DataProvider,
  type Widget,
  type QueryResult,
  type DataContext,
} from '@dashboard/dashboard-builder';

class GraphQLProvider implements DataProvider {
  id = 'graphql';
  name = 'GraphQL';
  type = 'graphql' as const;

  canHandle(widget: Widget): boolean {
    return widget.dataSource.type === 'api' &&
           widget.query.baseQuery.trim().startsWith('query');
  }

  async fetch(widget: Widget, context: DataContext): Promise<QueryResult> {
    const response = await fetch(widget.dataSource.connection.endpoint!, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${context.userId}`,
      },
      body: JSON.stringify({
        query: widget.query.baseQuery,
        variables: this.buildVariables(widget, context),
      }),
    });

    const { data, errors } = await response.json();

    if (errors) {
      throw new Error(`GraphQL errors: ${JSON.stringify(errors)}`);
    }

    // Transform GraphQL response to QueryResult
    return this.transformResponse(data);
  }

  private buildVariables(widget: Widget, context: DataContext): Record<string, any> {
    const vars: Record<string, any> = {
      organizationId: context.organizationId,
    };

    for (const param of widget.query.parameters) {
      vars[param.name] = param.value;
    }

    return vars;
  }

  private transformResponse(data: any): QueryResult {
    // Extract data array (assuming data.items or similar)
    const items = data.items || data.results || Object.values(data)[0];

    if (!Array.isArray(items)) {
      throw new Error('GraphQL response is not an array');
    }

    // Extract columns from first item
    const columns = items.length > 0
      ? Object.keys(items[0]).map((key) => ({
          name: key,
          type: typeof items[0][key] as any,
        }))
      : [];

    return {
      data: items,
      columns,
      rowCount: items.length,
      executionTime: 0,
      cached: false,
    };
  }
}

// Register the provider
dataProviderRegistry.register(new GraphQLProvider());

// Now use it with a GraphQL widget
const graphqlWidget: ChartWidget = {
  id: 'gql-widget',
  type: 'chart',
  title: 'GraphQL Data',
  dataSource: {
    id: 'api-1',
    name: 'GraphQL API',
    type: 'api',
    connection: {
      endpoint: 'https://api.example.com/graphql',
    },
  },
  query: {
    baseQuery: `
      query GetSales($organizationId: ID!) {
        sales(organizationId: $organizationId) {
          date
          revenue
          orders
        }
      }
    `,
    requiredAttributes: ['viewSales'],
    organizationField: 'organizationId',
    parameters: [],
  },
  // ... rest of config
};
```

---

## Complete Example: Multi-Widget Dashboard

```typescript
import React from 'react';
import {
  WidgetEngine,
  eventBusManager,
  usePerformanceStats,
  type ChartWidget,
  type TableWidget,
  type MetricWidget,
} from '@dashboard/dashboard-builder';

function CompleteDashboard() {
  const dashboardId = 'sales-dashboard';
  const eventBus = eventBusManager.getBus(dashboardId);
  const perfStats = usePerformanceStats(60000);

  const dataContext = {
    userId: 'user-123',
    organizationId: 'org-456',
    attributes: {
      viewSales: true,
      viewRevenue: true,
    },
  };

  // Shared data source
  const dataSource = {
    id: 'sales-db',
    name: 'Sales Database',
    type: 'clickhouse' as const,
    connection: { host: 'localhost', port: 8123 },
  };

  const widgets = [
    // Category chart (source for interactions)
    {
      id: 'category-chart',
      type: 'chart' as const,
      title: 'Sales by Category',
      dataSource,
      query: {
        baseQuery: 'SELECT category, SUM(revenue) as total FROM sales GROUP BY category',
        requiredAttributes: ['viewSales'],
        organizationField: 'org_id',
        parameters: [],
      },
      visualization: {
        chartType: 'bar' as const,
        library: 'echarts' as const,
        mapping: {
          xAxis: { name: 'category', type: 'dimension' as const },
          yAxis: [{ name: 'total', type: 'metric' as const, aggType: 'sum' as const }],
        },
        options: { horizontal: false, stack: false },
        styling: { colors: ['#3b82f6'] },
      },
      filters: [],
      refreshInterval: 60,
      interactions: [{
        id: 'filter-click',
        trigger: 'click' as const,
        action: 'filter' as const,
        filterField: 'category',
        mode: 'replace' as const,
        targetWidgets: ['detail-table', 'revenue-metric'],
      }],
    } as ChartWidget,

    // Detail table (target for filters)
    {
      id: 'detail-table',
      type: 'table' as const,
      title: 'Sales Details',
      dataSource,
      query: {
        baseQuery: 'SELECT * FROM sales',
        requiredAttributes: ['viewSales'],
        organizationField: 'org_id',
        parameters: [],
      },
      visualization: {
        type: 'table',
        columns: [
          { field: { name: 'date', type: 'time' as const }, header: 'Date' },
          { field: { name: 'product', type: 'dimension' as const }, header: 'Product' },
          { field: { name: 'revenue', type: 'metric' as const }, header: 'Revenue' },
        ],
        options: { pagination: true, pageSize: 10 },
        styling: {},
      },
      filters: [],
      refreshInterval: 60,
      interactions: [],
    } as TableWidget,
  ];

  return (
    <div className="h-screen p-4 space-y-4">
      {/* Performance Stats */}
      <div className="bg-card border rounded p-4">
        <p className="text-sm">
          Cache Hit: {(perfStats.cacheHitRate * 100).toFixed(1)}% |
          Avg Render: {perfStats.avgRenderTime.toFixed(2)}ms
        </p>
      </div>

      {/* Dashboard Grid */}
      <div className="grid grid-cols-2 gap-4 h-full">
        {widgets.map((widget) => (
          <div key={widget.id} className="h-96">
            <WidgetEngine
              widget={widget}
              dataContext={dataContext}
              eventBus={eventBus}
              dashboardId={dashboardId}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default CompleteDashboard;
```

---

For more information, see [ARCHITECTURE.md](./ARCHITECTURE.md).
