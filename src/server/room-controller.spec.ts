import type { MockResponse } from 'node-mocks-http';
import { type Stubbed, partial, type TestRequest } from '../test-types.ts';
import type Cdn from '../stores/cdn.ts';
import type { Request, Response } from 'express';
import type PageRenderer from './page-renderer.tsx';
import type { ClientRoom } from '../ui/client-types.ts';
import type RoomService from '../services/room-service.ts';
import type UserService from '../services/user-service.ts';
import type MailService from '../services/mail-service.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type DocumentService from '../services/document-service.ts';
import type { DbDocument } from '../domain/schemas/document-schemas.ts';
import type { DbRoom, DbRoomInvitation } from '../domain/schemas/room-schemas.ts';
import type ClientDataMappingService from '../services/client-data-mapping-service.ts';
import httpErrors from 'http-errors';
import httpMocks from 'node-mocks-http';
import { EventEmitter } from 'node:events';
import uniqueId from '../utils/unique-id.ts';
import { assert, createSandbox } from 'sinon';
import cloneDeep from '../utils/clone-deep.ts';
import RoomController from './room-controller.ts';
import { PAGE_NAME } from '../domain/page-name.ts';
import { ROOM_USER_ROLE } from '../domain/constants.ts';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const { NotFound, Forbidden, BadRequest } = httpErrors;

describe('room-controller', () => {
  const sandbox = createSandbox();

  let clientDataMappingService: Stubbed<ClientDataMappingService>;
  let documentService: Stubbed<DocumentService>;
  let serverConfig;
  let pageRenderer: Stubbed<PageRenderer>;
  let roomService: Stubbed<RoomService>;
  let userService: Stubbed<UserService>;
  let mailService: Stubbed<MailService>;
  let user: DbUser;
  let cdn: Cdn;
  let req: TestRequest;
  let res: MockResponse<Response>;
  let sut: RoomController;

  beforeEach(() => {
    roomService = {
      createOrUpdateInvitations: sandbox.stub(),
      confirmInvitation: sandbox.stub(),
      getRoomsOwnedByUser: sandbox.stub(),
      getRoomsOwnedOrJoinedByUser: sandbox.stub(),
      getRoomsByOwnerOrCollaboratorUser: sandbox.stub(),
      getRoomById: sandbox.stub(),
      getRoomInvitationById: sandbox.stub(),
      deleteRoom: sandbox.stub(),
      getRoomInvitations: sandbox.stub(),
      createRoom: sandbox.stub(),
      updateRoomMetadata: sandbox.stub(),
      updateRoomDocumentsOrder: sandbox.stub(),
      removeRoomMember: sandbox.stub(),
      deleteRoomInvitation: sandbox.stub(),
      createRoomMessage: sandbox.stub(),
      deleteRoomMessage: sandbox.stub(),
      getSingleRoomMediaOverview: sandbox.stub()
    } as unknown as Stubbed<RoomService>;
    documentService = {
      getRoomDocumentsMetadataByDocumentIds: sandbox.stub()
    } as unknown as Stubbed<DocumentService>;
    userService = {
      getUserById: sandbox.stub()
    } as unknown as Stubbed<UserService>;
    mailService = {
      sendRoomInvitationEmails: sandbox.stub(),
      sendRoomMessageEmailsToMembers: sandbox.stub(),
      sendRoomDeletionNotificationEmails: sandbox.stub(),
      sendRoomMemberRemovalNotificationEmail: sandbox.stub(),
      sendRoomInvitationDeletionNotificationEmail: sandbox.stub()
    } as unknown as Stubbed<MailService>;
    user = {
      _id: uniqueId.create(),
      displayName: 'dagobert-the-third'
    } as DbUser;
    clientDataMappingService = {
      mapRoom: sandbox.stub(),
      mapDocsOrRevisions: sandbox.stub(),
      mapRoomInvitations: sandbox.stub(),
      mapDocumentInputs: sandbox.stub(),
      mapSingleRoomMediaOverview: sandbox.stub()
    } as unknown as Stubbed<ClientDataMappingService>;
    pageRenderer = {
      sendPage: sandbox.stub()
    } as unknown as Stubbed<PageRenderer>;
    cdn = {} as Cdn;

    sut = new RoomController(
      serverConfig!,
      roomService,
      documentService,
      userService,
      mailService,
      clientDataMappingService,
      pageRenderer,
      cdn
    );
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('handleGetRooms', () => {
    describe('when called with user role "owner"', () => {
      let mappedRoom: { _id: string };

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            const room = { _id: uniqueId.create() };
            mappedRoom = cloneDeep(room);

            roomService.getRoomsOwnedByUser.resolves([room]);
            clientDataMappingService.mapRoom.resolves(mappedRoom);

            req = { user, query: { userRole: ROOM_USER_ROLE.owner } } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handleGetRooms(req, res).catch(reject);
          })
      );

      it('should respond with status code 200', () => {
        expect(res.statusCode).toBe(200);
      });

      it('should respond with the owned rooms', () => {
        expect(res._getData()).toEqual({ rooms: [mappedRoom] });
      });
    });

    describe('when called with user role "ownerOrMember"', () => {
      let mappedRoom: { _id: string };

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            const room = { _id: uniqueId.create() };
            mappedRoom = cloneDeep(room);

            roomService.getRoomsOwnedOrJoinedByUser.resolves([room]);
            clientDataMappingService.mapRoom.resolves(mappedRoom);

            req = { user, query: { userRole: ROOM_USER_ROLE.ownerOrMember } } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handleGetRooms(req, res).catch(reject);
          })
      );

      it('should respond with status code 200', () => {
        expect(res.statusCode).toBe(200);
      });

      it('should respond with the owned/joined rooms', () => {
        expect(res._getData()).toEqual({ rooms: [mappedRoom] });
      });
    });

    describe('when called with user role "ownerOrCollaborator"', () => {
      let mappedRoom: { _id: string };

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            const room = { _id: uniqueId.create() };
            mappedRoom = cloneDeep(room);

            roomService.getRoomsByOwnerOrCollaboratorUser.resolves([room]);
            clientDataMappingService.mapRoom.resolves(mappedRoom);

            req = { user, query: { userRole: ROOM_USER_ROLE.ownerOrCollaborator } } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handleGetRooms(req, res).catch(reject);
          })
      );

      it('should respond with status code 200', () => {
        expect(res.statusCode).toBe(200);
      });

      it('should respond with the owned/collaborated rooms', () => {
        expect(res._getData()).toEqual({ rooms: [mappedRoom] });
      });
    });

    describe('when called with an invalid user role', () => {
      beforeEach(() => {
        req = { user, query: { userRole: 'invalid' } } as unknown as TestRequest;
        res = httpMocks.createResponse();
      });

      it('should throw BadRequest', async () => {
        await expect(() => sut.handleGetRooms(req, res)).rejects.toThrow(BadRequest);
      });
    });
  });

  describe('handleGetRoom', () => {
    describe('when called as an owner', () => {
      let roomId: string;
      let mappedRoom: object;

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            roomId = uniqueId.create();
            const room = { _id: roomId, isCollaborative: true, ownedBy: user._id, members: [] };
            mappedRoom = cloneDeep(room);

            roomService.getRoomById.withArgs(roomId).resolves(room);
            clientDataMappingService.mapRoom.withArgs({ room, viewingUser: user }).resolves(mappedRoom);

            req = { user, params: { roomId } } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handleGetRoom(req, res).catch(reject);
          })
      );

      it('should respond with status code 200', () => {
        expect(res.statusCode).toBe(200);
      });

      it('should respond with the owned room', () => {
        expect(res._getData()).toEqual({ room: mappedRoom });
      });
    });

    describe('when called as a collaborative member', () => {
      let roomId: string;
      let mappedRoom: object;

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            roomId = uniqueId.create();
            const room = {
              _id: roomId,
              isCollaborative: true,
              ownedBy: 'some-other-user',
              members: [{ userId: user._id }]
            };
            mappedRoom = cloneDeep(room);

            roomService.getRoomById.withArgs(roomId).resolves(room);
            clientDataMappingService.mapRoom.withArgs({ room, viewingUser: user }).resolves(mappedRoom);

            req = { user, params: { roomId } } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handleGetRoom(req, res).catch(reject);
          })
      );

      it('should respond with status code 200', () => {
        expect(res.statusCode).toBe(200);
      });

      it('should respond with the owned room', () => {
        expect(res._getData()).toEqual({ room: mappedRoom });
      });
    });

    describe('when called as a non-collaborative member', () => {
      let roomId: string;
      let mappedRoom: object;

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            roomId = uniqueId.create();
            const room = {
              _id: roomId,
              isCollaborative: false,
              ownedBy: 'some-other-user',
              members: [{ userId: user._id }]
            };
            mappedRoom = cloneDeep(room);

            roomService.getRoomById.withArgs(roomId).resolves(room);
            clientDataMappingService.mapRoom.withArgs({ room, viewingUser: user }).resolves(mappedRoom);

            req = { user, params: { roomId } } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handleGetRoom(req, res).catch(reject);
          })
      );

      it('should respond with status code 200', () => {
        expect(res.statusCode).toBe(200);
      });

      it('should respond with the owned room', () => {
        expect(res._getData()).toEqual({ room: mappedRoom });
      });
    });

    describe('when called for a non-existing room', () => {
      beforeEach(() => {
        const roomId = uniqueId.create();
        roomService.getRoomById.withArgs(roomId).resolves(null);

        req = { user, params: { roomId } } as unknown as TestRequest;
        res = httpMocks.createResponse({ eventEmitter: EventEmitter });
      });

      it('should throw NotFound', async () => {
        await expect(() => sut.handleGetRoom(req, res)).rejects.toThrow(NotFound);
      });
    });
  });

  describe('handlePostRoom', () => {
    describe('when the request data is valid', () => {
      const createdRoom = {};

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            roomService.createRoom.resolves(createdRoom);

            req = {
              user,
              body: { name: 'name', slug: 'slug', isCollaborative: false }
            } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handlePostRoom(req, res).catch(reject);
          })
      );

      it('should respond with status code 201', () => {
        expect(res.statusCode).toBe(201);
      });

      it('should respond with the created room', () => {
        expect(res._getData()).toEqual(createdRoom);
      });
    });
  });

  describe('handlePatchRoomMetadata', () => {
    describe('when the request data is valid', () => {
      let room: DbRoom;
      let mappedRoom: object;
      let requestBody: { name: string; slug: string; shortDescription: string; isCollaborative: boolean };
      let updatedRoom: DbRoom;

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            room = {
              _id: uniqueId.create(),
              ownedBy: user._id,
              name: 'name',
              slug: 'slug',
              isCollaborative: false,
              shortDescription: 'shortDescription'
            } as DbRoom;
            requestBody = {
              name: 'new name',
              slug: 'new-slug',
              shortDescription: 'new shortDescription',
              isCollaborative: true
            };
            updatedRoom = {
              ...room,
              ...requestBody
            } as DbRoom;
            mappedRoom = cloneDeep(updatedRoom);

            roomService.getRoomById.withArgs(room._id).resolves(room);
            roomService.updateRoomMetadata.resolves(updatedRoom);
            clientDataMappingService.mapRoom.resolves(mappedRoom);

            req = { user, params: { roomId: room._id }, body: { ...requestBody } } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handlePatchRoomMetadata(req, res).catch(reject);
          })
      );

      it('should respond with status code 201', () => {
        expect(res.statusCode).toBe(201);
      });

      it('should call roomService.updateRoomMetadata', () => {
        assert.calledWith(roomService.updateRoomMetadata, room._id, { ...requestBody });
      });

      it('should call mapRoom with the room returned by the service', () => {
        assert.calledWith(clientDataMappingService.mapRoom, { room: updatedRoom, viewingUser: user });
      });

      it('should respond with the updated room', () => {
        expect(res._getData()).toEqual({ room: updatedRoom });
      });
    });

    describe('when the request contains an unknown room id', () => {
      beforeEach(() => {
        const roomId = uniqueId.create();

        roomService.getRoomById.withArgs(roomId).resolves(null);

        req = { user, params: { roomId }, body: { name: 'new name', slug: 'new-slug' } } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;
      });

      it('should throw NotFound', async () => {
        await expect(() => sut.handlePatchRoomMetadata(req, res)).rejects.toThrow(NotFound);
      });
    });

    describe('when the request is made by a user which is not the room owner', () => {
      beforeEach(() => {
        const room = {
          _id: uniqueId.create(),
          ownedBy: uniqueId.create(),
          name: 'name',
          slug: 'slug',
          isCollaborative: false
        };

        roomService.getRoomById.withArgs(room._id).resolves(room);

        req = {
          user,
          params: { roomId: room._id },
          body: { name: 'new name', slug: 'new-slug' }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;
      });

      it('should throw Forbidden', async () => {
        await expect(() => sut.handlePatchRoomMetadata(req, res)).rejects.toThrow(Forbidden);
      });
    });
  });

  describe('handlePatchRoomDocuments', () => {
    describe('when the request data is valid, posted by a room collaborator', () => {
      let room: DbRoom;
      let mappedRoom: object;
      let requestBody: { documentIds: string[] };
      let updatedRoom: DbRoom;

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            room = {
              _id: uniqueId.create(),
              ownedBy: uniqueId.create(),
              name: 'name',
              slug: 'slug',
              isCollaborative: true,
              shortDescription: 'shortDescription',
              members: [{ userId: user._id }],
              documents: []
            } as unknown as DbRoom;
            requestBody = {
              documentIds: [uniqueId.create()]
            };
            updatedRoom = {
              ...room,
              ...requestBody
            } as DbRoom;
            mappedRoom = cloneDeep(updatedRoom);

            roomService.getRoomById.withArgs(room._id).resolves(room);
            roomService.updateRoomDocumentsOrder.resolves(updatedRoom);
            clientDataMappingService.mapRoom.resolves(mappedRoom);

            req = { user, params: { roomId: room._id }, body: { ...requestBody } } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handlePatchRoomDocuments(req, res).catch(reject);
          })
      );

      it('should respond with status code 201', () => {
        expect(res.statusCode).toBe(201);
      });

      it('should call roomService.updateRoomDocumentsOrder', () => {
        assert.calledWith(roomService.updateRoomDocumentsOrder, room._id, requestBody.documentIds);
      });

      it('should call mapRoom with the room returned by the service', () => {
        assert.calledWith(clientDataMappingService.mapRoom, { room: updatedRoom, viewingUser: user });
      });

      it('should respond with the updated room', () => {
        expect(res._getData()).toEqual({ room: updatedRoom });
      });
    });

    describe('when the request contains an unknown room id', () => {
      beforeEach(() => {
        const roomId = uniqueId.create();

        roomService.getRoomById.withArgs(roomId).resolves(null);

        req = { user, params: { roomId }, body: { documents: [] } } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;
      });

      it('should throw NotFound', async () => {
        await expect(() => sut.handlePatchRoomDocuments(req, res)).rejects.toThrow(NotFound);
      });
    });

    describe('when the request is made by a user which is not the room owner', () => {
      beforeEach(() => {
        const room = {
          _id: uniqueId.create(),
          ownedBy: uniqueId.create(),
          name: 'name',
          slug: 'slug',
          isCollaborative: false,
          members: [{ userId: uniqueId.create() }]
        };

        roomService.getRoomById.withArgs(room._id).resolves(room);

        req = { user, params: { roomId: room._id }, body: { documents: [] } } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;
      });

      it('should throw Forbidden', async () => {
        await expect(() => sut.handlePatchRoomDocuments(req, res)).rejects.toThrow(Forbidden);
      });
    });

    describe('when the request is made by a user which is not a room collaborator', () => {
      beforeEach(() => {
        const room = {
          _id: uniqueId.create(),
          ownedBy: uniqueId.create(),
          name: 'name',
          slug: 'slug',
          isCollaborative: true,
          members: [{ userId: uniqueId.create() }]
        };

        roomService.getRoomById.withArgs(room._id).resolves(room);

        req = { user, params: { roomId: room._id }, body: { documents: [] } } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;
      });

      it('should throw Forbidden', async () => {
        await expect(() => sut.handlePatchRoomDocuments(req, res)).rejects.toThrow(Forbidden);
      });
    });
  });

  describe('handlePostRoomInvitations', () => {
    describe('when the request data has two valid email addresses', () => {
      const room = { roomId: uniqueId.create(), name: 'Mein schöner Raum' };
      const invitation1 = { email: 'invited-1@user.com', token: '94zv87nt2zztc8m3zt2z3845z8txc' };
      const invitation2 = { email: 'invited-2@user.com', token: '483ztn72c837nco47n7to484878dh' };

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            roomService.createOrUpdateInvitations.resolves({
              room,
              ownerUser: user,
              invitations: [invitation1, invitation2]
            });
            mailService.sendRoomInvitationEmails.resolves();

            req = httpMocks.createRequest({
              protocol: 'https',
              headers: { host: 'educandu.dev' },
              body: { roomId: '843zvnzn2vw', emails: ['invited-1@user.com', 'invited-2@user.com'] }
            });
            req.user = user;

            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handlePostRoomInvitations(req, res).catch(reject);
          })
      );

      it('should respond with status code 201', () => {
        expect(res.statusCode).toBe(201);
      });

      it('should respond with the created/updated invitations', () => {
        expect(res._getData()).toEqual([invitation1, invitation2]);
      });

      it('should have called roomService.createOrUpdateInvitations', () => {
        assert.calledWith(roomService.createOrUpdateInvitations, {
          roomId: '843zvnzn2vw',
          ownerUserId: user._id,
          emails: ['invited-1@user.com', 'invited-2@user.com']
        });
      });

      it('should have called mailService.sendRoomInvitationEmails', () => {
        assert.calledWith(mailService.sendRoomInvitationEmails, {
          roomName: 'Mein schöner Raum',
          ownerName: 'dagobert-the-third',
          invitations: [invitation1, invitation2]
        });
      });
    });

    describe('when the request data is invalid and causes a BadRequest', () => {
      beforeEach(() => {
        roomService.createOrUpdateInvitations.returns(Promise.reject(new BadRequest()));

        req = httpMocks.createRequest({
          protocol: 'https',
          headers: { host: 'educandu.dev' },
          body: { roomId: '843zvnzn2vw', emails: ['invited@user.com'] }
        });
        req.user = user;

        res = httpMocks.createResponse({ eventEmitter: EventEmitter });
      });

      it('should propagate the error', async () => {
        await expect(() => sut.handlePostRoomInvitations(req, res)).rejects.toThrow(BadRequest);
      });
    });
  });

  describe('handlePostRoomInvitationConfirm', () => {
    const room = { roomId: uniqueId.create(), name: 'Mein schöner Raum' };
    const invitation = { token: '94zv87nt2zztc8m3zt2z3845z8txc' };

    beforeEach(
      () =>
        new Promise((resolve, reject) => {
          roomService.createOrUpdateInvitations.resolves({
            room,
            ownerUser: user,
            invitations: [invitation]
          });
          mailService.sendRoomInvitationEmails.resolves();

          req = { user, body: { token: invitation.token } } as unknown as TestRequest;
          res = httpMocks.createResponse({ eventEmitter: EventEmitter });
          res.on('end', resolve);

          sut.handlePostRoomInvitationConfirm(req, res).catch(reject);
        })
    );

    it('should respond with status code 201', () => {
      expect(res.statusCode).toBe(201);
    });
  });

  describe('handleGetRoomPage', () => {
    let room: DbRoom;
    let request: TestRequest;
    let mappedRoom: ClientRoom;
    let mappedDocuments: unknown[];

    beforeEach(() => {
      room = {
        _id: uniqueId.create(),
        name: 'Mein schöner Raum',
        slug: 'room-slug',
        ownedBy: 'owner',
        members: [],
        isCollaborative: false,
        documents: [uniqueId.create(), uniqueId.create()]
      } as unknown as DbRoom;
      mappedRoom = { ...room } as unknown as ClientRoom;

      roomService.getSingleRoomMediaOverview.resolves({});
    });

    describe('when the request is made by the room owner', () => {
      let documents: DbDocument[];
      let invitations: DbRoomInvitation[];
      let viewingUser: DbUser;
      let mappedInvitations: { email: string; sentOn: string }[];

      beforeEach(async () => {
        viewingUser = { _id: 'owner' } as DbUser;
        request = {
          params: { slug: [room.slug], roomId: room._id },
          user: viewingUser
        } as unknown as TestRequest;

        documents = [
          { _id: room.documents[0], roomContext: { draft: false, inputSubmittingDisabled: false } },
          { _id: room.documents[1], roomContext: { draft: true, inputSubmittingDisabled: false } }
        ] as DbDocument[];
        invitations = [{ email: 'test@test.com', sentOn: new Date() }] as DbRoomInvitation[];

        mappedDocuments = cloneDeep(documents);

        mappedInvitations = [{ email: 'test@test.com', sentOn: new Date().toISOString() }];

        roomService.getRoomById.resolves(room);

        documentService.getRoomDocumentsMetadataByDocumentIds.resolves(documents);
        roomService.getRoomInvitations.resolves(invitations);

        clientDataMappingService.mapRoom.resolves(mappedRoom);
        clientDataMappingService.mapDocsOrRevisions.returns(mappedDocuments);
        clientDataMappingService.mapRoomInvitations.returns(mappedInvitations);

        await sut.handleGetRoomPage(request, {} as Response);
      });

      it('should call getRoomById with roomId', () => {
        assert.calledWith(roomService.getRoomById, room._id);
      });

      it('should call mapRoom with the room returned by the service', () => {
        assert.calledWith(clientDataMappingService.mapRoom, { room, viewingUser });
      });

      it('should call getRoomInvitations', () => {
        assert.calledWith(roomService.getRoomInvitations, room._id);
      });

      it('should call mapRoomInvitations with the invitations returned by the service', () => {
        assert.calledWith(clientDataMappingService.mapRoomInvitations, invitations);
      });

      it('should call getRoomDocumentsMetadataByDocumentIds', () => {
        assert.calledWith(documentService.getRoomDocumentsMetadataByDocumentIds, room.documents);
      });

      it('should call mapDocsOrRevisions with the documents returned by the service', () => {
        assert.calledWith(clientDataMappingService.mapDocsOrRevisions, documents);
      });

      it('should call pageRenderer with the right parameters', () => {
        assert.calledWith(pageRenderer.sendPage, request, {}, PAGE_NAME.room, {
          room: mappedRoom,
          documents: mappedDocuments,
          invitations: mappedInvitations,
          roomMediaContext: null
        });
      });
    });

    describe('when the request is made by a room member', () => {
      let documents: DbDocument[];
      let viewingUser: DbUser;
      let mappedInvitations: unknown[];

      beforeEach(async () => {
        viewingUser = { _id: 'member' } as DbUser;
        room.members = [partial({ userId: viewingUser._id })];
        request = {
          params: { slug: [room.slug], roomId: room._id },
          user: viewingUser
        } as unknown as TestRequest;

        documents = [
          { _id: room.documents[0], roomContext: { draft: false, inputSubmittingDisabled: false } },
          { _id: room.documents[1], roomContext: { draft: true, inputSubmittingDisabled: false } }
        ] as DbDocument[];
        mappedDocuments = cloneDeep(documents);
        mappedInvitations = [];

        roomService.getRoomById.resolves(room);
        documentService.getRoomDocumentsMetadataByDocumentIds.resolves(documents);

        clientDataMappingService.mapRoom.resolves(mappedRoom);
        clientDataMappingService.mapDocsOrRevisions.returns(mappedDocuments);
        clientDataMappingService.mapRoomInvitations.returns(mappedInvitations);
        clientDataMappingService.mapSingleRoomMediaOverview.returns(mappedDocuments);

        await sut.handleGetRoomPage(request, {} as Response);
      });

      it('should call getRoomById with roomId', () => {
        assert.calledWith(roomService.getRoomById, room._id);
      });

      it('should not call getRoomInvitations', () => {
        assert.notCalled(roomService.getRoomInvitations);
      });

      it('should call mapRoom with the room returned by the service', () => {
        assert.calledWith(clientDataMappingService.mapRoom, { room, viewingUser });
      });

      it('should not call getRoomInvitations', () => {
        assert.notCalled(roomService.getRoomInvitations);
      });

      it('should call getRoomDocumentsMetadataByDocumentIds', () => {
        assert.calledWith(documentService.getRoomDocumentsMetadataByDocumentIds, room.documents);
      });

      it('should call mapDocsOrRevisions with the documents returned by the service', () => {
        assert.calledWith(clientDataMappingService.mapDocsOrRevisions, documents);
      });

      it('should call pageRenderer with the right parameters', () => {
        assert.calledWith(pageRenderer.sendPage, request, {}, PAGE_NAME.room, {
          room: mappedRoom,
          documents: mappedDocuments,
          invitations: mappedInvitations,
          roomMediaContext: null
        });
      });
    });

    describe('when the request is made by an unauthorized user', () => {
      beforeEach(() => {
        request = {
          params: { slug: [room.slug], roomId: room._id },
          user: { _id: 'randomGuy' }
        } as unknown as TestRequest;

        roomService.getRoomById.resolves(room);
      });

      it('should throw a forbidden exception', async () => {
        await expect(() => sut.handleGetRoomPage(request, res)).rejects.toThrow(Forbidden);
      });
    });

    describe('when the room does not exist', () => {
      it('should throw a not found exception', async () => {
        await expect(() =>
          sut.handleGetRoomPage({ params: { roomId: 'abc' } } as unknown as TestRequest, res)
        ).rejects.toThrow(NotFound);
      });
    });

    describe('when the room slug is different than the URL slug', () => {
      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            room = {
              _id: uniqueId.create(),
              name: 'Mein schöner Raum',
              slug: 'room-slug',
              ownedBy: user._id,
              members: []
            } as unknown as DbRoom;

            req = { user, params: { slug: ['url-slug'], roomId: room._id } } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            roomService.getRoomById.withArgs(room._id).resolves(room);

            sut.handleGetRoomPage(req, res).catch(reject);
          })
      );

      it('should redirect to the correct room url', () => {
        expect(res.statusCode).toBe(301);
        expect(res._getRedirectUrl()).toBe(`/rooms/${room._id}/room-slug`);
      });
    });
  });

  describe('handleAuthorizeResourcesAccess', () => {
    describe('when there is no authenticated user', () => {
      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = httpMocks.createRequest({
              protocol: 'https',
              headers: { host: 'educandu.dev' },
              params: { roomId: 'abcd' }
            });
            req.user = null!;

            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            roomService.getRoomById.resolves({ _id: uniqueId.create() });
            sut.handleAuthorizeResourcesAccess(req, res).catch(reject);
          })
      );

      it('should return status 401', () => {
        expect(res.statusCode).toBe(401);
      });
    });

    describe('when the user is authenticated but not authorized', () => {
      const roomId = '843zvnzn2vw';

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = httpMocks.createRequest({
              protocol: 'https',
              headers: { host: 'educandu.dev' },
              params: { roomId }
            });
            req.user = user;

            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            roomService.getRoomById.resolves({ _id: roomId, owner: 'Goofy', members: [{ userId: 'Donald' }] });

            sut.handleAuthorizeResourcesAccess(req, res).catch(reject);
          })
      );

      it('should call the room service with the correct roomId', () => {
        assert.calledWith(roomService.getRoomById, roomId);
      });

      it('should return status 403', () => {
        expect(res.statusCode).toBe(403);
      });
    });

    describe('when the user is authenticated and authorized', () => {
      const roomId = '843zvnzn2vw';

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = httpMocks.createRequest({
              protocol: 'https',
              headers: { host: 'educandu.dev' },
              params: { roomId }
            });
            req.user = user;

            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            roomService.getRoomById.resolves({
              _id: roomId,
              ownedBy: 'Goofy',
              members: [{ userId: 'Donald' }, { userId: user._id }]
            });
            sut.handleAuthorizeResourcesAccess(req, res).catch(reject);
          })
      );

      it('should call the room service with the correct roomId', () => {
        assert.calledWith(roomService.getRoomById, roomId);
      });

      it('should return status 200', () => {
        expect(res.statusCode).toBe(200);
      });
    });
  });

  describe('handleDeleteRoomsOwnedByUser', () => {
    describe('when user has rooms', () => {
      const userJacky = { _id: uniqueId.create(), email: 'jacky@test.com' };
      const userClare = { _id: uniqueId.create(), email: 'clare@test.com' };
      const userDrake = { _id: uniqueId.create(), email: 'drake@test.com' };
      const roomA = {
        _id: uniqueId.create(),
        name: 'Room A',
        members: [{ userId: userJacky._id }, { userId: userClare._id }]
      };
      const roomB = {
        _id: uniqueId.create(),
        name: 'Room B',
        members: [{ userId: userClare._id }, { userId: userDrake._id }]
      };

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = { user, query: { userId: user._id } } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            userService.getUserById.withArgs(user._id).resolves(user);
            roomService.getRoomsOwnedByUser.withArgs(user._id).resolves([roomA, roomB]);
            roomService.deleteRoom.resolves();
            mailService.sendRoomDeletionNotificationEmails.resolves();

            sut.handleDeleteRoomsOwnedByUser(req, res).catch(reject);
          })
      );

      it('should call roomService.deleteRoom for each room', () => {
        assert.calledWith(roomService.deleteRoom, { room: roomA, roomOwner: user });
        assert.calledWith(roomService.deleteRoom, { room: roomB, roomOwner: user });
      });

      it('should call mailService.sendRoomDeletionNotificationEmails for each room', () => {
        assert.calledWith(mailService.sendRoomDeletionNotificationEmails, {
          roomName: roomA.name,
          ownerName: user.displayName,
          roomMembers: roomA.members
        });
        assert.calledWith(mailService.sendRoomDeletionNotificationEmails, {
          roomName: roomB.name,
          ownerName: user.displayName,
          roomMembers: roomB.members
        });
      });

      it('should return status 200', () => {
        expect(res.statusCode).toBe(200);
      });
    });

    describe('when user has no rooms', () => {
      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = { user, query: { userId: user._id } } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            userService.getUserById.withArgs(user._id).resolves(user);
            roomService.getRoomsOwnedByUser.withArgs(user._id).resolves([]);
            roomService.deleteRoom.resolves();
            mailService.sendRoomDeletionNotificationEmails.resolves();

            sut.handleDeleteRoomsOwnedByUser(req, res).catch(reject);
          })
      );

      it('should not call roomService.deleteRoom', () => {
        assert.notCalled(roomService.deleteRoom);
      });

      it('should not call mailService.sendRoomDeletionNotificationEmails', () => {
        assert.notCalled(mailService.sendRoomDeletionNotificationEmails);
      });

      it('should return status 200', () => {
        expect(res.statusCode).toBe(200);
      });
    });
  });

  describe('handleDeleteOwnRoom', () => {
    describe('when the roomId is not valid', () => {
      beforeEach(() => {
        const room = {
          name: 'my room',
          _id: uniqueId.create(),
          ownedBy: user._id,
          members: []
        };

        roomService.getRoomById.withArgs(room._id).resolves(null);

        req = { user, params: { roomId: room._id } } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;
      });

      it('should throw NotFound', async () => {
        await expect(() => sut.handleDeleteOwnRoom(req, res)).rejects.toThrow(NotFound);
      });
    });

    describe('when the user is not the room owner', () => {
      beforeEach(() => {
        const room = {
          name: 'my room',
          _id: uniqueId.create(),
          ownedBy: uniqueId.create(),
          members: []
        };

        roomService.getRoomById.withArgs(room._id).resolves(room);

        req = { user, params: { roomId: room._id } } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;
      });

      it('should throw Forbidden', async () => {
        await expect(() => sut.handleDeleteOwnRoom(req, res)).rejects.toThrow(Forbidden);
      });
    });

    describe('when the request is valid', () => {
      let room: DbRoom;

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            room = {
              name: 'my room',
              _id: uniqueId.create(),
              ownedBy: user._id,
              members: [{ userId: uniqueId.create() }, { userId: uniqueId.create() }]
            } as DbRoom;

            roomService.deleteRoom.resolves();
            roomService.getRoomById.withArgs(room._id).resolves(room);
            mailService.sendRoomDeletionNotificationEmails.resolves();

            req = { user, params: { roomId: room._id } } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handleDeleteOwnRoom(req, res).catch(reject);
          })
      );

      it('should call roomService.deleteRoom', () => {
        assert.calledWith(roomService.deleteRoom, { room, roomOwner: user });
      });

      it('should call mailService.sendRoomDeletionNotificationEmails with the right emails', () => {
        assert.calledWith(mailService.sendRoomDeletionNotificationEmails, {
          roomMembers: room.members,
          roomName: room.name,
          ownerName: user.displayName
        });
      });

      it('should return status 200', () => {
        expect(res.statusCode).toBe(200);
      });
    });
  });

  describe('handleDeleteRoomMember', () => {
    let room: DbRoom;
    const memberUser = { _id: uniqueId.create() };

    describe('when the roomId is not valid', () => {
      beforeEach(() => {
        room = {
          name: 'my room',
          _id: uniqueId.create(),
          ownedBy: user._id,
          members: [{ userId: memberUser._id }]
        } as DbRoom;

        roomService.getRoomById.withArgs(room._id).resolves(null);
        userService.getUserById.withArgs(memberUser._id).resolves(memberUser);

        req = { user, params: { roomId: room._id, memberUserId: memberUser._id } } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;
      });

      it('should throw NotFound', async () => {
        await expect(() => sut.handleDeleteRoomMember(req, res)).rejects.toThrow(NotFound);
      });
    });

    describe('when the member user does not exist', () => {
      beforeEach(() => {
        room = {
          name: 'my room',
          _id: uniqueId.create(),
          ownedBy: user._id,
          members: [{ userId: uniqueId.create() }]
        } as DbRoom;

        roomService.getRoomById.withArgs(room._id).resolves(room);
        userService.getUserById.withArgs(memberUser._id).resolves(null);

        req = { user, params: { roomId: room._id, memberUserId: memberUser._id } } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;
      });

      it('should throw NotFound', async () => {
        await expect(() => sut.handleDeleteRoomMember(req, res)).rejects.toThrow(NotFound);
      });
    });

    describe('when the user is not the room owner or a member', () => {
      beforeEach(() => {
        room = {
          name: 'my room',
          _id: uniqueId.create(),
          ownedBy: uniqueId.create(),
          members: [{ userId: memberUser._id }]
        } as DbRoom;

        roomService.getRoomById.withArgs(room._id).resolves(room);
        userService.getUserById.withArgs(memberUser._id).resolves(memberUser);

        req = { user, params: { roomId: room._id, memberUserId: memberUser._id } } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;
      });

      it('should throw Forbidden', async () => {
        await expect(() => sut.handleDeleteRoomMember(req, res)).rejects.toThrow(Forbidden);
      });
    });

    describe('when the user is the room owner', () => {
      let mappedRoom: ClientRoom;

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            room = {
              name: 'my room',
              _id: uniqueId.create(),
              ownedBy: user._id,
              members: [{ userId: memberUser._id }, { userId: uniqueId.create() }]
            } as DbRoom;
            const updatedRoom = { ...room, members: [room.members[1]] };
            mappedRoom = { ...updatedRoom } as unknown as ClientRoom;

            roomService.getRoomById.withArgs(room._id).resolves(room);
            userService.getUserById.withArgs(memberUser._id).resolves(memberUser);
            roomService.removeRoomMember.withArgs({ room, memberUserId: memberUser._id }).resolves(updatedRoom);
            clientDataMappingService.mapRoom.withArgs({ room: updatedRoom, viewingUser: user }).resolves(mappedRoom);
            mailService.sendRoomMemberRemovalNotificationEmail.resolves();

            req = { user, params: { roomId: room._id, memberUserId: memberUser._id } } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handleDeleteRoomMember(req, res).catch(reject);
          })
      );

      it('should return status 200', () => {
        expect(res.statusCode).toBe(200);
      });

      it('should return the updated room', () => {
        expect(res._getData()).toEqual({ room: mappedRoom });
      });

      it('should have called mailService.sendRoomMemberRemovalNotificationEmail', () => {
        assert.calledWith(mailService.sendRoomMemberRemovalNotificationEmail, {
          roomName: 'my room',
          ownerName: 'dagobert-the-third',
          memberUser
        });
      });
    });

    describe('when the user is a room member (and is leaving the room)', () => {
      let mappedRoom: ClientRoom;

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            room = {
              name: 'my room',
              _id: uniqueId.create(),
              ownedBy: uniqueId.create(),
              members: [{ userId: memberUser._id }, { userId: uniqueId.create() }]
            } as DbRoom;
            const updatedRoom = { ...room, members: [room.members[1]] };
            mappedRoom = { ...updatedRoom } as unknown as ClientRoom;

            roomService.getRoomById.withArgs(room._id).resolves(room);
            userService.getUserById.withArgs(memberUser._id).resolves(memberUser);
            roomService.removeRoomMember.withArgs({ room, memberUserId: memberUser._id }).resolves(updatedRoom);
            clientDataMappingService.mapRoom
              .withArgs({ room: updatedRoom, viewingUser: memberUser })
              .resolves(mappedRoom);
            mailService.sendRoomMemberRemovalNotificationEmail.resolves();

            req = {
              user: memberUser,
              params: { roomId: room._id, memberUserId: memberUser._id }
            } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handleDeleteRoomMember(req, res).catch(reject);
          })
      );

      it('should return status 200', () => {
        expect(res.statusCode).toBe(200);
      });

      it('should return the updated room', () => {
        expect(res._getData()).toEqual({ room: mappedRoom });
      });

      it('should have not called mailService.sendRoomMemberRemovalNotificationEmail', () => {
        assert.notCalled(mailService.sendRoomMemberRemovalNotificationEmail);
      });
    });
  });

  describe('handleDeleteRoomInvitation', () => {
    const invitationId = uniqueId.create();

    describe('when the invitationId is not valid', () => {
      beforeEach(() => {
        roomService.getRoomInvitationById.withArgs(invitationId).resolves(null);

        req = { user, params: { invitationId } } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;
      });

      it('should throw NotFound', async () => {
        await expect(() => sut.handleDeleteRoomInvitation(req, res)).rejects.toThrow(NotFound);
      });
    });

    describe('when the user is not the room owner', () => {
      beforeEach(() => {
        const room = {
          name: 'my room',
          _id: uniqueId.create(),
          ownedBy: uniqueId.create()
        };
        const invitation = {
          _id: invitationId,
          roomId: room._id,
          email: 'max.mustermann@gtest.com'
        };

        roomService.getRoomById.withArgs(room._id).resolves(room);
        roomService.getRoomInvitationById.withArgs(invitationId).resolves(invitation);

        req = { user, params: { invitationId } } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;
      });

      it('should throw Forbidden', async () => {
        await expect(() => sut.handleDeleteRoomInvitation(req, res)).rejects.toThrow(Forbidden);
      });
    });

    describe('when the request is valid', () => {
      let mappedInvitations: { _id: string; roomId: string }[];

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            const room = {
              name: 'my room',
              _id: uniqueId.create(),
              ownedBy: user._id
            };
            const invitation = {
              _id: invitationId,
              roomId: room._id,
              email: 'max.mustermann@gtest.com'
            };

            const remainingInvitations = [{ _id: uniqueId.create(), roomId: room._id }];
            mappedInvitations = [...remainingInvitations];

            roomService.getRoomById.withArgs(room._id).resolves(room);
            roomService.getRoomInvitationById.withArgs(invitationId).resolves(invitation);
            roomService.deleteRoomInvitation.withArgs({ room, invitation }).resolves(remainingInvitations);
            clientDataMappingService.mapRoomInvitations.withArgs(remainingInvitations).returns(mappedInvitations);
            mailService.sendRoomInvitationDeletionNotificationEmail.resolves();

            req = { user, params: { invitationId } } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handleDeleteRoomInvitation(req, res).catch(reject);
          })
      );

      it('should return status 200', () => {
        expect(res.statusCode).toBe(200);
      });

      it('should return the remaining room invitations', () => {
        expect(res._getData()).toEqual({ invitations: mappedInvitations });
      });

      it('should have called mailService.sendRoomInvitationDeletionNotificationEmail', () => {
        assert.calledWith(mailService.sendRoomInvitationDeletionNotificationEmail, {
          roomName: 'my room',
          ownerName: 'dagobert-the-third',
          email: 'max.mustermann@gtest.com'
        });
      });
    });
  });

  describe('handlePostRoomMessage', () => {
    let room: DbRoom;

    describe('when the user is not the room owner', () => {
      beforeEach(() => {
        room = {
          _id: uniqueId.create(),
          name: 'Raum',
          slug: 'room-slug',
          ownedBy: 'other-user',
          isCollaborative: false,
          members: [],
          messages: [],
          documents: []
        } as unknown as DbRoom;

        roomService.getRoomById.resolves(room);

        req = {
          user,
          params: { roomId: room._id },
          body: { text: 'message text', emailNotification: false }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;
      });

      it('should throw Forbidden', async () => {
        await expect(() => sut.handlePostRoomMessage(req, res)).rejects.toThrow(Forbidden);
      });
    });

    describe('when the request is valid and emailNotification is set to false', () => {
      let updatedRoom: DbRoom;
      let mappedRoom: object;

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            room = {
              _id: uniqueId.create(),
              name: 'Raum',
              slug: 'room-slug',
              ownedBy: user._id,
              isCollaborative: false,
              members: [],
              messages: [],
              documents: []
            } as unknown as DbRoom;
            updatedRoom = cloneDeep(room);
            mappedRoom = cloneDeep(updatedRoom);

            roomService.getRoomById.resolves(room);
            roomService.createRoomMessage.resolves(updatedRoom);
            clientDataMappingService.mapRoom.resolves(mappedRoom);
            mailService.sendRoomMessageEmailsToMembers.resolves();

            req = {
              user,
              params: { roomId: room._id },
              body: { text: 'message text', emailNotification: false }
            } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handlePostRoomMessage(req, res).catch(reject);
          })
      );

      it('should call roomService.createRoomMessage', () => {
        assert.calledWith(roomService.createRoomMessage, { room, ...(req.body as object) });
      });

      it('should call mapRoom with the room returned by the service', () => {
        assert.calledWith(clientDataMappingService.mapRoom, { room: updatedRoom, viewingUser: user });
      });

      it('should not call mailService.sendRoomMessageEmailsToMembers', () => {
        assert.notCalled(mailService.sendRoomMessageEmailsToMembers);
      });

      it('should respond with status code 201', () => {
        expect(res.statusCode).toBe(201);
      });

      it('should respond with the mapped updated room', () => {
        expect(res._getData()).toEqual({ room: mappedRoom });
      });
    });

    describe('when the request is valid and emailNotification is set to true', () => {
      let updatedRoom: DbRoom;
      let mappedRoom: object;

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            room = {
              _id: uniqueId.create(),
              name: 'Raum',
              slug: 'room-slug',
              ownedBy: user._id,
              isCollaborative: false,
              members: [],
              messages: [],
              documents: []
            } as unknown as DbRoom;
            updatedRoom = cloneDeep(room);
            mappedRoom = cloneDeep(updatedRoom);

            roomService.getRoomById.resolves(room);
            roomService.createRoomMessage.resolves(updatedRoom);
            clientDataMappingService.mapRoom.resolves(mappedRoom);
            mailService.sendRoomMessageEmailsToMembers.resolves();

            req = {
              user,
              params: { roomId: room._id },
              body: { text: 'message text', emailNotification: true }
            } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handlePostRoomMessage(req, res).catch(reject);
          })
      );

      it('should call roomService.createRoomMessage', () => {
        assert.calledWith(roomService.createRoomMessage, { room, ...(req.body as object) });
      });

      it('should call mapRoom with the room returned by the service', () => {
        assert.calledWith(clientDataMappingService.mapRoom, { room: updatedRoom, viewingUser: user });
      });

      it('should call mailService.sendRoomMessageEmailsToMembers', () => {
        assert.calledWith(mailService.sendRoomMessageEmailsToMembers, { room });
      });

      it('should respond with status code 201', () => {
        expect(res.statusCode).toBe(201);
      });

      it('should respond with the mapped updated room', () => {
        expect(res._getData()).toEqual({ room: mappedRoom });
      });
    });
  });

  describe('handleDeleteRoomMessage', () => {
    let room: DbRoom;

    describe('when the user is not the room owner', () => {
      beforeEach(() => {
        room = {
          _id: uniqueId.create(),
          name: 'Raum',
          slug: 'room-slug',
          ownedBy: 'other-user',
          isCollaborative: false,
          members: [],
          messages: [
            {
              key: uniqueId.create()
            }
          ],
          documents: []
        } as unknown as DbRoom;

        roomService.getRoomById.resolves(room);

        req = {
          user,
          params: { roomId: room._id, messageKey: room.messages[0].key }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;
      });

      it('should throw Forbidden', async () => {
        await expect(() => sut.handleDeleteRoomMessage(req, res)).rejects.toThrow(Forbidden);
      });
    });

    describe('when the request is valid', () => {
      let updatedRoom: DbRoom;
      let mappedRoom: object;

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            room = {
              _id: uniqueId.create(),
              name: 'Raum',
              slug: 'room-slug',
              ownedBy: user._id,
              isCollaborative: false,
              members: [],
              messages: [
                {
                  key: uniqueId.create()
                }
              ],
              documents: []
            } as unknown as DbRoom;
            updatedRoom = cloneDeep(room);
            mappedRoom = cloneDeep(updatedRoom);

            roomService.getRoomById.resolves(room);
            roomService.deleteRoomMessage.resolves(updatedRoom);
            clientDataMappingService.mapRoom.resolves(mappedRoom);

            req = {
              user,
              params: { roomId: room._id, messageKey: room.messages[0].key }
            } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            sut.handleDeleteRoomMessage(req, res).catch(reject);
          })
      );

      it('should call roomService.deleteRoomMessage', () => {
        assert.calledWith(roomService.deleteRoomMessage, {
          room,
          messageKey: (req.params as { messageKey: string }).messageKey
        });
      });

      it('should call mapRoom with the room returned by the service', () => {
        assert.calledWith(clientDataMappingService.mapRoom, { room: updatedRoom, viewingUser: user });
      });

      it('should respond with status code 200', () => {
        expect(res.statusCode).toBe(200);
      });

      it('should respond with the mapped updated room', () => {
        expect(res._getData()).toEqual({ room: mappedRoom });
      });
    });
  });
});
