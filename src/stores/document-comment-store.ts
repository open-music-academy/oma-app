import type { Collection } from 'mongodb';
import type { DbDocumentComment } from '../domain/schemas/document-comment-schemas.ts';
import Database, { type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import { documentCommentDBSchema } from '../domain/schemas/document-comment-schemas.ts';

class DocumentCommentStore {
  static dependencies = [Database];

  collection: Collection<DbDocumentComment>;

  constructor(db: Database) {
    this.collection = db.documentComments;
  }

  getDocumentCommentById(documentCommentId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: documentCommentId }, { session });
  }

  getAllDocumentCommentsByDocumentId(documentId: string, { session }: StoreOptions = {}) {
    return this.collection.find({ documentId }, { session }).toArray();
  }

  deleteDocumentCommentById(documentCommentId: string, { session }: StoreOptions = {}) {
    return this.collection.deleteOne({ _id: documentCommentId }, { session });
  }

  saveDocumentComment(documentComment: DbDocumentComment, { session }: StoreOptions = {}) {
    validate(documentComment, documentCommentDBSchema);
    return this.collection.replaceOne({ _id: documentComment._id }, documentComment, { session, upsert: true });
  }

  updateDocumentCommentsTopic(
    { documentId, oldTopic, newTopic }: { documentId: string; oldTopic: string; newTopic: string },
    { session }: StoreOptions = {}
  ) {
    return this.collection.updateMany(
      { documentId, topic: oldTopic },
      { $set: { topic: newTopic } },
      { session, upsert: true }
    );
  }

  deleteDocumentCommentsByDocumentId(documentId: string, { session }: StoreOptions = {}) {
    return this.collection.deleteMany({ documentId }, { session });
  }

  deleteDocumentCommentsByDocumentIds(documentIds: string[], { session }: StoreOptions = {}) {
    return this.collection.deleteMany({ documentId: { $in: documentIds } }, { session });
  }
}

export default DocumentCommentStore;
