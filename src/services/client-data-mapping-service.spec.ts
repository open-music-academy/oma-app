import type { NotificationGroup } from '../utils/notification-utils.ts';
import type { DbDocumentComment } from '../domain/schemas/document-comment-schemas.ts';
import type { SinonStub } from 'sinon';
import { type Stubbed, partial } from '../test-types.ts';
import type { Container } from '../common/di.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { DbDocument, DbDocumentSection } from '../domain/schemas/document-schemas.ts';
import type { DbRoom, DbRoomInvitation } from '../domain/schemas/room-schemas.ts';
import type { DbDocumentInput } from '../domain/schemas/document-input-schemas.ts';
import urlUtils from '../utils/url-utils.ts';
import uniqueId from '../utils/unique-id.ts';
import { assert, createSandbox } from 'sinon';
import UserStore from '../stores/user-store.ts';
import RoomStore from '../stores/room-store.ts';
import permissions from '../domain/permissions.ts';
import DocumentStore from '../stores/document-store.ts';
import ServerConfig from '../bootstrap/server-config.ts';
import MarkdownInfo from '../plugins/markdown/markdown-info.tsx';
import DocumentInputStore from '../stores/document-input-store.ts';
import ClientDataMappingService from './client-data-mapping-service.ts';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestRoom,
  destroyTestEnvironment,
  pruneTestEnvironment,
  setupTestEnvironment,
  createTestUser
} from '../test-helper.ts';
import {
  BATCH_TYPE,
  EMAIL_NOTIFICATION_FREQUENCY,
  EVENT_TYPE,
  FAVORITE_TYPE,
  ROLE,
  SEARCH_RESOURCE_TYPE,
  TASK_TYPE
} from '../domain/constants.ts';

describe('client-data-mapping-service', () => {
  const sandbox = createSandbox();
  const now = new Date();

  let documentInputStore: DocumentInputStore;
  let documentStore: DocumentStore;
  let serverConfig: ServerConfig;
  let markdownInfo: Stubbed<MarkdownInfo>;
  let userStore: Stubbed<UserStore>;
  let roomStore: RoomStore;
  let container: Container;
  let user1: DbUser;
  let user2: DbUser;
  let sut: ClientDataMappingService;

  beforeAll(async () => {
    container = await setupTestEnvironment();
    userStore = container.get(UserStore) as Stubbed<UserStore>;
    roomStore = container.get(RoomStore);
    markdownInfo = container.get(MarkdownInfo) as Stubbed<MarkdownInfo>;
    serverConfig = container.get(ServerConfig);
    documentStore = container.get(DocumentStore);
    sut = container.get(ClientDataMappingService);
    documentInputStore = container.get(DocumentInputStore);
  });

  beforeEach(async () => {
    sandbox.useFakeTimers({ now, toFake: ['Date'] });
    user1 = await createTestUser(container, { email: 'user1@test.com', displayName: 'Test user 1' });
    user2 = await createTestUser(container, { email: 'user2@test.com', displayName: 'Test user 2' });
  });

  afterEach(async () => {
    await pruneTestEnvironment(container);
    sandbox.restore();
  });

  afterAll(async () => {
    await destroyTestEnvironment(container);
  });

  describe('mapWebsitePublicUser', () => {
    let result: ReturnType<ClientDataMappingService['mapWebsitePublicUser']>;
    let viewedUser: DbUser;
    let viewingUser: DbUser | null;

    beforeEach(() => {
      viewedUser = {
        _id: 'k991UQneLdmDGrAgqR7s6q',
        displayName: 'Test user',
        passwordHash: '$2b$04$9elh9hoLz/8p8lJaqdSl5.aN2bse1lqDDKCZn2gEft3bIscnEP2Ke',
        email: 'test@test.com',
        role: 'admin',
        expiresOn: null,
        verificationCode: null,
        organization: 'Educandu',
        profileOverview: 'About Educandu test user',
        shortDescription: 'Educandu test user',
        storage: {},
        favorites: [],
        dashboardSettings: {},
        allowContactRequestEmails: true,
        accountLockedOn: null,
        accountClosedOn: null
      } as unknown as DbUser;
      sandbox.stub(urlUtils, 'getGravatarUrl').withArgs(viewedUser.email).returns('www://avatar.domain/12345');
    });

    describe('when the viewing user is annonymous', () => {
      beforeEach(() => {
        viewingUser = null;
        result = sut.mapWebsitePublicUser({ viewedUser, viewingUser });
      });

      it('should map the public user data excluding the email', () => {
        expect(result).toStrictEqual({
          _id: 'k991UQneLdmDGrAgqR7s6q',
          displayName: 'Test user',
          organization: 'Educandu',
          profileOverview: 'About Educandu test user',
          shortDescription: 'Educandu test user',
          avatarUrl: 'www://avatar.domain/12345',
          allowContactRequestEmails: true,
          accountClosedOn: null
        });
      });
    });

    describe('when the viewing user has closed their account', () => {
      const accountClosedOn = new Date();

      beforeEach(() => {
        viewingUser = { role: ROLE.user } as DbUser;
        viewedUser.accountClosedOn = accountClosedOn;

        (urlUtils.getGravatarUrl as SinonStub).withArgs(null).returns('www://avatar.domain/placeholder');
        result = sut.mapWebsitePublicUser({ viewedUser, viewingUser });
      });

      it('should map the remaining public user data excluding the avatar', () => {
        expect(result).toStrictEqual({
          _id: 'k991UQneLdmDGrAgqR7s6q',
          displayName: 'Test user',
          organization: 'Educandu',
          profileOverview: 'About Educandu test user',
          shortDescription: 'Educandu test user',
          avatarUrl: 'www://avatar.domain/placeholder',
          allowContactRequestEmails: true,
          accountClosedOn: accountClosedOn.toISOString()
        });
      });
    });

    describe(`when the viewing user does not have '${permissions.MANAGE_USERS}' permission`, () => {
      beforeEach(() => {
        viewingUser = { role: ROLE.maintainer } as DbUser;
        result = sut.mapWebsitePublicUser({ viewedUser, viewingUser });
      });

      it('should map the public user data excluding the email', () => {
        expect(result).toStrictEqual({
          _id: 'k991UQneLdmDGrAgqR7s6q',
          displayName: 'Test user',
          organization: 'Educandu',
          profileOverview: 'About Educandu test user',
          shortDescription: 'Educandu test user',
          avatarUrl: 'www://avatar.domain/12345',
          allowContactRequestEmails: true,
          accountClosedOn: null
        });
      });
    });

    describe(`when the viewing user has '${permissions.MANAGE_USERS}' permission`, () => {
      beforeEach(() => {
        viewingUser = { role: ROLE.admin } as DbUser;
        result = sut.mapWebsitePublicUser({ viewedUser, viewingUser });
      });

      it('should map the public user data including the email', () => {
        expect(result).toStrictEqual({
          _id: 'k991UQneLdmDGrAgqR7s6q',
          displayName: 'Test user',
          email: 'test@test.com',
          organization: 'Educandu',
          profileOverview: 'About Educandu test user',
          shortDescription: 'Educandu test user',
          avatarUrl: 'www://avatar.domain/12345',
          allowContactRequestEmails: true,
          accountClosedOn: null
        });
      });
    });
  });

  describe('mapWebsiteUser', () => {
    let result: ReturnType<ClientDataMappingService['mapWebsiteUser']>;
    let dbUser;
    const favoriteSetOnDate = new Date();

    beforeEach(() => {
      dbUser = {
        _id: 'k991UQneLdmDGrAgqR7s6q',
        displayName: 'Test user',
        passwordHash: '$2b$04$9elh9hoLz/8p8lJaqdSl5.aN2bse1lqDDKCZn2gEft3bIscnEP2Ke',
        email: 'test@test.com',
        role: 'admin',
        expiresOn: null,
        verificationCode: null,
        accountLockedOn: null,
        organization: 'Educandu',
        profileOverview: 'About Educandu test user',
        shortDescription: 'Educandu test user',
        storage: {
          plan: 'lkdkgfj',
          usedBytes: 0,
          reminders: [
            {
              timestamp: new Date(),
              createdBy: 'kjghdskjhgfdsf'
            }
          ]
        },
        favorites: [
          {
            type: FAVORITE_TYPE.document,
            id: '4589ct29nr76n4x9214',
            setOn: favoriteSetOnDate
          }
        ],
        dashboardSettings: {
          rooms: {
            hiddenRooms: ['r1']
          }
        },
        emailNotificationFrequency: EMAIL_NOTIFICATION_FREQUENCY.monthly,
        allowContactRequestEmails: true
      };
      result = sut.mapWebsiteUser(dbUser as unknown as DbUser);
    });

    it('should map the user from the database', () => {
      expect(result).toStrictEqual({
        _id: 'k991UQneLdmDGrAgqR7s6q',
        displayName: 'Test user',
        email: 'test@test.com',
        role: 'admin',
        organization: 'Educandu',
        profileOverview: 'About Educandu test user',
        shortDescription: 'Educandu test user',
        favorites: [
          {
            type: FAVORITE_TYPE.document,
            id: '4589ct29nr76n4x9214',
            setOn: favoriteSetOnDate.toISOString()
          }
        ],
        dashboardSettings: {
          rooms: {
            hiddenRooms: ['r1']
          }
        },
        emailNotificationFrequency: EMAIL_NOTIFICATION_FREQUENCY.monthly,
        allowContactRequestEmails: true
      });
    });
  });

  describe('mapBatches', () => {
    let result: Awaited<ReturnType<ClientDataMappingService['mapBatches']>>;
    let batches: Parameters<ClientDataMappingService['mapBatches']>[0];

    beforeEach(async () => {
      batches = [
        partial({
          createdOn: new Date(),
          completedOn: new Date(),
          createdBy: user2._id,
          batchType: BATCH_TYPE.documentRegeneration,
          batchParams: {},
          tasks: [
            {
              taskType: TASK_TYPE.documentRegeneration,
              taskParams: {},
              attempts: []
            }
          ]
        })
      ];
      result = await sut.mapBatches(batches, user1);
    });

    it('should map the batches', () => {
      expect(result).toEqual([
        {
          createdOn: batches[0].createdOn.toISOString(),
          completedOn: batches[0].completedOn!.toISOString(),
          createdBy: {
            _id: user2._id,
            displayName: user2.displayName
          },
          batchType: BATCH_TYPE.documentRegeneration,
          batchParams: {},
          tasks: [
            {
              taskType: TASK_TYPE.documentRegeneration,
              taskParams: {},
              attempts: []
            }
          ]
        }
      ]);
    });
  });

  describe('mapBatch', () => {
    let result: Awaited<ReturnType<ClientDataMappingService['mapBatch']>>;
    let batch: Parameters<ClientDataMappingService['mapBatches']>[0][number];

    describe('for batches/tasks of type `document-regeneration`', () => {
      beforeEach(async () => {
        batch = partial({
          createdOn: new Date(),
          completedOn: new Date(),
          createdBy: user1._id,
          batchType: BATCH_TYPE.documentRegeneration,
          batchParams: {},
          tasks: [
            {
              taskType: TASK_TYPE.documentRegeneration,
              taskParams: {},
              attempts: [
                {
                  startedOn: new Date(),
                  completedOn: new Date()
                }
              ]
            }
          ]
        });

        result = await sut.mapBatch(batch, user1);
      });

      it('should map the batch', () => {
        expect(result).toEqual({
          createdOn: batch.createdOn.toISOString(),
          completedOn: batch.completedOn!.toISOString(),
          createdBy: {
            _id: user1._id,
            displayName: user1.displayName
          },
          batchType: BATCH_TYPE.documentRegeneration,
          batchParams: {},
          tasks: [
            {
              taskType: TASK_TYPE.documentRegeneration,
              taskParams: {},
              attempts: [
                {
                  startedOn: batch.tasks![0].attempts[0].startedOn.toISOString(),
                  completedOn: batch.tasks![0].attempts[0].completedOn!.toISOString()
                }
              ]
            }
          ]
        });
      });
    });
  });

  describe('mapRoom', () => {
    let result: Awaited<ReturnType<ClientDataMappingService['mapRoom']>>;
    let room: DbRoom;
    let owner: DbUser;
    let member1: { _id: string; email: string; displayName: string };
    let member2: { _id: string; email: string; displayName: string };

    beforeEach(() => {
      owner = {
        _id: 'ownerId',
        email: 'owner@owner',
        displayName: 'Owner user',
        storage: { plan: 'basic', usedBytes: 20, reminders: [] }
      } as unknown as DbUser;

      member1 = {
        _id: 'member1',
        email: 'member1@test.com',
        displayName: 'Member user 1'
      };

      member2 = {
        _id: 'member2',
        email: 'member2@test.com',
        displayName: 'Member user 2'
      };

      room = {
        _id: 'roomId',
        name: 'my room',
        ownedBy: 'ownerId',
        createdOn: new Date(),
        updatedOn: new Date(),
        members: [
          {
            userId: 'member1',
            joinedOn: new Date()
          },
          {
            userId: 'member2',
            joinedOn: new Date()
          }
        ],
        messages: [
          {
            key: 'messageKey',
            text: 'message',
            emailNotification: true,
            createdOn: new Date()
          }
        ],
        documents: ['documentId1']
      } as DbRoom;

      sandbox.stub(userStore, 'getUserById').resolves(owner);
      sandbox.stub(userStore, 'getUsersByIds').resolves([member1, member2]);
      sandbox.stub(urlUtils, 'getGravatarUrl');
      (urlUtils.getGravatarUrl as SinonStub).withArgs(member1.email).returns(`www://avatar.domain/${member1.email}`);
      (urlUtils.getGravatarUrl as SinonStub).withArgs(member2.email).returns(`www://avatar.domain/${member2.email}`);
    });

    describe('when the viewingUser is the room owner', () => {
      beforeEach(async () => {
        result = await sut.mapRoom({ room, viewingUser: partial({ _id: owner._id, role: ROLE.admin }) });
      });

      it('should call getUserById with the owner id', () => {
        assert.calledWith(userStore.getUserById, 'ownerId');
      });

      it('should call getUsersById with "[member1, member2]"', () => {
        assert.calledWith(userStore.getUsersByIds, ['member1', 'member2']);
      });

      it('should return the mapped result', () => {
        expect(result).toEqual({
          ...room,
          createdOn: room.createdOn.toISOString(),
          updatedOn: room.updatedOn.toISOString(),
          ownedBy: room.ownedBy,
          owner: {
            displayName: owner.displayName,
            email: owner.email,
            _id: owner._id
          },
          members: [
            {
              userId: room.members[0].userId,
              email: member1.email,
              displayName: member1.displayName,
              joinedOn: room.members[0].joinedOn.toISOString(),
              avatarUrl: 'www://avatar.domain/member1@test.com'
            },
            {
              userId: room.members[1].userId,
              email: member2.email,
              displayName: member2.displayName,
              joinedOn: room.members[1].joinedOn.toISOString(),
              avatarUrl: 'www://avatar.domain/member2@test.com'
            }
          ],
          messages: [
            {
              key: room.messages[0].key,
              text: room.messages[0].text,
              emailNotification: room.messages[0].emailNotification,
              createdOn: room.messages[0].createdOn.toISOString()
            }
          ],
          documents: ['documentId1']
        });
      });
    });

    describe('when the viewingUser is the room owner and one member is a non existent users', () => {
      beforeEach(async () => {
        userStore.getUsersByIds.resolves([member1]);
        result = await sut.mapRoom({ room, viewingUser: partial({ _id: owner._id, role: ROLE.admin }) });
      });

      it('should call getUserById with the owner id', () => {
        assert.calledWith(userStore.getUserById, 'ownerId');
      });

      it('should call getUsersById with "[member1, member2]"', () => {
        assert.calledWith(userStore.getUsersByIds, ['member1', 'member2']);
      });

      it('should return the mapped result', () => {
        expect(result).toEqual({
          ...room,
          createdOn: room.createdOn.toISOString(),
          updatedOn: room.updatedOn.toISOString(),
          ownedBy: room.ownedBy,
          owner: {
            displayName: owner.displayName,
            email: owner.email,
            _id: owner._id
          },
          members: [
            {
              userId: room.members[0].userId,
              email: member1.email,
              displayName: member1.displayName,
              joinedOn: room.members[0].joinedOn.toISOString(),
              avatarUrl: 'www://avatar.domain/member1@test.com'
            }
          ],
          messages: [
            {
              key: room.messages[0].key,
              text: room.messages[0].text,
              emailNotification: room.messages[0].emailNotification,
              createdOn: room.messages[0].createdOn.toISOString()
            }
          ],
          documents: ['documentId1']
        });
      });
    });

    describe('when the viewingUser is not set', () => {
      beforeEach(async () => {
        result = await sut.mapRoom(partial({ room }));
      });

      it('should call getUserById with the owner id', () => {
        assert.calledWith(userStore.getUserById, 'ownerId');
      });

      it('should call getUsersById with "[member1, member2]"', () => {
        assert.calledWith(userStore.getUsersByIds, ['member1', 'member2']);
      });

      it('should return the mapped result', () => {
        expect(result).toEqual({
          ...room,
          createdOn: room.createdOn.toISOString(),
          updatedOn: room.updatedOn.toISOString(),
          ownedBy: room.ownedBy,
          owner: {
            displayName: owner.displayName,
            _id: owner._id
          },
          members: [
            {
              userId: room.members[0].userId,
              displayName: member1.displayName,
              joinedOn: room.members[0].joinedOn.toISOString(),
              avatarUrl: 'www://avatar.domain/member1@test.com'
            },
            {
              userId: room.members[1].userId,
              displayName: member2.displayName,
              joinedOn: room.members[1].joinedOn.toISOString(),
              avatarUrl: 'www://avatar.domain/member2@test.com'
            }
          ],
          messages: [
            {
              key: room.messages[0].key,
              text: room.messages[0].text,
              emailNotification: room.messages[0].emailNotification,
              createdOn: room.messages[0].createdOn.toISOString()
            }
          ],
          documents: ['documentId1']
        });
      });
    });
  });

  describe('mapRoomInvitations', () => {
    let result: Awaited<ReturnType<ClientDataMappingService['mapRoomInvitations']>>;
    let invitations: DbRoomInvitation[];

    beforeEach(async () => {
      invitations = [{ roomId: 'roomId', sentOn: new Date(), expiresOn: new Date() }] as DbRoomInvitation[];
      result = await sut.mapRoomInvitations(invitations);
    });

    it('shoult map the invitations', () => {
      expect(result).toEqual([
        {
          roomId: 'roomId',
          sentOn: invitations[0].sentOn.toISOString(),
          expiresOn: invitations[0].expiresOn.toISOString()
        }
      ]);
    });
  });

  describe('mapUserOwnRoomInvitations', () => {
    let result: Awaited<ReturnType<ClientDataMappingService['mapUserOwnRoomInvitations']>>;
    let room: DbRoom;
    let invitation: DbRoomInvitation;

    beforeEach(async () => {
      room = await createTestRoom(container, { ownedBy: user1._id });
      invitation = partial({ _id: uniqueId.create(), roomId: room._id, sentOn: new Date(), expiresOn: new Date() });

      result = await sut.mapUserOwnRoomInvitations(invitation);
    });

    it('shoult map room data into the basic invitation data', () => {
      expect(result).toEqual({
        _id: invitation._id,
        token: invitation.token,
        sentOn: invitation.sentOn.toISOString(),
        expiresOn: invitation.expiresOn.toISOString(),
        room: {
          _id: room._id,
          name: room.name,
          isCollaborative: room.isCollaborative,
          shortDescription: '',
          ownedBy: room.ownedBy,
          owner: {
            _id: user1._id,
            displayName: user1.displayName
          }
        }
      });
    });
  });

  describe('mapDocumentComment', () => {
    let result: Awaited<ReturnType<ClientDataMappingService['mapDocumentComment']>>;
    let comment: DbDocumentComment;

    beforeEach(async () => {
      comment = partial({
        documentId: uniqueId.create(),
        createdBy: user1._id,
        createdOn: new Date(),
        deletedOn: new Date(),
        deletedBy: user2._id
      });
      result = await sut.mapDocumentComment(comment);
    });

    it('should map comment data', () => {
      expect(result).toEqual({
        ...comment,
        createdBy: {
          _id: user1._id,
          displayName: user1.displayName
        },
        createdOn: comment.createdOn.toISOString(),
        deletedOn: comment.deletedOn!.toISOString(),
        deletedBy: {
          _id: user2._id,
          displayName: user2.displayName
        }
      });
    });
  });

  describe('createProposedSections', () => {
    let result: ReturnType<ClientDataMappingService['createProposedSections']>;
    let targetRoomId: string;
    let testSection: DbDocumentSection;
    let testDocument: DbDocument;

    beforeEach(() => {
      targetRoomId = uniqueId.create();

      testSection = {
        key: uniqueId.create(),
        revision: uniqueId.create(),
        deletedOn: null,
        deletedBy: null,
        deletedBecause: null,
        type: 'markdown',
        content: { ...markdownInfo.getDefaultContent(), text: 'original' }
      };

      testDocument = partial({
        _id: uniqueId.create(),
        roomId: uniqueId.create(),
        sections: [testSection]
      });
    });

    describe('when called with a document that has a valid section', () => {
      let redactedContent: ReturnType<MarkdownInfo['getDefaultContent']>;
      beforeEach(() => {
        redactedContent = { ...markdownInfo.getDefaultContent(), text: 'redacted' };
        sandbox.stub(markdownInfo, 'redactContent').withArgs(testSection.content).returns(redactedContent);
        result = sut.createProposedSections(testDocument, targetRoomId);
      });
      it('returns an array that includes that section', () => {
        expect(result).toHaveLength(1);
      });
      it('assigns a new key to that section', () => {
        expect(result[0].key).not.toEqual(testSection.key);
      });
      it('sets the revision to null for that section', () => {
        expect(result[0].revision).toBeNull();
      });
      it("calls redactContent for that section's content on the respective plugin info", () => {
        assert.calledOnceWithExactly(markdownInfo.redactContent, testSection.content, targetRoomId);
      });
      it('assigns the redacted content to that section', () => {
        expect(result[0].content).toStrictEqual(redactedContent);
      });
    });

    describe('when called with a document that has a deleted section', () => {
      beforeEach(() => {
        testSection.content = null;
        result = sut.createProposedSections(testDocument, targetRoomId);
      });
      it('returns an array that does not include that section', () => {
        expect(result).toHaveLength(0);
      });
    });

    describe('when called with a document that has a section with unknown type', () => {
      beforeEach(() => {
        testSection.type = 'i-really-do-not-know';
        result = sut.createProposedSections(testDocument, targetRoomId);
      });
      it('returns an array that does not include that section', () => {
        expect(result).toHaveLength(0);
      });
    });
  });

  describe('mapMediaLibraryItems', () => {
    let result: Awaited<ReturnType<ClientDataMappingService['mapMediaLibraryItems']>>;
    let items: Parameters<ClientDataMappingService['mapMediaLibraryItems']>[0];

    beforeEach(async () => {
      items = [
        {
          _id: uniqueId.create(),
          roomId: uniqueId.create(),
          createdOn: new Date(),
          createdBy: user1._id,
          updatedOn: new Date(),
          updatedBy: user2._id,
          name: 'calendar-times-cTKKnzk7MMwbxRWTHXmoJ5.png',
          url: 'cdn://media-library/calendar-times-cTKKnzk7MMwbxRWTHXmoJ5.png'
        },
        {
          _id: uniqueId.create(),
          roomId: uniqueId.create(),
          createdOn: new Date(),
          createdBy: user2._id,
          updatedOn: new Date(),
          updatedBy: user1._id,
          name: 'flight-schedule-UtzL4CqWGfoptve6Ddkazn.png',
          url: 'cdn://media-library/flight-schedule-UtzL4CqWGfoptve6Ddkazn.png'
        }
      ] as unknown as typeof items;
      sandbox.stub(serverConfig, 'cdnRootUrl').value('http://cdn-root');

      result = await sut.mapMediaLibraryItems(items, user1);
    });

    it('should map media library items data', () => {
      expect(result).toEqual([
        {
          ...items[0],
          createdOn: items[0].createdOn.toISOString(),
          createdBy: {
            _id: user1._id,
            displayName: user1.displayName
          },
          updatedOn: items[0].updatedOn.toISOString(),
          updatedBy: {
            _id: user2._id,
            displayName: user2.displayName
          },
          url: 'http://cdn-root/media-library/calendar-times-cTKKnzk7MMwbxRWTHXmoJ5.png',
          portableUrl: 'cdn://media-library/calendar-times-cTKKnzk7MMwbxRWTHXmoJ5.png',
          name: 'calendar-times-cTKKnzk7MMwbxRWTHXmoJ5.png'
        },
        {
          ...items[1],
          createdOn: items[1].createdOn.toISOString(),
          createdBy: {
            _id: user2._id,
            displayName: user2.displayName
          },
          updatedOn: items[1].updatedOn.toISOString(),
          updatedBy: {
            _id: user1._id,
            displayName: user1.displayName
          },
          url: 'http://cdn-root/media-library/flight-schedule-UtzL4CqWGfoptve6Ddkazn.png',
          portableUrl: 'cdn://media-library/flight-schedule-UtzL4CqWGfoptve6Ddkazn.png',
          name: 'flight-schedule-UtzL4CqWGfoptve6Ddkazn.png'
        }
      ]);
    });
  });

  describe('mapSingleRoomMediaOverview', () => {
    let result: Awaited<ReturnType<ClientDataMappingService['mapSingleRoomMediaOverview']>>;
    let singleRoomMediaOverview: Parameters<ClientDataMappingService['mapSingleRoomMediaOverview']>[0];

    beforeEach(async () => {
      singleRoomMediaOverview = {
        storagePlan: 'plan1' as never,
        usedBytes: '100' as never,
        roomStorage: partial({
          roomId: 'room1',
          roomName: 'Room 1',
          roomMediaItems: [
            {
              _id: uniqueId.create(),
              roomId: uniqueId.create(),
              createdOn: new Date(),
              createdBy: user1._id,
              name: 'calendar-times-cTKKnzk7MMwbxRWTHXmoJ5.png',
              url: 'cdn://room-media/dD6coNQoTsK8pgmy94P83g/calendar-times-cTKKnzk7MMwbxRWTHXmoJ5.png'
            },
            {
              _id: uniqueId.create(),
              roomId: uniqueId.create(),
              createdOn: new Date(),
              createdBy: user2._id,
              name: 'flight-schedule-UtzL4CqWGfoptve6Ddkazn.png',
              url: 'cdn://room-media/dD6coNQoTsK8pgmy94P83g/flight-schedule-UtzL4CqWGfoptve6Ddkazn.png'
            }
          ]
        })
      };

      sandbox.stub(serverConfig, 'cdnRootUrl').value('http://cdn-root');

      result = await sut.mapSingleRoomMediaOverview(singleRoomMediaOverview, user1);
    });

    it('should map room media item data', () => {
      expect(result).toEqual({
        storagePlan: 'plan1' as never,
        usedBytes: '100' as never,
        roomStorage: {
          roomId: 'room1',
          roomName: 'Room 1',
          roomMediaItems: [
            {
              ...singleRoomMediaOverview.roomStorage!.roomMediaItems[0],
              createdOn: singleRoomMediaOverview.roomStorage!.roomMediaItems[0].createdOn.toISOString(),
              createdBy: {
                _id: user1._id,
                displayName: user1.displayName
              },
              url: 'http://cdn-root/room-media/dD6coNQoTsK8pgmy94P83g/calendar-times-cTKKnzk7MMwbxRWTHXmoJ5.png',
              portableUrl: 'cdn://room-media/dD6coNQoTsK8pgmy94P83g/calendar-times-cTKKnzk7MMwbxRWTHXmoJ5.png',
              name: 'calendar-times-cTKKnzk7MMwbxRWTHXmoJ5.png'
            },
            {
              ...singleRoomMediaOverview.roomStorage!.roomMediaItems[1],
              createdOn: singleRoomMediaOverview.roomStorage!.roomMediaItems[1].createdOn.toISOString(),
              createdBy: {
                _id: user2._id,
                displayName: user2.displayName
              },
              url: 'http://cdn-root/room-media/dD6coNQoTsK8pgmy94P83g/flight-schedule-UtzL4CqWGfoptve6Ddkazn.png',
              portableUrl: 'cdn://room-media/dD6coNQoTsK8pgmy94P83g/flight-schedule-UtzL4CqWGfoptve6Ddkazn.png',
              name: 'flight-schedule-UtzL4CqWGfoptve6Ddkazn.png'
            }
          ]
        }
      });
    });
  });

  describe('mapAllRoomMediaOverview', () => {
    let result: Awaited<ReturnType<ClientDataMappingService['mapAllRoomMediaOverview']>>;
    let allRoomMediaOverview: Parameters<ClientDataMappingService['mapAllRoomMediaOverview']>[0];

    beforeEach(async () => {
      allRoomMediaOverview = {
        storagePlan: 'plan1' as never,
        usedBytes: '100' as never,
        roomStorageList: [
          partial({
            roomId: 'room1',
            roomName: 'Room 1',
            roomMediaItems: [
              {
                _id: uniqueId.create(),
                roomId: uniqueId.create(),
                createdOn: new Date(),
                createdBy: user1._id,
                name: 'calendar-times-cTKKnzk7MMwbxRWTHXmoJ5.png',
                url: 'cdn://room-media/dD6coNQoTsK8pgmy94P83g/calendar-times-cTKKnzk7MMwbxRWTHXmoJ5.png'
              },
              {
                _id: uniqueId.create(),
                roomId: uniqueId.create(),
                createdOn: new Date(),
                createdBy: user2._id,
                name: 'flight-schedule-UtzL4CqWGfoptve6Ddkazn.png',
                url: 'cdn://room-media/dD6coNQoTsK8pgmy94P83g/flight-schedule-UtzL4CqWGfoptve6Ddkazn.png'
              }
            ]
          }),
          partial({
            roomId: 'room2',
            roomName: 'Room 2',
            roomMediaItems: [
              {
                _id: uniqueId.create(),
                roomId: uniqueId.create(),
                createdOn: new Date(),
                createdBy: user1._id,
                name: 'boat-trips-KIoLnzk8NNwbxRWTHXmoI7.png',
                url: 'cdn://room-media/dD6coNQoTsK8pgmy94P83g/boat-trips-KIoLnzk8NNwbxRWTHXmoI7.png'
              }
            ]
          })
        ]
      };

      sandbox.stub(serverConfig, 'cdnRootUrl').value('http://cdn-root');

      result = await sut.mapAllRoomMediaOverview(allRoomMediaOverview, user1);
    });

    it('should map room media item data', () => {
      expect(result).toEqual({
        storagePlan: 'plan1' as never,
        usedBytes: '100' as never,
        roomStorageList: [
          {
            roomId: 'room1',
            roomName: 'Room 1',
            roomMediaItems: [
              {
                ...allRoomMediaOverview.roomStorageList[0].roomMediaItems[0],
                createdOn: allRoomMediaOverview.roomStorageList[0].roomMediaItems[0].createdOn.toISOString(),
                createdBy: {
                  _id: user1._id,
                  displayName: user1.displayName
                },
                url: 'http://cdn-root/room-media/dD6coNQoTsK8pgmy94P83g/calendar-times-cTKKnzk7MMwbxRWTHXmoJ5.png',
                portableUrl: 'cdn://room-media/dD6coNQoTsK8pgmy94P83g/calendar-times-cTKKnzk7MMwbxRWTHXmoJ5.png',
                name: 'calendar-times-cTKKnzk7MMwbxRWTHXmoJ5.png'
              },
              {
                ...allRoomMediaOverview.roomStorageList[0].roomMediaItems[1],
                createdOn: allRoomMediaOverview.roomStorageList[0].roomMediaItems[1].createdOn.toISOString(),
                createdBy: {
                  _id: user2._id,
                  displayName: user2.displayName
                },
                url: 'http://cdn-root/room-media/dD6coNQoTsK8pgmy94P83g/flight-schedule-UtzL4CqWGfoptve6Ddkazn.png',
                portableUrl: 'cdn://room-media/dD6coNQoTsK8pgmy94P83g/flight-schedule-UtzL4CqWGfoptve6Ddkazn.png',
                name: 'flight-schedule-UtzL4CqWGfoptve6Ddkazn.png'
              }
            ]
          },
          {
            roomId: 'room2',
            roomName: 'Room 2',
            roomMediaItems: [
              {
                ...allRoomMediaOverview.roomStorageList[1].roomMediaItems[0],
                createdOn: allRoomMediaOverview.roomStorageList[1].roomMediaItems[0].createdOn.toISOString(),
                createdBy: {
                  _id: user1._id,
                  displayName: user1.displayName
                },
                url: 'http://cdn-root/room-media/dD6coNQoTsK8pgmy94P83g/boat-trips-KIoLnzk8NNwbxRWTHXmoI7.png',
                portableUrl: 'cdn://room-media/dD6coNQoTsK8pgmy94P83g/boat-trips-KIoLnzk8NNwbxRWTHXmoI7.png',
                name: 'boat-trips-KIoLnzk8NNwbxRWTHXmoI7.png'
              }
            ]
          }
        ]
      });
    });
  });

  describe('mapDocumentInputs', () => {
    let result: Awaited<ReturnType<ClientDataMappingService['mapDocumentInputs']>>;
    let documents: DbDocument[];
    let documentInputs: DbDocumentInput[];

    beforeEach(async () => {
      documentInputs = [
        {
          _id: uniqueId.create(),
          documentId: uniqueId.create(),
          documentRevisionId: uniqueId.create(),
          createdOn: now,
          createdBy: user1._id,
          updatedOn: now,
          updatedBy: user1._id,
          sections: {
            key1: {
              data: {},
              comments: [
                {
                  createdOn: now,
                  createdBy: user2._id
                }
              ]
            }
          }
        },
        {
          _id: uniqueId.create(),
          documentId: uniqueId.create(),
          documentRevisionId: uniqueId.create(),
          createdOn: now,
          createdBy: user1._id,
          updatedOn: now,
          updatedBy: user1._id,
          sections: {
            key1: {
              data: {},
              comments: [
                {
                  createdOn: now,
                  createdBy: user2._id,
                  deletedOn: now,
                  deletedBy: user2._id
                }
              ]
            }
          }
        }
      ] as unknown as DbDocumentInput[];
      documents = [
        { _id: documentInputs[0].documentId, title: 'Document A' },
        { _id: documentInputs[1].documentId, title: 'Document B' }
      ] as DbDocument[];

      result = await sut.mapDocumentInputs({ documentInputs, documents });
    });

    it('should map documentInputs', () => {
      expect(result).toEqual([
        {
          ...documentInputs[0],
          documentTitle: 'Document A',
          createdOn: now.toISOString(),
          createdBy: {
            _id: user1._id,
            displayName: user1.displayName
          },
          updatedOn: now.toISOString(),
          updatedBy: {
            _id: user1._id,
            displayName: user1.displayName
          },
          sections: {
            key1: {
              data: {},
              comments: [
                {
                  createdOn: now.toISOString(),
                  createdBy: {
                    _id: user2._id,
                    displayName: user2.displayName
                  },
                  deletedOn: '',
                  deletedBy: null
                }
              ]
            }
          }
        },
        {
          ...documentInputs[1],
          documentTitle: 'Document B',
          createdOn: documentInputs[1].createdOn.toISOString(),
          createdBy: {
            _id: user1._id,
            displayName: user1.displayName
          },
          updatedOn: documentInputs[1].updatedOn.toISOString(),
          updatedBy: {
            _id: user1._id,
            displayName: user1.displayName
          },
          sections: {
            key1: {
              data: {},
              comments: [
                {
                  createdOn: now.toISOString(),
                  createdBy: {
                    _id: user2._id,
                    displayName: user2.displayName
                  },
                  deletedOn: now.toISOString(),
                  deletedBy: {
                    _id: user2._id,
                    displayName: user2.displayName
                  }
                }
              ]
            }
          }
        }
      ]);
    });
  });

  describe('mapUserNotificationGroups', () => {
    let rooms: DbRoom[];
    let result: Awaited<ReturnType<ClientDataMappingService['mapUserNotificationGroups']>>;
    let documents: DbDocument[];
    let documentInputs: DbDocumentInput[];
    let notificationGroups;

    beforeEach(async () => {
      notificationGroups = [
        {
          eventParams: { documentId: 'document-id-1' },
          eventType: EVENT_TYPE.documentRevisionCreated,
          notificationIds: ['notification-id-A'],
          firstCreatedOn: now,
          lastCreatedOn: now
        },
        {
          eventParams: { documentId: 'document-id-3' },
          eventType: EVENT_TYPE.documentRevisionCreated,
          notificationIds: ['notification-id-B'],
          firstCreatedOn: now,
          lastCreatedOn: now
        },
        {
          eventParams: { documentId: 'document-id-4' },
          eventType: EVENT_TYPE.documentRevisionCreated,
          notificationIds: ['notification-id-C'],
          firstCreatedOn: now,
          lastCreatedOn: now
        },
        {
          eventParams: { documentId: 'document-id-1' },
          eventType: EVENT_TYPE.documentCommentCreated,
          notificationIds: ['notification-id-D'],
          firstCreatedOn: now,
          lastCreatedOn: now
        },
        {
          eventParams: { roomId: 'room-id-1' },
          eventType: EVENT_TYPE.roomMessageCreated,
          notificationIds: ['notification-id-E'],
          firstCreatedOn: now,
          lastCreatedOn: now
        },
        {
          eventParams: { documentId: 'document-id-1', documentInputId: 'document-input-id-1', roomId: 'room-id-1' },
          eventType: EVENT_TYPE.documentInputCreated,
          notificationIds: ['notification-id-F'],
          firstCreatedOn: now,
          lastCreatedOn: now
        },
        {
          eventParams: { documentId: 'document-id-2', documentInputId: 'document-input-id-2', roomId: 'room-id-2' },
          eventType: EVENT_TYPE.documentInputCreated,
          notificationIds: ['notification-id-G'],
          firstCreatedOn: now,
          lastCreatedOn: now
        },
        {
          eventParams: { documentId: 'document-id-5', documentInputId: 'document-input-id-3', roomId: 'room-id-other' },
          eventType: EVENT_TYPE.documentInputCreated,
          notificationIds: ['notification-id-H'],
          firstCreatedOn: now,
          lastCreatedOn: now
        },
        {
          eventParams: { documentId: 'document-id-6', documentInputId: 'document-input-id-4', roomId: 'room-id-6' },
          eventType: EVENT_TYPE.documentInputCreated,
          notificationIds: ['notification-id-I'],
          firstCreatedOn: now,
          lastCreatedOn: now
        }
      ];
      documents = [
        { _id: 'document-id-1', roomId: 'room-id-1' },
        { _id: 'document-id-2', roomId: 'room-id-2' },
        { _id: 'document-id-3', roomId: 'room-id-other' },
        { _id: 'document-id-4', roomId: null },
        { _id: 'document-id-5', roomId: 'room-id-other' },
        { _id: 'document-id-6', roomId: 'room-id-6' }
      ] as DbDocument[];
      documentInputs = [
        { _id: 'document-input-id-1', documentId: 'document-id-1' },
        { _id: 'document-input-id-2', documentId: 'document-id-2' },
        { _id: 'document-input-id-3', documentId: 'document-id-3' },
        { _id: 'document-input-id-4', documentId: 'document-id-6' }
      ] as DbDocumentInput[];
      rooms = [
        { _id: 'room-id-1', ownedBy: user1._id, members: [] },
        {
          _id: 'room-id-2',
          ownedBy: user2._id,
          members: [{ userId: user1._id, joinedOn: now }],
          isCollaborative: true
        },
        {
          _id: 'room-id-3',
          ownedBy: user2._id,
          members: [{ userId: user1._id, joinedOn: now }],
          isCollaborative: false
        }
      ] as DbRoom[];

      sandbox.stub(documentStore, 'getDocumentsMetadataByIds').resolves(documents);
      sandbox.stub(documentInputStore, 'getDocumentInputsByIds').resolves(documentInputs);
      sandbox.stub(roomStore, 'getRoomsOwnedOrJoinedByUser').resolves(rooms);

      result = await sut.mapUserNotificationGroups(notificationGroups as unknown as NotificationGroup[], user1);
    });

    it('should return the mapped groups when data is accessible', () => {
      expect(result).toEqual([
        {
          eventParams: {
            document: { _id: 'document-id-1', roomId: 'room-id-1' }
          },
          eventType: EVENT_TYPE.documentRevisionCreated,
          notificationIds: ['notification-id-A'],
          firstCreatedOn: now.toISOString(),
          lastCreatedOn: now.toISOString()
        },
        {
          eventParams: {
            document: null
          },
          eventType: EVENT_TYPE.documentRevisionCreated,
          notificationIds: ['notification-id-B'],
          firstCreatedOn: now.toISOString(),
          lastCreatedOn: now.toISOString()
        },
        {
          eventParams: {
            document: { _id: 'document-id-4', roomId: null }
          },
          eventType: EVENT_TYPE.documentRevisionCreated,
          notificationIds: ['notification-id-C'],
          firstCreatedOn: now.toISOString(),
          lastCreatedOn: now.toISOString()
        },
        {
          eventParams: {
            document: { _id: 'document-id-1', roomId: 'room-id-1' }
          },
          eventType: EVENT_TYPE.documentCommentCreated,
          notificationIds: ['notification-id-D'],
          firstCreatedOn: now.toISOString(),
          lastCreatedOn: now.toISOString()
        },
        {
          eventParams: {
            room: { _id: 'room-id-1', ownedBy: user1._id, members: [] }
          },
          eventType: EVENT_TYPE.roomMessageCreated,
          notificationIds: ['notification-id-E'],
          firstCreatedOn: now.toISOString(),
          lastCreatedOn: now.toISOString()
        },
        {
          eventParams: {
            document: { _id: 'document-id-1', roomId: 'room-id-1' },
            documentInput: { _id: 'document-input-id-1', documentId: 'document-id-1' },
            room: { _id: 'room-id-1', ownedBy: user1._id, members: [] }
          },
          eventType: EVENT_TYPE.documentInputCreated,
          notificationIds: ['notification-id-F'],
          firstCreatedOn: now.toISOString(),
          lastCreatedOn: now.toISOString()
        },
        {
          eventParams: {
            document: { _id: 'document-id-2', roomId: 'room-id-2' },
            documentInput: { _id: 'document-input-id-2', documentId: 'document-id-2' },
            room: {
              _id: 'room-id-2',
              ownedBy: user2._id,
              members: [{ userId: user1._id, joinedOn: now }],
              isCollaborative: true
            }
          },
          eventType: EVENT_TYPE.documentInputCreated,
          notificationIds: ['notification-id-G'],
          firstCreatedOn: now.toISOString(),
          lastCreatedOn: now.toISOString()
        },
        {
          eventParams: {
            document: null,
            documentInput: null,
            room: null
          },
          eventType: EVENT_TYPE.documentInputCreated,
          notificationIds: ['notification-id-H'],
          firstCreatedOn: now.toISOString(),
          lastCreatedOn: now.toISOString()
        },
        {
          eventParams: {
            document: null,
            documentInput: null,
            room: null
          },
          eventType: EVENT_TYPE.documentInputCreated,
          notificationIds: ['notification-id-I'],
          firstCreatedOn: now.toISOString(),
          lastCreatedOn: now.toISOString()
        }
      ]);
    });
  });

  describe('mapSearchableResults', () => {
    let result: ReturnType<ClientDataMappingService['mapSearchableResults']>;

    beforeEach(() => {
      const documents = [
        {
          _id: 'D1',
          title: 'Document A',
          tags: ['music'],
          slug: 'music-lesson',
          relevance: 1,
          shortDescription: 'Details about document content',
          createdOn: new Date('2024-11-01T10:00:00.000Z'),
          updatedOn: new Date('2024-11-01T10:01:00.000Z'),
          publicContext: {
            verified: true
          }
        }
      ];
      const documentRatings = [
        {
          _id: 'DR1',
          documentId: 'D1',
          ratingsCount: 2,
          ratingsCountPerValue: [0, 0, 0, 1, 1],
          averageRatingValue: 4.5
        }
      ];
      const mediaLibraryItems = [
        {
          _id: 'MLI1',
          tags: ['theory'],
          url: 'cdn://media-library/theory.jpeg',
          relevance: 2,
          shortDescription: 'Details about media item content',
          createdOn: new Date('2024-11-01T10:02:00.000Z'),
          updatedOn: new Date('2024-11-01T10:03:00.000Z')
        }
      ];

      result = sut.mapSearchableResults({ documents, documentRatings, mediaLibraryItems } as unknown as Parameters<
        ClientDataMappingService['mapSearchableResults']
      >[0]);
    });

    it('should map documents, document ratings and media library items to a unified result set', () => {
      expect(result).toEqual([
        {
          _id: 'D1',
          title: 'Document A',
          tags: ['music'],
          slug: 'music-lesson',
          searchResourceType: SEARCH_RESOURCE_TYPE.document,
          relevance: 1,
          shortDescription: 'Details about document content',
          createdOn: '2024-11-01T10:00:00.000Z',
          updatedOn: '2024-11-01T10:01:00.000Z',
          rating: {
            ratingsCount: 2,
            ratingsCountPerValue: [0, 0, 0, 1, 1],
            averageRatingValue: 4.5
          },
          verified: true
        },
        {
          _id: 'MLI1',
          tags: ['theory'],
          slug: null,
          title: 'theory.jpeg',
          relevance: 2,
          searchResourceType: SEARCH_RESOURCE_TYPE.image,
          shortDescription: 'Details about media item content',
          createdOn: '2024-11-01T10:02:00.000Z',
          updatedOn: '2024-11-01T10:03:00.000Z',
          rating: null,
          verified: false
        }
      ]);
    });
  });
});
