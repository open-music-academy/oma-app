import { test, expect, authStateOf, getFixture } from '../support/test.ts';

test.describe('harness', () => {
  test('the home page loads for anonymous visitors', async ({ page }) => {
    const response = await page.goto('/');
    expect(response!.status()).toBe(200);
    await expect(page).toHaveTitle(/Open Music Academy/);
  });

  test.describe('logged in as the initial admin', () => {
    test.use({ storageState: authStateOf('initial-admin') });

    test('the admin page shows the admin', async ({ page }) => {
      const { initialAdmin } = getFixture().users;
      await page.goto('/admin');
      await expect(page.getByText(initialAdmin.displayName).first()).toBeVisible();
    });
  });
});
