import type { Page } from '@playwright/test';
import { test, expect, authStateOf, getFixture } from '../../support/test.ts';
import { apiClientFor, uniqueSuffix } from '../../support/actors.ts';
import { confirmationDialog } from '../../support/components.ts';

// Behavior of dialogs and confirmations that must stay the same when the component library changes (D-054).

const { users } = getFixture();

const CATEGORIES_TAB_URL = '/content-management?tab=document-categories';

function categoryPanel(page: Page, name: string) {
  return page
    .locator('.ContentManagementDocumentCategoriesTab-categoryCollapse')
    .filter({ has: page.getByRole('button', { name: new RegExp(name) }) });
}

test.use({ storageState: authStateOf('editor') });

test.describe('Dialog', () => {
  test('takes the focus, closes with Escape and with Cancel, and gives the focus back', async ({ page }) => {
    await page.goto(CATEGORIES_TAB_URL);
    const createButton = page.getByRole('button', { name: 'Create', exact: true });
    const dialog = page.getByRole('dialog', { name: 'New document category' });

    await createButton.click();
    await expect(dialog).toBeVisible();
    await expect.poll(() => dialog.evaluate(element => element.contains(document.activeElement))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(createButton).toBeFocused();

    await createButton.click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
  });

  test('a confirmation that is declined changes nothing', async ({ page }) => {
    const editor = await apiClientFor(users.editor);
    const name = `E2E Cat ${uniqueSuffix()}`;
    await editor.post(
      '/api/v1/document-categories',
      { name, iconUrl: '', description: '' },
      { expectedStatus: [200, 201] }
    );

    await page.goto(CATEGORIES_TAB_URL);
    await page.getByRole('textbox', { name: 'Filter by name' }).fill(name);
    await categoryPanel(page, name).getByRole('button', { name: 'Delete' }).click();
    const confirmation = confirmationDialog(page);
    await expect(confirmation.getByText(`Do you really want to delete document category "${name}"?`)).toBeVisible();
    await confirmation.getByRole('button', { name: 'No' }).click();
    await expect(confirmation).toBeHidden();

    await page.reload();
    await page.getByRole('textbox', { name: 'Filter by name' }).fill(name);
    await expect(categoryPanel(page, name)).toBeVisible();
  });
});
