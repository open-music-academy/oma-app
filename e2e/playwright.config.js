import { defineConfig, devices } from '@playwright/test';
import { APP_URL, TIMEZONE } from './harness/config.js';

const chromium = {
  ...devices['Desktop Chrome'],
  // Same IP as the Node side, see harness/config.js
  launchOptions: { args: ['--host-resolver-rules=MAP localhost 127.0.0.1'] }
};

const GLOBAL_SETTINGS_TESTS = '**/global-settings.spec.js';

// The screenshot gallery (gallery/) only runs on request: `pnpm e2e:gallery` compares with the
// baseline in e2e/.baseline/gallery/ (git-ignored), `pnpm e2e:gallery:update` replaces the baseline.
const galleryProject = {
  name: 'gallery',
  testDir: './gallery',
  snapshotPathTemplate: '{testDir}/../.baseline/gallery/{arg}{ext}',
  expect: {
    timeout: 20000,
    toHaveScreenshot: { animations: 'disabled', caret: 'hide', scale: 'css' }
  },
  use: chromium
};

// The style comparison (styles/, Phase 5b) also only runs on request: `pnpm e2e:styles` compares the computed styles
// of the gallery's views with the baseline in e2e/.baseline/styles/ (git-ignored), `pnpm e2e:styles:update` replaces
// it.
const stylesProject = {
  name: 'styles',
  testDir: './styles',
  expect: { timeout: 20000 },
  use: chromium
};

function getProjects() {
  if (process.env.E2E_GALLERY) {
    return [galleryProject];
  }
  if (process.env.E2E_STYLES) {
    return [stylesProject];
  }
  // Tests that change global settings run after all other tests (project dependency), so their
  // announcement or footer links don't disturb other tests. Filtered runs skip the dependency.
  return [
    { name: 'chromium', testDir: './tests', testIgnore: GLOBAL_SETTINGS_TESTS, use: chromium },
    {
      name: 'global-settings',
      testDir: './tests',
      testMatch: GLOBAL_SETTINGS_TESTS,
      dependencies: ['chromium'],
      use: chromium
    }
  ];
}

export default defineConfig({
  outputDir: './.state/test-results',
  globalSetup: './harness/global-setup.js',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.E2E_WORKERS ? Number(process.env.E2E_WORKERS) : 4,
  timeout: 60000,
  expect: { timeout: 10000 },
  reporter: [['list'], ['html', { outputFolder: './.state/report', open: 'never' }]],
  use: {
    baseURL: APP_URL,
    locale: 'en-US',
    timezoneId: TIMEZONE,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off'
  },
  projects: getProjects()
});
