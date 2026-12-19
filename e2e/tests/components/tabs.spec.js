import { test, expect, authStateOf } from '../../support/test.js';
import { dashboardUrl } from '../../support/urls.js';

// Behavior of tabs that must stay the same when the component library changes (D-054).

test.use({ storageState: authStateOf('user') });

test.describe('Tabs', () => {
  test('a tab shows its panel, and the page keeps it in the address', async ({ page }) => {
    await page.goto(dashboardUrl('activities'));
    const activities = page.getByRole('tab', { name: 'Activities' });
    const settings = page.getByRole('tab', { name: 'Settings' });
    await expect(activities).toHaveAttribute('aria-selected', 'true');
    await expect(settings).toHaveAttribute('aria-selected', 'false');

    await settings.click();
    await expect(settings).toHaveAttribute('aria-selected', 'true');
    await expect(activities).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByRole('tabpanel', { name: 'Settings' })).toBeVisible();
    await expect(page.getByRole('tabpanel', { name: 'Activities' })).toHaveCount(0);
    await expect(page).toHaveURL(/[?&]tab=settings/);

    await page.reload();
    await expect(page.getByRole('tab', { name: 'Settings' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: 'Settings' })).toBeVisible();
  });
});
