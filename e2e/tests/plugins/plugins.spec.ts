import type { DbDocumentSection } from '../../../src/domain/schemas/document-schemas.ts';
import type { Locator, Page } from '@playwright/test';
import type { PluginType } from '../../fixture/plugins/types.ts';
import { test, expect, authStateOf, getFixture } from '../../support/test.ts';
import { withDatabase } from '../../harness/reset.ts';
import { apiClientFor, uniqueSuffix } from '../../support/actors.ts';
import { docEditUrl, docUrl } from '../../support/urls.ts';
import { PLUGIN_TYPES, pluginSections } from '../../fixture/plugins/contents.ts';
import { formItem } from '../../support/components.ts';
import { createPublicDocument, leaveEditMode, saveDocumentChanges } from '../../support/documents.ts';

const fixture = getFixture();

// The plugin section is the second section of every plugin document (the first is a heading).
const pluginSection = (page: Page) => page.locator('section.SectionDisplay').nth(1);

const exactLabel = (label: string) => new RegExp(`^${label}$`);

// Some plugins render a text twice, once hidden (e.g. abcjs titles for screen readers).
const visibleText = (container: Locator, text: string) => container.getByText(text).filter({ visible: true }).first();

// ---- Edits: each changes one value in the section editor and describes how to verify it. ----

type Edit = {
  apply(editor: Locator, marker: string): Promise<unknown>;
  // Whether the display shows the marker
  visible: boolean;
  // Checks the stored content; without it, the content has to contain the marker
  verifyContent?(content: DbDocumentSection['content'], original: DbDocumentSection['content']): void;
  storedValue?(marker: string): string;
};

// Fills a text input or textarea of the form item with the given label.
const fillText = (label: string, { nth = 0, visible = true } = {}): Edit => ({
  async apply(editor: Locator, marker: string) {
    await formItem(editor, exactLabel(label)).nth(nth).getByRole('textbox').first().fill(marker);
    return marker;
  },
  storedValue: (marker: string) => marker,
  visible
});

// Fills the nth text box of the editor (for editors without form labels, like the table cells).
const fillNthTextbox = (nth: number): Edit => ({
  async apply(editor: Locator, marker: string) {
    await editor.getByRole('textbox').nth(nth).fill(marker);
    return marker;
  },
  storedValue: (marker: string) => marker,
  visible: true
});

// Moves a slider one step with the keyboard and checks that the stored value moved the same way.
const moveSlider = (label: string, property: string, direction: 'up' | 'down'): Edit => ({
  async apply(editor: Locator) {
    const slider = formItem(editor, exactLabel(label)).getByRole('slider');
    await slider.focus();
    await slider.press(direction === 'down' ? 'ArrowLeft' : 'ArrowRight');
  },
  verifyContent: (content, original) =>
    direction === 'down'
      ? expect(content[property]).toBeLessThan(original[property])
      : expect(content[property]).toBeGreaterThan(original[property]),
  visible: false
});

const narrowWidth = () => moveSlider('Width', 'width', 'down');

// Sets a number input.
const setNumber = (label: string, value: number): Edit => ({
  async apply(editor: Locator) {
    const input = formItem(editor, exactLabel(label)).getByRole('spinbutton');
    await input.fill(String(value));
    await input.blur();
  },
  verifyContent: content => expect(content[label.toLowerCase()]).toBe(value),
  visible: false
});

const custom = (apply: Edit['apply'], visible = true): Edit => ({
  apply,
  storedValue: (marker: string) => marker,
  visible
});

// ---- Per plugin: what the display shows, and which edit is made. ----
// `shows`: text that the display renders; `element`: a selector inside the section that must be visible.
const PLUGIN_CASES: Record<PluginType, { shows?: string; element?: string; edit: Edit }> = {
  'markdown': { shows: 'E2E Markdown Heading', edit: fillText('Text') },
  'markdown-with-image': { shows: 'E2E Text Beside Image', element: 'img', edit: fillText('Text') },
  'image': { shows: 'E2E image copyright notice', element: 'img', edit: fillText('Copyright') },
  'catalog': { shows: 'E2E Tile One', element: 'img', edit: fillText('Headline') },
  'separator': { shows: 'E2E Separator Title', edit: fillText('Title') },
  'music-accentuation': { shows: 'E2E accentuation body text.', edit: fillText('Title') },
  'audio': { shows: 'E2E audio copyright notice', edit: fillText('Copyright') },
  'video': { shows: 'E2E video copyright notice', element: 'video', edit: fillText('Copyright') },
  'table': { shows: 'Dominant', edit: fillNthTextbox(3) },
  'pdf-viewer': { shows: 'Page one of the test PDF.', edit: fillText('Caption') },
  'table-of-contents': { shows: 'E2E Plugin table-of-contents', edit: fillText('Text') },
  'matching-cards': { shows: 'E2E Do', edit: fillText('Text') },
  'diagram-net': { element: 'img', edit: narrowWidth() },
  'iframe': { element: 'iframe', edit: moveSlider('Height', 'height', 'up') },
  'abc-notation': {
    shows: 'E2E Scale',
    edit: custom(async (editor: Locator, marker: string) => {
      await formItem(editor, exactLabel('ABC code'))
        .getByRole('textbox')
        .fill(`X:1\nT:${marker}\nL:1/4\nK:C\nC E G c |]`);
    })
  },
  'music-xml-viewer': { shows: 'E2E Test Score', edit: fillText('Caption') },
  'quick-tester': { shows: 'E2E Quick Tester Teaser', edit: fillText('Teaser') },
  'ear-training': { shows: 'E2E Ear Training Title', edit: fillText('Title') },
  // Interactive mode hides the waveform image until the student reveals it.
  'audio-waveform': { shows: 'Show resolution', edit: narrowWidth() },
  'media-slideshow': { shows: 'E2E slideshow copyright notice', edit: fillText('Copyright') },
  'interactive-media': { shows: 'E2E interactive media copyright notice', edit: fillText('Copyright') },
  'multitrack-media': { shows: 'E2E Track Recorded', edit: fillText('Name') },
  'combined-multitrack-media': { shows: 'E2E combined player note', element: 'video', edit: fillText('Hint') },
  'media-analysis': { shows: 'E2E Outro', edit: fillText('Copyright') },
  'benewagner/educandu-plugin-piano': {
    element: '[data-midi-value]',
    edit: fillText('Title', { visible: false })
  },
  'benewagner/educandu-plugin-music-mapping': {
    shows: 'E2E question for fast tempo',
    edit: custom(async (editor: Locator, marker: string) => {
      // The item panels only expand through their arrow, a button named after the panel's title.
      await editor.getByRole('button', { expanded: false }).first().click();
      await formItem(editor, exactLabel('Text')).first().getByRole('textbox').fill(marker);
    })
  },
  'text-field': { shows: 'E2E Text Field Label', edit: fillText('Label') },
  'select-field': { shows: 'E2E Minor', edit: fillText('Label') },
  'file-upload-field': { shows: 'E2E File Upload Label', edit: fillText('Label') },
  'whiteboard': { shows: 'E2E Whiteboard Label', element: 'canvas', edit: fillText('Label') },
  'benewagner/educandu-plugin-list': { shows: 'E2E Composer Gamma', edit: fillText('Name') },
  'musikisum/educandu-plugin-progression-models': { element: 'svg', edit: narrowWidth() },
  'musikisum/educandu-plugin-gap-genius': { shows: 'E2E gap text', edit: fillText('Text with variables') },
  'musikisum/educandu-plugin-orchestration-assistant': { shows: 'Violin', edit: narrowWidth() },
  'musikisum/educandu-plugin-pitch-analyzer': {
    shows: 'Interval Vector',
    edit: fillText('Task description', { visible: false })
  },
  'musikisum/educandu-plugin-embedded-html': { element: 'iframe', edit: setNumber('Height', 321) },
  'musikisum/educandu-plugin-flipbook': { shows: 'E2E Flipbook Cover', edit: fillText('Title') },
  'musikisum/educandu-plugin-charts': { shows: 'E2E Chart Title', element: 'canvas', edit: fillText('Title') },
  'musikisum/educandu-plugin-mei-studio': { shows: 'E2E Test Score', element: 'svg', edit: fillText('Copyright') }
};

const shortName = (pluginType: PluginType) => pluginType.replace(/^.*\/educandu-plugin-/, '');

async function findStoredContent(documentId: string) {
  const doc = await withDatabase(db => db.collection('documents').findOne({ _id: documentId }));
  return doc!.sections[1].content;
}

test('every enabled plugin has a test case', () => {
  expect(Object.keys(PLUGIN_CASES).sort()).toEqual([...PLUGIN_TYPES].sort());
});

test.describe('Plugin display', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const pluginType of PLUGIN_TYPES) {
    const { shows, element } = PLUGIN_CASES[pluginType];
    test(`${shortName(pluginType)} renders for anonymous visitors`, async ({ page }) => {
      await page.goto(docUrl(fixture.documents[`plugin:${pluginType}`]));
      const section = pluginSection(page);
      if (shows) {
        await expect(visibleText(section, shows)).toBeVisible();
      }
      if (element) {
        await expect(section.locator(element).first()).toBeVisible();
      }
    });
  }

  test('embedded HTML runs its script inside the frame', async ({ page }) => {
    await page.goto(docUrl(fixture.documents['plugin:musikisum/educandu-plugin-embedded-html']));
    const frame = pluginSection(page).frameLocator('iframe').first();
    await expect(frame.getByText('E2E Embedded Heading')).toBeVisible();
    await frame.getByRole('button', { name: 'Count' }).click();
    await frame.getByRole('button', { name: 'Count' }).click();
    await expect(frame.locator('#e2e-embedded-count')).toHaveText('2');
  });
});

// B-016: the reveal effect covers part of the main image with the effect image, up to the start position.
test.describe('Image reveal effect', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  const startPosition = 30;

  for (const revealAction of ['switch', 'overlay']) {
    for (const orientation of ['horizontal', 'vertical']) {
      test(`shows the effect image up to the start position (${revealAction}, ${orientation})`, async ({ page }) => {
        const editorClient = await apiClientFor(fixture.users.editor);
        const sections = pluginSections(fixture, 'image');
        sections[1].content = {
          ...sections[1].content,
          effectType: 'reveal',
          revealEffect: {
            sourceUrl: fixture.media.image2.portableUrl,
            copyrightNotice: '',
            revealAction,
            startPosition,
            orientation
          }
        };
        const doc = await createPublicDocument(editorClient, {
          title: `E2E Reveal ${revealAction} ${orientation}`,
          sections
        });

        await page.goto(docUrl(doc));
        const section = pluginSection(page);
        const mainImage = section.locator(`img[src$="${fixture.media.image.name}"]`);
        await expect(mainImage).toBeVisible();
        await expect(section.locator(`img[src$="${fixture.media.image2.name}"]`)).toBeVisible();
        await mainImage.scrollIntoViewIfNeeded();

        // Which image is on top at a point along the slider's axis. clip-path also clips hit testing,
        // so the topmost element at a point is the image that is visible there.
        const imageAt = (fraction: number) =>
          mainImage.evaluate(
            (img, { fraction: f, vertical, mainName, effectName }) => {
              const box = img.getBoundingClientRect();
              // Off the axis, keep away from the handle button in the middle.
              const x = box.left + box.width * (vertical ? 0.2 : f);
              const y = box.top + box.height * (vertical ? f : 0.2);
              const src = document.elementFromPoint(x, y)?.getAttribute('src') ?? '';
              if (src.endsWith(mainName)) {
                return 'main';
              }
              return src.endsWith(effectName) ? 'effect' : `other: ${src}`;
            },
            {
              fraction,
              vertical: orientation === 'vertical',
              mainName: fixture.media.image.name,
              effectName: fixture.media.image2.name
            }
          );

        expect(await imageAt(0.15)).toBe('effect');
        expect(await imageAt(0.45)).toBe('main');
        expect(await imageAt(0.85)).toBe('main');
      });
    }
  }
});

test.describe('Plugin editing', () => {
  test.use({ storageState: authStateOf('editor') });

  for (const pluginType of PLUGIN_TYPES) {
    const { edit } = PLUGIN_CASES[pluginType];
    test(`${shortName(pluginType)} is edited and saved`, async ({ page }) => {
      const editorClient = await apiClientFor(fixture.users.editor);
      const sections = pluginSections(fixture, pluginType);
      const doc = await createPublicDocument(editorClient, { title: `E2E Edit ${shortName(pluginType)}`, sections });
      const original = sections[1].content;
      const marker = `E2E edited ${uniqueSuffix()}`;

      await page.goto(docEditUrl(doc));
      const section = pluginSection(page);
      // Alt+click opens the section editor; click the section's top left corner, away from any control.
      await section.click({ modifiers: ['Alt'], position: { x: 5, y: 5 } });
      await expect(section.locator('.SectionDisplay-toolbar.is-editing')).toHaveCount(1);
      await edit.apply(section, marker);
      await saveDocumentChanges(page);
      await leaveEditMode(page);

      if (edit.visible) {
        await expect(visibleText(pluginSection(page), marker)).toBeVisible();
      }
      const stored = await findStoredContent(doc._id);
      if (edit.verifyContent) {
        edit.verifyContent(stored, original);
      } else {
        expect(JSON.stringify(stored)).toContain(edit.storedValue!(marker));
      }

      await page.reload();
      if (edit.visible) {
        await expect(visibleText(pluginSection(page), marker)).toBeVisible();
      }
    });
  }
});
