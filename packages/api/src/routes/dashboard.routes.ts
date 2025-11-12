import { Router } from 'express';
import { z } from 'zod';
import { authenticateJWT, type AuthRequest, requireOrganization } from '../middleware/auth.middleware';
import { asyncHandler, NotFoundError, BadRequestError } from '../middleware/errorHandler';
import {
  getDashboardById,
  listDashboards,
  createDashboard,
  updateDashboard,
  deleteDashboard,
} from '../services/dashboard.service';

const router = Router();

// All dashboard routes require authentication
router.use(authenticateJWT);
router.use(requireOrganization);

/**
 * Dashboard creation schema
 */
const createDashboardSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  templateId: z.string().optional(),
  widgets: z.array(z.any()).optional().default([]),
  layout: z.array(z.any()).optional().default([]),
  globalFilters: z.array(z.any()).optional().default([]),
  shareSettings: z
    .object({
      isPublic: z.boolean().optional(),
      sharedWith: z.array(z.string()).optional(),
      allowExport: z.boolean().optional(),
      allowClone: z.boolean().optional(),
    })
    .optional(),
  embedSettings: z
    .object({
      enabled: z.boolean().optional(),
      allowedOrigins: z.array(z.string()).optional(),
      hideControls: z.boolean().optional(),
      autoRefresh: z.boolean().optional(),
    })
    .optional(),
  metadata: z.record(z.any()).optional(),
});

/**
 * GET /api/dashboards
 *
 * List all dashboards for the user's organization
 *
 * Query params:
 * - limit: number (default 50)
 * - offset: number (default 0)
 * - search: string (optional)
 */
router.get(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;
    const search = req.query.search as string;

    const result = await listDashboards(req.user!.organizationId, {
      limit,
      offset,
      search,
    });

    res.json({
      dashboards: result.dashboards,
      total: result.total,
      limit,
      offset,
    });
  })
);

/**
 * GET /api/dashboards/:id
 *
 * Get a specific dashboard by ID
 */
router.get(
  '/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const dashboard = await getDashboardById(req.params.id, req.user!.organizationId);

    if (!dashboard) {
      throw new NotFoundError('Dashboard');
    }

    res.json(dashboard);
  })
);

/**
 * POST /api/dashboards
 *
 * Create a new dashboard
 */
router.post(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const body = createDashboardSchema.parse(req.body);

    const dashboard = await createDashboard({
      name: body.name,
      description: body.description || '',
      organizationId: req.user!.organizationId,
      createdBy: req.user!.userId,
      templateId: body.templateId,
      widgets: body.widgets,
      layout: body.layout,
      globalFilters: body.globalFilters,
      shareSettings: body.shareSettings || {
        isPublic: false,
        sharedWith: [],
        allowExport: false,
        allowClone: false,
      },
      embedSettings: body.embedSettings || {
        enabled: false,
        allowedOrigins: [],
        hideControls: false,
        autoRefresh: false,
      },
      metadata: body.metadata || {},
    });

    res.status(201).json(dashboard);
  })
);

/**
 * PATCH /api/dashboards/:id
 *
 * Update a dashboard
 */
router.patch(
  '/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const updates = req.body;

    const dashboard = await updateDashboard(
      req.params.id,
      req.user!.organizationId,
      updates
    );

    if (!dashboard) {
      throw new NotFoundError('Dashboard');
    }

    res.json(dashboard);
  })
);

/**
 * DELETE /api/dashboards/:id
 *
 * Delete a dashboard
 */
router.delete(
  '/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const deleted = await deleteDashboard(req.params.id, req.user!.organizationId);

    if (!deleted) {
      throw new NotFoundError('Dashboard');
    }

    res.json({
      success: true,
      message: 'Dashboard deleted successfully',
    });
  })
);

/**
 * POST /api/dashboards/:id/clone
 *
 * Clone a dashboard
 */
router.post(
  '/:id/clone',
  asyncHandler(async (req: AuthRequest, res) => {
    const originalDashboard = await getDashboardById(
      req.params.id,
      req.user!.organizationId
    );

    if (!originalDashboard) {
      throw new NotFoundError('Dashboard');
    }

    // Check if cloning is allowed
    if (!originalDashboard.shareSettings?.allowClone) {
      throw new BadRequestError('Cloning is not allowed for this dashboard');
    }

    const clonedDashboard = await createDashboard({
      name: `${originalDashboard.name} (Copy)`,
      description: originalDashboard.description,
      organizationId: req.user!.organizationId,
      createdBy: req.user!.userId,
      templateId: originalDashboard.templateId,
      widgets: originalDashboard.widgets,
      layout: originalDashboard.layout,
      globalFilters: originalDashboard.globalFilters,
      shareSettings: {
        isPublic: false,
        sharedWith: [],
        allowExport: false,
        allowClone: false,
      },
      embedSettings: {
        enabled: false,
        allowedOrigins: [],
        hideControls: false,
        autoRefresh: false,
      },
      metadata: {
        ...originalDashboard.metadata,
        clonedFrom: originalDashboard.id,
      },
    });

    res.status(201).json(clonedDashboard);
  })
);

export { router as dashboardRouter };
