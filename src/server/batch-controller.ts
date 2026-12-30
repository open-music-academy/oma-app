import type { z } from 'zod';
import type { Request, Response, Router } from 'express';
import httpErrors from 'http-errors';
import PageRenderer from './page-renderer.tsx';
import permissions from '../domain/permissions.ts';
import { PAGE_NAME } from '../domain/page-name.ts';
import { BATCH_TYPE } from '../domain/constants.ts';
import BatchService from '../services/batch-service.ts';
import { validateParams } from '../domain/validation-middleware.ts';
import needsPermission from '../domain/needs-permission-middleware.ts';
import ClientDataMappingService from '../services/client-data-mapping-service.ts';
import { batchIdParamsSchema, batchTypeParamsSchema } from '../domain/schemas/batch-schemas.ts';

const { NotFound } = httpErrors;

class BatchController {
  static dependencies = [PageRenderer, BatchService, ClientDataMappingService];

  batchService: BatchService;
  pageRenderer: PageRenderer;
  clientDataMappingService: ClientDataMappingService;

  constructor(
    pageRenderer: PageRenderer,
    batchService: BatchService,
    clientDataMappingService: ClientDataMappingService
  ) {
    this.batchService = batchService;
    this.pageRenderer = pageRenderer;
    this.clientDataMappingService = clientDataMappingService;
  }

  async handleGetBatchPage(req: Request<z.infer<typeof batchIdParamsSchema>>, res: Response) {
    const user = req.user!;
    const { batchId } = req.params;
    const rawBatch = await this.batchService.getBatchDetails(batchId);
    if (!rawBatch) {
      throw new NotFound(`Batch with ID '${batchId}' could not be found`);
    }

    const batch = await this.clientDataMappingService.mapBatch(rawBatch, user);

    return this.pageRenderer.sendPage(req, res, PAGE_NAME.batches, { batch });
  }

  async handleGetBatch(req: Request<z.infer<typeof batchIdParamsSchema>>, res: Response) {
    const user = req.user!;
    const { batchId } = req.params;
    const rawBatch = await this.batchService.getBatchDetails(batchId);
    const batch = await this.clientDataMappingService.mapBatch(rawBatch, user);

    res.send({ batch });
  }

  async handleGetLatestBatches(req: Request, res: Response) {
    const user = req.user!;

    const latestBatchByType = Object.fromEntries(
      await Promise.all(
        Object.values(BATCH_TYPE).map(batchType => {
          return this.batchService
            .getLastBatch(batchType)
            .then(batch => (batch ? this.clientDataMappingService.mapBatch(batch, user) : null))
            .then(batch => [batchType, batch]);
        })
      )
    );

    res.send({ batches: latestBatchByType });
  }

  async handlePostBatchRequest(req: Request<z.infer<typeof batchTypeParamsSchema>>, res: Response) {
    const user = req.user!;
    const { batchType } = req.params;
    const batch = await this.batchService.createBatch({ batchType, user });

    return res.status(201).send(batch);
  }

  registerPages(router: Router) {
    router.get(
      '/batches/:batchId',
      needsPermission(permissions.BATCH_PROCESS_DATA),
      validateParams(batchIdParamsSchema),
      (req, res) => this.handleGetBatchPage(req, res)
    );
  }

  registerApi(router: Router) {
    router.get(
      '/api/v1/batches/:batchId',
      needsPermission(permissions.BATCH_PROCESS_DATA),
      validateParams(batchIdParamsSchema),
      (req, res) => this.handleGetBatch(req, res)
    );

    router.get('/api/v1/latest-batches', needsPermission(permissions.BATCH_PROCESS_DATA), (req, res) =>
      this.handleGetLatestBatches(req, res)
    );

    router.post(
      '/api/v1/batch-request/:batchType',
      needsPermission(permissions.BATCH_PROCESS_DATA),
      validateParams(batchTypeParamsSchema),
      (req, res) => this.handlePostBatchRequest(req as Request<z.infer<typeof batchTypeParamsSchema>>, res)
    );
  }
}

export default BatchController;
