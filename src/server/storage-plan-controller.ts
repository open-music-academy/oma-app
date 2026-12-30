import type { z } from 'zod';
import type { Request, Response, Router } from 'express';
import express from 'express';
import permissions from '../domain/permissions.ts';
import StoragePlanService from '../services/storage-plan-service.ts';
import needsPermission from '../domain/needs-permission-middleware.ts';
import { validateBody, validateQuery, validateParams } from '../domain/validation-middleware.ts';
import {
  getStoragePlansQuerySchema,
  patchOrDeleteStoragePlanParamsSchema,
  patchStoragePlanBodySchema,
  postStoragePlanBodySchema
} from '../domain/schemas/storage-plan-schemas.ts';

const jsonParser = express.json();

class StoragePlanController {
  static dependencies = [StoragePlanService];

  storagePlanService: StoragePlanService;

  constructor(storagePlanService: StoragePlanService) {
    this.storagePlanService = storagePlanService;
  }

  async handleGetStoragePlans(req: Request, res: Response) {
    const { includeAssignedUserCount } = req.query as unknown as z.infer<typeof getStoragePlansQuerySchema>;
    const storagePlans =
      includeAssignedUserCount === true.toString()
        ? await this.storagePlanService.getAllStoragePlansWithAssignedUserCount()
        : await this.storagePlanService.getAllStoragePlans();
    return res.send(storagePlans);
  }

  async handlePostStoragePlan(
    req: Request<unknown, unknown, z.infer<typeof postStoragePlanBodySchema>>,
    res: Response
  ) {
    const { name, maxBytes } = req.body;
    const newStoragePlan = await this.storagePlanService.createStoragePlan({ name, maxBytes });
    return res.status(201).send(newStoragePlan);
  }

  async handlePatchStoragePlan(
    req: Request<
      z.infer<typeof patchOrDeleteStoragePlanParamsSchema>,
      unknown,
      z.infer<typeof patchStoragePlanBodySchema>
    >,
    res: Response
  ) {
    const { storagePlanId } = req.params;
    const { name, maxBytes } = req.body;
    const updatedStoragePlan = await this.storagePlanService.updateStoragePlan(storagePlanId, { name, maxBytes });
    return res.send(updatedStoragePlan);
  }

  async handleDeleteStoragePlan(req: Request<z.infer<typeof patchOrDeleteStoragePlanParamsSchema>>, res: Response) {
    const { storagePlanId } = req.params;
    await this.storagePlanService.deleteStoragePlanById(storagePlanId);
    return res.send({});
  }

  registerApi(router: Router) {
    router.get(
      '/api/v1/storage-plans',
      needsPermission(permissions.MANAGE_SETUP),
      validateQuery(getStoragePlansQuerySchema),
      (req, res) => this.handleGetStoragePlans(req, res)
    );

    router.post(
      '/api/v1/storage-plans',
      needsPermission(permissions.MANAGE_SETUP),
      jsonParser,
      validateBody(postStoragePlanBodySchema),
      (req, res) => this.handlePostStoragePlan(req, res)
    );

    router.patch(
      '/api/v1/storage-plans/:storagePlanId',
      needsPermission(permissions.MANAGE_SETUP),
      jsonParser,
      validateParams(patchOrDeleteStoragePlanParamsSchema),
      validateBody(patchStoragePlanBodySchema),
      (req, res) => this.handlePatchStoragePlan(req, res)
    );

    router.delete(
      '/api/v1/storage-plans/:storagePlanId',
      needsPermission(permissions.MANAGE_SETUP),
      validateParams(patchOrDeleteStoragePlanParamsSchema),
      (req, res) => this.handleDeleteStoragePlan(req, res)
    );
  }
}

export default StoragePlanController;
