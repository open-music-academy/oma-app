import type { Locator } from '@playwright/test';
import { test, expect, authStateOf } from '../../support/test.ts';
import { formItem } from '../../support/components.ts';

// Behavior of the text areas that grow with their content (antd's autoSize) that must stay the same when the
// component library changes (D-054). The short description of a new document is a NeverScrollingTextArea.

// offsetHeight, not the bounding box: the dialog's opening animation scales it
const heightOf = (locator: Locator) => locator.evaluate((element: HTMLElement) => element.offsetHeight);

// The height once it has stopped changing
async function settledHeightOf(locator: Locator) {
  let height = await heightOf(locator);
  await expect(async () => {
    const previous = height;
    await locator.page().waitForTimeout(300);
    height = await heightOf(locator);
    expect(height).toBe(previous);
  }).toPass();
  return height;
}

test.describe('Text area', () => {
  test.use({ storageState: authStateOf('editor') });

  test('grows with its lines and shrinks again when they are deleted', async ({ page }) => {
    await page.goto('/content-management');
    await page.getByRole('button', { name: 'Create' }).click();
    const dialog = page.getByRole('dialog', { name: 'New document' });
    const textArea = formItem(dialog, 'Short description').getByRole('textbox');
    await textArea.fill('One');
    const oneLineHeight = await settledHeightOf(textArea);

    await textArea.fill('One\nTwo\nThree\nFour\nFive\nSix\nSeven');
    expect(await settledHeightOf(textArea)).toBeGreaterThan(oneLineHeight + 50);

    // The box's height transition kept the measured height, so that the field never shrank (Phase 5a fixes)
    await textArea.fill('One');
    expect(await settledHeightOf(textArea)).toBe(oneLineHeight);
  });
});
