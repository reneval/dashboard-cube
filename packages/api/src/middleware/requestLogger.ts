import type { Request, Response, NextFunction } from 'express';

/**
 * Request logger middleware
 * Logs all incoming requests with method, path, and response time
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();

  // Log request
  console.log(`→ ${req.method} ${req.path}`);

  // Capture response finish event
  res.on('finish', () => {
    const duration = Date.now() - start;
    const statusColor = res.statusCode >= 400 ? '\x1b[31m' : '\x1b[32m';
    const resetColor = '\x1b[0m';

    console.log(
      `← ${req.method} ${req.path} ${statusColor}${res.statusCode}${resetColor} ${duration}ms`
    );
  });

  next();
}
