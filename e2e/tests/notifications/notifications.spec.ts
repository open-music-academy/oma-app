import { test, expect, getFixture } from '../../support/test.ts';
import { visibleTooltip } from '../../support/components.ts';
import { withDatabase } from '../../harness/reset.ts';
import { dashboardUrl } from '../../support/urls.ts';
import { apiClientFor, createUser, signIn, uniqueSuffix } from '../../support/actors.ts';
import { createPublicDocument, markdownSections, updateSections } from '../../support/documents.ts';

const { users } = getFixture();

// Events (like a new document revision) are turned into notifications by a background job.
// Waiting for it keeps earlier events from notifying users who start following a document later.
async function waitForDocumentEvents(documentId: string) {
  await expect
    .poll(
      () =>
        withDatabase(db =>
          db.collection('events').countDocuments({ 'params.documentId': documentId, 'processedOn': null })
        ),
      { timeout: 30_000 }
    )
    .toBe(0);
}

test.describe('Notifications', () => {
  test('a user is notified when a favorite document is edited', async ({ page }) => {
    const editor = await apiClientFor(users.editor);
    const title = `E2E Watched ${uniqueSuffix()}`;
    const doc = await createPublicDocument(editor, { title });
    await waitForDocumentEvents(doc._id);

    const follower = await createUser();
    const followerClient = await apiClientFor(follower);
    await followerClient.post('/api/v1/users/favorites', { type: 'document', id: doc._id });

    await updateSections(editor, doc._id, markdownSections('An edit the follower should hear about.'));
    await waitForDocumentEvents(doc._id);

    await signIn(page, follower);
    await expect
      .poll(
        async () => {
          await page.goto(dashboardUrl('notifications'));
          return page.getByText(title).count();
        },
        { timeout: 30_000, intervals: [1000, 2000] }
      )
      .toBeGreaterThan(0);

    const notification = page.locator('.NotificationsTab-notification').filter({ hasText: title });
    await expect(notification.getByText('Public document has been edited')).toBeVisible();
    // The tab shows a dot (no text) and explains it in a tooltip.
    await page.getByRole('tab', { name: /Notifications/ }).hover();
    await expect(visibleTooltip(page, /^You have \d+ notifications?$/)).toBeVisible();

    await notification.locator('.NotificationsTab-notificationRemoveButton').click();
    await expect(page.getByText("You don't have any notifications")).toBeVisible();
    await page.reload();
    await expect(page.getByText("You don't have any notifications")).toBeVisible();
  });

  test('edits by the user themselves do not notify them', async ({ page }) => {
    const author = await createUser({ role: 'editor' });
    const authorClient = await apiClientFor(author);
    const doc = await createPublicDocument(authorClient, { title: `E2E Own Doc ${uniqueSuffix()}` });
    await authorClient.post('/api/v1/users/favorites', { type: 'document', id: doc._id });
    await updateSections(authorClient, doc._id, markdownSections('My own edit.'));

    await waitForDocumentEvents(doc._id);

    await signIn(page, author);
    await page.goto(dashboardUrl('notifications'));
    await expect(page.getByText("You don't have any notifications")).toBeVisible();
  });
});
