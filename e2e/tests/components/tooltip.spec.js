import { test, expect, authStateOf, getFixture } from '../../support/test.js';
import { visibleTooltip } from '../../support/components.js';
import { findDocumentAction } from '../../support/documents.js';
import { docUrl } from '../../support/urls.js';

// Behavior of tooltips that must stay the same when the component library changes (D-054).

const { documents } = getFixture();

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
});
