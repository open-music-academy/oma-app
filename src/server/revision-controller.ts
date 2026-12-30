import type { Request, Response, Router } from 'express';
import httpErrors from 'http-errors';
import PageRenderer from './page-renderer.tsx';
import { PAGE_NAME } from '../domain/page-name.ts';
import RoomService from '../services/room-service.ts';
import DocumentService from '../services/document-service.ts';
import { isRoomOwnerOrInvitedMember } from '../utils/room-utils.ts';
import permissions, { hasUserPermission } from '../domain/permissions.ts';
import DocumentRequestService from '../services/document-request-service.ts';
import ClientDataMappingService from '../services/client-data-mapping-service.ts';

const { NotFound, Forbidden } = httpErrors;

class RevisionController {
  static dependencies = [DocumentService, RoomService, DocumentRequestService, ClientDataMappingService, PageRenderer];

  roomService: RoomService;
  pageRenderer: PageRenderer;
  documentService: DocumentService;
  documentRequestService: DocumentRequestService;
  clientDataMappingService: ClientDataMappingService;

  constructor(
    documentService: DocumentService,
    roomService: RoomService,
    documentRequestService: DocumentRequestService,
    clientDataMappingService: ClientDataMappingService,
    pageRenderer: PageRenderer
  ) {
    this.roomService = roomService;
    this.pageRenderer = pageRenderer;
    this.documentService = documentService;
    this.documentRequestService = documentRequestService;
    this.clientDataMappingService = clientDataMappingService;
  }

  async handleGetRevisionPage(req: Request<{ id: string }>, res: Response) {
    const { user } = req;
    const revision = await this.documentService.getDocumentRevisionById(req.params.id);

    if (!revision) {
      throw new NotFound();
    }

    const document = (await this.documentService.getDocumentById(revision.documentId))!;
    if (document.publicContext?.archived && !hasUserPermission(user, permissions.MANAGE_PUBLIC_CONTENT)) {
      throw new NotFound();
    }

    const room = revision.roomId ? await this.roomService.getRoomById(revision.roomId) : null;

    if (room && !isRoomOwnerOrInvitedMember({ room, userId: user?._id })) {
      throw new Forbidden();
    }

    const mappedRevision = await this.clientDataMappingService.mapDocOrRevision(revision, req.user);

    await this.documentRequestService.tryRegisterDocumentRevisionReadRequest({ documentRevision: revision, user });

    return this.pageRenderer.sendPage(req, res, PAGE_NAME.revision, { revision: mappedRevision });
  }

  registerPages(router: Router) {
    router.get('/revs/:id', (req, res) => this.handleGetRevisionPage(req, res));
  }
}

export default RevisionController;
