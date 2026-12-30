import { test, expect, authStateOf } from '../../support/test.ts';
import { dashboardUrl } from '../../support/urls.ts';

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

  // The scroll buttons are for the pointer only (the keyboard reaches every tab with the arrow keys), so they are
  // hidden from the accessibility tree and found by their data-slot.
  test.describe('wider than the page', () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

    test('shows buttons that scroll to the hidden tabs, and the chosen tab is scrolled into view', async ({ page }) => {
      await page.goto(dashboardUrl('activities'));
      const scrollButton = (direction: 'start' | 'end') =>
        page.locator(`[data-slot="tabs-scroll-button"][data-direction="${direction}"]`);
      const settings = page.getByRole('tab', { name: 'Settings' });
      await expect(settings).not.toBeInViewport({ ratio: 1 });
      await expect(scrollButton('start')).toHaveCount(0);

      await scrollButton('end').click();
      await expect(scrollButton('start')).toBeVisible();
      // Each click scrolls by most of the strip's width, smoothly; the button goes away at the end
      await expect(async () => {
        if ((await scrollButton('end').count()) > 0) {
          await scrollButton('end').click({ timeout: 1000 });
        }
        await expect(scrollButton('end')).toHaveCount(0, { timeout: 1000 });
      }).toPass();
      await expect(settings).toBeInViewport({ ratio: 1 });

      await page.goto(dashboardUrl('settings'));
      await expect(page.getByRole('tab', { name: 'Settings' })).toBeInViewport({ ratio: 1 });
      await expect(scrollButton('start')).toBeVisible();
      await expect(scrollButton('end')).toHaveCount(0);
    });
  });
});
