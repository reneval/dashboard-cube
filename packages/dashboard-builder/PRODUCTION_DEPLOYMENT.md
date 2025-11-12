# Production Deployment Guide

This guide covers everything you need to deploy the dashboard-builder package to production safely and securely.

---

## Table of Contents

- [Pre-Deployment Checklist](#pre-deployment-checklist)
- [Environment Variables](#environment-variables)
- [Authentication Setup](#authentication-setup)
- [Mock Data Safety](#mock-data-safety)
- [Security Considerations](#security-considerations)
- [Performance Optimization](#performance-optimization)
- [Monitoring](#monitoring)
- [Troubleshooting](#troubleshooting)

---

## Pre-Deployment Checklist

Before deploying to production, ensure all items are checked:

### Required ✅

- [ ] **Environment variables configured** (see [Environment Variables](#environment-variables))
- [ ] **Authentication integrated** (see [Authentication Setup](#authentication-setup))
- [ ] **API URL configured** (`VITE_API_URL` set)
- [ ] **Mock data disabled in production** (automatic, but verify)
- [ ] **ABAC security reviewed** (required attributes configured)
- [ ] **Error boundaries in place** (automatic)
- [ ] **Production build tested** (`npm run build`)

### Recommended 🎯

- [ ] **Performance monitoring enabled** (uses `PerformanceMonitor`)
- [ ] **Query cache configured** (TTL, eviction policy)
- [ ] **Analytics/logging integrated** (track errors, usage)
- [ ] **CDN configured** for static assets
- [ ] **SSL/TLS enabled** (HTTPS only)
- [ ] **Content Security Policy** (CSP) configured
- [ ] **Rate limiting** on API endpoints

### Optional 💡

- [ ] **Dashboard export reviewed** (no sensitive data leaks)
- [ ] **Share functionality tested** (permissions enforced)
- [ ] **Widget refresh intervals optimized** (not too aggressive)
- [ ] **Backup/restore strategy** for dashboards

---

## Environment Variables

### Required Variables

Create a `.env.production` file with the following:

```bash
# API Configuration (REQUIRED)
VITE_API_URL=https://api.yourdomain.com

# Optional: Additional Configuration
# VITE_ENABLE_ANALYTICS=true
# VITE_LOG_LEVEL=error
```

### Environment Validation

The dashboard-builder automatically validates environment variables on startup:

```typescript
import { validateEnvironment } from '@dashboard/dashboard-builder';

// Called automatically in App.tsx on mount
validateEnvironment();
```

**Production behavior:**
- ❌ Throws errors for missing required variables
- ❌ App fails to start if validation fails
- ✅ Clear error messages guide you to fix issues

**Development behavior:**
- ⚠️  Logs warnings for missing variables
- ✅ Uses fallback values (e.g., `http://localhost:4000`)
- ✅ App continues to run

### Accessing Environment Config

```typescript
import { getEnvironmentConfig } from '@dashboard/dashboard-builder';

const config = getEnvironmentConfig();
console.log(config.apiUrl);      // https://api.yourdomain.com
console.log(config.isProduction); // true
console.log(config.mode);         // 'production'
```

---

## Authentication Setup

The dashboard-builder **REQUIRES** real authentication in production.

### Default Behavior

**Development:**
```typescript
// Returns demo user automatically
const user = getUserForEnvironment();
// → { id: 'demo-user-001', email: 'demo@example.com', ... }
```

**Production:**
```typescript
// Returns null - you MUST integrate real auth
const user = getUserForEnvironment();
// → null (shows authentication required screen)
```

### Integration Steps

1. **Replace `getUserForEnvironment()` in App.tsx:**

```typescript
// src/App.tsx

// ❌ BEFORE (demo only)
const getUserForEnvironment = (): User | null => {
  if (isDevelopment) {
    return { /* demo user */ };
  }
  return null;
};

// ✅ AFTER (real auth)
const getUserForEnvironment = (): User | null => {
  // Option 1: Use auth hook
  const { user } = useAuth();
  return user;

  // Option 2: Use auth service
  return AuthService.getCurrentUser();

  // Option 3: Use session storage
  return getSessionUser();
};
```

2. **Handle auth states:**

```typescript
function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    async function initAuth() {
      try {
        const user = await fetchCurrentUser();
        setCurrentUser(user);
      } catch (error) {
        console.error('Auth failed:', error);
        setCurrentUser(null);
      } finally {
        setAuthLoading(false);
      }
    }
    initAuth();
  }, []);

  if (authLoading) {
    return <LoadingScreen />;
  }

  if (!currentUser) {
    return <RedirectToLogin />;
  }

  // ... rest of app
}
```

3. **Set user in data context:**

```typescript
const { setUser } = useDataContextStore();

useEffect(() => {
  if (currentUser) {
    setUser(currentUser);
  }
}, [currentUser, setUser]);
```

### User Object Requirements

Your `User` object must match the `@dashboard/core` interface:

```typescript
interface User {
  id: string;
  email: string;
  name: string;
  organizationId: string;
  teamIds: string[];
  roles: string[];
  attributes: Record<string, any>;
  createdAt: Date;
}
```

---

## Mock Data Safety

The dashboard-builder includes safety measures to prevent mock data in production.

### Automatic Safeguards

1. **MockDataGenerator** logs warnings in production:
   ```typescript
   // Automatic warning when used
   MockDataGenerator.generate(widget);
   // [MockDataGenerator] ⚠️  Mock data used in production!
   ```

2. **WidgetPreview** defaults to real data in production:
   ```typescript
   // Development: defaults to 'mock' mode
   // Production: defaults to 'real' mode
   const defaultMode = import.meta.env.MODE === 'production' ? 'real' : 'mock';
   ```

3. **Visual indicators** show when mock data is active:
   - Blue banner in preview: "Preview mode: Showing mock data"
   - Environment badge: 🏭 Production / 🔧 Development

### Where Mock Data Is Used

Mock data is **ONLY** used in:
- ✅ **Widget configuration preview** (WidgetPreview component)
- ✅ **Development testing** (when creating new widgets)
- ✅ **Demo mode** (template browser previews)

Mock data is **NEVER** used in:
- ❌ Production dashboards
- ❌ Real data visualization
- ❌ Analytics or reporting

### Verifying No Mock Data Leaks

Run these checks before deploying:

```bash
# Search for MockDataGenerator usage
grep -r "MockDataGenerator" src/

# Expected locations only:
# - src/components/config/WidgetPreview.tsx (OK - preview only)
# - src/services/MockDataGenerator.ts (OK - service definition)

# If found elsewhere, review for production safety
```

---

## Security Considerations

### ABAC (Attribute-Based Access Control)

All widgets enforce ABAC security automatically:

```typescript
// Widget configuration
{
  query: {
    requiredAttributes: ['viewSecurity', 'viewVulnerabilities'],
    organizationField: 'organization_id',
    teamFields: ['team_id']
  }
}
```

**WidgetEngine automatically:**
1. Checks user has required attributes
2. Filters data by user's organization
3. Filters data by user's teams
4. Shows "Access Denied" if unauthorized

### Content Security Policy (CSP)

Add CSP headers to prevent XSS:

```nginx
# nginx configuration
add_header Content-Security-Policy "
  default-src 'self';
  script-src 'self' 'unsafe-inline' 'unsafe-eval';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: https:;
  font-src 'self' data:;
  connect-src 'self' https://api.yourdomain.com;
" always;
```

### API Security

Ensure your API implements:

1. **Authentication**: JWT tokens, session cookies, etc.
2. **Authorization**: ABAC enforcement at API level
3. **Rate limiting**: Prevent abuse
4. **Input validation**: Sanitize all queries
5. **SQL injection prevention**: Use parameterized queries

---

## Performance Optimization

### Query Cache Configuration

Configure the query cache for optimal performance:

```typescript
import { queryCache } from '@dashboard/dashboard-builder';

// Configure cache settings
queryCache.setMaxSize(500);              // Max 500 cached queries
queryCache.setEvictionPolicy('lru');     // Least Recently Used
queryCache.enablePersistence(false);     // Disable localStorage in prod

// Monitor cache performance
const stats = queryCache.getStats();
console.log(`Hit rate: ${stats.hitRate}`);  // Target: 60-80%
console.log(`Size: ${stats.size} / ${stats.maxSize}`);
```

### Widget Refresh Intervals

Set appropriate refresh intervals:

```typescript
// ✅ GOOD: Reasonable intervals
{
  refreshInterval: 60,   // 60 seconds for dashboards
  refreshInterval: 300,  // 5 minutes for reports
}

// ❌ BAD: Too aggressive
{
  refreshInterval: 5,    // Every 5 seconds - too much load!
}
```

### Bundle Size Optimization

The dashboard-builder is code-split and tree-shakeable:

```typescript
// ✅ GOOD: Import only what you need
import { WidgetEngine, useDashboardStore } from '@dashboard/dashboard-builder';

// ❌ BAD: Don't import everything
import * as DashboardBuilder from '@dashboard/dashboard-builder';
```

---

## Monitoring

### Performance Monitoring

The dashboard-builder includes built-in performance monitoring:

```typescript
import { usePerformanceStats } from '@dashboard/dashboard-builder';

function AdminDashboard() {
  const stats = usePerformanceStats(60000); // Last 60 seconds

  return (
    <div>
      <h3>Performance Metrics</h3>
      <p>Avg Render Time: {stats.avgRenderTime}ms</p>
      <p>P95 Render Time: {stats.p95RenderTime}ms</p>
      <p>Cache Hit Rate: {(stats.cacheHitRate * 100).toFixed(1)}%</p>
      <p>Total Requests: {stats.totalRequests}</p>
    </div>
  );
}
```

### Error Tracking

Integrate with error tracking services:

```typescript
import { ErrorBoundary } from '@dashboard/dashboard-builder';

<ErrorBoundary
  onError={(error, errorInfo) => {
    // Send to error tracking service
    Sentry.captureException(error, { extra: errorInfo });

    // Or your custom error service
    ErrorTracker.log(error, errorInfo);
  }}
>
  <DashboardCanvas />
</ErrorBoundary>
```

### Analytics

Track dashboard usage:

```typescript
import { eventBusManager } from '@dashboard/dashboard-builder';

const bus = eventBusManager.getBus(dashboardId);

bus.subscribe((event) => {
  // Track widget interactions
  analytics.track('Widget Interaction', {
    widgetId: event.sourceWidgetId,
    eventType: event.type,
    dashboardId,
  });
});
```

---

## Troubleshooting

### Environment Validation Fails

**Error:** "VITE_API_URL environment variable is required"

**Solution:**
1. Create `.env.production` file
2. Add `VITE_API_URL=https://your-api.com`
3. Rebuild: `npm run build`

### Authentication Required Screen Shows

**Cause:** `getUserForEnvironment()` returns `null` in production

**Solution:** Integrate real authentication (see [Authentication Setup](#authentication-setup))

### Mock Data Shows in Production

**Cause:** WidgetPreview component still in 'mock' mode

**Solution:** Check environment indicator - should show 🏭 Production
- If showing 🔧 Development, you're not running production build
- Rebuild with: `npm run build`
- Check `import.meta.env.MODE === 'production'`

### Slow Dashboard Performance

**Symptoms:**
- Widgets taking >2s to render
- Cache hit rate <40%
- High API request volume

**Solutions:**
1. **Increase cache TTL:**
   ```typescript
   const result = await queryCache.fetchOrCache(key, fetcher, { ttl: 300000 }); // 5 min
   ```

2. **Optimize widget refresh intervals:**
   ```typescript
   { refreshInterval: 120 } // Increase from 60s to 120s
   ```

3. **Review query complexity:**
   - Reduce data volume
   - Add indexes to database
   - Use materialized views

4. **Enable query result pagination:**
   ```typescript
   {
     query: {
       baseQuery: 'SELECT * FROM data LIMIT 1000'  // Limit results
     }
   }
   ```

### Widgets Show "Access Denied"

**Cause:** User missing required ABAC attributes

**Solution:**
1. Check widget's `requiredAttributes`:
   ```typescript
   widget.query.requiredAttributes // ['viewSecurity']
   ```

2. Verify user has attributes:
   ```typescript
   currentUser.attributes // { viewSecurity: true }
   ```

3. Update user attributes or widget requirements

---

## Support

For additional help:

- **Architecture Guide:** See [ARCHITECTURE.md](./ARCHITECTURE.md)
- **Usage Examples:** See [USAGE_EXAMPLES.md](./USAGE_EXAMPLES.md)
- **Widget Development:** See [ADDING_WIDGETS.md](./ADDING_WIDGETS.md)
- **Issues:** Report at [GitHub Issues](https://github.com/your-org/dashboard-ui/issues)

---

## Production Deployment Checklist

Final checklist before going live:

### Configuration ✅
- [ ] `.env.production` created with `VITE_API_URL`
- [ ] Environment validation passes (`validateEnvironment()`)
- [ ] Production build succeeds (`npm run build`)

### Security ✅
- [ ] Real authentication integrated (no demo user)
- [ ] ABAC requirements reviewed for all widgets
- [ ] CSP headers configured
- [ ] API authentication/authorization working
- [ ] No sensitive data in dashboard exports

### Performance ✅
- [ ] Query cache hit rate >60%
- [ ] Widget refresh intervals optimized
- [ ] Bundle size reviewed (<500KB recommended)
- [ ] Slow queries identified and optimized

### Monitoring ✅
- [ ] Error tracking integrated
- [ ] Performance monitoring enabled
- [ ] Analytics tracking configured
- [ ] Dashboard usage metrics collected

### Testing ✅
- [ ] All widgets render correctly
- [ ] Filters work across widgets
- [ ] Dashboard save/load works
- [ ] Export/share functionality tested
- [ ] Mobile responsiveness verified

**Ready to deploy!** 🚀
