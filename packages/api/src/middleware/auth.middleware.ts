import type { Request, Response, NextFunction } from 'express';
import * as jose from 'jose';
import { UnauthorizedError } from './errorHandler';

/**
 * Extended Request interface with user context
 */
export interface AuthRequest extends Request {
  user?: {
    userId: string;
    organizationId: string;
    email: string;
    roles: string[];
  };
  token?: string;
}

/**
 * JWT Authentication Middleware
 *
 * Verifies JWT tokens from Authorization header and attaches user info to request
 */
export async function authenticateJWT(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // In development mode, allow mock authentication
    const isDev = process.env.NODE_ENV !== 'production';

    // Extract token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      if (isDev) {
        // Development mode: create mock user with valid UUIDs
        console.log('DEV MODE: No auth token, creating mock user');
        req.user = {
          userId: '01ae3495-e342-46a5-8b6b-c9935775cd1b',
          organizationId: '70b620de-6b3a-46e8-9fa2-dbb63c4f51c6',
          email: 'dev@example.com',
          roles: ['admin'],
        };
        return next();
      }
      throw new UnauthorizedError('No authorization token provided');
    }

    if (!authHeader.startsWith('Bearer ')) {
      if (isDev) {
        console.log('DEV MODE: Invalid auth format, creating mock user');
        req.user = {
          userId: '01ae3495-e342-46a5-8b6b-c9935775cd1b',
          organizationId: '70b620de-6b3a-46e8-9fa2-dbb63c4f51c6',
          email: 'dev@example.com',
          roles: ['admin'],
        };
        return next();
      }
      throw new UnauthorizedError('Invalid authorization format. Use: Bearer <token>');
    }

    const token = authHeader.substring(7);
    req.token = token;

    // Verify token
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    if (!secret) {
      throw new Error('JWT_SECRET not configured');
    }

    const { payload } = await jose.jwtVerify(token, secret, {
      issuer: 'dashboard-platform',
    });

    // Attach user info to request
    req.user = {
      userId: payload.sub || '',
      organizationId: payload.organizationId as string,
      email: payload.email as string,
      roles: (payload.roles as string[]) || [],
    };

    next();
  } catch (error) {
    // Development mode fallback
    const isDev = process.env.NODE_ENV !== 'production';
    if (isDev) {
      console.log('DEV MODE: Auth error, creating mock user -', error instanceof Error ? error.message : 'unknown error');
      req.user = {
        userId: '01ae3495-e342-46a5-8b6b-c9935775cd1b',
        organizationId: '70b620de-6b3a-46e8-9fa2-dbb63c4f51c6',
        email: 'dev@example.com',
        roles: ['admin'],
      };
      return next();
    }

    if (error instanceof jose.errors.JWTExpired) {
      return next(new UnauthorizedError('Token has expired'));
    }

    if (error instanceof jose.errors.JWTInvalid) {
      return next(new UnauthorizedError('Invalid token'));
    }

    if (error instanceof UnauthorizedError) {
      return next(error);
    }

    next(new UnauthorizedError('Authentication failed'));
  }
}

/**
 * Optional JWT Authentication
 *
 * Similar to authenticateJWT but doesn't fail if no token is provided
 */
export async function optionalAuthenticateJWT(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    // No token provided, continue without auth
    return next();
  }

  // If token is provided, verify it
  return authenticateJWT(req, res, next);
}

/**
 * Role-based authorization middleware
 */
export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError('Not authenticated'));
    }

    const hasRole = roles.some((role) => req.user?.roles.includes(role));

    if (!hasRole) {
      return next(
        new UnauthorizedError(`Requires one of the following roles: ${roles.join(', ')}`)
      );
    }

    next();
  };
}

/**
 * Organization-based authorization
 *
 * Ensures user can only access resources from their organization
 */
export function requireOrganization(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user?.organizationId) {
    return next(new UnauthorizedError('Organization context required'));
  }

  // Check if organization ID in request matches user's organization
  const requestOrgId =
    req.params.organizationId || req.query.organizationId || req.body.organizationId;

  if (requestOrgId && requestOrgId !== req.user.organizationId) {
    return next(new UnauthorizedError('Access to this organization is not allowed'));
  }

  next();
}

/**
 * Generate JWT token for user
 */
export async function generateAuthToken(user: {
  userId: string;
  organizationId: string;
  email: string;
  roles: string[];
}): Promise<string> {
  const secret = new TextEncoder().encode(process.env.JWT_SECRET);
  const expiresIn = process.env.JWT_EXPIRES_IN || '24h';

  const token = await new jose.SignJWT({
    organizationId: user.organizationId,
    email: user.email,
    roles: user.roles,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.userId)
    .setIssuer('dashboard-platform')
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secret);

  return token;
}
