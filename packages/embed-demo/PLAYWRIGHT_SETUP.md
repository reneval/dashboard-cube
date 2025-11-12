# Playwright E2E Testing Setup

This document describes the Playwright end-to-end testing setup for the embed-demo package and how to configure the Playwright MCP server for AI-assisted test development.

## Overview

The embed-demo package now includes comprehensive E2E tests using Playwright that cover:
- Authentication flows (login, logout, protected routes)
- Dashboard Builder functionality
- Basic dashboard embedding
- SDK integration

## Running Tests

### Prerequisites

1. **Install dependencies** (already done):
   ```bash
   npm install
   ```

2. **Browser binaries** (already installed):
   ```bash
   npx playwright install
   ```

### Test Commands

From the `packages/embed-demo` directory:

```bash
# Run all E2E tests (headless mode)
npm run test:e2e

# Run tests in UI mode (interactive)
npm run test:e2e:ui

# Run tests in debug mode
npm run test:e2e:debug

# Show last test report
npm run test:e2e:report

# Run tests in headed mode (see browser)
npm run test:e2e:headed

# Run tests only in Chromium
npm run test:e2e:chromium
```

### Auto-starting Servers

The Playwright configuration automatically starts required servers before tests:
- **API server** on port 3000
- **Embed-demo server** on port 5175

You don't need to manually start these servers. Playwright will handle it.

## Test Structure

```
packages/embed-demo/
├── e2e/
│   ├── auth.spec.ts                # Authentication tests
│   ├── dashboard-builder.spec.ts  # Builder workflow tests
│   ├── embedding.spec.ts           # Embedding functionality tests
│   ├── auth.setup.ts               # Auth setup (runs before tests)
│   └── fixtures/
│       ├── auth.ts                 # Auth test fixtures
│       └── test-data.ts            # Test data helpers
├── .auth/                          # Stored auth state (gitignored)
├── playwright.config.ts            # Playwright configuration
└── playwright-report/              # Test reports (gitignored)
```

## Configuration

### Playwright Config (`playwright.config.ts`)

Key settings:
- **Test directory**: `./e2e`
- **Base URL**: `http://localhost:5175`
- **Browsers**: Chromium, Firefox, WebKit
- **Parallel execution**: Enabled
- **Retries**: 2 on CI, 0 locally
- **Auth state**: Shared via `.auth/user.json`
- **Auto-start servers**: Both API and embed-demo

### Test Scripts (`package.json`)

Added test commands:
- `test:e2e` - Run all tests
- `test:e2e:ui` - Interactive UI mode
- `test:e2e:debug` - Debug mode with inspector
- `test:e2e:report` - Show HTML report
- `test:e2e:headed` - Run with visible browser
- `test:e2e:chromium` - Run only Chromium tests

## Playwright MCP Server Setup

The Playwright MCP server enables Claude (or other AI assistants) to:
- Read and analyze test results
- Suggest test improvements
- Debug test failures
- Generate new test cases
- Access Playwright APIs and documentation

### Installation Steps

1. **Install Playwright MCP Server globally**:
   ```bash
   npm install -g @playwright/mcp-server
   ```

   Or use npx without global installation:
   ```bash
   npx @playwright/mcp-server
   ```

2. **Configure Claude Desktop** (macOS):

   Edit `~/Library/Application Support/Claude/claude_desktop_config.json`:

   ```json
   {
     "mcpServers": {
       "playwright": {
         "command": "npx",
         "args": [
           "@playwright/mcp-server",
           "--project-path",
           "/Users/stishenko/dev/jappware/dashboard-ui/packages/embed-demo"
         ]
       }
     }
   }
   ```

   **Note**: Replace the path with your actual project path if different.

3. **Restart Claude Desktop** for changes to take effect.

4. **Verify MCP Connection**:
   - Open Claude Desktop
   - Look for MCP server status indicator
   - Try asking Claude about Playwright tests

### Alternative: Using Local MCP Server

If you prefer to run the MCP server manually:

```bash
cd /Users/stishenko/dev/jappware/dashboard-ui/packages/embed-demo
npx @playwright/mcp-server --port 3100
```

Then configure Claude Desktop to connect to the local server:

```json
{
  "mcpServers": {
    "playwright": {
      "url": "http://localhost:3100"
    }
  }
}
```

### MCP Server Capabilities

Once configured, you can ask Claude to:

- "Run the authentication tests"
- "Show me the last test results"
- "Debug the failed embedding test"
- "Generate a test for the filter controls feature"
- "Explain why the dashboard builder test failed"
- "Update the test to use the new component selector"

## Test Authentication

Tests use a shared authentication state to avoid repeated logins:

1. **Setup Phase** (`auth.setup.ts`):
   - Runs once before all tests
   - Logs in with demo credentials
   - Saves auth state to `.auth/user.json`

2. **Test Phase**:
   - All tests load the saved auth state
   - No need to login in each test
   - Tests run faster and more reliably

### Test Credentials

Default demo credentials (from Login page):
- Email: `admin@example.com`
- Password: `admin123`

## Writing New Tests

### Example Test Structure

```typescript
import { test, expect } from './fixtures/auth';

test.describe('My Feature', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/my-page');
  });

  test('should do something', async ({ page }) => {
    // Your test code
    await expect(page.getByRole('button', { name: 'Click me' })).toBeVisible();
  });
});
```

### Using Test Data Helpers

```typescript
import { waitForApiResponse, generateTestName } from './fixtures/test-data';

test('should create dashboard', async ({ page }) => {
  const dashboardName = generateTestName('test-dashboard');

  // Wait for API response
  const response = await waitForApiResponse(page, '/api/dashboards');

  // Use the data
  expect(response.ok()).toBe(true);
});
```

## Troubleshooting

### Tests Fail to Start

**Issue**: Servers don't start automatically

**Solution**:
- Check that API and embed-demo can start manually
- Verify ports 3000 and 5175 are available
- Check webServer configuration in `playwright.config.ts`

### Authentication Tests Fail

**Issue**: Auth state not saving properly

**Solution**:
- Delete `.auth/` directory
- Run setup manually: `npx playwright test auth.setup.ts`
- Check localStorage is enabled in browser

### Timeout Errors

**Issue**: Tests timeout waiting for pages

**Solution**:
- Increase timeout in test or config
- Check if servers are responding
- Verify network requests aren't blocked

### Browser Binary Issues

**Issue**: "Executable doesn't exist" error

**Solution**:
```bash
npx playwright install --force
```

## CI/CD Integration

For GitHub Actions or other CI:

```yaml
- name: Install Playwright Browsers
  run: npx playwright install --with-deps

- name: Run Playwright tests
  run: npm run test:e2e
  env:
    CI: true

- name: Upload test results
  if: always()
  uses: actions/upload-artifact@v3
  with:
    name: playwright-report
    path: playwright-report/
```

## Resources

- [Playwright Documentation](https://playwright.dev/)
- [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- [Playwright MCP Server](https://github.com/playwright/mcp-server)
- [MCP Protocol](https://modelcontextprotocol.io/)

## Next Steps

To extend test coverage:

1. **Add Filter Controls tests**:
   - Create `e2e/filter-controls.spec.ts`
   - Test real-time filter updates
   - Test PostMessage communication

2. **Add Visual Regression tests**:
   - Install `@playwright/test` visual comparison
   - Capture screenshots of key pages
   - Compare against baseline

3. **Add Performance tests**:
   - Measure page load times
   - Test dashboard rendering performance
   - Monitor API response times

4. **Add Accessibility tests**:
   - Install `@axe-core/playwright`
   - Run accessibility audits
   - Ensure WCAG compliance
