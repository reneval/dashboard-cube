cube(`security_scores`, {
  sql_table: `analytics.security_scores`,
  
  data_source: `default`,
  
  joins: {
    
  },
  
  dimensions: {
    organization_id: {
      sql: `organization_id`,
      type: `string`
    },
    
    team_id: {
      sql: `team_id`,
      type: `string`
    },
    
    score: {
      sql: `score`,
      type: `string`
    },
    
    category: {
      sql: `category`,
      type: `string`
    },
    
    metadata: {
      sql: `metadata`,
      type: `string`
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
