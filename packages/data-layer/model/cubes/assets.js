cube(`assets`, {
  sql_table: `analytics.assets`,
  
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
    
    name: {
      sql: `name`,
      type: `string`
    },
    
    type: {
      sql: `type`,
      type: `string`
    },
    
    ip_address: {
      sql: `ip_address`,
      type: `string`
    },
    
    hostname: {
      sql: `hostname`,
      type: `string`
    },
    
    operating_system: {
      sql: `operating_system`,
      type: `string`
    },
    
    environment: {
      sql: `environment`,
      type: `string`
    },
    
    criticality: {
      sql: `criticality`,
      type: `string`
    },
    
    tags: {
      sql: `tags`,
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
    
    last_scan_at: {
      sql: `last_scan_at`,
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
