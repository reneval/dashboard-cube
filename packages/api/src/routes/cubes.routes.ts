/**
 * Cube.js Metadata API Routes
 *
 * Provides endpoints to fetch metadata about available Cube.js cubes
 */

import { Router, Request, Response } from 'express';
import { cubeMetadataService } from '../services/cubeMetadata.service';

const router = Router();

/**
 * GET /api/cubes/metadata
 * Get all available cubes metadata
 */
router.get('/metadata', async (req: Request, res: Response) => {
  try {
    // Extract organization ID from auth token/header
    const organizationId = req.headers['x-organization-id'] as string | undefined;

    const cubes = await cubeMetadataService.getAllCubes(organizationId);

    res.json({
      success: true,
      data: cubes,
      count: cubes.length,
    });
  } catch (error) {
    console.error('Failed to fetch cubes metadata:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch cubes metadata',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/cubes/:cubeName
 * Get metadata for a specific cube
 */
router.get('/:cubeName', async (req: Request, res: Response) => {
  try {
    const { cubeName } = req.params;
    const organizationId = req.headers['x-organization-id'] as string | undefined;

    const cube = await cubeMetadataService.getCubeMetadata(cubeName, organizationId);

    if (!cube) {
      return res.status(404).json({
        success: false,
        error: 'Cube not found',
        message: `Cube "${cubeName}" does not exist`,
      });
    }

    res.json({
      success: true,
      data: cube,
    });
  } catch (error) {
    console.error('Failed to fetch cube metadata:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch cube metadata',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/cubes/:cubeName/dimensions
 * Get available dimensions for a cube
 */
router.get('/:cubeName/dimensions', async (req: Request, res: Response) => {
  try {
    const { cubeName } = req.params;
    const organizationId = req.headers['x-organization-id'] as string | undefined;

    const dimensions = await cubeMetadataService.getCubeDimensions(cubeName, organizationId);

    res.json({
      success: true,
      data: dimensions,
      count: dimensions.length,
    });
  } catch (error) {
    console.error('Failed to fetch dimensions:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dimensions',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/cubes/:cubeName/measures
 * Get available measures for a cube
 */
router.get('/:cubeName/measures', async (req: Request, res: Response) => {
  try {
    const { cubeName } = req.params;
    const organizationId = req.headers['x-organization-id'] as string | undefined;

    const measures = await cubeMetadataService.getCubeMeasures(cubeName, organizationId);

    res.json({
      success: true,
      data: measures,
      count: measures.length,
    });
  } catch (error) {
    console.error('Failed to fetch measures:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch measures',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/cubes/:cubeName/segments
 * Get available segments for a cube
 */
router.get('/:cubeName/segments', async (req: Request, res: Response) => {
  try {
    const { cubeName } = req.params;
    const organizationId = req.headers['x-organization-id'] as string | undefined;

    const segments = await cubeMetadataService.getCubeSegments(cubeName, organizationId);

    res.json({
      success: true,
      data: segments,
      count: segments.length,
    });
  } catch (error) {
    console.error('Failed to fetch segments:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch segments',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/cubes/search?q=...
 * Search cubes by name or description
 */
router.get('/search', async (req: Request, res: Response) => {
  try {
    const { q } = req.query;
    const organizationId = req.headers['x-organization-id'] as string | undefined;

    if (!q || typeof q !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Missing search query',
        message: 'Query parameter "q" is required',
      });
    }

    const cubes = await cubeMetadataService.searchCubes(q, organizationId);

    res.json({
      success: true,
      data: cubes,
      count: cubes.length,
      query: q,
    });
  } catch (error) {
    console.error('Failed to search cubes:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search cubes',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/cubes/suggestions/:widgetType
 * Get suggested cubes for a widget type
 */
router.get('/suggestions/:widgetType', async (req: Request, res: Response) => {
  try {
    const { widgetType } = req.params;
    const organizationId = req.headers['x-organization-id'] as string | undefined;

    const cubes = await cubeMetadataService.getSuggestedCubes(widgetType, organizationId);

    res.json({
      success: true,
      data: cubes,
      count: cubes.length,
      widgetType,
    });
  } catch (error) {
    console.error('Failed to get suggestions:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get suggestions',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * POST /api/cubes/validate
 * Validate a query against the schema
 */
router.post('/validate', async (req: Request, res: Response) => {
  try {
    const query = req.body;
    const organizationId = req.headers['x-organization-id'] as string | undefined;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Missing query',
        message: 'Request body must contain a query object',
      });
    }

    const validation = await cubeMetadataService.validateQuery(query, organizationId);

    res.json({
      success: true,
      data: validation,
    });
  } catch (error) {
    console.error('Failed to validate query:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to validate query',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * DELETE /api/cubes/cache
 * Clear the metadata cache
 */
router.delete('/cache', async (req: Request, res: Response) => {
  try {
    cubeMetadataService.clearCache();

    res.json({
      success: true,
      message: 'Cache cleared successfully',
    });
  } catch (error) {
    console.error('Failed to clear cache:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to clear cache',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * POST /api/cubes/query
 * Execute a Cube.js query
 *
 * Request body:
 * {
 *   "query": {
 *     "measures": ["CubeName.measure"],
 *     "dimensions": ["CubeName.dimension"],
 *     "timeDimensions": [{
 *       "dimension": "CubeName.timestamp",
 *       "granularity": "day"
 *     }],
 *     "filters": [],
 *     "order": {},
 *     "limit": 1000
 *   }
 * }
 */
router.post('/query', async (req: Request, res: Response) => {
  try {
    console.log('[Cubes API] Executing Cube.js query:', JSON.stringify(req.body, null, 2));

    const { query } = req.body;
    const organizationId = req.headers['x-organization-id'] as string | undefined;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Missing query',
        message: 'Request body must contain a query object',
      });
    }

    // Execute the Cube.js query
    const result = await cubeMetadataService.executeQuery(query, organizationId);

    console.log('[Cubes API] Query executed successfully, rows:', result.data?.length || 0);

    res.json(result);
  } catch (error) {
    console.error('[Cubes API] Failed to execute query:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to execute query',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;