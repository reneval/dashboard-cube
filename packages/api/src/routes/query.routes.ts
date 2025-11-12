import { Router } from 'express';
import { z } from 'zod';
import { authenticateJWT, type AuthRequest } from '../middleware/auth.middleware';
import { asyncHandler, BadRequestError } from '../middleware/errorHandler';
import { getQueryService } from '../services/query.service';
import type { DataContext } from '@dashboard/core';

const router = Router();

// All query routes require authentication
router.use(authenticateJWT);

/**
 * Query execution schema
 */
const executeQuerySchema = z.object({
  widget: z.object({
    id: z.string(),
    title: z.string(),
    dataSource: z.object({
      id: z.string(),
      type: z.string(),
    }),
  }),
  query: z.object({
    baseQuery: z.string(),
    requiredAttributes: z.array(z.string()).optional().default([]),
    organizationField: z.string().optional().default('organization_id'),
    teamFields: z.array(z.string()).optional(),
    parameters: z.array(z.any()).optional().default([]),
  }),
  dataContext: z.object({
    userId: z.string(),
    organizationId: z.string(),
    teamIds: z.array(z.string()).optional().default([]),
    attributes: z.record(z.any()).optional().default({}),
    permissions: z.array(z.any()).optional().default([]),
    dataScopes: z.array(z.any()).optional().default([]),
  }),
});

/**
 * POST /api/query/execute
 *
 * Execute a secure query with ABAC enforcement
 *
 * Request body:
 * - widget: { id, title, dataSource }
 * - query: SecureQuery
 * - dataContext: DataContext
 *
 * Response:
 * - QueryResult
 */
router.post(
  '/execute',
  asyncHandler(async (req: AuthRequest, res) => {
    try {
      const body = executeQuerySchema.parse(req.body);

      // In development mode, allow queries without full JWT validation
      const isDev = process.env.NODE_ENV !== 'production';

      if (!isDev && req.user) {
        // Ensure the data context matches the authenticated user
        if (body.dataContext.userId !== req.user.userId) {
          throw new BadRequestError('Data context userId must match authenticated user');
        }

        if (body.dataContext.organizationId !== req.user.organizationId) {
          throw new BadRequestError('Data context organizationId must match authenticated user');
        }
      }

      // Execute query
      const queryService = getQueryService();
      const result = await queryService.executeQuery({
        widget: body.widget,
        query: body.query,
        dataContext: body.dataContext as DataContext,
      });

      res.json(result);
    } catch (error) {
      console.error('Query execution error:', error);

      // Return mock data as fallback in development
      if (process.env.NODE_ENV !== 'production') {
        console.log('Returning mock data due to error');
        res.json({
          data: [
            { label: 'Sample 1', value: 42, date: '2025-01-15' },
            { label: 'Sample 2', value: 67, date: '2025-01-16' },
            { label: 'Sample 3', value: 89, date: '2025-01-17' },
          ],
          columns: [
            { name: 'label', type: 'string' },
            { name: 'value', type: 'number' },
            { name: 'date', type: 'date' },
          ],
          rowCount: 3,
          executionTime: 0,
          metadata: {
            cached: false,
            dataSource: 'mock',
            note: 'Mock data returned due to query error. Check logs for details.',
          },
        });
      } else {
        throw error;
      }
    }
  })
);

/**
 * POST /api/query/validate
 *
 * Validate a query without executing it
 *
 * Request body:
 * - query: string (SQL query)
 *
 * Response:
 * - valid: boolean
 * - errors: string[] (if invalid)
 */
router.post(
  '/validate',
  asyncHandler(async (req: AuthRequest, res) => {
    const { query } = req.body;

    if (!query) {
      throw new BadRequestError('Query is required');
    }

    // TODO: Implement query validation
    // - Check SQL syntax
    // - Validate against allowed tables/columns
    // - Check for dangerous operations

    res.json({
      valid: true,
      errors: [],
    });
  })
);

export { router as queryRouter };
