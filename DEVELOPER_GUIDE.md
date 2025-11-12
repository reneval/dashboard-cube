# Developer Guide

## Table of Contents
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Development Workflow](#development-workflow)
- [Architecture Overview](#architecture-overview)
- [Creating Components](#creating-components)
- [Working with State](#working-with-state)
- [Adding New Visualizations](#adding-new-visualizations)
- [Security Guidelines](#security-guidelines)
- [Testing](#testing)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

---

## Getting Started

### Prerequisites

- Node.js 20+
- Docker Desktop
- PostgreSQL client (optional, for database access)
- Git

### Initial Setup

1. **Clone the repository:**
```bash
git clone https://github.com/your-org/dashboard-ui.git
cd dashboard-ui
```

2. **Install dependencies:**
```bash
npm install
```

3. **Configure environment:**
```bash
cp .env.example .env
# Edit .env with your local configuration
```

4. **Start infrastructure services:**
```bash
npm run docker:up
```

5. **Initialize databases:**
```bash
# PostgreSQL
docker exec -i dashboard-postgres psql -U admin -d vulnerabilities < packages/api/src/models/schema.sql

# ClickHouse
docker exec -i dashboard-clickhouse clickhouse-client --multiquery < packages/data-layer/schema/clickhouse-schema.sql
```

6. **Start development servers:**
```bash
# All services
npm run dev

# Or individually
npm run dev:frontend  # http://localhost:5173
npm run dev:api       # http://localhost:3000
npm run dev:cube      # http://localhost:4000
```

---

## Project Structure

This is an **Nx monorepo** with the following structure:

```
dashboard-ui/
├── packages/
│   ├── core/                    # Shared types & utilities
│   │   ├── src/
│   │   │   ├── types/          # TypeScript interfaces
│   │   │   ├── utils/          # Utility functions
│   │   │   └── constants/      # Constants
│   │   └── package.json
│   │
│   ├── data-layer/              # Cube.js & data access
│   │   ├── schema/             # Cube.js schemas
│   │   ├── src/
│   │   │   ├── cube/          # Cube.js config
│   │   │   ├── security/      # ABAC (Casbin)
│   │   │   └── cache/         # Redis caching
│   │   └── package.json
│   │
│   ├── dashboard-builder/       # React frontend
│   │   ├── src/
│   │   │   ├── components/    # React components
│   │   │   ├── hooks/         # Custom hooks
│   │   │   ├── stores/        # Zustand stores
│   │   │   ├── adapters/      # Visualization adapters
│   │   │   ├── services/      # API services
│   │   │   └── test/          # Test utilities
│   │   ├── vitest.config.ts   # Test configuration
│   │   └── package.json
│   │
│   ├── embed-sdk/               # Embedding SDK
│   │   ├── src/
│   │   │   ├── sdk/           # SDK implementation
│   │   │   ├── security/      # JWT handling
│   │   │   └── components/    # Embed viewer
│   │   └── package.json
│   │
│   └── api/                     # Express backend
│       ├── src/
│       │   ├── routes/        # API routes
│       │   ├── middleware/    # Express middleware
│       │   ├── services/      # Business logic
│       │   └── models/        # Database schemas
│       ├── vitest.config.ts   # Test configuration
│       └── package.json
│
├── docker-compose.yml           # Infrastructure
├── nx.json                      # Nx configuration
├── API.md                       # API documentation
├── TESTING.md                   # Testing guide
└── README.md                    # Overview
```

### Package Overview

| Package | Purpose | Key Technologies |
|---------|---------|------------------|
| `@dashboard/core` | Shared types and utilities | TypeScript |
| `@dashboard/data-layer` | Data access and security | Cube.js, Casbin, Redis |
| `@dashboard/dashboard-builder` | Frontend application | React, Zustand, ECharts |
| `@dashboard/embed-sdk` | Embeddable dashboards | React, PostMessage API |
| `@dashboard/api` | Backend API | Express, PostgreSQL |

---

## Development Workflow

### Branch Strategy

```
main          # Production-ready code
├── develop   # Development branch
├── feature/* # Feature branches
├── fix/*     # Bug fix branches
└── release/* # Release branches
```

### Making Changes

1. **Create a feature branch:**
```bash
git checkout -b feature/add-new-chart-type
```

2. **Make your changes:**
```bash
# Edit files
npm run lint           # Check for linting errors
npm run test:run       # Run tests
```

3. **Commit changes:**
```bash
git add .
git commit -m "feat: add new chart type for heatmaps"
```

4. **Push and create PR:**
```bash
git push origin feature/add-new-chart-type
# Create Pull Request on GitHub
```

### Commit Message Convention

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add new feature
fix: bug fix
docs: documentation changes
style: formatting, missing semicolons, etc.
refactor: code refactoring
test: add or update tests
chore: maintenance tasks
```

---

## Architecture Overview

### Frontend Architecture

```
┌─────────────────────────────────────┐
│         React Application           │
│  ┌───────────────────────────────┐  │
│  │   ErrorBoundary (Top Level)   │  │
│  │  ┌─────────────────────────┐  │  │
│  │  │  Dashboard Canvas       │  │  │
│  │  │  ┌─────────────────┐    │  │  │
│  │  │  │ Widget (Chart)  │    │  │  │
│  │  │  └─────────────────┘    │  │  │
│  │  │  ┌─────────────────┐    │  │  │
│  │  │  │ Widget (Table)  │    │  │  │
│  │  │  └─────────────────┘    │  │  │
│  │  └─────────────────────────┘  │  │
│  └───────────────────────────────┘  │
└─────────────────────────────────────┘
         │
         ↓ API Calls
┌─────────────────────────────────────┐
│         Express API Server           │
│  ┌───────────────────────────────┐  │
│  │  Auth Middleware              │  │
│  │  ABAC Authorization          │  │
│  │  Route Handlers              │  │
│  └───────────────────────────────┘  │
└─────────────────────────────────────┘
         │
         ↓ Secure Queries
┌─────────────────────────────────────┐
│         Cube.js Data Layer           │
│  ┌───────────────────────────────┐  │
│  │  Multi-tenant Isolation       │  │
│  │  Query Rewriting             │  │
│  │  Pre-aggregations            │  │
│  └───────────────────────────────┘  │
└─────────────────────────────────────┘
         │
         ↓
┌─────────────────────────────────────┐
│    ClickHouse / PostgreSQL           │
└─────────────────────────────────────┘
```

### Data Flow

1. **User Interaction** → Component
2. **Component** → Zustand Store (state update)
3. **Store** → API Service (data fetch)
4. **API Service** → Express Backend
5. **Backend** → ABAC Check (authorization)
6. **Backend** → Cube.js (secure query)
7. **Cube.js** → ClickHouse (execute query)
8. **Response** flows back up the chain

### Security Layers

1. **JWT Authentication**: All API requests
2. **Organization Isolation**: Automatic in queries
3. **ABAC Policies**: Fine-grained permissions
4. **Query Rewriting**: Inject security filters
5. **Field Masking**: Hide sensitive data

---

## Creating Components

### Component Structure

```typescript
// packages/dashboard-builder/src/components/MyComponent.tsx

import React from 'react';
import type { MyComponentProps } from '@dashboard/core';

/**
 * MyComponent - Brief description
 *
 * @param props - Component props
 * @returns JSX Element
 */
export const MyComponent: React.FC<MyComponentProps> = ({
  title,
  data,
  onAction
}) => {
  // State
  const [isLoading, setIsLoading] = React.useState(false);

  // Effects
  React.useEffect(() => {
    // Side effects
  }, []);

  // Handlers
  const handleAction = () => {
    onAction?.();
  };

  // Render
  return (
    <div className="my-component">
      <h3>{title}</h3>
      {isLoading ? (
        <div>Loading...</div>
      ) : (
        <div>{/* Content */}</div>
      )}
    </div>
  );
};
```

### Component Guidelines

1. **TypeScript**: Always use TypeScript with proper types
2. **Props Interface**: Define props interface in `@dashboard/core`
3. **Error Boundaries**: Wrap error-prone components
4. **Accessibility**: Include ARIA labels and keyboard navigation
5. **Performance**: Use `React.memo` for expensive renders
6. **Testing**: Write tests alongside components

### Component Testing

```typescript
// packages/dashboard-builder/src/components/MyComponent.test.tsx

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MyComponent } from './MyComponent';

describe('MyComponent', () => {
  it('renders with title', () => {
    render(<MyComponent title="Test" data={[]} />);
    expect(screen.getByText('Test')).toBeInTheDocument();
  });

  it('calls onAction when button clicked', async () => {
    const onAction = vi.fn();
    render(<MyComponent title="Test" data={[]} onAction={onAction} />);

    await userEvent.click(screen.getByRole('button'));
    expect(onAction).toHaveBeenCalled();
  });
});
```

---

## Working with State

### Zustand Store Pattern

```typescript
// packages/dashboard-builder/src/stores/myStore.ts

import { create } from 'zustand';
import type { MyState } from '@dashboard/core';

interface MyStoreState extends MyState {
  // State
  items: any[];
  isLoading: boolean;

  // Actions
  fetchItems: () => Promise<void>;
  addItem: (item: any) => void;
  removeItem: (id: string) => void;
  reset: () => void;
}

export const useMyStore = create<MyStoreState>((set, get) => ({
  // Initial state
  items: [],
  isLoading: false,

  // Actions
  fetchItems: async () => {
    set({ isLoading: true });
    try {
      const response = await fetch('/api/items');
      const items = await response.json();
      set({ items, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch items:', error);
      set({ isLoading: false });
    }
  },

  addItem: (item) => {
    set((state) => ({
      items: [...state.items, item],
    }));
  },

  removeItem: (id) => {
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
    }));
  },

  reset: () => {
    set({
      items: [],
      isLoading: false,
    });
  },
}));
```

### Using Store in Components

```typescript
import { useMyStore } from '../stores/myStore';

function MyComponent() {
  const { items, isLoading, fetchItems, addItem } = useMyStore();

  React.useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  return (
    <div>
      {isLoading ? 'Loading...' : items.map(item => ...)}
    </div>
  );
}
```

---

## Adding New Visualizations

### 1. Create Adapter

```typescript
// packages/dashboard-builder/src/adapters/MyChartAdapter.ts

import { ChartAdapter } from './ChartAdapter';
import type { QueryResult, MyChartConfig } from '@dashboard/core';

export class MyChartAdapter extends ChartAdapter<MyChartConfig> {
  readonly type = 'mychart';
  private instance: any = null;

  render(
    data: QueryResult,
    config: MyChartConfig,
    containerRef: React.RefObject<HTMLDivElement>
  ): void {
    if (!containerRef.current) return;

    // Initialize chart library
    this.instance = new ChartLibrary(containerRef.current);

    // Configure and render
    const chartConfig = this.buildConfig(data, config);
    this.instance.render(chartConfig);
  }

  updateData(data: QueryResult): void {
    if (!this.instance) return;
    this.instance.update(this.transformData(data));
  }

  updateConfig(config: MyChartConfig): void {
    if (!this.instance) return;
    this.instance.setConfig(config);
  }

  dispose(): void {
    if (this.instance) {
      this.instance.destroy();
      this.instance = null;
    }
  }

  private buildConfig(data: QueryResult, config: MyChartConfig): any {
    return {
      // Map data and config to chart library format
    };
  }
}
```

### 2. Register Adapter

```typescript
// packages/dashboard-builder/src/adapters/registry.ts

import { MyChartAdapter } from './MyChartAdapter';

export const chartAdapterRegistry = {
  'echarts': EChartsAdapter,
  'mychart': MyChartAdapter,
  // ... other adapters
};
```

### 3. Use in Component

```typescript
import { useVisualization } from '../hooks/useVisualization';

function ChartWidget({ widget }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useVisualization({
    type: 'mychart',
    data: widget.data,
    config: widget.visualization,
    containerRef,
  });

  return <div ref={containerRef} className="chart-container" />;
}
```

---

## Security Guidelines

### 1. Never Trust Client Input

```typescript
// ❌ Bad
app.post('/api/query', (req, res) => {
  const result = await db.query(req.body.query); // SQL injection!
  res.json(result);
});

// ✅ Good
app.post('/api/query', authenticateUser, async (req, res) => {
  const validatedQuery = validateAndSanitizeQuery(req.body.query);
  const secureQuery = injectSecurityFilters(validatedQuery, req.dataContext);
  const result = await db.query(secureQuery);
  res.json(maskSensitiveFields(result, req.dataContext));
});
```

### 2. Implement ABAC Checks

```typescript
// Check permissions before every sensitive operation
const canCreate = await abacService.checkAccess(
  dataContext,
  'dashboard',
  'create'
);

if (!canCreate) {
  return res.status(403).json({ error: 'Forbidden' });
}
```

### 3. Mask Sensitive Data

```typescript
import { maskSensitiveData } from '@dashboard/core';

const maskedData = maskSensitiveData(data, maskedFields);
// { email: 'j***@example.com', ssn: '***-**-****' }
```

### 4. Validate JWT Tokens

```typescript
import { verifyJWT } from '@dashboard/embed-sdk';

try {
  const payload = await verifyJWT(token, secret);
  // Token is valid
} catch (error) {
  // Token is invalid or expired
  return res.status(401).json({ error: 'Unauthorized' });
}
```

---

## Testing

### Running Tests

```bash
# All packages
npm run test

# Specific package
npm run test --workspace=@dashboard/dashboard-builder

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage
```

### Writing Tests

#### Unit Tests
```typescript
import { describe, it, expect, vi } from 'vitest';

describe('MyService', () => {
  it('processes data correctly', () => {
    const service = new MyService();
    const result = service.process(mockData);
    expect(result).toEqual(expectedOutput);
  });
});
```

#### Integration Tests
```typescript
import request from 'supertest';
import { app } from '../app';

describe('POST /api/dashboards', () => {
  it('creates dashboard', async () => {
    const response = await request(app)
      .post('/api/dashboards')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Test Dashboard' })
      .expect(201);

    expect(response.body.dashboard).toHaveProperty('id');
  });
});
```

#### Component Tests
```typescript
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

describe('MyComponent', () => {
  it('handles user interaction', async () => {
    const onAction = vi.fn();
    render(<MyComponent onAction={onAction} />);

    await userEvent.click(screen.getByRole('button'));
    expect(onAction).toHaveBeenCalled();
  });
});
```

---

## Deployment

### Build for Production

```bash
npm run build
```

### Environment Variables

Ensure all required environment variables are set:

```bash
# Required
NODE_ENV=production
JWT_SECRET=<strong-secret>
POSTGRES_HOST=<db-host>
CLICKHOUSE_HOST=<analytics-host>
REDIS_URL=<redis-url>

# Optional
CORS_ORIGIN=https://yourdomain.com
LOG_LEVEL=info
```

### Docker Deployment

```bash
docker compose -f docker-compose.prod.yml up -d
```

---

## Troubleshooting

### Common Issues

#### 1. Cannot connect to PostgreSQL
```bash
# Check if container is running
docker ps | grep postgres

# Check logs
docker logs dashboard-postgres

# Verify connection
docker exec -it dashboard-postgres psql -U admin -d vulnerabilities
```

#### 2. ClickHouse query errors
```bash
# Check ClickHouse logs
docker logs dashboard-clickhouse

# Test connection
curl http://localhost:8123/ping
```

#### 3. Redis connection issues
```bash
# Check Redis
docker exec -it dashboard-redis redis-cli ping

# Should return: PONG
```

#### 4. Frontend build errors
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Clear Nx cache
npx nx reset
```

---

## Best Practices

1. **Always use TypeScript** - Type safety prevents bugs
2. **Write tests first** - TDD ensures better code
3. **Keep components small** - Single responsibility
4. **Use meaningful names** - Self-documenting code
5. **Handle errors gracefully** - Never crash the app
6. **Log important events** - Debugging is easier
7. **Document complex logic** - Help future developers
8. **Review your own code** - Catch issues early
9. **Keep dependencies updated** - Security patches
10. **Follow the style guide** - Consistent codebase

---

## Getting Help

- **Documentation**: Check README.md and API.md
- **Issues**: https://github.com/your-org/dashboard-ui/issues
- **Slack**: #dashboard-dev channel
- **Email**: dev-team@example.com

---

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Write/update tests
5. Ensure all tests pass
6. Submit a pull request

See [CONTRIBUTING.md](CONTRIBUTING.md) for detailed guidelines.
