import { Router } from 'express';

const router = Router();

/**
 * GET /health
 *
 * Health check endpoint
 */
router.get('/', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
  });
});

/**
 * GET /health/ready
 *
 * Readiness check (checks dependencies)
 */
router.get('/ready', async (req, res) => {
  // In production, check database, Redis, etc.
  const checks = {
    database: 'ok', // TODO: Check PostgreSQL connection
    cache: 'ok',    // TODO: Check Redis connection
    cube: 'ok',     // TODO: Check Cube.js connection
  };

  const allHealthy = Object.values(checks).every((status) => status === 'ok');

  res.status(allHealthy ? 200 : 503).json({
    status: allHealthy ? 'ready' : 'not_ready',
    checks,
    timestamp: new Date().toISOString(),
  });
});

export { router as healthRouter };
