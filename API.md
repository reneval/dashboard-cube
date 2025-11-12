# API Documentation

## Base URL

```
http://localhost:3000/api
```

## Authentication

All API endpoints (except `/health` and `/api/auth/login`) require authentication via JWT token.

Include the token in the Authorization header:

```
Authorization: Bearer <token>
```

---

## Endpoints

### Authentication

#### POST /api/auth/login

Authenticate user and receive JWT token.

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "password123"
}
```

**Response:** `200 OK`
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user-123",
    "email": "admin@example.com",
    "organizationId": "org-456",
    "roles": ["admin", "user"]
  }
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid credentials
- `400 Bad Request`: Missing required fields

---

#### POST /api/auth/logout

Logout user (invalidates token).

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "message": "Logged out successfully"
}
```

---

### Dashboards

#### GET /api/dashboards

List all dashboards for the authenticated user's organization.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)
- `search` (optional): Search query
- `sortBy` (optional): Sort field (name, createdAt, updatedAt)
- `sortOrder` (optional): Sort direction (asc, desc)

**Response:** `200 OK`
```json
{
  "dashboards": [
    {
      "id": "dashboard-123",
      "name": "Security Overview",
      "description": "Overview of security metrics",
      "organizationId": "org-456",
      "createdBy": "user-123",
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-20T14:45:00Z",
      "widgets": [],
      "layout": [],
      "globalFilters": [],
      "shareSettings": {
        "isPublic": false,
        "allowedUsers": [],
        "allowedTeams": []
      },
      "embedSettings": {
        "enabled": false,
        "allowedDomains": []
      },
      "metadata": {}
    }
  ],
  "pagination": {
    "total": 50,
    "page": 1,
    "limit": 20,
    "pages": 3
  }
}
```

---

#### GET /api/dashboards/:id

Get a specific dashboard by ID.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "dashboard": {
    "id": "dashboard-123",
    "name": "Security Overview",
    "description": "Overview of security metrics",
    "organizationId": "org-456",
    "createdBy": "user-123",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-20T14:45:00Z",
    "widgets": [
      {
        "id": "widget-1",
        "type": "chart",
        "title": "Vulnerabilities by Severity",
        "dataSource": {
          "type": "cube",
          "connectionId": "conn-1",
          "query": "SELECT * FROM vulnerabilities"
        },
        "query": {
          "baseQuery": "SELECT severity, COUNT(*) FROM vulnerabilities GROUP BY severity",
          "requiredAttributes": [],
          "organizationField": "organization_id",
          "parameters": []
        },
        "visualization": {
          "type": "echarts",
          "chartType": "pie",
          "options": {},
          "mapping": {
            "name": "severity",
            "value": "count"
          },
          "styling": {
            "colors": ["#ff0000", "#ff9900"],
            "theme": "default"
          }
        },
        "filters": [],
        "interactions": []
      }
    ],
    "layout": [
      { "i": "widget-1", "x": 0, "y": 0, "w": 6, "h": 4 }
    ],
    "globalFilters": [],
    "shareSettings": {
      "isPublic": false,
      "allowedUsers": [],
      "allowedTeams": []
    },
    "embedSettings": {
      "enabled": false,
      "allowedDomains": []
    },
    "metadata": {}
  }
}
```

**Error Responses:**
- `404 Not Found`: Dashboard not found or access denied
- `401 Unauthorized`: Invalid or missing token

---

#### POST /api/dashboards

Create a new dashboard.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "New Dashboard",
  "description": "A new security dashboard",
  "widgets": [],
  "layout": [],
  "globalFilters": [],
  "templateId": "template-1" // optional
}
```

**Response:** `201 Created`
```json
{
  "dashboard": {
    "id": "dashboard-456",
    "name": "New Dashboard",
    "description": "A new security dashboard",
    "organizationId": "org-456",
    "createdBy": "user-123",
    "createdAt": "2024-01-25T09:00:00Z",
    "updatedAt": "2024-01-25T09:00:00Z",
    "widgets": [],
    "layout": [],
    "globalFilters": [],
    "shareSettings": {
      "isPublic": false,
      "allowedUsers": [],
      "allowedTeams": []
    },
    "embedSettings": {
      "enabled": false,
      "allowedDomains": []
    },
    "metadata": {}
  }
}
```

**Error Responses:**
- `400 Bad Request`: Invalid request body or missing required fields
- `403 Forbidden`: Insufficient permissions to create dashboard

---

#### PATCH /api/dashboards/:id

Update an existing dashboard.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "Updated Dashboard Name",
  "description": "Updated description",
  "widgets": [...],
  "layout": [...],
  "globalFilters": [...]
}
```

**Response:** `200 OK`
```json
{
  "dashboard": {
    "id": "dashboard-123",
    "name": "Updated Dashboard Name",
    "description": "Updated description",
    "organizationId": "org-456",
    "createdBy": "user-123",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-25T11:00:00Z",
    "widgets": [...],
    "layout": [...],
    "globalFilters": [...],
    "shareSettings": {...},
    "embedSettings": {...},
    "metadata": {}
  }
}
```

**Error Responses:**
- `404 Not Found`: Dashboard not found
- `403 Forbidden`: No permission to update this dashboard
- `400 Bad Request`: Invalid request body

---

#### DELETE /api/dashboards/:id

Delete a dashboard.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `204 No Content`

**Error Responses:**
- `404 Not Found`: Dashboard not found
- `403 Forbidden`: No permission to delete this dashboard

---

#### POST /api/dashboards/:id/clone

Clone an existing dashboard.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "Cloned Dashboard"
}
```

**Response:** `201 Created`
```json
{
  "dashboard": {
    "id": "dashboard-789",
    "name": "Cloned Dashboard",
    "description": "Overview of security metrics",
    "organizationId": "org-456",
    "createdBy": "user-123",
    "createdAt": "2024-01-25T12:00:00Z",
    "updatedAt": "2024-01-25T12:00:00Z",
    "widgets": [...],
    "layout": [...],
    "globalFilters": [...],
    "shareSettings": {...},
    "embedSettings": {...},
    "metadata": {
      "clonedFrom": "dashboard-123"
    }
  }
}
```

---

#### POST /api/dashboards/:id/share

Generate share tokens for a dashboard.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "recipients": ["user-456", "user-789"],
  "permissions": ["view", "export"],
  "expiresIn": "7d" // optional, default 30d
}
```

**Response:** `200 OK`
```json
{
  "shareTokens": [
    {
      "token": "eyJhbGci...",
      "userId": "user-456",
      "permissions": ["view", "export"],
      "expiresAt": "2024-02-01T12:00:00Z"
    },
    {
      "token": "eyJhbGci...",
      "userId": "user-789",
      "permissions": ["view", "export"],
      "expiresAt": "2024-02-01T12:00:00Z"
    }
  ]
}
```

---

### Queries

#### POST /api/query/execute

Execute a secure query.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "query": "SELECT severity, COUNT(*) as count FROM vulnerabilities GROUP BY severity",
  "parameters": {},
  "filters": [
    {
      "field": "status",
      "operator": "equals",
      "value": "open"
    }
  ]
}
```

**Response:** `200 OK`
```json
{
  "data": [
    { "severity": "Critical", "count": 45 },
    { "severity": "High", "count": 120 },
    { "severity": "Medium", "count": 300 },
    { "severity": "Low", "count": 500 }
  ],
  "meta": {
    "queryTime": 234,
    "rowCount": 4,
    "cached": false
  }
}
```

**Error Responses:**
- `400 Bad Request`: Invalid query syntax
- `403 Forbidden`: Query requires unauthorized data access
- `500 Internal Server Error`: Query execution failed

---

#### POST /api/query/validate

Validate a query without executing it.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "query": "SELECT * FROM vulnerabilities WHERE organization_id = ?"
}
```

**Response:** `200 OK`
```json
{
  "valid": true,
  "requiredPermissions": ["read:vulnerabilities"],
  "dataFields": ["id", "severity", "status", "title", "description"]
}
```

**Error Responses:**
- `400 Bad Request`: Invalid query syntax

---

### Embedding

#### POST /api/embed/token

Generate an embed token for a dashboard.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "dashboardId": "dashboard-123",
  "filters": {
    "severity": "Critical"
  },
  "theme": "dark",
  "expiresIn": "1h"
}
```

**Response:** `200 OK`
```json
{
  "token": "eyJhbGci...",
  "embedUrl": "http://localhost:3001/embed?token=eyJhbGci...",
  "expiresAt": "2024-01-25T13:00:00Z"
}
```

---

#### POST /api/embed/verify

Verify an embed token.

**Request Body:**
```json
{
  "token": "eyJhbGci..."
}
```

**Response:** `200 OK`
```json
{
  "valid": true,
  "payload": {
    "dashboardId": "dashboard-123",
    "filters": { "severity": "Critical" },
    "theme": "dark"
  },
  "expiresAt": "2024-01-25T13:00:00Z"
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid or expired token

---

#### POST /api/embed/refresh

Refresh an embed token before it expires.

**Request Body:**
```json
{
  "token": "eyJhbGci..."
}
```

**Response:** `200 OK`
```json
{
  "token": "eyJhbGci...",
  "expiresAt": "2024-01-25T14:00:00Z"
}
```

---

#### POST /api/embed/revoke

Revoke an embed token.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "token": "eyJhbGci..."
}
```

**Response:** `200 OK`
```json
{
  "message": "Token revoked successfully"
}
```

---

### Health Checks

#### GET /health

Check API health status.

**Response:** `200 OK`
```json
{
  "status": "healthy",
  "uptime": 3600.5,
  "environment": "development",
  "timestamp": "2024-01-25T12:00:00Z"
}
```

---

#### GET /health/ready

Check if API is ready to accept requests.

**Response:** `200 OK`
```json
{
  "ready": true,
  "services": {
    "database": "connected",
    "redis": "connected",
    "cube": "connected"
  }
}
```

**Error Responses:**
- `503 Service Unavailable`: One or more services not ready

---

## Error Responses

All error responses follow this format:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {
      "field": "Additional context"
    }
  }
}
```

### Common Error Codes

- `UNAUTHORIZED`: Missing or invalid authentication token
- `FORBIDDEN`: Insufficient permissions
- `NOT_FOUND`: Resource not found
- `VALIDATION_ERROR`: Request validation failed
- `INTERNAL_ERROR`: Server error
- `RATE_LIMIT_EXCEEDED`: Too many requests

---

## Rate Limiting

API requests are rate-limited per user:

- **Authenticated requests**: 1000 requests per hour
- **Unauthenticated requests**: 100 requests per hour

Rate limit headers:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 950
X-RateLimit-Reset: 1706184000
```

When rate limit is exceeded, API returns `429 Too Many Requests`.

---

## Pagination

List endpoints support pagination:

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (max: 100, default: 20)

**Response includes pagination metadata:**
```json
{
  "data": [...],
  "pagination": {
    "total": 500,
    "page": 1,
    "limit": 20,
    "pages": 25
  }
}
```

---

## Filtering and Sorting

List endpoints support filtering and sorting:

**Query Parameters:**
- `search`: Full-text search
- `sortBy`: Field to sort by
- `sortOrder`: `asc` or `desc`
- Custom filters: `field[operator]=value`

**Examples:**
```
GET /api/dashboards?search=security
GET /api/dashboards?sortBy=createdAt&sortOrder=desc
GET /api/dashboards?createdBy=user-123
```

---

## Webhooks

Configure webhooks to receive notifications for events:

**Supported Events:**
- `dashboard.created`
- `dashboard.updated`
- `dashboard.deleted`
- `dashboard.shared`
- `widget.error`

**Webhook Payload:**
```json
{
  "event": "dashboard.created",
  "timestamp": "2024-01-25T12:00:00Z",
  "data": {
    "dashboard": {...}
  }
}
```

---

## SDKs

### JavaScript/TypeScript

```bash
npm install @dashboard/sdk
```

```typescript
import { DashboardClient } from '@dashboard/sdk';

const client = new DashboardClient({
  apiUrl: 'http://localhost:3000/api',
  authToken: 'your-jwt-token',
});

// List dashboards
const dashboards = await client.dashboards.list();

// Get dashboard
const dashboard = await client.dashboards.get('dashboard-123');

// Create dashboard
const newDashboard = await client.dashboards.create({
  name: 'My Dashboard',
  widgets: [],
  layout: [],
});

// Update dashboard
await client.dashboards.update('dashboard-123', {
  name: 'Updated Name',
});

// Delete dashboard
await client.dashboards.delete('dashboard-123');

// Execute query
const result = await client.queries.execute({
  query: 'SELECT * FROM vulnerabilities',
  filters: [],
});

// Generate embed token
const embedToken = await client.embed.generateToken({
  dashboardId: 'dashboard-123',
  filters: {},
  theme: 'dark',
});
```

---

## Support

For API support:
- Documentation: https://docs.example.com
- Issues: https://github.com/example/dashboard/issues
- Email: support@example.com
