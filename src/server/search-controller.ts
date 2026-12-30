import type { z } from 'zod';
import type { Request, Response, Router } from 'express';
import Logger from '../common/logger.ts';
import PageRenderer from './page-renderer.tsx';
import { PAGE_NAME } from '../domain/page-name.ts';
import DocumentService from '../services/document-service.ts';
import { validateQuery } from '../domain/validation-middleware.ts';
import MediaLibraryService from '../services/media-library-service.ts';
import SearchRequestService from '../services/search-request-service.ts';
import DocumentRatingService from '../services/document-rating-service.ts';
import { getSearchQuerySchema } from '../domain/schemas/search-schemas.ts';
import ClientDataMappingService from '../services/client-data-mapping-service.ts';

const logger = new Logger(import.meta.url);

export default class SearchController {
  static dependencies = [
    DocumentService,
    MediaLibraryService,
    DocumentRatingService,
    SearchRequestService,
    ClientDataMappingService,
    PageRenderer
  ];

  pageRenderer: PageRenderer;
  documentService: DocumentService;
  mediaLibraryService: MediaLibraryService;
  searchRequestService: SearchRequestService;
  documentRatingService: DocumentRatingService;
  clientDataMappingService: ClientDataMappingService;

  constructor(
    documentService: DocumentService,
    mediaLibraryService: MediaLibraryService,
    documentRatingService: DocumentRatingService,
    searchRequestService: SearchRequestService,
    clientDataMappingService: ClientDataMappingService,
    pageRenderer: PageRenderer
  ) {
    this.pageRenderer = pageRenderer;
    this.documentService = documentService;
    this.mediaLibraryService = mediaLibraryService;
    this.searchRequestService = searchRequestService;
    this.documentRatingService = documentRatingService;
    this.clientDataMappingService = clientDataMappingService;
  }

  handleGetSearchPage(req: Request, res: Response) {
    return this.pageRenderer.sendPage(req, res, PAGE_NAME.search, {});
  }

  async handleGetSearchResult(req: Request, res: Response) {
    const { query } = req.query as unknown as z.infer<typeof getSearchQuerySchema>;

    const [documents, mediaLibraryItems] = await Promise.all([
      this.documentService.getSearchableDocumentsMetadataByTags(query),
      this.mediaLibraryService.getSearchableMediaLibraryItems({ query })
    ]);

    const documentIds = documents.map(document => document._id);
    const documentRatings = await this.documentRatingService.getDocumentRatingsByDocumentIds(documentIds);

    const searchableResults = await this.clientDataMappingService.mapSearchableResults({
      documents,
      documentRatings,
      mediaLibraryItems
    });

    try {
      await this.searchRequestService.createSearchRequest({
        query,
        documentMatchCount: documents.length,
        mediaLibraryItemMatchCount: mediaLibraryItems.length
      });
    } catch (error) {
      logger.warn('Error creating search request', error);
    }

    return res.send(searchableResults);
  }

  registerPages(router: Router) {
    router.get('/search', validateQuery(getSearchQuerySchema), (req, res) => this.handleGetSearchPage(req, res));
  }

  registerApi(router: Router) {
    router.get('/api/v1/search', validateQuery(getSearchQuerySchema), (req, res) =>
      this.handleGetSearchResult(req, res)
    );
  }
}
