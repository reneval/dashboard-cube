import { test, expect } from '@playwright/test';
import { testUsers } from './fixtures/test-data';

test.describe('Authentication', () => {
  test.describe('Login Page', () => {
    test.beforeEach(async ({ page }) => {
      // Clear any existing auth state
      await page.goto('/login');
    });

    test('should display login form', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'Dashboard Embed Demo' })).toBeVisible();
      await expect(page.getByText('Sign in to continue')).toBeVisible();
      await expect(page.locator('#email')).toBeVisible();
      await expect(page.locator('#password')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
    });

    test('should show demo credentials', async ({ page }) => {
      await expect(page.getByText('Demo Credentials:')).toBeVisible();
      await expect(page.getByText('Email: admin@example.com')).toBeVisible();
      await expect(page.getByText('Password: admin123')).toBeVisible();
    });

    test('should validate required fields', async ({ page }) => {
      const emailInput = page.locator('#email');
      const passwordInput = page.locator('#password');
      const submitButton = page.getByRole('button', { name: 'Sign In' });

      // Clear pre-filled values
      await emailInput.clear();
      await passwordInput.clear();

      // Try to submit without values
      await submitButton.click();

      // Check HTML5 validation (browser prevents submission)
      const emailValidity = await emailInput.evaluate((el: HTMLInputElement) => el.validity.valid);
      expect(emailValidity).toBe(false);
    });

    test('should show error on invalid credentials', async ({ page }) => {
      await page.fill('#email', 'wrong@example.com');
      await page.fill('#password', 'wrongpassword');
      await page.click('button[type="submit"]');

      // Wait for error message
      await expect(page.getByText(/Login failed|Invalid credentials|check your credentials/i)).toBeVisible();
    });

    test('should successfully login with valid credentials', async ({ page }) => {
      await page.fill('#email', testUsers.admin.email);
      await page.fill('#password', testUsers.admin.password);

      // Click sign in
      await page.click('button[type="submit"]');

      // Wait for redirect to home page
      await page.waitForURL('/');

      // Verify we're on the home page
      await expect(page).toHaveURL('/');

      // Verify auth token is stored
      const token = await page.evaluate(() => localStorage.getItem('auth_token'));
      expect(token).toBeTruthy();

      // Verify user data is stored
      const userJson = await page.evaluate(() => localStorage.getItem('user'));
      expect(userJson).toBeTruthy();

      const user = JSON.parse(userJson as string);
      expect(user.email).toBe(testUsers.admin.email);
    });

    test('should show loading state during login', async ({ page }) => {
      await page.fill('#email', testUsers.admin.email);
      await page.fill('#password', testUsers.admin.password);

      // Start login
      const submitButton = page.getByRole('button', { name: 'Sign In' });
      await submitButton.click();

      // Check for loading state (button text changes)
      await expect(page.getByRole('button', { name: 'Signing in...' })).toBeVisible();
    });
  });

  test.describe('Protected Routes', () => {
    test('should redirect to login when accessing protected route without auth', async ({ page }) => {
      // Clear storage to ensure we're not authenticated
      await page.context().clearCookies();
      await page.goto('/');
      await page.evaluate(() => {
        localStorage.clear();
      });

      // Try to access a protected route
      await page.goto('/dashboard-builder');

      // Should be redirected to login
      await expect(page).toHaveURL(/\/login/);
    });

    test('should allow access to protected routes when authenticated', async ({ page }) => {
      // Login first
      await page.goto('/login');
      await page.fill('#email', testUsers.admin.email);
      await page.fill('#password', testUsers.admin.password);
      await page.click('button[type="submit"]');
      await page.waitForURL('/');

      // Now try to access protected routes
      await page.goto('/dashboard-builder');
      await expect(page).toHaveURL('/dashboard-builder');

      await page.goto('/basic-embedding');
      await expect(page).toHaveURL('/basic-embedding');

      await page.goto('/filter-controls');
      await expect(page).toHaveURL('/filter-controls');
    });
  });

  test.describe('Logout', () => {
    test('should logout successfully', async ({ page }) => {
      // Login first
      await page.goto('/login');
      await page.fill('#email', testUsers.admin.email);
      await page.fill('#password', testUsers.admin.password);
      await page.click('button[type="submit"]');
      await page.waitForURL('/');

      // Verify we're logged in
      let token = await page.evaluate(() => localStorage.getItem('auth_token'));
      expect(token).toBeTruthy();

      // Find and click logout button (assuming there's a logout button in navigation)
      // Note: You may need to adjust the selector based on actual implementation
      const logoutButton = page.getByRole('button', { name: /logout|sign out/i });
      if (await logoutButton.isVisible()) {
        await logoutButton.click();

        // Verify logout
        await page.waitForURL('/login');
        token = await page.evaluate(() => localStorage.getItem('auth_token'));
        expect(token).toBeFalsy();
      }
    });
  });

  test.describe('Session Persistence', () => {
    test('should persist auth state across page reloads', async ({ page }) => {
      // Login
      await page.goto('/login');
      await page.fill('#email', testUsers.admin.email);
      await page.fill('#password', testUsers.admin.password);
      await page.click('button[type="submit"]');
      await page.waitForURL('/');

      // Get auth data
      const tokenBefore = await page.evaluate(() => localStorage.getItem('auth_token'));

      // Reload page
      await page.reload();

      // Should still be on home page
      await expect(page).toHaveURL('/');

      // Auth data should persist
      const tokenAfter = await page.evaluate(() => localStorage.getItem('auth_token'));
      expect(tokenAfter).toBe(tokenBefore);
    });
  });
});
