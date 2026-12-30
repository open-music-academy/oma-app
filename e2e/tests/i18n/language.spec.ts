import { switchLanguage } from '../../support/language.ts';
import { test, expect } from '../../support/test.ts';
import { createUser, signIn } from '../../support/actors.ts';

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

  test('only the translations of the chosen language are loaded', async ({ page }) => {
    const translationRequests: string[] = [];
    page.on('request', request => {
      const language = /\/translations-(\w+)-/.exec(request.url())?.[1];
      language && translationRequests.push(language);
    });
    await page.goto('/');
    expect(translationRequests).toEqual(['en']);
    await switchLanguage(page, 'EN', 'DE - Deutsch');
    await expect(page.getByText('Anmelden', { exact: true })).toBeVisible();
    expect(translationRequests).toEqual(['en', 'de']);
  });

  test.describe('without the translations of the other language', () => {
    test.use({ allowedErrors: [/translations-de-/] });

    test('the language stays when the other translations cannot be loaded', async ({ page }) => {
      await page.route(/\/translations-de-/, route => route.fulfill({ status: 503 }));
      await page.goto('/');
      await page.getByText('EN', { exact: true }).first().click();
      await page.getByRole('menuitem', { name: 'DE - Deutsch' }).click();
      await expect(page.getByText(/Could not load the translations/)).toBeVisible();
      await expect(page.getByText('Log in', { exact: true })).toBeVisible();
    });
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
