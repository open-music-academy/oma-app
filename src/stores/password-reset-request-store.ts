import type { Collection } from 'mongodb';
import Database, { type StoreOptions } from './database.ts';

export type DbPasswordResetRequest = {
  _id: string;
  userId: string;
  passwordHash: string;
  verificationCode: string;
  expiresOn: Date;
};

class PasswordResetRequestStore {
  static dependencies = [Database];

  collection: Collection<DbPasswordResetRequest>;

  constructor(db: Database) {
    this.collection = db.passwordResetRequests;
  }

  getRequestById(id: string, { session }: StoreOptions = {}) {
    return this.collection.findOne({ _id: id }, { session });
  }

  deleteRequestById(id: string, { session }: StoreOptions = {}) {
    return this.collection.deleteOne({ _id: id }, { session });
  }

  deleteRequestsByUserId(userId: string, { session }: StoreOptions = {}) {
    return this.collection.deleteMany({ userId }, { session });
  }

  saveRequest(request: DbPasswordResetRequest, { session }: StoreOptions = {}) {
    return this.collection.replaceOne({ _id: request._id }, request, { session, upsert: true });
  }
}

export default PasswordResetRequestStore;
