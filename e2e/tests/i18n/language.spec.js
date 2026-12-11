import { switchLanguage } from '../../support/language.js';
import { test, expect } from '../../support/test.js';
import { createUser, signIn } from '../../support/actors.js';

test.describe('Interface language', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('a visitor switches to German and back', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Log in', { exact: true })).toBeVisible();

    await switchLanguage(page, 'EN', 'DE - Deutsch');
    await expect(page.getByText('Anmelden', { exact: true })).toBeVisible();
    await page.goto('/search?query=e2e');
    await expect(page.getByText('Anmelden', { exact: true })).toBeVisible();

    await switchLanguage(page, 'DE', 'EN - English');
    await expect(page.getByText('Log in', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText('Log in', { exact: true })).toBeVisible();
  });
});

test.describe('Interface language for users', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  // A fresh user, because the chosen language is stored with the user
  test('the chosen language applies to the dashboard', async ({ page }) => {
    await signIn(page, await createUser());
    await page.goto('/dashboard');
    await switchLanguage(page, 'EN', 'DE - Deutsch');
    await expect(page.getByRole('tab', { name: /Einstellungen/ })).toBeVisible();
    await switchLanguage(page, 'DE', 'EN - English');
    await expect(page.getByRole('tab', { name: /Settings/ })).toBeVisible();
  });
});
