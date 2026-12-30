import type { ClientDocumentCategory } from '../../../src/ui/client-types.ts';
import type { ApiClient } from '../../harness/api-client.ts';
import type { Locator, Page } from '@playwright/test';
import { test, expect, authStateOf, getFixture } from '../../support/test.ts';
import { apiClientFor, uniqueSuffix } from '../../support/actors.ts';
import { categoryUrl, docUrl } from '../../support/urls.ts';
import { createPublicDocument } from '../../support/documents.ts';
import { chooseOption, confirmationDialog } from '../../support/components.ts';

const { categories, users } = getFixture();

const CATEGORIES_TAB_URL = '/content-management?tab=document-categories';

function createCategory(
  client: ApiClient,
  { name = `E2E Cat ${uniqueSuffix()}`, description = 'Created by an end-to-end test.' } = {}
) {
  return client
    .post<{ documentCategory: ClientDocumentCategory }>(
      '/api/v1/document-categories',
      { name, iconUrl: '', description },
      { expectedStatus: [200, 201] }
    )
    .then(result => result.documentCategory);
}

// Every category is a collapsible panel of its own; its header holds the name and the edit and delete buttons.
function categoryPanel(page: Page, name: string) {
  return page
    .getByRole('tabpanel', { name: 'Document categories' })
    .locator('.ContentManagementDocumentCategoriesTab-categoryCollapse')
    .filter({ has: page.getByRole('button', { name: new RegExp(name) }) });
}

async function expandCategory(page: Page, name: string) {
  await page.getByRole('textbox', { name: 'Filter by name' }).fill(name);
  const panel = categoryPanel(page, name);
  const header = panel.getByRole('button', { name: new RegExp(name) }).first();
  if ((await header.getAttribute('aria-expanded')) !== 'true') {
    await header.click();
  }
  await expect(panel.getByText('Documents in this category')).toBeVisible();
  return panel;
}

async function addDocumentToCategory(page: Page, panel: Locator, title: string) {
  await chooseOption(page, panel.getByRole('combobox'), title, title);
  await panel.getByRole('button', { name: 'Add document' }).click();
  await expect(panel.getByRole('link', { name: title })).toBeVisible();
}

test.describe('Document categories', () => {
  test.use({ storageState: authStateOf('editor') });

  test('an editor creates a category and assigns documents', async ({ page }) => {
    const editor = await apiClientFor(users.editor);
    const docA = await createPublicDocument(editor, { title: `E2E Cat Doc A ${uniqueSuffix()}` });
    const docB = await createPublicDocument(editor, { title: `E2E Cat Doc B ${uniqueSuffix()}` });
    const name = `E2E Cat ${uniqueSuffix()}`;

    await page.goto(CATEGORIES_TAB_URL);
    await page.getByRole('button', { name: 'Create', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'New document category' });
    await dialog.getByRole('textbox', { name: 'Name' }).fill(name);
    await dialog.getByRole('textbox', { name: 'Description' }).fill('Category **created** in the UI.');
    await dialog.getByRole('button', { name: 'Create' }).click();
    await expect(dialog).toBeHidden();

    const panel = await expandCategory(page, name);
    await addDocumentToCategory(page, panel, docA.title);
    await addDocumentToCategory(page, panel, docB.title);

    await panel.getByRole('link', { name }).click();
    await expect(page).toHaveURL(/\/document-categories\/\w+\//);
    await expect(page.getByText(name).first()).toBeVisible();
    await expect(page.getByText('Category created in the UI.')).toBeVisible();
    await expect(page.getByRole('link', { name: docA.title })).toBeVisible();
    await expect(page.getByRole('link', { name: docB.title })).toBeVisible();
    await expect(page.getByText('Other document categories')).toBeVisible();
    await expect(page.getByText(categories.theory.name).first()).toBeVisible();

    await page.goto(docUrl(docA));
    await expect(page.getByText(name).first()).toBeVisible();
    await expect(page.getByRole('link', { name: `Go to the document category page "${name}"` })).toBeVisible();
  });

  test('an editor renames a category and removes a document from it', async ({ page }) => {
    const editor = await apiClientFor(users.editor);
    const doc = await createPublicDocument(editor, { title: `E2E Cat Doc ${uniqueSuffix()}` });
    const category = await createCategory(editor);
    await editor.patch(`/api/v1/document-categories/${category._id}/documents`, { documentIds: [doc._id] });
    const newName = `E2E Renamed ${uniqueSuffix()}`;

    await page.goto(CATEGORIES_TAB_URL);
    const panel = await expandCategory(page, category.name);
    await panel.getByRole('button', { name: 'Edit' }).click();
    const dialog = page.getByRole('dialog', { name: 'Edit document category' });
    await dialog.getByRole('textbox', { name: 'Name' }).fill(newName);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    const renamedPanel = await expandCategory(page, newName);
    await renamedPanel
      .locator('.ContentManagementDocumentCategoriesTab-categoryDocument')
      .filter({ has: page.getByRole('link', { name: doc.title }) })
      .getByRole('button')
      .click();
    await expect(renamedPanel.getByRole('link', { name: doc.title })).toHaveCount(0);

    await page.goto(categoryUrl(category));
    await expect(page.getByText(newName).first()).toBeVisible();
    await expect(page.getByText('None yet ...')).toBeVisible();
  });

  test('an editor deletes a category', async ({ page }) => {
    const editor = await apiClientFor(users.editor);
    const category = await createCategory(editor);

    await page.goto(CATEGORIES_TAB_URL);
    await page.getByRole('textbox', { name: 'Filter by name' }).fill(category.name);
    await categoryPanel(page, category.name).getByRole('button', { name: 'Delete' }).click();
    const dialog = confirmationDialog(page);
    await expect(dialog.getByText(`Do you really want to delete document category "${category.name}"?`)).toBeVisible();
    await dialog.getByRole('button', { name: 'Yes' }).click();
    await expect(categoryPanel(page, category.name)).toHaveCount(0);

    await page.goto(categoryUrl(category));
    await expect(page.getByText('Page not found')).toBeVisible();
  });

  // Known bug: the API answers a duplicate name with HTTP 500 (TypeError in
  // ClientDataMappingService._getUserMapForDocumentCategories), so the dialog never shows the
  // validation message. test.fail() turns into an error once the bug is fixed.
  test('category names must be unique', async ({ page }) => {
    test.fail();
    await page.goto(CATEGORIES_TAB_URL);
    await page.getByRole('button', { name: 'Create', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'New document category' });
    await dialog.getByRole('textbox', { name: 'Name' }).fill(categories.theory.name);
    await dialog.getByRole('button', { name: 'Create' }).click();
    await expect(dialog.getByText('The category name is already used')).toBeVisible();
  });
});

test.describe('Document category permissions', () => {
  test('users without the editor role cannot manage categories', async () => {
    const user = await apiClientFor(users.accreditedAuthor);
    await expect(createCategory(user)).rejects.toThrow(/403/);
  });

  test('anonymous visitors see category pages', async ({ page }) => {
    await page.goto(categoryUrl(categories.theory));
    await expect(page.getByRole('link', { name: 'E2E Basics of Harmony' })).toBeVisible();
  });
});
