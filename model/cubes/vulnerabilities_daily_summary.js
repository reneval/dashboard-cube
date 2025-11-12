cube(`vulnerabilities_daily_summary`, {
  sql_table: `analytics.vulnerabilities_daily_summary`,
  
  data_source: `default`,
  
  joins: {
    
  },
  
  dimensions: {
    organization_id: {
      sql: `organization_id`,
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
    
    avg_resolution_hours: {
      sql: `avg_resolution_hours`,
      type: `string`
    },
    
    date: {
      sql: `date`,
      type: `time`
    }
  },
  
  measures: {
    count: {
      sql: `count`,
      type: `sum`
    },
    
    resolved_count: {
      sql: `resolved_count`,
      type: `sum`
    }
  },
  
  pre_aggregations: {
    // Pre-aggregation definitions go here.
    // Learn more in the documentation: https://cube.dev/docs/caching/pre-aggregations/getting-started
  }
});
