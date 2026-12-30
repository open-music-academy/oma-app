import type { Page } from '@playwright/test';
import { expect } from './test.ts';

// Switches the interface language through the header menu ("EN" → "DE - Deutsch"). The menu closes
// on blur and animates; under load the dropdown sometimes ignores the first click, a click on the
// item can be lost while the menu is closing, and right after a switch the closing menu of the
// previous switch is still on screen. So the switch is retried until the header shows the new
// language code ("DE"): open the menu only if the item is not visible, then click the item.
//
// Before that, the page's requests have to be finished: the server sets the language cookie again with every
// response, so a response that was requested before the switch and arrives after it brings the old language
// back (app bug B-011 in issues.md; it made this test flaky, I-011).
export async function switchLanguage(page: Page, current: string, target: string) {
  const trigger = page.getByText(current, { exact: true }).first();
  const item = page.getByRole('menuitem', { name: target });
  const switched = page.getByText(target.split(' - ')[0], { exact: true }).first();
  await page.waitForLoadState('networkidle');
  await expect(async () => {
    if (!(await switched.isVisible())) {
      if (!(await item.isVisible())) {
        await trigger.click({ timeout: 2000 });
      }
      await item.click({ timeout: 2000 });
    }
    await expect(switched).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 20000 });
}
