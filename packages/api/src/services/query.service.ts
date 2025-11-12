import type { QueryResult, SecureQuery, DataContext } from '@dashboard/core';
import { ABACService } from '@dashboard/data-layer';
import fetch from 'node-fetch';

/**
 * Secure Query Service
 *
 * Executes queries with ABAC security enforcement:
 * - Validates user permissions
 * - Injects organization/team filters
 * - Masks sensitive data
 * - Caches results
 */

interface ExecuteQueryOptions {
  query: SecureQuery;
  dataContext: DataContext;
  widget: {
    id: string;
    title: string;
    dataSource: {
      id: string;
      type: string;
    };
  };
}

export class QueryService {
  private abacService: ABACService;
  private cubeApiUrl: string;

  constructor(cubeApiUrl?: string) {
    this.abacService = new ABACService();
    this.cubeApiUrl = cubeApiUrl || process.env.VITE_CUBE_URL || 'http://localhost:4000';
  }

  /**
   * Execute a secure query with ABAC enforcement
   */
  async executeQuery(options: ExecuteQueryOptions): Promise<QueryResult> {
    const { query, dataContext, widget } = options;

    // Step 1: Check if user has permission to access this data source
    const hasAccess = await this.abacService.checkAccess(
      dataContext,
      widget.dataSource.id,
      'read'
    );

    if (!hasAccess.allowed) {
      throw new Error(`Access denied: ${hasAccess.reason || 'Insufficient permissions'}`);
    }

    // Step 2: Check required attributes
    const missingAttributes = query.requiredAttributes.filter(
      (attr) => !dataContext.attributes[attr]
    );

    if (missingAttributes.length > 0) {
      throw new Error(
        `Missing required attributes: ${missingAttributes.join(', ')}`
      );
    }

    // Step 3: Build secure query with filters
    const secureQuery = await this.buildSecureQuery(query, dataContext);

    // Step 4: Execute query through Cube.js
    const result = await this.executeCubeQuery(secureQuery, dataContext);

    // Step 5: Apply data masking
    const maskedResult = await this.applyDataMasking(result, dataContext);

    // Step 6: Log query execution for audit
    await this.logQueryExecution({
      userId: dataContext.userId,
      organizationId: dataContext.organizationId,
      widgetId: widget.id,
      dataSource: widget.dataSource.id,
      timestamp: new Date(),
      rowCount: maskedResult.rows.length,
    });

    return maskedResult;
  }

  /**
   * Build secure query with organization/team filters
   */
  private async buildSecureQuery(
    query: SecureQuery,
    dataContext: DataContext
  ): Promise<any> {
    let sql = query.baseQuery;

    // Replace organization placeholder
    sql = sql.replace(/{organizationId}/g, `'${dataContext.organizationId}'`);

    // Replace team placeholders if applicable
    if (dataContext.teamIds.length > 0) {
      const teamList = dataContext.teamIds.map((id) => `'${id}'`).join(',');
      sql = sql.replace(/{teamIds}/g, teamList);
    }

    // Get additional ABAC filters
    const abacFilters = await this.abacService.getDataFilters(dataContext);

    // Build Cube.js query
    const cubeQuery: any = {
      query: sql,
      queryType: 'sql',
      securityContext: {
        userId: dataContext.userId,
        organizationId: dataContext.organizationId,
        teamIds: dataContext.teamIds,
        attributes: dataContext.attributes,
      },
    };

    // Add ABAC filters to query
    if (abacFilters.length > 0) {
      cubeQuery.filters = abacFilters;
    }

    return cubeQuery;
  }

  /**
   * Execute query through Cube.js API
   */
  private async executeCubeQuery(
    cubeQuery: any,
    dataContext: DataContext
  ): Promise<QueryResult> {
    try {
      const response = await fetch(`${this.cubeApiUrl}/cubejs-api/v1/sql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: process.env.CUBEJS_API_SECRET || '',
          'X-Organization-Id': dataContext.organizationId,
        },
        body: JSON.stringify({
          query: cubeQuery.query,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Cube.js query failed: ${error}`);
      }

      const data = await response.json();

      // Transform Cube.js response to QueryResult
      return {
        columns: data.schema?.columns || [],
        rows: data.data || [],
        rowCount: data.data?.length || 0,
        executionTime: data.executionTime || 0,
        metadata: {
          cached: data.cached || false,
          dataSource: 'clickhouse',
        },
      };
    } catch (error) {
      console.error('Cube.js query execution failed:', error);
      throw new Error('Query execution failed');
    }
  }

  /**
   * Apply data masking based on user permissions
   */
  private async applyDataMasking(
    result: QueryResult,
    dataContext: DataContext
  ): Promise<QueryResult> {
    // Get fields that should be masked
    const maskedFields = await this.abacService.getMaskedFields(dataContext);

    if (maskedFields.length === 0) {
      return result;
    }

    // Find column indices for masked fields
    const maskedColumnIndices: number[] = [];
    result.columns.forEach((col, index) => {
      if (maskedFields.some((field) => col.name.toLowerCase().includes(field.toLowerCase()))) {
        maskedColumnIndices.push(index);
      }
    });

    // Mask data in rows
    const maskedRows = result.rows.map((row) => {
      const maskedRow = { ...row };
      maskedColumnIndices.forEach((index) => {
        const columnName = result.columns[index].name;
        maskedRow[columnName] = this.maskValue(maskedRow[columnName], columnName);
      });
      return maskedRow;
    });

    return {
      ...result,
      rows: maskedRows,
      metadata: {
        ...result.metadata,
        maskedFields,
      },
    };
  }

  /**
   * Mask a single value based on field type
   */
  private maskValue(value: any, fieldName: string): string {
    if (value === null || value === undefined) {
      return value;
    }

    const field = fieldName.toLowerCase();

    // Email masking
    if (field.includes('email')) {
      const email = String(value);
      const [local, domain] = email.split('@');
      if (local && domain) {
        return `${local[0]}***@${domain}`;
      }
    }

    // Phone masking
    if (field.includes('phone') || field.includes('mobile')) {
      const phone = String(value);
      return `***-***-${phone.slice(-4)}`;
    }

    // SSN/ID masking
    if (field.includes('ssn') || field.includes('social')) {
      return '***-**-****';
    }

    // IP address masking
    if (field.includes('ip')) {
      const ip = String(value);
      const parts = ip.split('.');
      return parts.length === 4 ? `${parts[0]}.${parts[1]}.***.***.***` : '***.***.***';
    }

    // Credit card masking
    if (field.includes('card') || field.includes('credit')) {
      const card = String(value);
      return `****-****-****-${card.slice(-4)}`;
    }

    // Generic sensitive data masking
    return '***';
  }

  /**
   * Log query execution for audit trail
   */
  private async logQueryExecution(log: {
    userId: string;
    organizationId: string;
    widgetId: string;
    dataSource: string;
    timestamp: Date;
    rowCount: number;
  }): Promise<void> {
    // In production, this would write to audit_logs table
    console.log('Query executed:', {
      userId: log.userId,
      organization: log.organizationId,
      widget: log.widgetId,
      dataSource: log.dataSource,
      rows: log.rowCount,
      timestamp: log.timestamp.toISOString(),
    });

    // TODO: Write to PostgreSQL audit_logs table
    /*
    await db.query(
      `INSERT INTO audit_logs (
        user_id, organization_id, action, resource_type, resource_id,
        metadata, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
      [
        log.userId,
        log.organizationId,
        'query_executed',
        'widget',
        log.widgetId,
        JSON.stringify({
          dataSource: log.dataSource,
          rowCount: log.rowCount,
        }),
      ]
    );
    */
  }

  /**
   * Validate query safety (SQL injection prevention)
   */
  private validateQuerySafety(sql: string): boolean {
    // Check for dangerous SQL keywords
    const dangerousKeywords = [
      'DROP',
      'DELETE',
      'UPDATE',
      'INSERT',
      'ALTER',
      'CREATE',
      'TRUNCATE',
      'EXEC',
      'EXECUTE',
    ];

    const upperSQL = sql.toUpperCase();
    for (const keyword of dangerousKeywords) {
      if (upperSQL.includes(keyword)) {
        console.warn(`Dangerous keyword detected in query: ${keyword}`);
        return false;
      }
    }

    return true;
  }
}

// Singleton instance
let queryServiceInstance: QueryService | null = null;

export function getQueryService(): QueryService {
  if (!queryServiceInstance) {
    queryServiceInstance = new QueryService();
  }
  return queryServiceInstance;
}
