import { docEditUrl } from '../../support/urls.js';
import { withDatabase } from '../../harness/reset.js';
import { apiClientFor } from '../../support/actors.js';
import { pluginSections } from '../../fixture/plugins/contents.js';
import { test, expect, authStateOf, getFixture } from '../../support/test.js';
import { formItem, waitUntilSettled } from '../../support/components.js';
import { createPublicDocument, saveDocumentChanges } from '../../support/documents.js';

// Controls of the section editors that are operated with the pointer: image region, color swatches, whiteboard
// toolbar, drag and drop.

const fixture = getFixture();

const pluginSection = page => page.locator('section.SectionDisplay').nth(1);

async function openPluginEditor(page, pluginType) {
  const editorClient = await apiClientFor(fixture.users.editor);
  const sections = pluginSections(fixture, pluginType);
  const doc = await createPublicDocument(editorClient, { title: `E2E Controls ${pluginType}`, sections });
  await page.goto(docEditUrl(doc));
  const section = pluginSection(page);
  await section.click({ modifiers: ['Alt'], position: { x: 5, y: 5 } });
  await expect(section.locator('.SectionDisplay-toolbar.is-editing')).toHaveCount(1);
  return { doc, section };
}

async function findStoredContent(documentId) {
  const doc = await withDatabase(db => db.collection('documents').findOne({ _id: documentId }));
  return doc.sections[1].content;
}

// Presses the mouse button at one place of an element and releases it at another, both in percent of its size
async function drag(page, element, from, to) {
  await element.scrollIntoViewIfNeeded();
  const box = await element.boundingBox();
  const toPage = ([x, y]) => [box.x + (box.width * x) / 100, box.y + (box.height * y) / 100];
  await page.mouse.move(...toPage(from));
  await page.mouse.down();
  await page.mouse.move(...toPage([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]), { steps: 5 });
  await page.mouse.move(...toPage(to), { steps: 5 });
  await page.mouse.up();
}

// Saves and waits for the stored region: the message about an earlier save can still be visible. Tolerates a
// few pixels, because it makes a difference where exactly a corner is gripped
async function saveAndExpectRegion(page, documentId, expected) {
  await saveDocumentChanges(page);
  await expect
    .poll(async () => {
      const { region } = (await findStoredContent(documentId)).clipEffect;
      return Object.keys(expected).filter(key => Math.abs(region[key] - expected[key]) > 3);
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
    await expect.poll(() => image.evaluate(element => element.naturalWidth)).toBeGreaterThan(0);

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
      .locator('.ColorPicker-currentColor')
      .hover();
    // While the popover opens, it moves away from the pointer and would close again
    const swatch = page.getByTitle('#1890ff').filter({ visible: true });
    await waitUntilSettled(swatch);
    await swatch.click();
    await expect(formItem(section, /^Waveform color$/).locator('.ColorPicker-currentColor')).toHaveCSS(
      'background-color',
      'rgb(24, 144, 255)'
    );
    await saveDocumentChanges(page);
    expect((await findStoredContent(doc._id)).interactivityConfig.penColor).toBe('#1890ff');
  });

  for (const { name, move } of [
    {
      name: 'with the mouse',
      async move(page, handles) {
        const [from, to] = [await handles.nth(0).boundingBox(), await handles.nth(1).boundingBox()];
        const x = from.x + from.width / 2;
        await page.mouse.move(x, from.y + from.height / 2);
        await page.mouse.down();
        await page.mouse.move(x, from.y + from.height / 2 + 20, { steps: 5 });
        await page.mouse.move(x, to.y + to.height + 40, { steps: 10 });
        await page.mouse.up();
      }
    },
    {
      name: 'with the keyboard',
      async move(page, handles) {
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
      const original = (await findStoredContent(doc._id)).tests.map(item => item.key);
      const handles = section.locator('.ItemPanel-header');
      await expect(handles).toHaveCount(original.length);
      await handles.nth(0).scrollIntoViewIfNeeded();

      await move(page, handles);

      await expect(page.getByText('There are unsaved changes')).toBeVisible();
      await saveDocumentChanges(page);
      const changed = (await findStoredContent(doc._id)).tests.map(item => item.key);
      expect(changed).toEqual([original[1], original[0]]);
    });
  }
});
