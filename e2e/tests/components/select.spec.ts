import type { Page } from '@playwright/test';
import { test, expect, authStateOf, getFixture } from '../../support/test.ts';
import { apiClientFor } from '../../support/actors.ts';
import {
  chooseOpenSelectOption,
  openSelect,
  selectOptions,
  selectValue,
  waitUntilSettled
} from '../../support/components.ts';
import {
  createPublicDocument,
  getDocumentRevisions,
  markdownSections,
  updateSections
} from '../../support/documents.ts';
import { comparisonUrl } from '../../support/urls.ts';

// Behavior of selects that must stay the same when the component library changes (D-054). The comparison page
// has two plain selects, for the older and the newer version.

const { users } = getFixture();

test.use({ storageState: authStateOf('editor') });

async function openComparisonOfThreeVersions(page: Page) {
  const editor = await apiClientFor(users.editor);
  const doc = await createPublicDocument(editor, { sections: markdownSections('First version text') });
  await updateSections(editor, doc._id, markdownSections('Second version text'), 'Second');
  await updateSections(editor, doc._id, markdownSections('Third version text'), 'Third');
  const revisions = await getDocumentRevisions(editor, doc._id);
  await page.goto(comparisonUrl(doc._id, revisions[0]._id, revisions[2]._id));
  // Found also while open: Radix UI's Select hides everything outside its list then, its combobox included (D-064)
  const comboboxes = page.locator('.ComparisonPage-versionSelectors').getByRole('combobox', { includeHidden: true });
  return { older: comboboxes.first(), newer: comboboxes.last() };
}

test.describe('Select', () => {
  test('shows its value, marks it among the options and changes it with the pointer', async ({ page }) => {
    const { older, newer } = await openComparisonOfThreeVersions(page);
    await expect(selectValue(older)).toHaveText(/Version 1/);
    await expect(selectValue(newer)).toHaveText(/Version 3/);
    await expect(page.getByText('First version text').first()).toBeVisible();

    await openSelect(older);
    await expect(older).toHaveAttribute('aria-expanded', 'true');
    const options = await selectOptions(page);
    await expect(options).toHaveCount(3);
    await expect(options.filter({ hasText: 'Version 1' })).toHaveAttribute('aria-selected', 'true');
    await chooseOpenSelectOption(page, 'Version 2');

    await expect(older).toHaveAttribute('aria-expanded', 'false');
    await expect(selectValue(older)).toHaveText(/Version 2/);
    await expect(page.getByText('Second version text').first()).toBeVisible();
    await expect(page.getByText('First version text')).toHaveCount(0);
  });

  test('opens, moves and chooses with the keyboard, and closes with Escape', async ({ page }) => {
    const { newer } = await openComparisonOfThreeVersions(page);
    await newer.focus();
    await page.keyboard.press('ArrowDown');
    await expect(newer).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(newer).toHaveAttribute('aria-expanded', 'false');
    // Radix UI's Select moves the focus into its list and back to the combobox when it closes (D-064)
    await expect(newer).toBeFocused();
    await expect(selectValue(newer)).toHaveText(/Version 3/);

    // The open list starts at the chosen option; the arrow keys move to its neighbor.
    await page.keyboard.press('ArrowDown');
    const options = await selectOptions(page);
    // Keys pressed while the list still opens are lost (Radix UI's Select moves the focus to the chosen option then)
    await waitUntilSettled(options.first());
    const texts = await options.allTextContents();
    const current = texts.findIndex(text => text.includes('Version 3'));
    const neighbor = current > 0 ? current - 1 : current + 1;
    await page.keyboard.press(neighbor < current ? 'ArrowUp' : 'ArrowDown');
    await page.keyboard.press('Enter');

    await expect(newer).toHaveAttribute('aria-expanded', 'false');
    const expectedVersion = texts[neighbor].match(/Version \d/)![0];
    await expect(selectValue(newer)).toHaveText(new RegExp(expectedVersion));
  });
});
