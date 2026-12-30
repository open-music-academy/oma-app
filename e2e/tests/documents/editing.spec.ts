import type { Page } from '@playwright/test';
import { test, expect, authStateOf, getFixture } from '../../support/test.ts';
import { apiClientFor, uniqueSuffix } from '../../support/actors.ts';
import { docEditUrl, docUrl } from '../../support/urls.ts';
import { addTags, confirmationDialog, formItem } from '../../support/components.ts';
import {
  clickDocumentAction,
  clickSectionAction,
  clickSectionMove,
  createPublicDocument,
  editModeHeader,
  leaveEditMode,
  markdownSections,
  saveDocumentChanges,
  sectionWithText
} from '../../support/documents.ts';

const { users } = getFixture();

const sectionTexts = (page: Page) => page.locator('section.SectionDisplay').allInnerTexts();

test.describe('Creating and editing documents', () => {
  test.use({ storageState: authStateOf('editor') });

  test('an editor creates a document, adds a section and saves it', async ({ page }) => {
    const suffix = uniqueSuffix();
    const title = `E2E Created ${suffix}`;

    await page.goto('/content-management');
    await page.getByRole('button', { name: 'Create' }).click();
    const dialog = page.getByRole('dialog', { name: 'New document' });
    await formItem(dialog, 'Title').getByRole('textbox').fill(title);
    await formItem(dialog, 'Short description').getByRole('textbox').fill('Document created through the UI.');
    await formItem(dialog, 'Slug').getByRole('textbox').fill(`e2e-created-${suffix}`);
    await addTags(formItem(dialog, 'Tags'), ['e2e', `created${suffix}`]);
    await dialog.getByRole('button', { name: 'Create' }).click();

    await expect(page).toHaveURL(new RegExp(`/docs/\\w+/e2e-created-${suffix}\\?view=edit`));
    await expect(page.getByText('This document is empty')).toBeVisible();
    await page.getByRole('button', { name: 'Add section' }).click();
    const addSectionDialog = page.getByRole('dialog', { name: 'Add section' });
    await addSectionDialog.getByText('Markdown', { exact: true }).click();
    await addSectionDialog.getByRole('button', { name: 'OK' }).click();
    await page
      .locator('section.SectionDisplay')
      .getByRole('textbox')
      .first()
      .fill('## Created heading\n\nCreated paragraph.');

    await expect(editModeHeader(page).getByText('There are unsaved changes')).toBeVisible();
    await saveDocumentChanges(page);
    await expect(editModeHeader(page).getByText('There are no unsaved changes')).toBeVisible();
    await leaveEditMode(page);

    await expect(page.getByRole('heading', { name: 'Created heading' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Created heading' })).toBeVisible();
    await expect(page.getByText('Created paragraph.')).toBeVisible();
  });

  test('sections are moved, duplicated and deleted', async ({ page }) => {
    const editor = await apiClientFor(users.editor);
    const doc = await createPublicDocument(editor, {
      sections: markdownSections('Section Alpha', 'Section Beta', 'Section Gamma')
    });

    await page.goto(docEditUrl(doc));
    await clickSectionMove(sectionWithText(page, 'Section Gamma'), 'up');
    await expect
      .poll(() => sectionTexts(page))
      .toEqual([
        expect.stringContaining('Section Alpha'),
        expect.stringContaining('Section Gamma'),
        expect.stringContaining('Section Beta')
      ]);

    await clickSectionAction(page, sectionWithText(page, 'Section Alpha'), 'Duplicate');
    await expect(sectionWithText(page, 'Section Alpha')).toHaveCount(2);

    await clickSectionAction(page, sectionWithText(page, 'Section Beta'), 'Delete');
    await confirmationDialog(page).getByRole('button', { name: 'Yes' }).click();
    await expect(sectionWithText(page, 'Section Beta')).toHaveCount(0);

    await saveDocumentChanges(page);
    await page.goto(docUrl(doc));
    await expect
      .poll(() => sectionTexts(page))
      .toEqual([
        expect.stringContaining('Section Alpha'),
        expect.stringContaining('Section Alpha'),
        expect.stringContaining('Section Gamma')
      ]);
  });

  test('a section is copied to another document through the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const editor = await apiClientFor(users.editor);
    const source = await createPublicDocument(editor, { sections: markdownSections('Copied text „Übung“') });
    const target = await createPublicDocument(editor, { sections: markdownSections('Text of the target') });

    await page.goto(docEditUrl(source));
    await clickSectionAction(page, sectionWithText(page, 'Copied text'), 'Copy to clipboard');
    await expect(page.getByText('The section was copied to the clipboard.')).toBeVisible();

    await page.goto(docEditUrl(target));
    await page.getByRole('button', { name: 'Insert section' }).last().click();
    await page
      .getByRole('dialog', { name: 'Add section' })
      .getByRole('button', { name: 'Paste from clipboard' })
      .click();
    await expect(sectionWithText(page, 'Copied text „Übung“')).toBeVisible();

    await saveDocumentChanges(page);
    await page.goto(docUrl(target));
    await expect
      .poll(() => sectionTexts(page))
      .toEqual([expect.stringContaining('Text of the target'), expect.stringContaining('Copied text „Übung“')]);
  });

  test('a section is edited in place and the change is saved', async ({ page }) => {
    const editor = await apiClientFor(users.editor);
    const doc = await createPublicDocument(editor, { sections: markdownSections('Original text') });

    await page.goto(docEditUrl(doc));
    const section = sectionWithText(page, 'Original text');
    await clickSectionAction(page, section, 'Edit');
    await page.locator('section.SectionDisplay').getByRole('textbox').first().fill('Changed text');
    await saveDocumentChanges(page);
    await leaveEditMode(page);

    await expect(page.getByText('Changed text')).toBeVisible();
    await expect(page.getByText('Original text')).toHaveCount(0);
  });

  test('leaving edit mode with unsaved changes asks for confirmation', async ({ page }) => {
    const editor = await apiClientFor(users.editor);
    const doc = await createPublicDocument(editor, { sections: markdownSections('Keep this text') });

    await page.goto(docEditUrl(doc));
    await clickSectionAction(page, sectionWithText(page, 'Keep this text'), 'Edit');
    await page.locator('section.SectionDisplay').getByRole('textbox').first().fill('Discarded text');
    await leaveEditMode(page);
    await confirmationDialog(page).getByRole('button', { name: 'OK' }).click();

    await expect(page.getByText('Keep this text')).toBeVisible();
    await page.reload();
    await expect(page.getByText('Keep this text')).toBeVisible();
    await expect(page.getByText('Discarded text')).toHaveCount(0);
  });

  test('the edit button of the document page opens the editor', async ({ page }) => {
    const editor = await apiClientFor(users.editor);
    const doc = await createPublicDocument(editor);

    await page.goto(docUrl(doc));
    await clickDocumentAction(page, 'Edit document');
    await expect(page).toHaveURL(/view=edit/);
    await expect(editModeHeader(page).getByText('Edit document')).toBeVisible();
  });
});
