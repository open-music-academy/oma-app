import type { ClientDocument } from '../../../src/ui/client-types.ts';
import type { Locator, Page } from '@playwright/test';
import { test, expect, authStateOf, getFixture, newPageIn } from '../../support/test.ts';
import { apiClientFor, uniqueSuffix } from '../../support/actors.ts';
import { docEditUrl, docUrl } from '../../support/urls.ts';
import { addTags, chooseSelectOption, clickButtonWithTooltip, formItem } from '../../support/components.ts';
import { createPublicDocument, editModeHeader, findDocumentAction, leaveEditMode } from '../../support/documents.ts';

const { documents, users } = getFixture();

async function openMetadataDialog(page: Page, doc: ClientDocument) {
  await page.goto(docEditUrl(doc));
  await editModeHeader(page).getByRole('button', { name: 'Edit metadata' }).click();
  return page.getByRole('dialog', { name: 'Edit document metadata' });
}

async function openExtendedSettings(dialog: Locator) {
  await dialog.getByRole('button', { name: 'Extended settings' }).click();
}

async function saveMetadataDialog(page: Page, dialog: Locator) {
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
}

test.describe('Document metadata', () => {
  test.use({ storageState: authStateOf('editor') });

  test('an editor changes title, description, slug, language and tags', async ({ page }) => {
    const editor = await apiClientFor(users.editor);
    const doc = await createPublicDocument(editor);
    const suffix = uniqueSuffix();

    const dialog = await openMetadataDialog(page, doc);
    await formItem(dialog, 'Title').getByRole('textbox').fill(`E2E Renamed ${suffix}`);
    await formItem(dialog, 'Short description').getByRole('textbox').fill(`Description ${suffix}`);
    await formItem(dialog, 'Slug').getByRole('textbox').fill(`e2e-renamed-${suffix}`);
    await chooseSelectOption(page, formItem(dialog, 'Language'), '(de)', 'German');
    await addTags(formItem(dialog, 'Tags'), [`tag${suffix}`]);
    await saveMetadataDialog(page, dialog);
    await leaveEditMode(page);

    await expect(page.getByText(`Article “E2E Renamed ${suffix}”`)).toBeVisible();
    const { doc: saved } = await editor.get<{ doc: ClientDocument }>(`/api/v1/docs/${doc._id}`);
    expect(saved).toMatchObject({
      title: `E2E Renamed ${suffix}`,
      shortDescription: `Description ${suffix}`,
      slug: `e2e-renamed-${suffix}`,
      language: 'de',
      tags: expect.arrayContaining(['e2e', `tag${suffix}`])
    });

    await page.goto(`/docs/${doc._id}`);
    await expect(page).toHaveURL(new RegExp(`/docs/${doc._id}/e2e-renamed-${suffix}$`));
  });

  test('a document without title cannot be saved', async ({ page }) => {
    const editor = await apiClientFor(users.editor);
    const doc = await createPublicDocument(editor);

    const dialog = await openMetadataDialog(page, doc);
    await formItem(dialog, 'Title').getByRole('textbox').fill('');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog.getByText('Please specify a document title')).toBeVisible();
  });
});

test.describe('Protection, verification and review', () => {
  test.use({ storageState: authStateOf('maintainer') });

  test('a maintainer protects, verifies and reviews a document', async ({ page, browser }) => {
    const editor = await apiClientFor(users.editor);
    const doc = await createPublicDocument(editor);
    const reviewText = `E2E review ${uniqueSuffix()}: please add more examples.`;

    const dialog = await openMetadataDialog(page, doc);
    await openExtendedSettings(dialog);
    await dialog.getByRole('checkbox', { name: /Protected/ }).check();
    await dialog.getByRole('checkbox', { name: /Verified document/ }).check();
    await formItem(dialog, 'Review').getByRole('textbox').fill(reviewText);
    await saveMetadataDialog(page, dialog);
    await leaveEditMode(page);

    await expect(page.getByRole('alert').filter({ hasText: reviewText })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Verified' })).toBeVisible();

    const { doc: saved } = await editor.get<{ doc: ClientDocument }>(`/api/v1/docs/${doc._id}`);
    expect(saved.publicContext).toMatchObject({ protected: true, verified: true, review: reviewText });

    // A user without the maintainer role can no longer edit it.
    const userContext = await browser.newContext({ storageState: authStateOf('user') });
    const userPage = await newPageIn(userContext);
    await userPage.goto(docUrl(doc));
    const editAction = await findDocumentAction(userPage, 'This document cannot be edited because it is protected');
    await expect(editAction).toBeDisabled();
    // It also looks disabled (FloatButton since the Phase 5a fixes, the document page's styles before)
    await expect(editAction).toHaveCSS('cursor', 'not-allowed');
    await userContext.close();

    const user = await apiClientFor(users.user);
    await expect(
      user.patch(`/api/v1/docs/${doc._id}/sections`, { sections: [], revisionCreatedBecause: '' })
    ).rejects.toThrow(/403/);
  });

  test('allowed editors may edit a protected document', async ({ browser }) => {
    const userContext = await browser.newContext({ storageState: authStateOf('user') });
    const userPage = await newPageIn(userContext);
    await userPage.goto(docUrl(documents.allowedEditors));
    await clickButtonWithTooltip(
      userPage,
      userPage.getByRole('group', { name: 'Document actions' }).getByRole('button'),
      'Edit document'
    );
    await expect(editModeHeader(userPage).getByRole('button', { name: 'Save changes' })).toBeVisible();
    await userContext.close();

    const otherContext = await browser.newContext({ storageState: authStateOf('accreditedAuthor') });
    const otherPage = await newPageIn(otherContext);
    await otherPage.goto(docUrl(documents.allowedEditors));
    await expect(
      await findDocumentAction(otherPage, 'This document cannot be edited because it is protected')
    ).toBeDisabled();
    await otherContext.close();
  });

  test('fixture documents show their verified badge and review', async ({ page }) => {
    await page.goto(docUrl(documents.verified));
    await expect(page.getByRole('img', { name: 'Verified' })).toBeVisible();
    await page.goto(docUrl(documents.review));
    await expect(page.getByRole('alert').filter({ hasText: 'E2E: please check the terminology.' })).toBeVisible();
  });
});

test.describe('Archiving', () => {
  test.use({ storageState: authStateOf('maintainer') });

  test('a maintainer archives a document with a redirect and unarchives it', async ({ page, browser }) => {
    const editor = await apiClientFor(users.editor);
    const doc = await createPublicDocument(editor);

    const dialog = await openMetadataDialog(page, doc);
    await openExtendedSettings(dialog);
    await dialog.getByRole('checkbox', { name: /Archived/ }).check();
    const redirectItem = formItem(dialog, 'Document for redirection');
    await chooseSelectOption(page, redirectItem, 'E2E Basics of Harmony', 'E2E Basics of Harmony');
    // Archiving saves and leaves the edit mode.
    await saveMetadataDialog(page, dialog);

    await expect(
      page.getByText('This document is archived and accessible only by users with admin or maintainer role.')
    ).toBeVisible();

    // Contexts from browser.newContext() inherit the storage state of test.use(), so it is reset here.
    const anonymous = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const anonymousPage = await newPageIn(anonymous);
    await anonymousPage.goto(docUrl(doc));
    await expect(anonymousPage).toHaveURL(new RegExp(docUrl(documents.harmony)));

    await page.getByRole('button', { name: 'Unarchive' }).click();
    await expect(page.getByText('This document is archived')).toBeHidden();

    await anonymousPage.goto(docUrl(doc));
    await expect(anonymousPage).toHaveURL(new RegExp(docUrl(doc)));
    await anonymous.close();
  });
});
