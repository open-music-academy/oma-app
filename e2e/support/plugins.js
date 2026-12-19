import { expect, getFixture } from './test.js';
import { withDatabase } from '../harness/reset.js';
import { apiClientFor } from './actors.js';
import { pluginSections } from '../fixture/plugins/contents.js';
import { createPublicDocument } from './documents.js';
import { docEditUrl } from './urls.js';

// The section of a document made by `openPluginEditor` (the first section is a heading).
export const pluginSection = page => page.locator('section.SectionDisplay').nth(1);

// Creates a document with a section of the plugin, opens it in edit mode and opens the section's editor.
export async function openPluginEditor(page, pluginType) {
  const fixture = getFixture();
  const editorClient = await apiClientFor(fixture.users.editor);
  const sections = pluginSections(fixture, pluginType);
  const doc = await createPublicDocument(editorClient, { title: `E2E Controls ${pluginType}`, sections });
  await page.goto(docEditUrl(doc));
  const section = pluginSection(page);
  await section.click({ modifiers: ['Alt'], position: { x: 5, y: 5 } });
  await expect(section.locator('.SectionDisplay-toolbar.is-editing')).toHaveCount(1);
  return { doc, section };
}

// The stored content of the plugin section of a document made by `openPluginEditor`.
export async function findStoredContent(documentId) {
  const doc = await withDatabase(db => db.collection('documents').findOne({ _id: documentId }));
  return doc.sections[1].content;
}
