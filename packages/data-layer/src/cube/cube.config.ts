import type { CubejsConfig } from '@cubejs-backend/server-core';

// Use relative path from working directory
const modelPath = 'model';

const config: CubejsConfig = {
  dbType: 'clickhouse',

  // Point to the model directory
  schemaPath: modelPath,

  // Remove repositoryFactory to use default file loading
  // repositoryFactory: ({ securityContext }) => new FileRepository(modelPath),

  driverFactory: () => {
    const config: any = {
      type: 'clickhouse',
      host: process.env.CLICKHOUSE_HOST || 'localhost',
      port: parseInt(process.env.CLICKHOUSE_PORT || '8123'),
      database: process.env.CLICKHOUSE_DB || 'analytics',
      username: process.env.CLICKHOUSE_USER || 'default',
    };

    // Only add password if it's explicitly set and not empty
    const password = process.env.CLICKHOUSE_PASSWORD;
    if (password && password !== '') {
      config.password = password;
    }

    return config;
  },

  // Multi-tenant isolation by organization
  // Temporarily disabled for testing
  // contextToAppId: ({ securityContext }) => {
  //   // In development mode, provide a default organization ID
  //   if (!securityContext?.organizationId) {
  //     if (process.env.NODE_ENV !== 'production') {
  //       return 'org_1';
  //     }
  //     throw new Error('Organization ID is required');
  //   }
  //   return `org_${securityContext.organizationId}`;
  // },

  // Organization-specific pre-aggregations schema
  preAggregationsSchema: ({ securityContext }) => {
    // In development mode or when no organization ID, use default schema
    if (!securityContext?.organizationId) {
      return 'pre_aggregations_default';
    }
    return `pre_aggregations_${securityContext.organizationId}`;
  },

  // Inject security filters into all queries
  // TODO: Re-enable when cubes have proper organization/team dimensions
  // queryRewrite: (query, { securityContext }) => {
  //   // In development mode, use default context if not provided
  //   if (!securityContext) {
  //     if (process.env.NODE_ENV !== 'production') {
  //       securityContext = {
  //         userId: 'dev-user',
  //         organizationId: 'org-1',
  //         teamIds: [],
  //         attributes: {},
  //         dataScopes: [],
  //       };
  //     } else {
  //       throw new Error('Security context is required');
  //     }
  //   }

  //   const { organizationId, teamIds = [] } = securityContext;

  //   // Inject organization filter - needs fully qualified cube member names
  //   query.filters = query.filters || [];
  //   // Example: query.filters.push({
  //   //   member: 'Vulnerabilities.organizationId',
  //   //   operator: 'equals',
  //   //   values: [organizationId],
  //   // });

  //   return query;
  // },

  // JWT-based authentication
  checkAuth: async (req, authorization) => {
    // In development mode, allow access without authentication
    if (process.env.NODE_ENV !== 'production') {
      // Return a default security context for development
      return {
        userId: 'dev-user',
        organizationId: 'org-1',
        teamIds: [],
        attributes: {},
        dataScopes: [],
      };
    }

    if (!authorization) {
      throw new Error('Authorization header is required');
    }

    try {
      // The actual JWT verification will be done by the API layer
      // This is just a placeholder check
      const payload = JSON.parse(Buffer.from(authorization.split('.')[1], 'base64').toString());

      if (!payload.organizationId || !payload.userId) {
        throw new Error('Invalid token payload');
      }

      return {
        userId: payload.userId,
        organizationId: payload.organizationId,
        teamIds: payload.teamIds || [],
        attributes: payload.attributes || {},
        dataScopes: payload.dataScopes || [],
      };
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  },

  // External database driver for pre-aggregations
  externalDriverFactory: () => {
    const config: any = {
      type: 'clickhouse',
      host: process.env.CLICKHOUSE_HOST || 'localhost',
      port: parseInt(process.env.CLICKHOUSE_PORT || '8123'),
      database: process.env.CLICKHOUSE_DB || 'analytics',
      username: process.env.CLICKHOUSE_USER || 'default',
    };

    // Only add password if it's explicitly set and not empty
    const password = process.env.CLICKHOUSE_PASSWORD;
    if (password && password !== '') {
      config.password = password;
    }

    return config;
  },

  // API configuration
  apiSecret: process.env.CUBEJS_API_SECRET || 'dev_secret',

  // Telemetry
  telemetry: false,

  // Schema refresh configuration
  scheduledRefreshTimer: 60, // seconds

  // Query timeout
  orchestratorOptions: {
    queryCacheOptions: {
      refreshKeyRenewalThreshold: 30,
      backgroundRenew: true,
      queueOptions: {
        concurrency: 3,
      },
    },
  },
};

export default config;
