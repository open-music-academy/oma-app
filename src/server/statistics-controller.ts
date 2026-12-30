import type { z } from 'zod';
import type { Request, Response, Router } from 'express';
import PageRenderer from './page-renderer.tsx';
import permissions from '../domain/permissions.ts';
import { PAGE_NAME } from '../domain/page-name.ts';
import StatisticsService from '../services/statistics-service.ts';
import { parseTime, parseDaysOfWeek } from '../utils/date-utils.ts';
import needsPermission from '../domain/needs-permission-middleware.ts';
import ClientDataMappingService from '../services/client-data-mapping-service.ts';
import { validateParams, validateQuery } from '../domain/validation-middleware.ts';
import {
  getDocumentRequestsQuerySchema,
  getTagDetailsParamsSchema,
  getUserContributionsDetailsParamsSchema,
  getUserContributionsQuerySchema
} from '../domain/schemas/statistics-schemas.ts';

class StatisticsController {
  static dependencies = [StatisticsService, PageRenderer, ClientDataMappingService];

  statisticsService: StatisticsService;
  pageRenderer: PageRenderer;
  clientDataMappingService: ClientDataMappingService;

  constructor(
    statisticsService: StatisticsService,
    pageRenderer: PageRenderer,
    clientDataMappingService: ClientDataMappingService
  ) {
    this.statisticsService = statisticsService;
    this.pageRenderer = pageRenderer;
    this.clientDataMappingService = clientDataMappingService;
  }

  handleGetStatisticsPage(req: Request, res: Response) {
    return this.pageRenderer.sendPage(req, res, PAGE_NAME.statistics);
  }

  async handleGetTags(req: Request, res: Response) {
    const tags = await this.statisticsService.getTagsWithUsageCounts();
    return res.send({ tags });
  }

  async handleGetTagDetails(req: Request<z.infer<typeof getTagDetailsParamsSchema>>, res: Response) {
    const { tag } = req.params;
    const tagDetails = await this.statisticsService.getTagUsageDetails({ tag });
    return res.send({ tagDetails });
  }

  async handleGetDocumentRequests(req: Request, res: Response) {
    const { registeredFrom, registeredUntil, daysOfWeek } = req.query as unknown as z.infer<
      typeof getDocumentRequestsQuerySchema
    >;

    const parsedRegisteredFrom = parseTime(registeredFrom);
    const parsedRegisteredUntil = parseTime(registeredUntil);
    const parsedDaysOfWeek = parseDaysOfWeek(daysOfWeek);

    const documentRequestCounters = await this.statisticsService.getAllDocumentRequestCounters({
      registeredFrom: parsedRegisteredFrom,
      registeredUntil: parsedRegisteredUntil,
      daysOfWeek: parsedDaysOfWeek
    });

    return res.send({ documentRequestCounters });
  }

  async handleGetSearchRequests(req: Request, res: Response) {
    const searchRequests = await this.statisticsService.getSearchRequests();
    return res.send({ searchRequests });
  }

  async handleGetUserContributions(req: Request, res: Response) {
    const { contributedFrom, contributedUntil } = req.query as unknown as z.infer<
      typeof getUserContributionsQuerySchema
    >;

    const parsedContributedFrom = parseTime(contributedFrom);
    const parsedContributedUntil = parseTime(contributedUntil);

    const userContributions = await this.statisticsService.getUserContributions({
      contributedFrom: parsedContributedFrom,
      contributedUntil: parsedContributedUntil
    });

    return res.send({ userContributions });
  }

  async handleGetUserContributionsDetails(
    req: Request<z.infer<typeof getUserContributionsDetailsParamsSchema>>,
    res: Response
  ) {
    const { userId } = req.params;
    const { contributedFrom, contributedUntil } = req.query as unknown as z.infer<
      typeof getUserContributionsQuerySchema
    >;

    const parsedContributedFrom = parseTime(contributedFrom);
    const parsedContributedUntil = parseTime(contributedUntil);

    const { contributions, documents } = await this.statisticsService.getUserContributionsDetails({
      userId,
      contributedFrom: parsedContributedFrom,
      contributedUntil: parsedContributedUntil
    });

    return res.send({ contributions, documents });
  }

  registerPages(router: Router) {
    router.get('/statistics', needsPermission(permissions.VIEW_STATISTICS), (req, res) =>
      this.handleGetStatisticsPage(req, res)
    );
  }

  registerApi(router: Router) {
    router.get('/api/v1/statistics/tags', needsPermission(permissions.VIEW_STATISTICS), (req, res) =>
      this.handleGetTags(req, res)
    );

    router.get(
      '/api/v1/statistics/tags/:tag',
      validateParams(getTagDetailsParamsSchema),
      needsPermission(permissions.VIEW_STATISTICS),
      (req, res) => this.handleGetTagDetails(req, res)
    );

    router.get(
      '/api/v1/statistics/document-requests',
      validateQuery(getDocumentRequestsQuerySchema),
      needsPermission(permissions.VIEW_STATISTICS),
      (req, res) => this.handleGetDocumentRequests(req, res)
    );

    router.get('/api/v1/statistics/search-requests', needsPermission(permissions.VIEW_STATISTICS), (req, res) =>
      this.handleGetSearchRequests(req, res)
    );

    router.get(
      '/api/v1/statistics/user-contributions',
      needsPermission(permissions.VIEW_STATISTICS),
      validateQuery(getUserContributionsQuerySchema),
      (req, res) => this.handleGetUserContributions(req, res)
    );

    router.get(
      '/api/v1/statistics/user-contributions/:userId',
      needsPermission(permissions.VIEW_STATISTICS),
      validateParams(getUserContributionsDetailsParamsSchema),
      validateQuery(getUserContributionsQuerySchema),
      (req, res) => this.handleGetUserContributionsDetails(req, res)
    );
  }
}

export default StatisticsController;
