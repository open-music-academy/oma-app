import type { Page } from '@playwright/test';
import { test, expect, authStateOf } from '../support/test.ts';
import {
  ANONYMOUS,
  MOBILE,
  PLUGIN_TYPES,
  getMobilePages,
  getPages,
  openGapGeniusEvaluation,
  openMobileNavigation,
  openPluginEditor,
  pluginDocUrls,
  prepareViewPage,
  settleView,
  shortName,
  waitUntilPluginReady
} from '../support/views.ts';

// Screenshots of every page type and every plugin, compared with a baseline (see e2e/README.md,
// "Screenshot comparison"). `pnpm e2e:gallery:update` takes the baseline, `pnpm e2e:gallery` compares.
// Content that changes between runs (dates, random IDs, the order of the homepage cards) is made
// fixed before each screenshot, so a difference means the rendering changed. The views are shared with the
// style comparison (support/views.ts).

// maskTables: the statistics tables show the top entries by request count, and the counts depend on
// the order in which the gallery visits the pages. Their rows are masked, the layout stays checked.
async function capture(page: Page, name: string, { maskTables = false } = {}) {
  await settleView(page);
  const mask = maskTables ? [page.getByRole('table').locator('tbody')] : [];
  await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true, mask });
}

// The gallery checks rendering, not behavior: known console errors should not stop it.
test.use({ allowedErrors: [/.*/] });

test.beforeEach(async ({ page }) => {
  await prepareViewPage(page);
});

test.describe('Gallery: pages', () => {
  for (const [name, userKey, url] of getPages()) {
    test.describe(name, () => {
      test.use({ storageState: userKey ? authStateOf(userKey) : ANONYMOUS });
      test(`page ${name}`, async ({ page }) => {
        await page.goto(url);
        await capture(page, `page-${name}`, { maskTables: name.startsWith('statistics-') });
      });
    });
  }
});

test.describe('Gallery: mobile pages', () => {
  test.use(MOBILE);

  for (const [name, userKey, url] of getMobilePages()) {
    test.describe(name, () => {
      test.use({ storageState: userKey ? authStateOf(userKey) : ANONYMOUS });
      test(`mobile ${name}`, async ({ page }) => {
        await page.goto(url);
        await capture(page, `mobile-${name}`);
      });
    });
  }

  test.describe('navigation', () => {
    test.use({ storageState: authStateOf('user') });
    test('mobile navigation drawer', async ({ page }) => {
      await openMobileNavigation(page);
      await capture(page, 'mobile-navigation');
    });
  });
});

test.describe('Gallery: plugins', () => {
  test.use({ storageState: authStateOf('editor') });

  for (const pluginType of PLUGIN_TYPES) {
    test(`plugin ${shortName(pluginType)}`, async ({ page }) => {
      await page.goto(pluginDocUrls(pluginType).displayUrl);
      await waitUntilPluginReady(page, pluginType);
      await capture(page, `plugin-${shortName(pluginType)}-display`);

      await openPluginEditor(page, pluginType);
      await capture(page, `plugin-${shortName(pluginType)}-editor`);
    });
  }

  // The result view of gap-genius (a table and a chart.js pie) only appears after the inputs are
  // checked, so the display screenshot above does not cover the chart.
  test('plugin gap-genius evaluation', async ({ page }) => {
    await openGapGeniusEvaluation(page);
    await capture(page, 'plugin-gap-genius-evaluation');
  });
});
