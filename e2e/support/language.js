import { expect } from './test.js';

// Switches the interface language through the header menu ("EN" → "DE - Deutsch"). The menu closes
// on blur and animates; under load the dropdown sometimes ignores the first click, a click on the
// item can be lost while the menu is closing, and right after a switch the closing menu of the
// previous switch is still on screen. So the switch is retried until the header shows the new
// language code ("DE"): open the menu only if the item is not visible, then click the item.
export async function switchLanguage(page, current, target) {
  const trigger = page.getByText(current, { exact: true }).first();
  const item = page.getByRole('menuitem', { name: target });
  const switched = page.getByText(target.split(' - ')[0], { exact: true }).first();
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
