import { test, expect, authStateOf, getFixture, newPageIn } from '../../support/test.js';
import { adminUrl, docUrl, searchUrl } from '../../support/urls.js';
import { createPublicDocument } from '../../support/documents.js';
import { apiClientFor, uniqueSuffix } from '../../support/actors.js';

test.describe('Technical maintenance', () => {
  test.use({ storageState: authStateOf('admin') });

  test('a document validation batch runs and reports its result', async ({ page }) => {
    await page.goto(adminUrl('technical-maintenance'));
    await page.getByRole('button', { name: 'Start task' }).nth(1).click();
    await expect(page).toHaveURL(/\/batches\/\w+/);
    await expect(page.getByText('Batch type: Document validation')).toBeVisible();

    await expect
      .poll(
        async () => {
          await page.reload();
          return page.getByText(/Status: .*/).innerText();
        },
        { timeout: 60_000, intervals: [1000, 2000, 3000] }
      )
      .toContain('Successfully completed');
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

  test('document requests are counted', async ({ page }) => {
    const title = `E2E Requested ${uniqueSuffix()}`;
    const doc = await createPublicDocument(await apiClientFor(getFixture().users.editor), { title });
    await page.goto(docUrl(doc));

    await page.goto('/statistics?tab=document-requests');
    await page.getByPlaceholder('Filter by document title').fill(title);
    const cells = page.getByRole('row').filter({ hasText: title }).getByRole('cell');
    // Total, read (the page above) and write (the creation)
    await expect(cells.nth(1)).toHaveText('2');
    await expect(cells.nth(2)).toHaveText('1');
    await expect(cells.nth(3)).toHaveText('1');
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

// The tests page and its API exist in development only (D-072): the production build answers them like any unknown URL,
// also for an admin (the API would fill the database with test data). Unknown URLs get the error page with status 200.
test.describe('Development pages', () => {
  test.use({ storageState: authStateOf('admin') });

  const answer = async response => ({
    status: response.status(),
    isErrorPage: (await response.text()).includes('__pageName__="error"')
  });

  test('the tests page and its API are not served', async ({ page }) => {
    const unknownPage = await answer(await page.request.get('/e2e-unknown-page'));
    expect(unknownPage.isErrorPage).toBe(true);
    expect(await answer(await page.request.get('/tests'))).toEqual(unknownPage);

    const unknownApi = await answer(await page.request.post('/api/v1/e2e-unknown-api'));
    expect(await answer(await page.request.post('/api/v1/tests/create-document-requests/2023'))).toEqual(unknownApi);
  });
});
