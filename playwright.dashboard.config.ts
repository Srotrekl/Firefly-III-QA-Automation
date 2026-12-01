// Tests of our own dashboard, not of Firefly III. They need the built folder site/ and nothing else:
//   npm run dashboard:build && npm run test:dashboard
import { defineConfig, devices } from '@playwright/test';
import { consoleReporter } from './src/console-reporter';

const address = 'http://127.0.0.1:4173/';

export default defineConfig({
  testDir: './tests/dashboard',
  // must not delete test-results/results.json, the dashboard is built from it
  outputDir: './test-results/dashboard',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // no HTML or JSON report: they would replace the reports of the application tests
  reporter: [consoleReporter()],
  use: {
    baseURL: address,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/serve-site.ts site 4173',
    url: address,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'dashboard', testMatch: '**/*.dashboard.spec.ts', use: devices['Desktop Chrome'] },
  ],
});
