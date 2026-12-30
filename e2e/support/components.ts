// How the tests drive the UI components: form fields, selects, tooltips, menus, collapsible panels.
//
// The application moves from Ant Design to shadcn/ui one component type at a time (Phase 5). The tests
// must pass before and after each replacement, so nothing here uses a library's class names. The helpers
// rely on what both libraries put into the accessibility tree (roles, ARIA attributes, labels), and on
// the Web Animations API instead of animation classes. If a replacement still breaks a helper, fix the
// helper here, not the tests that use it.

import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';

// A form label: a label with text that is not the label of a checkbox or radio button (those wrap their own control:
// an input in Ant Design, an element with the role checkbox or radio in Radix UI). cmdk renders an empty label of its
// own inside its comboboxes.
const CONTROL_ROLES = '@role="checkbox" or @role="radio" or @role="switch"';
const FORM_LABEL = `label[normalize-space(.) != "" and not(.//input) and not(.//*[${CONTROL_ROLES}])]`;

// The form field with the given label: the nearest element around the label that also holds something
// else (the control, its error message). In Ant Design that is the row of the form item, in shadcn/ui the
// `Field`. The application's forms do not link their labels to the inputs yet (issue I-003), so `getByLabel`
// does not work. `labelText` is matched like Playwright's `hasText` (a substring, or a RegExp).
export function formItem(container: Page | Locator, labelText: string | RegExp) {
  return container
    .locator('label:not(:has(input, [role="checkbox"], [role="radio"], [role="switch"]))', { hasText: labelText })
    .locator(`xpath=ancestor::*[*[not(descendant-or-self::${FORM_LABEL})]][1]`);
}

// Adds entries to a select that takes free text ("tags" mode).
export async function addTags(selectContainer: Locator, tags: string[]) {
  const input = selectContainer.getByRole('combobox');
  for (const tag of tags) {
    await input.fill(tag);
    await input.press('Enter');
  }
  await input.press('Escape');
}

// The options of the select (or combobox) that is open on the page. The options render in a popup outside
// the form. The open select's combobox names its list with `aria-controls`; the options are the visible
// elements with `aria-selected` next to that list. Ant Design renders its visible options without a role
// (the list it names is an empty one for screen readers), Radix UI and cmdk as `role="option"`.
//
// Radix UI's Select is modal (D-064): while its list is open, everything outside it is hidden from assistive
// technology (`aria-hidden`), its own combobox included, so the combobox is looked up with `includeHidden`.
export async function selectOptions(page: Page) {
  const combobox = page.getByRole('combobox', { expanded: true, includeHidden: true });
  await expect(combobox).toHaveCount(1);
  const listId = await combobox.getAttribute('aria-controls');
  return page.locator(`[id="${listId}"]`).locator('xpath=..').locator('[aria-selected]').filter({ visible: true });
}

// Opens a select by a click on its combobox. Ant Design draws the chosen value over its (transparent) input,
// so the click must go to whatever lies on top; Playwright would wait for the input itself to get it. A forced
// click does not wait for the element to stop moving, so wait for that first, and click again until the select
// is open (a click that lands while a dialog around it still moves is lost).
//
// A locator found by role no longer finds the combobox of Radix UI's Select once it is open (it is hidden then, see
// `selectOptions`), so the element is held by a handle while the select opens.
export async function openSelect(combobox: Locator) {
  await waitUntilSettled(combobox);
  const element = (await combobox.elementHandle())!;
  await expect(async () => {
    if ((await element.getAttribute('aria-expanded')) !== 'true') {
      await element.click({ force: true });
    }
    await expect.poll(() => element.getAttribute('aria-expanded'), { timeout: 1000 }).toBe('true');
  }).toPass();
}

// Checks a radio button by a click on what the user clicks: the label around the radio input (Ant Design hides
// the input of its button-style radios), or the radio itself where it is the button (Radix UI).
export async function checkRadio(radio: Locator) {
  await radio.locator('xpath=ancestor-or-self::*[self::label or @role="radio"][1]').click();
  await expect(radio).toBeChecked();
}

// Chooses an option of the select that is open on the page.
export async function chooseOpenSelectOption(page: Page, optionText: string | RegExp) {
  const options = await selectOptions(page);
  await options.filter({ hasText: optionText }).first().click();
}

// Opens a select by its combobox and chooses an option. Long option lists are virtualized and lists that
// search on the server only show matches, so `searchText` can be typed first to bring the option into view.
export async function chooseOption(
  page: Page,
  combobox: Locator,
  optionText: string | RegExp,
  searchText: string | null = null
) {
  await openSelect(combobox);
  if (searchText) {
    await combobox.fill(searchText);
  }
  await chooseOpenSelectOption(page, optionText);
}

// The same for a select found by a container around it (a form item, a table row).
export function chooseSelectOption(
  page: Page,
  selectContainer: Locator,
  optionText: string | RegExp,
  searchText: string | null = null
) {
  return chooseOption(page, selectContainer.getByRole('combobox').first(), optionText, searchText);
}

// The tooltip that is shown with the given text.
export function visibleTooltip(page: Page, tooltipText: string | RegExp) {
  return page.getByRole('tooltip').filter({ has: page.getByText(tooltipText, { exact: true }) });
}

// Icon buttons (the section toolbar, the document's action buttons) only show their purpose in a tooltip.
// This hovers the buttons until the tooltip with the given text appears and returns that button.
export async function findButtonWithTooltip(page: Page, buttons: Locator, tooltipText: string | RegExp) {
  // Some button groups (like the document actions) only render once the page has measured its layout.
  await buttons.first().waitFor();
  const count = await buttons.count();
  for (let index = 0; index < count; index += 1) {
    const button = buttons.nth(index);
    await button.hover();
    const hasTooltip = await visibleTooltip(page, tooltipText)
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

export async function clickButtonWithTooltip(page: Page, buttons: Locator, tooltipText: string | RegExp) {
  const button = await findButtonWithTooltip(page, buttons, tooltipText);
  await button.click();
}

// The menus (dropdown menus) that are open on the page.
export function openMenus(page: Page) {
  return page.getByRole('menu').filter({ visible: true });
}

// The content of a collapsible panel (collapse, accordion), found by its header button. Radix UI links the
// header to its content with `aria-controls`; Ant Design does not, and renders the content right after it.
export async function panelContent(header: Locator) {
  const contentId = await header.getAttribute('aria-controls');
  return contentId ? header.page().locator(`[id="${contentId}"]`) : header.locator('xpath=following-sibling::*[1]');
}

// Waits until the element and the elements around it have stopped moving: no running animations or
// transitions, and the same position and size over a few frames. Popups and panels open with an animation,
// and a click on them while it runs can be lost (a panel's buttons) or close them again (a popover that
// opens on hover moves away from the pointer).
export async function waitUntilSettled(locator: Locator) {
  await expect(locator).toBeVisible();
  await expect
    .poll(() =>
      locator.evaluate(
        element =>
          new Promise<boolean>(resolve => {
            const isAnimated = () => {
              for (let current: Element | null = element; current; current = current.parentElement) {
                if (current.getAnimations().some(animation => animation.playState === 'running')) {
                  return true;
                }
              }
              return false;
            };
            const boxOf = () => JSON.stringify(element.getBoundingClientRect());
            const before = boxOf();
            setTimeout(() => {
              requestAnimationFrame(() => {
                resolve(!isAnimated() && boxOf() === before && element.getBoundingClientRect().height > 0);
              });
            }, 100);
          })
      )
    )
    .toBe(true);
}

// The text a select shows for its value (or its placeholder). Radix UI renders it inside the combobox,
// Ant Design next to its (empty) input: the nearest element around the combobox that has text.
export function selectValue(combobox: Locator) {
  return combobox.locator('xpath=ancestor-or-self::*[normalize-space(.) != ""][1]');
}

// Chooses a day in the open date picker, by its date as `YYYY-MM-DD` (Ant Design: `title`, react-day-picker:
// `data-day`). The picker opens with an animation, during which a click is lost.
export async function chooseCalendarDay(page: Page, isoDate: string) {
  const day = page.locator(`[title="${isoDate}"], [data-day="${isoDate}"]`).filter({ visible: true }).first();
  await waitUntilSettled(day);
  await day.click();
}

// A dialog that asks for a confirmation (Ant Design's `Modal.confirm`; an alert dialog in shadcn/ui).
export function confirmationDialog(page: Page) {
  return page.getByRole('alertdialog').or(page.getByRole('dialog'));
}
