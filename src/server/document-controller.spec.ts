import type { MockResponse } from 'node-mocks-http';
import { type Stubbed, partial, type TestRequest } from '../test-types.ts';
import type { Request, Response } from 'express';
import type PageRenderer from './page-renderer.tsx';
import type RoomService from '../services/room-service.ts';
import type ServerConfig from '../bootstrap/server-config.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { DbRoom } from '../domain/schemas/room-schemas.ts';
import type SettingService from '../services/setting-service.ts';
import type DocumentService from '../services/document-service.ts';
import type { ClientDocument, ClientRoom } from '../ui/client-types.ts';
import type { DbDocumentRating } from '../stores/document-rating-store.ts';
import type DocumentRatingService from '../services/document-rating-service.ts';
import type DocumentRequestService from '../services/document-request-service.ts';
import type DocumentCategoryService from '../services/document-category-service.ts';
import type ClientDataMappingService from '../services/client-data-mapping-service.ts';
import type { DbDocumentCategory } from '../domain/schemas/document-category-schemas.ts';
import type { DbDocument, DbDocumentSection, DbDocumentRevision } from '../domain/schemas/document-schemas.ts';
import httpErrors from 'http-errors';
import httpMocks from 'node-mocks-http';
import { EventEmitter } from 'node:events';
import uniqueId from '../utils/unique-id.ts';
import { ROLE } from '../domain/constants.ts';
import { assert, createSandbox } from 'sinon';
import DocumentController from './document-controller.ts';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const { NotFound, Forbidden, Unauthorized } = httpErrors;

describe('document-controller', () => {
  const sandbox = createSandbox();

  let clientDataMappingService: Stubbed<ClientDataMappingService>;
  let documentCategoryService: Stubbed<DocumentCategoryService>;
  let documentRequestService: Stubbed<DocumentRequestService>;
  let documentRatingService: Stubbed<DocumentRatingService>;
  let documentService: Stubbed<DocumentService>;
  let settingService: Stubbed<SettingService>;
  let serverConfig: ServerConfig;
  let pageRenderer: Stubbed<PageRenderer>;
  let roomService: Stubbed<RoomService>;

  let documentCategories: DbDocumentCategory[];
  let documentRating: DbDocumentRating;
  let user: DbUser;
  let room: DbRoom;
  let doc: DbDocument;
  let req: TestRequest;
  let res: MockResponse<Response>;
  let sut: DocumentController;

  beforeEach(() => {
    documentService = {
      createDocument: sandbox.stub(),
      getDocumentById: sandbox.stub(),
      hardDeletePrivateDocument: sandbox.stub()
    } as unknown as Stubbed<DocumentService>;

    roomService = {
      getRoomById: sandbox.stub(),
      getSingleRoomMediaOverview: sandbox.stub()
    } as unknown as Stubbed<RoomService>;

    documentRatingService = {
      getDocumentRatingByDocumentId: sandbox.stub()
    } as unknown as Stubbed<DocumentRatingService>;

    documentRequestService = {
      tryRegisterDocumentReadRequest: sandbox.stub(),
      tryRegisterDocumentWriteRequest: sandbox.stub()
    } as unknown as Stubbed<DocumentRequestService>;

    documentCategoryService = {
      getDocumentCategoriesByDocumentId: sandbox.stub()
    } as unknown as Stubbed<DocumentCategoryService>;

    clientDataMappingService = {
      mapRoom: sandbox.stub(),
      mapDocOrRevision: sandbox.stub(),
      mapDocsOrRevisions: sandbox.stub(),
      mapDocumentCategories: sandbox.stub(),
      createProposedSections: sandbox.stub(),
      mapSingleRoomMediaOverview: sandbox.stub()
    } as unknown as Stubbed<ClientDataMappingService>;

    settingService = {
      getAllSettings: sandbox.stub()
    } as unknown as Stubbed<SettingService>;

    pageRenderer = {
      sendPage: sandbox.stub()
    } as unknown as Stubbed<PageRenderer>;

    serverConfig = {
      disabledFeatures: []
    } as ServerConfig;

    user = { _id: uniqueId.create() } as DbUser;
    room = { _id: uniqueId.create() } as DbRoom;
    doc = {
      _id: uniqueId.create(),
      roomId: null,
      slug: '',
      sections: [],
      publicContext: {
        protected: false
      }
    } as unknown as DbDocument;
    documentCategories = [
      {
        _id: uniqueId.create(),
        name: 'Worth reading',
        iconUrl: 'cdn://some-place/some-icon.svg',
        description: 'Lorem ipsum'
      }
    ] as DbDocumentCategory[];
    documentRating = {
      _id: null,
      documentId: doc._id,
      ratingsCount: 0,
      averageRating: null
    } as unknown as DbDocumentRating;

    documentCategoryService.getDocumentCategoriesByDocumentId.withArgs(doc._id).resolves(documentCategories);
    clientDataMappingService.mapDocumentCategories.withArgs(documentCategories).resolves(documentCategories);
    documentRatingService.getDocumentRatingByDocumentId.withArgs(doc._id).resolves(documentRating);

    sut = new DocumentController(
      documentService,
      roomService,
      documentRatingService,
      documentRequestService,
      documentCategoryService,
      clientDataMappingService,
      settingService,
      pageRenderer,
      serverConfig
    );
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('handleGetDocPage', () => {
    let mappedRoom: ClientRoom;
    let mappedDocument: DbDocument;
    let templateSections: DbDocumentSection[];
    let templateDocument: DbDocument;
    let mappedTemplateDocument: DbDocument;
    let roomMediaOverview: { storagePlan: { maxBytes: number }; usedBytes: number } | null;
    let roomMediaContext: object | null;
    let mappedRoomMediaOverview: { storagePlan: { maxBytes: number }; usedBytes: number } | null;

    describe('when the document does not exist', () => {
      beforeEach(() => {
        req = {
          user,
          params: { documentId: doc._id },
          query: {}
        } as unknown as TestRequest;

        documentService.getDocumentById.withArgs(doc._id).resolves(null);
      });

      it('should throw NotFound', async () => {
        await expect(() => sut.handleGetDocPage(req, {} as Response)).rejects.toThrow(NotFound);
      });
    });

    describe('when the document slug is different than the URL slug', () => {
      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = {
              user,
              params: { slug: ['other-slug'], documentId: doc._id },
              query: { view: 'edit', templateDocumentId: uniqueId.create() }
            } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            doc.slug = 'doc-slug';

            documentService.getDocumentById.withArgs(doc._id).resolves(doc);

            sut.handleGetDocPage(req, res).catch(reject);
          })
      );

      it('should not call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.notCalled(documentRequestService.tryRegisterDocumentReadRequest);
      });

      it('should redirect to the correct document url', () => {
        const query = req.query as { view: string; templateDocumentId: string };
        expect(res.statusCode).toBe(301);
        expect(res._getRedirectUrl()).toBe(
          `/docs/${doc._id}/${doc.slug}?view=${query.view}&templateDocumentId=${query.templateDocumentId}`
        );
      });
    });

    describe('when the template document does not exist', () => {
      beforeEach(() => {
        req = {
          user,
          params: { documentId: doc._id },
          query: { templateDocumentId: uniqueId.create() }
        } as unknown as TestRequest;

        documentService.getDocumentById.withArgs(doc._id).resolves(doc);
        documentService.getDocumentById
          .withArgs((req.query as { templateDocumentId: string }).templateDocumentId)
          .resolves(null);
      });

      it('should not call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.notCalled(documentRequestService.tryRegisterDocumentReadRequest);
      });

      it('should throw NotFound', async () => {
        await expect(() => sut.handleGetDocPage(req, {} as Response)).rejects.toThrow(NotFound);
      });
    });

    describe('when the template document exists but the document already contains sections', () => {
      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            templateDocument = { _id: uniqueId.create(), roomId: null } as DbDocument;
            req = {
              user,
              params: { slug: ['doc-slug'], documentId: doc._id },
              query: { templateDocumentId: templateDocument._id }
            } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            doc.slug = 'doc-slug';
            doc.sections = [partial({})];

            documentService.getDocumentById.withArgs(doc._id).resolves(doc);
            documentService.getDocumentById.withArgs(templateDocument._id).resolves(templateDocument);

            sut.handleGetDocPage(req, res).catch(reject);
          })
      );

      it('should not call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.notCalled(documentRequestService.tryRegisterDocumentReadRequest);
      });

      it('should redirect to the original document url', () => {
        expect(res.statusCode).toBe(302);
        expect(res._getRedirectUrl()).toBe(`/docs/${doc._id}/${doc.slug}`);
      });
    });

    describe("when the view query param is not 'edit'", () => {
      beforeEach(() => {
        templateDocument = { _id: uniqueId.create(), roomId: null } as DbDocument;
        req = {
          user,
          params: { slug: ['doc-slug'], documentId: doc._id },
          query: { view: 'other', templateDocumentId: templateDocument._id }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;

        doc.slug = 'doc-slug';

        roomMediaOverview = null;
        mappedRoomMediaOverview = null;
        templateSections = [partial({})];
        mappedDocument = { ...doc };
        mappedTemplateDocument = { ...templateDocument };
        roomMediaContext = null;

        documentService.getDocumentById.withArgs(doc._id).resolves(doc);
        documentService.getDocumentById.withArgs(templateDocument._id).resolves(templateDocument);

        roomService.getSingleRoomMediaOverview.resolves(roomMediaOverview);

        clientDataMappingService.mapDocsOrRevisions.resolves([mappedDocument, mappedTemplateDocument]);
        clientDataMappingService.createProposedSections.returns(templateSections);
        clientDataMappingService.mapSingleRoomMediaOverview.returns(roomMediaOverview);
        pageRenderer.sendPage.resolves();

        return sut.handleGetDocPage(req, res);
      });

      it('should call clientDataMappingService.mapDocsOrRevisions', () => {
        assert.calledWith(clientDataMappingService.mapDocsOrRevisions, [doc, templateDocument], user);
      });

      it('should call clientDataMappingService.createProposedSections', () => {
        assert.calledWith(clientDataMappingService.createProposedSections, mappedTemplateDocument, null);
      });

      it('should call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.calledWith(documentCategoryService.getDocumentCategoriesByDocumentId, doc._id);
      });

      it('should call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.calledWith(documentRatingService.getDocumentRatingByDocumentId, doc._id);
      });

      it('should call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentReadRequest, { document: doc, user });
      });

      it('should call pageRenderer.sendPage', () => {
        assert.calledWith(pageRenderer.sendPage, req, res, 'document', {
          doc: mappedDocument,
          documentCategories,
          documentRating,
          room: null,
          templateSections,
          roomMediaContext
        });
      });
    });

    describe('when the template document belongs to a room and the user is not authenticated', () => {
      beforeEach(() => {
        templateDocument = { _id: uniqueId.create(), roomId: room._id } as DbDocument;
        req = {
          user: null,
          params: { slug: ['doc-slug'], documentId: doc._id },
          query: { view: 'view', templateDocumentId: templateDocument._id }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;

        doc.slug = 'doc-slug';
        doc.roomId = null;
        room.ownedBy = uniqueId.create();
        room.members = [];
        roomMediaOverview = { storagePlan: { maxBytes: 50 }, usedBytes: 25 };
        mappedRoomMediaOverview = { ...roomMediaOverview };

        roomService.getSingleRoomMediaOverview.resolves(roomMediaOverview);
        roomService.getRoomById.withArgs(room._id).resolves(room);
        documentService.getDocumentById.withArgs(doc._id).resolves(doc);
        documentService.getDocumentById.withArgs(templateDocument._id).resolves(templateDocument);
        clientDataMappingService.mapSingleRoomMediaOverview.returns(mappedRoomMediaOverview);

        pageRenderer.sendPage.resolves();
      });

      it('should not call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.notCalled(documentCategoryService.getDocumentCategoriesByDocumentId);
      });

      it('should not call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.notCalled(documentRatingService.getDocumentRatingByDocumentId);
      });

      it('should not call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.notCalled(documentRequestService.tryRegisterDocumentReadRequest);
      });

      it('should throw Unauthorized', async () => {
        await expect(() => sut.handleGetDocPage(req, {} as Response)).rejects.toThrow(Unauthorized);
      });
    });

    describe('when the template document belongs to a room and the user is not a room owner or member', () => {
      beforeEach(() => {
        templateDocument = { _id: uniqueId.create(), roomId: room._id, roomContext: { draft: false } } as DbDocument;
        req = {
          user,
          params: { slug: ['doc-slug'], documentId: doc._id },
          query: { view: 'view', templateDocumentId: templateDocument._id }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;

        doc.slug = 'doc-slug';
        doc.roomId = null;
        room.ownedBy = uniqueId.create();
        room.members = [];
        roomMediaOverview = { storagePlan: { maxBytes: 50 }, usedBytes: 25 };
        mappedRoomMediaOverview = { ...roomMediaOverview };

        roomService.getSingleRoomMediaOverview.resolves(roomMediaOverview);
        roomService.getRoomById.withArgs(room._id).resolves(room);
        documentService.getDocumentById.withArgs(doc._id).resolves(doc);
        documentService.getDocumentById.withArgs(templateDocument._id).resolves(templateDocument);
        clientDataMappingService.mapSingleRoomMediaOverview.returns(mappedRoomMediaOverview);

        pageRenderer.sendPage.resolves();
      });

      it('should not call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.notCalled(documentCategoryService.getDocumentCategoriesByDocumentId);
      });

      it('should not call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.notCalled(documentRatingService.getDocumentRatingByDocumentId);
      });

      it('should not call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.notCalled(documentRequestService.tryRegisterDocumentReadRequest);
      });

      it('should throw Forbidden', async () => {
        await expect(() => sut.handleGetDocPage(req, {} as Response)).rejects.toThrow(Forbidden);
      });
    });

    describe('when the template document belongs to a room and the user is the room owner', () => {
      beforeEach(() => {
        templateDocument = { _id: uniqueId.create(), roomId: room._id, roomContext: { draft: false } } as DbDocument;
        req = {
          user,
          params: { slug: ['doc-slug'], documentId: doc._id },
          query: { view: 'view', templateDocumentId: templateDocument._id }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;

        doc.slug = 'doc-slug';
        doc.roomId = null;
        room.ownedBy = user._id;
        room.members = [];

        templateSections = [partial({})];
        mappedRoom = { ...room } as unknown as ClientRoom;
        mappedDocument = { ...doc };
        mappedTemplateDocument = { ...templateDocument };

        roomService.getSingleRoomMediaOverview.resolves(roomMediaOverview);
        roomService.getRoomById.withArgs(room._id).resolves(room);
        documentService.getDocumentById.withArgs(doc._id).resolves(doc);
        documentService.getDocumentById.withArgs(templateDocument._id).resolves(templateDocument);

        clientDataMappingService.mapRoom.resolves(mappedRoom);
        clientDataMappingService.mapDocsOrRevisions.resolves([mappedDocument, mappedTemplateDocument]);
        clientDataMappingService.createProposedSections.returns(templateSections);
        clientDataMappingService.mapSingleRoomMediaOverview.returns(mappedRoomMediaOverview);
        pageRenderer.sendPage.resolves();

        return sut.handleGetDocPage(req, res);
      });

      it('should call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.calledWith(documentCategoryService.getDocumentCategoriesByDocumentId, doc._id);
      });

      it('should call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.calledWith(documentRatingService.getDocumentRatingByDocumentId, doc._id);
      });

      it('should call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentReadRequest, { document: doc, user });
      });

      it('should call pageRenderer.sendPage', () => {
        assert.calledWith(pageRenderer.sendPage, req, res, 'document', {
          doc: mappedDocument,
          documentCategories,
          documentRating,
          room: null,
          templateSections,
          roomMediaContext: null
        });
      });
    });

    describe('when the template document belongs to a room and the user is a room member', () => {
      beforeEach(() => {
        templateDocument = { _id: uniqueId.create(), roomId: room._id, roomContext: { draft: false } } as DbDocument;
        req = {
          user,
          params: { slug: ['doc-slug'], documentId: doc._id },
          query: { view: 'view', templateDocumentId: templateDocument._id }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;

        doc.slug = 'doc-slug';
        doc.roomId = null;
        room.ownedBy = uniqueId.create();
        room.members = [partial({ userId: user._id })];

        templateSections = [partial({})];
        mappedRoom = { ...room } as unknown as ClientRoom;
        mappedDocument = { ...doc };
        mappedTemplateDocument = { ...templateDocument };

        roomService.getSingleRoomMediaOverview.resolves(roomMediaOverview);
        roomService.getRoomById.withArgs(room._id).resolves(room);
        documentService.getDocumentById.withArgs(doc._id).resolves(doc);
        documentService.getDocumentById.withArgs(templateDocument._id).resolves(templateDocument);

        clientDataMappingService.mapRoom.resolves(mappedRoom);
        clientDataMappingService.mapDocsOrRevisions.resolves([mappedDocument, mappedTemplateDocument]);
        clientDataMappingService.createProposedSections.returns(templateSections);
        clientDataMappingService.mapSingleRoomMediaOverview.returns(mappedRoomMediaOverview);
        pageRenderer.sendPage.resolves();

        return sut.handleGetDocPage(req, res);
      });

      it('should call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.calledWith(documentCategoryService.getDocumentCategoriesByDocumentId, doc._id);
      });

      it('should call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.calledWith(documentRatingService.getDocumentRatingByDocumentId, doc._id);
      });

      it('should call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentReadRequest, { document: doc, user });
      });

      it('should call pageRenderer.sendPage', () => {
        assert.calledWith(pageRenderer.sendPage, req, res, 'document', {
          doc: mappedDocument,
          documentCategories,
          documentRating,
          room: null,
          templateSections,
          roomMediaContext: null
        });
      });
    });

    describe('when the document belongs to a room and the user is not authenticated', () => {
      beforeEach(() => {
        templateDocument = { _id: uniqueId.create(), roomId: null } as DbDocument;
        req = {
          user: null,
          params: { slug: ['doc-slug'], documentId: doc._id },
          query: { view: 'view', templateDocumentId: templateDocument._id }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;

        doc.slug = 'doc-slug';
        doc.roomId = room._id;
        doc.roomContext = { draft: false, inputSubmittingDisabled: false };
        room.ownedBy = user._id;
        room.members = [];

        templateSections = [partial({})];
        mappedRoom = { ...room } as unknown as ClientRoom;
        mappedDocument = { ...doc };
        mappedTemplateDocument = { ...templateDocument };

        roomService.getRoomById.withArgs(room._id).resolves(room);
        documentService.getDocumentById.withArgs(doc._id).resolves(doc);
        documentService.getDocumentById.withArgs(templateDocument._id).resolves(templateDocument);

        clientDataMappingService.mapRoom.resolves(mappedRoom);
        clientDataMappingService.mapDocsOrRevisions.resolves([mappedDocument, mappedTemplateDocument]);
        clientDataMappingService.createProposedSections.returns(templateSections);
        pageRenderer.sendPage.resolves();
      });

      it('should not call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.notCalled(documentCategoryService.getDocumentCategoriesByDocumentId);
      });

      it('should not call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.notCalled(documentRatingService.getDocumentRatingByDocumentId);
      });

      it('should not call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.notCalled(documentRequestService.tryRegisterDocumentReadRequest);
      });

      it('should throw Unauthorized', async () => {
        await expect(() => sut.handleGetDocPage(req, {} as Response)).rejects.toThrow(Unauthorized);
      });
    });

    describe('when the document belongs to a room and the user is not a room owner or member', () => {
      beforeEach(() => {
        req = {
          user,
          params: { slug: ['doc-slug'], documentId: doc._id },
          query: { view: 'view' }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;

        doc.slug = 'doc-slug';
        doc.roomId = room._id;
        doc.roomContext = { draft: false, inputSubmittingDisabled: false };
        room.ownedBy = uniqueId.create();
        room.members = [];

        mappedRoom = { ...room } as unknown as ClientRoom;
        mappedDocument = { ...doc };

        roomService.getRoomById.withArgs(room._id).resolves(room);
        documentService.getDocumentById.withArgs(doc._id).resolves(doc);

        clientDataMappingService.mapRoom.resolves(mappedRoom);
        clientDataMappingService.mapDocsOrRevisions.resolves([mappedDocument]);
        pageRenderer.sendPage.resolves();
      });

      it('should not call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.notCalled(documentCategoryService.getDocumentCategoriesByDocumentId);
      });

      it('should not call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.notCalled(documentRatingService.getDocumentRatingByDocumentId);
      });

      it('should not call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.notCalled(documentRequestService.tryRegisterDocumentReadRequest);
      });

      it('should throw Forbidden', async () => {
        await expect(() => sut.handleGetDocPage(req, {} as Response)).rejects.toThrow(Forbidden);
      });
    });

    describe('when the document belongs to a room, is in draft state, and the user is a room member', () => {
      beforeEach(() => {
        req = {
          user,
          params: { slug: ['doc-slug'], documentId: doc._id },
          query: { view: 'view' }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;

        doc.slug = 'doc-slug';
        doc.roomId = room._id;
        doc.roomContext = { draft: true, inputSubmittingDisabled: false };
        room.ownedBy = uniqueId.create();
        room.members = [partial({ userId: user._id })];

        mappedRoom = { ...room } as unknown as ClientRoom;
        mappedDocument = { ...doc };

        roomService.getRoomById.withArgs(room._id).resolves(room);
        documentService.getDocumentById.withArgs(doc._id).resolves(doc);

        clientDataMappingService.mapRoom.resolves(mappedRoom);
        clientDataMappingService.mapDocsOrRevisions.resolves([mappedDocument]);
        pageRenderer.sendPage.resolves();
      });

      it('should not call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.notCalled(documentCategoryService.getDocumentCategoriesByDocumentId);
      });

      it('should not call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.notCalled(documentRatingService.getDocumentRatingByDocumentId);
      });

      it('should not call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.notCalled(documentRequestService.tryRegisterDocumentReadRequest);
      });

      it('should throw Forbidden', async () => {
        await expect(() => sut.handleGetDocPage(req, {} as Response)).rejects.toThrow(Forbidden);
      });
    });

    describe('when the document belongs to a room, is in draft state, and the user is the room owner', () => {
      beforeEach(() => {
        templateDocument = { _id: uniqueId.create(), roomId: null } as DbDocument;
        req = {
          user,
          params: { slug: ['doc-slug'], documentId: doc._id },
          query: { view: 'view', templateDocumentId: templateDocument._id }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;

        doc.slug = 'doc-slug';
        doc.roomId = room._id;
        doc.roomContext = { draft: true, inputSubmittingDisabled: false };
        room.ownedBy = user._id;
        room.members = [];

        templateSections = [partial({})];
        mappedRoom = { ...room } as unknown as ClientRoom;
        mappedDocument = { ...doc };
        mappedTemplateDocument = { ...templateDocument };
        roomMediaOverview = { storagePlan: { maxBytes: 50 }, usedBytes: 25 };
        mappedRoomMediaOverview = { ...roomMediaOverview };
        roomMediaContext = {
          singleRoomMediaOverview: roomMediaOverview,
          isDeletionEnabled: true
        };

        roomService.getSingleRoomMediaOverview.resolves(roomMediaOverview);
        roomService.getRoomById.withArgs(room._id).resolves(room);
        documentService.getDocumentById.withArgs(doc._id).resolves(doc);
        documentService.getDocumentById.withArgs(templateDocument._id).resolves(templateDocument);

        clientDataMappingService.mapRoom.resolves(mappedRoom);
        clientDataMappingService.mapDocsOrRevisions.resolves([mappedDocument, mappedTemplateDocument]);
        clientDataMappingService.createProposedSections.returns(templateSections);
        clientDataMappingService.mapSingleRoomMediaOverview.returns(mappedRoomMediaOverview);

        pageRenderer.sendPage.resolves();

        return sut.handleGetDocPage(req, res);
      });

      it('should not call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.notCalled(documentCategoryService.getDocumentCategoriesByDocumentId);
      });

      it('should not call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.notCalled(documentRatingService.getDocumentRatingByDocumentId);
      });

      it('should call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentReadRequest, { document: doc, user });
      });

      it('should call pageRenderer.sendPage', () => {
        assert.calledWith(pageRenderer.sendPage, req, res, 'document', {
          doc: mappedDocument,
          documentCategories: [],
          documentRating: null,
          room: mappedRoom,
          templateSections,
          roomMediaContext
        });
      });
    });

    describe('when the document belongs to a room and the user is the room owner', () => {
      beforeEach(() => {
        templateDocument = { _id: uniqueId.create(), roomId: null } as DbDocument;
        req = {
          user,
          params: { slug: ['doc-slug'], documentId: doc._id },
          query: { view: 'view', templateDocumentId: templateDocument._id }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;

        doc.slug = 'doc-slug';
        doc.roomId = room._id;
        doc.roomContext = { draft: false, inputSubmittingDisabled: false };
        room.ownedBy = user._id;
        room.members = [];

        templateSections = [partial({})];
        mappedRoom = { ...room } as unknown as ClientRoom;
        mappedDocument = { ...doc };
        mappedTemplateDocument = { ...templateDocument };
        roomMediaOverview = { storagePlan: { maxBytes: 50 }, usedBytes: 25 };
        mappedRoomMediaOverview = { ...roomMediaOverview };
        roomMediaContext = {
          singleRoomMediaOverview: roomMediaOverview,
          isDeletionEnabled: true
        };

        roomService.getSingleRoomMediaOverview.resolves(roomMediaOverview);
        roomService.getRoomById.withArgs(room._id).resolves(room);
        documentService.getDocumentById.withArgs(doc._id).resolves(doc);
        documentService.getDocumentById.withArgs(templateDocument._id).resolves(templateDocument);

        clientDataMappingService.mapRoom.resolves(mappedRoom);
        clientDataMappingService.mapDocsOrRevisions.resolves([mappedDocument, mappedTemplateDocument]);
        clientDataMappingService.createProposedSections.returns(templateSections);
        clientDataMappingService.mapSingleRoomMediaOverview.returns(mappedRoomMediaOverview);

        pageRenderer.sendPage.resolves();

        return sut.handleGetDocPage(req, res);
      });

      it('should not call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.notCalled(documentCategoryService.getDocumentCategoriesByDocumentId);
      });

      it('should not call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.notCalled(documentRatingService.getDocumentRatingByDocumentId);
      });

      it('should call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentReadRequest, { document: doc, user });
      });

      it('should call pageRenderer.sendPage', () => {
        assert.calledWith(pageRenderer.sendPage, req, res, 'document', {
          doc: mappedDocument,
          documentCategories: [],
          documentRating: null,
          room: mappedRoom,
          templateSections,
          roomMediaContext
        });
      });
    });

    describe('when the document belongs to a room and the user is a room member', () => {
      beforeEach(() => {
        templateDocument = { _id: uniqueId.create(), roomId: null } as DbDocument;
        req = {
          user,
          params: { slug: ['doc-slug'], documentId: doc._id },
          query: { view: 'view', templateDocumentId: templateDocument._id }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;

        doc.slug = 'doc-slug';
        doc.roomId = room._id;
        doc.roomContext = { draft: false, inputSubmittingDisabled: false };
        room.ownedBy = uniqueId.create();
        room.members = [partial({ userId: user._id })];

        templateSections = [partial({})];
        mappedRoom = { ...room } as unknown as ClientRoom;
        mappedDocument = { ...doc };
        mappedTemplateDocument = { ...templateDocument };
        roomMediaOverview = { storagePlan: { maxBytes: 50 }, usedBytes: 25 };
        mappedRoomMediaOverview = { ...roomMediaOverview };
        roomMediaContext = {
          singleRoomMediaOverview: roomMediaOverview,
          isDeletionEnabled: false
        };

        roomService.getSingleRoomMediaOverview.resolves(roomMediaOverview);
        roomService.getRoomById.withArgs(room._id).resolves(room);
        documentService.getDocumentById.withArgs(doc._id).resolves(doc);
        documentService.getDocumentById.withArgs(templateDocument._id).resolves(templateDocument);

        clientDataMappingService.mapRoom.resolves(mappedRoom);
        clientDataMappingService.mapDocsOrRevisions.resolves([mappedDocument, mappedTemplateDocument]);
        clientDataMappingService.createProposedSections.returns(templateSections);
        clientDataMappingService.mapSingleRoomMediaOverview.returns(mappedRoomMediaOverview);

        pageRenderer.sendPage.resolves();

        return sut.handleGetDocPage(req, res);
      });

      it('should not call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.notCalled(documentCategoryService.getDocumentCategoriesByDocumentId);
      });

      it('should not call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.notCalled(documentRatingService.getDocumentRatingByDocumentId);
      });

      it('should call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentReadRequest, { document: doc, user });
      });

      it('should call pageRenderer.sendPage', () => {
        assert.calledWith(pageRenderer.sendPage, req, res, 'document', {
          doc: mappedDocument,
          documentCategories: [],
          documentRating: null,
          room: mappedRoom,
          templateSections,
          roomMediaContext
        });
      });
    });

    describe("when the view query param is 'edit'", () => {
      let documentRevision: DbDocumentRevision;

      beforeEach(() => {
        templateDocument = { _id: uniqueId.create(), roomId: null } as DbDocument;
        req = {
          user,
          params: { slug: ['doc-slug'], documentId: doc._id },
          query: { view: 'edit', templateDocumentId: templateDocument._id }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;

        documentRevision = { _id: uniqueId.create() } as DbDocumentRevision;

        doc.slug = 'doc-slug';
        doc.revision = documentRevision._id;

        templateSections = [partial({})];
        mappedDocument = { ...doc };
        mappedTemplateDocument = { ...templateDocument };

        documentService.getDocumentById.withArgs(doc._id).resolves(doc);
        documentService.getDocumentById.withArgs(templateDocument._id).resolves(templateDocument);

        clientDataMappingService.mapDocsOrRevisions.resolves([mappedDocument, mappedTemplateDocument]);

        clientDataMappingService.createProposedSections.returns(templateSections);
        pageRenderer.sendPage.resolves();

        return sut.handleGetDocPage(req, res);
      });

      it('should call clientDataMappingService.mapDocsOrRevisions', () => {
        assert.calledWith(clientDataMappingService.mapDocsOrRevisions, [doc, templateDocument], user);
      });

      it('should call clientDataMappingService.createProposedSections', () => {
        assert.calledWith(clientDataMappingService.createProposedSections, mappedTemplateDocument, null);
      });

      it('should call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.calledWith(documentCategoryService.getDocumentCategoriesByDocumentId, doc._id);
      });

      it('should call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.calledWith(documentRatingService.getDocumentRatingByDocumentId, doc._id);
      });

      it('should call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentReadRequest, { document: doc, user });
      });

      it('should call pageRenderer.sendPage', () => {
        assert.calledWith(pageRenderer.sendPage, req, res, 'document', {
          doc: mappedDocument,
          documentCategories,
          documentRating,
          room: null,
          templateSections,
          roomMediaContext: null
        });
      });
    });

    describe("when the view query param is 'edit' but the doc is archived (thus non-editable) and the user has required permission", () => {
      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = {
              user,
              params: { slug: ['doc-slug'], documentId: doc._id },
              query: { view: 'edit' }
            } as unknown as TestRequest;
            user.role = ROLE.maintainer;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            doc.slug = 'doc-slug';
            doc.publicContext!.archived = true;

            documentService.getDocumentById.withArgs(doc._id).resolves(doc);

            pageRenderer.sendPage.resolves();

            sut.handleGetDocPage(req, res).catch(reject);
          })
      );

      it('should not call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.notCalled(documentCategoryService.getDocumentCategoriesByDocumentId);
      });

      it('should not call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.notCalled(documentRatingService.getDocumentRatingByDocumentId);
      });

      it('should not call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.notCalled(documentRequestService.tryRegisterDocumentReadRequest);
      });

      it('should redirect to the document url in display mode', () => {
        expect(res._getRedirectUrl()).toBe(`/docs/${doc._id}/${doc.slug}`);
      });
    });

    describe('when the the doc is archived (thus non-editable) and the user does not have required permission', () => {
      beforeEach(() => {
        req = {
          user,
          params: { slug: ['doc-slug'], documentId: doc._id },
          query: { view: 'view' }
        } as unknown as TestRequest;
        user.role = ROLE.user;
        res = {} as unknown as MockResponse<Response>;

        doc.slug = 'doc-slug';
        doc.publicContext!.archived = true;

        documentService.getDocumentById.withArgs(doc._id).resolves(doc);

        pageRenderer.sendPage.resolves();
      });

      it('should not call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.notCalled(documentCategoryService.getDocumentCategoriesByDocumentId);
      });

      it('should not call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.notCalled(documentRatingService.getDocumentRatingByDocumentId);
      });

      it('should not call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.notCalled(documentRequestService.tryRegisterDocumentReadRequest);
      });

      it('should throw NotFound', async () => {
        await expect(() => sut.handleGetDocPage(req, {} as Response)).rejects.toThrow(NotFound);
      });
    });

    describe('when the the doc is archived (thus non-editable) and the user does not have required permission but a redirect is specified', () => {
      const archiveRedirectionDocumentId = uniqueId.create();

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = {
              user,
              params: { slug: ['doc-slug'], documentId: doc._id },
              query: { view: 'view' }
            } as unknown as TestRequest;
            user.role = ROLE.user;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            doc.slug = 'doc-slug';
            doc.publicContext!.archived = true;
            doc.publicContext!.archiveRedirectionDocumentId = archiveRedirectionDocumentId;

            documentService.getDocumentById.withArgs(doc._id).resolves(doc);

            pageRenderer.sendPage.resolves();

            sut.handleGetDocPage(req, res).catch(reject);
          })
      );

      it('should not call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.notCalled(documentCategoryService.getDocumentCategoriesByDocumentId);
      });

      it('should not call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.notCalled(documentRatingService.getDocumentRatingByDocumentId);
      });

      it('should not call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.notCalled(documentRequestService.tryRegisterDocumentReadRequest);
      });

      it('should redirect to the correct document url', () => {
        expect(res.statusCode).toBe(302);
        expect(res._getRedirectUrl()).toBe(`/docs/${archiveRedirectionDocumentId}`);
      });
    });

    describe("when the view query param is 'edit' but no templateDocumentId is provided", () => {
      let documentRevision: DbDocumentRevision;

      beforeEach(() => {
        templateDocument = { _id: uniqueId.create(), roomId: null } as DbDocument;
        req = {
          user,
          params: { slug: ['doc-slug'], documentId: doc._id },
          query: { view: 'edit' }
        } as unknown as TestRequest;
        res = {} as unknown as MockResponse<Response>;

        documentRevision = { _id: uniqueId.create() } as DbDocumentRevision;

        doc.slug = 'doc-slug';
        doc.revision = documentRevision._id;

        mappedDocument = { ...doc };

        documentService.getDocumentById.withArgs(doc._id).resolves(doc);
        documentService.getDocumentById.withArgs(templateDocument._id).resolves(templateDocument);

        clientDataMappingService.mapDocsOrRevisions.resolves([mappedDocument, null]);

        pageRenderer.sendPage.resolves();

        return sut.handleGetDocPage(req, res);
      });

      it('should call clientDataMappingService.mapDocsOrRevisions', () => {
        assert.calledWith(clientDataMappingService.mapDocsOrRevisions, [doc, null], user);
      });

      it('should not call clientDataMappingService.createProposedSections', () => {
        assert.notCalled(clientDataMappingService.createProposedSections);
      });

      it('should call documentCategoryService.getDocumentCategoriesByDocumentId', () => {
        assert.calledWith(documentCategoryService.getDocumentCategoriesByDocumentId, doc._id);
      });

      it('should call documentRatingService.getDocumentRatingByDocumentId', () => {
        assert.calledWith(documentRatingService.getDocumentRatingByDocumentId, doc._id);
      });

      it('should call documentRequestService.tryRegisterDocumentReadRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentReadRequest, { document: doc, user });
      });

      it('should call pageRenderer.sendPage', () => {
        assert.calledWith(pageRenderer.sendPage, req, res, 'document', {
          doc: mappedDocument,
          documentCategories,
          documentRating,
          room: null,
          templateSections: [],
          roomMediaContext: null
        });
      });
    });
  });

  describe('handlePostDocument', () => {
    describe('when the user owns the room to contain the document', () => {
      let newDoc: DbDocument;
      let mappedDoc: ClientDocument;

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            room.ownedBy = user._id;
            room.isCollaborative = false;
            room.members = [partial({ userId: uniqueId.create() })];

            doc.roomId = room._id;
            doc.roomContext = { draft: false, inputSubmittingDisabled: false };
            newDoc = { ...doc } as DbDocument;
            mappedDoc = { ...doc } as unknown as ClientDocument;

            req = { user, body: doc } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            roomService.getRoomById.withArgs(room._id).resolves(room);
            documentService.createDocument.resolves(newDoc);
            clientDataMappingService.mapDocOrRevision.resolves(mappedDoc);

            sut.handlePostDocument(req, res).catch(reject);
          })
      );

      it('should create the document', () => {
        assert.calledWith(documentService.createDocument, { data: doc, user });
      });

      it('should call documentRequestService.tryRegisterDocumentWriteRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentWriteRequest, { document: doc, user });
      });

      it('should return the document', () => {
        expect(res.statusCode).toBe(201);
        expect(res._getData()).toBe(mappedDoc);
      });
    });

    describe('when the user owns the room to contain the draft document', () => {
      let newDoc: DbDocument;
      let mappedDoc: ClientDocument;

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            room.ownedBy = user._id;
            room.isCollaborative = false;
            room.members = [partial({ userId: uniqueId.create() })];

            doc.roomId = room._id;
            doc.roomContext = { draft: true, inputSubmittingDisabled: false };
            newDoc = { ...doc } as DbDocument;
            mappedDoc = { ...doc } as unknown as ClientDocument;

            req = { user, body: doc } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            roomService.getRoomById.withArgs(room._id).resolves(room);
            documentService.createDocument.resolves(newDoc);
            clientDataMappingService.mapDocOrRevision.resolves(mappedDoc);

            sut.handlePostDocument(req, res).catch(reject);
          })
      );

      it('should create the document', () => {
        assert.calledWith(documentService.createDocument, { data: doc, user });
      });

      it('should call documentRequestService.tryRegisterDocumentWriteRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentWriteRequest, { document: doc, user });
      });

      it('should return the document', () => {
        expect(res.statusCode).toBe(201);
        expect(res._getData()).toBe(mappedDoc);
      });
    });

    describe('when the user is a collaborator of the room to contain the document', () => {
      let newDoc: DbDocument;
      let mappedDoc: ClientDocument;

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            room.ownedBy = uniqueId.create();
            room.isCollaborative = true;
            room.members = [partial({ userId: user._id })];

            doc.roomId = room._id;
            doc.roomContext = { draft: false, inputSubmittingDisabled: false };
            newDoc = { ...doc } as DbDocument;
            mappedDoc = { ...doc } as unknown as ClientDocument;

            req = { user, body: doc } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            roomService.getRoomById.withArgs(room._id).resolves(room);
            documentService.createDocument.resolves(newDoc);
            clientDataMappingService.mapDocOrRevision.resolves(mappedDoc);

            sut.handlePostDocument(req, res).catch(reject);
          })
      );

      it('should create the document', () => {
        assert.calledWith(documentService.createDocument, { data: doc, user });
      });

      it('should call documentRequestService.tryRegisterDocumentWriteRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentWriteRequest, { document: doc, user });
      });

      it('should return the document', () => {
        expect(res.statusCode).toBe(201);
        expect(res._getData()).toBe(mappedDoc);
      });
    });

    describe('when the document does not belong to a room', () => {
      let newDoc: DbDocument;
      let mappedDoc: ClientDocument;

      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            doc = { title: 'title', slug: 'slug', language: 'language' } as DbDocument;
            newDoc = { ...doc } as DbDocument;
            mappedDoc = { ...mappedDoc } as ClientDocument;

            req = { user, body: doc } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            documentService.createDocument.resolves(newDoc);
            clientDataMappingService.mapDocOrRevision.resolves(mappedDoc);

            sut.handlePostDocument(req, res).catch(reject);
          })
      );

      it('should create the document', () => {
        assert.calledWith(documentService.createDocument, { data: doc, user });
      });

      it('should call documentRequestService.tryRegisterDocumentWriteRequest', () => {
        assert.calledWith(documentRequestService.tryRegisterDocumentWriteRequest, { document: doc, user });
      });

      it('should return the document', () => {
        expect(res.statusCode).toBe(201);
        expect(res._getData()).toBe(mappedDoc);
      });
    });
  });

  describe('handleDeletePrivateDoc', () => {
    describe('when the document belongs to a room of which the user is owner', () => {
      beforeEach(
        () =>
          new Promise((resolve, reject) => {
            req = { user, body: { documentId: doc._id } } as unknown as TestRequest;
            res = httpMocks.createResponse({ eventEmitter: EventEmitter });
            res.on('end', resolve);

            doc.roomId = room._id;

            room.ownedBy = user._id;
            room.members = [partial({ userId: uniqueId.create() })];

            roomService.getRoomById.withArgs(room._id).resolves(room);
            documentService.getDocumentById.withArgs(doc._id).resolves(doc);
            documentService.hardDeletePrivateDocument.resolves();

            sut.handleDeletePrivateDoc(req, res).catch(reject);
          })
      );

      it('should call documentService.hardDeletePrivateDocument', () => {
        assert.calledWith(documentService.hardDeletePrivateDocument, { documentId: doc._id, user });
      });
    });
  });
});
