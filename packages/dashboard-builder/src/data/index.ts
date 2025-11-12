/**
 * Data Layer - Central exports
 */

// Query cache
export { QueryCache, queryCache } from './QueryCache';

// Data provider registry
export { DataProviderRegistry, dataProviderRegistry } from './DataProviderRegistry';

// Built-in providers
export { CubeJSProvider, cubeJSProvider } from './providers/CubeJSProvider';
export { SQLProvider, sqlProvider } from './providers/SQLProvider';

// Initialize default providers
import { dataProviderRegistry } from './DataProviderRegistry';
import { cubeJSProvider } from './providers/CubeJSProvider';
import { sqlProvider } from './providers/SQLProvider';

// Register default providers (Cube.js has priority over SQL)
dataProviderRegistry.register(cubeJSProvider);
dataProviderRegistry.register(sqlProvider);
