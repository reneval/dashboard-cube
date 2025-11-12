import * as jose from 'jose';

/**
 * JWT payload for embed tokens
 */
export interface EmbedTokenPayload {
  dashboardId: string;
  organizationId: string;
  filters?: Record<string, any>;
  theme?: 'light' | 'dark' | 'auto';
  allowedOrigin: string;
  permissions: string[];
  iat: number; // Issued at
  exp: number; // Expiration time
  jti: string;  // JWT ID (unique token identifier)
}

/**
 * Options for generating embed tokens
 */
export interface GenerateTokenOptions {
  dashboardId: string;
  organizationId: string;
  userId: string;
  filters?: Record<string, any>;
  theme?: 'light' | 'dark' | 'auto';
  allowedOrigin: string;
  permissions?: string[];
  expiresIn?: number; // seconds, default 3600 (1 hour)
}

/**
 * JWT Token verification result
 */
export interface VerifyTokenResult {
  valid: boolean;
  payload?: EmbedTokenPayload;
  error?: string;
}

/**
 * JWT Service for embed token management
 * Uses Jose library for secure JWT operations
 */
export class JWTService {
  private secret: Uint8Array;
  private algorithm: string = 'HS256';
  private issuer: string;

  constructor(secretKey: string, issuer: string = 'dashboard-platform') {
    // Convert secret string to Uint8Array for Jose
    this.secret = new TextEncoder().encode(secretKey);
    this.issuer = issuer;
  }

  /**
   * Generate a secure embed token
   */
  async generateEmbedToken(options: GenerateTokenOptions): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    const expiresIn = options.expiresIn || 3600; // Default 1 hour

    const payload: EmbedTokenPayload = {
      dashboardId: options.dashboardId,
      organizationId: options.organizationId,
      filters: options.filters,
      theme: options.theme,
      allowedOrigin: options.allowedOrigin,
      permissions: options.permissions || ['read'],
      iat: now,
      exp: now + expiresIn,
      jti: this.generateJTI(),
    };

    try {
      const jwt = await new jose.SignJWT(payload)
        .setProtectedHeader({ alg: this.algorithm })
        .setIssuedAt(payload.iat)
        .setExpirationTime(payload.exp)
        .setIssuer(this.issuer)
        .setSubject(options.userId)
        .setJti(payload.jti)
        .sign(this.secret);

      return jwt;
    } catch (error) {
      console.error('Failed to generate JWT token:', error);
      throw new Error('Token generation failed');
    }
  }

  /**
   * Verify and decode an embed token
   */
  async verifyEmbedToken(token: string): Promise<VerifyTokenResult> {
    try {
      const { payload } = await jose.jwtVerify(token, this.secret, {
        issuer: this.issuer,
        algorithms: [this.algorithm],
      });

      // Validate required fields
      if (!payload.dashboardId || !payload.organizationId) {
        return {
          valid: false,
          error: 'Invalid token payload: missing required fields',
        };
      }

      return {
        valid: true,
        payload: payload as unknown as EmbedTokenPayload,
      };
    } catch (error) {
      if (error instanceof jose.errors.JWTExpired) {
        return {
          valid: false,
          error: 'Token has expired',
        };
      }

      if (error instanceof jose.errors.JWTInvalid) {
        return {
          valid: false,
          error: 'Invalid token',
        };
      }

      console.error('Token verification failed:', error);
      return {
        valid: false,
        error: 'Token verification failed',
      };
    }
  }

  /**
   * Generate a refresh token for long-lived embeds
   */
  async generateRefreshToken(
    userId: string,
    organizationId: string,
    dashboardId: string
  ): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    const expiresIn = 30 * 24 * 60 * 60; // 30 days

    try {
      const jwt = await new jose.SignJWT({
        type: 'refresh',
        organizationId,
        dashboardId,
      })
        .setProtectedHeader({ alg: this.algorithm })
        .setIssuedAt(now)
        .setExpirationTime(now + expiresIn)
        .setIssuer(this.issuer)
        .setSubject(userId)
        .setJti(this.generateJTI())
        .sign(this.secret);

      return jwt;
    } catch (error) {
      console.error('Failed to generate refresh token:', error);
      throw new Error('Refresh token generation failed');
    }
  }

  /**
   * Verify a refresh token and extract claims
   */
  async verifyRefreshToken(token: string): Promise<{
    valid: boolean;
    userId?: string;
    organizationId?: string;
    dashboardId?: string;
    error?: string;
  }> {
    try {
      const { payload } = await jose.jwtVerify(token, this.secret, {
        issuer: this.issuer,
        algorithms: [this.algorithm],
      });

      if (payload.type !== 'refresh') {
        return {
          valid: false,
          error: 'Not a refresh token',
        };
      }

      return {
        valid: true,
        userId: payload.sub,
        organizationId: payload.organizationId as string,
        dashboardId: payload.dashboardId as string,
      };
    } catch (error) {
      return {
        valid: false,
        error: error instanceof Error ? error.message : 'Verification failed',
      };
    }
  }

  /**
   * Decode token without verification (for debugging)
   */
  decodeToken(token: string): jose.JWTPayload | null {
    try {
      return jose.decodeJwt(token);
    } catch (error) {
      console.error('Failed to decode token:', error);
      return null;
    }
  }

  /**
   * Validate origin against token's allowed origin
   */
  validateOrigin(tokenPayload: EmbedTokenPayload, requestOrigin: string): boolean {
    if (!tokenPayload.allowedOrigin) {
      return false;
    }

    // Exact match
    if (tokenPayload.allowedOrigin === requestOrigin) {
      return true;
    }

    // Wildcard support (e.g., *.example.com)
    if (tokenPayload.allowedOrigin.includes('*')) {
      const pattern = tokenPayload.allowedOrigin
        .replace(/\./g, '\\.')
        .replace(/\*/g, '.*');
      const regex = new RegExp(`^${pattern}$`);
      return regex.test(requestOrigin);
    }

    return false;
  }

  /**
   * Generate unique JWT ID
   */
  private generateJTI(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 15);
    return `${timestamp}-${random}`;
  }

  /**
   * Check if token is about to expire (within threshold)
   */
  isTokenExpiringSoon(payload: EmbedTokenPayload, thresholdSeconds: number = 300): boolean {
    const now = Math.floor(Date.now() / 1000);
    const timeUntilExpiry = payload.exp - now;
    return timeUntilExpiry <= thresholdSeconds && timeUntilExpiry > 0;
  }

  /**
   * Create a new JWT service instance with environment configuration
   */
  static fromEnv(): JWTService {
    const secretKey = process.env.JWT_SECRET_KEY;
    const issuer = process.env.JWT_ISSUER || 'dashboard-platform';

    if (!secretKey) {
      throw new Error('JWT_SECRET_KEY environment variable is required');
    }

    if (secretKey.length < 32) {
      throw new Error('JWT_SECRET_KEY must be at least 32 characters long');
    }

    return new JWTService(secretKey, issuer);
  }
}

/**
 * Token blacklist service (for revoked tokens)
 * In production, this would use Redis or a database
 */
export class TokenBlacklistService {
  private blacklist: Set<string> = new Set();

  /**
   * Add token to blacklist
   */
  async revokeToken(jti: string, expiresAt: number): Promise<void> {
    this.blacklist.add(jti);

    // In production: Store in Redis with TTL = time until expiration
    // await redis.setex(`blacklist:${jti}`, expiresAt - now, '1');
  }

  /**
   * Check if token is blacklisted
   */
  async isTokenRevoked(jti: string): Promise<boolean> {
    return this.blacklist.has(jti);

    // In production:
    // return await redis.exists(`blacklist:${jti}`) === 1;
  }

  /**
   * Clear expired tokens from blacklist
   */
  async cleanExpiredTokens(): Promise<void> {
    // In production, Redis TTL handles this automatically
    // This is only needed for in-memory implementation
    console.log('Cleaning expired tokens...');
  }
}

// Export singleton instances for convenience
let jwtServiceInstance: JWTService | null = null;
let blacklistServiceInstance: TokenBlacklistService | null = null;

export function getJWTService(): JWTService {
  if (!jwtServiceInstance) {
    jwtServiceInstance = JWTService.fromEnv();
  }
  return jwtServiceInstance;
}

export function getTokenBlacklistService(): TokenBlacklistService {
  if (!blacklistServiceInstance) {
    blacklistServiceInstance = new TokenBlacklistService();
  }
  return blacklistServiceInstance;
}
