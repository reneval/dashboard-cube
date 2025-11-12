/**
 * Cube.js Query Translator Service
 *
 * Translates between simplified query config and Cube.js native format.
 * Supports both query formats for flexibility and power user needs.
 */

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * Simplified query configuration for easy widget setup
 */
export interface SimpleQueryConfig {
  /** The Cube.js cube name (e.g., 'vulnerabilities_daily_summary') */
  cube: string;

  /** Dimensions to include in the query */
  dimensions?: string[];

  /** Measures to aggregate */
  measures?: string[];

  /** Simple filters */
  filters?: SimpleFilter[];

  /** Time dimension configuration */
  timeDimension?: {
    dimension: string;
    granularity?: 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year';
    dateRange?: string | string[];
  };

  /** Limit the number of results */
  limit?: number;

  /** Sort order */
  order?: {
    [key: string]: 'asc' | 'desc';
  };
}

/**
 * Simple filter format
 */
export interface SimpleFilter {
  member: string;
  operator: 'equals' | 'notEquals' | 'contains' | 'notContains' | 'gt' | 'gte' | 'lt' | 'lte' | 'inDateRange' | 'notInDateRange';
  values: string[];
}

/**
 * Cube.js native query format
 * Based on Cube.js REST API specification
 */
export interface CubeJsQuery {
  dimensions?: string[];
  measures?: string[];
  segments?: string[];
  timeDimensions?: TimeDimension[];
  filters?: CubeFilter[];
  limit?: number;
  offset?: number;
  order?: {
    [key: string]: 'asc' | 'desc';
  };
  timezone?: string;
  renewQuery?: boolean;
  ungrouped?: boolean;
}

/**
 * Cube.js time dimension
 */
export interface TimeDimension {
  dimension: string;
  granularity?: 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year';
  dateRange?: string | string[];
}

/**
 * Cube.js filter
 */
export interface CubeFilter {
  member?: string;
  operator: 'equals' | 'notEquals' | 'contains' | 'notContains' | 'startsWith' | 'endsWith' |
            'gt' | 'gte' | 'lt' | 'lte' | 'set' | 'notSet' |
            'inDateRange' | 'notInDateRange' | 'beforeDate' | 'afterDate' |
            'and' | 'or';
  values?: string[];
  and?: CubeFilter[];
  or?: CubeFilter[];
}

/**
 * Query type discriminator
 */
export type QueryType = 'simplified' | 'cubejs';

/**
 * Unified query format that supports both types
 */
export interface UnifiedQuery {
  type: QueryType;
  simplified?: SimpleQueryConfig;
  cubejs?: CubeJsQuery;
}

// ============================================================================
// Translator Service
// ============================================================================

export class CubeQueryTranslator {
  /**
   * Translate a simplified config to Cube.js native format
   */
  static simplifiedToCubeJs(config: SimpleQueryConfig): CubeJsQuery {
    const query: CubeJsQuery = {};

    // Add dimensions
    if (config.dimensions && config.dimensions.length > 0) {
      query.dimensions = config.dimensions.map(dim =>
        this.ensureFullyQualified(dim, config.cube)
      );
    }

    // Add measures
    if (config.measures && config.measures.length > 0) {
      query.measures = config.measures.map(measure =>
        this.ensureFullyQualified(measure, config.cube)
      );
    }

    // Add filters
    if (config.filters && config.filters.length > 0) {
      query.filters = config.filters.map(filter => ({
        member: this.ensureFullyQualified(filter.member, config.cube),
        operator: filter.operator,
        values: filter.values,
      }));
    }

    // Add time dimension
    if (config.timeDimension) {
      query.timeDimensions = [{
        dimension: this.ensureFullyQualified(config.timeDimension.dimension, config.cube),
        granularity: config.timeDimension.granularity,
        dateRange: config.timeDimension.dateRange,
      }];
    }

    // Add limit
    if (config.limit) {
      query.limit = config.limit;
    }

    // Add order
    if (config.order) {
      query.order = Object.entries(config.order).reduce((acc, [key, value]) => {
        acc[this.ensureFullyQualified(key, config.cube)] = value;
        return acc;
      }, {} as { [key: string]: 'asc' | 'desc' });
    }

    return query;
  }

  /**
   * Translate Cube.js query to simplified config (best effort)
   * Note: Not all Cube.js features can be represented in simplified format
   */
  static cubeJsToSimplified(query: CubeJsQuery): SimpleQueryConfig {
    // Extract cube name from the first dimension or measure
    const firstMember = query.dimensions?.[0] || query.measures?.[0];
    if (!firstMember) {
      throw new Error('Cannot convert to simplified format: no dimensions or measures found');
    }

    const cube = this.extractCubeName(firstMember);

    const config: SimpleQueryConfig = {
      cube,
    };

    // Extract dimensions
    if (query.dimensions && query.dimensions.length > 0) {
      config.dimensions = query.dimensions.map(dim =>
        this.extractMemberName(dim)
      );
    }

    // Extract measures
    if (query.measures && query.measures.length > 0) {
      config.measures = query.measures.map(measure =>
        this.extractMemberName(measure)
      );
    }

    // Extract simple filters (skip complex AND/OR filters)
    if (query.filters && query.filters.length > 0) {
      const simpleFilters = query.filters
        .filter(f => f.member && !f.and && !f.or)
        .map(f => ({
          member: this.extractMemberName(f.member!),
          operator: f.operator as SimpleFilter['operator'],
          values: f.values || [],
        }));

      if (simpleFilters.length > 0) {
        config.filters = simpleFilters;
      }
    }

    // Extract time dimension (only first one)
    if (query.timeDimensions && query.timeDimensions.length > 0) {
      const td = query.timeDimensions[0];
      config.timeDimension = {
        dimension: this.extractMemberName(td.dimension),
        granularity: td.granularity as 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year' | undefined,
        dateRange: td.dateRange,
      };
    }

    // Extract limit
    if (query.limit) {
      config.limit = query.limit;
    }

    // Extract order
    if (query.order) {
      config.order = Object.entries(query.order).reduce((acc, [key, value]) => {
        acc[this.extractMemberName(key)] = value;
        return acc;
      }, {} as { [key: string]: 'asc' | 'desc' });
    }

    return config;
  }

  /**
   * Translate unified query format to Cube.js format
   */
  static unifiedToCubeJs(query: UnifiedQuery): CubeJsQuery {
    if (query.type === 'cubejs' && query.cubejs) {
      return query.cubejs;
    }

    if (query.type === 'simplified' && query.simplified) {
      return this.simplifiedToCubeJs(query.simplified);
    }

    throw new Error('Invalid unified query format');
  }

  /**
   * Validate a Cube.js query structure
   */
  static validateCubeJsQuery(query: CubeJsQuery): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Must have at least dimensions or measures
    if ((!query.dimensions || query.dimensions.length === 0) &&
        (!query.measures || query.measures.length === 0)) {
      errors.push('Query must have at least one dimension or measure');
    }

    // Validate dimension format (cube.dimension)
    if (query.dimensions) {
      query.dimensions.forEach(dim => {
        if (!dim.includes('.')) {
          errors.push(`Dimension must be fully qualified: ${dim}`);
        }
      });
    }

    // Validate measure format (cube.measure)
    if (query.measures) {
      query.measures.forEach(measure => {
        if (!measure.includes('.')) {
          errors.push(`Measure must be fully qualified: ${measure}`);
        }
      });
    }

    // Validate filters
    if (query.filters) {
      query.filters.forEach((filter, index) => {
        if (!filter.operator) {
          errors.push(`Filter at index ${index} is missing operator`);
        }
        if (filter.member && !filter.member.includes('.')) {
          errors.push(`Filter member must be fully qualified: ${filter.member}`);
        }
      });
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate a simplified query config
   */
  static validateSimplifiedQuery(config: SimpleQueryConfig): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Must have cube name
    if (!config.cube || config.cube.trim() === '') {
      errors.push('Cube name is required');
    }

    // Must have at least dimensions or measures
    if ((!config.dimensions || config.dimensions.length === 0) &&
        (!config.measures || config.measures.length === 0)) {
      errors.push('Query must have at least one dimension or measure');
    }

    // Validate time dimension
    if (config.timeDimension && !config.timeDimension.dimension) {
      errors.push('Time dimension must have a dimension field');
    }

    // Validate filters
    if (config.filters) {
      config.filters.forEach((filter, index) => {
        if (!filter.member) {
          errors.push(`Filter at index ${index} is missing member`);
        }
        if (!filter.operator) {
          errors.push(`Filter at index ${index} is missing operator`);
        }
        if (!filter.values || filter.values.length === 0) {
          errors.push(`Filter at index ${index} is missing values`);
        }
      });
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Ensure member name is fully qualified (cube.member)
   * If already qualified, return as-is. Otherwise, prepend cube name.
   */
  private static ensureFullyQualified(member: string, cube: string): string {
    if (member.includes('.')) {
      return member;
    }
    return `${cube}.${member}`;
  }

  /**
   * Extract cube name from fully qualified member (cube.member -> cube)
   */
  private static extractCubeName(member: string): string {
    const parts = member.split('.');
    return parts[0];
  }

  /**
   * Extract member name from fully qualified member (cube.member -> member)
   */
  private static extractMemberName(member: string): string {
    const parts = member.split('.');
    return parts.length > 1 ? parts.slice(1).join('.') : parts[0];
  }
}

// ============================================================================
// Convenience Functions
// ============================================================================

/**
 * Quick translation from simplified to Cube.js
 */
export function translateSimplified(config: SimpleQueryConfig): CubeJsQuery {
  return CubeQueryTranslator.simplifiedToCubeJs(config);
}

/**
 * Quick translation from Cube.js to simplified
 */
export function translateCubeJs(query: CubeJsQuery): SimpleQueryConfig {
  return CubeQueryTranslator.cubeJsToSimplified(query);
}

/**
 * Quick validation
 */
export function validateQuery(query: CubeJsQuery | SimpleQueryConfig): { valid: boolean; errors: string[] } {
  if ('cube' in query) {
    return CubeQueryTranslator.validateSimplifiedQuery(query as SimpleQueryConfig);
  }
  return CubeQueryTranslator.validateCubeJsQuery(query as CubeJsQuery);
}
