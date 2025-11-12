/**
 * Test data and helper functions for E2E tests
 */

export const testUsers = {
  admin: {
    email: 'admin@example.com',
    password: 'admin123',
  },
};

export const mockDashboard = {
  id: 'test-dashboard-1',
  name: 'Test Dashboard',
  description: 'Dashboard created during E2E testing',
  layout: {
    widgets: [],
  },
};

export const mockWidget = {
  type: 'chart',
  title: 'Test Widget',
  config: {
    chartType: 'bar',
    dataSource: 'test-query',
  },
};

/**
 * Helper to wait for API response
 */
export const waitForApiResponse = async (
  page: any,
  urlPattern: string | RegExp,
  timeout = 5000
) => {
  return page.waitForResponse(
    (response: any) => {
      const url = response.url();
      const matches = typeof urlPattern === 'string'
        ? url.includes(urlPattern)
        : urlPattern.test(url);
      return matches && response.status() === 200;
    },
    { timeout }
  );
};

/**
 * Helper to wait for dashboard to load in iframe
 */
export const waitForDashboardLoad = async (page: any, timeout = 10000) => {
  const iframe = page.frameLocator('iframe[data-dashboard-embed]').first();
  await iframe.locator('body').waitFor({ timeout });
  return iframe;
};

/**
 * Generate a unique test name for cleanup
 */
export const generateTestName = (prefix: string) => {
  const timestamp = Date.now();
  return `${prefix}-${timestamp}`;
};
