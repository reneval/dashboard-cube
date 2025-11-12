import { test as setup, expect } from '@playwright/test';

const authFile = '.auth/user.json';

/**
 * Authentication setup for E2E tests
 * This runs once before all tests and saves the authenticated state
 * Other tests can reuse this state to avoid repeated logins
 */
setup('authenticate', async ({ page }) => {
  // Navigate to login page
  await page.goto('/login');

  // Wait for the login form to be visible
  await expect(page.getByRole('heading', { name: 'Dashboard Embed Demo' })).toBeVisible();

  // Fill in credentials
  await page.fill('#email', 'admin@example.com');
  await page.fill('#password', 'admin123');

  // Submit the form
  await page.click('button[type="submit"]');

  // Wait for successful login and redirect to home page
  await page.waitForURL('/');

  // Verify we're logged in by checking localStorage
  const token = await page.evaluate(() => localStorage.getItem('auth_token'));
  expect(token).toBeTruthy();

  // Save signed-in state to '.auth/user.json'
  await page.context().storageState({ path: authFile });
});
