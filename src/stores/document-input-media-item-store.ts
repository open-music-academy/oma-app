import type { Collection } from 'mongodb';
import type { DbDocumentInputMediaItem } from '../domain/schemas/document-input-media-item-schemas.ts';
import Database, { type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import { documentInputMediaItemDbSchema } from '../domain/schemas/document-input-media-item-schemas.ts';

class DocumentInputMediaItemStore {
  static dependencies = [Database];

  collection: Collection<DbDocumentInputMediaItem>;

  constructor(db: Database) {
    this.collection = db.documentInputMediaItems;
  }

  getAllDocumentInputMediaItemByRoomId(roomId: string, { session }: StoreOptions = {}) {
    return this.collection.find({ roomId }, { session }).toArray();
  }

  async insertDocumentInputMediaItem(documentInputMediaItem: DbDocumentInputMediaItem, { session }: StoreOptions = {}) {
    validate(documentInputMediaItem, documentInputMediaItemDbSchema);
    await this.collection.insertOne(documentInputMediaItem, { session });
    return documentInputMediaItem;
  }

  async deleteDocumentInputMediaItem(documentInputMediaItemId: string, { session }: StoreOptions = {}) {
    await this.collection.deleteOne({ _id: documentInputMediaItemId }, { session });
  }

  async deleteDocumentInputMediaItemsByDocumentInputIds(documentInputIds: string[], { session }: StoreOptions = {}) {
    await this.collection.deleteMany({ documentInputId: { $in: documentInputIds } }, { session });
  }

  async deleteDocumentInputMediaItemsByDocumentInputId(documentInputId: string, { session }: StoreOptions = {}) {
    await this.collection.deleteMany({ documentInputId }, { session });
  }

  async deleteDocumentInputMediaItemsByRoomId(roomId: string, { session }: StoreOptions = {}) {
    await this.collection.deleteMany({ roomId }, { session });
  }
}

export default DocumentInputMediaItemStore;
