import type { Collection } from 'mongodb';
import Database, { type Projected, type StoreOptions } from './database.ts';
import uniqueId from '../utils/unique-id.js';

const RATING_VALUES = [1, 2, 3, 4, 5];

const documentRatingProjection = {
  _id: 1,
  documentId: 1,
  ratingsCount: 1,
  ratingsCountPerValue: 1,
  averageRatingValue: 1
};

export type DocumentRating = Projected<DbDocumentRating, typeof documentRatingProjection>;

type DbRating = {
  userId: string;
  value: number;
  ratedOn: Date;
};

export type DbDocumentRating = {
  _id: string;
  documentId: string;
  ratings: DbRating[];
  ratingsCount: number;
  // The number of ratings with 1, 2, 3, 4 and 5 stars
  ratingsCountPerValue: number[];
  averageRatingValue: number | null;
};

class DocumentRatingStore {
  static dependencies = [Database];

  collection: Collection<DbDocumentRating>;

  constructor(db: Database) {
    this.collection = db.documentRatings;
  }

  getAllDocumentRatings({ session }: StoreOptions = {}) {
    return this.collection.find<DocumentRating>({}, { projection: documentRatingProjection, session }).toArray();
  }

  getDocumentRatingByDocumentId(documentId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne<DocumentRating>({ documentId }, { projection: documentRatingProjection, session });
  }

  getDocumentRatingsByDocumentIds(documentIds: string[], { session }: StoreOptions = {}) {
    return this.collection
      .find<DocumentRating>({ documentId: { $in: documentIds } }, { projection: documentRatingProjection, session })
      .toArray();
  }

  async getRating({ documentId, userId }: { documentId: string; userId: string }, { session }: StoreOptions = {}) {
    const foundRatings = await this.collection
      .aggregate<DbRating>(
        [
          { $match: { documentId, 'ratings.userId': userId } },
          { $unwind: '$ratings' },
          { $match: { 'ratings.userId': userId } },
          { $replaceRoot: { newRoot: '$ratings' } }
        ],
        { session }
      )
      .toArray();

    return foundRatings[0] || null;
  }

  saveRating(
    { documentId, userId, value, ratedOn }: { documentId: string; userId: string; value: number; ratedOn: Date },
    { session }: StoreOptions = {}
  ) {
    const initialDocumentRating = {
      _id: uniqueId.create(),
      documentId,
      ratings: [],
      ratingsCount: 0,
      ratingsCountPerValue: RATING_VALUES.map(() => 0),
      averageRatingValue: null
    };

    const upsertedRating = {
      userId,
      value,
      ratedOn
    };

    const updatePipeline = [
      {
        $set: {
          _id: { $ifNull: ['$_id', initialDocumentRating._id] },
          documentId: { $ifNull: ['$documentId', initialDocumentRating.documentId] },
          ratings: { $ifNull: ['$ratings', initialDocumentRating.ratings] },
          ratingsCount: { $ifNull: ['$ratingsCount', initialDocumentRating.ratingsCount] },
          ratingsCountPerValue: { $ifNull: ['$ratingsCountPerValue', initialDocumentRating.ratingsCountPerValue] },
          averageRatingValue: { $ifNull: ['$averageRatingValue', initialDocumentRating.averageRatingValue] }
        }
      },
      {
        $set: {
          ratings: { $filter: { input: '$ratings', cond: { $ne: ['$$this.userId', userId] } } }
        }
      },
      {
        $set: {
          ratings: { $concatArrays: ['$ratings', [upsertedRating]] }
        }
      },
      {
        $set: {
          ratingsCount: { $size: '$ratings' },
          ratingsCountPerValue: RATING_VALUES.map(ratingValue => ({
            $size: { $filter: { input: '$ratings', cond: { $eq: ['$$this.value', ratingValue] } } }
          })),
          averageRatingValue: { $avg: '$ratings.value' }
        }
      }
    ];

    return this.collection.updateOne({ documentId }, updatePipeline, { upsert: true, session });
  }

  deleteRating({ documentId, userId }: { documentId: string; userId: string }, { session }: StoreOptions = {}) {
    const updatePipeline = [
      {
        $set: {
          ratings: { $filter: { input: '$ratings', cond: { $ne: ['$$this.userId', userId] } } }
        }
      },
      {
        $set: {
          ratingsCount: { $size: '$ratings' },
          ratingsCountPerValue: RATING_VALUES.map(ratingValue => ({
            $size: { $filter: { input: '$ratings', cond: { $eq: ['$$this.value', ratingValue] } } }
          })),
          averageRatingValue: { $avg: '$ratings.value' }
        }
      }
    ];

    return this.collection.updateOne({ documentId, 'ratings.userId': userId }, updatePipeline, { session });
  }
}

export default DocumentRatingStore;
