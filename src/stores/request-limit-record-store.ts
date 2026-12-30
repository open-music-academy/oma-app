import type { Collection } from 'mongodb';
import Database, { type StoreOptions } from './database.ts';

export type DbRequestLimitRecord = {
  _id: string;
  count: number;
  expiresOn: Date;
};

class RequestLimitRecordStore {
  static dependencies = [Database];

  collection: Collection<DbRequestLimitRecord>;

  constructor(db: Database) {
    this.collection = db.requestLimitRecords;
  }

  _createId({ requestKey, ipAddress }: { requestKey: string; ipAddress: string }) {
    return `${requestKey}|${ipAddress}`;
  }

  async createOrUpdateRequestLimitRecord(
    {
      ipAddress,
      requestKey,
      setExpiresOnOnInsert,
      maxRequests = 1
    }: { ipAddress: string; requestKey: string; setExpiresOnOnInsert: Date; maxRequests?: number },
    { session }: StoreOptions = {}
  ) {
    const filter = {
      _id: this._createId({ requestKey, ipAddress })
    };

    const aggregationPipeline = [
      {
        $set: {
          count: {
            $min: [{ $max: [1, { $add: ['$count', 1] }] }, maxRequests]
          },
          expiresOn: {
            $min: ['$expiresOn', setExpiresOnOnInsert]
          }
        }
      }
    ];

    const options = {
      session,
      upsert: true,
      returnDocument: 'after' as const
    };

    const value = await this.collection.findOneAndUpdate(filter, aggregationPipeline, options);
    return value;
  }
}

export default RequestLimitRecordStore;
