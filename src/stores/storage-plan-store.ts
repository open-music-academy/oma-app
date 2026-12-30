import type { Collection, Filter } from 'mongodb';
import type { DbStoragePlan } from '../domain/schemas/storage-plan-schemas.ts';
import Database, { type StoreOptions } from './database.ts';
import { validate } from '../domain/validation.ts';
import { storagePlanDBSchema } from '../domain/schemas/storage-plan-schemas.ts';

export type StoragePlanWithAssignedUserCount = DbStoragePlan & { assignedUserCount: number };

class StoragePlanStore {
  static dependencies = [Database];

  collection: Collection<DbStoragePlan>;

  constructor(db: Database) {
    this.collection = db.storagePlans;
  }

  getAllStoragePlans({ session }: StoreOptions = {}) {
    return this.collection.find({}, { session }).toArray();
  }

  getAllStoragePlansWithAssignedUserCount({ session }: StoreOptions = {}) {
    return this._getStoragePlansWithAssignedUserCount({}, { session });
  }

  getStoragePlanById(id: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: id }, { session });
  }

  async getStoragePlanWithAssignedUserCountById(id: string, { session }: StoreOptions = {}) {
    const allPlans = await this._getStoragePlansWithAssignedUserCount({ _id: id }, { session });
    return allPlans[0];
  }

  async saveStoragePlan(storagePlan: DbStoragePlan, { session }: StoreOptions = {}) {
    validate(storagePlan, storagePlanDBSchema);
    await this.collection.replaceOne({ _id: storagePlan._id }, storagePlan, { session, upsert: true });
  }

  async deleteStoragePlanById(storagePlanId: string, { session }: StoreOptions = {}) {
    await this.collection.deleteOne({ _id: storagePlanId }, { session });
  }

  _getStoragePlansWithAssignedUserCount(matchFilter: Filter<DbStoragePlan>, { session }: StoreOptions = {}) {
    const pipeline = [
      {
        $match: matchFilter
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: 'storage.planId',
          as: '_tmpAssignedUserCountObject_',
          pipeline: [
            {
              $count: 'count'
            }
          ]
        }
      },
      {
        $set: {
          assignedUserCount: { $sum: '$_tmpAssignedUserCountObject_.count' }
        }
      },
      {
        $unset: '_tmpAssignedUserCountObject_'
      }
    ];

    return this.collection.aggregate<StoragePlanWithAssignedUserCount>(pipeline, { session }).toArray();
  }
}

export default StoragePlanStore;
