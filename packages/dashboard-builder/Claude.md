# Dashboard Builder Package

## Overview
React component library for building interactive dashboards with drag-and-drop layout, widget palette, and state management.

## Purpose
- Visual dashboard creation and editing
- Drag-and-drop widget positioning
- Widget library with charts, tables, metrics
- Zustand state management with persistence
- ABAC-aware secure widget rendering
- Dashboard templates and themes

## Architecture
- **Framework**: React 19 with TypeScript
- **State**: Zustand stores (dashboardStore, dataContextStore)
- **Layout**: react-grid-layout for drag-and-drop
- **Charts**: ECharts via echarts-for-react
- **Tables**: TanStack React Table
- **Styling**: Tailwind CSS

## Key Components

### Canvas (`src/components/canvas/`)
- `DashboardCanvas.tsx` - Main dashboard rendering component
  - Drag-and-drop grid layout with react-grid-layout
  - Renders widgets from dashboard.widgets array
  - Shows empty states (no login, no widgets)
  - Edit/view mode switching

### Widgets (`src/components/widgets/`)

**New Architecture** - Widgets now follow an abstract base + specialized components pattern:

- `BaseWidget.tsx` - Abstract base component for all widgets
  - Common functionality: Data fetching, ABAC permissions, error handling, loading states, auto-refresh
  - Widget container UI (header, actions, drag handle)
  - Lifecycle hooks for derived widgets
  - Must implement `renderContent(data)` method

- `SecureWidget.tsx` - Main widget router
  - Routes to appropriate widget implementation based on type
  - Chart widgets → `ChartWidgetFactory`
  - Table widgets → `TableWidget` (extends BaseWidget)
  - Metric widgets → `MetricWidget` (extends BaseWidget)

- `chartRegistry.tsx` - Chart type registry and factory
  - Maps chart types to component classes
  - `ChartWidgetFactory` - Dynamic chart component selection
  - Supports: line, bar, pie, scatter, heatmap, gauge

**Chart Widgets** (`src/components/widgets/charts/`):
- `LineChartWidget.tsx` - Line charts (smooth, area options)
- `BarChartWidget.tsx` - Bar charts (stack, horizontal options)
- `PieChartWidget.tsx` - Pie/donut charts
- `ScatterChartWidget.tsx` - Scatter plots
- `HeatmapWidget.tsx` - Heatmap visualizations
- `GaugeWidget.tsx` - Gauge/progress indicators

**Other Widgets**:
- `DataTable.tsx` - Table widget with sorting/filtering
  - Uses TanStack React Table
  - Column configuration, pagination, sorting

- `MetricCard.tsx` - Single metric display widget
  - Large number with trend indicator
  - Comparison to previous period

### Sidebar (`src/components/sidebar/`)
- `WidgetPalette.tsx` - Widget selection sidebar
  - Searchable widget catalog
  - Drag to canvas to add widgets
  - Widget type categories
  - Preview and descriptions

### Toolbar (`src/components/toolbar/`)
- `DashboardToolbar.tsx` - Dashboard actions toolbar
  - Save/Cancel buttons
  - Edit mode toggle
  - Add Widget button
  - Export/Share options
  - Undo/Redo (if implemented)

### Filters (`src/components/filters/`)
- `FilterBuilder.tsx` - Filter construction UI
  - Visual filter builder
  - Multiple filter conditions
  - Filter operators (equals, contains, etc.)
  - Date range filters

### Templates (`src/components/templates/`)
- `TemplateBrowser.tsx` - Dashboard template library
  - Pre-built dashboard templates
  - Template categories
  - Template preview
  - One-click template application

### Configuration (`src/components/config/`)
- `WidgetConfigModal.tsx` - Comprehensive widget configuration modal
  - Split-view layout (60% config / 40% preview)
  - Tabbed interface for different config sections
  - Live preview of widget changes
  - Manual save/cancel workflow with change detection

- `WidgetPreview.tsx` - Live preview component
  - Real-time widget preview with mock data
  - Updates as configuration changes
  - Type-specific rendering

- **Configuration Sections:**
  - `BasicConfigSection.tsx` - Title, refresh interval
  - `VisualizationConfigSection.tsx` - Chart type, data mapping, colors, styling
  - `DataSourceConfigSection.tsx` - Data source, query, parameters
  - `FiltersConfigSection.tsx` - Widget-level filters
  - `InteractionsConfigSection.tsx` - Click/hover actions
  - `StylingConfigSection.tsx` - Typography, colors, custom CSS
  - `AdvancedConfigSection.tsx` - ABAC security, permissions

- **Shared UI Components:**
  - `FormField.tsx` - Form field wrapper with labels/errors
  - `Select.tsx` - Dropdown with search
  - `ColorPicker.tsx` - Color selection
  - `CodeEditor.tsx` - SQL/CSS/JSON editing
  - `TabPanel.tsx` - Tab navigation
  - `Toggle.tsx` - Boolean switch
  - `NumberInput.tsx` - Number input with +/- buttons
  - `Accordion.tsx` - Collapsible sections
  - `MultiSelect.tsx` - Multiple selection dropdown

### Adapters (`src/adapters/`)

**Chart Adapters** - ECharts visualization adapters:

- `ChartAdapter.ts` - Base adapter interface
  - Abstract methods: render(), updateData(), updateConfig(), dispose(), resize()
  - Common data transformation utilities
  - Filter and interaction handling

- `charts/BaseChartAdapter.ts` - Base ECharts adapter
  - Common ECharts initialization and lifecycle management
  - Resize handling, interaction setup
  - Abstract `buildChartOption()` method for derived classes

**Chart-Specific Adapters** (`src/adapters/charts/`):
- `LineChartAdapter.ts` - Line chart rendering
- `BarChartAdapter.ts` - Bar chart rendering
- `PieChartAdapter.ts` - Pie/donut chart rendering
- `ScatterChartAdapter.ts` - Scatter plot rendering
- `HeatmapAdapter.ts` - Heatmap rendering
- `GaugeAdapter.ts` - Gauge chart rendering

Each adapter:
- Extends `BaseChartAdapter`
- Implements `buildChartOption()` for chart-specific configuration
- Transforms data to ECharts format
- Applies styling and options from widget configuration

### Error Handling (`src/components/error/`)
- `ErrorBoundary.tsx` - React error boundary
  - Catches widget rendering errors
  - Shows error UI instead of crashing
  - Error reporting

## State Management

### Dashboard Store (`src/stores/dashboardStore.ts`)
Zustand store for dashboard state:
- `currentDashboard` - Active dashboard object
- `setCurrentDashboard()` - Set dashboard
- `isEditing` - Edit mode flag
- `setIsEditing()` - Toggle edit mode
- `saveDashboard()` - Persist dashboard changes
- `addWidget()` - Add widget to dashboard
- `updateWidget()` - Modify widget configuration
- `removeWidget()` - Delete widget
- `updateLayout()` - Save layout changes

### Data Context Store (`src/stores/dataContextStore.ts`)
Zustand store for user/security context:
- `user` - Current user object
- `setUser()` - Set user context
- `permissions` - User permissions
- `canAccess()` - Check widget access
- Used by SecureWidget for ABAC

## Usage Pattern

```typescript
import {
  DashboardCanvas,
  WidgetPalette,
  DashboardToolbar,
  useDashboardStore,
  useDataContextStore
} from '@dashboard/dashboard-builder';

function MyApp() {
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const { setCurrentDashboard, setIsEditing } = useDashboardStore();
  const { setUser } = useDataContextStore();

  useEffect(() => {
    // Set user context for ABAC
    setUser(currentUser);

    // Load dashboard
    setCurrentDashboard(dashboardData);
    setIsEditing(true);
  }, []);

  return (
    <div>
      <DashboardToolbar
        onShowWidgetPalette={() => setIsPaletteOpen(true)}
      />
      <DashboardCanvas />
      <WidgetPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
      />
    </div>
  );
}
```

## Grid Layout Configuration
react-grid-layout settings in DashboardCanvas:
- Breakpoints: lg (1200px), md (996px), sm (768px), xs (480px)
- Columns: 12 columns
- Row height: 80px
- Drag enabled in edit mode only
- Resize enabled in edit mode only

## Widget Types
Available widget types:
- `chart` - Chart visualizations (bar, line, pie, etc.)
- `table` - Data tables with sorting/filtering
- `metric` - Single metric cards
- `filter` - Filter controls

## Widget Configuration

### Overview
Widgets are fully configurable through a comprehensive modal interface that provides real-time preview and organized configuration sections.

### Opening Configuration
Click the edit button (✎) on any widget when in edit mode to open the configuration modal:

```typescript
// The DashboardCanvas component automatically wires up the edit button
// No additional code needed - just ensure edit mode is enabled
const { setIsEditing } = useDashboardStore();
setIsEditing(true);
```

### Configuration Modal Features

**Split-View Layout:**
- Left side (60%): Configuration form with tabs
- Right side (40%): Live preview of widget

**Tabbed Interface:**
- **Basic**: Title, refresh interval, widget metadata
- **Data Source**: Data source selection, query configuration, parameters
- **Visualization**: Chart type, data mapping, chart-specific options
- **Filters**: Widget-level data filters
- **Interactions**: Click/hover behaviors, drill-down actions
- **Styling**: Colors, typography, custom CSS
- **Advanced**: ABAC security, permissions, performance

**Save Workflow:**
- Changes are tracked locally (not applied until saved)
- "Unsaved changes" indicator shows dirty state
- Cancel button discards changes with confirmation
- Save button persists changes to store

### Configuration Examples

#### Basic Configuration
```typescript
// Accessed via the "Basic" tab
{
  title: "Security Vulnerabilities",
  refreshInterval: 60, // seconds, 0 to disable
}
```

#### Visualization Configuration (Chart)
```typescript
// Accessed via the "Visualization" tab
{
  visualization: {
    type: "echarts",
    chartType: "line", // bar, pie, scatter, heatmap, gauge
    mapping: {
      xAxis: "month",
      yAxis: ["critical", "high", "medium", "low"]
    },
    options: {
      smooth: true,
      area: false,
      stack: false
    },
    styling: {
      colors: ["#dc2626", "#f97316", "#fbbf24", "#22c55e"],
      fontSize: 14,
      fontFamily: "inherit"
    }
  }
}
```

#### Data Source Configuration
```typescript
// Accessed via the "Data Source" tab
{
  dataSource: {
    id: "prod-clickhouse-01",
    name: "Production Database",
    type: "clickhouse",
    connection: {}
  },
  query: {
    baseQuery: "SELECT * FROM vulnerabilities WHERE org_id = {{orgId}}",
    requiredAttributes: ["viewSecurity"],
    organizationField: "org_id",
    parameters: [
      {
        name: "orgId",
        type: "string",
        value: "",
        required: true,
        defaultValue: ""
      }
    ]
  }
}
```

#### Filters Configuration
```typescript
// Accessed via the "Filters" tab
{
  filters: [
    {
      id: "filter-1",
      field: "severity",
      operator: "in",
      value: ["critical", "high"],
      dataType: "string",
      source: "widget"
    }
  ]
}
```

#### Interactions Configuration
```typescript
// Accessed via the "Interactions" tab
{
  interactions: [
    {
      type: "click",
      action: "filter",
      target: "widget-2,widget-3", // Target widget IDs
      parameters: {
        field: "severity",
        value: "{{clickedValue}}"
      }
    }
  ]
}
```

#### Advanced Security Configuration
```typescript
// Accessed via the "Advanced" tab
{
  query: {
    requiredAttributes: ["viewSecurity", "viewVulnerabilities"],
    organizationField: "organization_id",
    teamFields: ["team_id", "department_id"]
  }
}
```

### Programmatic Widget Configuration

You can also configure widgets programmatically using the store:

```typescript
import { useDashboardStore } from '@dashboard/dashboard-builder';

function MyComponent() {
  const { updateWidget } = useDashboardStore();

  const handleUpdateWidget = (widgetId: string) => {
    updateWidget(widgetId, {
      title: "Updated Title",
      refreshInterval: 120,
      visualization: {
        ...widget.visualization,
        chartType: "bar",
        styling: {
          colors: ["#3b82f6", "#ef4444"]
        }
      }
    });
  };

  return <button onClick={() => handleUpdateWidget('widget-1')}>Update Widget</button>;
}
```

### Widget Configuration Schema

All widget configuration follows the `Widget` interface from `@dashboard/core`:

```typescript
interface Widget {
  id: string;
  type: 'chart' | 'table' | 'metric' | 'filter';
  title: string;
  dataSource: DataSource;
  query: SecureQuery;
  visualization: VisualizationConfig;
  filters: WidgetFilter[];
  refreshInterval?: number;
  interactions: WidgetInteraction[];
}
```

### Best Practices

1. **Use Meaningful Titles**: Widget titles should clearly describe the data being displayed
2. **Set Appropriate Refresh Intervals**: Balance freshness vs. performance (30-300 seconds typical)
3. **Configure ABAC Properly**: Always set required attributes for sensitive widgets
4. **Test Queries**: Use mock data in preview to verify query structure before saving
5. **Use Consistent Colors**: Follow your design system's color palette
6. **Add Interactions Thoughtfully**: Only add interactions that provide real value
7. **Document Custom CSS**: If using custom CSS, add comments for maintainability

## Testing
- Vitest for unit testing
- React Testing Library for component tests
- Test files: `*.test.tsx` next to components
- Run tests: `npm run test`
- Coverage: `npm run test:coverage`

## Running
```bash
npm run dev      # Development server with Vite
npm run build    # Production build
npm run test     # Run tests
npm run lint     # ESLint check
```

## Dependencies
- `react` ^19.1.1 - UI library
- `react-dom` ^19.1.1 - DOM rendering
- `zustand` ^5.0.2 - State management
- `react-grid-layout` ^1.5.1 - Drag-and-drop layout
- `echarts` ^5.5.1 - Chart library
- `echarts-for-react` ^3.0.2 - React wrapper for ECharts
- `@tanstack/react-table` ^8.20.6 - Table component
- `react-colorful` ^5.6.1 - Color picker for widget styling
- `@monaco-editor/react` ^4.6.0 - Code editor for SQL/CSS (future enhancement)
- `zod` ^3.25.76 - Schema validation (future enhancement)
- `@dashboard/core` * - Shared types
- `tailwindcss` ^3.4.17 - Styling

## Development Notes
- Components are designed to be reusable and composable
- State is managed centrally in Zustand stores
- ABAC security is enforced at widget level via SecureWidget
- Edit mode controls whether layout is draggable
- Persistence layer can be added via dashboardStore.saveDashboard()

## Creating Custom Widgets

### Extending BaseWidget

All widgets should extend `BaseWidget` to inherit common functionality:

```typescript
import React from 'react';
import type { QueryResult } from '@dashboard/core';
import { BaseWidget, type BaseWidgetProps } from './BaseWidget';

export class MyCustomWidget extends BaseWidget<BaseWidgetProps> {
  protected renderContent(data: QueryResult): React.ReactNode {
    // Render your widget content here
    return (
      <div>
        <h2>My Custom Visualization</h2>
        {/* Your custom rendering logic */}
      </div>
    );
  }

  // Optional: Customize loading state
  protected renderSkeleton(): React.ReactNode {
    return <div className="animate-pulse">Loading my widget...</div>;
  }

  // Optional: Lifecycle hooks
  protected onBeforeFetch(): boolean {
    // Return false to cancel fetch
    return true;
  }

  protected onAfterFetch(data: QueryResult): QueryResult {
    // Transform or validate data
    return data;
  }

  protected onCleanup(): void {
    // Clean up resources (e.g., dispose chart instances)
  }
}
```

### Creating a New Chart Type

1. **Create the Adapter** in `src/adapters/charts/`:

```typescript
import type { EChartsOption } from 'echarts';
import type { QueryResult, VisualizationConfig } from '@dashboard/core';
import { BaseChartAdapter } from './BaseChartAdapter';

export class MyChartAdapter extends BaseChartAdapter {
  protected buildChartOption(
    data: QueryResult,
    config: VisualizationConfig
  ): EChartsOption {
    const transformedData = this.transformData(data, config.mapping);

    return {
      // Your ECharts configuration
      series: [{
        type: 'custom',
        data: transformedData.series[0].data,
        // ...
      }]
    };
  }
}
```

2. **Create the Widget** in `src/components/widgets/charts/`:

```typescript
import React from 'react';
import { BaseWidget } from '../BaseWidget';
import { MyChartAdapter } from '../../../adapters/charts/MyChartAdapter';

export class MyChartWidget extends BaseWidget {
  private adapter: MyChartAdapter | null = null;

  protected renderContent(data: QueryResult): React.ReactNode {
    return <ChartRenderer
      data={data}
      config={this.props.widget.visualization}
      AdapterClass={MyChartAdapter}
      onMount={(adapter) => { this.adapter = adapter; }}
    />;
  }

  protected onCleanup(): void {
    if (this.adapter) {
      this.adapter.dispose();
      this.adapter = null;
    }
  }
}
```

3. **Register the Chart Type** in `src/components/widgets/chartRegistry.tsx`:

```typescript
import { MyChartWidget } from './charts/MyChartWidget';

export const chartRegistry: Record<ChartType, ChartWidgetClass> = {
  // ... existing charts
  mychart: MyChartWidget,
};
```

### Widget Architecture Benefits

- **Separation of Concerns**: Data fetching, permissions, and rendering are separated
- **Code Reuse**: Common functionality inherited from BaseWidget
- **Easy Testing**: Test widgets and adapters independently
- **Type Safety**: Full TypeScript support throughout
- **Extensibility**: Easy to add new widget and chart types
- **Maintainability**: Clear structure makes code easier to understand and modify

## Developer Documentation

For detailed information on extending the dashboard-builder package:

### Development & Extension

- **[Adding Widgets Guide](./ADDING_WIDGETS.md)** - Comprehensive guide for creating custom widgets
  - Step-by-step tutorial with D3 bar chart example
  - Complete code examples for adapters and widgets
  - Architecture overview and best practices
  - Testing checklist and troubleshooting guide
  - API reference for BaseWidget and ChartAdapter

- **[Widget Quick Reference](./WIDGET_QUICK_REF.md)** - Quick reference for widget development
  - Checklists and code templates
  - Common patterns and examples
  - Debugging commands
  - Performance tips
  - Links to existing widget implementations

### Architecture & Design

- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Comprehensive architecture guide
  - Modern widget architecture (v2) with type safety
  - Data layer: Query cache, providers, ABAC security
  - Widget Engine: Unified functional component
  - Scoped event bus for cross-widget interactions
  - Plugin system for extensibility

- **[NEW_ARCHITECTURE_SUMMARY.md](./NEW_ARCHITECTURE_SUMMARY.md)** - Quick architecture summary
  - Key features and benefits
  - Migration path from legacy to modern architecture
  - Complete file structure

- **[USAGE_EXAMPLES.md](./USAGE_EXAMPLES.md)** - Comprehensive usage examples
  - Creating type-safe widgets
  - Using WidgetEngine
  - Custom renderers and metadata
  - Performance monitoring

### Production Deployment

- **[PRODUCTION_DEPLOYMENT.md](./PRODUCTION_DEPLOYMENT.md)** - Production deployment guide ⚠️
  - Pre-deployment checklist
  - Environment variable configuration
  - Authentication setup (REQUIRED)
  - Mock data safety measures
  - Security considerations (ABAC, CSP, API)
  - Performance optimization
  - Monitoring and troubleshooting
