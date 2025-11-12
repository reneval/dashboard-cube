import { test as base } from '@playwright/test';

/**
 * Authentication fixture for E2E tests
 * Provides helper methods for auth-related operations
 */
export const test = base.extend({
  /**
   * Authenticated page fixture
   * Automatically loads the saved auth state
   */
  authenticatedPage: async ({ page }, use) => {
    // The page already has the auth state loaded from storageState in config
    // Just navigate to ensure we're ready
    await page.goto('/');
    await use(page);
  },

  /**
   * Helper to verify user is logged in
   */
  verifyAuthenticated: async ({ page }, use) => {
    const verify = async () => {
      const token = await page.evaluate(() => localStorage.getItem('auth_token'));
      const user = await page.evaluate(() => localStorage.getItem('user'));
      return { token, user: user ? JSON.parse(user) : null };
    };
    await use(verify);
  },
});

export { expect } from '@playwright/test';
