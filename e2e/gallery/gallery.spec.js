import path from 'node:path';
import { stateDir } from '../harness/config.js';
import { test, getFixture, authStateOf } from '../support/test.js';
import { PLUGIN_TYPES } from '../fixture/plugins/contents.js';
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

// Reference screenshots of every page type and every plugin, taken from the current app.
// They are not compared automatically; they show what the UI looked like before the shadcn
// migration. Run with `yarn e2e:gallery`, output goes to e2e/.state/gallery/.

const { documents, rooms, users, media, categories } = getFixture();
const galleryDir = path.resolve(stateDir, 'gallery');

const PAGES = [
  // [file name, user key or null for anonymous, url]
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
  ...['activities', 'favorites', 'documents', 'rooms', 'document-inputs', 'notifications', 'storage', 'settings']
    .map(tab => [`dashboard-${tab}`, 'user', dashboardUrl(tab)]),
  ...['documents', 'document-categories', 'media-library', 'media-trash']
    .map(tab => [`content-management-${tab}`, 'maintainer', `/content-management?tab=${tab}`]),
  ...['tags', 'document-requests', 'search-requests', 'user-contributions']
    .map(tab => [`statistics-${tab}`, 'maintainer', `/statistics?tab=${tab}`]),
  ...['settings', 'user-accounts', 'storage-plans', 'technical-maintenance']
    .map(tab => [`admin-${tab}`, 'admin', adminUrl(tab)])
];

const shortName = pluginType => pluginType.replace(/^.*\/educandu-plugin-/, '');

async function capture(page, fileName) {
  // Media, fonts and score renderers load late; give them a moment after the network settles.
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(galleryDir, `${fileName}.png`), fullPage: true });
}

// The gallery is a record, not a check: known console errors should not stop it.
test.use({ allowedErrors: [/.*/] });

test.describe('Gallery: pages', () => {
  for (const [fileName, userKey, url] of PAGES) {
    test.describe(fileName, () => {
      test.use({ storageState: userKey ? authStateOf(userKey) : { cookies: [], origins: [] } });
      test(`page ${fileName}`, async ({ page }) => {
        await page.goto(url);
        await capture(page, `page-${fileName}`);
      });
    });
  }
});

test.describe('Gallery: plugins', () => {
  test.use({ storageState: authStateOf('editor') });

  for (const pluginType of PLUGIN_TYPES) {
    test(`plugin ${shortName(pluginType)}`, async ({ page }) => {
      const doc = documents[`plugin:${pluginType}`];
      await page.goto(docUrl(doc));
      await capture(page, `plugin-${shortName(pluginType)}-display`);

      await page.goto(docEditUrl(doc));
      await page.locator('section.SectionDisplay').nth(1).click({ modifiers: ['Alt'], position: { x: 5, y: 5 } });
      await capture(page, `plugin-${shortName(pluginType)}-editor`);
    });
  }
});
