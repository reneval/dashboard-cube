import { useState, useEffect, useCallback } from 'react';
import { useDataContextStore } from '../stores/dataContextStore';

/**
 * Cube metadata types matching the API service
 */
export interface DimensionMetadata {
  name: string;
  title: string;
  type: string;
  description?: string;
  suggestFilterValues?: boolean;
  format?: string;
}

export interface MeasureMetadata {
  name: string;
  title: string;
  type: string;
  aggType?: string;
  description?: string;
  format?: string;
}

export interface SegmentMetadata {
  name: string;
  title: string;
  description?: string;
}

export interface CubeMetadata {
  name: string;
  title: string;
  description?: string;
  measures: MeasureMetadata[];
  dimensions: DimensionMetadata[];
  segments: SegmentMetadata[];
  type?: string;
}

interface UseSchemaMetadataResult {
  cubes: CubeMetadata[];
  loading: boolean;
  error: Error | null;
  getCube: (cubeName: string) => Promise<CubeMetadata | null>;
  getSuggestedCubes: (widgetType: string) => Promise<CubeMetadata[]>;
  refreshCubes: () => Promise<void>;
}

/**
 * Get Cube.js base URL from environment or use default
 */
const getCubeUrl = (): string => {
  return import.meta.env.VITE_CUBE_URL || 'http://localhost:4000';
};

/**
 * Parse Cube.js meta API response into CubeMetadata format
 */
const parseCubeMetaResponse = (data: any): CubeMetadata[] => {
  if (!data || !data.cubes) {
    console.warn('[useSchemaMetadata] No cubes in response:', data);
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
    })),
    dimensions: (cube.dimensions || []).map((d: any) => ({
      name: d.name,
      title: d.title || d.shortTitle || d.name,
      type: d.type,
    })),
    segments: (cube.segments || []).map((s: any) => ({
      name: s.name,
      title: s.title || s.shortTitle || s.name,
    })),
  }));
};

/**
 * Cache for cube metadata to avoid repeated API calls
 */
const cubeCache = new Map<string, CubeMetadata>();
const allCubesCache: { data: CubeMetadata[] | null; timestamp: number } = {
  data: null,
  timestamp: 0,
};
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Hook to fetch and manage cube schema metadata
 *
 * Features:
 * - Fetches all available cubes on mount directly from Cube.js (no proxy)
 * - Provides method to get specific cube details
 * - Supports cube suggestions based on widget type
 * - Caches results to minimize API calls
 * - Handles loading and error states
 *
 * @example
 * const { cubes, loading, getCube } = useSchemaMetadata();
 *
 * // Get specific cube
 * const ordersCube = await getCube('Orders');
 *
 * // Get suggested cubes for a widget type
 * const suggestions = await getSuggestedCubes('chart');
 */
export function useSchemaMetadata(): UseSchemaMetadataResult {
  const [cubes, setCubes] = useState<CubeMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const { dataContext } = useDataContextStore();

  const fetchAllCubes = useCallback(async () => {
    // Check cache first
    const now = Date.now();
    if (allCubesCache.data && (now - allCubesCache.timestamp) < CACHE_TTL) {
      setCubes(allCubesCache.data);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };

      // Add Cube.js API secret for authentication
      const cubeApiSecret = import.meta.env.VITE_CUBE_API_SECRET || 'dev_secret';
      if (cubeApiSecret) {
        headers['Authorization'] = cubeApiSecret;
      }

      // Fetch directly from Cube.js meta API (no proxy)
      console.log('[useSchemaMetadata] Fetching cubes from Cube.js:', `${getCubeUrl()}/cubejs-api/v1/meta`);
      const response = await fetch(`${getCubeUrl()}/cubejs-api/v1/meta`, {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch cubes from Cube.js: ${response.statusText}`);
      }

      const responseData = await response.json();
      console.log('[useSchemaMetadata] Raw Cube.js response:', responseData);

      // Parse Cube.js meta response format
      const cubesData = parseCubeMetaResponse(responseData);
      console.log('[useSchemaMetadata] Parsed cubes:', cubesData.length, 'cubes');

      // Update cache
      allCubesCache.data = cubesData;
      allCubesCache.timestamp = now;

      setCubes(cubesData);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error fetching cubes');
      setError(error);
      console.error('[useSchemaMetadata] Error fetching cubes:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const getCube = useCallback(async (cubeName: string): Promise<CubeMetadata | null> => {
    // Check cache first
    if (cubeCache.has(cubeName)) {
      return cubeCache.get(cubeName)!;
    }

    // Ensure we have all cubes loaded
    if (!allCubesCache.data) {
      await fetchAllCubes();
    }

    // Find cube in cached data
    const cube = allCubesCache.data?.find(c => c.name === cubeName) || null;

    if (cube) {
      cubeCache.set(cubeName, cube);
    }

    return cube;
  }, [fetchAllCubes]);

  const getSuggestedCubes = useCallback(async (widgetType: string): Promise<CubeMetadata[]> => {
    // Ensure we have all cubes loaded
    if (!allCubesCache.data) {
      await fetchAllCubes();
    }

    const allCubes = allCubesCache.data || [];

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
  }, [fetchAllCubes]);

  const refreshCubes = useCallback(async () => {
    // Clear cache and refetch
    allCubesCache.data = null;
    allCubesCache.timestamp = 0;
    cubeCache.clear();
    await fetchAllCubes();
  }, [fetchAllCubes]);

  // Fetch cubes on mount - works with or without dataContext
  // Cube metadata is typically public information used for widget configuration
  useEffect(() => {
    fetchAllCubes();
  }, [fetchAllCubes]);

  return {
    cubes,
    loading,
    error,
    getCube,
    getSuggestedCubes,
    refreshCubes,
  };
}