import type { Page, Route } from '@playwright/test';
import type { UserKey } from '../fixture/users.ts';
import type { PluginType } from '../fixture/plugins/types.ts';
import { PLUGIN_TYPES } from '../fixture/plugins/contents.ts';
import { expect, getFixture } from './test.ts';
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
} from './urls.ts';

// The views of the screenshot gallery (gallery/) and the style comparison (styles/): every page type and every
// plugin, with the helpers that make their content the same in every run. See e2e/README.md.

export const ANONYMOUS: { cookies: []; origins: [] } = { cookies: [], origins: [] };
export const MOBILE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

// Name, user (null: anonymous) and URL of a page
type PageView = [name: string, userKey: UserKey | null, url: string];

export function getPages(): PageView[] {
  const { documents, rooms, users, media, categories } = getFixture();
  return [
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
      (tab): PageView => [`dashboard-${tab}`, 'user', dashboardUrl(tab)]
    ),
    ...['documents', 'document-categories', 'media-library', 'media-trash'].map(
      (tab): PageView => [`content-management-${tab}`, 'maintainer', `/content-management?tab=${tab}`]
    ),
    ...['tags', 'document-requests', 'search-requests', 'user-contributions'].map(
      (tab): PageView => [`statistics-${tab}`, 'maintainer', `/statistics?tab=${tab}`]
    ),
    ...['settings', 'user-accounts', 'storage-plans', 'technical-maintenance'].map(
      (tab): PageView => [`admin-${tab}`, 'admin', adminUrl(tab)]
    )
  ];
}

export function getMobilePages(): PageView[] {
  const { documents } = getFixture();
  return [
    ['home', null, '/'],
    ['search', null, searchUrl('e2e-fixture')],
    ['document', null, docUrl(documents.harmony)],
    ['room-document', 'memberA', docUrl(documents.roomLesson)],
    ['dashboard-activities', 'user', dashboardUrl('activities')]
  ];
}

export { PLUGIN_TYPES };

export const shortName = (pluginType: string) => pluginType.replace(/^.*\/educandu-plugin-/, '');

// The document of a plugin, its URL and its editor's URL
export function pluginDocUrls(pluginType: PluginType) {
  const doc = getFixture().documents[`plugin:${pluginType}`];
  return { displayUrl: docUrl(doc), editUrl: docEditUrl(doc) };
}

// Opens the plugin's section (the second one) in the section editor
export async function openPluginEditor(page: Page, pluginType: PluginType) {
  await page.goto(pluginDocUrls(pluginType).editUrl);
  await page
    .locator('section.SectionDisplay')
    .nth(1)
    .click({ modifiers: ['Alt'], position: { x: 5, y: 5 } });
}

// Opens the mobile navigation (a drawer) on a document page
export async function openMobileNavigation(page: Page) {
  await page.goto(docUrl(getFixture().documents.harmony));
  await page.locator('.PageHeader-navigation--mobile button').click();
  await expect(page.getByRole('dialog')).toBeVisible();
}

// The result view of gap-genius (a table and a chart.js pie) only appears after the inputs are checked
export async function openGapGeniusEvaluation(page: Page) {
  await page.goto(docUrl(getFixture().documents['plugin:musikisum/educandu-plugin-gap-genius']));
  await page.getByRole('textbox', { name: 'Gap 1', exact: true }).fill('dominant');
  await page.getByRole('button', { name: 'Check inputs' }).click();
  await expect(page.locator('canvas')).toBeVisible();
  // Away from the button, so its tooltip does not show
  await page.mouse.move(0, 0);
}

// Replaces dates, times, random IDs and absolute file paths in text and form fields with fixed values.
// Most of them come from the seed time and generated IDs, so they differ between runs. A mutation observer keeps doing it,
// because tables render their rows again while the screenshots are taken.
export function installContentNormalizer() {
  // Generated IDs: 22 base58 characters with a digit or mixed case (plain words don't qualify)
  const ID = /(?<![A-Za-z0-9])[1-9A-HJ-NP-Za-km-z]{22}(?![A-Za-z0-9])/g;
  const replaceId = (match: string) =>
    /\d/.test(match) || (/[A-Z]/.test(match) && /[a-z]/.test(match)) ? 'E2EFIXEDIDE2EFIXEDIDxx' : match;
  const DATE = String.raw`(\d{1,2}/\d{1,2}/\d{4}|\d{2}\.\d{2}\.\d{4})`;
  const TIME = String.raw`(,?\s\d{1,2}:\d{2}(:\d{2})?(\s?[AP]M)?)?`;
  const replacements: [RegExp, string | ((match: string) => string)][] = [
    [new RegExp(DATE + TIME, 'g'), '01/01/2000, 12:00'],
    [/\b\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?\b/g, '2000-01-01'],
    [/\b(a few seconds|a minute|\d+ minutes|an hour|\d+ hours) ago\b/g, 'a few seconds ago'],
    [/\bvor (ein paar Sekunden|einer Minute|\d+ Minuten|einer Stunde|\d+ Stunden)\b/g, 'vor ein paar Sekunden'],
    [ID, replaceId],
    // Stack traces in the error details (OMA_EXPOSE_ERROR_DETAILS) depend on the place of the code, on every change
    // to a file on the stack and on the version of Express. Only the error itself is compared (decision D-047).
    [/(?:\n\s+at .+)+/g, '\n    at (stack trace)']
  ];
  const normalize = (value: string) =>
    // `replace` takes a text or a function, but no overload takes either
    replacements.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement as string), value);

  const normalizeTree = (root: Node) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const value = normalize(node.nodeValue!);
      if (value !== node.nodeValue) {
        node.nodeValue = value;
      }
    }
    for (const field of document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')) {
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
export function seedRandom() {
  // Park-Miller generator
  let state = 20261211;
  Math.random = () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

// The homepage shows its document cards in random order; sort them by title.
export async function sortHomepageDocuments(page: Page) {
  await page.route('**/api/v1/docs/homepage', async (route: Route) => {
    const response = await route.fetch();
    const body = (await response.json()) as { documents: { title: string }[] };
    body.documents.sort((a, b) => a.title.localeCompare(b.title));
    await route.fulfill({ response, json: body });
  });
}

// For a full-page screenshot, Chromium renders beyond the viewport, and while doing so it fires
// window resize events, sometimes with a 1 x 1 px viewport. mei-studio shows a "window was resized"
// hint when the width changes by more than 20 px, so such an event put the hint into its screenshot.
// No real browser window reports 1 x 1 px; these events are dropped before the app sees them.
export function dropCaptureResizeEvents() {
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
const PLUGIN_READY: { [Type in PluginType]?: (page: Page) => Promise<void> } = {
  'musikisum/educandu-plugin-mei-studio': async page => {
    await expect(page.locator('svg g.note').first()).toBeVisible({ timeout: 30000 });
    await expect(page.locator('main').getByRole('status')).toHaveCount(0);
  }
};

export function waitUntilPluginReady(page: Page, pluginType: PluginType) {
  return (PLUGIN_READY[pluginType] || (async () => {}))(page);
}

// Before every view: no resize events from full-page captures, a seeded Math.random, sorted homepage cards
export async function prepareViewPage(page: Page) {
  await page.addInitScript(dropCaptureResizeEvents);
  await page.addInitScript(seedRandom);
  await sortHomepageDocuments(page);
}

// Waits until the view has settled and scrolls it to the top; then fixes its changing content
export async function settleView(page: Page) {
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
}
