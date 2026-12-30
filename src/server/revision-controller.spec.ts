import type { MockResponse } from 'node-mocks-http';
import { type Stubbed, partial, type TestRequest } from '../test-types.ts';
import type { Request, Response } from 'express';
import type PageRenderer from './page-renderer.tsx';
import type RoomService from '../services/room-service.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { DbRoom } from '../domain/schemas/room-schemas.ts';
import type DocumentService from '../services/document-service.ts';
import type { ClientDocumentRevision } from '../ui/client-types.ts';
import type DocumentRequestService from '../services/document-request-service.ts';
import type ClientDataMappingService from '../services/client-data-mapping-service.ts';
import type { DbDocument, DbDocumentRevision } from '../domain/schemas/document-schemas.ts';
import httpErrors from 'http-errors';
import uniqueId from '../utils/unique-id.ts';
import { assert, createSandbox } from 'sinon';
import { ROLE } from '../domain/constants.ts';
import RevisionController from './revision-controller.ts';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const { NotFound, Forbidden } = httpErrors;

describe('revision-controller', () => {
  const sandbox = createSandbox();

  let clientDataMappingService: Stubbed<ClientDataMappingService>;
  let documentRequestService: Stubbed<DocumentRequestService>;
  let documentService: Stubbed<DocumentService>;
  let pageRenderer: Stubbed<PageRenderer>;
  let roomService: Stubbed<RoomService>;

  let revision: DbDocumentRevision;
  let document: DbDocument;
  let user: DbUser;
  let room: DbRoom;
  let req: TestRequest;
  let res: MockResponse<Response>;
  let sut: RevisionController;

  beforeEach(() => {
    documentService = {
      getDocumentById: sandbox.stub(),
      getDocumentRevisionById: sandbox.stub()
    } as unknown as Stubbed<DocumentService>;

    documentRequestService = {
      tryRegisterDocumentRevisionReadRequest: sandbox.stub()
    } as unknown as Stubbed<DocumentRequestService>;

    roomService = {
      getRoomById: sandbox.stub()
    } as unknown as Stubbed<RoomService>;

    clientDataMappingService = {
      mapDocOrRevision: sandbox.stub()
    } as unknown as Stubbed<ClientDataMappingService>;

    pageRenderer = {
      sendPage: sandbox.stub()
    } as unknown as Stubbed<PageRenderer>;

    res = {} as unknown as MockResponse<Response>;
    user = { _id: uniqueId.create() } as DbUser;
    room = { _id: uniqueId.create() } as DbRoom;
    document = { _id: uniqueId.create() } as DbDocument;
    revision = {
      _id: uniqueId.create(),
      documentId: document._id,
      slug: '',
      sections: []
    } as unknown as DbDocumentRevision;

    sut = new RevisionController(
      documentService,
      roomService,
      documentRequestService,
      clientDataMappingService,
      pageRenderer
    );
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('handleGetRevisionPage', () => {
    let mappedRevision: ClientDocumentRevision;

    beforeEach(() => {
      mappedRevision = { ...revision } as unknown as ClientDocumentRevision;
    });

    describe('when the revision does not exist', () => {
      beforeEach(() => {
        req = { user, params: { 0: '', id: revision._id } } as unknown as TestRequest;

        documentService.getDocumentRevisionById.withArgs(revision._id).resolves(null);
      });

      it('should not call documentRequestService.tryRegisterDocumentRevisionReadRequest', () => {
        assert.notCalled(documentRequestService.tryRegisterDocumentRevisionReadRequest);
      });

      it('should throw NotFound', async () => {
        await expect(() => sut.handleGetRevisionPage(req, res)).rejects.toThrow(NotFound);
      });
    });

    describe('when the revision is accessed anonymously', () => {
      beforeEach(() => {
        req = { user: null, params: { 0: '', id: revision._id } } as unknown as TestRequest;

        documentService.getDocumentById.withArgs(document._id).resolves(document);
        documentService.getDocumentRevisionById.withArgs(revision._id).resolves(revision);
        clientDataMappingService.mapDocOrRevision.withArgs(revision).resolves(mappedRevision);

        return sut.handleGetRevisionPage(req, {} as Response);
      });

      it('should call documentRequestService.tryRegisterDocumentRevisionReadRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentRevisionReadRequest, {
          documentRevision: revision,
          user: null
        });
      });

      it('should call pageRenderer.sendPage', () => {
        assert.calledWith(pageRenderer.sendPage, req, res, 'revision', { revision: mappedRevision });
      });
    });

    describe('when the revision is of a document belonging to a room that the user is not owner or member of', () => {
      beforeEach(() => {
        req = { user, params: { 0: '', id: revision._id } } as unknown as TestRequest;

        revision.roomId = room._id;
        room.ownedBy = uniqueId.create();
        room.members = [];

        roomService.getRoomById.withArgs(room._id).resolves(room);
        documentService.getDocumentById.withArgs(document._id).resolves(document);
        documentService.getDocumentRevisionById.withArgs(revision._id).resolves(revision);
      });

      it('should not call documentRequestService.tryRegisterDocumentRevisionReadRequest', () => {
        assert.notCalled(documentRequestService.tryRegisterDocumentRevisionReadRequest);
      });

      it('should throw Forbidden', async () => {
        await expect(() => sut.handleGetRevisionPage(req, res)).rejects.toThrow(Forbidden);
      });
    });

    describe('when the revision is of a document belonging to a room that the user is owner of', () => {
      beforeEach(() => {
        req = { user, params: { 0: '', id: revision._id } } as unknown as TestRequest;

        revision.roomId = room._id;
        room.ownedBy = user._id;
        room.members = [];

        roomService.getRoomById.withArgs(room._id).resolves(room);
        documentService.getDocumentById.withArgs(document._id).resolves(document);
        documentService.getDocumentRevisionById.withArgs(revision._id).resolves(revision);
        clientDataMappingService.mapDocOrRevision.withArgs(revision).resolves(mappedRevision);

        return sut.handleGetRevisionPage(req, {} as Response);
      });

      it('should call documentRequestService.tryRegisterDocumentRevisionReadRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentRevisionReadRequest, {
          documentRevision: revision,
          user
        });
      });

      it('should call pageRenderer.sendPage', () => {
        assert.calledWith(pageRenderer.sendPage, req, res, 'revision', { revision: mappedRevision });
      });
    });

    describe('when the revision is of a document belonging to a room that the user is member of', () => {
      beforeEach(() => {
        req = { user, params: { 0: '', id: revision._id } } as unknown as TestRequest;

        revision.roomId = room._id;
        room.ownedBy = uniqueId.create();
        room.members = [partial({ userId: user._id })];

        roomService.getRoomById.withArgs(room._id).resolves(room);
        documentService.getDocumentById.withArgs(document._id).resolves(document);
        documentService.getDocumentRevisionById.withArgs(revision._id).resolves(revision);
        clientDataMappingService.mapDocOrRevision.withArgs(revision).resolves(mappedRevision);

        return sut.handleGetRevisionPage(req, {} as Response);
      });

      it('should call documentRequestService.tryRegisterDocumentRevisionReadRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentRevisionReadRequest, {
          documentRevision: revision,
          user
        });
      });

      it('should call pageRenderer.sendPage', () => {
        assert.calledWith(pageRenderer.sendPage, req, res, 'revision', { revision: mappedRevision });
      });
    });

    describe('when the revision is of an archived document and the user does not have required permission', () => {
      beforeEach(() => {
        req = { user, params: { 0: '', id: revision._id } } as unknown as TestRequest;
        user.role = ROLE.user;

        document.publicContext = partial({ archived: true });

        roomService.getRoomById.withArgs(room._id).resolves(room);
        documentService.getDocumentById.withArgs(document._id).resolves(document);
        documentService.getDocumentRevisionById.withArgs(revision._id).resolves(revision);
        clientDataMappingService.mapDocOrRevision.withArgs(revision).resolves(mappedRevision);
      });

      it('should not call documentRequestService.tryRegisterDocumentRevisionReadRequest', () => {
        assert.notCalled(documentRequestService.tryRegisterDocumentRevisionReadRequest);
      });

      it('should throw NotFound', async () => {
        await expect(() => sut.handleGetRevisionPage(req, res)).rejects.toThrow(NotFound);
      });
    });

    describe('when the revision is of an archived document and the user has required permission', () => {
      beforeEach(() => {
        req = { user, params: { 0: '', id: revision._id } } as unknown as TestRequest;
        user.role = ROLE.maintainer;

        document.publicContext = partial({ archived: true });

        roomService.getRoomById.withArgs(room._id).resolves(room);
        documentService.getDocumentById.withArgs(document._id).resolves(document);
        documentService.getDocumentRevisionById.withArgs(revision._id).resolves(revision);
        clientDataMappingService.mapDocOrRevision.withArgs(revision).resolves(mappedRevision);

        return sut.handleGetRevisionPage(req, {} as Response);
      });

      it('should call documentRequestService.tryRegisterDocumentRevisionReadRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentRevisionReadRequest, {
          documentRevision: revision,
          user
        });
      });

      it('should call pageRenderer.sendPage', () => {
        assert.calledWith(pageRenderer.sendPage, req, res, 'revision', { revision: mappedRevision });
      });
    });
  });
});
