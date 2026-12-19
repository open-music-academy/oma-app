import { test, expect, authStateOf, getFixture, newPageIn } from '../../support/test.js';
import { apiClientFor, createUser, signIn, uniqueSuffix } from '../../support/actors.js';
import { dashboardUrl, docUrl } from '../../support/urls.js';
import { createRoom } from '../../support/rooms.js';
import { chooseSelectOption, formItem } from '../../support/components.js';
import { clickDocumentAction, createPublicDocument, editModeHeader } from '../../support/documents.js';

const { documents, users } = getFixture();

test.describe('Duplicating documents', () => {
  test('a user duplicates a public document into an own room', async ({ page }) => {
    const owner = await createUser();
    const room = await createRoom(await apiClientFor(owner), { name: `E2E Copy Target ${uniqueSuffix()}` });
    await signIn(page, owner);

    await page.goto(docUrl(documents.harmony));
    await clickDocumentAction(page, 'Duplicate document');
    const dialog = page.getByRole('dialog', { name: 'Duplicate document' });
    // Public documents can only be duplicated into rooms.
    await expect(formItem(dialog, 'Title').getByRole('textbox')).toHaveValue('E2E Basics of Harmony (copy)');
    await expect(formItem(dialog, 'Slug').getByRole('textbox')).toHaveValue('e2e-basics-of-harmony-copy');
    await chooseSelectOption(page, formItem(dialog, 'Room'), room.name);
    await dialog.getByRole('button', { name: 'Duplicate' }).click();

    await expect(editModeHeader(page).getByText('Edit document')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Triads' })).toBeVisible();
    await expect(page.getByRole('navigation').getByRole('link', { name: room.name })).toBeVisible();
  });
});

test.describe('Comments', () => {
  test('users discuss a document in comment topics', async ({ page, browser }) => {
    const editor = await apiClientFor(users.editor);
    const doc = await createPublicDocument(editor);
    const commenter = await createUser();
    const topic = `Topic ${uniqueSuffix()}`;
    await signIn(page, commenter);

    await page.goto(`${docUrl(doc)}?view=comments`);
    await expect(page.getByText('This document has no comments')).toBeVisible();
    await page.getByRole('button', { name: 'Write comment' }).click();
    await page.getByPlaceholder('E.g. orthography, citation, etc.').fill(topic);
    await page.getByPlaceholder('Enter your comment here').fill('The cadence example could use a figure.');
    await page.getByRole('button', { name: 'Post comment' }).click();
    await expect(
      page.getByRole('paragraph').filter({ hasText: 'The cadence example could use a figure.' })
    ).toBeVisible();

    const otherContext = await browser.newContext({ storageState: authStateOf('editor') });
    const otherPage = await newPageIn(otherContext);
    await otherPage.goto(`${docUrl(doc)}?view=comments`);
    await expect(otherPage.getByText(topic)).toBeVisible();
    await expect(
      otherPage.getByRole('paragraph').filter({ hasText: 'The cadence example could use a figure.' })
    ).toBeVisible();
    await expect(otherPage.getByText(commenter.displayName).first()).toBeVisible();
    await otherContext.close();
  });
});

test.describe('Ratings and favorites', () => {
  test('a user rates a document', async ({ page }) => {
    const editor = await apiClientFor(users.editor);
    const doc = await createPublicDocument(editor);
    await signIn(page, await createUser());

    await page.goto(docUrl(doc));
    await expect(page.getByText('(no ratings)')).toBeVisible();
    await page.locator('.DocumentPage-documentRating a').click();
    const dialog = page.getByRole('dialog', { name: 'Rating details' });
    await dialog.locator('.RatingDialog-userRating').getByRole('radio').nth(3).click();
    await expect(dialog.getByText('(1 rating)')).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).click();

    await page.reload();
    await expect(page.getByText('(1 rating)')).toBeVisible();
  });

  test('a user marks a document as favorite and finds it on the dashboard', async ({ page }) => {
    const editor = await apiClientFor(users.editor);
    const doc = await createPublicDocument(editor);
    await signIn(page, await createUser());

    await page.goto(docUrl(doc));
    // Leaving the page before the request is done would show the dashboard without the favorite
    const favoriteSaved = page.waitForResponse(
      response => response.request().method() === 'POST' && response.url().endsWith('/api/v1/users/favorites')
    );
    await clickDocumentAction(page, 'Add to favorites');
    await favoriteSaved;

    await page.goto(dashboardUrl('favorites'));
    await expect(page.getByText(doc.title)).toBeVisible();

    await page.goto(dashboardUrl('activities'));
    await expect(page.getByText('Document marked as favorite')).toBeVisible();
  });
});

test.describe('Contributions overview', () => {
  test('created documents show up on the dashboard and in recent contributions', async ({ page }) => {
    const author = await createUser({ role: 'editor' });
    const client = await apiClientFor(author);
    const doc = await createPublicDocument(client);
    await signIn(page, author);

    await page.goto(dashboardUrl('documents'));
    await expect(page.getByText(doc.title)).toBeVisible();

    await page.goto(dashboardUrl('activities'));
    await expect(page.getByText('New document created')).toBeVisible();

    await page.goto('/recent-contributions');
    await expect(page.getByText(doc.title)).toBeVisible();

    await page.goto(`/user-profile/${author._id}`);
    await expect(page.getByText(doc.title)).toBeVisible();
  });
});
