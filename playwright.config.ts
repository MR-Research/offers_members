import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
  ],
  use: {
    baseURL: 'http://127.0.0.1:4100',
    viewport: { width: 1366, height: 900 },
    screenshot: 'on',
    trace: 'on',
  },
  webServer: {
    command: 'node server.js',
    cwd: '.',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT_PROD: '4100',
      DATA_SOURCE: 'mock',
    },
    url: 'http://127.0.0.1:4100/',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
