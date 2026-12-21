import { test, expect, authStateOf, getFixture } from '../../support/test.js';
import { apiClientFor } from '../../support/actors.js';
import { findButtonWithTooltip, visibleTooltip } from '../../support/components.js';
import {
  clickSectionMove,
  createPublicDocument,
  editModeHeader,
  findDocumentAction,
  markdownSections,
  sectionWithText
} from '../../support/documents.js';
import { docEditUrl, docUrl } from '../../support/urls.js';

// Behavior of tooltips that must stay the same when the component library changes (D-054).

const { documents, users } = getFixture();

test.use({ storageState: authStateOf('user') });

test.describe('Tooltip', () => {
  test('shows while the pointer is over its button', async ({ page }) => {
    await page.goto(docUrl(documents.harmony));
    const button = await findDocumentAction(page, 'Show version history');
    const tooltip = visibleTooltip(page, 'Show version history');
    await expect(tooltip).toBeVisible();

    await page.getByRole('contentinfo').hover();
    await expect(tooltip).toBeHidden();

    await button.hover();
    await expect(tooltip).toBeVisible();
  });

  // A dialog gives the focus back to the button that opened it when it closes. The tooltip of that button
  // must not open then (it stayed open until something else took the focus), but it does for the keyboard.
  test.describe('on a button that opens a dialog', () => {
    test.use({ storageState: authStateOf('editor') });

    test('does not open when the dialog gives the focus back', async ({ page }) => {
      const doc = await createPublicDocument(await apiClientFor(users.editor), {
        sections: markdownSections('Section Alpha', 'Section Beta')
      });
      await page.goto(docEditUrl(doc));
      await clickSectionMove(sectionWithText(page, 'Section Beta'), 'up');
      const button = await findButtonWithTooltip(
        page,
        editModeHeader(page).getByRole('button'),
        'Save changes (extended)'
      );
      const tooltip = visibleTooltip(page, 'Save changes (extended)');

      await button.click();
      const dialog = page.getByRole('dialog', { name: 'Save changes (extended)' });
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog).toBeHidden();
      await expect(button).toBeFocused();
      await editModeHeader(page).getByText('Edit document').hover();
      await expect(tooltip).toBeHidden();

      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      await expect(button).toBeFocused();
      await expect(tooltip).toBeVisible();
    });
  });
});
