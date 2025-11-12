cube(`compliance_events`, {
  sql_table: `analytics.compliance_events`,
  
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
    
    framework: {
      sql: `framework`,
      type: `string`
    },
    
    control_id: {
      sql: `control_id`,
      type: `string`
    },
    
    status: {
      sql: `status`,
      type: `string`
    },
    
    evidence: {
      sql: `evidence`,
      type: `string`
    },
    
    created_at: {
      sql: `created_at`,
      type: `time`
    },
    
    timestamp: {
      sql: `timestamp`,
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
