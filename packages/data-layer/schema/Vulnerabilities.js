// Vulnerabilities Cube Schema

cube(`Vulnerabilities`, {
  sql: `SELECT * FROM vulnerabilities`,

  // Security context ensures organization-level isolation
  dataSource: 'default',

  dimensions: {
    id: {
      sql: `id`,
      type: `string`,
      primaryKey: true,
    },

    organizationId: {
      sql: `organization_id`,
      type: `string`,
    },

    teamId: {
      sql: `team_id`,
      type: `string`,
    },

    severity: {
      sql: `severity`,
      type: `string`,
    },

    status: {
      sql: `status`,
      type: `string`,
    },

    cveId: {
      sql: `cve_id`,
      type: `string`,
    },

    title: {
      sql: `title`,
      type: `string`,
    },

    description: {
      sql: `description`,
      type: `string`,
    },

    affectedAsset: {
      sql: `affected_asset`,
      type: `string`,
    },

    discoveredAt: {
      sql: `discovered_at`,
      type: `time`,
    },

    resolvedAt: {
      sql: `resolved_at`,
      type: `time`,
    },

    createdAt: {
      sql: `created_at`,
      type: `time`,
    },

    updatedAt: {
      sql: `updated_at`,
      type: `time`,
    },
  },

  measures: {
    count: {
      type: `count`,
      drillMembers: [id, cveId, title, severity],
    },

    totalCritical: {
      sql: `id`,
      type: `count`,
      filters: [{ sql: `${CUBE}.severity = 'critical'` }],
    },

    totalHigh: {
      sql: `id`,
      type: `count`,
      filters: [{ sql: `${CUBE}.severity = 'high'` }],
    },

    totalMedium: {
      sql: `id`,
      type: `count`,
      filters: [{ sql: `${CUBE}.severity = 'medium'` }],
    },

    totalLow: {
      sql: `id`,
      type: `count`,
      filters: [{ sql: `${CUBE}.severity = 'low'` }],
    },

    openCount: {
      sql: `id`,
      type: `count`,
      filters: [{ sql: `${CUBE}.status = 'open'` }],
    },

    resolvedCount: {
      sql: `id`,
      type: `count`,
      filters: [{ sql: `${CUBE}.status = 'resolved'` }],
    },

    avgTimeToResolve: {
      sql: `DATEDIFF('hour', ${CUBE}.discovered_at, ${CUBE}.resolved_at)`,
      type: `avg`,
      filters: [{ sql: `${CUBE}.resolved_at IS NOT NULL` }],
    },
  },

  preAggregations: {
    // Daily rollup by severity
    dailyBySeverity: {
      measures: [count],
      dimensions: [severity, status],
      timeDimension: discoveredAt,
      granularity: `day`,
      partitionGranularity: `month`,
      refreshKey: {
        every: `1 hour`,
      },
    },

    // Organization summary (for fast dashboard loading)
    orgSummary: {
      measures: [count, openCount, resolvedCount, totalCritical, totalHigh],
      dimensions: [organizationId],
      refreshKey: {
        every: `5 minutes`,
      },
    },
  },
});
