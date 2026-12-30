import type { Page } from '@playwright/test';
import type { PluginType } from '../fixture/plugins/types.ts';
import { expect, getFixture } from './test.ts';
import { withDatabase } from '../harness/reset.ts';
import { apiClientFor } from './actors.ts';
import { pluginSections } from '../fixture/plugins/contents.ts';
import { createPublicDocument } from './documents.ts';
import { docEditUrl } from './urls.ts';

// The section of a document made by `openPluginEditor` (the first section is a heading).
export const pluginSection = (page: Page) => page.locator('section.SectionDisplay').nth(1);

// Creates a document with a section of the plugin, opens it in edit mode and opens the section's editor.
export async function openPluginEditor(page: Page, pluginType: PluginType) {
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
export async function findStoredContent(documentId: string) {
  const doc = await withDatabase(db => db.collection('documents').findOne({ _id: documentId }));
  return doc!.sections[1].content;
}
