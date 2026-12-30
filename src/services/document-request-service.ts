import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { DbDocument, DbDocumentRevision } from '../domain/schemas/document-schemas.ts';
import ServerConfig from '../bootstrap/server-config.ts';
import DocumentRequestStore from '../stores/document-request-store.ts';
import { addDays, dateToNumericDay, getDayOfWeek, getStartOfDay } from '../utils/date-utils.ts';

class DocumentRequestService {
  static dependencies = [DocumentRequestStore, ServerConfig];

  documentRequestStore: DocumentRequestStore;
  serverConfig: ServerConfig;

  constructor(documentRequestStore: DocumentRequestStore, serverConfig: ServerConfig) {
    this.documentRequestStore = documentRequestStore;
    this.serverConfig = serverConfig;
  }

  async registerDocumentRequest({
    document,
    documentRevision,
    user,
    isWriteRequest
  }: {
    document: Pick<DbDocument, '_id' | 'roomId'> | null;
    documentRevision: Pick<DbDocumentRevision, 'documentId' | 'roomId'> | null;
    user: DbUser | null | undefined;
    isWriteRequest: boolean;
  }) {
    if ((document && documentRevision) || (!document && !documentRevision)) {
      throw new Error('Either document or document revision must be provided');
    }

    if (document?.roomId || documentRevision?.roomId) {
      return;
    }

    const startOfDay = getStartOfDay(new Date());

    await this.documentRequestStore.incrementDocumentRequestCounters({
      documentId: documentRevision?.documentId ?? document!._id,
      day: dateToNumericDay(startOfDay),
      dayOfWeek: getDayOfWeek(startOfDay)!,
      expiresOn: addDays(startOfDay, this.serverConfig.documentRequestExpiryTimeoutInDays + 1),
      increments: {
        totalCount: 1,
        readCount: isWriteRequest ? 0 : 1,
        writeCount: isWriteRequest ? 1 : 0,
        anonymousCount: user ? 0 : 1,
        loggedInCount: user ? 1 : 0
      }
    });
  }

  tryRegisterDocumentReadRequest({
    document,
    user
  }: {
    document: Pick<DbDocument, '_id' | 'roomId'> | null;
    user: DbUser | null | undefined;
  }) {
    return this.registerDocumentRequest({ document, documentRevision: null, user, isWriteRequest: false });
  }

  tryRegisterDocumentWriteRequest({
    document,
    user
  }: {
    document: Pick<DbDocument, '_id' | 'roomId'> | null;
    user: DbUser | null | undefined;
  }) {
    return this.registerDocumentRequest({ document, documentRevision: null, user, isWriteRequest: true });
  }

  tryRegisterDocumentRevisionReadRequest({
    documentRevision,
    user
  }: {
    documentRevision: Pick<DbDocumentRevision, 'documentId' | 'roomId'> | null;
    user: DbUser | null | undefined;
  }) {
    return this.registerDocumentRequest({ document: null, documentRevision, user, isWriteRequest: false });
  }
}

export default DocumentRequestService;
