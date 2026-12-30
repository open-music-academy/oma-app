import type { Locator } from '@playwright/test';
import { expect } from './test.ts';

// Opens a header dropdown menu with its trigger and clicks one of its items. The menus animate in
// and close on blur; under load a click can land on the trigger while the item is still moving, and
// the menu is closed again. So opening the menu (only if the item is not visible) and clicking the
// item are retried together.
export async function clickMenuItem(trigger: Locator, item: Locator) {
  await expect(async () => {
    if (!(await item.isVisible())) {
      await trigger.click({ timeout: 2000 });
    }
    await item.click({ timeout: 2000 });
  }).toPass({ timeout: 20000 });
}
