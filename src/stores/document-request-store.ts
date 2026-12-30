import type { Collection } from 'mongodb';
import type { DbDocumentRequest } from '../domain/schemas/document-request-schemas.ts';
import Database from './database.ts';
import { validate } from '../domain/validation.ts';
import { dateToNumericDay } from '../utils/date-utils.js';
import { combineQueryConditions } from '../utils/query-utils.js';
import { documentRequestDbInsertSchema } from '../domain/schemas/document-request-schemas.ts';

type DocumentRequestCounters = Pick<
  DbDocumentRequest,
  'totalCount' | 'readCount' | 'writeCount' | 'anonymousCount' | 'loggedInCount'
>;

class DocumentRequestStore {
  static dependencies = [Database];

  collection: Collection<DbDocumentRequest>;

  constructor(db: Database) {
    this.collection = db.documentRequests;
  }

  getAllDocumentRequestCountersCursor({
    registeredFrom,
    registeredUntil,
    daysOfWeek
  }: {
    registeredFrom?: Date | null | undefined;
    registeredUntil?: Date | null | undefined;
    daysOfWeek?: number[];
  } = {}) {
    const filters = [];
    let matchStage;

    if (registeredFrom) {
      filters.push({ day: { $gt: dateToNumericDay(registeredFrom) } });
    }

    if (registeredUntil) {
      filters.push({ day: { $lt: dateToNumericDay(registeredUntil) } });
    }

    if (daysOfWeek) {
      filters.push({ dayOfWeek: { $in: daysOfWeek } });
    }

    if (filters.length) {
      matchStage = { $match: combineQueryConditions('$and', filters, false) };
    }

    const groupStage = {
      $group: {
        _id: '$documentId',
        totalCount: { $sum: '$totalCount' },
        readCount: { $sum: '$readCount' },
        writeCount: { $sum: '$writeCount' },
        anonymousCount: { $sum: '$anonymousCount' },
        loggedInCount: { $sum: '$loggedInCount' }
      }
    };

    const projectStage = {
      $project: {
        documentId: '$_id',
        totalCount: 1,
        readCount: 1,
        writeCount: 1,
        anonymousCount: 1,
        loggedInCount: 1
      }
    };

    const stages = [matchStage, groupStage, projectStage].filter(stage => !!stage);

    return this.collection.aggregate<DocumentRequestCounters & { _id: string; documentId: string }>(stages);
  }

  async incrementDocumentRequestCounters({
    documentId,
    day,
    dayOfWeek,
    expiresOn,
    increments
  }: {
    documentId: string;
    day: number;
    dayOfWeek: DbDocumentRequest['dayOfWeek'];
    expiresOn: Date;
    increments: DocumentRequestCounters;
  }) {
    const defaultValuesOnInsert = {
      documentId,
      day,
      dayOfWeek,
      expiresOn
    };

    validate({ ...defaultValuesOnInsert, ...increments }, documentRequestDbInsertSchema);

    await this.collection.updateOne(
      {
        documentId,
        day,
        dayOfWeek
      },
      {
        $inc: increments,
        $setOnInsert: defaultValuesOnInsert
      },
      {
        upsert: true
      }
    );
  }
}

export default DocumentRequestStore;
