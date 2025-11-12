cube(`scan_results`, {
  sql_table: `analytics.scan_results`,
  
  data_source: `default`,
  
  joins: {
    assets: {
      sql: `${CUBE}.asset_id = ${assets}.id`,
      relationship: `many_to_one`
    }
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
    
    asset_id: {
      sql: `asset_id`,
      type: `string`
    },
    
    scan_type: {
      sql: `scan_type`,
      type: `string`
    },
    
    created_at: {
      sql: `created_at`,
      type: `time`
    },
    
    scanned_at: {
      sql: `scanned_at`,
      type: `time`
    }
  },
  
  measures: {
    count: {
      type: `count`
    },
    
    critical_count: {
      sql: `critical_count`,
      type: `sum`
    },
    
    high_count: {
      sql: `high_count`,
      type: `sum`
    },
    
    medium_count: {
      sql: `medium_count`,
      type: `sum`
    },
    
    low_count: {
      sql: `low_count`,
      type: `sum`
    }
  },
  
  pre_aggregations: {
    // Pre-aggregation definitions go here.
    // Learn more in the documentation: https://cube.dev/docs/caching/pre-aggregations/getting-started
  }
});
