import type { z } from 'zod';
import type { Request, Response, Router } from 'express';
import express from 'express';
import Cdn from '../stores/cdn.ts';
import httpErrors from 'http-errors';
import PageRenderer from './page-renderer.tsx';
import permissions from '../domain/permissions.ts';
import { PAGE_NAME } from '../domain/page-name.ts';
import RoomService from '../services/room-service.ts';
import DocumentService from '../services/document-service.ts';
import multipartMiddleware from '../domain/multipart-middleware.ts';
import needsPermission from '../domain/needs-permission-middleware.ts';
import DocumentInputService, { type NewDocumentInputSections } from '../services/document-input-service.ts';
import { isRoomOwnerOrInvitedCollaborator } from '../utils/room-utils.ts';
import ClientDataMappingService from '../services/client-data-mapping-service.ts';
import { validateBody, validateParams, validateQuery } from '../domain/validation-middleware.ts';
import {
  documentInputIdParamsOrQuerySchema,
  getDocumentInputsCreatedByUserParams,
  createDocumentInputDataBodySchema,
  hardDeleteDocumentInputBodySchema,
  getDocumentInputsByDocumentIdParams,
  getDocumentInputsByRoomIdParams,
  createDocumentInputSectionCommentBodySchema,
  createDocumentInputSectionCommentParams,
  deleteDocumentInputSectionCommentParams,
  deleteDocumentInputSectionCommentBodySchema,
  getDocumentInputsByDocumentIdQuery,
  getAuthorizeResourcesAccessParamsSchema
} from '../domain/schemas/document-input-schemas.ts';

const { Forbidden, NotFound } = httpErrors;

const jsonParser = express.json();
const jsonParserLargePayload = express.json({ limit: '2MB' });

class DocumentInputController {
  static dependencies = [
    DocumentInputService,
    DocumentService,
    RoomService,
    ClientDataMappingService,
    PageRenderer,
    Cdn
  ];

  roomService: RoomService;
  documentService: DocumentService;
  documentInputService: DocumentInputService;
  clientDataMappingService: ClientDataMappingService;
  pageRenderer: PageRenderer;
  cdn: Cdn;

  constructor(
    documentInputService: DocumentInputService,
    documentService: DocumentService,
    roomService: RoomService,
    clientDataMappingService: ClientDataMappingService,
    pageRenderer: PageRenderer,
    cdn: Cdn
  ) {
    this.roomService = roomService;
    this.documentService = documentService;
    this.documentInputService = documentInputService;
    this.clientDataMappingService = clientDataMappingService;
    this.pageRenderer = pageRenderer;
    this.cdn = cdn;
  }

  async handleGetDocumentInputPage(req: Request<{ documentInputId: string }>, res: Response) {
    const user = req.user!;
    const { documentInputId } = req.params;

    const documentInput = await this.documentInputService.getDocumentInputById({ documentInputId, user });

    if (!documentInput) {
      throw new NotFound();
    }

    const documentRevision = await this.documentService.getDocumentRevisionById(documentInput.documentRevisionId);
    if (!documentRevision) {
      throw new NotFound(`Document revision '${documentInput.documentRevisionId}' not found.`);
    }

    const room = (await this.roomService.getRoomById(documentRevision.roomId!))!;
    if (documentInput.createdBy !== user._id && !isRoomOwnerOrInvitedCollaborator({ room, userId: user._id })) {
      throw new Forbidden(`User is not authorized to view document input '${documentInputId}'`);
    }

    const mappedDocumentRevision = await this.clientDataMappingService.mapDocOrRevision(documentRevision, user);
    const mappedDocumentInput = await this.clientDataMappingService.mapDocumentInput({
      documentInput,
      document: documentRevision
    });

    return this.pageRenderer.sendPage(req, res, PAGE_NAME.documentInput, {
      documentInput: mappedDocumentInput,
      documentRevision: mappedDocumentRevision
    });
  }

  async handleGetDocumentInput(req: Request<z.infer<typeof documentInputIdParamsOrQuerySchema>>, res: Response) {
    const user = req.user!;
    const { documentInputId } = req.params;

    const documentInput = await this.documentInputService.getDocumentInputById({ documentInputId, user });
    const document = (await this.documentService.getDocumentById(documentInput.documentId))!;
    const mappedDocumentInput = await this.clientDataMappingService.mapDocumentInput({ documentInput, document });

    return res.send({ documentInput: mappedDocumentInput });
  }

  async handleGetAllDocumentInputsCreatedByUser(
    req: Request<z.infer<typeof getDocumentInputsCreatedByUserParams>>,
    res: Response
  ) {
    const { userId } = req.params;

    const documentInputs = await this.documentInputService.getAllDocumentInputsCreatedByUser(userId);
    const documentIds = documentInputs.map(input => input.documentId);
    const documents = await this.documentService.getDocumentsMetadataByIds(documentIds);

    const mappedDocumentInputs = await this.clientDataMappingService.mapDocumentInputs({ documentInputs, documents });

    return res.send({ documentInputs: mappedDocumentInputs });
  }

  async handleGetDocumentInputsByDocumentId(
    req: Request<z.infer<typeof getDocumentInputsByDocumentIdParams>>,
    res: Response
  ) {
    const { documentId } = req.params;
    const { createdByUserId } = req.query as unknown as z.infer<typeof getDocumentInputsByDocumentIdQuery>;

    let documentInputs = await this.documentInputService.getDocumentInputsByDocumentId(documentId);

    if (createdByUserId) {
      documentInputs = documentInputs.filter(input => input.createdBy === createdByUserId);
    }

    const documentIds = documentInputs.map(input => input.documentId);
    const documents = await this.documentService.getDocumentsMetadataByIds(documentIds);

    const mappeddocumentInputs = await this.clientDataMappingService.mapDocumentInputs({ documentInputs, documents });

    return res.send({ documentInputs: mappeddocumentInputs });
  }

  async handleGetDocumentInputsByRoomId(req: Request<z.infer<typeof getDocumentInputsByRoomIdParams>>, res: Response) {
    const { roomId } = req.params;

    const documentInputs = await this.documentInputService.getDocumentInputsByRoomId(roomId);
    const documentIds = documentInputs.map(input => input.documentId);
    const documents = await this.documentService.getDocumentsMetadataByIds(documentIds);

    const mappeddocumentInputs = await this.clientDataMappingService.mapDocumentInputs({ documentInputs, documents });

    return res.send({ documentInputs: mappeddocumentInputs });
  }

  async handlePostDocumentInput(
    req: Request<unknown, unknown, z.infer<typeof createDocumentInputDataBodySchema>>,
    res: Response
  ) {
    const user = req.user!;
    // From multer's storage in the CDN
    const files = req.files as Express.MulterS3.File[];
    const { documentId, documentRevisionId, sections } = req.body;

    const documentInput = await this.documentInputService.createDocumentInput({
      documentId,
      documentRevisionId,
      sections: sections as NewDocumentInputSections,
      files,
      user
    });
    const document = (await this.documentService.getDocumentById(documentInput.documentId))!;

    const mappedNewDocumentInput = await this.clientDataMappingService.mapDocumentInput({ documentInput, document });

    return res.status(201).send({ documentInput: mappedNewDocumentInput });
  }

  async handlePostDocumentInputSectionComment(
    req: Request<
      z.infer<typeof createDocumentInputSectionCommentParams>,
      unknown,
      z.infer<typeof createDocumentInputSectionCommentBodySchema>
    >,
    res: Response
  ) {
    const user = req.user!;
    const { text } = req.body;
    const { documentInputId, sectionKey } = req.params;

    const documentInput = await this.documentInputService.createDocumentInputSectionComment({
      documentInputId,
      sectionKey,
      text,
      user
    });
    const mappedDocumentInput = await this.clientDataMappingService.mapDocumentInput({ documentInput });

    return res.status(201).send({ documentInput: mappedDocumentInput });
  }

  async handleDeleteDocumentInputSectionComment(
    req: Request<
      z.infer<typeof deleteDocumentInputSectionCommentParams>,
      unknown,
      z.infer<typeof deleteDocumentInputSectionCommentBodySchema>
    >,
    res: Response
  ) {
    const user = req.user!;
    const { documentInputId, sectionKey } = req.params;
    const { commentKey } = req.body;

    const documentInput = await this.documentInputService.deleteDocumentInputSectionComment({
      documentInputId,
      sectionKey,
      commentKey,
      user
    });
    const mappedDocumentInput = await this.clientDataMappingService.mapDocumentInput({ documentInput });

    return res.send({ documentInput: mappedDocumentInput });
  }

  async handleHardDeleteDocumentInput(
    req: Request<unknown, unknown, z.infer<typeof hardDeleteDocumentInputBodySchema>>,
    res: Response
  ) {
    const user = req.user!;
    const { documentInputId } = req.body;
    await this.documentInputService.hardDeleteDocumentInput({ documentInputId, user });
    return res.send({});
  }

  async handleAuthorizeResourcesAccess(
    req: Request<z.infer<typeof getAuthorizeResourcesAccessParamsSchema>>,
    res: Response
  ) {
    const { user } = req;
    const { documentInputId } = req.params;

    if (!user) {
      return res.status(401).end();
    }

    let notFoundOrForbidden;
    try {
      await this.documentInputService.getDocumentInputById({ documentInputId, user });
      notFoundOrForbidden = false;
    } catch {
      notFoundOrForbidden = true;
    }

    return res.status(notFoundOrForbidden ? 403 : 200).end();
  }

  registerPages(router: Router) {
    router.get('/doc-inputs/:documentInputId', needsPermission(permissions.CREATE_CONTENT), (req, res) =>
      this.handleGetDocumentInputPage(req, res)
    );
  }

  registerApi(router: Router) {
    router.get(
      '/api/v1/doc-inputs/:documentInputId',
      needsPermission(permissions.CREATE_CONTENT),
      validateParams(documentInputIdParamsOrQuerySchema),
      (req, res) => this.handleGetDocumentInput(req, res)
    );

    router.get(
      '/api/v1/doc-inputs/users/:userId',
      needsPermission(permissions.CREATE_CONTENT),
      validateParams(getDocumentInputsCreatedByUserParams),
      (req, res) => this.handleGetAllDocumentInputsCreatedByUser(req, res)
    );

    router.get(
      '/api/v1/doc-inputs/documents/:documentId',
      needsPermission(permissions.CREATE_CONTENT),
      validateParams(getDocumentInputsByDocumentIdParams),
      validateQuery(getDocumentInputsByDocumentIdQuery),
      (req, res) => this.handleGetDocumentInputsByDocumentId(req, res)
    );

    router.get(
      '/api/v1/doc-inputs/rooms/:roomId',
      needsPermission(permissions.CREATE_CONTENT),
      validateParams(getDocumentInputsByRoomIdParams),
      (req, res) => this.handleGetDocumentInputsByRoomId(req, res)
    );

    router.post(
      '/api/v1/doc-inputs',
      needsPermission(permissions.CREATE_CONTENT),
      multipartMiddleware({ cdn: this.cdn, fileField: 'files', multipleFiles: true, bodyField: 'documentInput' }),
      validateBody(createDocumentInputDataBodySchema),
      (req, res) => this.handlePostDocumentInput(req, res)
    );

    router.post(
      '/api/v1/doc-inputs/:documentInputId/sections/:sectionKey/comments',
      jsonParserLargePayload,
      needsPermission(permissions.CREATE_CONTENT),
      validateParams(createDocumentInputSectionCommentParams),
      validateBody(createDocumentInputSectionCommentBodySchema),
      (req, res) => this.handlePostDocumentInputSectionComment(req, res)
    );

    router.delete(
      '/api/v1/doc-inputs/:documentInputId/sections/:sectionKey/comments',
      jsonParserLargePayload,
      needsPermission(permissions.DELETE_OWN_PRIVATE_CONTENT),
      validateParams(deleteDocumentInputSectionCommentParams),
      validateBody(deleteDocumentInputSectionCommentBodySchema),
      (req, res) => this.handleDeleteDocumentInputSectionComment(req, res)
    );

    router.delete(
      '/api/v1/doc-inputs',
      jsonParser,
      needsPermission(permissions.DELETE_OWN_PRIVATE_CONTENT),
      validateBody(hardDeleteDocumentInputBodySchema),
      (req, res) => this.handleHardDeleteDocumentInput(req, res)
    );

    router.get(
      '/api/v1/doc-inputs/:documentInputId/authorize-resources-access',
      validateParams(getAuthorizeResourcesAccessParamsSchema),
      (req, res) => this.handleAuthorizeResourcesAccess(req, res)
    );
  }
}

export default DocumentInputController;
