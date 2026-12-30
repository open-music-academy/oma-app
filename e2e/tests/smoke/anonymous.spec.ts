import { test, expect, getFixture } from '../../support/test.ts';
import {
  categoryUrl,
  docEditUrl,
  docUrl,
  loginRedirectPattern,
  mediaLibraryItemUrl,
  revisionUrl,
  roomUrl,
  searchUrl,
  userProfileUrl
} from '../../support/urls.ts';

const fixture = getFixture();
const { documents, rooms, categories, media, users } = fixture;

test.describe('Smoke: public pages for anonymous visitors', () => {
  test('home page shows the claim, statistics and the search', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Open Music Academy/);
    await expect(page.getByText('Open educational music resources for everyone!')).toBeVisible();
    await expect(page.getByText(/OMA currently provides \d+ documents and \d+ media resources/)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();
  });

  test('search page shows results for a term', async ({ page }) => {
    await page.goto(searchUrl('harmony'));
    await expect(page.getByRole('heading', { name: 'Search', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'E2E Basics of Harmony' })).toBeVisible();
  });

  test('public document shows its sections and category', async ({ page }) => {
    await page.goto(docUrl(documents.harmony));
    await expect(page.getByRole('heading', { name: 'Triads' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Cadences' })).toBeVisible();
    await expect(page.locator(`img[src*="${media.image.name}"]`)).toBeVisible();
    await expect(page.getByRole('link', { name: categories.theory.name }).first()).toBeVisible();
  });

  test('German document is shown', async ({ page }) => {
    await page.goto(docUrl(documents.rhythm));
    await expect(page.getByText(/Quoting: .*E2E Rhythmusübungen/)).toBeVisible();
  });

  test('archived document redirects to its replacement', async ({ page }) => {
    await page.goto(docUrl(documents.archived));
    await expect(page).toHaveURL(new RegExp(docUrl(documents.harmony)));
    await expect(page.getByRole('heading', { name: 'Triads' })).toBeVisible();
  });

  test('revision page shows the revision content', async ({ page, request }) => {
    const response = await request.get(`/api/v1/docs/${documents.harmony._id}/revisions`);
    const { documentRevisions } = await response.json();
    await page.goto(revisionUrl(documentRevisions[0]._id));
    await expect(page.getByRole('heading', { name: 'Triads' })).toBeVisible();
  });

  test('category page lists its documents', async ({ page }) => {
    await page.goto(categoryUrl(categories.theory));
    await expect(page.getByText(categories.theory.name).first()).toBeVisible();
    await expect(page.getByText('Documents in this category')).toBeVisible();
    await expect(page.getByRole('link', { name: 'E2E Basics of Harmony' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'E2E Verified Document' })).toBeVisible();
  });

  test('media library item page shows the metadata and a preview', async ({ page }) => {
    await page.goto(mediaLibraryItemUrl(media.image));
    await expect(page.getByText(media.image.description)).toBeVisible();
    await expect(page.getByText('CC0-1.0')).toBeVisible();
    await expect(page.locator(`img[src*="${media.image.name}"]`).first()).toBeVisible();
  });

  // Other tests create documents as the fixture editor; the fixture user only has its own document.
  test('user profile lists the created documents', async ({ page }) => {
    await page.goto(userProfileUrl(users.user));
    await expect(page.getByText(users.user.displayName).first()).toBeVisible();
    await expect(page.getByText('Created documents')).toBeVisible();
    await expect(page.getByText('E2E Rhythmusübungen')).toBeVisible();
  });

  test('login page shows the form', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByLabel('Email address')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Password' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Log in', exact: true })).toBeVisible();
  });

  test('register page shows the form', async ({ page }) => {
    await page.goto('/register');
    await expect(page.getByLabel('Email address')).toBeVisible();
    await expect(page.getByLabel('Display name')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create account' })).toBeVisible();
  });

  test('reset password page shows the form', async ({ page }) => {
    await page.goto('/reset-password');
    await expect(page.getByLabel('Email address')).toBeVisible();
    await expect(page.getByLabel('New password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Change password' })).toBeVisible();
  });

  test('connect external account page is shown', async ({ page }) => {
    await page.goto('/connect-external-account');
    await expect(page.getByText('Welcome (back)!')).toBeVisible();
  });

  test('unknown URL shows the not-found page', async ({ page }) => {
    await page.goto('/does-not-exist');
    await expect(page.getByText('Page not found')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Home' })).toBeVisible();
  });
});

test.describe('Smoke: protected pages redirect anonymous visitors to the login', () => {
  const protectedTargets: [name: string, getTarget: () => string][] = [
    ['dashboard', () => '/dashboard'],
    ['administration', () => '/admin'],
    ['statistics', () => '/statistics'],
    ['content management', () => '/content-management'],
    ['recent contributions', () => '/recent-contributions'],
    ['room', () => roomUrl(rooms.private)],
    ['room document', () => docUrl(documents.roomLesson)],
    ['document editor', () => docEditUrl(documents.harmony)]
  ];

  for (const [name, getTarget] of protectedTargets) {
    test(name, async ({ page }) => {
      const target = getTarget();
      await page.goto(target);
      await expect(page).toHaveURL(loginRedirectPattern(target));
      await expect(page.getByRole('button', { name: 'Log in', exact: true })).toBeVisible();
    });
  }
});
