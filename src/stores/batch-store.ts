import type { Collection } from 'mongodb';
import type { BatchType } from '../domain/constants.ts';
import Database, { type StoreOptions } from './database.ts';

export type DbBatch = {
  _id: string;
  batchType: BatchType;
  batchParams: Record<string, unknown>;
  createdBy: string;
  createdOn: Date;
  completedOn: Date | null;
  // Serialized errors
  errors: unknown[];
};

class BatchStore {
  static dependencies = [Database];

  collection: Collection<DbBatch>;

  constructor(db: Database) {
    this.collection = db.batches;
  }

  getBatchById(batchId: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: batchId }, { session });
  }

  getBatchesByType(batchType: BatchType, { session }: StoreOptions = {}) {
    return this.collection.find({ batchType }, { session }).toArray();
  }

  getUncompleteBatchByType(batchType: BatchType, { session }: StoreOptions = {}) {
    return this.collection.findOne({ batchType, completedOn: null }, { session });
  }

  getUncompletedBatchByTypeAndHost(
    { batchType, hostName }: { batchType: BatchType; hostName: string },
    { session }: StoreOptions = {}
  ) {
    return this.collection.findOne({ batchType, 'batchParams.hostName': hostName, 'completedOn': null }, { session });
  }

  getUncompletedBatch({ session }: StoreOptions = {}) {
    return this.collection.findOne({ completedOn: null }, { session });
  }

  createBatch(batch: DbBatch, { session }: StoreOptions = {}) {
    return this.collection.insertOne(batch, { session });
  }

  saveBatch(batch: DbBatch, { session }: StoreOptions = {}) {
    return this.collection.replaceOne({ _id: batch._id }, batch, { session, upsert: true });
  }

  async getLastBatchByBatchType(batchType: BatchType, { session }: StoreOptions = {}) {
    const lastBatches = await this.collection
      .find({ batchType }, { session })
      .sort({ createdOn: -1 })
      .limit(1)
      .toArray();
    return lastBatches[0] || null;
  }
}

export default BatchStore;
