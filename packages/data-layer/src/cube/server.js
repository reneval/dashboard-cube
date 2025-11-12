const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../../.env') });

const CubejsServer = require('@cubejs-backend/server');

const server = new CubejsServer();

server
  .listen()
  .then(({ version, port }) => {
    console.log(`🚀 Cube.js server (${version}) is listening on ${port}`);
    console.log(`📊 Ready to accept queries`);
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
