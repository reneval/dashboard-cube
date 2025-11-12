import CubejsServer from '@cubejs-backend/server';
import config from './cube.config';

const server = new CubejsServer(config);

server
  .listen()
  .then(({ version, port }) => {
    console.log(`🚀 Cube.js server (${version}) is listening on ${port}`);
    console.log(`📊 Ready to accept queries with security context`);
  })
  .catch((error) => {
    console.error('Fatal error during server start:', error);
    process.exit(1);
  });

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  await server.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully...');
  await server.close();
  process.exit(0);
});
