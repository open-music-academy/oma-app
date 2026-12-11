import { test, expect, authStateOf } from '../../support/test.js';

async function switchLanguage(page, current, target) {
  await page.getByText(current, { exact: true }).first().click();
  await page.getByRole('menuitem', { name: target }).click();
}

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
  test.use({ storageState: authStateOf('user') });

  test('the chosen language applies to the dashboard', async ({ page }) => {
    await page.goto('/dashboard');
    await switchLanguage(page, 'EN', 'DE - Deutsch');
    await expect(page.getByRole('tab', { name: /Einstellungen/ })).toBeVisible();
    await switchLanguage(page, 'DE', 'EN - English');
    await expect(page.getByRole('tab', { name: /Settings/ })).toBeVisible();
  });
});
