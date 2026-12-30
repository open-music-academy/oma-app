import type { Locator } from '@playwright/test';
import { test, expect, authStateOf } from '../../support/test.ts';
import { adminUrl } from '../../support/urls.ts';

// Behavior of tables that must stay the same when the component library changes (D-054): sorting by a column
// header, announced with `aria-sort`.

test.use({ storageState: authStateOf('admin') });

// The texts of one column of the table body, in the order shown.
async function columnTexts(table: Locator, columnIndex: number) {
  const rows = table.getByRole('row').filter({ has: table.page().getByRole('cell') });
  const texts = [];
  for (const row of await rows.all()) {
    texts.push((await row.getByRole('cell').nth(columnIndex).innerText()).trim());
  }
  return texts;
}

// The application sorts names without regard to case.
function isSorted(texts: string[], direction: 'ascending' | 'descending') {
  const keys = texts.map((text: string) => text.toLowerCase());
  return keys.every(
    (key, index: number) => index === 0 || (direction === 'ascending' ? keys[index - 1] <= key : keys[index - 1] >= key)
  );
}

test.describe('Table', () => {
  test('a column header sorts the rows ascending and then descending', async ({ page }) => {
    await page.goto(adminUrl('user-accounts'));
    const table = page.getByRole('table').first();
    const header = table.getByRole('columnheader', { name: /Display name/ });
    const columnIndex = await header.evaluate((cell: HTMLTableCellElement) => cell.cellIndex);
    await expect(table.getByRole('cell').first()).toBeVisible();

    await header.click();
    await expect(header).toHaveAttribute('aria-sort', 'ascending');
    const ascending = await columnTexts(table, columnIndex);
    expect(ascending.length).toBeGreaterThan(1);
    expect(isSorted(ascending, 'ascending')).toBe(true);

    await header.click();
    await expect(header).toHaveAttribute('aria-sort', 'descending');
    expect(isSorted(await columnTexts(table, columnIndex), 'descending')).toBe(true);
  });
});
