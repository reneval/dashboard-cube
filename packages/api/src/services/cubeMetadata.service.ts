/**
 * Cube.js Metadata Service
 *
 * Fetches and caches metadata about available Cube.js cubes,
 * including dimensions, measures, and segments.
 */

import fetch from 'node-fetch';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * Cube metadata from Cube.js
 */
export interface CubeMetadata {
  name: string;
  title: string;
  description?: string;
  measures: MeasureMetadata[];
  dimensions: DimensionMetadata[];
  segments: SegmentMetadata[];
  joins?: JoinMetadata[];
}

/**
 * Measure metadata
 */
export interface MeasureMetadata {
  name: string;
  title: string;
  type: 'number' | 'count' | 'countDistinct' | 'countDistinctApprox' | 'sum' | 'avg' | 'min' | 'max';
  aggType?: string;
  drillMembers?: string[];
  public?: boolean;
}

/**
 * Dimension metadata
 */
export interface DimensionMetadata {
  name: string;
  title: string;
  type: 'time' | 'string' | 'number' | 'boolean' | 'geo';
  public?: boolean;
  primaryKey?: boolean;
}

/**
 * Segment metadata
 */
export interface SegmentMetadata {
  name: string;
  title: string;
  public?: boolean;
}

/**
 * Join metadata
 */
export interface JoinMetadata {
  name: string;
  relationship: 'belongsTo' | 'hasMany' | 'hasOne';
}

/**
 * Full schema metadata
 */
export interface SchemaMetadata {
  cubes: CubeMetadata[];
}

// ============================================================================
// Service Class
// ============================================================================

export class CubeMetadataService {
  private cubeApiUrl: string;
  private apiSecret: string;
  private cache: Map<string, { data: any; timestamp: number }> = new Map();
  private cacheTTL: number = 5 * 60 * 1000; // 5 minutes

  constructor(cubeApiUrl?: string, apiSecret?: string) {
    this.cubeApiUrl = cubeApiUrl || process.env.CUBE_API_URL || 'http://localhost:4000';
    this.apiSecret = apiSecret || process.env.CUBEJS_API_SECRET || '';
  }

  /**
   * Get all available cubes metadata
   */
  async getAllCubes(organizationId?: string): Promise<CubeMetadata[]> {
    const cacheKey = `all-cubes-${organizationId || 'default'}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const response = await fetch(`${this.cubeApiUrl}/cubejs-api/v1/meta`, {
        method: 'GET',
        headers: this.getHeaders(organizationId),
      });

      if (!response.ok) {
        throw new Error(`Cube.js meta API failed: ${response.statusText}`);
      }

      const data = await response.json();
      const cubes = this.parseMetaResponse(data);

      this.setCache(cacheKey, cubes);
      return cubes;
    } catch (error) {
      console.error('Failed to fetch Cube.js metadata:', error);
      throw error;
    }
  }

  /**
   * Get metadata for a specific cube
   */
  async getCubeMetadata(cubeName: string, organizationId?: string): Promise<CubeMetadata | null> {
    const allCubes = await this.getAllCubes(organizationId);
    return allCubes.find(cube => cube.name === cubeName) || null;
  }

  /**
   * Get available dimensions for a cube
   */
  async getCubeDimensions(cubeName: string, organizationId?: string): Promise<DimensionMetadata[]> {
    const cube = await this.getCubeMetadata(cubeName, organizationId);
    return cube?.dimensions || [];
  }

  /**
   * Get available measures for a cube
   */
  async getCubeMeasures(cubeName: string, organizationId?: string): Promise<MeasureMetadata[]> {
    const cube = await this.getCubeMetadata(cubeName, organizationId);
    return cube?.measures || [];
  }

  /**
   * Get available segments for a cube
   */
  async getCubeSegments(cubeName: string, organizationId?: string): Promise<SegmentMetadata[]> {
    const cube = await this.getCubeMetadata(cubeName, organizationId);
    return cube?.segments || [];
  }

  /**
   * Search cubes by name or description
   */
  async searchCubes(query: string, organizationId?: string): Promise<CubeMetadata[]> {
    const allCubes = await this.getAllCubes(organizationId);
    const lowerQuery = query.toLowerCase();

    return allCubes.filter(cube =>
      cube.name.toLowerCase().includes(lowerQuery) ||
      cube.title.toLowerCase().includes(lowerQuery) ||
      (cube.description && cube.description.toLowerCase().includes(lowerQuery))
    );
  }

  /**
   * Get cube suggestions based on widget type
   */
  async getSuggestedCubes(widgetType: string, organizationId?: string): Promise<CubeMetadata[]> {
    const allCubes = await this.getAllCubes(organizationId);

    // Filter cubes based on widget type requirements
    switch (widgetType) {
      case 'chart':
      case 'line':
      case 'bar':
      case 'area':
        // Need cubes with time dimensions for time-series charts
        return allCubes.filter(cube =>
          cube.dimensions.some(dim => dim.type === 'time')
        );

      case 'metric':
      case 'kpi':
        // Need cubes with at least one measure
        return allCubes.filter(cube => cube.measures.length > 0);

      case 'table':
        // Any cube works for tables
        return allCubes;

      case 'pie':
      case 'donut':
        // Need cubes with categorical dimensions and measures
        return allCubes.filter(cube =>
          cube.dimensions.some(dim => dim.type === 'string') &&
          cube.measures.length > 0
        );

      default:
        return allCubes;
    }
  }

  /**
   * Validate if a query is valid against the schema
   */
  async validateQuery(query: {
    dimensions?: string[];
    measures?: string[];
    segments?: string[];
  }, organizationId?: string): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = [];
    const allCubes = await this.getAllCubes(organizationId);

    // Extract cube names from members
    const extractCubeName = (member: string) => member.split('.')[0];

    // Validate dimensions
    if (query.dimensions) {
      for (const dim of query.dimensions) {
        const cubeName = extractCubeName(dim);
        const cube = allCubes.find(c => c.name === cubeName);

        if (!cube) {
          errors.push(`Cube not found: ${cubeName}`);
          continue;
        }

        const dimensionName = dim.split('.')[1];
        const dimension = cube.dimensions.find(d => d.name === `${cubeName}.${dimensionName}`);

        if (!dimension) {
          errors.push(`Dimension not found: ${dim}`);
        }
      }
    }

    // Validate measures
    if (query.measures) {
      for (const measure of query.measures) {
        const cubeName = extractCubeName(measure);
        const cube = allCubes.find(c => c.name === cubeName);

        if (!cube) {
          errors.push(`Cube not found: ${cubeName}`);
          continue;
        }

        const measureName = measure.split('.')[1];
        const measureMeta = cube.measures.find(m => m.name === `${cubeName}.${measureName}`);

        if (!measureMeta) {
          errors.push(`Measure not found: ${measure}`);
        }
      }
    }

    // Validate segments
    if (query.segments) {
      for (const segment of query.segments) {
        const cubeName = extractCubeName(segment);
        const cube = allCubes.find(c => c.name === cubeName);

        if (!cube) {
          errors.push(`Cube not found: ${cubeName}`);
          continue;
        }

        const segmentName = segment.split('.')[1];
        const segmentMeta = cube.segments.find(s => s.name === `${cubeName}.${segmentName}`);

        if (!segmentMeta) {
          errors.push(`Segment not found: ${segment}`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Execute a Cube.js query
   */
  async executeQuery(query: any, organizationId?: string): Promise<any> {
    try {
      console.log('[CubeMetadataService] Executing query:', JSON.stringify(query, null, 2));

      const headers = this.getHeaders(organizationId);

      const response = await fetch(`${this.cubeApiUrl}/cubejs-api/v1/load`, {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[CubeMetadataService] Query error:', errorText);
        throw new Error(`Cube.js query failed: ${response.statusText}`);
      }

      const result = await response.json();
      console.log('[CubeMetadataService] Query result:', JSON.stringify(result, null, 2));

      // Transform Cube.js response to our format
      if (result.data && Array.isArray(result.data)) {
        // Extract column names from the first row
        const firstRow = result.data[0] || {};
        const columns = Object.keys(firstRow).map((key) => ({
          name: key,
          type: typeof firstRow[key] === 'number' ? 'number' :
                typeof firstRow[key] === 'boolean' ? 'boolean' :
                key.includes('date') || key.includes('time') ? 'date' :
                'string',
        }));

        return {
          data: result.data,
          columns,
          rowCount: result.data.length,
          executionTime: result.duration || 0,
          cached: false,
        };
      }

      return result;
    } catch (error) {
      console.error('[CubeMetadataService] executeQuery error:', error);
      throw error;
    }
  }

  /**
   * Clear metadata cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * Get headers for Cube.js API requests
   */
  private getHeaders(organizationId?: string): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.apiSecret) {
      headers['Authorization'] = this.apiSecret;
    }

    if (organizationId) {
      headers['X-Organization-Id'] = organizationId;
    }

    return headers;
  }

  /**
   * Parse Cube.js meta API response
   */
  private parseMetaResponse(data: any): CubeMetadata[] {
    if (!data || !data.cubes) {
      return [];
    }

    return data.cubes.map((cube: any) => ({
      name: cube.name,
      title: cube.title || cube.name,
      description: cube.description,
      measures: (cube.measures || []).map((m: any) => ({
        name: m.name,
        title: m.title || m.shortTitle || m.name,
        type: m.type,
        aggType: m.aggType,
        drillMembers: m.drillMembers,
        public: m.public !== false,
      })),
      dimensions: (cube.dimensions || []).map((d: any) => ({
        name: d.name,
        title: d.title || d.shortTitle || d.name,
        type: d.type,
        public: d.public !== false,
        primaryKey: d.primaryKey || false,
      })),
      segments: (cube.segments || []).map((s: any) => ({
        name: s.name,
        title: s.title || s.shortTitle || s.name,
        public: s.public !== false,
      })),
      joins: cube.joins,
    }));
  }

  /**
   * Get data from cache
   */
  private getFromCache(key: string): any | null {
    const cached = this.cache.get(key);
    if (!cached) return null;

    const now = Date.now();
    if (now - cached.timestamp > this.cacheTTL) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  /**
   * Set data in cache
   */
  private setCache(key: string, data: any): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    });
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const cubeMetadataService = new CubeMetadataService();