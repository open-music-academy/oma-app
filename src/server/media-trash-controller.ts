import type { z } from 'zod';
import type { Request, Response, Router } from 'express';
import express from 'express';
import needsPermission from '../domain/needs-permission-middleware.ts';
import MediaLibraryService from '../services/media-library-service.ts';
import permissions, { hasUserPermission } from '../domain/permissions.ts';
import ClientDataMappingService from '../services/client-data-mapping-service.ts';
import { validateBody, validateParams } from '../domain/validation-middleware.ts';
import { mediaTrashItemIdParamsOrBodySchema } from '../domain/schemas/media-trash-item-schemas.ts';

const jsonParser = express.json();

class MediaTrashController {
  static dependencies = [MediaLibraryService, ClientDataMappingService];

  mediaLibraryService: MediaLibraryService;
  clientDataMappingService: ClientDataMappingService;

  constructor(mediaLibraryService: MediaLibraryService, clientDataMappingService: ClientDataMappingService) {
    this.mediaLibraryService = mediaLibraryService;
    this.clientDataMappingService = clientDataMappingService;
  }

  async handleGetMediaTrashItemsForContentManagement(req: Request, res: Response) {
    const user = req.user!;

    // @ts-expect-error The service does not have this method, so this API answers with an error (nothing calls it)
    const mediaTrashItems = await this.mediaLibraryService.getAllMediaTrashItemsWithUsage();
    const mappedMediaTrashItems = await this.clientDataMappingService.mapMediaTrashItems(mediaTrashItems, user);

    return res.send({ mediaTrashItems: mappedMediaTrashItems });
  }

  handleAuthorizeResourcesAccess(req: Request, res: Response) {
    const { user } = req;
    if (!user) {
      return res.status(401).end();
    }

    const userHasPermission = hasUserPermission(user, permissions.MANAGE_DELETED_PUBLIC_CONTENT);
    return res.status(userHasPermission ? 200 : 403).end();
  }

  async handleDeleteMediaTrashItem(req: Request<z.infer<typeof mediaTrashItemIdParamsOrBodySchema>>, res: Response) {
    const { mediaTrashItemId } = req.params;

    await this.mediaLibraryService.deleteMediaTrashItem({ mediaTrashItemId });
    return res.status(204).end();
  }

  async handleRestoreMediaTrashItem(
    req: Request<unknown, unknown, z.infer<typeof mediaTrashItemIdParamsOrBodySchema>>,
    res: Response
  ) {
    const { mediaTrashItemId } = req.body;

    await this.mediaLibraryService.restoreMediaTrashItem({ mediaTrashItemId });
    return res.status(201).end();
  }

  registerApi(router: Router) {
    router.get(
      '/api/v1/media-trash/items/content-management',
      needsPermission(permissions.MANAGE_DELETED_PUBLIC_CONTENT),
      (req, res) => this.handleGetMediaTrashItemsForContentManagement(req, res)
    );

    router.get('/api/v1/media-trash/items/authorize-resources-access', (req, res) =>
      this.handleAuthorizeResourcesAccess(req, res)
    );

    router.delete(
      '/api/v1/media-trash/items/:mediaTrashItemId',
      needsPermission(permissions.MANAGE_DELETED_PUBLIC_CONTENT),
      validateParams(mediaTrashItemIdParamsOrBodySchema),
      (req, res) => this.handleDeleteMediaTrashItem(req, res)
    );

    router.post(
      '/api/v1/media-trash/restored-items',
      needsPermission(permissions.MANAGE_DELETED_PUBLIC_CONTENT),
      jsonParser,
      validateBody(mediaTrashItemIdParamsOrBodySchema),
      (req, res) => this.handleRestoreMediaTrashItem(req, res)
    );
  }
}

export default MediaTrashController;
