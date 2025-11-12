/**
 * Environment Configuration and Validation
 *
 * Validates required environment variables and provides
 * environment-specific configuration.
 *
 * **Usage:**
 * ```typescript
 * import { validateEnvironment, getApiUrl } from './config/environment';
 *
 * // Validate on app startup
 * validateEnvironment();
 *
 * // Get validated config
 * const apiUrl = getApiUrl();
 * ```
 */

export interface EnvironmentConfig {
  mode: 'development' | 'production' | 'test';
  apiUrl: string;
  isDevelopment: boolean;
  isProduction: boolean;
  isTest: boolean;
}

/**
 * Get current environment mode
 */
export function getEnvironmentMode(): 'development' | 'production' | 'test' {
  const mode = import.meta.env.MODE;
  if (mode === 'production' || mode === 'development' || mode === 'test') {
    return mode;
  }
  return 'development';
}

/**
 * Get API URL from environment
 * Falls back to localhost in development
 */
export function getApiUrl(): string {
  const apiUrl = import.meta.env.VITE_API_URL;
  const mode = getEnvironmentMode();

  if (apiUrl) {
    return apiUrl;
  }

  // Development fallback
  if (mode === 'development' || mode === 'test') {
    console.warn(
      '[Environment] VITE_API_URL not set. Using default: http://localhost:4000'
    );
    return 'http://localhost:4000';
  }

  // Production requires explicit configuration
  throw new Error(
    'VITE_API_URL environment variable is required in production. ' +
    'Please set this in your .env file or environment configuration.'
  );
}

/**
 * Validate all required environment variables
 *
 * **Production mode:**
 * - Throws errors for missing required variables
 * - Fails fast to prevent runtime issues
 *
 * **Development mode:**
 * - Logs warnings for missing variables
 * - Uses fallback values where appropriate
 *
 * @throws {Error} In production if required variables are missing
 */
export function validateEnvironment(): void {
  const mode = getEnvironmentMode();
  const errors: string[] = [];
  const warnings: string[] = [];

  // Validate API URL
  try {
    getApiUrl();
  } catch (error) {
    errors.push(error instanceof Error ? error.message : 'API URL validation failed');
  }

  // Production: Fail fast with errors
  if (mode === 'production') {
    if (errors.length > 0) {
      const errorMessage = [
        '❌ Environment validation failed in production:',
        '',
        ...errors.map(err => `  • ${err}`),
        '',
        'Please fix these configuration issues before deploying.',
        '',
        'For help, see: https://vitejs.dev/guide/env-and-mode.html'
      ].join('\n');

      console.error(errorMessage);
      throw new Error('Environment validation failed. Check console for details.');
    }

    console.log('✅ Environment validation passed');
  }

  // Development: Log warnings but continue
  if (mode === 'development') {
    if (errors.length > 0) {
      console.warn('[Environment] ⚠️  Configuration warnings:');
      errors.forEach(err => console.warn(`  • ${err}`));
      console.warn('  Using development fallback values.');
    }

    if (warnings.length > 0) {
      warnings.forEach(warn => console.warn(`[Environment] ${warn}`));
    }

    if (errors.length === 0 && warnings.length === 0) {
      console.log('[Environment] ✅ Configuration validated');
    }
  }
}

/**
 * Get complete environment configuration
 */
export function getEnvironmentConfig(): EnvironmentConfig {
  const mode = getEnvironmentMode();

  return {
    mode,
    apiUrl: getApiUrl(),
    isDevelopment: mode === 'development',
    isProduction: mode === 'production',
    isTest: mode === 'test',
  };
}

/**
 * Check if mock data should be allowed
 *
 * Returns true in:
 * - Development mode (for previews)
 * - Test mode (for testing)
 *
 * Returns false in:
 * - Production mode (safety)
 */
export function isMockDataAllowed(): boolean {
  const mode = getEnvironmentMode();
  return mode === 'development' || mode === 'test';
}

/**
 * Check if we're running in a browser environment
 */
export function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

/**
 * Get safe environment display name
 * (Useful for UI indicators)
 */
export function getEnvironmentDisplayName(): string {
  const mode = getEnvironmentMode();
  const displayNames: Record<string, string> = {
    development: 'Development',
    production: 'Production',
    test: 'Test',
  };
  return displayNames[mode] || mode;
}
