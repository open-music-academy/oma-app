import type { Locator, Page } from '@playwright/test';
import { test, expect, authStateOf, getFixture } from '../../support/test.ts';
import { apiClientFor, uniqueSuffix } from '../../support/actors.ts';
import { CDN_PROXY_URL } from '../../harness/config.ts';
import { chooseOption, confirmationDialog } from '../../support/components.ts';
import { createPublicDocument, saveDocumentChanges } from '../../support/documents.ts';
import { docEditUrl, docUrl, mediaLibraryItemUrl } from '../../support/urls.ts';
import { findMediaLibraryItems, findMediaTrashItems, mediaFile, uploadMediaLibraryItem } from '../../support/media.ts';

const { media, users } = getFixture();

const MEDIA_TAB_URL = '/content-management?tab=media-library';
const TRASH_TAB_URL = '/content-management?tab=media-trash';

async function chooseOptionAndClose(page: Page, combobox: Locator, searchText: string, optionText: string) {
  await chooseOption(page, combobox, optionText, searchText);
  await combobox.press('Escape');
  // The list lies over the next field; under load a click there landed on a list that was not closed yet
  await expect(combobox).toHaveAttribute('aria-expanded', 'false');
}

async function addTags(combobox: Locator, tags: string[]) {
  for (const tag of tags) {
    await combobox.fill(tag);
    await combobox.press('Enter');
  }
  await combobox.press('Escape');
}

// Confirms with "Yes" and waits until the dialog is gone: it stays open until the request is done, and while it is
// open or closing the page behind it is hidden from role queries (a row looked deleted before it was)
async function confirmWithYes(page: Page) {
  const dialog = confirmationDialog(page);
  await dialog.getByRole('button', { name: 'Yes' }).click();
  await expect(dialog).toBeHidden();
}

// After an upload, a summary of the created entries is shown.
async function confirmCreatedEntries(page: Page) {
  const summary = page.getByRole('dialog', { name: 'Created media center entries' });
  await expect(summary.getByRole('img', { name: 'Uploaded' }).first()).toBeVisible();
  await summary.getByRole('button', { name: 'OK' }).click();
  await expect(summary).toBeHidden();
}

function mediaRow(page: Page, text: string) {
  return page.getByRole('row').filter({ hasText: text });
}

async function filterMediaCenter(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Filter by name, tag or user' }).fill(text);
}

// The row's action buttons are named by their tooltips
function clickRowAction(row: Locator, name: string) {
  return row.getByRole('button', { name, exact: true }).click();
}

test.describe('Media library uploads', () => {
  test.use({ storageState: authStateOf('editor') });

  test('an editor uploads an image with a free license and metadata', async ({ page, request }) => {
    const tag = `upload${uniqueSuffix()}`;
    const description = `E2E uploaded image ${tag}`;

    await page.goto(MEDIA_TAB_URL);
    await page.getByRole('button', { name: 'Create' }).click();
    const dialog = page.getByRole('dialog', { name: 'Create', exact: true });
    await dialog.locator('input[type="file"]').setInputFiles(mediaFile('e2e-image.png'));
    await dialog.getByRole('textbox', { name: /Short description/ }).fill(description);
    await chooseOptionAndClose(page, dialog.getByRole('combobox', { name: 'Languages' }), 'English', 'English');
    await chooseOptionAndClose(page, dialog.getByRole('combobox', { name: /Licenses/ }), 'CC0', 'CC0-1.0');
    await addTags(dialog.getByRole('combobox', { name: /Tags/ }), ['e2e', tag]);
    await dialog.getByRole('button', { name: 'Create' }).click();
    await confirmCreatedEntries(page);

    await filterMediaCenter(page, tag);
    await expect(mediaRow(page, tag)).toHaveCount(1);
    await expect(mediaRow(page, tag)).toContainText(/e2e-image-\w+\.png/);

    const [item] = await findMediaLibraryItems({ tags: tag });
    expect(item).toMatchObject({
      shortDescription: description,
      languages: ['en'],
      licenses: ['CC0-1.0'],
      allRightsReserved: false,
      contentType: 'image/png'
    });

    await page.goto(mediaLibraryItemUrl(item));
    await expect(page.getByText(description)).toBeVisible();
    await expect(page.getByText('CC0-1.0')).toBeVisible();
    await expect(page.locator(`img[src*="${item.name}"]`).first()).toBeVisible();

    const file = await request.get(`${CDN_PROXY_URL}/media-library/${item.name}`);
    expect(file.status()).toBe(200);
    expect(file.headers()['content-type']).toBe('image/png');
  });

  test('umlauts in a file name are kept readable', async () => {
    const tag = `umlaut${uniqueSuffix()}`;
    await uploadMediaLibraryItem(await apiClientFor(users.editor), 'e2e-image.png', {
      contentType: 'image/png',
      description: `E2E umlauts ${tag}`,
      tags: [tag],
      uploadName: 'Übung größer.png'
    });

    const [item] = await findMediaLibraryItems({ tags: tag });
    expect(item.name).toMatch(/^uebung-groesser-\w+\.png$/);
  });

  test('an editor uploads several file types at once with all rights reserved', async ({ page }) => {
    const tag = `multi${uniqueSuffix()}`;

    await page.goto(MEDIA_TAB_URL);
    await page.getByRole('button', { name: 'Create' }).click();
    const dialog = page.getByRole('dialog', { name: 'Create', exact: true });
    await dialog
      .locator('input[type="file"]')
      .setInputFiles([mediaFile('e2e-document.pdf'), mediaFile('e2e-audio.wav'), mediaFile('e2e-video.webm')]);
    // The dialog previews the first file (the PDF). If the preview is unmounted while pdf.js is still
    // loading it, pdf.js reports an uncaught "Worker was terminated" error (issue B-009), so wait until
    // the page is rendered. react-pdf's class name is the only handle on the rendered page.
    await expect(dialog.locator('canvas.react-pdf__Page__canvas')).toBeVisible();
    await dialog.getByRole('textbox', { name: /Short description/ }).fill(`E2E batch upload ${tag}`);
    await dialog.getByText('All rights reserved', { exact: true }).click();
    await dialog.getByRole('checkbox', { name: /I hereby confirm/ }).check();
    await addTags(dialog.getByRole('combobox', { name: /Tags/ }), [tag]);
    await dialog.getByRole('button', { name: 'Create' }).click();
    // The upload stage shows a new preview, which loads the PDF again; closing the dialog before that
    // has finished causes the same error (B-009). The pager shows the page count once it has loaded.
    // Under load this second load can take longer than the default timeout.
    const summary = page.getByRole('dialog', { name: 'Created media center entries' });
    await expect(summary.getByText('1 / 2', { exact: true })).toBeVisible({ timeout: 30000 });
    await confirmCreatedEntries(page);

    await filterMediaCenter(page, tag);
    await expect(mediaRow(page, tag)).toHaveCount(3);

    const items = await findMediaLibraryItems({ tags: tag });
    expect(items.map(item => item.contentType).sort()).toEqual(['application/pdf', 'audio/wav', 'video/webm'].sort());
    expect(items.every(item => item.allRightsReserved && item.licenses.length === 0)).toBe(true);
  });

  test('an editor changes the metadata of a media item', async ({ page }) => {
    const tag = `edit${uniqueSuffix()}`;
    const editor = await apiClientFor(users.editor);
    const item = await uploadMediaLibraryItem(editor, 'e2e-image.svg', {
      contentType: 'image/svg+xml',
      description: 'Before edit',
      tags: [tag]
    });

    await page.goto(MEDIA_TAB_URL);
    await filterMediaCenter(page, tag);
    await clickRowAction(mediaRow(page, tag), 'Edit');
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('textbox', { name: /Short description/ }).fill(`After edit ${tag}`);
    await addTags(dialog.getByRole('combobox', { name: /Tags/ }), [`${tag}extra`]);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    await page.goto(mediaLibraryItemUrl(item));
    await expect(page.getByText(`After edit ${tag}`)).toBeVisible();
    await expect(page.getByText(`${tag}extra`)).toBeVisible();
  });

  test('the media center is filtered by name and tag', async ({ page }) => {
    await page.goto(MEDIA_TAB_URL);
    await filterMediaCenter(page, 'checkerboard');
    await expect(mediaRow(page, media.image2.name)).toBeVisible();
    await expect(mediaRow(page, media.image.name)).toHaveCount(0);

    await filterMediaCenter(page, media.pdf.name);
    await expect(mediaRow(page, media.pdf.name)).toBeVisible();
    await expect(mediaRow(page, media.image2.name)).toHaveCount(0);
  });

  test('the usage overview lists documents that use a media item', async ({ page }) => {
    await page.goto(MEDIA_TAB_URL);
    await filterMediaCenter(page, media.image.name);
    await clickRowAction(mediaRow(page, media.image.name), 'Usage overview');
    const dialog = page.getByRole('dialog', { name: 'Media usage' });
    await expect(dialog.getByRole('link', { name: 'E2E Basics of Harmony' }).first()).toBeVisible();
  });
});

test.describe('Media trash', () => {
  test.use({ storageState: authStateOf('maintainer') });

  test('a maintainer moves a media item to the trash and restores it', async ({ page }) => {
    const tag = `trash${uniqueSuffix()}`;
    const editor = await apiClientFor(users.editor);
    const item = await uploadMediaLibraryItem(editor, 'e2e-list.csv', {
      contentType: 'text/csv',
      description: 'To be trashed',
      tags: [tag]
    });

    await page.goto(MEDIA_TAB_URL);
    await filterMediaCenter(page, tag);
    await clickRowAction(mediaRow(page, tag), 'Delete');
    await confirmWithYes(page);
    await expect(mediaRow(page, tag)).toHaveCount(0);
    expect(await findMediaLibraryItems({ _id: item._id })).toHaveLength(0);

    await page.goto(TRASH_TAB_URL);
    await filterMediaCenter(page, tag);
    await clickRowAction(mediaRow(page, tag), 'Restore');
    await confirmWithYes(page);
    await expect(mediaRow(page, tag)).toHaveCount(0);

    await expect.poll(async () => (await findMediaLibraryItems({ tags: tag })).length).toBe(1);
  });

  test('a maintainer deletes a media item from the trash for good', async ({ page }) => {
    const tag = `purge${uniqueSuffix()}`;
    const editor = await apiClientFor(users.editor);
    await uploadMediaLibraryItem(editor, 'e2e-list.csv', {
      contentType: 'text/csv',
      description: 'To be purged',
      tags: [tag]
    });

    await page.goto(MEDIA_TAB_URL);
    await filterMediaCenter(page, tag);
    await clickRowAction(mediaRow(page, tag), 'Delete');
    await confirmWithYes(page);

    await page.goto(TRASH_TAB_URL);
    await filterMediaCenter(page, tag);
    await clickRowAction(mediaRow(page, tag), 'Delete');
    await confirmWithYes(page);
    await expect(mediaRow(page, tag)).toHaveCount(0);

    await expect.poll(async () => (await findMediaTrashItems({ tags: tag })).length).toBe(0);
    expect(await findMediaLibraryItems({ tags: tag })).toHaveLength(0);
  });
});

test.describe('Media in the document editor', () => {
  test.use({ storageState: authStateOf('editor') });

  async function addImageSectionAndOpenSelector(page: Page) {
    const editor = await apiClientFor(users.editor);
    const doc = await createPublicDocument(editor);
    await page.goto(docEditUrl(doc));
    await page.getByRole('button', { name: 'Insert section' }).first().click();
    const addSectionDialog = page.getByRole('dialog', { name: 'Add section' });
    await addSectionDialog.getByText('Image', { exact: true }).click();
    await addSectionDialog.getByRole('button', { name: 'OK' }).click();
    const section = page.locator('section.SectionDisplay').first();
    await section.getByRole('button', { name: 'Select' }).click();
    // The selector switches between screens (search, upload, preview), so it is found by its container.
    return { doc, section, selector: page.locator('.ResourceSelector') };
  }

  test('an editor picks an image from the media library', async ({ page }) => {
    const { doc, section, selector } = await addImageSectionAndOpenSelector(page);

    const searchField = selector.getByRole('textbox', { name: 'Search terms' });
    await searchField.fill('checkerboard');
    await searchField.press('Enter');
    await selector.getByText(media.image2.name).click();
    await selector.getByRole('button', { name: 'Select' }).click();

    await expect(section.getByRole('textbox').first()).toHaveValue(`cdn://media-library/${media.image2.name}`);
    await saveDocumentChanges(page);
    await page.goto(docUrl(doc));
    await expect(page.locator(`img[src*="${media.image2.name}"]`)).toBeVisible();
  });

  test('an editor uploads a new image from the document editor', async ({ page }) => {
    const tag = `inline${uniqueSuffix()}`;
    const { doc, section, selector } = await addImageSectionAndOpenSelector(page);

    await selector.locator('input[type="file"]').setInputFiles(mediaFile('e2e-image.svg'));
    // The first upload to the public storage in a session asks to confirm the liability notice.
    const liabilityDialog = confirmationDialog(page).filter({
      hasText: 'You are about to save a file to the public storage.'
    });
    await expect(liabilityDialog).toBeVisible();
    await liabilityDialog.getByRole('button', { name: 'OK' }).click();
    await selector.getByRole('textbox', { name: /Short description/ }).fill(`E2E inline upload ${tag}`);
    await chooseOptionAndClose(page, selector.getByRole('combobox', { name: /Licenses/ }), 'CC0', 'CC0-1.0');
    await addTags(selector.getByRole('combobox', { name: /Tags/ }), [tag]);
    await selector.getByRole('button', { name: 'Upload' }).click();
    await selector.getByRole('button', { name: 'Select' }).click();

    await expect(section.getByRole('textbox').first()).toHaveValue(/^cdn:\/\/media-library\/e2e-image-\w+\.svg$/);
    await saveDocumentChanges(page);
    const [item] = await findMediaLibraryItems({ tags: tag });
    expect(item.contentType).toBe('image/svg+xml');

    await page.goto(docUrl(doc));
    await expect(page.locator(`img[src*="${item.name}"]`)).toBeVisible();
  });
});
