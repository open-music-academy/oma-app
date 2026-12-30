import type { DbDocumentComment } from '../domain/schemas/document-comment-schemas.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import { firstBy } from 'thenby';
import httpErrors from 'http-errors';
import Logger from '../common/logger.ts';
import uniqueId from '../utils/unique-id.ts';
import RoomStore from '../stores/room-store.ts';
import EventStore from '../stores/event-store.ts';
import DocumentStore from '../stores/document-store.ts';
import TransactionRunner from '../stores/transaction-runner.ts';
import DocumentCommentStore from '../stores/document-comment-store.ts';
import { checkPermissionsOnDocumentCommentCreation } from '../utils/document-comment-utils.ts';

const logger = new Logger(import.meta.url);

const { Forbidden, NotFound } = httpErrors;

class DocumentCommentService {
  static dependencies = [DocumentCommentStore, DocumentStore, RoomStore, EventStore, TransactionRunner];

  documentCommentStore: DocumentCommentStore;
  documentStore: DocumentStore;
  roomStore: RoomStore;
  eventStore: EventStore;
  transactionRunner: TransactionRunner;

  constructor(
    documentCommentStore: DocumentCommentStore,
    documentStore: DocumentStore,
    roomStore: RoomStore,
    eventStore: EventStore,
    transactionRunner: TransactionRunner
  ) {
    this.documentCommentStore = documentCommentStore;
    this.documentStore = documentStore;
    this.roomStore = roomStore;
    this.eventStore = eventStore;
    this.transactionRunner = transactionRunner;
  }

  getDocumentCommentById(documentCommentId: string) {
    return this.documentCommentStore.getDocumentCommentById(documentCommentId);
  }

  async getAllDocumentComments(documentId: string) {
    const comments = await this.documentCommentStore.getAllDocumentCommentsByDocumentId(documentId);
    return comments.sort(firstBy(comment => comment.createdOn, 'desc'));
  }

  async createDocumentComment({
    data,
    user,
    silentCreation = false
  }: {
    data: { documentId: string; topic: string; text: string };
    user: DbUser;
    silentCreation?: boolean;
  }) {
    const { documentId, topic, text } = data;

    let newDocumentComment: DbDocumentComment;
    await this.transactionRunner.run(async session => {
      const document = await this.documentStore.getDocumentById(documentId, { session });
      if (!document) {
        throw new NotFound(`Document with ID ${documentId} does not exist`);
      }

      const room = document.roomId ? await this.roomStore.getRoomById(document.roomId, { session }) : null;

      try {
        checkPermissionsOnDocumentCommentCreation({ document, room, user });
      } catch (error) {
        logger.error(error);
        throw new Forbidden((error as Error).message);
      }

      newDocumentComment = {
        _id: uniqueId.create(),
        documentId,
        createdOn: new Date(),
        createdBy: user._id,
        deletedOn: null,
        deletedBy: null,
        topic: topic.trim(),
        text: text.trim()
      };

      await this.documentCommentStore.saveDocumentComment(newDocumentComment, { session });
      if (!silentCreation) {
        await this.eventStore.recordDocumentCommentCreatedEvent(
          { documentComment: newDocumentComment, document, user },
          { session }
        );
      }
    });

    return newDocumentComment!;
  }

  async updateDocumentCommentsTopic({
    documentId,
    oldTopic,
    newTopic
  }: {
    documentId: string;
    oldTopic: string;
    newTopic: string;
  }) {
    await this.documentCommentStore.updateDocumentCommentsTopic({ documentId, oldTopic, newTopic });
  }

  async deleteDocumentComment({ documentCommentId, user }: { documentCommentId: string; user: DbUser }) {
    const documentComment = (await this.documentCommentStore.getDocumentCommentById(documentCommentId))!;

    await this.documentCommentStore.saveDocumentComment({
      ...documentComment,
      deletedOn: new Date(),
      deletedBy: user._id,
      text: ''
    });
  }
}

export default DocumentCommentService;
