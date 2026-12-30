import { test, expect, getFixture, authStateOf } from '../../support/test.ts';
import { adminUrl, dashboardUrl, docEditUrl, docUrl, roomUrl } from '../../support/urls.ts';

const { documents, rooms, users } = getFixture();

const FORBIDDEN_TEXT = 'Page access not allowed';

test.describe('Smoke: pages for a user with the "user" role', () => {
  test.use({ storageState: authStateOf('user') });

  test('dashboard shows name and role', async ({ page }) => {
    await page.goto(dashboardUrl());
    await expect(page.getByText(users.user.displayName).first()).toBeVisible();
    await expect(page.getByText('Your role: User')).toBeVisible();
    for (const tab of ['Activities', 'Favorites', 'Rooms', 'Document inputs', 'Notifications', 'Storage', 'Settings']) {
      await expect(page.getByRole('tab', { name: tab })).toBeVisible();
    }
  });

  test('login and register pages redirect to the dashboard', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto('/register');
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('public document is shown', async ({ page }) => {
    await page.goto(docUrl(documents.harmony));
    await expect(page.getByRole('heading', { name: 'Triads' })).toBeVisible();
  });

  test('document editor of an unprotected document opens', async ({ page }) => {
    await page.goto(docEditUrl(documents.harmony));
    await expect(page.getByText(/Markdown\|Version/).first()).toBeVisible();
  });

  const forbiddenTargets: [name: string, getTarget: () => string][] = [
    ['administration', () => adminUrl()],
    ['statistics', () => '/statistics'],
    ['content management', () => '/content-management'],
    ['foreign room', () => roomUrl(rooms.private)],
    ['foreign room document', () => docUrl(documents.roomLesson)]
  ];

  for (const [name, getTarget] of forbiddenTargets) {
    test(`${name} is forbidden`, async ({ page }) => {
      await page.goto(getTarget());
      await expect(page.getByText(FORBIDDEN_TEXT)).toBeVisible();
    });
  }
});

test.describe('Smoke: room pages for members', () => {
  test.use({ storageState: authStateOf('memberA') });

  test('private room shows its documents', async ({ page }) => {
    await page.goto(roomUrl(rooms.private));
    await expect(page.getByText(rooms.private.name).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'E2E Room Lesson' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'E2E Homework' })).toBeVisible();
  });

  test('room document is shown', async ({ page }) => {
    await page.goto(docUrl(documents.roomLesson));
    await expect(page.getByRole('navigation').getByRole('link', { name: rooms.private.name })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Room lesson' })).toBeVisible();
  });

  test('collaborative room is shown', async ({ page }) => {
    await page.goto(roomUrl(rooms.collaborative));
    await expect(page.getByText(rooms.collaborative.name).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'E2E Shared Notes' })).toBeVisible();
  });
});

test.describe('Smoke: room pages for the owner', () => {
  test.use({ storageState: authStateOf('roomOwner') });

  test('private room shows all documents including drafts', async ({ page }) => {
    await page.goto(roomUrl(rooms.private));
    for (const title of ['E2E Room Lesson', 'E2E Room Draft', 'E2E Homework', 'E2E Closed Homework']) {
      await expect(page.getByRole('link', { name: title })).toBeVisible();
    }
  });

  test('room members tab lists the members', async ({ page }) => {
    await page.goto(roomUrl(rooms.private, 'members'));
    await expect(page.getByText(users.memberA.displayName).first()).toBeVisible();
    await expect(page.getByText(users.memberB.displayName).first()).toBeVisible();
  });
});

test.describe('Smoke: pages for an administrator', () => {
  test.use({ storageState: authStateOf('admin') });

  test('administration page shows the tabs', async ({ page }) => {
    await page.goto(adminUrl());
    await expect(page.getByText('Administration').first()).toBeVisible();
    for (const tab of ['Settings', 'User accounts', 'Storage plans', 'Technical maintenance']) {
      await expect(page.getByRole('tab', { name: tab })).toBeVisible();
    }
  });

  test('administration user accounts tab lists the users', async ({ page }) => {
    await page.goto(adminUrl('user-accounts'));
    await page.getByRole('tab', { name: 'User accounts' }).click();
    await expect(page.getByText(users.memberB.email).first()).toBeVisible();
  });

  test('statistics page is shown', async ({ page }) => {
    await page.goto('/statistics');
    await expect(page.getByText('Statistics').first()).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Tags' })).toBeVisible();
  });

  test('content management page lists documents', async ({ page }) => {
    await page.goto('/content-management');
    await expect(page.getByText('Content management').first()).toBeVisible();
    await page
      .getByRole('textbox', { name: 'Filter by document title or contributor display name' })
      .fill('E2E Basics of Harmony');
    await expect(page.getByRole('link', { name: 'E2E Basics of Harmony' })).toBeVisible();
  });

  test('recent contributions page is shown', async ({ page }) => {
    await page.goto('/recent-contributions');
    await expect(page.getByText('Recent contributions').first()).toBeVisible();
  });

  test('archived document is shown with the archive notice', async ({ page }) => {
    await page.goto(docUrl(documents.archived));
    await expect(page).toHaveURL(new RegExp(docUrl(documents.archived)));
    await expect(
      page.getByText('This document is archived and accessible only by users with admin or maintainer role')
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Unarchive' })).toBeVisible();
  });

  test('administrators cannot enter rooms they are not a member of', async ({ page }) => {
    await page.goto(roomUrl(rooms.private));
    await expect(page.getByText(FORBIDDEN_TEXT)).toBeVisible();
  });
});
