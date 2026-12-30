import type { z } from 'zod';
import type { Request, Response, Router } from 'express';
import express from 'express';
import httpErrors from 'http-errors';
import routes from '../utils/routes.ts';
import slugify from '@sindresorhus/slugify';
import { getRouteWildcardValue } from '../utils/route-utils.ts';
import PageRenderer from './page-renderer.tsx';
import permissions from '../domain/permissions.ts';
import { PAGE_NAME } from '../domain/page-name.ts';
import needsPermission from '../domain/needs-permission-middleware.ts';
import DocumentCategoryService from '../services/document-category-service.ts';
import ClientDataMappingService from '../services/client-data-mapping-service.ts';
import { validateBody, validateParams } from '../domain/validation-middleware.ts';
import {
  documentCategoryIdParamsSchema,
  getDocumentCategoryPageParamsSchema,
  patchDocumentCategoryDocumentsBodySchema,
  postDocumentCategoryBodySchema
} from '../domain/schemas/document-category-schemas.ts';

const { NotFound } = httpErrors;
const jsonParser = express.json();

class DocumentCategoryController {
  static dependencies = [DocumentCategoryService, ClientDataMappingService, PageRenderer];

  documentCategoryService: DocumentCategoryService;
  clientDataMappingService: ClientDataMappingService;
  pageRenderer: PageRenderer;

  constructor(
    documentCategoryService: DocumentCategoryService,
    clientDataMappingService: ClientDataMappingService,
    pageRenderer: PageRenderer
  ) {
    this.documentCategoryService = documentCategoryService;
    this.clientDataMappingService = clientDataMappingService;
    this.pageRenderer = pageRenderer;
  }

  async handleGetDocumentCategoryPage(
    req: Request<z.infer<typeof getDocumentCategoryPageParamsSchema>>,
    res: Response
  ) {
    const { documentCategoryId } = req.params;
    const routeWildcardValue = getRouteWildcardValue(req.params.slug as string[] | undefined);

    const allDocumentCategories = await this.documentCategoryService.getAllDocumentCategories();
    const currentDocumentCategory = allDocumentCategories.find(
      documentCategory => documentCategory._id === documentCategoryId
    );
    const otherDocumentCategories = allDocumentCategories.filter(
      documentCategory => documentCategory._id !== documentCategoryId
    );

    if (!currentDocumentCategory) {
      throw new NotFound();
    }

    const canonicalSlug = slugify(currentDocumentCategory.name);
    if (routeWildcardValue !== canonicalSlug) {
      return res.redirect(301, routes.getDocumentCategoryUrl({ id: documentCategoryId, slug: canonicalSlug }));
    }

    const [mappedCurrentDocumentCategory, mappedOtherDocumentCategories] = await Promise.all([
      this.clientDataMappingService.mapDocumentCategory(currentDocumentCategory, { includeMappedDocuments: true }),
      this.clientDataMappingService.mapDocumentCategories(otherDocumentCategories)
    ]);

    const initialState = {
      currentDocumentCategory: mappedCurrentDocumentCategory,
      otherDocumentCategories: mappedOtherDocumentCategories
    };

    const pageName = PAGE_NAME.documentCategory;

    return this.pageRenderer.sendPage(req, res, pageName, initialState);
  }

  async handleGetDocumentCategories(req: Request, res: Response) {
    const documentCategories = await this.documentCategoryService.getAllDocumentCategories();
    const mappedDocumentCategories = await this.clientDataMappingService.mapDocumentCategories(documentCategories, {
      includeMappedDocuments: true
    });

    res.status(200).send({ documentCategories: mappedDocumentCategories });
  }

  async handlePostDocumentCategory(
    req: Request<unknown, unknown, z.infer<typeof postDocumentCategoryBodySchema>>,
    res: Response
  ) {
    const user = req.user!;
    const { name, iconUrl, description } = req.body;

    const { result, documentCategory } = await this.documentCategoryService.createDocumentCategory({
      name,
      iconUrl,
      description,
      user
    });
    const mappedDocumentCategory = await this.clientDataMappingService.mapDocumentCategory(documentCategory!, {
      includeMappedDocuments: true
    });

    res.status(201).send({ result, documentCategory: mappedDocumentCategory });
  }

  async handlePatchDocumentCategory(
    req: Request<
      z.infer<typeof documentCategoryIdParamsSchema>,
      unknown,
      z.infer<typeof postDocumentCategoryBodySchema>
    >,
    res: Response
  ) {
    const user = req.user!;
    const { documentCategoryId } = req.params;
    const { name, iconUrl, description } = req.body;

    const documentCategory = await this.documentCategoryService.getDocumentCategoryById(documentCategoryId);

    if (!documentCategory) {
      throw new NotFound();
    }

    const serviceResponse = await this.documentCategoryService.updateDocumentCategory({
      documentCategoryId,
      name,
      iconUrl,
      description,
      user
    });
    const mappedDocumentCategory = await this.clientDataMappingService.mapDocumentCategory(
      serviceResponse.documentCategory!,
      { includeMappedDocuments: true }
    );

    return res.status(201).send({ result: serviceResponse.result, documentCategory: mappedDocumentCategory });
  }

  async handlePatchDocumentCategoryDocuments(
    req: Request<
      z.infer<typeof documentCategoryIdParamsSchema>,
      unknown,
      z.infer<typeof patchDocumentCategoryDocumentsBodySchema>
    >,
    res: Response
  ) {
    const user = req.user!;
    const { documentCategoryId } = req.params;
    const { documentIds } = req.body;

    const documentCategory = await this.documentCategoryService.getDocumentCategoryById(documentCategoryId);

    if (!documentCategory) {
      throw new NotFound();
    }

    const updatedDocumentCategory = await this.documentCategoryService.updateDocumentCategoryDocuments({
      documentCategoryId,
      documentIds,
      user
    });
    const mappedDocumentCategory = await this.clientDataMappingService.mapDocumentCategory(updatedDocumentCategory!, {
      includeMappedDocuments: true
    });

    return res.status(201).send({ documentCategory: mappedDocumentCategory });
  }

  async handleDeleteDocumentCategory(req: Request<z.infer<typeof documentCategoryIdParamsSchema>>, res: Response) {
    const { documentCategoryId } = req.params;

    const documentCategory = await this.documentCategoryService.getDocumentCategoryById(documentCategoryId);

    if (!documentCategory) {
      throw new NotFound();
    }

    await this.documentCategoryService.deleteDocumentCategory(documentCategoryId);

    return res.send({});
  }

  registerPages(router: Router) {
    router.get(
      '/document-categories/:documentCategoryId{/*slug}',
      validateParams(getDocumentCategoryPageParamsSchema),
      (req, res) => this.handleGetDocumentCategoryPage(req, res)
    );
  }

  registerApi(router: Router) {
    router.get('/api/v1/document-categories', needsPermission(permissions.MANAGE_PUBLIC_CONTENT), (req, res) =>
      this.handleGetDocumentCategories(req, res)
    );

    router.post(
      '/api/v1/document-categories',
      jsonParser,
      needsPermission(permissions.MANAGE_PUBLIC_CONTENT),
      validateBody(postDocumentCategoryBodySchema),
      (req, res) => this.handlePostDocumentCategory(req, res)
    );

    router.patch(
      '/api/v1/document-categories/:documentCategoryId',
      jsonParser,
      needsPermission(permissions.MANAGE_PUBLIC_CONTENT),
      validateParams(documentCategoryIdParamsSchema),
      validateBody(postDocumentCategoryBodySchema),
      (req, res) => this.handlePatchDocumentCategory(req, res)
    );

    router.patch(
      '/api/v1/document-categories/:documentCategoryId/documents',
      jsonParser,
      needsPermission(permissions.MANAGE_PUBLIC_CONTENT),
      validateParams(documentCategoryIdParamsSchema),
      validateBody(patchDocumentCategoryDocumentsBodySchema),
      (req, res) => this.handlePatchDocumentCategoryDocuments(req, res)
    );

    router.delete(
      '/api/v1/document-categories/:documentCategoryId',
      needsPermission(permissions.MANAGE_PUBLIC_CONTENT),
      validateParams(documentCategoryIdParamsSchema),
      (req, res) => this.handleDeleteDocumentCategory(req, res)
    );
  }
}

export default DocumentCategoryController;
