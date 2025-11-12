import pg from 'pg';

const { Pool } = pg;

/**
 * PostgreSQL Database Service
 *
 * Provides connection pooling and query methods for PostgreSQL
 */

let pool: pg.Pool | null = null;

/**
 * Initialize database connection pool
 */
export function initializeDB(): pg.Pool {
  if (pool) {
    return pool;
  }

  pool = new Pool({
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
    database: process.env.POSTGRES_DB || 'vulnerabilities',
    user: process.env.POSTGRES_USER || 'admin',
    password: process.env.POSTGRES_PASSWORD || 'password',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  });

  // Handle pool errors
  pool.on('error', (err) => {
    console.error('Unexpected database error:', err);
  });

  console.log('✓ PostgreSQL connection pool initialized');

  return pool;
}

/**
 * Get database client
 */
export function getDBClient(): pg.Pool {
  if (!pool) {
    return initializeDB();
  }
  return pool;
}

/**
 * Close database connection pool
 */
export async function closeDB(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
    console.log('✓ PostgreSQL connection pool closed');
  }
}

/**
 * Test database connection
 */
export async function testConnection(): Promise<boolean> {
  try {
    const client = getDBClient();
    const result = await client.query('SELECT NOW()');
    console.log('✓ Database connection test successful');
    return true;
  } catch (error) {
    console.error('✗ Database connection test failed:', error);
    return false;
  }
}
