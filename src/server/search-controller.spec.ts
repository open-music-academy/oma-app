import { type Stubbed, partial, type TestRequest } from '../test-types.ts';
import type { Request, Response } from 'express';
import type { MockResponse } from 'node-mocks-http';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type DocumentService from '../services/document-service.ts';
import type { DbDocument } from '../domain/schemas/document-schemas.ts';
import type MediaLibraryService from '../services/media-library-service.ts';
import type SearchRequestService from '../services/search-request-service.ts';
import type DocumentRatingService from '../services/document-rating-service.ts';
import type ClientDataMappingService from '../services/client-data-mapping-service.ts';
import httpMocks from 'node-mocks-http';
import { EventEmitter } from 'node:events';
import uniqueId from '../utils/unique-id.ts';
import { assert, createSandbox } from 'sinon';
import SearchController from './search-controller.ts';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('search-controller', () => {
  const sandbox = createSandbox();

  let clientDataMappingService: Stubbed<ClientDataMappingService>;
  let documentRatingService: Stubbed<DocumentRatingService>;
  let searchRequestService: Stubbed<SearchRequestService>;
  let mediaLibraryService: Stubbed<MediaLibraryService>;
  let documentService: Stubbed<DocumentService>;
  let user: DbUser;
  let req: TestRequest;
  let res: MockResponse<Response>;
  let sut: SearchController;

  beforeEach(() => {
    documentService = {
      getSearchableDocumentsMetadataByTags: sandbox.stub()
    } as unknown as Stubbed<DocumentService>;
    mediaLibraryService = {
      getSearchableMediaLibraryItems: sandbox.stub()
    } as unknown as Stubbed<MediaLibraryService>;
    documentRatingService = {
      getDocumentRatingsByDocumentIds: sandbox.stub()
    } as unknown as Stubbed<DocumentRatingService>;
    searchRequestService = {
      createSearchRequest: sandbox.stub()
    } as unknown as Stubbed<SearchRequestService>;
    clientDataMappingService = {
      mapSearchableResults: sandbox.stub()
    } as unknown as Stubbed<ClientDataMappingService>;
    user = { _id: uniqueId.create() } as DbUser;

    sut = new SearchController(
      documentService,
      mediaLibraryService,
      documentRatingService,
      searchRequestService,
      clientDataMappingService,
      partial({})
    );
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('handleGetSearchResult', () => {
    let documents: DbDocument[];
    let mappedResults: { _id: string }[];
    let documentRatings: { _id: string; documentId: string }[];
    let mediaLibraryItems: { _id: string }[];

    beforeEach(
      () =>
        new Promise((resolve, reject) => {
          req = { user, query: { query: 'Musik' } } as unknown as TestRequest;
          res = httpMocks.createResponse({ eventEmitter: EventEmitter });
          res.on('end', resolve);

          documents = [{ _id: 'D1' }, { _id: 'D2' }, { _id: 'D3' }] as DbDocument[];
          documentRatings = [
            { _id: 'DR2', documentId: 'D1' },
            { _id: 'DR1', documentId: 'D2' },
            { _id: 'DR3', documentId: 'D3' }
          ];
          mediaLibraryItems = [{ _id: 'I1' }, { _id: 'I2' }, { _id: 'I3' }];
          mappedResults = [...documents, ...mediaLibraryItems];

          documentService.getSearchableDocumentsMetadataByTags.resolves(documents);
          documentRatingService.getDocumentRatingsByDocumentIds.resolves(documentRatings);
          searchRequestService.createSearchRequest.resolves({});
          mediaLibraryService.getSearchableMediaLibraryItems.resolves(mediaLibraryItems);
          clientDataMappingService.mapSearchableResults.resolves(mappedResults);

          sut.handleGetSearchResult(req, res).catch(reject);
        })
    );

    it('should call documentService.getSearchableDocumentsMetadataByTags', () => {
      assert.calledWith(documentService.getSearchableDocumentsMetadataByTags, 'Musik');
    });

    it('should call documentRatingService.getDocumentRatingsByDocumentIds', () => {
      assert.calledWith(documentRatingService.getDocumentRatingsByDocumentIds, ['D1', 'D2', 'D3']);
    });

    it('should call mediaLibraryService.getSearchableMediaLibraryItems', () => {
      assert.calledWith(mediaLibraryService.getSearchableMediaLibraryItems, { query: 'Musik' });
    });

    it('should call clientDataMappingService.mapSearchableResults', () => {
      assert.calledWith(clientDataMappingService.mapSearchableResults, {
        documents,
        documentRatings,
        mediaLibraryItems
      });
    });

    it('should return status 200', () => {
      expect(res.statusCode).toBe(200);
    });
  });
});
