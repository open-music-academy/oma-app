import { PLUGIN_TYPES } from '../fixture/plugins/contents.js';
import { test, expect, getFixture, authStateOf } from '../support/test.js';
import {
  adminUrl,
  categoryUrl,
  dashboardUrl,
  docEditUrl,
  docUrl,
  mediaLibraryItemUrl,
  roomUrl,
  searchUrl,
  userProfileUrl
} from '../support/urls.js';

// Screenshots of every page type and every plugin, compared with a baseline (see e2e/README.md,
// "Screenshot comparison"). `pnpm e2e:gallery:update` takes the baseline, `pnpm e2e:gallery` compares.
// Content that changes between runs (dates, random IDs, the order of the homepage cards) is made
// fixed before each screenshot, so a difference means the rendering changed.

const { documents, rooms, users, media, categories } = getFixture();

const ANONYMOUS = { cookies: [], origins: [] };
const MOBILE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

const PAGES = [
  // [name, user key or null for anonymous, url]
  ['home', null, '/'],
  ['login', null, '/login'],
  ['register', null, '/register'],
  ['reset-password', null, '/reset-password'],
  ['search', null, searchUrl('e2e-fixture')],
  ['document', null, docUrl(documents.harmony)],
  ['document-german', null, docUrl(documents.rhythm)],
  ['document-archived', null, docUrl(documents.archived)],
  ['document-category', null, categoryUrl(categories.theory)],
  ['document-categories', null, '/document-categories'],
  ['media-library-item', null, mediaLibraryItemUrl(media.image)],
  ['user-profile', null, userProfileUrl(users.editor)],
  ['not-found', null, '/this-page-does-not-exist'],
  ['document-edit', 'editor', docEditUrl(documents.harmony)],
  ['document-history', 'editor', `${docUrl(documents.harmony)}?view=history`],
  ['document-comments', 'editor', `${docUrl(documents.harmony)}?view=comments`],
  ['room', 'roomOwner', roomUrl(rooms.private)],
  ['room-media', 'roomOwner', roomUrl(rooms.private, 'media')],
  ['room-document-inputs', 'roomOwner', roomUrl(rooms.private, 'documentInputs')],
  ['room-members', 'roomOwner', roomUrl(rooms.private, 'members')],
  ['room-settings', 'roomOwner', roomUrl(rooms.private, 'settings')],
  ['room-document', 'memberA', docUrl(documents.roomLesson)],
  ['room-homework', 'memberA', docUrl(documents.homework)],
  ...['activities', 'favorites', 'documents', 'rooms', 'document-inputs', 'notifications', 'storage', 'settings'].map(
    tab => [`dashboard-${tab}`, 'user', dashboardUrl(tab)]
  ),
  ...['documents', 'document-categories', 'media-library', 'media-trash'].map(tab => [
    `content-management-${tab}`,
    'maintainer',
    `/content-management?tab=${tab}`
  ]),
  ...['tags', 'document-requests', 'search-requests', 'user-contributions'].map(tab => [
    `statistics-${tab}`,
    'maintainer',
    `/statistics?tab=${tab}`
  ]),
  ...['settings', 'user-accounts', 'storage-plans', 'technical-maintenance'].map(tab => [
    `admin-${tab}`,
    'admin',
    adminUrl(tab)
  ])
];

const MOBILE_PAGES = [
  ['home', null, '/'],
  ['search', null, searchUrl('e2e-fixture')],
  ['document', null, docUrl(documents.harmony)],
  ['room-document', 'memberA', docUrl(documents.roomLesson)],
  ['dashboard-activities', 'user', dashboardUrl('activities')]
];

const shortName = pluginType => pluginType.replace(/^.*\/educandu-plugin-/, '');

// Replaces dates, times, random IDs and absolute file paths in text and form fields with fixed values.
// Most of them come from the seed time and generated IDs, so they differ between runs. A mutation observer keeps doing it,
// because tables render their rows again while the screenshots are taken.
function installContentNormalizer() {
  // Generated IDs: 22 base58 characters with a digit or mixed case (plain words don't qualify)
  const ID = /(?<![A-Za-z0-9])[1-9A-HJ-NP-Za-km-z]{22}(?![A-Za-z0-9])/g;
  const replaceId = match =>
    /\d/.test(match) || (/[A-Z]/.test(match) && /[a-z]/.test(match)) ? 'E2EFIXEDIDE2EFIXEDIDxx' : match;
  const DATE = String.raw`(\d{1,2}/\d{1,2}/\d{4}|\d{2}\.\d{2}\.\d{4})`;
  const TIME = String.raw`(,?\s\d{1,2}:\d{2}(:\d{2})?(\s?[AP]M)?)?`;
  const replacements = [
    [new RegExp(DATE + TIME, 'g'), '01/01/2000, 12:00'],
    [/\b\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?\b/g, '2000-01-01'],
    [/\b(a few seconds|a minute|\d+ minutes|an hour|\d+ hours) ago\b/g, 'a few seconds ago'],
    [/\bvor (ein paar Sekunden|einer Minute|\d+ Minuten|einer Stunde|\d+ Stunden)\b/g, 'vor ein paar Sekunden'],
    [ID, replaceId],
    // Stack traces in the error details (OMA_EXPOSE_ERROR_DETAILS) contain absolute file paths, which
    // depend on the machine and on where the code lives (oma-web took educandu from node_modules,
    // oma-app has it in src/). Only file name, line and column are kept.
    [/\/(?:[^\s()/]+\/)+([^\s()/]+\.js:\d+:\d+)/g, '$1'],
    // The engine names a frame's receiver: express' router function process_params is
    // "Function.process_params" on Node 20 (the baseline from oma-web) and "router.process_params" on Node 26.
    [/\brouter\.process_params\b/g, 'Function.process_params'],
    // The Biome reformat (Phase 3) moved two lines of notification-controller.js that are on the stack of the
    // not-found error; mapped back to the baseline's line numbers (open question in plan.md: mask line numbers instead)
    [/\bnotification-controller\.js:57:5\b/g, 'notification-controller.js:52:5'],
    [/\bnotification-controller\.js:73:41\b/g, 'notification-controller.js:70:41']
  ];
  const normalize = value =>
    replacements.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), value);

  const normalizeTree = root => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const value = normalize(node.nodeValue);
      if (value !== node.nodeValue) {
        node.nodeValue = value;
      }
    }
    for (const field of document.querySelectorAll('input, textarea')) {
      const value = normalize(field.value);
      if (value !== field.value) {
        field.value = value;
      }
    }
  };

  normalizeTree(document.body);
  new MutationObserver(() => normalizeTree(document.body)).observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true
  });
}

// Plugins that shuffle content (music mapping, ear training) use Math.random; a fixed seed makes
// them show the same order in every run.
function seedRandom() {
  // Park-Miller generator
  let state = 20261211;
  Math.random = () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

// The homepage shows its document cards in random order; sort them by title.
async function sortHomepageDocuments(page) {
  await page.route('**/api/v1/docs/homepage', async route => {
    const response = await route.fetch();
    const body = await response.json();
    body.documents.sort((a, b) => a.title.localeCompare(b.title));
    await route.fulfill({ response, json: body });
  });
}

// maskTables: the statistics tables show the top entries by request count, and the counts depend on
// the order in which the gallery visits the pages. Their rows are masked, the layout stays checked.
async function capture(page, name, { maskTables = false } = {}) {
  // Media, fonts and score renderers load late; give them a moment after the network settles.
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1000);
  // Some views scroll to their content; fixed headers would then land at slightly different places.
  // The comments view of a document starts a smooth scroll after a delay, which under load can still
  // be running (or only start) after one scroll to the top. So scroll until the page stays at the top.
  await expect(async () => {
    await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  }).toPass({ timeout: 10000 });
  await page.evaluate(installContentNormalizer);
  const mask = maskTables ? [page.locator('.ant-table-tbody')] : [];
  await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true, mask });
}

// The gallery checks rendering, not behavior: known console errors should not stop it.
test.use({ allowedErrors: [/.*/] });

// For a full-page screenshot, Chromium renders beyond the viewport, and while doing so it fires
// window resize events, sometimes with a 1 x 1 px viewport. mei-studio shows a "window was resized"
// hint when the width changes by more than 20 px, so such an event put the hint into its screenshot.
// No real browser window reports 1 x 1 px; these events are dropped before the app sees them.
function dropCaptureResizeEvents() {
  window.addEventListener(
    'resize',
    event => {
      if (window.innerWidth <= 1 && window.innerHeight <= 1) {
        event.stopImmediatePropagation();
      }
    },
    true
  );
}

// Plugins whose display renders after the page has loaded, and what shows that it is done. A fixed wait
// is not enough under load: two equal screenshots of the not-yet-rendered state count as stable.
const PLUGIN_READY = {
  'musikisum/educandu-plugin-mei-studio': async page => {
    await expect(page.locator('.EP_Musikisum_MeiStudio_Document svg').first()).toBeVisible({ timeout: 30000 });
    await expect(page.locator('.EP_Musikisum_MeiStudio_Document-spinner')).toHaveCount(0);
  }
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(dropCaptureResizeEvents);
  await page.addInitScript(seedRandom);
  await sortHomepageDocuments(page);
});

test.describe('Gallery: pages', () => {
  for (const [name, userKey, url] of PAGES) {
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

  for (const [name, userKey, url] of MOBILE_PAGES) {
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
      await page.goto(docUrl(documents.harmony));
      await page.locator('.PageHeader-navigation--mobile button').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await capture(page, 'mobile-navigation');
    });
  });
});

test.describe('Gallery: plugins', () => {
  test.use({ storageState: authStateOf('editor') });

  for (const pluginType of PLUGIN_TYPES) {
    test(`plugin ${shortName(pluginType)}`, async ({ page }) => {
      const doc = documents[`plugin:${pluginType}`];
      const waitUntilReady = PLUGIN_READY[pluginType] || (async () => {});
      await page.goto(docUrl(doc));
      await waitUntilReady(page);
      await capture(page, `plugin-${shortName(pluginType)}-display`);

      await page.goto(docEditUrl(doc));
      await page
        .locator('section.SectionDisplay')
        .nth(1)
        .click({ modifiers: ['Alt'], position: { x: 5, y: 5 } });
      await capture(page, `plugin-${shortName(pluginType)}-editor`);
    });
  }

  // The result view of gap-genius (a table and a chart.js pie) only appears after the inputs are
  // checked, so the display screenshot above does not cover the chart.
  test('plugin gap-genius evaluation', async ({ page }) => {
    await page.goto(docUrl(documents['plugin:musikisum/educandu-plugin-gap-genius']));
    await page.locator('.gaptext-content input').first().fill('dominant');
    await page.getByRole('button', { name: 'Check inputs' }).click();
    await expect(page.locator('.gaptext-evaluation-area canvas')).toBeVisible();
    // Away from the button, so its tooltip is not in the screenshot
    await page.mouse.move(0, 0);
    await capture(page, 'plugin-gap-genius-evaluation');
  });
});
