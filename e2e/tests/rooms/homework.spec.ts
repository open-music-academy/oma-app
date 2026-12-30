import type { SectionDefinition } from '../../fixture/types.ts';
import type { Browser, Locator, Page } from '@playwright/test';
import type { TestUser } from '../../fixture/types.ts';
import { test, expect, newPageIn } from '../../support/test.ts';
import { checkRadio, openMenus, waitUntilSettled } from '../../support/components.ts';
import { CDN_PROXY_URL } from '../../harness/config.ts';
import { CHARTS_HYDRATION_ERRORS } from '../../support/known-errors.ts';
import { mediaFile } from '../../support/media.ts';
import { signIn } from '../../support/actors.ts';
import { clickDocumentAction, markdownSections, updateSections } from '../../support/documents.ts';
import { dashboardUrl, docInputsUrl, docUrl, roomUrl } from '../../support/urls.ts';
import { createHomeworkRoom, findDocumentInputs, inputSection } from '../../support/homework.ts';

// Homework pages contain the charts plugin, which reports hydration errors (see known-errors.ts).
test.use({ allowedErrors: CHARTS_HYDRATION_ERRORS });

// Pages opened here bypass the fixture `page`, so they wait for hydration themselves.
async function newPageAs(browser: Browser, user: TestUser) {
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await newPageIn(context);
  await signIn(page, user);
  return page;
}

function uploadInput(page: Page) {
  return inputSection(page, 'Upload your analysis').locator('input[type="file"]');
}

async function submitInput(page: Page) {
  await clickDocumentAction(page, 'Inputs management');
  await page.getByRole('banner').getByRole('button', { name: 'Submit input' }).click();
  await expect(page.getByRole('banner').getByText(/Input \d+ by/)).toBeVisible();
}

// The input of the whiteboard plugin
type WhiteboardInput = { canvasData: { objects: unknown[] } };

async function fillTextAnswers(page: Page, { key, form }: { key: string; form: string }) {
  await inputSection(page, 'Name the key of the piece').getByRole('textbox').fill(key);
  await inputSection(page, 'Describe the form of the piece').getByRole('textbox').fill(form);
}

test.describe('Homework submissions', () => {
  test('a member answers with every input plugin and submits', async ({ page }) => {
    const {
      members: [member],
      doc,
      sections
    } = await createHomeworkRoom();
    await signIn(page, member);

    await page.goto(docUrl(doc));
    await fillTextAnswers(page, { key: 'C major', form: 'Binary form\nA and B' });
    await inputSection(page, 'Which chord is a dominant seventh chord?').getByText('G7', { exact: true }).click();
    const intervals = inputSection(page, 'Which intervals are perfect?');
    await intervals.getByText('Fourth', { exact: true }).click();
    await intervals.getByText('Fifth', { exact: true }).click();
    await uploadInput(page).setInputFiles(mediaFile('e2e-document.pdf'));
    await expect(inputSection(page, 'Upload your analysis').getByText('e2e-document.pdf')).toBeVisible();

    const whiteboard = inputSection(page, 'Mark the cadence in the image');
    // Second toolbar radio button: "Freedraw mode" (the first one is "Select").
    await checkRadio(whiteboard.getByRole('group', { name: 'Whiteboard tools' }).getByRole('radio').nth(1));
    const canvas = whiteboard.locator('canvas').last();
    await canvas.scrollIntoViewIfNeeded();
    const box = (await canvas.boundingBox())!;
    // Draw in the middle: the top of the canvas can sit under the sticky page header.
    const [centerX, centerY] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(centerX - 100, centerY - 40);
    await page.mouse.down();
    await page.mouse.move(centerX + 100, centerY + 40, { steps: 10 });
    await page.mouse.up();

    await inputSection(page, 'Which era do you prefer?').getByText('Classical', { exact: true }).click();

    await submitInput(page);

    const [input] = await findDocumentInputs({ documentId: doc._id, createdBy: member._id });
    const [, text, multiText, select, multiSelect, upload, board, voting] = sections;
    const answer = (section: SectionDefinition) => input.sections![section.key]!;
    expect(answer(text).data).toEqual({ value: 'C major' });
    expect(answer(multiText).data).toEqual({ value: 'Binary form\nA and B' });
    expect(answer(select).data).toEqual({ selectedValues: [select.content.items[0].key] });
    expect(answer(multiSelect).data!.selectedValues).toEqual(
      expect.arrayContaining(multiSelect.content.items.slice(0, 2).map((item: { key: string }) => item.key))
    );
    expect(answer(upload).files).toEqual([
      expect.objectContaining({
        type: 'application/pdf',
        url: expect.stringMatching(/^cdn:\/\/document-input-media\//)
      })
    ]);
    expect((answer(board).data as WhiteboardInput).canvasData.objects).toEqual([
      expect.objectContaining({ type: 'Path' })
    ]);
    expect(Object.keys(answer(voting).data!)).toHaveLength(1);
  });

  test('whiteboard objects are added, colored and deleted', async ({ page }) => {
    const {
      members: [member],
      doc,
      sections
    } = await createHomeworkRoom();
    await signIn(page, member);
    await page.goto(docUrl(doc));

    const whiteboard = inputSection(page, 'Mark the cadence in the image');
    // The mode switches (select, draw) are radio buttons; the buttons after them are text, shape and eraser
    const toolbarButtons = whiteboard.getByRole('group', { name: 'Whiteboard tools' }).getByRole('button');
    const [textButton, shapeButton, eraseButton] = [0, 1, 2].map(index => toolbarButtons.nth(index));
    const canvas = whiteboard.locator('canvas').last();
    await canvas.scrollIntoViewIfNeeded();

    // All objects are added in the middle. The color applies to the selected object and to the next ones.
    await textButton.click();
    await canvas.click();
    await whiteboard.getByRole('button', { name: 'Stroke color' }).click();
    const swatch = page.getByTitle('#1890ff').filter({ visible: true });
    await waitUntilSettled(swatch);
    await swatch.click();

    // The shape menu closes after each choice (since antd 5.2x; antd 5.21 kept it open through a stale handler)
    const menus = openMenus(page);
    for (const index of [0, 1, 2, 3, 4]) {
      await shapeButton.click();
      await menus.getByRole('menuitem').nth(index).click();
      await expect(menus).toHaveCount(0);
    }

    // The text is still selected
    await eraseButton.click();
    await submitInput(page);

    const [input] = await findDocumentInputs({ documentId: doc._id, createdBy: member._id });
    const { objects } = (input.sections![sections[6].key]!.data as WhiteboardInput).canvasData;
    const color = '#1890ff';
    expect(objects).toEqual([
      expect.objectContaining({ type: 'Line', stroke: color }),
      expect.objectContaining({ type: 'Group' }),
      expect.objectContaining({ type: 'Circle', stroke: color }),
      expect.objectContaining({ type: 'Triangle', stroke: color }),
      expect.objectContaining({ type: 'Rect', stroke: color })
    ]);
  });

  test('the owner sees all submissions, members only their own', async ({ page, browser }) => {
    const {
      owner,
      room,
      members: [memberA, memberB],
      doc
    } = await createHomeworkRoom();

    for (const [member, key] of [
      [memberA, 'D minor'],
      [memberB, 'E flat major']
    ] as const) {
      const memberPage = await newPageAs(browser, member);
      await memberPage.goto(docUrl(doc));
      await fillTextAnswers(memberPage, { key, form: 'Ternary form' });
      await submitInput(memberPage);
      await memberPage.context().close();
    }

    await signIn(page, owner);
    await page.goto(`${docUrl(doc)}?view=inputs`);
    await expect(page.getByText(memberA.displayName).first()).toBeVisible();
    await expect(page.getByText(memberB.displayName).first()).toBeVisible();

    await page.goto(roomUrl(room, 'documentInputs'));
    await expect(page.getByText(memberA.displayName).first()).toBeVisible();
    await expect(page.getByText(memberB.displayName).first()).toBeVisible();

    const [inputA] = await findDocumentInputs({ documentId: doc._id, createdBy: memberA._id });
    await page.goto(docInputsUrl(inputA._id));
    await expect(inputSection(page, 'Name the key of the piece').getByRole('textbox')).toHaveValue('D minor');

    const memberBPage = await newPageAs(browser, memberB);
    await memberBPage.goto(`${docUrl(doc)}?view=inputs`);
    await expect(memberBPage.getByText(memberA.displayName)).toHaveCount(0);
    await memberBPage.goto(docInputsUrl(inputA._id));
    await expect(memberBPage.getByText('Page access not allowed')).toBeVisible();

    await memberBPage.goto(dashboardUrl('document-inputs'));
    await expect(memberBPage.getByText('E2E Homework Task').first()).toBeVisible();
    await memberBPage.context().close();
  });

  test('the owner comments on a submitted answer and the member reads it', async ({ page, browser }) => {
    const {
      owner,
      members: [member],
      doc
    } = await createHomeworkRoom();
    const memberPage = await newPageAs(browser, member);
    await memberPage.goto(docUrl(doc));
    await fillTextAnswers(memberPage, { key: 'G major', form: 'Rondo' });
    await submitInput(memberPage);

    const [input] = await findDocumentInputs({ documentId: doc._id, createdBy: member._id });
    await signIn(page, owner);
    await page.goto(docInputsUrl(input._id));
    const keySection = inputSection(page, 'Name the key of the piece');
    await keySection.getByRole('button', { name: /Comments 0/ }).click();
    await keySection.getByRole('textbox').last().fill('Correct, well done!');
    // The comment editor's live preview renders the same paragraph while typing, so the
    // paragraph check below can pass before the comment is saved: wait for the request.
    const commentSaved = page.waitForResponse(
      response =>
        response.request().method() === 'POST'
        && /\/api\/v1\/doc-inputs\/[^/]+\/sections\/[^/]+\/comments$/.test(new URL(response.url()).pathname)
        && response.status() === 201
    );
    await keySection
      .getByRole('button', { name: /Post|Send|Save/ })
      .first()
      .click();
    await commentSaved;
    await expect(keySection.getByRole('paragraph').filter({ hasText: 'Correct, well done!' })).toBeVisible();

    await memberPage.goto(docInputsUrl(input._id));
    const memberKeySection = inputSection(memberPage, 'Name the key of the piece');
    await memberKeySection.getByRole('button', { name: /Comments 1/ }).click();
    await expect(memberKeySection.getByRole('paragraph').filter({ hasText: 'Correct, well done!' })).toBeVisible();
    await memberPage.context().close();
  });

  test('uploaded files are served to the owner and the author only', async ({ page, browser }) => {
    const {
      owner,
      members: [author, otherMember],
      doc,
      sections
    } = await createHomeworkRoom();
    const authorPage = await newPageAs(browser, author);
    await authorPage.goto(docUrl(doc));
    await uploadInput(authorPage).setInputFiles(mediaFile('e2e-image.png'));
    await submitInput(authorPage);

    const [input] = await findDocumentInputs({ documentId: doc._id, createdBy: author._id });
    const [file] = input.sections![sections[5].key].files;
    const fileUrl = file.url.replace(/^cdn:\/\//, `${CDN_PROXY_URL}/`);
    expect((await authorPage.context().request.get(fileUrl, { maxRedirects: 0 })).status()).toBe(200);
    await authorPage.context().close();

    await signIn(page, owner);
    expect((await page.context().request.get(fileUrl, { maxRedirects: 0 })).status()).toBe(200);

    const otherPage = await newPageAs(browser, otherMember);
    expect((await otherPage.context().request.get(fileUrl, { maxRedirects: 0 })).status()).toBe(403);
    await otherPage.context().close();
  });

  test('submitted input survives a change of the document', async ({ page, browser }) => {
    const {
      owner,
      ownerClient,
      members: [member],
      doc,
      sections
    } = await createHomeworkRoom();
    const memberPage = await newPageAs(browser, member);
    await memberPage.goto(docUrl(doc));
    await fillTextAnswers(memberPage, { key: 'A minor', form: 'Sonata form' });
    await submitInput(memberPage);
    await memberPage.context().close();

    await updateSections(ownerClient, doc._id, [
      ...markdownSections('A new introduction by the owner.'),
      ...sections.slice(1)
    ]);

    const [input] = await findDocumentInputs({ documentId: doc._id, createdBy: member._id });
    await signIn(page, owner);
    await page.goto(docInputsUrl(input._id));
    await expect(inputSection(page, 'Name the key of the piece').getByRole('textbox')).toHaveValue('A minor');
    await expect(inputSection(page, 'Describe the form of the piece').getByRole('textbox')).toHaveValue('Sonata form');
  });
});

test.describe('Closed homework', () => {
  test('members cannot submit when input is disabled', async ({ page }) => {
    const {
      members: [member],
      doc
    } = await createHomeworkRoom({ roomContext: { inputSubmittingDisabled: true } });
    await signIn(page, member);

    await page.goto(docUrl(doc));
    await fillTextAnswers(page, { key: 'F major', form: 'Fugue' });
    await clickDocumentAction(page, 'Inputs management');
    await expect(page.getByRole('banner').getByRole('button', { name: 'Submit input' })).toBeDisabled();
    expect(await findDocumentInputs({ documentId: doc._id })).toHaveLength(0);
  });
});
