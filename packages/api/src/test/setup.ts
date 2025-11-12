import { beforeAll, afterAll, afterEach } from 'vitest';

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key';
process.env.JWT_EXPIRY = '1h';
process.env.POSTGRES_HOST = 'localhost';
process.env.POSTGRES_PORT = '5432';
process.env.POSTGRES_DB = 'vulnerabilities_test';
process.env.POSTGRES_USER = 'admin';
process.env.POSTGRES_PASSWORD = 'password';

beforeAll(() => {
  console.log('Starting API tests...');
});

afterAll(() => {
  console.log('API tests completed');
});

afterEach(() => {
  // Clean up after each test
});
