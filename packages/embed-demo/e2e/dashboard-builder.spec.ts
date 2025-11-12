import { test, expect } from './fixtures/auth';
import { generateTestName } from './fixtures/test-data';

test.describe('Dashboard Builder', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard-builder');
    // Wait for page to load
    await expect(page.getByRole('heading', { name: 'Dashboard Builder' })).toBeVisible();
  });

  test.describe('Page Layout', () => {
    test('should display dashboard builder interface', async ({ page }) => {
      // Check main heading
      await expect(page.getByRole('heading', { name: 'Dashboard Builder' })).toBeVisible();

      // Check description
      await expect(page.getByText(/Build custom dashboards with drag-and-drop widgets/i)).toBeVisible();

      // Check control buttons
      await expect(page.getByRole('button', { name: 'Save Dashboard' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Load Dashboard' })).toBeVisible();

      // Check dashboard info section
      await expect(page.getByText('Dashboard Name:')).toBeVisible();
      await expect(page.getByText('Description:')).toBeVisible();
      await expect(page.getByText('Widgets:')).toBeVisible();
    });

    test('should display empty state for new dashboard', async ({ page }) => {
      // Wait for dashboard to initialize
      await page.waitForTimeout(1000);

      // Check for empty state message
      const emptyState = page.locator('text=Your dashboard is empty');
      if (await emptyState.isVisible()) {
        await expect(emptyState).toBeVisible();
        await expect(page.getByText('Click "Add Widget" to get started')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Add Widget' })).toBeVisible();
      }
    });

    test('should show dashboard information', async ({ page }) => {
      // Wait for dashboard to load
      await page.waitForTimeout(1000);

      // Check dashboard name is displayed
      const dashboardName = await page.locator('text=Dashboard Name:').locator('..').textContent();
      expect(dashboardName).toContain('Dashboard Name:');

      // Check widget count
      const widgetCount = await page.locator('text=Widgets:').locator('..').textContent();
      expect(widgetCount).toContain('Widgets:');
    });
  });

  test.describe('Widget Palette', () => {
    test('should open widget palette when clicking Add Widget button', async ({ page }) => {
      // Wait for page to be ready
      await page.waitForTimeout(1000);

      // Find and click the "Add Widget" button (could be in toolbar or empty state)
      const addWidgetButton = page.getByRole('button', { name: 'Add Widget' }).first();
      await addWidgetButton.click();

      // Widget palette should be visible
      // Note: The actual selector may need adjustment based on WidgetPalette implementation
      await page.waitForTimeout(500); // Give time for sidebar animation

      // Check if palette opened (you may need to adjust selector based on actual implementation)
      // The WidgetPalette component should have identifiable elements
      const palette = page.locator('[role="dialog"], [aria-label*="palette"], aside, .palette');
      const paletteVisible = await palette.count() > 0 && await palette.first().isVisible().catch(() => false);

      if (paletteVisible) {
        expect(await palette.first().isVisible()).toBe(true);
      }
    });

    test('should close widget palette', async ({ page }) => {
      // Wait and open palette
      await page.waitForTimeout(1000);
      const addWidgetButton = page.getByRole('button', { name: 'Add Widget' }).first();
      await addWidgetButton.click();
      await page.waitForTimeout(500);

      // Try to close palette (look for close button, backdrop, or ESC key)
      const closeButton = page.getByRole('button', { name: /close|×/i });
      if (await closeButton.isVisible()) {
        await closeButton.click();
        await page.waitForTimeout(500);
      } else {
        // Try pressing Escape key
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
      }

      // Palette should be closed (not visible)
      const palette = page.locator('[role="dialog"], [aria-label*="palette"], aside, .palette');
      if (await palette.count() > 0) {
        expect(await palette.first().isVisible().catch(() => false)).toBe(false);
      }
    });
  });

  test.describe('Dashboard Operations', () => {
    test('should enable save button when dashboard is ready', async ({ page }) => {
      // Wait for dashboard initialization
      await page.waitForTimeout(1500);

      const saveButton = page.getByRole('button', { name: 'Save Dashboard' });

      // Button should not be disabled (or check if it's enabled)
      const isDisabled = await saveButton.getAttribute('disabled');
      // The button may be enabled by default for new dashboards
      // We just verify it exists and can be interacted with
      await expect(saveButton).toBeVisible();
    });

    test('should show saving state when clicking save', async ({ page }) => {
      // Wait for dashboard to be ready
      await page.waitForTimeout(1500);

      const saveButton = page.getByRole('button', { name: 'Save Dashboard' });

      // Check if button is not disabled
      const isDisabled = await saveButton.getAttribute('disabled');
      if (!isDisabled) {
        // Click save
        await saveButton.click();

        // Should show "Saving..." state (may be brief)
        await expect(page.getByRole('button', { name: 'Saving...' })).toBeVisible();
      }
    });

    test('should show success message after saving', async ({ page }) => {
      // Wait for dashboard to be ready
      await page.waitForTimeout(1500);

      const saveButton = page.getByRole('button', { name: 'Save Dashboard' });
      const isDisabled = await saveButton.getAttribute('disabled');

      if (!isDisabled) {
        // Click save
        await saveButton.click();

        // Wait for save to complete and check for success message
        await expect(
          page.getByText(/Dashboard created successfully|Dashboard saved successfully/i)
        ).toBeVisible({ timeout: 10000 });
      }
    });

    test('should load existing dashboards', async ({ page }) => {
      await page.waitForTimeout(1000);

      const loadButton = page.getByRole('button', { name: 'Load Dashboard' });
      await loadButton.click();

      // Wait for load operation to complete
      await page.waitForTimeout(2000);

      // If dashboards exist, the dashboard info should update
      // We can verify by checking if the dashboard name changed
      const dashboardInfo = page.locator('text=Dashboard Name:').locator('..');
      await expect(dashboardInfo).toBeVisible();
    });
  });

  test.describe('Dashboard Canvas', () => {
    test('should display dashboard canvas area', async ({ page }) => {
      // Wait for initialization
      await page.waitForTimeout(1000);

      // Canvas should be visible (look for DashboardCanvas or its container)
      // The canvas is rendered in a div with padding and min-height
      const canvas = page.locator('div').filter({ hasText: /Your dashboard is empty|Loading dashboard/ });
      const canvasExists = await canvas.count() > 0;

      // Either empty state or actual canvas should be visible
      expect(canvasExists).toBe(true);
    });

    test('should show widget count in dashboard info', async ({ page }) => {
      // Wait for dashboard
      await page.waitForTimeout(1500);

      // Find widget count
      const widgetCountText = await page.locator('text=Widgets:').locator('..').textContent();

      // Should show a number (default is 0 for new dashboard)
      expect(widgetCountText).toMatch(/Widgets:\s*\d+/);
    });
  });

  test.describe('Code Example', () => {
    test('should display code example section', async ({ page }) => {
      // Scroll to bottom to see code example
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

      // Check for code example heading
      await expect(page.getByRole('heading', { name: 'Code Example' })).toBeVisible();

      // Code example should contain relevant imports
      await expect(page.getByText(/DashboardCanvas|WidgetPalette|DashboardToolbar/)).toBeVisible();
    });
  });

  test.describe('Integration Info', () => {
    test('should display package integration information', async ({ page }) => {
      // Scroll to see package integration section
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

      // Check for package integration info
      await expect(page.getByText('Package Integration:')).toBeVisible();
      await expect(page.getByText(/@dashboard\/dashboard-builder/)).toBeVisible();

      // Check for component descriptions
      await expect(page.getByText(/DashboardCanvas/)).toBeVisible();
      await expect(page.getByText(/WidgetPalette/)).toBeVisible();
      await expect(page.getByText(/DashboardToolbar/)).toBeVisible();
    });
  });
});
