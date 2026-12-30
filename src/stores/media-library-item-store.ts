import type { Collection, Filter } from 'mongodb';
import type { DbMediaLibraryItem, DbMediaLibraryItemMetadata } from '../domain/schemas/media-library-item-schemas.ts';
import Database, { type Projected, type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import { combineQueryConditions, createTagsPipelineQuery } from '../utils/query-utils.js';
import {
  mediaLibraryItemDbSchema,
  mediaLibraryItemMetadataUpdateDbSchema
} from '../domain/schemas/media-library-item-schemas.ts';

const mediaLibraryItemProjection = {
  searchTokens: 0
};

export type MediaLibraryItemWithoutSearchTokens = Omit<DbMediaLibraryItem, 'searchTokens'>;

const mediaLibraryItemNameAndTagsProjection = {
  _id: 1,
  name: 1,
  tags: 1
};

export type MediaLibraryItemNameAndTags = Projected<DbMediaLibraryItem, typeof mediaLibraryItemNameAndTagsProjection>;

class MediaLibraryItemStore {
  static dependencies = [Database];

  collection: Collection<DbMediaLibraryItem>;

  constructor(db: Database) {
    this.collection = db.mediaLibraryItems;
  }

  getMediaLibraryItemById(mediaLibraryItemId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne<MediaLibraryItemWithoutSearchTokens>(
      { _id: mediaLibraryItemId },
      { projection: mediaLibraryItemProjection, session }
    );
  }

  getMediaLibraryItemWithSearchTokensById(mediaLibraryItemId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: mediaLibraryItemId }, { session });
  }

  getMediaLibraryItemByUrl(url: string, { session }: StoreOptions = {}) {
    return this.collection.findOne<MediaLibraryItemWithoutSearchTokens>(
      { url },
      { projection: mediaLibraryItemProjection, session }
    );
  }

  getMediaLibraryItemsCount({ session }: StoreOptions = {}) {
    return this.collection.countDocuments({}, { session });
  }

  getAllMediaLibraryItems({ session }: StoreOptions = {}) {
    return this.collection
      .find<MediaLibraryItemWithoutSearchTokens>({}, { projection: mediaLibraryItemProjection, session })
      .toArray();
  }

  getMediaLibraryItemsWithSearchTokensByConditions(
    conditions: Filter<DbMediaLibraryItem>[],
    { session }: StoreOptions = {}
  ) {
    return this.collection.find(combineQueryConditions('$and', conditions), { session }).toArray();
  }

  getMediaLibraryItemTagsMatchingText(text: string) {
    const { isValid, query } = createTagsPipelineQuery(text);
    return isValid ? this.collection.aggregate<{ uniqueTags: string[] }>(query!).toArray() : Promise.resolve([]);
  }

  getMediaLibraryItemTagsWithCountsCursor({ session }: StoreOptions = {}) {
    return this.collection.aggregate<{ _id: string; count: number }>(
      [
        {
          $unwind: '$tags'
        },
        {
          $group: {
            _id: '$tags',
            count: { $sum: 1 }
          }
        }
      ],
      { session }
    );
  }

  getMediaLibraryItemsNameAndTagsCursorByTag(tag: string, { session }: StoreOptions = {}) {
    return this.collection.find<MediaLibraryItemNameAndTags>(
      {
        tags: tag
      },
      { projection: mediaLibraryItemNameAndTagsProjection, session }
    );
  }

  async getMediaLibraryItemsPageByConditions(
    conditions: Filter<DbMediaLibraryItem>[],
    { page, pageSize }: { page: number; pageSize: number },
    { session }: StoreOptions = {}
  ) {
    const aggregatedArray = await this.collection
      .aggregate<{ metadata: { totalCount: number }[]; data: MediaLibraryItemWithoutSearchTokens[] }>(
        [
          {
            $match: { $and: conditions }
          },
          {
            $sort: { updatedOn: -1 }
          },
          {
            $facet: {
              metadata: [{ $count: 'totalCount' }],
              data: [{ $skip: (page - 1) * pageSize }, { $limit: pageSize }, { $project: mediaLibraryItemProjection }]
            }
          }
        ],
        { session }
      )
      .toArray();

    return {
      mediaLibraryItems: aggregatedArray[0]?.data || [],
      totalCount: aggregatedArray[0]?.metadata[0]?.totalCount || 0
    };
  }

  async insertMediaLibraryItem(mediaLibraryItem: DbMediaLibraryItem, { session }: StoreOptions = {}) {
    validate(mediaLibraryItem, mediaLibraryItemDbSchema);

    await this.collection.insertOne(mediaLibraryItem, { session });
    const insertedMediaLibraryItem = await this.collection.findOne<MediaLibraryItemWithoutSearchTokens>(
      { _id: mediaLibraryItem._id },
      { projection: mediaLibraryItemProjection, session }
    );

    return insertedMediaLibraryItem;
  }

  async updateMediaLibraryItem(
    mediaLibraryItemId: string,
    metadata: DbMediaLibraryItemMetadata,
    { session }: StoreOptions = {}
  ) {
    validate(metadata, mediaLibraryItemMetadataUpdateDbSchema);

    const filter = { _id: mediaLibraryItemId };
    const update = { $set: { ...metadata } };
    const options = { returnDocument: 'after' as const, projection: mediaLibraryItemProjection, session };

    const value = await this.collection.findOneAndUpdate(filter, update, options);
    return value;
  }

  async deleteMediaLibraryItem(mediaLibraryItemId: string, { session }: StoreOptions = {}) {
    await this.collection.deleteOne({ _id: mediaLibraryItemId }, { session });
  }
}

export default MediaLibraryItemStore;
