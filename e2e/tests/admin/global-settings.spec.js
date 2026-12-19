import { test, expect, authStateOf, getFixture, newPageIn } from '../../support/test.js';
import { withDatabase } from '../../harness/reset.js';
import { chooseOption, chooseSelectOption, panelContent } from '../../support/components.js';
import { createPublicDocument } from '../../support/documents.js';
import { adminUrl, docUrl, searchUrl } from '../../support/urls.js';
import { apiClientFor, uniqueSuffix } from '../../support/actors.js';

const { users } = getFixture();

const ANONYMOUS = { cookies: [], origins: [] };

// Expands the collapsible settings panel with the given title and returns its content.
async function openSettingsPanel(page, name) {
  const header = page.getByRole('button', { name: new RegExp(name) });
  await header.click();
  return panelContent(header);
}

async function saveSettings(page) {
  await page.getByRole('tabpanel', { name: 'Settings' }).getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Changes have been saved', { exact: false }).first()).toBeVisible();
}

// Global settings change every page of the app. These tests run in their own pass after all other
// tests (project "global-settings" in playwright.config.js), one after the other, and the original
// settings are put back afterwards. Run in parallel, an announcement shifted the header of other tests.
test.describe('Global settings', () => {
  test.describe.configure({ mode: 'serial' });
  test.use({ storageState: authStateOf('admin') });

  let originalSettings;
  test.beforeAll(async () => {
    originalSettings = await withDatabase(db => db.collection('settings').find({}).toArray());
  });
  test.afterAll(async () => {
    await withDatabase(async db => {
      await db.collection('settings').deleteMany({});
      if (originalSettings.length) {
        await db.collection('settings').insertMany(originalSettings);
      }
    });
  });

  test('an announcement is shown on every page until a visitor closes it', async ({ page, browser }) => {
    const text = `E2E announcement ${uniqueSuffix()}`;
    await page.goto(adminUrl('settings'));
    const panel = await openSettingsPanel(page, 'Global: Announcement');
    await panel.getByRole('textbox').first().fill(text);
    await panel.getByText('warning', { exact: true }).click();
    await saveSettings(page);

    const visitor = await newPageIn(await browser.newContext({ storageState: ANONYMOUS }));
    await visitor.goto('/');
    const announcement = visitor.getByRole('alert').filter({ hasText: text });
    await expect(announcement).toBeVisible();
    await visitor.goto(docUrl(getFixture().documents.harmony));
    await expect(announcement).toBeVisible();
    await announcement.getByRole('button', { name: /close/i }).click();
    await expect(announcement).toHaveCount(0);
    await visitor.reload();
    await expect(visitor.getByText('E2E Basics of Harmony').first()).toBeVisible();
    await expect(announcement).toHaveCount(0);
    await visitor.context().close();
  });

  test('recommended tags appear on the home page', async ({ page, browser }) => {
    // The tag select only offers tags that are in use; 'metrum' is not among the top tags.
    const tag = 'metrum';
    await page.goto(adminUrl('settings'));
    const panel = await openSettingsPanel(page, 'Homepage: Recommended tags');
    await chooseSelectOption(page, panel, tag, tag);
    await saveSettings(page);

    const visitor = await newPageIn(await browser.newContext({ storageState: ANONYMOUS }));
    await visitor.goto('/');
    await visitor.getByText(tag, { exact: true }).click();
    await expect(visitor).toHaveURL(new RegExp(`/search\\?.*${tag}`));
    await visitor.context().close();
  });

  test('a footer link to a document appears on every page', async ({ page, browser }) => {
    const editor = await apiClientFor(users.editor);
    const title = `E2E Footer Target ${uniqueSuffix()}`;
    const doc = await createPublicDocument(editor, { title });
    const linkTitle = `E2E Footer Link ${uniqueSuffix()}`;

    await page.goto(adminUrl('settings'));
    const panel = await openSettingsPanel(page, 'Global: Footer links');
    const englishTable = panel.locator('table').first();
    await englishTable.getByRole('button', { name: 'plus' }).click();
    // The plus button adds an editable row: link title and a document search.
    const row = englishTable.getByRole('row').last();
    await row.getByRole('textbox').fill(linkTitle);
    await chooseOption(page, row.getByRole('combobox'), title, title);
    await saveSettings(page);

    const visitor = await newPageIn(await browser.newContext({ storageState: ANONYMOUS }));
    await visitor.goto(searchUrl('e2e'));
    await visitor.getByRole('contentinfo').getByRole('link', { name: linkTitle }).click();
    await expect(visitor).toHaveURL(new RegExp(`/docs/${doc._id}`));
    await visitor.context().close();
  });
});
