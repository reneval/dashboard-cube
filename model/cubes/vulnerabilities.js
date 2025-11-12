cube(`vulnerabilities`, {
  sql_table: `analytics.vulnerabilities`,
  
  data_source: `default`,
  
  joins: {
    
  },
  
  dimensions: {
    id: {
      sql: `id`,
      type: `string`,
      primary_key: true
    },
    
    organization_id: {
      sql: `organization_id`,
      type: `string`
    },
    
    team_id: {
      sql: `team_id`,
      type: `string`
    },
    
    cve_id: {
      sql: `cve_id`,
      type: `string`
    },
    
    title: {
      sql: `title`,
      type: `string`
    },
    
    description: {
      sql: `description`,
      type: `string`
    },
    
    severity: {
      sql: `severity`,
      type: `string`
    },
    
    status: {
      sql: `status`,
      type: `string`
    },
    
    affected_asset: {
      sql: `affected_asset`,
      type: `string`
    },
    
    affected_version: {
      sql: `affected_version`,
      type: `string`
    },
    
    fixed_version: {
      sql: `fixed_version`,
      type: `string`
    },
    
    cvss_score: {
      sql: `cvss_score`,
      type: `string`
    },
    
    assigned_to: {
      sql: `assigned_to`,
      type: `string`
    },
    
    tags: {
      sql: `tags`,
      type: `string`
    },
    
    metadata: {
      sql: `metadata`,
      type: `string`
    },
    
    created_at: {
      sql: `created_at`,
      type: `time`
    },
    
    updated_at: {
      sql: `updated_at`,
      type: `time`
    },
    
    discovered_at: {
      sql: `discovered_at`,
      type: `time`
    },
    
    resolved_at: {
      sql: `resolved_at`,
      type: `time`
    }
  },
  
  measures: {
    count: {
      type: `count`
    }
  },
  
  pre_aggregations: {
    // Pre-aggregation definitions go here.
    // Learn more in the documentation: https://cube.dev/docs/caching/pre-aggregations/getting-started
  }
});
