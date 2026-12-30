import type { Collection } from 'mongodb';
import type { DbMediaTrashItem } from '../domain/schemas/media-trash-item-schemas.ts';
import Database, { type Projected, type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import { mediaTrashItemDbSchema } from '../domain/schemas/media-trash-item-schemas.ts';

const mediaTrashItemProjection = {
  'originalItem.searchTokens': 0
};

export type MediaTrashItem = DbMediaTrashItem;

const mediaTrashItemMetadataProjection = {
  _id: 1,
  size: 1,
  createdOn: 1,
  name: 1
};

export type MediaTrashItemMetadata = Projected<DbMediaTrashItem, typeof mediaTrashItemMetadataProjection>;

class MediaTrashItemStore {
  static dependencies = [Database];

  collection: Collection<DbMediaTrashItem>;

  constructor(db: Database) {
    this.collection = db.mediaTrashItems;
  }

  getAllMediaTrashItems({ session }: StoreOptions = {}) {
    return this.collection.find<MediaTrashItem>({}, { projection: mediaTrashItemProjection, session }).toArray();
  }

  getMediaTrashItemMetadataById(mediaTrashItemId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne<MediaTrashItemMetadata>(
      { _id: mediaTrashItemId },
      { projection: mediaTrashItemMetadataProjection, session }
    );
  }

  getMediaTrashItemWithSearchTokensById(mediaTrashItemId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: mediaTrashItemId }, { session });
  }

  getMediaTrashItemsMetadataCreatedBefore(beforeDate: Date, { session }: StoreOptions = {}) {
    return this.collection
      .find<MediaTrashItemMetadata>(
        { createdOn: { $lt: beforeDate } },
        { projection: mediaTrashItemMetadataProjection, session }
      )
      .toArray();
  }

  async insertMediaTrashItem(mediaTrashItem: DbMediaTrashItem, { session }: StoreOptions = {}) {
    validate(mediaTrashItem, mediaTrashItemDbSchema);

    await this.collection.insertOne(mediaTrashItem, { session });
    const insertedMediaTrashItem = await this.collection.findOne({ _id: mediaTrashItem._id }, { session });

    return insertedMediaTrashItem;
  }

  async deleteMediaTrashItem(mediaTrashItemId: string, { session }: StoreOptions = {}) {
    await this.collection.deleteOne({ _id: mediaTrashItemId }, { session });
  }
}

export default MediaTrashItemStore;
