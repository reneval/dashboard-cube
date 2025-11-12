/**
 * SQL Data Provider
 *
 * Fetches data using raw SQL queries with ABAC security
 */

import type { DataProvider, DataFetchOptions, ValidationResult } from '../../types/data';
import type { Widget } from '../../types/widgets';
import type { QueryResult, DataContext } from '@dashboard/core';

/**
 * Get API base URL from environment
 */
const getApiBaseUrl = (): string => {
  return import.meta.env?.VITE_API_URL || 'http://localhost:3000';
};

/**
 * SQL Data Provider
 *
 * Features:
 * - Raw SQL query execution
 * - ABAC security enforcement
 * - Filter merging
 * - Parameter substitution
 */
export class SQLProvider implements DataProvider {
  id = 'sql';
  name = 'SQL';
  type = 'sql' as const;

  /**
   * Check if this provider can handle the widget
   * SQL provider is the fallback when no cube is specified
   */
  canHandle(widget: Widget): boolean {
    return !widget.query.cube && Boolean(widget.query.baseQuery);
  }

  /**
   * Fetch data using SQL query
   */
  async fetch(
    widget: Widget,
    context: DataContext,
    options?: DataFetchOptions
  ): Promise<QueryResult> {
    const apiUrl = `${getApiBaseUrl()}/api/query/execute`;

    // Merge widget filters with runtime filters
    const allFilters = [
      ...(widget.filters || []),
      ...(options?.filters || []),
    ];

    // Prepare request body
    const requestBody = {
      query: widget.query,
      dataContext: context,
      filters: allFilters,
      runtimeParameters: options?.runtimeParameters,
      widgetConfig: {
        type: widget.type,
        title: widget.title,
        config: widget.query,
        visualization: widget.visualization,
      },
      options: {
        maxRows: options?.maxRows,
        timeout: options?.timeout,
      },
    };

    try {
      const controller = new AbortController();
      const timeoutId = options?.timeout
        ? setTimeout(() => controller.abort(), options.timeout)
        : null;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${context.userId}`,
        },
        body: JSON.stringify(requestBody),
        signal: options?.signal || controller.signal,
      });

      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`SQL query failed: ${response.statusText} - ${errorText}`);
      }

      const result: QueryResult = await response.json();

      // Add metadata
      result.metadata = {
        ...result.metadata,
        query: widget.query.baseQuery,
        parameters: options?.runtimeParameters,
        timestamp: new Date(),
        source: widget.dataSource.id,
      };

      return result;
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error('Query timeout exceeded');
        }
        throw error;
      }
      throw new Error('Unknown error occurred during SQL query');
    }
  }

  /**
   * Validate SQL query
   */
  async validateQuery(widget: Widget): Promise<ValidationResult> {
    const errors: ValidationResult['errors'] = [];
    const warnings: ValidationResult['warnings'] = [];

    // Check if base query exists
    if (!widget.query.baseQuery || widget.query.baseQuery.trim() === '') {
      errors.push({
        field: 'query.baseQuery',
        message: 'SQL query is required',
        code: 'MISSING_QUERY',
      });
    }

    // Check for required ABAC fields
    if (!widget.query.requiredAttributes || widget.query.requiredAttributes.length === 0) {
      warnings.push({
        field: 'query.requiredAttributes',
        message: 'No ABAC attributes specified - widget may be insecure',
        code: 'NO_ABAC_ATTRIBUTES',
      });
    }

    if (!widget.query.organizationField) {
      warnings.push({
        field: 'query.organizationField',
        message: 'No organization field specified - data may not be properly scoped',
        code: 'NO_ORG_FIELD',
      });
    }

    // Check for parameter placeholders without definitions
    const query = widget.query.baseQuery;
    const placeholderRegex = /\{\{(\w+)\}\}/g;
    const placeholders = new Set<string>();
    let match;

    while ((match = placeholderRegex.exec(query)) !== null) {
      placeholders.add(match[1]);
    }

    const definedParams = new Set(
      (widget.query.parameters || []).map((p) => p.name)
    );

    for (const placeholder of placeholders) {
      if (!definedParams.has(placeholder)) {
        errors.push({
          field: 'query.parameters',
          message: `Placeholder {{${placeholder}}} used but not defined in parameters`,
          code: 'UNDEFINED_PARAMETER',
        });
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * SQL provider doesn't provide schema metadata
   * Schema must be manually configured or inferred from query results
   */
  async getSchema() {
    return null;
  }
}

/**
 * Singleton instance
 */
export const sqlProvider = new SQLProvider();
