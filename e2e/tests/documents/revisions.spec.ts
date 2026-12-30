import type { ClientDocument } from '../../../src/ui/client-types.ts';
import type { Page } from '@playwright/test';
import { test, expect, authStateOf, getFixture } from '../../support/test.ts';
import { confirmationDialog, panelContent, waitUntilSettled } from '../../support/components.ts';
import { apiClientFor } from '../../support/actors.ts';
import { docUrl, revisionUrl } from '../../support/urls.ts';
import {
  createPublicDocument,
  getDocumentRevisions,
  markdownSections,
  updateSections
} from '../../support/documents.ts';

const { users } = getFixture();

async function createDocumentWithTwoRevisions() {
  const editor = await apiClientFor(users.editor);
  const doc = await createPublicDocument(editor, { sections: markdownSections('First version text') });
  await updateSections(editor, doc._id, markdownSections('Second version text'), 'Rewrote the text');
  return { editor, doc };
}

// Entry of the version list; its text runs label and date together, so it is found by its header button.
function historyItem(page: Page, versionLabel: string) {
  return page.getByRole('listitem').filter({ has: page.getByRole('button', { name: new RegExp(`${versionLabel} `) }) });
}

// Opens the history view and expands the entry of the given version.
async function openHistoryItem(page: Page, doc: ClientDocument, versionLabel: string) {
  await page.goto(`${docUrl(doc)}?view=history`);
  // The list is filled after the revisions are fetched; expanding earlier would be undone.
  await expect(page.getByRole('button', { name: /Version 2 \(latest\)/ })).toBeVisible();
  const header = page.getByRole('button', { name: new RegExp(`${versionLabel} `) });
  await header.click();
  await expect(header).toHaveAttribute('aria-expanded', 'true');
  // The entry expands with an animation, and a click on its buttons right at the start is lost (no
  // popup, no dialog); under load in the full suite this happened to the compare button. So wait
  // until the animation is over.
  await waitUntilSettled(await panelContent(header));
}

test.describe('Version history', () => {
  test.use({ storageState: authStateOf('editor') });

  test('older versions are listed and can be viewed', async ({ page }) => {
    const { doc } = await createDocumentWithTwoRevisions();

    await page.goto(`${docUrl(doc)}?view=history`);
    await expect(page.getByRole('banner').getByText('Version history')).toBeVisible();
    await expect(page.getByRole('button', { name: /Version 2 \(latest\)/ })).toBeVisible();
    await expect(page.getByText('Second version text')).toBeVisible();

    await page.getByRole('button', { name: /Version 2 \(latest\)/ }).click();
    await expect(page.getByText('Rewrote the text')).toBeVisible();

    const versionOneHeader = page.getByRole('button', { name: /Version 1 / });
    await versionOneHeader.click();
    // As in openHistoryItem: a click on the entry's buttons right at the start of its animation can be lost
    await waitUntilSettled(await panelContent(versionOneHeader));
    await historyItem(page, 'Version 1').getByRole('button', { name: 'View' }).click();
    await expect(page.getByText('First version text')).toBeVisible();
    await expect(page.getByText('Second version text')).toHaveCount(0);
  });

  test('an older version is compared to the latest one', async ({ page }) => {
    const { doc } = await createDocumentWithTwoRevisions();

    await openHistoryItem(page, doc, 'Version 1');
    const popupPromise = page.waitForEvent('popup');
    await historyItem(page, 'Version 1').getByRole('button', { name: 'Compare with latest version' }).click();
    const comparison = await popupPromise;

    await expect(comparison).toHaveURL(new RegExp(`/comparison/${doc._id}\\?oldId=\\w+&newId=\\w+`));
    await expect(comparison.getByText('First version text').first()).toBeVisible();
    await expect(comparison.getByText('Second version text').first()).toBeVisible();
    await comparison.close();
  });

  test('an older version is restored as a new version', async ({ page }) => {
    const { editor, doc } = await createDocumentWithTwoRevisions();

    await openHistoryItem(page, doc, 'Version 1');
    await historyItem(page, 'Version 1').getByRole('button', { name: 'Restore' }).click();
    const dialog = confirmationDialog(page);
    await expect(dialog.getByText(/Do you really want to restore the content of version/)).toBeVisible();
    await dialog.getByRole('textbox').fill('Back to the first version');
    await dialog.getByRole('button', { name: 'Yes' }).click();

    await expect(page.getByRole('button', { name: /Version 3 \(latest\)/ })).toBeVisible();
    const revisions = await getDocumentRevisions(editor, doc._id);
    expect(revisions).toHaveLength(3);
    expect(revisions[2].restoredFrom).toBe(revisions[0]._id);

    await page.goto(docUrl(doc));
    await expect(page.getByText('First version text')).toBeVisible();
  });

  test('the permalink of a revision shows that revision', async ({ page }) => {
    const { editor, doc } = await createDocumentWithTwoRevisions();
    const revisions = await getDocumentRevisions(editor, doc._id);

    await page.goto(revisionUrl(revisions[0]._id));
    await expect(page.getByText('First version text')).toBeVisible();
    await page.goto(revisionUrl(revisions[1]._id));
    await expect(page.getByText('Second version text')).toBeVisible();
  });
});
