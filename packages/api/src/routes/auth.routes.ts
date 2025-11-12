import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, BadRequestError } from '../middleware/errorHandler';
import { generateAuthToken, authenticateJWT, type AuthRequest } from '../middleware/auth.middleware';
import { getDBClient } from '../services/db.service';

const router = Router();

/**
 * Login schema
 */
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

/**
 * POST /api/auth/login
 *
 * User login endpoint
 *
 * Request body:
 * - email: string
 * - password: string
 *
 * Response:
 * - token: string (JWT)
 * - user: object
 */
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);

    console.log('Login attempt - NODE_ENV:', process.env.NODE_ENV);
    console.log('Is development?', process.env.NODE_ENV === 'development');

    // TODO: Implement actual authentication against database
    // For now, mock authentication for development
    if (process.env.NODE_ENV === 'development') {
      // Mock user (using real UUIDs from database)
      const mockUser = {
        userId: '01ae3495-e342-46a5-8b6b-c9935775cd1b',
        organizationId: '70b620de-6b3a-46e8-9fa2-dbb63c4f51c6',
        email: body.email,
        roles: ['admin', 'user'],
        name: 'Test User',
      };

      const token = await generateAuthToken(mockUser);

      res.json({
        token,
        user: {
          id: mockUser.userId,
          email: mockUser.email,
          name: mockUser.name,
          organizationId: mockUser.organizationId,
          roles: mockUser.roles,
        },
      });
      return;
    }

    // Production implementation would go here
    throw new BadRequestError('Authentication not configured');
  })
);

/**
 * POST /api/auth/register
 *
 * User registration endpoint (placeholder)
 */
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    // TODO: Implement user registration
    res.status(501).json({
      error: 'Not Implemented',
      message: 'User registration not yet implemented',
    });
  })
);

/**
 * POST /api/auth/logout
 *
 * User logout endpoint (placeholder)
 */
router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    // TODO: Implement token invalidation
    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  })
);

/**
 * GET /api/auth/me
 *
 * Get current authenticated user information
 *
 * Response:
 * - user: object with id, email, name, organizationId, roles
 */
router.get(
  '/me',
  authenticateJWT,
  asyncHandler(async (req: AuthRequest, res) => {
    const db = getDBClient();

    // Fetch full user details from database
    const result = await db.query(
      `SELECT id, email, name, organization_id, roles, created_at, last_login_at
       FROM users WHERE id = $1`,
      [req.user?.userId]
    );

    if (result.rows.length === 0) {
      throw new BadRequestError('User not found');
    }

    const user = result.rows[0];

    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      organizationId: user.organization_id,
      roles: user.roles,
      createdAt: user.created_at,
      lastLoginAt: user.last_login_at,
    });
  })
);

export { router as authRouter };
