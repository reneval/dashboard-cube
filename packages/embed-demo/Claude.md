# Embed Demo Package

## Overview
React demo application showcasing dashboard embedding, builder integration, and real-time filtering capabilities.

## Purpose
- Demonstrate embed-sdk usage patterns
- Show dashboard-builder integration
- Live examples of filter controls
- Developer reference implementation
- Interactive documentation

## Architecture
- **Framework**: React 19 with Vite
- **Routing**: React Router DOM
- **State**: React Query for server state + AuthContext
- **Styling**: Inline styles (for simplicity in demo)
- **Port**: 5175 (configured in package.json)

## Key Pages

### Home (`src/pages/Home.tsx`)
- Landing page with demo overview
- Navigation to example pages
- Feature highlights
- Getting started guide

### Login (`src/pages/Login.tsx`)
- Authentication page
- Demo login with mock users
- Sets auth token for API calls
- Redirects to protected routes

### Dashboard Builder (`src/pages/DashboardBuilder.tsx`)
- Full dashboard-builder integration
- Drag-and-drop widget placement
- Widget palette sidebar
- Save/edit functionality
- Demonstrates:
  - `DashboardCanvas` component
  - `WidgetPalette` component
  - `DashboardToolbar` component
  - `useDashboardStore` state management
  - `useDataContextStore` user context

### Basic Embedding (`src/pages/BasicEmbedding.tsx`)
- Simple dashboard embedding example
- Shows minimal SDK usage
- Dashboard selection dropdown
- Iframe embedding with token
- Demonstrates:
  - `DashboardEmbedSDK` initialization
  - `sdk.embed()` method
  - Basic configuration options

### Filter Controls (`src/pages/FilterControls.tsx`)
- Real-time filter updates demo
- Interactive filter UI controls
- No iframe recreation on filter change
- Demonstrates:
  - `embedInstance.updateFilters()` method
  - PostMessage API communication
  - Performance optimization
  - Multi-dimensional filtering (severity, status, date range)

### Embed Viewer (`src/pages/EmbedViewer.tsx`)
- Dashboard viewer for embedded iframes
- Receives and validates embed tokens
- Renders dashboard in isolated context
- This is the page loaded INSIDE the iframe

## Components

### Layout (`src/components/`)
- `DemoContainer.tsx` - Page layout wrapper
  - Consistent page structure
  - Title and description
  - Content sections

- `CodeExample.tsx` - Syntax-highlighted code blocks
  - Shows implementation examples
  - Copy-to-clipboard functionality
  - Language syntax highlighting

- `Navigation.tsx` - Main navigation menu
  - Links to all demo pages
  - Active route highlighting
  - User info display

- `ProtectedRoute.tsx` - Auth guard component
  - Redirects to login if not authenticated
  - Wraps protected pages

## Context

### Auth Context (`src/context/AuthContext.tsx`)
- Global authentication state
- User login/logout
- Auth token management
- User profile data
- Methods:
  - `login(email, password)` - Authenticate user
  - `logout()` - Clear auth state
  - `user` - Current user object
  - `isAuthenticated` - Auth status

## Services

### API Service (`src/services/api.ts`)
- API client with axios
- Dashboard CRUD operations
- Embed token generation
- Query execution
- Methods:
  - `getDashboards()` - List dashboards
  - `getDashboard(id)` - Get single dashboard
  - `createDashboard(data)` - Create new dashboard
  - `updateDashboard(id, data)` - Update dashboard
  - `deleteDashboard(id)` - Delete dashboard
  - `generateEmbedToken(dashboardId, filters)` - Get embed token

## Running
```bash
npm run dev      # Start dev server on port 5175
npm run build    # Production build
npm run preview  # Preview production build
npm run lint     # ESLint check
```

Access at: http://localhost:5175

## Demo Flow

### 1. Login
- User navigates to http://localhost:5175
- Logs in with demo credentials
- Auth token stored in context

### 2. Dashboard Builder
- Navigate to /dashboard-builder
- Create dashboard with drag-and-drop
- Add widgets from palette
- Configure widget settings
- Save dashboard

### 3. Basic Embedding
- Navigate to /basic-embedding
- Select dashboard from dropdown
- Dashboard embeds in iframe
- Shows basic SDK usage

### 4. Filter Controls
- Navigate to /filter-controls
- Select dashboard
- Adjust filter controls (severity, status, date range)
- Dashboard updates in real-time without reload
- Shows advanced SDK features

## Environment Variables
Uses values from monorepo root `.env`:
```
VITE_API_URL=http://localhost:3000
VITE_CUBE_URL=http://localhost:4000
VITE_EMBED_URL=http://localhost:5173/embed
```

## Integration Points

### With API Package
- `/api/auth/login` - User authentication
- `/api/dashboards` - Dashboard CRUD
- `/api/embed/token` - Embed token generation

### With Dashboard Builder Package
- Imports: `DashboardCanvas`, `WidgetPalette`, `DashboardToolbar`
- Stores: `useDashboardStore`, `useDataContextStore`
- Full builder functionality embedded in demo

### With Embed SDK Package
- Imports: `DashboardEmbedSDK`, `EmbedInstance`
- SDK initialization with API token
- Iframe embedding and control

## Dependencies
- `react` - UI library
- `react-dom` - DOM rendering
- `react-router-dom` - Routing
- `@tanstack/react-query` - Server state management
- `axios` - HTTP client
- `@dashboard/core` - Shared types
- `@dashboard/dashboard-builder` - Dashboard components
- `@dashboard/embed-sdk` - Embedding SDK
- `echarts` - Charts (for builder widgets)
- `echarts-for-react` - React chart wrapper
- `date-fns` - Date utilities

## Development Notes
- Demo uses real API calls (not mocked data)
- Requires API server running on port 3000
- Authentication is simplified for demo purposes
- Code examples shown inline with working demos
- Each page demonstrates specific SDK features
- Designed as reference implementation for developers
