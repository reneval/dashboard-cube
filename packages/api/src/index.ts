import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Load .env from monorepo root
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
config({ path: join(__dirname, '../../../.env') });
import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { errorHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import { embedRouter } from './routes/embed.routes';
import { dashboardRouter } from './routes/dashboard.routes';
import { authRouter } from './routes/auth.routes';
import { healthRouter } from './routes/health.routes';
import { queryRouter } from './routes/query.routes';
import cubesRouter from './routes/cubes.routes';
import { initializeDB, testConnection, closeDB } from './services/db.service';

/**
 * Main API Server
 *
 * Express backend with TypeScript providing REST endpoints for:
 * - Dashboard management
 * - Embed token generation
 * - Authentication
 * - Secure queries
 */

const app = express();
const PORT = process.env.API_PORT || 3000;

// Initialize database
initializeDB();

// CORS Configuration
const corsOptions = {
  origin: process.env.CORS_ORIGIN?.split(',') || [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    'http://localhost:5176',
    'http://127.0.0.1:5175',
  ],
  credentials: true,
  optionsSuccessStatus: 200,
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// Health check (no auth required)
app.use('/health', healthRouter);

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/embed', embedRouter);
app.use('/api/dashboards', dashboardRouter);
app.use('/api/query', queryRouter);
app.use('/api/cubes', cubesRouter);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`,
  });
});

// Error Handler (must be last)
app.use(errorHandler);

// Create HTTP server
const server = createServer(app);

// Start server
server.listen(PORT, () => {
  console.log('╔════════════════════════════════════════════════╗');
  console.log('║   Dashboard Platform API Server               ║');
  console.log('╚════════════════════════════════════════════════╝');
  console.log(`✓ Server running on http://localhost:${PORT}`);
  console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`✓ CORS Origins: ${corsOptions.origin.join(', ')}`);
  console.log('');
  console.log('Available endpoints:');
  console.log('  GET  /health                 - Health check');
  console.log('  POST /api/auth/login         - User login');
  console.log('  POST /api/embed/token        - Generate embed token');
  console.log('  GET  /api/dashboards         - List dashboards');
  console.log('  GET  /api/dashboards/:id     - Get dashboard');
  console.log('  POST /api/query/execute      - Execute secure query');
  console.log('  GET  /api/cubes/metadata     - Get Cube.js metadata');
  console.log('');
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  server.close(async () => {
    await closeDB();
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('\nSIGINT received, shutting down gracefully...');
  server.close(async () => {
    await closeDB();
    console.log('Server closed');
    process.exit(0);
  });
});

export { app, server };
