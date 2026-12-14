import { uniqueSuffix } from './actors.js';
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

// The section toolbar buttons and the document's action buttons only show their purpose in a
// tooltip. This hovers the buttons until the tooltip with the given text appears and returns that button.
export async function findButtonWithTooltip(page, buttons, tooltipText) {
  // Some button groups (like the document actions) only render once the page has measured its layout.
  await buttons.first().waitFor();
  const count = await buttons.count();
  for (let index = 0; index < count; index += 1) {
    const button = buttons.nth(index);
    await button.hover();
    const tooltip = page
      .locator('.ant-tooltip:not(.ant-tooltip-hidden)')
      .filter({ has: page.getByText(tooltipText, { exact: true }) });
    const hasTooltip = await tooltip
      .first()
      .waitFor({ state: 'visible', timeout: 2000 })
      .then(
        () => true,
        () => false
      );
    if (hasTooltip) {
      return button;
    }
  }
  throw new Error(`No button with tooltip "${tooltipText}"`);
}

export async function clickButtonWithTooltip(page, buttons, tooltipText) {
  const button = await findButtonWithTooltip(page, buttons, tooltipText);
  await button.click();
}

// Section in the document page, identified by text it contains.
export function sectionWithText(page, text) {
  return page.locator('section.SectionDisplay').filter({ hasText: text });
}

export function clickSectionAction(page, section, tooltipText) {
  return clickButtonWithTooltip(page, section.locator('.SectionDisplay-toolbarButtons button'), tooltipText);
}

const documentActionButtons = page => page.locator('.DocumentPage-actionsPanelWrapper .ant-float-btn');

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

// Ant Design form item by its label text (the app's forms do not link labels to inputs).
export function formItem(container, labelText) {
  return container.locator('.ant-form-item').filter({
    has: container.page().locator('.ant-form-item-label', { hasText: labelText })
  });
}

// Adds entries to an Ant Design select in "tags" mode.
export async function addTags(selectContainer, tags) {
  const input = selectContainer.getByRole('combobox');
  for (const tag of tags) {
    await input.fill(tag);
    await input.press('Enter');
  }
  await input.press('Escape');
}

// Chooses an option of an Ant Design select (the options render in a popup outside the form).
// Long option lists are virtualized, so `searchText` can be typed first to bring the option into view.
export async function chooseSelectOption(page, selectContainer, optionText, searchText = null) {
  await selectContainer.locator('.ant-select-selector').click();
  if (searchText) {
    await selectContainer.getByRole('combobox').fill(searchText);
  }
  await page
    .locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option')
    .filter({ hasText: optionText })
    .first()
    .click();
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
  await editModeHeader(page).getByRole('button', { name: 'close' }).click();
}
