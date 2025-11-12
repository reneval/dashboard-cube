# AI Project Generation Specification: Secure Dashboard Platform

## Project Overview

Create a comprehensive dashboard platform for a vulnerability exploration system (similar to SecurityScorecard.com) with the following core capabilities:
- Drag-and-drop dashboard builder
- Multi-tenant data isolation with ABAC (Attribute-Based Access Control)
- Embeddable dashboards
- Template system
- Complex filtering and visualization

## Technical Stack Requirements

### Existing Infrastructure
- **Frontend**: React with TypeScript
- **Backend**: Node.js with TypeScript
- **Databases**: PostgreSQL (transactional data), ClickHouse (analytical data)
- **State Management**: Zustand
- **Component Library**: shadcn/ui

### Required New Technologies
- **Query Layer**: Cube.js for ClickHouse integration
- **Visualization**: Apache ECharts, TanStack Table, Tremor
- **Layout**: React-Grid-Layout
- **Caching**: Redis
- **Security**: Casbin for ABAC, Jose for JWT

## System Requirements

### Performance
- Handle millions of records efficiently
- Query response time: 1-3 seconds
- Support for pre-aggregations and caching
- No real-time updates required (polling acceptable)

### Security & Access Control
- Multi-tenant isolation at organization level
- Attribute-Based Access Control (ABAC)
- Sub-team support within organizations
- Row-level and column-level security
- Secure embedding with token-based authentication

### User Capabilities
- Create custom dashboards with drag-and-drop
- Visualize data through charts, tables, and metric cards
- Apply complex filters at global and widget level
- Share dashboards with access control preservation
- Use and create dashboard templates
- Embed dashboards in external applications

## Project Structure

```
vulnerability-dashboard-platform/
├── packages/
│   ├── core/                    # Shared types and utilities
│   │   ├── src/
│   │   │   ├── types/          # TypeScript interfaces
│   │   │   ├── utils/          # Shared utilities
│   │   │   └── constants/      # Shared constants
│   │   └── package.json
│   │
│   ├── data-layer/              # Cube.js and data access
│   │   ├── schema/             # Cube.js schemas
│   │   ├── src/
│   │   │   ├── cube/          # Cube.js configuration
│   │   │   ├── security/      # ABAC implementation
│   │   │   └── cache/         # Redis caching
│   │   └── package.json
│   │
│   ├── dashboard-builder/       # React dashboard application
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── canvas/    # Dashboard canvas
│   │   │   │   ├── widgets/   # Widget components
│   │   │   │   ├── filters/   # Filter builders
│   │   │   │   └── templates/ # Template components
│   │   │   ├── hooks/         # Custom React hooks
│   │   │   ├── stores/        # Zustand stores
│   │   │   ├── adapters/      # Visualization adapters
│   │   │   └── services/      # API services
│   │   └── package.json
│   │
│   ├── embed-sdk/               # Embeddable dashboard SDK
│   │   ├── src/
│   │   │   ├── sdk/           # SDK implementation
│   │   │   ├── security/      # Embed security
│   │   │   └── sandbox/       # Iframe sandbox
│   │   └── package.json
│   │
│   └── api/                     # Node.js backend
│       ├── src/
│       │   ├── routes/        # API routes
│       │   ├── middleware/    # Express middleware
│       │   ├── services/      # Business logic
│       │   └── models/        # Data models
│       └── package.json
│
├── docker-compose.yml           # Local development setup
├── nx.json                      # Nx monorepo configuration
└── package.json
```

## Core Domain Models (TypeScript)

```typescript
// packages/core/src/types/dashboard.types.ts

export interface Dashboard {
  id: string;
  name: string;
  description?: string;
  organizationId: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  templateId?: string;
  widgets: Widget[];
  layout: LayoutConfig[];
  globalFilters: GlobalFilter[];
  shareSettings: ShareSettings;
  embedSettings: EmbedSettings;
  metadata: DashboardMetadata;
}

export interface Widget {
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

export interface SecureQuery {
  baseQuery: string;
  requiredAttributes: string[];
  organizationField: string;
  teamFields?: string[];
  parameters: QueryParameter[];
  aggregations?: Aggregation[];
  timeRange?: TimeRange;
}

export interface DataContext {
  userId: string;
  organizationId: string;
  teamIds: string[];
  attributes: Record<string, any>;
  permissions: Permission[];
  dataScopes: DataScope[];
}

export interface VisualizationConfig {
  type: string;
  chartType?: 'line' | 'bar' | 'pie' | 'scatter' | 'heatmap' | 'gauge';
  options: Record<string, any>;
  mapping: DataMapping;
  styling: VisualizationStyle;
}

export interface Filter {
  id: string;
  field: string;
  operator: FilterOperator;
  value: any;
  dataType: 'string' | 'number' | 'date' | 'boolean';
  isLocked?: boolean;
}

export interface DashboardTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  thumbnail?: string;
  widgets: TemplateWidget[];
  defaultFilters: Filter[];
  requiredDataSources: string[];
  tags: string[];
}
```

## Implementation Tasks

### Phase 1: Data Layer Setup

#### Task 1.1: Configure Cube.js with ClickHouse
```typescript
// packages/data-layer/src/cube/cube.config.ts

export default {
  dbType: 'clickhouse',
  driverFactory: () => ({
    type: 'clickhouse',
    host: process.env.CLICKHOUSE_HOST,
    port: process.env.CLICKHOUSE_PORT,
    database: process.env.CLICKHOUSE_DB,
    username: process.env.CLICKHOUSE_USER,
    password: process.env.CLICKHOUSE_PASSWORD,
  }),
  
  contextToAppId: ({ securityContext }) => 
    `org_${securityContext.organizationId}`,
  
  preAggregationsSchema: ({ securityContext }) =>
    `pre_aggregations_${securityContext.organizationId}`,
    
  queryRewrite: (query, { securityContext }) => {
    // Inject ABAC filters
    return injectSecurityFilters(query, securityContext);
  },
};
```

#### Task 1.2: Create ABAC Security Layer
```typescript
// packages/data-layer/src/security/abac.service.ts

export class ABACService {
  private enforcer: Enforcer;

  async initialize() {
    const model = await newModel(`
      [request_definition]
      r = sub, obj, act
      
      [policy_definition]
      p = sub, obj, act, conditions
      
      [role_definition]
      g = _, _
      
      [policy_effect]
      e = some(where (p.eft == allow))
      
      [matchers]
      m = g(r.sub, p.sub) && r.obj == p.obj && r.act == p.act && eval(p.conditions)
    `);
    
    this.enforcer = await newEnforcer(model, adapter);
  }

  async checkAccess(context: DataContext, resource: string, action: string): Promise<boolean> {
    return this.enforcer.enforce(context.userId, resource, action);
  }

  async getDataFilters(context: DataContext): Promise<string> {
    const filters = [];
    
    // Organization filter
    filters.push(`organization_id = '${context.organizationId}'`);
    
    // Team filters if applicable
    if (context.teamIds.length > 0) {
      filters.push(`team_id IN (${context.teamIds.map(id => `'${id}'`).join(',')})`);
    }
    
    // Attribute-based filters
    for (const [key, value] of Object.entries(context.attributes)) {
      filters.push(this.buildAttributeFilter(key, value));
    }
    
    return filters.join(' AND ');
  }
}
```

### Phase 2: Visualization Components

#### Task 2.1: Create Visualization Adapter System
```typescript
// packages/dashboard-builder/src/adapters/chart.adapter.ts

export abstract class ChartAdapter<TConfig = any> {
  abstract readonly type: string;
  
  abstract render(
    data: QueryResult,
    config: TConfig,
    containerRef: React.RefObject<HTMLDivElement>
  ): void;
  
  abstract updateData(data: QueryResult): void;
  abstract updateConfig(config: TConfig): void;
  abstract dispose(): void;
  
  protected transformData(data: QueryResult): any {
    // Base transformation logic
    return data;
  }
}

export class EChartsAdapter extends ChartAdapter<EChartsConfig> {
  private chart: ECharts | null = null;
  readonly type = 'echarts';

  render(data: QueryResult, config: EChartsConfig, containerRef: React.RefObject<HTMLDivElement>) {
    if (!containerRef.current) return;
    
    this.chart = init(containerRef.current);
    
    const option = this.buildOption(data, config);
    this.chart.setOption(option);
    
    // Handle resize
    window.addEventListener('resize', this.handleResize);
  }

  private buildOption(data: QueryResult, config: EChartsConfig): EChartsOption {
    return {
      title: { text: config.title },
      tooltip: { trigger: 'axis' },
      legend: { data: config.legend },
      xAxis: { type: 'category', data: data.categories },
      yAxis: { type: 'value' },
      series: this.buildSeries(data, config),
      ...config.customOptions
    };
  }

  updateData(data: QueryResult) {
    if (!this.chart) return;
    // Update only data, keep config
    this.chart.setOption({ series: this.buildSeries(data) });
  }

  dispose() {
    window.removeEventListener('resize', this.handleResize);
    this.chart?.dispose();
  }
}
```

#### Task 2.2: Build Widget Component System
```typescript
// packages/dashboard-builder/src/components/widgets/SecureWidget.tsx

export const SecureWidget: React.FC<WidgetProps> = ({ widget, isEditing }) => {
  const { data, loading, error, refetch } = useSecureQuery(widget);
  const { canAccess, maskedFields } = useABAC(widget.requiredAttributes);
  const [localFilters, setLocalFilters] = useState<Filter[]>([]);

  if (!canAccess) {
    return <AccessDeniedWidget message="Insufficient permissions" />;
  }

  if (loading) {
    return <WidgetSkeleton type={widget.type} />;
  }

  if (error) {
    return <WidgetError error={error} onRetry={refetch} />;
  }

  return (
    <WidgetContainer
      title={widget.title}
      isEditing={isEditing}
      onRemove={widget.onRemove}
      actions={<WidgetActions widget={widget} />}
    >
      <VisualizationRenderer
        type={widget.type}
        data={maskSensitiveData(data, maskedFields)}
        config={widget.visualization}
        filters={[...widget.filters, ...localFilters]}
        onFilterChange={setLocalFilters}
      />
    </WidgetContainer>
  );
};
```

### Phase 3: Dashboard Builder UI

#### Task 3.1: Implement Drag-and-Drop Canvas
```typescript
// packages/dashboard-builder/src/components/canvas/DashboardCanvas.tsx

export const DashboardCanvas: React.FC<CanvasProps> = ({ dashboard, onUpdate }) => {
  const [isDragging, setIsDragging] = useState(false);
  const { widgets, layout, addWidget, removeWidget, updateLayout } = useDashboardStore();

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    const widgetType = e.dataTransfer?.getData('widgetType');
    if (widgetType) {
      const newWidget = createWidget(widgetType);
      addWidget(newWidget);
    }
  };

  const handleLayoutChange = (newLayout: Layout[]) => {
    updateLayout(newLayout);
    onUpdate({ layout: newLayout });
  };

  return (
    <div 
      className="dashboard-canvas"
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      <ResponsiveGridLayout
        className="layout"
        layouts={{ lg: layout }}
        breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
        cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
        rowHeight={60}
        onLayoutChange={handleLayoutChange}
        draggableHandle=".widget-drag-handle"
        isDroppable={true}
        droppingItem={{ i: 'drop-placeholder', w: 4, h: 4 }}
      >
        {widgets.map(widget => (
          <div key={widget.id} className="widget-wrapper">
            <SecureWidget widget={widget} isEditing={true} />
          </div>
        ))}
      </ResponsiveGridLayout>
    </div>
  );
};
```

#### Task 3.2: Create Filter Builder
```typescript
// packages/dashboard-builder/src/components/filters/FilterBuilder.tsx

export const FilterBuilder: React.FC<FilterBuilderProps> = ({ 
  availableFields, 
  existingFilters, 
  onApply 
}) => {
  const [filters, setFilters] = useState<Filter[]>(existingFilters);
  const { userContext } = useDataContext();

  const handleAddFilter = () => {
    const newFilter: Filter = {
      id: generateId(),
      field: '',
      operator: FilterOperator.EQUALS,
      value: null,
      dataType: 'string'
    };
    setFilters([...filters, newFilter]);
  };

  const handleFilterChange = (filterId: string, changes: Partial<Filter>) => {
    setFilters(filters.map(f => 
      f.id === filterId ? { ...f, ...changes } : f
    ));
  };

  const validateFilters = (): boolean => {
    return filters.every(filter => {
      // Check if user has access to this field
      const field = availableFields.find(f => f.name === filter.field);
      if (!field) return false;
      
      return hasFieldAccess(field, userContext);
    });
  };

  const buildQueryString = (): string => {
    return filters
      .map(f => `${f.field} ${f.operator} '${f.value}'`)
      .join(' AND ');
  };

  return (
    <Card className="filter-builder">
      <CardHeader>
        <CardTitle>Filters</CardTitle>
        <Button onClick={handleAddFilter} size="sm">
          <Plus className="w-4 h-4 mr-1" /> Add Filter
        </Button>
      </CardHeader>
      <CardContent>
        {filters.map(filter => (
          <FilterRow
            key={filter.id}
            filter={filter}
            fields={availableFields}
            onChange={(changes) => handleFilterChange(filter.id, changes)}
            onRemove={() => removeFilter(filter.id)}
          />
        ))}
      </CardContent>
      <CardFooter>
        <Button 
          onClick={() => onApply(filters)} 
          disabled={!validateFilters()}
        >
          Apply Filters
        </Button>
      </CardFooter>
    </Card>
  );
};
```

### Phase 4: Template System

#### Task 4.1: Implement Template Engine
```typescript
// packages/dashboard-builder/src/services/template.service.ts

export class TemplateService {
  private templates: Map<string, DashboardTemplate> = new Map();

  async loadSystemTemplates() {
    const templates = await api.getSystemTemplates();
    templates.forEach(t => this.templates.set(t.id, t));
  }

  async instantiateTemplate(
    templateId: string, 
    context: DataContext
  ): Promise<Dashboard> {
    const template = this.templates.get(templateId);
    if (!template) throw new Error('Template not found');

    // Check if user has required data access
    const hasAccess = await this.validateDataAccess(template, context);
    if (!hasAccess) throw new Error('Insufficient data access for this template');

    // Create dashboard instance
    const dashboard: Dashboard = {
      id: generateId(),
      name: `${template.name} - ${new Date().toLocaleDateString()}`,
      organizationId: context.organizationId,
      createdBy: context.userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      templateId: template.id,
      widgets: await this.instantiateWidgets(template.widgets, context),
      layout: this.generateLayout(template.widgets),
      globalFilters: this.adaptFilters(template.defaultFilters, context),
      shareSettings: this.getDefaultShareSettings(),
      embedSettings: this.getDefaultEmbedSettings(),
      metadata: { source: 'template', templateVersion: template.version }
    };

    return dashboard;
  }

  private async instantiateWidgets(
    templateWidgets: TemplateWidget[], 
    context: DataContext
  ): Promise<Widget[]> {
    return Promise.all(templateWidgets.map(async tw => {
      const widget: Widget = {
        id: generateId(),
        type: tw.type,
        title: tw.title,
        dataSource: await this.resolveDataSource(tw.dataSourceRef, context),
        query: this.buildSecureQuery(tw.queryTemplate, context),
        visualization: tw.visualization,
        filters: [],
        interactions: tw.interactions || []
      };

      return widget;
    }));
  }
}
```

### Phase 5: Embedding System

#### Task 5.1: Create Embed SDK
```typescript
// packages/embed-sdk/src/sdk/embed.sdk.ts

export class DashboardEmbedSDK {
  private iframe: HTMLIFrameElement | null = null;
  private messageHandler: MessageHandler;
  private authToken: string;

  constructor(config: EmbedConfig) {
    this.authToken = config.authToken;
    this.messageHandler = new MessageHandler(config.origin);
  }

  async embed(options: EmbedOptions): Promise<EmbedInstance> {
    const container = document.getElementById(options.containerId);
    if (!container) throw new Error('Container not found');

    // Generate secure embed URL
    const embedUrl = await this.generateEmbedUrl(options);

    // Create sandboxed iframe
    this.iframe = document.createElement('iframe');
    this.iframe.src = embedUrl;
    this.iframe.sandbox.add('allow-scripts', 'allow-same-origin');
    this.iframe.style.width = '100%';
    this.iframe.style.height = '100%';
    this.iframe.style.border = 'none';

    container.appendChild(this.iframe);

    // Setup message passing
    this.setupMessageHandlers();

    return {
      updateFilters: (filters) => this.sendMessage('updateFilters', filters),
      refresh: () => this.sendMessage('refresh'),
      destroy: () => this.destroy(),
      on: (event, handler) => this.messageHandler.on(event, handler)
    };
  }

  private async generateEmbedUrl(options: EmbedOptions): Promise<string> {
    const payload = {
      dashboardId: options.dashboardId,
      filters: options.filters,
      theme: options.theme,
      mode: 'embedded'
    };

    const token = await this.signPayload(payload);
    return `${options.baseUrl}/embed?token=${token}`;
  }

  private setupMessageHandlers() {
    window.addEventListener('message', (event) => {
      if (!this.validateOrigin(event.origin)) return;
      
      this.messageHandler.handle(event.data);
    });
  }

  private sendMessage(type: string, data?: any) {
    if (!this.iframe?.contentWindow) return;
    
    this.iframe.contentWindow.postMessage({
      type,
      data,
      timestamp: Date.now()
    }, '*');
  }
}
```

### Phase 6: API Integration

#### Task 6.1: Create Dashboard API
```typescript
// packages/api/src/routes/dashboard.routes.ts

export const dashboardRouter = Router();

dashboardRouter.use(authenticateUser);
dashboardRouter.use(extractDataContext);

dashboardRouter.post('/dashboards', async (req, res) => {
  const { dashboard } = req.body;
  const { dataContext } = req;

  // Validate user can create dashboard
  if (!await canCreateDashboard(dataContext)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }

  // Apply organization context
  dashboard.organizationId = dataContext.organizationId;
  dashboard.createdBy = dataContext.userId;

  // Validate all queries have proper security
  for (const widget of dashboard.widgets) {
    widget.query = await secureQuery(widget.query, dataContext);
  }

  const saved = await dashboardService.save(dashboard);
  res.json({ dashboard: saved });
});

dashboardRouter.get('/dashboards/:id', async (req, res) => {
  const { id } = req.params;
  const { dataContext } = req;

  const dashboard = await dashboardService.findById(id);
  
  if (!dashboard || dashboard.organizationId !== dataContext.organizationId) {
    return res.status(404).json({ error: 'Dashboard not found' });
  }

  // Apply user's data context to widgets
  const secureDashboard = await applyDataContext(dashboard, dataContext);
  
  res.json({ dashboard: secureDashboard });
});

dashboardRouter.post('/dashboards/:id/share', async (req, res) => {
  const { id } = req.params;
  const { recipients, permissions } = req.body;
  const { dataContext } = req;

  // Generate share tokens with embedded permissions
  const shareTokens = await Promise.all(
    recipients.map(recipient => 
      generateShareToken(id, recipient, permissions, dataContext)
    )
  );

  res.json({ shareTokens });
});
```

## Configuration Files

### Package.json (Root)
```json
{
  "name": "vulnerability-dashboard-platform",
  "version": "1.0.0",
  "private": true,
  "workspaces": [
    "packages/*"
  ],
  "scripts": {
    "dev": "nx run-many --target=dev --all --parallel",
    "build": "nx run-many --target=build --all",
    "test": "nx run-many --target=test --all",
    "lint": "nx run-many --target=lint --all"
  },
  "devDependencies": {
    "@nx/workspace": "^17.0.0",
    "@types/node": "^20.0.0",
    "typescript": "^5.3.0"
  }
}
```

### Docker Compose for Development
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: vulnerabilities
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  clickhouse:
    image: clickhouse/clickhouse-server:latest
    ports:
      - "8123:8123"
      - "9000:9000"
    volumes:
      - clickhouse_data:/var/lib/clickhouse
    environment:
      CLICKHOUSE_DB: analytics
      CLICKHOUSE_USER: admin
      CLICKHOUSE_PASSWORD: password

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data

  cube:
    build: ./packages/data-layer
    ports:
      - "4000:4000"
    environment:
      CUBEJS_DB_TYPE: clickhouse
      CUBEJS_DB_HOST: clickhouse
      CUBEJS_DB_PORT: 8123
      CUBEJS_DB_NAME: analytics
      CUBEJS_DB_USER: admin
      CUBEJS_DB_PASS: password
      CUBEJS_REDIS_URL: redis://redis:6379
      CUBEJS_API_SECRET: secret
    depends_on:
      - clickhouse
      - redis

volumes:
  postgres_data:
  clickhouse_data:
  redis_data:
```

## Environment Variables
```env
# Database
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=vulnerabilities
POSTGRES_USER=admin
POSTGRES_PASSWORD=password

CLICKHOUSE_HOST=localhost
CLICKHOUSE_PORT=8123
CLICKHOUSE_DB=analytics
CLICKHOUSE_USER=admin
CLICKHOUSE_PASSWORD=password

# Redis
REDIS_URL=redis://localhost:6379

# Cube.js
CUBEJS_API_SECRET=your-secret-key
CUBEJS_DB_TYPE=clickhouse

# API
API_PORT=3000
JWT_SECRET=your-jwt-secret
CORS_ORIGIN=http://localhost:3001

# Frontend
REACT_APP_API_URL=http://localhost:3000
REACT_APP_CUBE_URL=http://localhost:4000
REACT_APP_EMBED_URL=http://localhost:3001/embed
```

## Testing Strategy

### Unit Tests
```typescript
// packages/dashboard-builder/src/components/widgets/SecureWidget.test.tsx

describe('SecureWidget', () => {
  it('should show access denied when user lacks permissions', () => {
    const mockContext = createMockContext({ permissions: [] });
    const widget = createMockWidget({ requiredAttributes: ['admin'] });
    
    render(
      <DataContextProvider value={mockContext}>
        <SecureWidget widget={widget} />
      </DataContextProvider>
    );
    
    expect(screen.getByText('Insufficient permissions')).toBeInTheDocument();
  });

  it('should mask sensitive fields based on ABAC', () => {
    const mockContext = createMockContext({ 
      attributes: { viewSensitive: false } 
    });
    const widget = createMockWidget({ 
      data: { sensitive: 'secret', public: 'visible' } 
    });
    
    render(
      <DataContextProvider value={mockContext}>
        <SecureWidget widget={widget} />
      </DataContextProvider>
    );
    
    expect(screen.queryByText('secret')).not.toBeInTheDocument();
    expect(screen.getByText('visible')).toBeInTheDocument();
  });
});
```

## Deployment Checklist

- [ ] Set up ClickHouse cluster with replication
- [ ] Configure Redis with persistence and clustering
- [ ] Implement rate limiting on API endpoints
- [ ] Set up CDN for embed SDK
- [ ] Configure CORS policies properly
- [ ] Implement audit logging for data access
- [ ] Set up monitoring with Prometheus/Grafana
- [ ] Create backup strategy for PostgreSQL and ClickHouse
- [ ] Implement SSL/TLS for all connections
- [ ] Set up CI/CD pipeline with security scanning
- [ ] Document API endpoints with OpenAPI/Swagger
- [ ] Create user documentation for dashboard builder
- [ ] Set up error tracking with Sentry
- [ ] Implement health check endpoints
- [ ] Configure auto-scaling for API and Cube.js

## Performance Optimizations

1. **ClickHouse Optimizations**
    - Create materialized views for common aggregations
    - Partition tables by date/organization
    - Use appropriate codecs for compression
    - Configure merge tree settings optimally

2. **Caching Strategy**
    - Cache Cube.js queries in Redis (TTL: 5 minutes)
    - Cache user permissions (TTL: 15 minutes)
    - Cache dashboard definitions (TTL: 1 hour)
    - Implement cache invalidation on updates

3. **Frontend Optimizations**
    - Lazy load visualization libraries
    - Virtualize large tables
    - Debounce filter changes
    - Use React.memo for widget components
    - Implement progressive data loading

## Security Considerations

1. **Data Access**
    - Never expose raw SQL to frontend
    - Validate all queries server-side
    - Implement query complexity limits
    - Log all data access attempts

2. **Embedding Security**
    - Use signed JWTs with short expiry
    - Validate embed origins
    - Implement CSP headers
    - Sandbox iframe content

3. **ABAC Implementation**
    - Store policies in PostgreSQL
    - Cache policy decisions in Redis
    - Audit all permission checks
    - Implement break-glass access

---

## Generation Instructions for AI

When generating this project:

1. **Start with the data layer** - Set up Cube.js schemas and ABAC first
2. **Create reusable components** - Build the widget and visualization system
3. **Implement security at every layer** - Never trust client-side data
4. **Use TypeScript strictly** - Define all interfaces and types
5. **Follow the monorepo structure** - Keep packages isolated and focused
6. **Write tests alongside code** - Aim for 80% coverage minimum
7. **Document as you build** - Include JSDoc comments and README files
8. **Consider scale from the start** - Design for millions of records
9. **Make it extensible** - Use adapter patterns and dependency injection
10. **Prioritize user experience** - Fast queries, smooth drag-and-drop, clear error messages

This specification should enable you to generate a complete, production-ready dashboard platform with all the requested features.
