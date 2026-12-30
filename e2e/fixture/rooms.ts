import type { UserKey } from './users.ts';
import type { DbRoom } from '../../src/domain/schemas/room-schemas.ts';
import type { RoomDocumentDefinition, RoomKey, SeedContext } from './types.ts';
import { chartsVoting, fileUploadField, image, markdown, selectField, textField, whiteboard } from './sections.ts';

type RoomDefinition = {
  key: RoomKey;
  owner: UserKey;
  members: UserKey[];
  data: Pick<DbRoom, 'name' | 'slug' | 'isCollaborative' | 'shortDescription'>;
  overview: string;
};

// Rooms are created by their owner through the API; members are added directly in the database,
// because the API only knows the invitation flow (which is covered by the room tests).
export const ROOMS: RoomDefinition[] = [
  {
    key: 'private',
    owner: 'roomOwner',
    members: ['memberA', 'memberB'],
    data: {
      name: 'E2E Private Room',
      slug: 'e2e-private-room',
      isCollaborative: false,
      shortDescription: 'Room of the E2E fixture with homework.'
    },
    overview: '## Welcome\n\nThis is the overview of the E2E private room.'
  },
  {
    key: 'collaborative',
    owner: 'roomOwner',
    members: ['memberA'],
    data: {
      name: 'E2E Collaborative Room',
      slug: 'e2e-collaborative-room',
      isCollaborative: true,
      shortDescription: 'Room of the E2E fixture where members edit documents together.'
    },
    overview: ''
  }
];

// Room documents. `room` is a key from ROOMS, `createdBy` a user key.
export function getRoomDocuments(ctx: SeedContext): RoomDocumentDefinition[] {
  return [
    {
      key: 'roomLesson',
      room: 'private',
      createdBy: 'roomOwner',
      roomContext: { draft: false, inputSubmittingDisabled: false },
      data: {
        title: 'E2E Room Lesson',
        shortDescription: 'A published lesson in the private room.',
        slug: 'e2e-room-lesson',
        language: 'en',
        tags: ['e2e', 'e2e-fixture', 'room'],
        sections: [
          markdown('room-lesson-intro', '# Room lesson\n\nOnly members of the room can read this.'),
          image('room-lesson-image', ctx.roomMedia.private.image.portableUrl, {
            copyrightNotice: 'E2E room image, CC0'
          })
        ]
      }
    },
    {
      key: 'roomDraft',
      room: 'private',
      createdBy: 'roomOwner',
      roomContext: { draft: true, inputSubmittingDisabled: false },
      data: {
        title: 'E2E Room Draft',
        shortDescription: 'A draft that only the room owner sees.',
        slug: 'e2e-room-draft',
        language: 'en',
        tags: ['e2e', 'e2e-fixture', 'room', 'draft'],
        sections: [markdown('room-draft-intro', 'This draft is not visible to members yet.')]
      }
    },
    {
      key: 'homework',
      room: 'private',
      createdBy: 'roomOwner',
      roomContext: { draft: false, inputSubmittingDisabled: false },
      data: {
        title: 'E2E Homework',
        shortDescription: 'Homework with all input plugins.',
        slug: 'e2e-homework',
        language: 'en',
        tags: ['e2e', 'e2e-fixture', 'room', 'homework'],
        sections: [
          markdown('homework-intro', '# Homework\n\nAnswer all questions and submit your input.'),
          textField('homework-text', 'Name the key of the piece'),
          textField('homework-text-multi', 'Describe the form of the piece', { mode: 'multiLine' }),
          selectField('homework-select', 'Which chord is a dominant seventh chord?', ['G7', 'Cmaj7', 'Am']),
          selectField('homework-multi-select', 'Which intervals are perfect?', ['Fourth', 'Fifth', 'Third'], {
            mode: 'multiSelection'
          }),
          fileUploadField('homework-upload', 'Upload your analysis'),
          whiteboard('homework-whiteboard', 'Mark the cadence in the image', ctx.roomMedia.private.image.portableUrl),
          chartsVoting('homework-voting', 'Class vote', [
            { text: 'Which era do you prefer?', options: ['Baroque', 'Classical', 'Romantic'] }
          ])
        ]
      }
    },
    {
      key: 'homeworkClosed',
      room: 'private',
      createdBy: 'roomOwner',
      roomContext: { draft: false, inputSubmittingDisabled: true },
      data: {
        title: 'E2E Closed Homework',
        shortDescription: 'Homework that no longer accepts submissions.',
        slug: 'e2e-closed-homework',
        language: 'en',
        tags: ['e2e', 'e2e-fixture', 'room', 'homework'],
        sections: [textField('homework-closed-text', 'This question is closed')]
      }
    },
    {
      key: 'collaborativeNotes',
      room: 'collaborative',
      createdBy: 'roomOwner',
      roomContext: { draft: false, inputSubmittingDisabled: false },
      data: {
        title: 'E2E Shared Notes',
        shortDescription: 'Members of the collaborative room edit these notes.',
        slug: 'e2e-shared-notes',
        language: 'en',
        tags: ['e2e', 'e2e-fixture', 'room', 'collaborative'],
        sections: [markdown('collaborative-intro', 'Notes that every member may edit.')]
      }
    }
  ];
}
