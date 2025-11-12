# Core Package

## Overview
Shared TypeScript types, utilities, and constants used across all dashboard packages.

## Purpose
- Centralized type definitions for type safety
- Shared utility functions
- Common constants and enums
- Single source of truth for data models

## Architecture
- **Type**: Pure TypeScript library (no runtime dependencies)
- **Consumers**: All other packages depend on @dashboard/core
- **Pattern**: Module exports via index.ts

## Key Components

### Types (`src/types/`)
- `dashboard.types.ts` - Dashboard, Widget, Layout type definitions
  - `Dashboard` - Complete dashboard configuration
  - `Widget` - Individual widget configuration
  - `WidgetType` - Chart, table, metric, filter types
  - `Layout` - Grid layout positions and dimensions
  - `ShareSettings` - Dashboard sharing configuration
  - `EmbedSettings` - Embed configuration options

- `query.types.ts` - Query and data source types
  - `DataSource` - Database connection configuration
  - `Query` - Query structure and parameters
  - `QueryResult` - Query execution results
  - `Filter` - Filter definitions and operators

- `security.types.ts` - Security and permission types
  - `User` - User profile and attributes
  - `Role` - User role definitions
  - `Permission` - Access control permissions
  - `ABACPolicy` - Attribute-based access control policies
  - `SecurityContext` - Request security context

- `index.ts` - Exports all types from single entry point

### Utils (`src/utils/`)
- `id.utils.ts` - ID generation utilities
  - `generateId()` - Generate unique IDs for entities
  - `validateId()` - Validate ID format

- `validation.utils.ts` - Data validation utilities
  - `validateDashboard()` - Validate dashboard structure
  - `validateWidget()` - Validate widget configuration
  - `validateQuery()` - Validate query structure

### Constants (`src/constants/`)
- `index.ts` - Shared constants and enums
  - `WIDGET_TYPES` - Available widget types
  - `CHART_TYPES` - Chart visualization types
  - `FILTER_OPERATORS` - Query filter operators
  - `DEFAULT_VALUES` - Default configuration values

## Usage Pattern
Import types and utilities in other packages:

```typescript
// In any package
import {
  Dashboard,
  Widget,
  User,
  generateId,
  validateDashboard
} from '@dashboard/core';

const dashboard: Dashboard = {
  id: generateId(),
  name: 'My Dashboard',
  widgets: [],
  // ... other properties
};

if (validateDashboard(dashboard)) {
  // Dashboard is valid
}
```

## Type Safety Benefits
- Consistent types across frontend and backend
- Compile-time error detection
- IDE autocomplete and IntelliSense
- Refactoring safety with type checking
- Self-documenting code

## Development Notes
- No runtime dependencies (pure types and utils)
- Changes here affect all packages - be careful with breaking changes
- Run `npm run build` to compile TypeScript
- Other packages import source `.ts` files directly in development

## Dependencies
None - this is a foundational package with zero dependencies
