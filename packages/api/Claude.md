# API Package

## Overview
Express.js backend server providing REST API endpoints for the dashboard platform.

## Purpose
- User authentication and session management
- Dashboard CRUD operations
- Embed token generation and validation
- Query execution with ABAC security
- PostgreSQL database management

## Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with pg connection pool
- **Authentication**: JWT tokens
- **Security**: ABAC (Attribute-Based Access Control)

## Key Components

### Routes (`src/routes/`)
- `auth.routes.ts` - User login/logout endpoints
- `dashboard.routes.ts` - Dashboard CRUD operations
- `embed.routes.ts` - Embed token generation
- `query.routes.ts` - Secure query execution
- `health.routes.ts` - Health check endpoint

### Services (`src/services/`)
- `db.service.ts` - PostgreSQL connection management
- `auth.service.ts` - JWT token generation/validation
- `embed.service.ts` - Embed token management

### Models (`src/models/`)
- `schema.sql` - PostgreSQL database schema
- `schema-fixed.sql` - Corrected schema with proper index syntax

### Middleware (`src/middleware/`)
- `auth.middleware.ts` - JWT authentication
- `errorHandler.ts` - Centralized error handling
- `requestLogger.ts` - HTTP request logging

## Environment Variables
Required in `.env` file at monorepo root:
```
API_PORT=3000
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=vulnerabilities
POSTGRES_USER=twg_admin
POSTGRES_PASSWORD=secret
JWT_SECRET=your-secret-key
CORS_ORIGIN=http://localhost:5173,http://localhost:5175
```

## Database Setup
1. Ensure PostgreSQL is running
2. Run schema: `psql -h localhost -U twg_admin -d vulnerabilities -f src/models/schema-fixed.sql`
3. Organizations table must exist before other tables

## Running
```bash
npm run dev  # Start with tsx watch
```

## API Endpoints
- `GET /health` - Health check
- `POST /api/auth/login` - User authentication
- `POST /api/embed/token` - Generate embed token
- `GET /api/dashboards` - List dashboards
- `GET /api/dashboards/:id` - Get dashboard details
- `POST /api/dashboards` - Create dashboard
- `PUT /api/dashboards/:id` - Update dashboard
- `DELETE /api/dashboards/:id` - Delete dashboard

## Dependencies
- express - Web framework
- pg - PostgreSQL client
- jsonwebtoken - JWT authentication
- cors - CORS middleware
- dotenv - Environment variables
- tsx - TypeScript execution
