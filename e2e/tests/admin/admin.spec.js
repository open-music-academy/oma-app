import { test, expect, authStateOf, getFixture, newPageIn } from '../../support/test.js';
import { withDatabase } from '../../harness/reset.js';
import { chooseSelectOption, createPublicDocument } from '../../support/documents.js';
import { adminUrl, docUrl, searchUrl } from '../../support/urls.js';
import { apiClientFor, uniqueSuffix } from '../../support/actors.js';

const { users } = getFixture();

const ANONYMOUS = { cookies: [], origins: [] };

const settingsPanel = (page, name) => page.getByRole('button', { name: new RegExp(name) });

async function saveSettings(page) {
  await page.getByRole('tabpanel', { name: 'Settings' }).getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Changes have been saved', { exact: false }).first()).toBeVisible();
}

// Global settings change every page of the app, so these tests run one after the other and the
// original settings are put back afterwards.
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
    await settingsPanel(page, 'Global: Announcement').click();
    const panel = page.locator('.ant-collapse-item-active');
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
    await settingsPanel(page, 'Homepage: Recommended tags').click();
    await chooseSelectOption(page, page.locator('.ant-collapse-item-active'), tag, tag);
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
    await settingsPanel(page, 'Global: Footer links').click();
    const englishTable = page.locator('.ant-collapse-item-active table').first();
    await englishTable.getByRole('button', { name: 'plus' }).click();
    // The plus button adds an editable row: link title and a document search.
    const row = englishTable.getByRole('row').last();
    await row.getByRole('textbox').fill(linkTitle);
    await row.getByRole('combobox').fill(title);
    await page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option').filter({ hasText: title }).first().click();
    await saveSettings(page);

    const visitor = await newPageIn(await browser.newContext({ storageState: ANONYMOUS }));
    await visitor.goto(searchUrl('e2e'));
    await visitor.getByRole('contentinfo').getByRole('link', { name: linkTitle }).click();
    await expect(visitor).toHaveURL(new RegExp(`/docs/${doc._id}`));
    await visitor.context().close();
  });
});

test.describe('Technical maintenance', () => {
  test.use({ storageState: authStateOf('admin') });

  test('a document validation batch runs and reports its result', async ({ page }) => {
    await page.goto(adminUrl('technical-maintenance'));
    await page.getByRole('button', { name: 'Start task' }).nth(1).click();
    await expect(page).toHaveURL(/\/batches\/\w+/);
    await expect(page.getByText('Batch type: Document validation')).toBeVisible();

    await expect.poll(async () => {
      await page.reload();
      return page.getByText(/Status: .*/).innerText();
    }, { timeout: 60_000, intervals: [1000, 2000, 3000] }).toContain('Successfully completed');
    await expect(page.getByText('No errors or warnings')).toBeVisible();
  });
});

test.describe('Statistics', () => {
  test.use({ storageState: authStateOf('maintainer') });

  test('tag usage is counted over documents and media', async ({ page }) => {
    await page.goto('/statistics?tab=tags');
    await page.getByRole('textbox', { name: 'Filter by tag' }).fill('e2e-plugin');
    const row = page.getByRole('row').filter({ has: page.getByRole('cell', { name: 'e2e-plugin', exact: true }) });
    await expect(row.getByRole('cell').nth(2)).toHaveText('39');
  });

  test('search requests are listed', async ({ page }) => {
    const term = `e2estat${uniqueSuffix()}`;
    await page.goto(searchUrl(term));
    await expect(page.getByText(/no results|0 results|Nothing found/i).first()).toBeVisible();

    await page.goto('/statistics?tab=search-requests');
    await page.getByPlaceholder('Filter by search terms').fill(term);
    await expect(page.getByRole('cell', { name: term, exact: true })).toBeVisible();
  });

  test('regular users cannot open the statistics page', async ({ browser }) => {
    const context = await browser.newContext({ storageState: authStateOf('user') });
    const page = await newPageIn(context);
    await page.goto('/statistics');
    await expect(page.getByText('Page access not allowed')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Search requests' })).toHaveCount(0);
    await context.close();
  });
});
