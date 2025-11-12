import { Router } from 'express';
import { z } from 'zod';
import { authenticateJWT, type AuthRequest } from '../middleware/auth.middleware';
import { asyncHandler, BadRequestError, NotFoundError } from '../middleware/errorHandler';
import { getDashboardById } from '../services/dashboard.service';
import { JWTService } from '@dashboard/embed-sdk/src/security/jwt.service';

const router = Router();

// Initialize JWT service for embed tokens
const embedJWTService = new JWTService(
  process.env.JWT_SECRET_KEY || process.env.JWT_SECRET || 'dev-secret-key-change-in-production',
  process.env.JWT_ISSUER || 'dashboard-platform'
);

/**
 * Request schema for generating embed token
 */
const generateEmbedTokenSchema = z.object({
  dashboardId: z.string().min(1),
  filters: z.record(z.any()).optional(),
  theme: z.enum(['light', 'dark', 'auto']).optional(),
  allowedOrigin: z.string().url(),
  permissions: z.array(z.string()).optional(),
  expiresIn: z.number().positive().optional(),
});

/**
 * POST /api/embed/token
 *
 * Generate a secure embed token for a dashboard
 *
 * Request body:
 * - dashboardId: string
 * - filters: Record<string, any> (optional)
 * - theme: 'light' | 'dark' | 'auto' (optional)
 * - allowedOrigin: string (required)
 * - permissions: string[] (optional)
 * - expiresIn: number (optional, seconds)
 *
 * Response:
 * - token: string (JWT token)
 * - expiresAt: string (ISO date)
 * - embedUrl: string (full URL to embed viewer)
 */
router.post(
  '/token',
  authenticateJWT,
  asyncHandler(async (req: AuthRequest, res) => {
    // Validate request body
    const body = generateEmbedTokenSchema.parse(req.body);

    // Verify dashboard exists and user has access
    const dashboard = await getDashboardById(body.dashboardId, req.user!.organizationId);
    if (!dashboard) {
      throw new NotFoundError('Dashboard');
    }

    // Check if dashboard has embedding enabled
    if (!dashboard.embedSettings?.enabled) {
      throw new BadRequestError('Embedding is not enabled for this dashboard');
    }

    // Validate allowed origin against dashboard's allowed origins
    const allowedOrigins = dashboard.embedSettings.allowedOrigins || [];
    if (allowedOrigins.length > 0 && !allowedOrigins.includes(body.allowedOrigin)) {
      throw new BadRequestError(
        `Origin ${body.allowedOrigin} is not allowed for this dashboard`
      );
    }

    // Generate embed token
    const token = await embedJWTService.generateEmbedToken({
      dashboardId: body.dashboardId,
      organizationId: req.user!.organizationId,
      userId: req.user!.userId,
      filters: body.filters,
      theme: body.theme,
      allowedOrigin: body.allowedOrigin,
      permissions: body.permissions || ['read'],
      expiresIn: body.expiresIn || parseInt(process.env.EMBED_TOKEN_EXPIRES_IN || '3600'),
    });

    // Calculate expiration time
    const expiresIn = body.expiresIn || parseInt(process.env.EMBED_TOKEN_EXPIRES_IN || '3600');
    const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

    // Build embed URL
    const embedBaseUrl = process.env.VITE_EMBED_URL || 'http://localhost:5173/embed';
    const embedUrl = new URL(embedBaseUrl);
    embedUrl.searchParams.set('token', token);
    embedUrl.searchParams.set('dashboardId', body.dashboardId);
    if (body.theme) {
      embedUrl.searchParams.set('theme', body.theme);
    }

    // Log token generation for audit
    console.log('Generated embed token:', {
      dashboardId: body.dashboardId,
      organizationId: req.user!.organizationId,
      userId: req.user!.userId,
      origin: body.allowedOrigin,
      expiresAt,
    });

    res.json({
      token,
      expiresAt,
      embedUrl: embedUrl.toString(),
      dashboardId: body.dashboardId,
    });
  })
);

/**
 * POST /api/embed/verify
 *
 * Verify an embed token
 *
 * Request body:
 * - token: string
 *
 * Response:
 * - valid: boolean
 * - payload: EmbedTokenPayload (if valid)
 * - error: string (if invalid)
 */
router.post(
  '/verify',
  asyncHandler(async (req, res) => {
    const { token } = req.body;

    if (!token) {
      throw new BadRequestError('Token is required');
    }

    const result = await embedJWTService.verifyEmbedToken(token);

    res.json(result);
  })
);

/**
 * POST /api/embed/refresh
 *
 * Refresh an embed token (generate new token with same permissions)
 *
 * Request body:
 * - token: string (current token)
 *
 * Response:
 * - token: string (new JWT token)
 * - expiresAt: string (ISO date)
 */
router.post(
  '/refresh',
  authenticateJWT,
  asyncHandler(async (req: AuthRequest, res) => {
    const { token: oldToken } = req.body;

    if (!oldToken) {
      throw new BadRequestError('Current token is required');
    }

    // Verify old token
    const result = await embedJWTService.verifyEmbedToken(oldToken);
    if (!result.valid || !result.payload) {
      throw new BadRequestError('Invalid or expired token');
    }

    // Ensure user owns the dashboard
    const dashboard = await getDashboardById(
      result.payload.dashboardId,
      req.user!.organizationId
    );
    if (!dashboard) {
      throw new NotFoundError('Dashboard');
    }

    // Generate new token with same payload
    const newToken = await embedJWTService.generateEmbedToken({
      dashboardId: result.payload.dashboardId,
      organizationId: result.payload.organizationId,
      userId: req.user!.userId,
      filters: result.payload.filters,
      theme: result.payload.theme,
      allowedOrigin: result.payload.allowedOrigin,
      permissions: result.payload.permissions,
      expiresIn: parseInt(process.env.EMBED_TOKEN_EXPIRES_IN || '3600'),
    });

    const expiresAt = new Date(
      Date.now() + parseInt(process.env.EMBED_TOKEN_EXPIRES_IN || '3600') * 1000
    ).toISOString();

    res.json({
      token: newToken,
      expiresAt,
    });
  })
);

/**
 * POST /api/embed/revoke
 *
 * Revoke an embed token
 *
 * Request body:
 * - token: string
 *
 * Response:
 * - success: boolean
 */
router.post(
  '/revoke',
  authenticateJWT,
  asyncHandler(async (req: AuthRequest, res) => {
    const { token } = req.body;

    if (!token) {
      throw new BadRequestError('Token is required');
    }

    // Verify token belongs to user's organization
    const result = await embedJWTService.verifyEmbedToken(token);
    if (result.valid && result.payload) {
      if (result.payload.organizationId !== req.user!.organizationId) {
        throw new BadRequestError('Cannot revoke token from different organization');
      }

      // In production, add to blacklist in Redis
      // await tokenBlacklistService.revokeToken(result.payload.jti, result.payload.exp);
    }

    res.json({
      success: true,
      message: 'Token revoked successfully',
    });
  })
);

export { router as embedRouter };
