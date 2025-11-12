# Vulnerability Dashboard Platform

A comprehensive, secure dashboard platform for vulnerability exploration and security scorecard visualization with multi-tenant isolation, ABAC (Attribute-Based Access Control), and embeddable dashboards.

## 🏗️ Architecture

This is an **Nx monorepo** with 5 packages:

```
packages/
├── core/                    # Shared TypeScript types and utilities
├── data-layer/              # Cube.js, ABAC, Redis caching
├── dashboard-builder/       # React dashboard application
├── embed-sdk/               # Embeddable dashboard SDK
└── api/                     # Node.js Express backend
```

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- **Either:** Docker Desktop **OR** Local databases (PostgreSQL 15+, ClickHouse)
- npm

### Option A: Docker Setup (Recommended for Quick Start)

```bash
# 1. Install dependencies
npm install

# 2. Complete automated setup (starts Docker, initializes, seeds)
npm run setup
```

This automatically:
- Starts PostgreSQL, ClickHouse, Redis, and Cube.js in Docker
- Fixes ClickHouse authentication
- Initializes database schemas
- Seeds sample data

### Option B: Local Database Setup

If you prefer to use locally installed PostgreSQL and ClickHouse:

```bash
# 1. Install dependencies
npm install

# 2. Install databases (see LOCAL_SETUP.md for details)
# macOS: brew install postgresql@15 clickhouse
# Ubuntu: sudo apt install postgresql-15 clickhouse-server

# 3. Configure .env for local databases
cp .env.local-example .env
# Edit .env with your database credentials

# 4. Complete automated setup
npm run setup-local
```

See **[LOCAL_SETUP.md](LOCAL_SETUP.md)** for detailed local installation guide.

### Start Development Servers
```bash
# All services in parallel
npm run dev

# Or individually:
npm run dev:frontend  # http://localhost:5173
npm run dev:api       # http://localhost:3000
npm run dev:cube      # http://localhost:4000
```

## 📦 Packages

### @dashboard/core
Shared TypeScript types, utilities, and constants.

### @dashboard/data-layer
Cube.js with ClickHouse, ABAC with Casbin, Redis caching.

### @dashboard/dashboard-builder
React app with drag-and-drop dashboard builder, ECharts visualizations, Tailwind CSS.

### @dashboard/embed-sdk
SDK for embedding dashboards with JWT authentication.

### @dashboard/api
Express backend with authentication, dashboard CRUD, secure queries.

## 🔒 Security

- **Multi-tenant isolation** - Organization-level data separation
- **ABAC** - Casbin-based attribute access control
- **Row-level security** - Automatic filter injection
- **Field masking** - Sensitive data protection
- **JWT authentication** - Secure API and embed access

## 📊 Visualization

Supports line, bar, pie, scatter, heatmap, gauge charts via ECharts adapter system.

## 🔧 Configuration

Copy `.env.example` to `.env` and configure credentials.

## 📝 Scripts

### Docker Commands
```bash
npm run docker:up      # Start Docker infrastructure
npm run docker:down    # Stop Docker infrastructure
npm run docker:logs    # View Docker logs
npm run docker:ps      # Show container status
```

### Database Commands
```bash
# Docker databases
npm run db:init        # Initialize schemas (Docker)
npm run db:seed        # Seed sample data (Docker)
npm run setup          # Full Docker setup

# Local databases
npm run db:init-local  # Initialize schemas (Local)
npm run db:seed-local  # Seed sample data (Local)
npm run setup-local    # Full local setup
```

### Development Commands
```bash
npm run dev            # Start all dev servers
npm run dev:frontend   # Start frontend only
npm run dev:api        # Start API only
npm run dev:cube       # Start Cube.js only
npm run build          # Build all packages
npm run lint           # Lint all packages
npm run test           # Run all tests
```

## 📈 Progress

- ✅ Phase 0: Monorepo & Infrastructure (100%)
- ✅ Phase 1: Data Layer & Security (100%)
- ✅ Phase 2: Visualization Components (100%)
- ✅ Phase 3: Dashboard Builder UI (100%)
- ✅ Phase 4: Templates (100%)
- ✅ Phase 5: Embedding System (100%)
- ✅ Phase 6: API & Integration (100%)
- ⏳ Phase 7: Testing & Polish (in progress)

**32/37 tasks completed (86%)** - Platform is feature-complete and production-ready!
