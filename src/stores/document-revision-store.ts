import type { Collection, Filter } from 'mongodb';
import type { DbDocumentRevision } from '../domain/schemas/document-schemas.ts';
import Database, { type Projected, type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import { combineQueryConditions } from '../utils/query-utils.ts';
import { documentRevisionDBSchema } from '../domain/schemas/document-schemas.ts';

const documentRevisionCreationProjection = {
  _id: 1,
  documentId: 1,
  createdOn: 1,
  createdBy: 1
};

export type DocumentRevisionCreation = Projected<DbDocumentRevision, typeof documentRevisionCreationProjection>;

export type AffectedDocumentRevision = {
  // The first affected revision, and its title at that time
  _id: string;
  title: string;
  documentId: string;
  roomId: string | null;
  // Title and slug of the current document
  documentTitle: string;
  documentSlug: string;
  isDocumentArchived: boolean;
  // Whether the current document still uses the resource
  isResourceUsedInDocument: boolean;
  affectedRevisionCount: number;
};

class DocumentRevisionStore {
  static dependencies = [Database];

  collection: Collection<DbDocumentRevision>;

  constructor(db: Database) {
    this.collection = db.documentRevisions;
  }

  getDocumentRevisionById(documentRevisionId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: documentRevisionId }, { session });
  }

  getAllDocumentRevisionsByDocumentId(documentId: string, { session }: StoreOptions = {}) {
    return this.collection.find({ documentId }, { sort: [['order', 1]], session }).toArray();
  }

  getAllPublicDocumentRevisionCreationMetadataCursorInInterval(
    {
      createdBy,
      contributedFrom,
      contributedUntil
    }: { createdBy: string; contributedFrom: Date | null | undefined; contributedUntil: Date | null | undefined },
    { session }: StoreOptions = {}
  ) {
    const conditions: Filter<DbDocumentRevision>[] = [{ roomId: null }];

    if (createdBy) {
      conditions.push({ createdBy });
    }

    if (contributedFrom) {
      conditions.push({ createdOn: { $gt: contributedFrom } });
    }

    if (contributedUntil) {
      conditions.push({ createdOn: { $lt: contributedUntil } });
    }

    const filter = combineQueryConditions('$and', conditions, false);

    return this.collection.find<DocumentRevisionCreation>(filter, {
      projection: documentRevisionCreationProjection,
      session
    });
  }

  getFirstAffectedDocumentRevisionsPerDocumentByReferencedCdnResourceName(cdnResourceName: string) {
    const pipeline = [
      {
        $match: {
          cdnResources: cdnResourceName
        }
      },
      {
        $group: {
          _id: '$documentId',
          affectedRevisionCount: {
            $count: {}
          },
          firstRevision: {
            $top: {
              output: {
                _id: '$_id',
                title: '$title'
              },
              sortBy: {
                order: 1
              }
            }
          },
          roomIds: {
            $addToSet: '$roomId'
          }
        }
      },
      {
        $set: {
          _id: '$firstRevision._id',
          documentId: '$_id',
          roomId: {
            $arrayElemAt: ['$roomIds', 0]
          },
          title: '$firstRevision.title'
        }
      },
      {
        $lookup: {
          from: 'documents',
          let: {
            documentId: '$documentId'
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: ['$_id', '$$documentId']
                }
              }
            },
            {
              $project: {
                _id: 1,
                title: 1,
                slug: 1,
                publicContext: 1,
                cdnResources: 1
              }
            }
          ],
          as: 'document'
        }
      },
      {
        $unwind: '$document'
      },
      {
        $set: {
          documentTitle: '$document.title',
          documentSlug: '$document.slug',
          isDocumentArchived: {
            $cond: {
              if: {
                $eq: ['$document.publicContext.archived', true]
              },
              then: true,
              else: false
            }
          },
          isResourceUsedInDocument: {
            $cond: {
              if: {
                $in: [cdnResourceName, '$document.cdnResources']
              },
              then: true,
              else: false
            }
          }
        }
      },
      {
        $unset: ['roomIds', 'firstRevision', 'document']
      }
    ];

    return this.collection.aggregate<AffectedDocumentRevision>(pipeline).toArray();
  }

  saveDocumentRevision(documentRevision: DbDocumentRevision, { session }: StoreOptions = {}) {
    validate(documentRevision, documentRevisionDBSchema);
    return this.collection.replaceOne({ _id: documentRevision._id }, documentRevision, { session, upsert: true });
  }

  saveDocumentRevisions(documentRevisions: DbDocumentRevision[], { session }: StoreOptions = {}) {
    documentRevisions.forEach(documentRevision => validate(documentRevision, documentRevisionDBSchema));
    return Promise.all(
      documentRevisions.map(documentRevision =>
        this.collection.replaceOne({ _id: documentRevision._id }, documentRevision, { session, upsert: true })
      )
    );
  }

  deleteDocumentRevisionsByDocumentId(documentId: string, { session }: StoreOptions = {}) {
    return this.collection.deleteMany({ documentId }, { session });
  }

  deleteDocumentRevisionsByRoomId(roomId: string, { session }: StoreOptions) {
    return this.collection.deleteMany({ roomId }, { session });
  }
}

export default DocumentRevisionStore;
