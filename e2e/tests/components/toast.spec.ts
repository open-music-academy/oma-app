import { test, expect } from '../../support/test.ts';
import { apiClientFor, createUser, signIn } from '../../support/actors.ts';
import { createRoom } from '../../support/rooms.ts';
import { roomUrl } from '../../support/urls.ts';

// Behavior of toast messages that must stay the same when the component library changes (D-054).

test.describe('Toast', () => {
  test('a confirmation appears after saving and goes away by itself', async ({ page }) => {
    const owner = await createUser();
    const room = await createRoom(await apiClientFor(owner));
    await signIn(page, owner);

    await page.goto(roomUrl(room, 'settings'));
    await page.getByRole('textbox', { name: 'Overview' }).fill('E2E toast test');
    await page.getByRole('button', { name: 'Update' }).first().click();

    const toast = page.getByText('Your changes have been saved.');
    await expect(toast).toBeVisible();
    await expect(toast).toBeHidden({ timeout: 15_000 });
  });
});
