import type { Locator } from '@playwright/test';
import { test, expect, authStateOf, getFixture } from '../../support/test.ts';
import { apiClientFor, uniqueSuffix } from '../../support/actors.ts';
import { chooseCalendarDay } from '../../support/components.ts';
import { uploadMediaLibraryItem } from '../../support/media.ts';

// Behavior of date pickers that must stay the same when the component library changes (D-054). The media
// library filters its entries by a range of creation dates and keeps the range in the address (as the local
// start of the first day and the local end of the last day, in milliseconds). Since Phase 5, step 13 the two
// ends are buttons named by their placeholders and showing the date (antd's were text fields; dates are picked,
// not typed, since then).

const { users } = getFixture();

const MEDIA_TAB_URL = '/content-management?tab=media-library';

const rangeEnd = (filter: Locator, placeholder: string) => filter.getByRole('button', { name: placeholder });

test.use({ storageState: authStateOf('editor') });

test.describe('Date picker', () => {
  test('a range of days is chosen in the calendar and filters the list', async ({ page }) => {
    const tag = `date${uniqueSuffix()}`;
    await uploadMediaLibraryItem(await apiClientFor(users.editor), 'e2e-image.svg', {
      contentType: 'image/svg+xml',
      description: 'Date filter',
      tags: [tag]
    });
    await page.goto(MEDIA_TAB_URL);
    // Days in the browser's time zone, as the application uses them (the browser runs in another time zone than
    // the tests in CI). Later days than today cannot be chosen.
    const days = await page.evaluate(() => {
      const now = new Date();
      const startOf = (year: number, month: number, day: number) => new Date(year, month, day).getTime();
      const endOf = (year: number, month: number, day: number) => new Date(year, month, day, 23, 59, 59, 999).getTime();
      const iso = (date: Date) => date.toLocaleDateString('sv-SE');
      return {
        firstOfMonth: iso(new Date(now.getFullYear(), now.getMonth(), 1)),
        today: iso(now),
        rangeStart: startOf(now.getFullYear(), now.getMonth(), 1),
        rangeEnd: endOf(now.getFullYear(), now.getMonth(), now.getDate()),
        pastStart: startOf(2020, 0, 6),
        pastEnd: endOf(2020, 0, 10)
      };
    });
    await page.getByRole('textbox', { name: 'Filter by name, tag or user' }).fill(tag);
    const row = page.getByRole('row').filter({ hasText: tag });
    await expect(row).toBeVisible();

    const filter = page.locator('.ContentManagementMediaItemsTab-filter--creationDate');
    await rangeEnd(filter, 'From date').click();
    await chooseCalendarDay(page, days.firstOfMonth);
    await chooseCalendarDay(page, days.today);

    await expect(page).toHaveURL(new RegExp(`createdFrom=${days.rangeStart}`));
    await expect(page).toHaveURL(new RegExp(`createdUntil=${days.rangeEnd}`));
    await expect(row).toBeVisible();

    // A range in the past, given in the address, is shown in the picker and hides the new entry.
    await page.goto(`${MEDIA_TAB_URL}&text=${tag}&createdFrom=${days.pastStart}&createdUntil=${days.pastEnd}`);
    await expect(rangeEnd(filter, 'From date')).toHaveText(/2020/);
    await expect(rangeEnd(filter, 'To date')).toHaveText(/2020/);
    await expect(page.getByRole('textbox', { name: 'Filter by name, tag or user' })).toHaveValue(tag);
    await expect(row).toHaveCount(0);
  });
});
