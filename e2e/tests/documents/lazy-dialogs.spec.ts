import type { Page } from '@playwright/test';
import { docUrl } from '../../support/urls.ts';
import { apiClientFor } from '../../support/actors.ts';
import { clickDocumentAction, createPublicDocument, editModeHeader } from '../../support/documents.ts';
import { test, expect, authStateOf, getFixture } from '../../support/test.ts';

// Editing tools are loaded when they are used for the first time (Phase 6)
test.describe('Editing tools loaded on demand', () => {
  test.use({ storageState: authStateOf('editor') });

  const openDocument = async (page: Page) => {
    const doc = await createPublicDocument(await apiClientFor(getFixture().users.editor));
    await page.goto(docUrl(doc));
  };

  test('reading a document does not load drag and drop, editing does', async ({ page }) => {
    const requestedFiles: string[] = [];
    page.on('request', request => requestedFiles.push(new URL(request.url()).pathname));
    const isDragAndDropRequested = () => requestedFiles.some(file => file.startsWith('/drag-and-drop-container-'));
    await openDocument(page);
    expect(isDragAndDropRequested()).toBe(false);
    await clickDocumentAction(page, 'Edit document');
    await expect(editModeHeader(page).getByRole('button', { name: 'Close' })).toBeVisible();
    expect(isDragAndDropRequested()).toBe(true);
  });

  test.describe('when a file is missing', () => {
    test.use({ allowedErrors: [/document-metadata-modal-|Failed to fetch dynamically imported module/] });

    test('a dialog that cannot be loaded shows an error and leaves the page intact', async ({ page }) => {
      await page.route(/\/document-metadata-modal-/, route => route.fulfill({ status: 404 }));
      await openDocument(page);
      await clickDocumentAction(page, 'Duplicate document');
      await expect(page.getByText(/Failed to fetch dynamically imported module/)).toBeVisible();
      await expect(page.locator('section.SectionDisplay').first()).toBeVisible();
    });
  });
});
