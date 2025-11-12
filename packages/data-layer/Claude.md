# Data Layer Package

## Overview
Cube.js server providing analytics query API with ClickHouse backend and Redis caching.

## Purpose
- Cube.js REST API for analytics queries
- ClickHouse database integration
- Redis caching for query performance
- ABAC security enforcement with Casbin
- Semantic data modeling layer

## Architecture
- **Framework**: Cube.js with Node.js
- **Database**: ClickHouse (OLAP analytics database)
- **Cache**: Redis for query result caching
- **Security**: Casbin ABAC policy engine
- **Port**: 4000 (default Cube.js API)

## Key Components

### Cube.js Server (`src/cube/`)
- `server.ts` - Cube.js server initialization and startup
- `server.js` - Compiled JavaScript entry point
- `cube.config.ts` - Cube.js configuration with ClickHouse driver
- `cube.config.js` - Compiled JavaScript configuration

### Security (`src/security/`)
- `abac.service.ts` - Casbin ABAC policy enforcement
  - Policy evaluation for user permissions
  - Attribute-based access control rules
  - Integration with Cube.js security context

### Caching (`src/cache/`)
- `redis.service.ts` - Redis connection and cache management
  - Query result caching
  - Cache invalidation
  - Connection pooling

## Environment Variables
Required in `.env` file at monorepo root:
```
# ClickHouse Configuration
CLICKHOUSE_HOST=localhost
CLICKHOUSE_PORT=8123
CLICKHOUSE_DB=analytics
CLICKHOUSE_USER=default
CLICKHOUSE_PASSWORD=

# Redis Configuration
REDIS_URL=redis://:redis_password@localhost:6379
REDIS_PASSWORD=redis_password

# Cube.js Configuration
CUBEJS_API_SECRET=your-secret-key-change-in-production
CUBEJS_DB_TYPE=clickhouse
CUBEJS_DB_HOST=localhost
CUBEJS_DB_PORT=8123
CUBEJS_DB_NAME=analytics
CUBEJS_DB_USER=default
CUBEJS_DB_PASS=
CUBEJS_DEV_MODE=true
```

## Running
```bash
npm run dev  # Start Cube.js server on port 4000
```

The server will:
1. Connect to ClickHouse database
2. Initialize Redis cache connection
3. Load Cube.js schema definitions
4. Start REST API on port 4000

## Cube.js API Endpoints
Once running on http://localhost:4000:
- `GET /cubejs-api/v1/load` - Execute queries
- `GET /cubejs-api/v1/meta` - Get schema metadata
- `POST /cubejs-api/v1/load` - Execute complex queries
- `GET /cubejs-api/v1/sql` - Get generated SQL

## Data Model
Define Cube.js schemas in `schema/` directory (if exists):
- Dimensions - Attributes to filter and group by
- Measures - Aggregated metrics (COUNT, SUM, AVG, etc.)
- Joins - Relationships between cubes
- Pre-aggregations - Materialized rollup tables

## Security Flow
1. Request includes JWT token with user context
2. Cube.js extracts user attributes (roles, organization, etc.)
3. ABAC service evaluates policies using Casbin
4. Query is modified based on permissions
5. Results are filtered per user's access rights

## Dependencies
- `@cubejs-backend/server` - Cube.js server framework
- `@cubejs-backend/server-core` - Core Cube.js functionality
- `@cubejs-backend/clickhouse-driver` - ClickHouse database driver
- `redis` - Redis client for caching
- `casbin` - ABAC policy engine
- `dotenv` - Environment variable management

## Development Notes
- ClickHouse must be running before starting Cube.js
- Redis must be running for caching to work
- Cube.js automatically reloads schema changes in dev mode
- Use `CUBEJS_DEV_MODE=true` to enable playground UI at http://localhost:4000
