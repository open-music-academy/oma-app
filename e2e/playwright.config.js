import { defineConfig, devices } from '@playwright/test';
import { APP_URL } from './harness/config.js';

const chromium = {
  ...devices['Desktop Chrome'],
  // Same IP as the Node side, see harness/config.js
  launchOptions: { args: ['--host-resolver-rules=MAP localhost 127.0.0.1'] }
};

// The screenshot gallery (gallery/) only runs on request: `yarn e2e:gallery`.
const galleryProject = { name: 'gallery', testDir: './gallery', use: chromium };

export default defineConfig({
  outputDir: './.state/test-results',
  globalSetup: './harness/global-setup.js',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.E2E_WORKERS ? Number(process.env.E2E_WORKERS) : 4,
  timeout: 60000,
  expect: { timeout: 10000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: './.state/report', open: 'never' }]
  ],
  use: {
    baseURL: APP_URL,
    locale: 'en-US',
    timezoneId: 'Europe/Berlin',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off'
  },
  projects: process.env.E2E_GALLERY
    ? [galleryProject]
    : [{ name: 'chromium', testDir: './tests', use: chromium }]
});
