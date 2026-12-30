import type { Collection } from 'mongodb';
import type { ValueOf } from '../domain/constants.ts';
import dayjs from 'dayjs';
import Database from './database.ts';
import uniqueId from '../utils/unique-id.ts';

const LOCK_TYPE = {
  user: 'user',
  room: 'room',
  task: 'task',
  batch: 'batch',
  event: 'event',
  document: 'document',
  storagePlan: 'storage-plan',
  maintenance: 'maintenance',
  documentCategory: 'document-category'
} as const;

type LockType = ValueOf<typeof LOCK_TYPE>;

export type DbLock = {
  _id: string;
  type: LockType;
  key: string;
  expiresOn: Date | null;
};

class LockStore {
  static dependencies = [Database];

  collection: Collection<DbLock>;

  constructor(db: Database) {
    this.collection = db.locks;
  }

  takeUserLock(key: string) {
    return this._takeLock({ type: LOCK_TYPE.user, key, expirationTimeInMinutes: 1 });
  }

  takeRoomLock(key: string) {
    return this._takeLock({ type: LOCK_TYPE.room, key, expirationTimeInMinutes: 1 });
  }

  takeTaskLock(key: string) {
    return this._takeLock({ type: LOCK_TYPE.task, key, expirationTimeInMinutes: 1 });
  }

  takeBatchLock(key: string) {
    return this._takeLock({ type: LOCK_TYPE.batch, key, expirationTimeInMinutes: 1 });
  }

  takeEventLock(key: string) {
    return this._takeLock({ type: LOCK_TYPE.event, key, expirationTimeInMinutes: 5 });
  }

  takeDocumentLock(key: string) {
    return this._takeLock({ type: LOCK_TYPE.document, key, expirationTimeInMinutes: 1 });
  }

  takeStoragePlanLock(key: string) {
    return this._takeLock({ type: LOCK_TYPE.storagePlan, key, expirationTimeInMinutes: 1 });
  }

  takeMaintenanceLock(key: string) {
    return this._takeLock({ type: LOCK_TYPE.maintenance, key, expirationTimeInMinutes: 30 });
  }

  takeDocumentCategoryLock(key: string) {
    return this._takeLock({ type: LOCK_TYPE.documentCategory, key, expirationTimeInMinutes: 1 });
  }

  async releaseLock(lock: Pick<DbLock, 'type' | 'key'>) {
    await this.collection.deleteOne({ type: lock.type, key: lock.key });
  }

  async _takeLock({
    type,
    key,
    expirationTimeInMinutes
  }: {
    type: LockType;
    key: string;
    expirationTimeInMinutes: number;
  }) {
    const expiresOn = expirationTimeInMinutes ? dayjs().add(expirationTimeInMinutes, 'minutes').toDate() : null;

    const lock = { _id: uniqueId.create(), type, key, expiresOn };

    await this.collection.insertOne(lock);
    return lock;
  }
}

export default LockStore;
