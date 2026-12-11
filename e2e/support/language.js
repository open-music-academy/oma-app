import { expect } from './test.js';

// Switches the interface language through the header menu ("EN" → "DE - Deutsch"). Under load the
// dropdown sometimes ignores the first click, and right after a switch the closing menu of the
// previous switch is still on screen. So opening the menu and clicking the item are retried together.
export async function switchLanguage(page, current, target) {
  const trigger = page.getByText(current, { exact: true }).first();
  const item = page.getByRole('menuitem', { name: target });
  await expect(async () => {
    await trigger.click({ timeout: 2000 });
    await item.click({ timeout: 2000 });
  }).toPass({ timeout: 20000 });
}
