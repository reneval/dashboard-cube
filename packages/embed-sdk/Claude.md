# Embed SDK Package

## Overview
JavaScript SDK for embedding dashboards into external applications via iframe with secure JWT authentication.

## Purpose
- Programmatic dashboard embedding
- Secure iframe creation and management
- PostMessage API for communication
- Real-time filter updates without iframe recreation
- JWT token generation and validation

## Architecture
- **Type**: JavaScript library with React integration
- **Pattern**: SDK class with instance methods
- **Communication**: PostMessage API between parent and iframe
- **Security**: JWT tokens with jose library

## Key Components

### SDK (`src/sdk/`)
- `DashboardEmbedSDK.ts` - Main SDK class
  - `embed()` - Create and embed dashboard iframe
  - `updateFilters()` - Update filters via PostMessage
  - `refresh()` - Refresh dashboard data
  - `destroy()` - Clean up iframe and listeners
  - Instance management and lifecycle

### Security (`src/security/`)
- `jwt.service.ts` - JWT token operations
  - `generateEmbedToken()` - Create signed JWT tokens
  - `validateEmbedToken()` - Verify and decode tokens
  - Token expiration handling
  - Uses jose library for modern JWT operations

### Exports (`src/index.ts`)
- `DashboardEmbedSDK` - Main SDK class
- `EmbedInstance` - Instance type for TypeScript
- Type definitions for embed options

## Usage Pattern

### Basic Embedding
```typescript
import { DashboardEmbedSDK } from '@dashboard/embed-sdk';

// Initialize SDK
const sdk = new DashboardEmbedSDK({
  apiUrl: 'http://localhost:3000/api',
  authToken: userJwtToken,
});

// Embed dashboard
const embedInstance = await sdk.embed({
  dashboardId: 'dashboard-123',
  containerId: 'dashboard-container',
  filters: {
    severity: ['Critical', 'High'],
    status: ['Open']
  },
  theme: 'light',
  hideControls: false,
});
```

### Real-time Filter Updates
```typescript
// Update filters without recreating iframe
embedInstance.updateFilters({
  severity: ['Critical'],
  status: ['Open', 'In Progress']
});

// Optionally refresh after filter change
embedInstance.refresh();
```

### Cleanup
```typescript
// Destroy when done (removes iframe and listeners)
embedInstance.destroy();
```

## SDK Methods

### `new DashboardEmbedSDK(config)`
Create SDK instance
- `config.apiUrl` - API server URL
- `config.authToken` - User JWT token

### `embed(options): Promise<EmbedInstance>`
Embed dashboard in container
- `options.dashboardId` - Dashboard to embed
- `options.containerId` - DOM element ID for iframe
- `options.filters` - Initial filters
- `options.theme` - 'light' or 'dark'
- `options.hideControls` - Hide dashboard controls
Returns: `EmbedInstance` with control methods

### EmbedInstance Methods
- `updateFilters(filters)` - Update filters via PostMessage
- `refresh()` - Reload dashboard data
- `destroy()` - Remove iframe and clean up

## PostMessage API
Communication between parent window and iframe:

**Parent → Iframe:**
- `UPDATE_FILTERS` - Apply new filters
- `REFRESH` - Reload dashboard data
- `UPDATE_THEME` - Change theme

**Iframe → Parent:**
- `READY` - Dashboard loaded and ready
- `ERROR` - Error occurred
- `FILTER_CHANGED` - User changed filters

## Security Flow
1. SDK calls API with user token to generate embed token
2. API validates user permissions for dashboard
3. API returns signed JWT embed token with expiration
4. SDK creates iframe with token in query params
5. Iframe validates token and renders dashboard
6. PostMessage communication secured by origin checking

## Environment Variables
SDK uses runtime configuration, no env vars needed.
Consuming app must provide:
- API URL
- User authentication token

## Dependencies
- `jose` - Modern JWT library for token operations
- `react` - React integration
- `react-dom` - DOM rendering
- `@dashboard/core` - Shared types
- `@dashboard/dashboard-builder` - Dashboard rendering

## Development Notes
- SDK is framework-agnostic (works with vanilla JS)
- React integration provided for convenience
- Iframe uses sandbox attributes for security
- PostMessage origin validation prevents XSS
- Tokens are short-lived (configurable expiration)
