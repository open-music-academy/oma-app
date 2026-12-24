import { uniqueSuffix } from './actors.js';
import { clickButtonWithTooltip, findButtonWithTooltip } from './components.js';
import { DEFAULT_PUBLIC_CONTEXT } from '../fixture/documents.js';
import { markdown } from '../fixture/sections.js';

// Creates a public document through the API and returns it (as the API returns it).
// Section keys and the slug are made unique, so tests can run in parallel.
export function createPublicDocument(
  client,
  {
    title = `E2E Document ${uniqueSuffix()}`,
    shortDescription = 'Created by an end-to-end test.',
    language = 'en',
    tags = ['e2e'],
    slug = null,
    sections = null,
    publicContext = {}
  } = {}
) {
  const suffix = uniqueSuffix();
  return client.post(
    '/api/v1/docs',
    {
      title,
      shortDescription,
      slug: slug ?? `e2e-${suffix}`,
      language,
      tags,
      sections: sections ?? [markdown(`doc-${suffix}`, `Text of ${title}.`)],
      roomId: null,
      publicContext: { ...DEFAULT_PUBLIC_CONTEXT, ...publicContext },
      roomContext: null
    },
    { expectedStatus: [200, 201] }
  );
}

export function createRoomDocument(
  client,
  roomId,
  { title = `E2E Room Document ${uniqueSuffix()}`, sections = null, roomContext = {} } = {}
) {
  const suffix = uniqueSuffix();
  return client.post(
    '/api/v1/docs',
    {
      title,
      shortDescription: '',
      slug: `e2e-${suffix}`,
      language: 'en',
      tags: [],
      sections: sections ?? [markdown(`doc-${suffix}`, `Text of ${title}.`)],
      roomId,
      publicContext: null,
      roomContext: { draft: false, inputSubmittingDisabled: false, ...roomContext }
    },
    { expectedStatus: [200, 201] }
  );
}

// Markdown sections with unique keys, one per text.
export function markdownSections(...texts) {
  const suffix = uniqueSuffix();
  return texts.map((text, index) => markdown(`${suffix}-${index}`, text));
}

// Replaces the sections of a document, which creates a new revision.
export function updateSections(client, documentId, sections, revisionCreatedBecause = '') {
  return client.patch(`/api/v1/docs/${documentId}/sections`, { sections, revisionCreatedBecause });
}

export function getDocumentRevisions(client, documentId) {
  return client.get(`/api/v1/docs/${documentId}/revisions`).then(result => result.documentRevisions);
}

// Section in the document page, identified by text it contains.
export function sectionWithText(page, text) {
  return page.locator('section.SectionDisplay').filter({ hasText: text });
}

export function clickSectionAction(page, section, tooltipText) {
  return clickButtonWithTooltip(page, section.locator('.SectionDisplay-toolbarButtons button'), tooltipText);
}

const documentActionButtons = page => page.getByRole('group', { name: 'Document actions' }).getByRole('button');

export function clickDocumentAction(page, tooltipText) {
  return clickButtonWithTooltip(page, documentActionButtons(page), tooltipText);
}

// Finds the document action whose tooltip has the given text (also for disabled actions, whose tooltip explains why).
export function findDocumentAction(page, tooltipText) {
  return findButtonWithTooltip(page, documentActionButtons(page), tooltipText);
}

// The move buttons have no tooltip. They are the last two buttons of the toolbar
// (the help button after them only shows up when help texts are configured, which the fixture does not do).
export function clickSectionMove(section, direction) {
  const buttons = section.locator('.SectionDisplay-toolbarButtons button');
  return (direction === 'up' ? buttons.nth(-2) : buttons.last()).click();
}

export function editModeHeader(page) {
  return page.getByRole('banner');
}

// Saves in edit mode and waits for the confirmation.
export async function saveDocumentChanges(page) {
  await editModeHeader(page).getByRole('button', { name: 'Save changes' }).click();
  await page.getByText('Your changes have been saved.').first().waitFor();
}

export async function leaveEditMode(page) {
  await editModeHeader(page).getByRole('button', { name: 'Close' }).click();
}
