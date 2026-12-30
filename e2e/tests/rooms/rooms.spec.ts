import type { Browser } from '@playwright/test';
import type { TestUser } from '../../fixture/types.ts';
import { test, expect, authStateOf, getFixture, newPageIn } from '../../support/test.ts';
import { waitForEmail } from '../../support/mail.ts';
import { CDN_PROXY_URL } from '../../harness/config.ts';
import { apiClientFor, createUser, signIn, uniqueSuffix } from '../../support/actors.ts';
import { addRoomMembers, createRoom, findRoomRecord } from '../../support/rooms.ts';
import { dashboardUrl, docEditUrl, docUrl, roomUrl } from '../../support/urls.ts';
import { chooseSelectOption, clickButtonWithTooltip, confirmationDialog, formItem } from '../../support/components.ts';
import {
  clickDocumentAction,
  createRoomDocument,
  findDocumentAction,
  editModeHeader,
  saveDocumentChanges
} from '../../support/documents.ts';

const { documents, rooms, roomMedia, storagePlan } = getFixture();

const FORBIDDEN_TEXT = 'Page access not allowed';

// A fresh owner with a room and optional members, so tests can change rooms without affecting each other.
async function createRoomWithMembers({ memberCount = 0, isCollaborative = false } = {}) {
  const owner = await createUser({ storagePlanId: storagePlan._id });
  const ownerClient = await apiClientFor(owner);
  const room = await createRoom(ownerClient, { isCollaborative });
  const members = [];
  for (let index = 0; index < memberCount; index += 1) {
    members.push(await createUser());
  }
  await addRoomMembers(room._id, members);
  return { owner, ownerClient, room, members };
}

async function newPageAs(browser: Browser, user: TestUser) {
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await newPageIn(context);
  await signIn(page, user);
  return page;
}

test.describe('Creating and configuring rooms', () => {
  test('a user creates a room from the dashboard', async ({ page }) => {
    const name = `E2E New Room ${uniqueSuffix()}`;
    await signIn(page, await createUser());

    await page.goto(dashboardUrl('rooms'));
    await page.getByRole('button', { name: 'Create room' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'New room' });
    await dialog.getByRole('textbox', { name: 'Name' }).fill(name);
    await dialog.getByRole('textbox', { name: /Short description/ }).fill('Room created in the UI.');
    await dialog.getByRole('button', { name: 'OK' }).click();

    await expect(page).toHaveURL(/\/rooms\/\w+/);
    await expect(page.getByText(name).first()).toBeVisible();
    await expect(page.getByText('There are no documents in this room')).toBeVisible();

    await page.goto(dashboardUrl('rooms'));
    await expect(page.getByText('Rooms that you created')).toBeVisible();
    await expect(page.getByText(name)).toBeVisible();
  });

  test('the owner changes the overview and the metadata of a room', async ({ page }) => {
    const { owner, room } = await createRoomWithMembers();
    const newName = `E2E Renamed Room ${uniqueSuffix()}`;
    await signIn(page, owner);

    await page.goto(roomUrl(room, 'settings'));
    await page.getByRole('textbox', { name: 'Overview' }).fill('## Room news\n\nThe next lesson is on Monday.');
    await page.getByRole('button', { name: 'Update' }).first().click();
    await expect.poll(async () => (await findRoomRecord(room._id))!.overview).toContain('Room news');

    await page.getByRole('textbox', { name: 'Name' }).fill(newName);
    await page.getByRole('checkbox', { name: /Collaborative mode/ }).check();
    await page.getByRole('button', { name: 'Update' }).last().click();
    await expect.poll(async () => (await findRoomRecord(room._id))!.name).toBe(newName);

    await page.goto(roomUrl(room));
    await expect(page.getByText(newName).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Room news' })).toBeVisible();
    expect(await findRoomRecord(room._id))!.toMatchObject({ name: newName, isCollaborative: true });
  });

  test('the owner deletes a room', async ({ page }) => {
    const { owner, room } = await createRoomWithMembers();
    await signIn(page, owner);

    await page.goto(roomUrl(room, 'settings'));
    await page.getByRole('button', { name: 'Delete room' }).click();
    await confirmationDialog(page)
      .getByRole('button', { name: /Yes|OK|Delete/ })
      .click();

    await expect(page).toHaveURL(/\/dashboard/);
    expect(await findRoomRecord(room._id))!.toBeNull();
  });
});

test.describe('Room membership', () => {
  test('the owner invites a user by email, who joins the room', async ({ page, browser }) => {
    const { owner, room } = await createRoomWithMembers();
    const invitee = await createUser();
    await signIn(page, owner);

    await page.goto(roomUrl(room, 'members'));
    await page.getByRole('button', { name: 'Invite members' }).click();
    const dialog = page.getByRole('dialog', { name: 'Send invitations' });
    await dialog.getByRole('textbox').fill(invitee.email);
    await dialog.getByRole('button', { name: /Send|OK|Invite/ }).click();
    await expect(page.getByText('[Pending invitation]')).toBeVisible();

    const email = await waitForEmail({ to: invitee.email, subject: /You have been invited to a room/ });
    expect(email.text).toContain(room.name);
    const invitationLink = email.text.match(/https?:\/\/\S+\/room-membership-confirmation\/\S+/)![0];

    const inviteePage = await newPageAs(browser, invitee);
    // A logged-in invitee joins right away when opening the link.
    await inviteePage.goto(new URL(invitationLink).pathname);
    await expect(inviteePage.getByText(`Congratulations! You are now a member of room ${room.name}.`)).toBeVisible();
    await inviteePage.getByRole('button', { name: 'Enter room' }).click();
    await expect(inviteePage).toHaveURL(new RegExp(`/rooms/${room._id}`));
    await expect(inviteePage.getByText(room.name).first()).toBeVisible();
    await inviteePage.context().close();

    await page.reload();
    await expect(page.getByText(invitee.displayName)).toBeVisible();
  });

  test('an invitation for someone else is rejected', async ({ page }) => {
    const { ownerClient, room } = await createRoomWithMembers();
    const invitee = await createUser();
    const otherUser = await createUser();
    await ownerClient.post('/api/v1/room-invitations', { roomId: room._id, emails: [invitee.email] });
    const email = await waitForEmail({ to: invitee.email, subject: /You have been invited to a room/ });
    const invitationLink = email.text.match(/https?:\/\/\S+\/room-membership-confirmation\/\S+/)![0];

    await signIn(page, otherUser);
    await page.goto(new URL(invitationLink).pathname);
    await expect(page.getByText('The invitation was addressed to a different user.')).toBeVisible();
  });

  test('the owner removes a member, who then loses access', async ({ page, browser }) => {
    const {
      owner,
      room,
      members: [member]
    } = await createRoomWithMembers({ memberCount: 1 });
    await signIn(page, owner);

    await page.goto(roomUrl(room, 'members'));
    const card = page.locator('.UserCard').filter({ hasText: member.displayName });
    await clickButtonWithTooltip(page, card.getByRole('button'), 'Remove member');
    await confirmationDialog(page)
      .getByRole('button', { name: /Yes|OK/ })
      .click();
    await expect(page.locator('.UserCard').filter({ hasText: member.displayName })).toHaveCount(0);

    const memberPage = await newPageAs(browser, member);
    await memberPage.goto(roomUrl(room));
    await expect(memberPage.getByText(FORBIDDEN_TEXT)).toBeVisible();
    await memberPage.context().close();
  });

  test('a member leaves a room', async ({ page }) => {
    const {
      room,
      members: [member]
    } = await createRoomWithMembers({ memberCount: 1 });
    await signIn(page, member);

    await page.goto(roomUrl(room));
    await page.getByText('Cancel room membership').click();
    await confirmationDialog(page)
      .getByRole('button', { name: /Yes|OK/ })
      .click();
    await expect(page).toHaveURL(/\/dashboard/);
    expect((await findRoomRecord(room._id))!.members).toHaveLength(0);
  });
});

test.describe('Private room content', () => {
  test('room media is served to members and refused to everyone else', async ({ browser, playwright }) => {
    const roomImageUrl = `${CDN_PROXY_URL}/room-media/${rooms.private._id}/${roomMedia.private.image.name}`;

    const memberContext = await browser.newContext({ storageState: authStateOf('memberA') });
    const memberPage = await newPageIn(memberContext);
    await memberPage.goto(docUrl(documents.roomLesson));
    const image = memberPage.locator(`img[src*="${roomMedia.private.image.name}"]`);
    await expect(image).toBeVisible();
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    expect((await memberContext.request.get(roomImageUrl)).status()).toBe(200);
    await memberContext.close();

    const outsiderContext = await browser.newContext({ storageState: authStateOf('outsider') });
    expect((await outsiderContext.request.get(roomImageUrl, { maxRedirects: 0 })).status()).toBe(403);
    await outsiderContext.close();

    // Without a session the CDN proxy redirects to the login.
    const anonymous = await playwright.request.newContext();
    expect((await anonymous.get(roomImageUrl, { maxRedirects: 0 })).status()).toBe(302);
    await anonymous.dispose();
  });

  test('outsiders cannot open room documents', async ({ browser }) => {
    const context = await browser.newContext({ storageState: authStateOf('outsider') });
    const page = await newPageIn(context);
    await page.goto(docUrl(documents.homework));
    await expect(page.getByText(FORBIDDEN_TEXT)).toBeVisible();
    await context.close();
  });

  test('drafts are only visible to the owner', async ({ browser }) => {
    const memberContext = await browser.newContext({ storageState: authStateOf('memberA') });
    const memberPage = await newPageIn(memberContext);
    await memberPage.goto(roomUrl(rooms.private));
    await expect(memberPage.getByRole('link', { name: 'E2E Room Lesson' })).toBeVisible();
    await expect(memberPage.getByRole('link', { name: 'E2E Room Draft' })).toHaveCount(0);
    await memberPage.goto(docUrl(documents.roomDraft));
    await expect(memberPage.getByText(FORBIDDEN_TEXT)).toBeVisible();
    await memberContext.close();

    const ownerContext = await browser.newContext({ storageState: authStateOf('roomOwner') });
    const ownerPage = await newPageIn(ownerContext);
    await ownerPage.goto(docUrl(documents.roomDraft));
    await expect(ownerPage.getByText(FORBIDDEN_TEXT)).toHaveCount(0);
    await expect(ownerPage.getByRole('navigation').getByRole('link', { name: rooms.private.name })).toBeVisible();
    await ownerContext.close();
  });

  test('the owner uploads an image to the room media from a room document', async ({ page }) => {
    const { owner, ownerClient, room } = await createRoomWithMembers();
    const doc = await createRoomDocument(ownerClient, room._id);
    await signIn(page, owner);

    await page.goto(docEditUrl(doc));
    await page.getByRole('button', { name: 'Insert section' }).first().click();
    const addSectionDialog = page.getByRole('dialog', { name: 'Add section' });
    await addSectionDialog.getByText('Image', { exact: true }).click();
    await addSectionDialog.getByRole('button', { name: 'OK' }).click();
    const section = page.locator('section.SectionDisplay').first();
    await section.getByRole('button', { name: 'Select' }).click();

    const selector = page.locator('.ResourceSelector');
    await selector.getByRole('tab', { name: 'Room media' }).click();
    // While the room media list is loading, the dropzone ignores files (onDrop is not set), so set the
    // file again until the upload screen opens. Chromium fires no change event when an input gets the
    // same file again, so the input is cleared first.
    const fileInput = selector.locator('input[type="file"]');
    const uploadHeading = selector.getByRole('heading', { name: 'Files upload' });
    await expect(async () => {
      if (!(await uploadHeading.isVisible())) {
        await fileInput.setInputFiles([], { timeout: 2000 });
        await fileInput.setInputFiles(new URL('../../fixture/media/e2e-image.png', import.meta.url).pathname, {
          timeout: 2000
        });
      }
      await expect(uploadHeading).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 20000 });
    await selector.getByRole('button', { name: 'Start upload' }).click();
    await selector.getByRole('button', { name: 'Select' }).click();
    await expect(section.getByRole('textbox').first()).toHaveValue(
      new RegExp(`^cdn://room-media/${room._id}/e2e-image-\\w+\\.png$`)
    );
    await saveDocumentChanges(page);

    await page.goto(docUrl(doc));
    await expect
      .poll(() =>
        page
          .locator('section.SectionDisplay img')
          .first()
          .evaluate((img: HTMLImageElement) => img.naturalWidth)
      )
      .toBeGreaterThan(0);

    await page.goto(roomUrl(room, 'media'));
    await expect(page.locator('.RoomMedia-itemLink').filter({ hasText: /e2e-image-\w+\.png/ })).toBeVisible();
  });
});

test.describe('Documents in rooms', () => {
  test('the owner creates a room document', async ({ page }) => {
    const { owner, room } = await createRoomWithMembers();
    const title = `E2E Room Doc ${uniqueSuffix()}`;
    await signIn(page, owner);

    await page.goto(roomUrl(room));
    await page.getByRole('button', { name: 'Create document' }).click();
    const dialog = page.getByRole('dialog', { name: 'New document' });
    await formItem(dialog, 'Title').getByRole('textbox').fill(title);
    await dialog.getByRole('button', { name: 'Create' }).click();

    await expect(editModeHeader(page).getByText('Edit document')).toBeVisible();
    await page.getByRole('button', { name: 'Add section' }).click();
    const addSectionDialog = page.getByRole('dialog', { name: 'Add section' });
    await addSectionDialog.getByText('Markdown', { exact: true }).click();
    await addSectionDialog.getByRole('button', { name: 'OK' }).click();
    await page.locator('section.SectionDisplay').getByRole('textbox').first().fill('Only for room members.');
    await saveDocumentChanges(page);

    await page.goto(roomUrl(room));
    await expect(page.getByRole('link', { name: title })).toBeVisible();
  });

  test('members of a private room cannot edit, members of a collaborative room can', async ({ browser }) => {
    const privateRoom = await createRoomWithMembers({ memberCount: 1 });
    const privateDoc = await createRoomDocument(privateRoom.ownerClient, privateRoom.room._id);
    const memberPage = await newPageAs(browser, privateRoom.members[0]);
    await memberPage.goto(docUrl(privateDoc));
    const editAction = await findDocumentAction(memberPage, 'Editing this document is only allowed for the room owner');
    await expect(editAction).toBeDisabled();
    await memberPage.context().close();

    const collaborativeRoom = await createRoomWithMembers({ memberCount: 1, isCollaborative: true });
    const sharedDoc = await createRoomDocument(collaborativeRoom.ownerClient, collaborativeRoom.room._id);
    const collaboratorPage = await newPageAs(browser, collaborativeRoom.members[0]);
    await collaboratorPage.goto(docUrl(sharedDoc));
    await clickDocumentAction(collaboratorPage, 'Edit document');
    await expect(editModeHeader(collaboratorPage).getByRole('button', { name: 'Save changes' })).toBeVisible();
    await collaboratorPage.context().close();
  });

  test('a room document is duplicated into the public area', async ({ page }) => {
    const owner = await createUser({ role: 'editor' });
    const client = await apiClientFor(owner);
    const room = await createRoom(client);
    const doc = await createRoomDocument(client, room._id, { title: `E2E Room Original ${uniqueSuffix()}` });
    await signIn(page, owner);

    await page.goto(docUrl(doc));
    await clickDocumentAction(page, 'Duplicate document');
    const dialog = page.getByRole('dialog', { name: 'Duplicate document' });
    await chooseSelectOption(
      page,
      formItem(dialog, 'Where should the duplicated document be created?'),
      'in the public area'
    );
    await dialog.getByRole('button', { name: 'Duplicate' }).click();

    await expect(editModeHeader(page).getByText('Edit document')).toBeVisible();
    await expect(page.getByRole('navigation').getByRole('link', { name: room.name })).toHaveCount(0);
    await expect(page.getByText(`Article “${doc.title} (copy)”`)).toBeVisible();
  });
});

test.describe('Message board', () => {
  test('the owner posts a message that members see', async ({ page, browser }) => {
    const {
      owner,
      room,
      members: [member]
    } = await createRoomWithMembers({ memberCount: 1 });
    const message = `E2E message ${uniqueSuffix()}`;
    await signIn(page, owner);

    await page.goto(roomUrl(room));
    await page.getByRole('button', { name: 'Write message' }).click();
    await page.locator('.MessageBoard-postingSection textarea').first().fill(message);
    await page.getByRole('button', { name: 'Post message' }).click();
    await expect(page.getByRole('paragraph').filter({ hasText: message })).toBeVisible();

    const memberPage = await newPageAs(browser, member);
    await memberPage.goto(roomUrl(room));
    await expect(memberPage.getByText(message)).toBeVisible();
    await memberPage.context().close();
  });
});
