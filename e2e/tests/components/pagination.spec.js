import { test, expect } from '../../support/test.js';
import { dashboardUrl } from '../../support/urls.js';
import { createPublicDocument } from '../../support/documents.js';
import { apiClientFor, createUser, signIn } from '../../support/actors.js';

// Behavior of the pagination that must stay the same when the component library changes (D-054). The dashboard's
// document list shows 8 documents per page.

test.describe('Pagination', () => {
  test('a page is chosen with the pointer and with the keyboard', async ({ page }) => {
    const author = await createUser();
    const client = await apiClientFor(author);
    for (let index = 1; index <= 9; index += 1) {
      await createPublicDocument(client, { title: `E2E Pagination ${String(index).padStart(2, '0')}` });
    }
    await signIn(page, author);
    await page.goto(dashboardUrl('documents'));

    const panel = page.getByRole('tabpanel', { name: 'Documents' });
    const documentTitles = panel.getByText(/^E2E Pagination \d+$/);
    await expect(documentTitles).toHaveCount(8);

    await page.getByTitle('2', { exact: true }).click();
    await expect(documentTitles).toHaveCount(1);

    // As in antd, the page numbers are tab stops and Enter chooses one (B-017)
    const firstPage = page.getByTitle('1', { exact: true });
    await firstPage.focus();
    await expect(firstPage).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(documentTitles).toHaveCount(8);
  });
});
