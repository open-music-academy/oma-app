import type { Collection, Filter } from 'mongodb';
import type { DbDocument } from '../domain/schemas/document-schemas.ts';
import Database, { type Projected, type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import { documentDBSchema } from '../domain/schemas/document-schemas.ts';
import { combineQueryConditions, createTagsPipelineQuery } from '../utils/query-utils.ts';

const documentTagsProjection = {
  _id: 1,
  tags: 1
};

export type DocumentTags = Projected<DbDocument, typeof documentTagsProjection>;

const documentMinimalMetadataProjection = {
  _id: 1,
  title: 1,
  slug: 1
};

export type DocumentMinimalMetadata = Projected<DbDocument, typeof documentMinimalMetadataProjection>;

const documentMinimalMetadataWithTagsProjection = {
  _id: 1,
  title: 1,
  slug: 1,
  tags: 1
};

export type DocumentMinimalMetadataWithTags = Projected<DbDocument, typeof documentMinimalMetadataWithTagsProjection>;

const documentCreationMetadataProjection = {
  _id: 1,
  createdOn: 1,
  createdBy: 1
};

export type DocumentCreationMetadata = Projected<DbDocument, typeof documentCreationMetadataProjection>;

const documentMetadataProjection = {
  _id: 1,
  revision: 1,
  createdOn: 1,
  updatedOn: 1,
  title: 1,
  slug: 1,
  language: 1,
  roomId: 1
};

export type DocumentMetadata = Projected<DbDocument, typeof documentMetadataProjection>;

const roomDocumentMetadataProjection = {
  '_id': 1,
  'roomId': 1,
  'order': 1,
  'revision': 1,
  'title': 1,
  'shortDescription': 1,
  'slug': 1,
  'language': 1,
  'createdOn': 1,
  'createdBy': 1,
  'updatedOn': 1,
  'updatedBy': 1,
  'tags': 1,
  'contributors': 1,
  'cdnResources': 1,
  'roomContext.draft': 1,
  'roomContext.inputSubmittingDisabled': 1
};

export type RoomDocumentMetadata = Projected<DbDocument, typeof roomDocumentMetadataProjection>;

const contributedDocumentMetadataProjection = {
  _id: 1,
  title: 1,
  shortDescription: 1,
  createdOn: 1,
  createdBy: 1,
  updatedOn: 1,
  updatedBy: 1,
  contributors: 1
};

export type ContributedDocumentMetadata = Projected<DbDocument, typeof contributedDocumentMetadataProjection>;

const documentExtendedMetadataProjection = {
  '_id': 1,
  'roomId': 1,
  'order': 1,
  'revision': 1,
  'title': 1,
  'shortDescription': 1,
  'slug': 1,
  'language': 1,
  'createdOn': 1,
  'createdBy': 1,
  'updatedOn': 1,
  'updatedBy': 1,
  'tags': 1,
  'contributors': 1,
  'publicContext.allowedEditors': 1,
  'publicContext.protected': 1,
  'publicContext.archived': 1,
  'publicContext.archiveRedirectionDocumentId': 1,
  'publicContext.verified': 1,
  'publicContext.review': 1,
  'roomContext.draft': 1,
  'roomContext.inputSubmittingDisabled': 1
};

export type DocumentExtendedMetadata = Projected<DbDocument, typeof documentExtendedMetadataProjection>;

const documentExtendedMetadataWithSearchTokensProjection = {
  ...documentExtendedMetadataProjection,
  searchTokens: 1
};

export type DocumentExtendedMetadataWithSearchTokens = Projected<
  DbDocument,
  typeof documentExtendedMetadataWithSearchTokensProjection
>;

class DocumentStore {
  static dependencies = [Database];

  collection: Collection<DbDocument>;

  constructor(db: Database) {
    this.collection = db.documents;
  }

  getDocumentById(id: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: id }, { session });
  }

  getDocumentMetadataById(id: string, { session }: StoreOptions = {}) {
    return this.collection.findOne<DocumentMetadata>({ _id: id }, { projection: documentMetadataProjection, session });
  }

  getAllPublicDocumentsCreationMetadata({ session }: StoreOptions = {}) {
    return this.collection
      .find<DocumentCreationMetadata>({ roomId: null }, { projection: documentCreationMetadataProjection, session })
      .toArray();
  }

  getDocumentsCreationMetadataByIds(ids: string[], { session }: StoreOptions = {}) {
    return this.collection
      .find<DocumentCreationMetadata>(
        { _id: { $in: ids } },
        { projection: documentCreationMetadataProjection, session }
      )
      .toArray();
  }

  getRoomDocumentsMetadataByDocumentIds(ids: string[], { session }: StoreOptions = {}) {
    return this.collection
      .find<RoomDocumentMetadata>({ _id: { $in: ids } }, { projection: roomDocumentMetadataProjection, session })
      .toArray();
  }

  getDocumentsMetadataByIds(ids: string[], { session }: StoreOptions = {}) {
    return this.collection
      .find<DocumentMetadata>({ _id: { $in: ids } }, { projection: documentMetadataProjection, session })
      .toArray();
  }

  getDocumentsExtendedMetadataByIds(ids: string[], { session }: StoreOptions = {}) {
    return this.collection
      .find<DocumentExtendedMetadata>(
        { _id: { $in: ids } },
        { projection: documentExtendedMetadataProjection, session }
      )
      .toArray();
  }

  getAllPublicDocumentsMinimalMetadata({ session }: StoreOptions = {}) {
    return this.collection
      .find<DocumentMinimalMetadata>({ roomId: null }, { projection: documentMinimalMetadataProjection, session })
      .toArray();
  }

  getDocumentsMinimalMetadataByIds(ids: string[], { session }: StoreOptions = {}) {
    return this.collection
      .find<DocumentMinimalMetadata>({ _id: { $in: ids } }, { projection: documentMinimalMetadataProjection, session })
      .toArray();
  }

  getDocumentsMetadataBySlug(slug: string, { session }: StoreOptions = {}) {
    return this.collection
      .find<DocumentMetadata>({ slug }, { projection: documentMetadataProjection, session })
      .toArray();
  }

  getPublicNonArchivedTaggedDocumentsCount({ session }: StoreOptions = {}) {
    return this.collection.countDocuments(
      {
        'roomId': null,
        'publicContext.archived': false,
        '$expr': { $gt: [{ $size: '$tags' }, 0] }
      },
      { session }
    );
  }

  getPublicNonArchivedDocumentsByContributingUser(contributingUserId: string, { session }: StoreOptions = {}) {
    return this.collection
      .find<ContributedDocumentMetadata>(
        {
          'roomId': null,
          'publicContext.archived': false,
          'contributors': contributingUserId
        },
        { projection: contributedDocumentMetadataProjection, session }
      )
      .toArray();
  }

  getPublicNonArchivedDocumentsByCreatingUser(creatingUserId: string, { session }: StoreOptions = {}) {
    return this.collection
      .find<ContributedDocumentMetadata>(
        {
          'roomId': null,
          'publicContext.archived': false,
          'createdBy': creatingUserId
        },
        { projection: contributedDocumentMetadataProjection, session }
      )
      .toArray();
  }

  getAllDocumentIds({ session }: StoreOptions = {}) {
    return this.collection.distinct('_id', {}, { session });
  }

  getDocumentIdsByRoomId(roomId: string, { session }: StoreOptions = {}) {
    return this.collection.distinct('_id', { roomId }, { session });
  }

  getDocumentsTagsByConditions(conditions: Filter<DbDocument>[], { session }: StoreOptions = {}) {
    const predicate = conditions.length ? { $and: conditions } : {};
    return this.collection.find<DocumentTags>(predicate, { projection: documentTagsProjection, session }).toArray();
  }

  getDocumentsMetadataByConditions(conditions: Filter<DbDocument>[], { session }: StoreOptions = {}) {
    const predicate = combineQueryConditions('$and', conditions, true) || {};
    return this.collection
      .find<DocumentMetadata>(predicate, { projection: documentMetadataProjection, session })
      .toArray();
  }

  getDocumentsExtendedMetadataByConditions(conditions: Filter<DbDocument>[], { session }: StoreOptions = {}) {
    return this.collection
      .find<DocumentExtendedMetadata>({ $and: conditions }, { projection: documentExtendedMetadataProjection, session })
      .toArray();
  }

  getDocumentsExtendedMetadataWithSearchTokensByConditions(
    conditions: Filter<DbDocument>[],
    { session }: StoreOptions = {}
  ) {
    return this.collection
      .find<DocumentExtendedMetadataWithSearchTokens>(
        { $and: conditions },
        { projection: documentExtendedMetadataWithSearchTokensProjection, session }
      )
      .toArray();
  }

  async getDocumentsExtendedMetadataPageByConditions(
    conditions: Filter<DbDocument>[],
    { page, pageSize }: { page: number; pageSize: number },
    { session }: StoreOptions = {}
  ) {
    const aggregatedArray = await this.collection
      .aggregate<{ metadata: { totalCount: number }[]; data: DocumentExtendedMetadata[] }>(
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
              data: [
                { $skip: (page - 1) * pageSize },
                { $limit: pageSize },
                { $project: documentExtendedMetadataProjection }
              ]
            }
          }
        ],
        { session }
      )
      .toArray();

    return {
      documents: aggregatedArray[0]?.data || [],
      totalCount: aggregatedArray[0]?.metadata[0]?.totalCount || 0
    };
  }

  getPublicNonArchivedTaggedDocumentsExtendedMetadata({ session }: StoreOptions = {}) {
    return this.collection
      .find<DocumentExtendedMetadata>(
        {
          'roomId': null,
          'publicContext.archived': false,
          '$expr': { $gt: [{ $size: '$tags' }, 0] }
        },
        { projection: documentExtendedMetadataProjection, session }
      )
      .toArray();
  }

  getPublicNonArchivedDocumentsMinimalMetadataWithTagsCursorByTag(tag: string, { session }: StoreOptions = {}) {
    return this.collection.find<DocumentMinimalMetadataWithTags>(
      {
        'roomId': null,
        'publicContext.archived': false,
        'tags': tag
      },
      { projection: documentMinimalMetadataWithTagsProjection, session }
    );
  }

  getDocumentTagsMatchingText(text: string) {
    const { isValid, query } = createTagsPipelineQuery(text);
    return isValid ? this.collection.aggregate<{ uniqueTags: string[] }>(query!).toArray() : Promise.resolve([]);
  }

  getPublicNonArchivedDocumentTagsWithCountsCursor({ session }: StoreOptions = {}) {
    return this.collection.aggregate<{ _id: string; count: number }>(
      [
        {
          $match: {
            'roomId': null,
            'publicContext.archived': false
          }
        },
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

  getAllCdnResourcesReferencedFromNonArchivedDocuments() {
    return this.collection.distinct('cdnResources', { 'roomId': null, 'publicContext.archived': false });
  }

  getAllTrackedCdnResourcesReferencedFromNonArchivedDocuments() {
    return this.collection.distinct('trackedCdnResources', { 'roomId': null, 'publicContext.archived': false });
  }

  getAllTrackedCdnResourcesReferencedFromArchivedDocuments() {
    return this.collection.distinct('trackedCdnResources', { 'roomId': null, 'publicContext.archived': true });
  }

  getAllTrackedCdnResourcesReferencedFromRoomDocuments() {
    return this.collection.distinct('trackedCdnResources', { roomId: { $ne: null } });
  }

  getLatestDocumentsMetadataCreatedByUser(
    createdBy: string,
    { session, limit }: StoreOptions & { limit?: number } = {}
  ) {
    return this.collection
      .find<DocumentMetadata>({ createdBy }, { projection: documentMetadataProjection, session })
      .sort({ createdOn: -1 })
      .limit(limit || 0)
      .toArray();
  }

  getLatestDocumentsMetadataUpdatedByUser(
    updatedBy: string,
    { session, limit }: StoreOptions & { limit?: number } = {}
  ) {
    return this.collection
      .find<DocumentMetadata>(
        { $and: [{ updatedBy }, { $expr: { $ne: ['$createdOn', '$updatedOn'] } }] },
        { projection: documentMetadataProjection, session }
      )
      .sort({ updatedOn: -1 })
      .limit(limit || 0)
      .toArray();
  }

  saveDocument(document: DbDocument, { session }: StoreOptions = {}) {
    validate(document, documentDBSchema);
    return this.collection.replaceOne({ _id: document._id }, document, { session, upsert: true });
  }

  deleteDocumentById(id: string, { session }: StoreOptions = {}) {
    return this.collection.deleteOne({ _id: id }, { session });
  }

  deleteDocumentsByRoomId(roomId: string, { session }: StoreOptions) {
    return this.collection.deleteMany({ roomId }, { session });
  }
}

export default DocumentStore;
