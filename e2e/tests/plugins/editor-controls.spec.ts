import type { ImageContent } from '../../../src/plugins/image/image-info.tsx';
import type { Locator, Page } from '@playwright/test';
import { test, expect, authStateOf } from '../../support/test.ts';
import { findStoredContent, openPluginEditor } from '../../support/plugins.ts';
import { formItem, waitUntilSettled } from '../../support/components.ts';
import { saveDocumentChanges } from '../../support/documents.ts';

// Controls of the section editors that are operated with the pointer: image region, color swatches, whiteboard
// toolbar, drag and drop.

type Point = [x: number, y: number];

// Presses the mouse button at one place of an element and releases it at another, both in percent of its size
async function drag(page: Page, element: Locator, from: Point, to: Point) {
  await element.scrollIntoViewIfNeeded();
  const box = (await element.boundingBox())!;
  const toPage = ([x, y]: Point): Point => [box.x + (box.width * x) / 100, box.y + (box.height * y) / 100];
  await page.mouse.move(...toPage(from));
  await page.mouse.down();
  await page.mouse.move(...toPage([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]), { steps: 5 });
  await page.mouse.move(...toPage(to), { steps: 5 });
  await page.mouse.up();
}

type Region = ImageContent['clipEffect']['region'];

// Saves and waits for the stored region: the message about an earlier save can still be visible. Tolerates a
// few pixels, because it makes a difference where exactly a corner is gripped
async function saveAndExpectRegion(page: Page, documentId: string, expected: Region) {
  await saveDocumentChanges(page);
  await expect
    .poll(async () => {
      const { region } = (await findStoredContent(documentId)).clipEffect;
      return (Object.keys(expected) as (keyof Region)[]).filter(key => Math.abs(region[key] - expected[key]) > 3);
    })
    .toEqual([]);
}

test.describe('Controls in section editors', () => {
  test.use({ storageState: authStateOf('editor') });

  test('the region of an image is drawn, moved and resized', async ({ page }) => {
    const { doc, section } = await openPluginEditor(page, 'image');
    await section.getByText('clip', { exact: true }).click();
    const image = section.locator('#clipEffectImage');
    await expect(image).toBeVisible();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);

    // The region first leaves a margin of 10 percent; its corner makes it smaller
    await drag(page, image, [90, 90], [60, 50]);
    await saveAndExpectRegion(page, doc._id, { x: 10, y: 10, width: 50, height: 40 });

    await drag(page, image, [30, 25], [50, 55]);
    await saveAndExpectRegion(page, doc._id, { x: 30, y: 40, width: 50, height: 40 });

    // Not beyond the edges of the image
    await drag(page, image, [50, 55], [95, 5]);
    await saveAndExpectRegion(page, doc._id, { x: 50, y: 0, width: 50, height: 40 });

    // Outside the region, a new one begins
    await drag(page, image, [30, 90], [10, 60]);
    await saveAndExpectRegion(page, doc._id, { x: 10, y: 60, width: 20, height: 30 });
  });

  test('a color is chosen from the swatches', async ({ page }) => {
    const { doc, section } = await openPluginEditor(page, 'audio-waveform');
    await formItem(section, /^Waveform color$/)
      .getByRole('button', { name: 'Choose color' })
      .click();
    // The palette opens on click (Phase 5a fixes; on hover before); it is chosen once its opening animation is over
    const swatch = page.getByTitle('#1890ff').filter({ visible: true });
    await waitUntilSettled(swatch);
    await swatch.click();
    await expect(formItem(section, /^Waveform color$/).getByRole('button', { name: 'Choose color' })).toHaveCSS(
      'background-color',
      'rgb(24, 144, 255)'
    );
    await saveDocumentChanges(page);
    expect((await findStoredContent(doc._id)).interactivityConfig.penColor).toBe('#1890ff');
  });

  test('an ABC code without notes does not freeze the piano editor', async ({ page }) => {
    const { doc, section } = await openPluginEditor(page, 'benewagner/educandu-plugin-piano');
    await section.getByRole('button', { name: 'Add test' }).click();
    await section.getByText('Note Sequence', { exact: true }).click();
    await section.getByText('Predefined', { exact: true }).click();
    const abcInput = formItem(section, /^ABC Code$/).getByRole('textbox');
    const findStoredAbc = async () => {
      const [noteSequence] = (await findStoredContent(doc._id)).tests[0].customNoteSequences;
      return [noteSequence.abc, noteSequence.midiValueSequence];
    };

    await abcInput.fill('D E');
    await abcInput.blur();
    await saveDocumentChanges(page);
    await expect.poll(findStoredAbc).toEqual(['D E', [62, 64]]);

    // Like an empty field, it counts as the note C
    await abcInput.fill('h');
    await abcInput.blur();
    await saveDocumentChanges(page);
    await expect.poll(findStoredAbc).toEqual(['C', [60]]);
  });

  for (const { name, move } of [
    {
      name: 'with the mouse',
      async move(page: Page, handles: Locator) {
        // Both items have to be in the window: outside of it only the library's automatic scrolling would move the item
        await handles.nth(0).evaluate(handle => window.scrollBy(0, handle.getBoundingClientRect().top - 150));
        await waitUntilSettled(handles.nth(0));
        const [from, to] = [(await handles.nth(0).boundingBox())!, (await handles.nth(1).boundingBox())!];
        const x = from.x + from.width / 2;
        await page.mouse.move(x, from.y + from.height / 2);
        await page.mouse.down();
        // The library says in a live region what it has done: a button released before that would lose the move
        await page.mouse.move(x, from.y + from.height / 2 + 20, { steps: 5 });
        await expect(page.getByText('You have lifted an item in position 1')).toBeAttached();
        await page.mouse.move(x, to.y + to.height + 40, { steps: 10 });
        await expect(page.getByText(/You have moved the item from position 1\s+to position 2/)).toBeAttached();
        await page.mouse.up();
      }
    },
    {
      name: 'with the keyboard',
      async move(page: Page, handles: Locator) {
        await handles.nth(0).focus();
        await page.keyboard.press('Space');
        await page.keyboard.press('ArrowDown');
        // The list animates every move; a key that comes too early is ignored
        await page.waitForTimeout(500);
        await page.keyboard.press('Space');
      }
    }
  ]) {
    test(`items are put in another order ${name}`, async ({ page }) => {
      const { doc, section } = await openPluginEditor(page, 'quick-tester');
      const original = (await findStoredContent(doc._id)).tests.map((item: { key: string }) => item.key);
      // The item panels' headers ("Test 1", …) are drag handles of @hello-pangea/dnd, which marks them (the section is
      // one too)
      const handles = section.locator('[data-rfd-drag-handle-draggable-id]').filter({ hasText: /^Test \d+$/ });
      await expect(handles).toHaveCount(original.length);
      await handles.nth(0).scrollIntoViewIfNeeded();

      await move(page, handles);

      await expect(page.getByText('There are unsaved changes')).toBeVisible();
      await saveDocumentChanges(page);
      const changed = (await findStoredContent(doc._id)).tests.map((item: { key: string }) => item.key);
      expect(changed).toEqual([original[1], original[0]]);
    });
  }
});
