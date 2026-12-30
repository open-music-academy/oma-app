import type { z } from 'zod';
import type { Request, Response, Router } from 'express';
import type { ResourceType } from '../domain/constants.ts';
import express from 'express';
import Cdn from '../stores/cdn.ts';
import PageRenderer from './page-renderer.tsx';
import permissions from '../domain/permissions.ts';
import { PAGE_NAME } from '../domain/page-name.ts';
import multipartMiddleware from '../domain/multipart-middleware.ts';
import MediaLibraryService from '../services/media-library-service.ts';
import needsPermission from '../domain/needs-permission-middleware.ts';
import ClientDataMappingService from '../services/client-data-mapping-service.ts';
import { validateBody, validateParams, validateQuery } from '../domain/validation-middleware.ts';
import {
  mediaLibraryItemMetadataBodySchema,
  mediaLibraryItemIdParamsSchema,
  mediaLibrarySearchQuerySchema,
  mediaLibraryTagSearchQuerySchema,
  mediaLibraryFindParamsSchema,
  mediaLibraryItemNameParamsSchema,
  mediaLibraryItemsFromTrashQuerySchema
} from '../domain/schemas/media-library-item-schemas.ts';

const jsonParser = express.json();

class MediaLibraryController {
  static dependencies = [MediaLibraryService, ClientDataMappingService, PageRenderer, Cdn];

  mediaLibraryService: MediaLibraryService;
  clientDataMappingService: ClientDataMappingService;
  pageRenderer: PageRenderer;
  cdn: Cdn;

  constructor(
    mediaLibraryService: MediaLibraryService,
    clientDataMappingService: ClientDataMappingService,
    pageRenderer: PageRenderer,
    cdn: Cdn
  ) {
    this.mediaLibraryService = mediaLibraryService;
    this.clientDataMappingService = clientDataMappingService;
    this.pageRenderer = pageRenderer;
    this.cdn = cdn;
  }

  async handleGetMediaLibraryItemPage(req: Request<z.infer<typeof mediaLibraryItemIdParamsSchema>>, res: Response) {
    const { user } = req;
    const { mediaLibraryItemId } = req.params;

    const mediaLibraryItem = await this.mediaLibraryService.getMediaLibraryItemById(mediaLibraryItemId);
    const mappedMediaLibraryItem = mediaLibraryItem
      ? await this.clientDataMappingService.mapMediaLibraryItem(mediaLibraryItem, user)
      : null;

    const initialState = { mediaLibraryItem: mappedMediaLibraryItem };
    return this.pageRenderer.sendPage(req, res, PAGE_NAME.mediaLibraryItem, initialState);
  }

  async handleQueryMediaLibraryItems(req: Request, res: Response) {
    const user = req.user!;
    const { query, resourceTypes } = req.query as unknown as z.infer<typeof mediaLibrarySearchQuerySchema>;

    const splittedResourceTypes = resourceTypes.split(',') as ResourceType[];

    const mediaLibraryItems = await this.mediaLibraryService.getSearchableMediaLibraryItems({
      query,
      resourceTypes: splittedResourceTypes
    });
    const mappedMediaLibraryItems = await this.clientDataMappingService.mapMediaLibraryItems(mediaLibraryItems, user);

    return res.send(mappedMediaLibraryItems);
  }

  // async handleGetMediaLibraryItemsForContentManagement(req, res) {
  //   const { user } = req;

  //   const mediaLibraryItems = await this.mediaLibraryService.getAllMediaLibraryItemsWithUsage();
  //   const mappedMediaLibraryItems = await this.clientDataMappingService.mapMediaLibraryItems(mediaLibraryItems, user);

  //   return res.send({ mediaLibraryItems: mappedMediaLibraryItems });
  // }

  async handleGetMediaLibraryItemsForContentManagement(req: Request, res: Response) {
    const fromTrash = req.query.fromTrash === true.toString();

    const items = await this.mediaLibraryService.getAllMediaLibraryItemsWithUsage({ fromTrash });

    // No client data mapping, the data is already mapped by the service!
    return res.send({ items });
  }

  async handleGetMediaLibraryItemsForStatistics(req: Request, res: Response) {
    const user = req.user!;

    const mediaLibraryItems = await this.mediaLibraryService.getAllMediaLibraryItems();
    const mappedMediaLibraryItems = await this.clientDataMappingService.mapMediaLibraryItems(mediaLibraryItems, user);

    return res.send({ mediaLibraryItems: mappedMediaLibraryItems });
  }

  async handleFindMediaLibraryItemByUrl(req: Request<z.infer<typeof mediaLibraryFindParamsSchema>>, res: Response) {
    const { user } = req;
    const { url } = req.params;

    const mediaLibraryItem = await this.mediaLibraryService.getMediaLibraryItemByUrl({ url });
    const mappedMediaLibraryItem = mediaLibraryItem
      ? await this.clientDataMappingService.mapMediaLibraryItem(mediaLibraryItem, user)
      : null;

    return res.send(mappedMediaLibraryItem);
  }

  async handleGetMediaLibraryUsageItemByName(
    req: Request<z.infer<typeof mediaLibraryItemNameParamsSchema>>,
    res: Response
  ) {
    const user = req.user!;
    const { mediaLibraryItemName } = req.params;

    const mediaLibraryItemUsage = await this.mediaLibraryService.getMediaLibraryItemUsageByName({
      mediaLibraryItemName
    });
    const mappedMediaLibraryItemUsage = mediaLibraryItemUsage
      ? await this.clientDataMappingService.mapMediaLibraryItemUsage(mediaLibraryItemUsage, user)
      : null;

    return res.send(mappedMediaLibraryItemUsage);
  }

  async handleCreateMediaLibraryItem(
    req: Request<unknown, unknown, z.infer<typeof mediaLibraryItemMetadataBodySchema>>,
    res: Response
  ) {
    const user = req.user!;
    // From multer's storage in the CDN
    const file = req.file as Express.MulterS3.File;
    const { ...metadata } = req.body;

    const mediaLibraryItem = await this.mediaLibraryService.createMediaLibraryItem({ file, metadata, user });
    const mappedMediaLibraryItem = await this.clientDataMappingService.mapMediaLibraryItem(mediaLibraryItem!, user);

    return res.status(201).send(mappedMediaLibraryItem);
  }

  async handleUpdateMediaLibraryItem(
    req: Request<
      z.infer<typeof mediaLibraryItemIdParamsSchema>,
      unknown,
      z.infer<typeof mediaLibraryItemMetadataBodySchema>
    >,
    res: Response
  ) {
    const user = req.user!;
    const data = req.body;
    const { mediaLibraryItemId } = req.params;

    const mediaLibraryItem = await this.mediaLibraryService.updateMediaLibraryItem({ mediaLibraryItemId, data, user });
    const mappedMediaLibraryItem = await this.clientDataMappingService.mapMediaLibraryItem(mediaLibraryItem!, user);

    return res.send(mappedMediaLibraryItem);
  }

  async handleDeleteMediaLibraryItem(req: Request<z.infer<typeof mediaLibraryItemIdParamsSchema>>, res: Response) {
    const user = req.user!;
    const { mediaLibraryItemId } = req.params;

    await this.mediaLibraryService.deleteMediaLibraryItem({ mediaLibraryItemId, user });

    return res.status(204).end();
  }

  async handleGetMediaLibraryTagSuggestions(req: Request, res: Response) {
    const { query } = req.query as unknown as z.infer<typeof mediaLibraryTagSearchQuerySchema>;

    const mediaLibraryItemTags = await this.mediaLibraryService.getMediaLibraryItemTagsMatchingText(query);

    return res.send(mediaLibraryItemTags);
  }

  registerPages(router: Router) {
    router.get('/media-library/:mediaLibraryItemId', validateParams(mediaLibraryItemIdParamsSchema), (req, res) =>
      this.handleGetMediaLibraryItemPage(req, res)
    );
  }

  registerApi(router: Router) {
    router.get(
      '/api/v1/media-library/items',
      needsPermission(permissions.BROWSE_STORAGE),
      validateQuery(mediaLibrarySearchQuerySchema),
      (req, res) => this.handleQueryMediaLibraryItems(req, res)
    );

    router.get(
      '/api/v1/media-library/items/content-management',
      needsPermission(permissions.MANAGE_PUBLIC_CONTENT),
      validateQuery(mediaLibraryItemsFromTrashQuerySchema),
      (req, res) => this.handleGetMediaLibraryItemsForContentManagement(req, res)
    );

    router.get('/api/v1/media-library/items/statistics', needsPermission(permissions.VIEW_STATISTICS), (req, res) =>
      this.handleGetMediaLibraryItemsForStatistics(req, res)
    );

    router.get(
      '/api/v1/media-library/items/usage/:mediaLibraryItemName',
      needsPermission(permissions.MANAGE_PUBLIC_CONTENT),
      validateParams(mediaLibraryItemNameParamsSchema),
      (req, res) => this.handleGetMediaLibraryUsageItemByName(req, res)
    );

    router.get('/api/v1/media-library/items/:url', validateParams(mediaLibraryFindParamsSchema), (req, res) =>
      this.handleFindMediaLibraryItemByUrl(req, res)
    );

    router.post(
      '/api/v1/media-library/items',
      needsPermission(permissions.CREATE_CONTENT),
      multipartMiddleware({
        cdn: this.cdn,
        fileField: 'file',
        bodyField: 'metadata',
        allowUnlimitedUploadForElevatedRoles: true
      }),
      validateBody(mediaLibraryItemMetadataBodySchema),
      (req, res) => this.handleCreateMediaLibraryItem(req, res)
    );

    router.patch(
      '/api/v1/media-library/items/:mediaLibraryItemId',
      jsonParser,
      needsPermission(permissions.CREATE_CONTENT),
      validateParams(mediaLibraryItemIdParamsSchema),
      validateBody(mediaLibraryItemMetadataBodySchema),
      (req, res) => this.handleUpdateMediaLibraryItem(req, res)
    );

    router.delete(
      '/api/v1/media-library/items/:mediaLibraryItemId',
      needsPermission(permissions.DELETE_PUBLIC_CONTENT),
      validateParams(mediaLibraryItemIdParamsSchema),
      (req, res) => this.handleDeleteMediaLibraryItem(req, res)
    );

    router.get(
      '/api/v1/media-library/tags',
      needsPermission(permissions.BROWSE_STORAGE),
      validateQuery(mediaLibraryTagSearchQuerySchema),
      (req, res) => this.handleGetMediaLibraryTagSuggestions(req, res)
    );
  }
}

export default MediaLibraryController;
