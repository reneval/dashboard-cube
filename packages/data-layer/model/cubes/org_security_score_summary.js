cube(`org_security_score_summary`, {
  sql_table: `analytics.org_security_score_summary`,
  
  data_source: `default`,
  
  joins: {
    
  },
  
  dimensions: {
    organization_id: {
      sql: `organization_id`,
      type: `string`
    },
    
    category: {
      sql: `category`,
      type: `string`
    },
    
    avg_score: {
      sql: `avg_score`,
      type: `string`
    },
    
    min_score: {
      sql: `min_score`,
      type: `string`
    },
    
    max_score: {
      sql: `max_score`,
      type: `string`
    },
    
    month: {
      sql: `month`,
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
