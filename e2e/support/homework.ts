import type { Page } from '@playwright/test';
import type { Filter } from 'mongodb';
import type { RoomContext } from '../../src/domain/schemas/document-schemas.ts';
import type { DbDocumentInput } from '../../src/domain/schemas/document-input-schemas.ts';
import { apiClientFor, createUser, uniqueSuffix } from './actors.ts';
import { getFixture } from './test.ts';
import { addRoomMembers, createRoom } from './rooms.ts';
import { createRoomDocument } from './documents.ts';
import { withDatabase } from '../harness/reset.ts';
import { chartsVoting, fileUploadField, markdown, selectField, textField, whiteboard } from '../fixture/sections.ts';

// Sections of a homework document with every input plugin. Keys and the voting ID are unique per call.
export function homeworkSections({ whiteboardImageUrl = '' } = {}) {
  const suffix = uniqueSuffix();
  return [
    markdown(`hw-intro-${suffix}`, '# Homework\n\nAnswer all questions and submit your input.'),
    textField(`hw-text-${suffix}`, 'Name the key of the piece'),
    textField(`hw-text-multi-${suffix}`, 'Describe the form of the piece', { mode: 'multiLine' }),
    selectField(`hw-select-${suffix}`, 'Which chord is a dominant seventh chord?', ['G7', 'Cmaj7', 'Am']),
    selectField(`hw-multi-select-${suffix}`, 'Which intervals are perfect?', ['Fourth', 'Fifth', 'Third'], {
      mode: 'multiSelection'
    }),
    fileUploadField(`hw-upload-${suffix}`, 'Upload your analysis'),
    whiteboard(`hw-whiteboard-${suffix}`, 'Mark the cadence in the image', whiteboardImageUrl),
    chartsVoting(`hw-voting-${suffix}`, 'Class vote', [
      { text: 'Which era do you prefer?', options: ['Baroque', 'Classical', 'Romantic'] }
    ])
  ];
}

export function findDocumentInputs(filter: Filter<DbDocumentInput>) {
  return withDatabase(db => db.collection('documentInputs').find(filter).toArray());
}

// Section of the document page by the label of its input field.
export function inputSection(page: Page, label: string) {
  return page.locator('section.SectionDisplay').filter({ hasText: label });
}

// A room with an owner (with a storage plan) and two members, and a document with every input plugin.
export async function createHomeworkRoom({ roomContext = {} }: { roomContext?: Partial<RoomContext> } = {}) {
  // Submitted files count against the storage of the room owner.
  const { storagePlan } = getFixture();
  const owner = await createUser({ storagePlanId: storagePlan._id });
  const ownerClient = await apiClientFor(owner);
  const room = await createRoom(ownerClient);
  const members = [await createUser(), await createUser()];
  await addRoomMembers(room._id, members);
  const sections = homeworkSections();
  const doc = await createRoomDocument(ownerClient, room._id, { title: 'E2E Homework Task', sections, roomContext });
  return { owner, ownerClient, room, members, doc, sections };
}
