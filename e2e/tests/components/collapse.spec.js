import { test, expect, authStateOf } from '../../support/test.js';
import { panelContent } from '../../support/components.js';
import { adminUrl } from '../../support/urls.js';

// Behavior of collapsible panels that must stay the same when the component library changes (D-054).

test.use({ storageState: authStateOf('admin') });

test.describe('Collapse', () => {
  test('a panel header opens with the keyboard and closes with the pointer', async ({ page }) => {
    await page.goto(adminUrl('settings'));
    const header = page.getByRole('button', { name: /Global: Announcement/ });
    await expect(header).toHaveAttribute('aria-expanded', 'false');

    await header.focus();
    await page.keyboard.press('Enter');
    await expect(header).toHaveAttribute('aria-expanded', 'true');
    const content = await panelContent(header);
    await expect(content.getByRole('textbox').first()).toBeVisible();

    await header.click();
    await expect(header).toHaveAttribute('aria-expanded', 'false');
    await expect(content.getByRole('textbox').first()).toBeHidden();
  });
});
