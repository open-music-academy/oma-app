import type { Collection } from 'mongodb';
import type { DbDocumentInput } from '../domain/schemas/document-input-schemas.ts';
import Database, { type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import { documentInputDbSchema } from '../domain/schemas/document-input-schemas.ts';

class DocumentInputStore {
  static dependencies = [Database];

  collection: Collection<DbDocumentInput>;

  constructor(db: Database) {
    this.collection = db.documentInputs;
  }

  getDocumentInputById(documentInputId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: documentInputId }, { session });
  }

  getDocumentInputsByIds(documentInputIds: string[], { session }: StoreOptions = {}) {
    return this.collection.find({ _id: { $in: documentInputIds } }, { session }).toArray();
  }

  getAllDocumentInputsCreatedByUser(userId: string, { session }: StoreOptions = {}) {
    return this.collection.find({ createdBy: userId }, { session }).toArray();
  }

  getDocumentInputsByDocumentId(documentId: string, { session }: StoreOptions = {}) {
    return this.collection.find({ documentId }, { session }).toArray();
  }

  getDocumentInputsByDocumentIds(documentIds: string[], { session }: StoreOptions = {}) {
    return this.collection.find({ documentId: { $in: documentIds } }, { session }).toArray();
  }

  saveDocumentInput(documentInput: DbDocumentInput, { session }: StoreOptions = {}) {
    validate(documentInput, documentInputDbSchema);
    return this.collection.replaceOne({ _id: documentInput._id }, documentInput, { session, upsert: true });
  }

  deleteDocumentInputById(documentInputId: string, { session }: StoreOptions = {}) {
    return this.collection.deleteOne({ _id: documentInputId }, { session });
  }

  deleteDocumentInputsByIds(documentInputIds: string[], { session }: StoreOptions = {}) {
    return this.collection.deleteMany({ _id: { $in: documentInputIds } }, { session });
  }

  deleteDocumentInputsByDocumentId(documentId: string, { session }: StoreOptions = {}) {
    return this.collection.deleteMany({ documentId }, { session });
  }

  deleteDocumentInputsByDocumentIds(documentIds: string[], { session }: StoreOptions = {}) {
    return this.collection.deleteMany({ documentId: { $in: documentIds } }, { session });
  }
}

export default DocumentInputStore;
