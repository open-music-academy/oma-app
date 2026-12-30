import type { z } from 'zod';
import type { Request, Response, Router } from 'express';
import express from 'express';
import httpErrors from 'http-errors';
import permissions from '../domain/permissions.ts';
import DocumentService from '../services/document-service.ts';
import needsPermission from '../domain/needs-permission-middleware.ts';
import DocumentCommentService from '../services/document-comment-service.ts';
import ClientDataMappingService from '../services/client-data-mapping-service.ts';
import { documentIdParamsOrQuerySchema } from '../domain/schemas/document-schemas.ts';
import { validateBody, validateParams, validateQuery } from '../domain/validation-middleware.ts';
import {
  documentCommentIdParamsOrQuerySchema,
  postDocumentCommentsTopicBodySchema,
  putDocumentCommentBodySchema
} from '../domain/schemas/document-comment-schemas.ts';

const jsonParser = express.json();
const { BadRequest, NotFound } = httpErrors;

class DocumentCommentController {
  static dependencies = [DocumentCommentService, DocumentService, ClientDataMappingService];

  documentCommentService: DocumentCommentService;
  documentService: DocumentService;
  clientDataMappingService: ClientDataMappingService;

  constructor(
    documentCommentService: DocumentCommentService,
    documentService: DocumentService,
    clientDataMappingService: ClientDataMappingService
  ) {
    this.documentCommentService = documentCommentService;
    this.documentService = documentService;
    this.clientDataMappingService = clientDataMappingService;
  }

  async handleGetDocumentComments(req: Request, res: Response) {
    const { documentId } = req.query as unknown as z.infer<typeof documentIdParamsOrQuerySchema>;

    const documentComments = await this.documentCommentService.getAllDocumentComments(documentId);
    const mappedDocumentComments = await this.clientDataMappingService.mapDocumentComments(documentComments);

    return res.send({ documentComments: mappedDocumentComments });
  }

  async handlePutDocumentComment(
    req: Request<unknown, unknown, z.infer<typeof putDocumentCommentBodySchema>>,
    res: Response
  ) {
    const user = req.user!;
    const data = req.body;

    const document = await this.documentService.getDocumentById(data.documentId);

    if (!document) {
      throw new BadRequest(`Unknown document ID '${data.documentId}'`);
    }

    const documentComment = await this.documentCommentService.createDocumentComment({ data, user });
    const mappedDocumentComment = await this.clientDataMappingService.mapDocumentComment(documentComment);
    return res.status(201).send(mappedDocumentComment);
  }

  async handlePostDocumentCommentsTopic(
    req: Request<unknown, unknown, z.infer<typeof postDocumentCommentsTopicBodySchema>>,
    res: Response
  ) {
    const { documentId, oldTopic, newTopic } = req.body;

    await this.documentCommentService.updateDocumentCommentsTopic({ documentId, oldTopic, newTopic });
    return res.status(201).send();
  }

  async handleDeleteDocumentComment(req: Request<z.infer<typeof documentCommentIdParamsOrQuerySchema>>, res: Response) {
    const user = req.user!;
    const { documentCommentId } = req.params;

    const documentComment = await this.documentCommentService.getDocumentCommentById(documentCommentId);

    if (!documentComment || documentComment.deletedOn) {
      throw new NotFound();
    }

    await this.documentCommentService.deleteDocumentComment({ documentCommentId, user });

    return res.send({});
  }

  registerApi(router: Router) {
    router.get('/api/v1/document-comments', validateQuery(documentIdParamsOrQuerySchema), (req, res) =>
      this.handleGetDocumentComments(req, res)
    );

    router.put(
      '/api/v1/document-comments',
      jsonParser,
      needsPermission(permissions.CREATE_CONTENT),
      validateBody(putDocumentCommentBodySchema),
      (req, res) => this.handlePutDocumentComment(req, res)
    );

    router.post(
      '/api/v1/document-comments/topic',
      needsPermission(permissions.MANAGE_PUBLIC_CONTENT),
      jsonParser,
      validateBody(postDocumentCommentsTopicBodySchema),
      (req, res) => this.handlePostDocumentCommentsTopic(req, res)
    );

    router.delete(
      '/api/v1/document-comments/:documentCommentId',
      needsPermission(permissions.DELETE_PUBLIC_CONTENT),
      jsonParser,
      validateParams(documentCommentIdParamsOrQuerySchema),
      (req, res) => this.handleDeleteDocumentComment(req, res)
    );
  }
}

export default DocumentCommentController;
