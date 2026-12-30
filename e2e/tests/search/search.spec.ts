import type { Page } from '@playwright/test';
import { test, expect, getFixture } from '../../support/test.ts';
import { chooseOpenSelectOption } from '../../support/components.ts';
import { apiClientFor, uniqueSuffix } from '../../support/actors.ts';
import { createPublicDocument } from '../../support/documents.ts';
import { docUrl, searchUrl } from '../../support/urls.ts';

const { documents, media, users } = getFixture();

const resultRows = (page: Page) => page.getByRole('table').getByRole('rowgroup').last().getByRole('row');
const resultTitles = (page: Page) =>
  resultRows(page)
    .getByRole('link')
    .filter({ hasNotText: /^E2E (Editor|Maintainer|User)$/ })
    .allInnerTexts();
const nothingFound = (page: Page) => page.getByText('Nothing found. Typo?');

test.describe('Document search', () => {
  // The search matches tags only (documents and media store their tags as search tokens), not words of the title.
  test('a new document is found right away by its tag from the header search', async ({ page }) => {
    const word = `zebra${uniqueSuffix()}`;
    const editor = await apiClientFor(users.editor);
    await createPublicDocument(editor, { title: `E2E Search ${word}`, tags: ['e2e', word] });

    await page.goto(docUrl(documents.harmony));
    // The search field of the header is collapsed until its search bar is clicked.
    await page.locator('.NavigationDesktop-searchBar').click();
    const headerSearch = page.getByRole('banner').getByRole('textbox', { name: 'Search terms' });
    await headerSearch.fill(word);
    await headerSearch.press('Enter');

    await expect(page).toHaveURL(new RegExp(`/search\\?query=${word}`));
    await expect(page.getByRole('link', { name: `E2E Search ${word}` })).toBeVisible();
    await expect(page.getByText('1 result found')).toBeVisible();
  });

  test('documents are found by tag and filtered by text and tag', async ({ page }) => {
    const tag = `tag${uniqueSuffix()}`;
    const editor = await apiClientFor(users.editor);
    await createPublicDocument(editor, {
      title: `E2E Tagged Alpha ${tag}`,
      tags: [tag, 'alpha'],
      shortDescription: 'First tagged document'
    });
    await createPublicDocument(editor, {
      title: `E2E Tagged Beta ${tag}`,
      tags: [tag, 'beta'],
      shortDescription: 'Second tagged document'
    });

    await page.goto(searchUrl(tag));
    await expect(page.getByText('2 results found')).toBeVisible();

    await page.getByRole('textbox', { name: 'Filter by title or description' }).fill('Second');
    await expect(page.getByText('1 result found')).toBeVisible();
    await expect(page.getByRole('link', { name: `E2E Tagged Beta ${tag}` })).toBeVisible();
    await page.getByRole('textbox', { name: 'Filter by title or description' }).fill('');

    await page.getByText('+ Add tag filter').click();
    await chooseOpenSelectOption(page, /^alpha$/);
    await expect(page.getByText('1 result found')).toBeVisible();
    await expect(page.getByRole('link', { name: `E2E Tagged Alpha ${tag}` })).toBeVisible();
  });

  test('results are sorted by title in both directions', async ({ page }) => {
    const tag = `sort${uniqueSuffix()}`;
    const editor = await apiClientFor(users.editor);
    for (const letter of ['B', 'C', 'A']) {
      await createPublicDocument(editor, { title: `E2E Sort ${letter} ${tag}`, tags: [tag] });
    }

    await page.goto(searchUrl(tag));
    await expect(page.getByText('3 results found')).toBeVisible();
    await page.getByText('Sorted by relevance').click();
    await page.getByRole('menuitem', { name: 'Title' }).click();
    await expect(page.getByText('Sorted by title')).toBeVisible();

    await expect
      .poll(() => resultTitles(page))
      .toEqual([`E2E Sort C ${tag}`, `E2E Sort B ${tag}`, `E2E Sort A ${tag}`]);
    await page.locator('.SortingSelector-direction').click();
    await expect
      .poll(() => resultTitles(page))
      .toEqual([`E2E Sort A ${tag}`, `E2E Sort B ${tag}`, `E2E Sort C ${tag}`]);
    await expect(page).toHaveURL(/sorting=title&direction=asc/);
  });

  test('title words, archived documents and room documents are not found', async ({ page }) => {
    await page.goto(searchUrl('Basics'));
    await expect(nothingFound(page)).toBeVisible();

    // All hand-written fixture documents and media carry the tag "e2e-fixture".
    await page.goto('/search?query=e2e-fixture&type=document&pageSize=100');
    await expect(page.getByRole('link', { name: 'E2E Basics of Harmony' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'E2E Archived Document' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'E2E Room Lesson' })).toHaveCount(0);

    await page.goto(searchUrl('harmony'));
    await expect(page.getByRole('link', { name: 'E2E Basics of Harmony' })).toBeVisible();
  });
});

test.describe('Media search', () => {
  test('media items are found by tag with the type filters', async ({ page }) => {
    await page.goto(searchUrl('checkerboard'));
    await expect(nothingFound(page)).toBeVisible();

    await page.getByText('image', { exact: true }).click();
    await expect(page).toHaveURL(/type=image/);
    await expect(page.getByRole('link', { name: media.image2.name })).toBeVisible();

    await page.getByText('PDF', { exact: true }).click();
    await expect(nothingFound(page)).toBeVisible();
  });

  test('each media type filter finds its fixture media', async ({ page }) => {
    const cases = [
      // WebM files count as video, also when they only contain audio.
      ['audio', 'e2e audio', [media.audio.name]],
      ['video', 'e2e', [media.video.name, media.audioWebm.name]],
      ['pdf', 'e2e pdf', [media.pdf.name]]
    ] as const;
    for (const [type, query, names] of cases) {
      await page.goto(`/search?query=${encodeURIComponent(query)}&type=${type}`);
      for (const name of names) {
        await expect(page.getByRole('link', { name })).toBeVisible();
      }
    }
  });

  test('the "any" filter finds documents and media together', async ({ page }) => {
    await page.goto('/search?query=e2e-fixture&type=any&pageSize=100');
    await expect(page.getByRole('link', { name: 'E2E Basics of Harmony' })).toBeVisible();
    await expect(page.getByRole('link', { name: media.image.name })).toBeVisible();
  });
});
