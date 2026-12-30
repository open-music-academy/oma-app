import type { Request, Response, Router } from 'express';
import PageRenderer from './page-renderer.tsx';
import permissions from '../domain/permissions.ts';
import { PAGE_NAME } from '../domain/page-name.ts';
import { validateQuery } from '../domain/validation-middleware.ts';
import needsPermission from '../domain/needs-permission-middleware.ts';
import { paginationSchema } from '../domain/schemas/shared-schemas.ts';
import RecentContributionsService from './recent-contributions-service.ts';
import ClientDataMappingService from '../services/client-data-mapping-service.ts';

class RecentContributionsController {
  static dependencies = [RecentContributionsService, ClientDataMappingService, PageRenderer];

  pageRenderer: PageRenderer;
  clientDataMappingService: ClientDataMappingService;
  recentContributionsService: RecentContributionsService;

  constructor(
    recentContributionsService: RecentContributionsService,
    clientDataMappingService: ClientDataMappingService,
    pageRenderer: PageRenderer
  ) {
    this.pageRenderer = pageRenderer;
    this.clientDataMappingService = clientDataMappingService;
    this.recentContributionsService = recentContributionsService;
  }

  handleGetRecentContributionsPage(req: Request, res: Response) {
    return this.pageRenderer.sendPage(req, res, PAGE_NAME.recentContributions);
  }

  async handleGetRecentDocuments(req: Request, res: Response) {
    const user = req.user!;
    const page = Number(req.query.page);
    const pageSize = Number(req.query.pageSize);

    const { documents, totalCount } = await this.recentContributionsService.getRecentDocuments({ page, pageSize });
    const mappedDocuments = await this.clientDataMappingService.mapDocsOrRevisions(documents, user);

    return res.send({ documents: mappedDocuments, documentsTotalCount: totalCount });
  }

  async handleGetRecentMediaLibraryItems(req: Request, res: Response) {
    const user = req.user!;
    const page = Number(req.query.page);
    const pageSize = Number(req.query.pageSize);

    const { mediaLibraryItems, totalCount } = await this.recentContributionsService.getRecentMediaLibraryItems({
      page,
      pageSize
    });
    const mappedMediaLibraryItems = await this.clientDataMappingService.mapMediaLibraryItems(mediaLibraryItems, user);

    return res.send({ mediaLibraryItems: mappedMediaLibraryItems, mediaLibraryItemsTotalCount: totalCount });
  }

  registerPages(router: Router) {
    router.get('/recent-contributions', needsPermission(permissions.CREATE_CONTENT), (req, res) =>
      this.handleGetRecentContributionsPage(req, res)
    );
  }

  registerApi(router: Router) {
    router.get(
      '/api/v1/recent-contributions/documents',
      needsPermission(permissions.CREATE_CONTENT),
      validateQuery(paginationSchema),
      (req, res) => this.handleGetRecentDocuments(req, res)
    );

    router.get(
      '/api/v1/recent-contributions/media-library-items',
      needsPermission(permissions.CREATE_CONTENT),
      validateQuery(paginationSchema),
      (req, res) => this.handleGetRecentMediaLibraryItems(req, res)
    );
  }
}

export default RecentContributionsController;
